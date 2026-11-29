import {
  env,
  pipeline,
  type FeatureExtractionPipeline,
  type ProgressInfo,
} from "@huggingface/transformers";

// Prevent Transformers.js from probing local `/models/...` routes which return
// index.html under Cloudflare Static Assets SPA fallback.
env.allowLocalModels = false;

// Load ONNX Runtime WASM from jsDelivr CDN (serves CORP: cross-origin for COEP)
// so the ~26 MB ort-wasm binary is not bundled into Cloudflare Static Assets (>25 MiB limit).
if (env.backends.onnx.wasm) {
  env.backends.onnx.wasm.wasmPaths =
    "https://cdn.jsdelivr.net/npm/onnxruntime-web@1.31.0-dev.20260914-8d85527a0/dist/";
}

const MODEL_ID = "Xenova/all-MiniLM-L6-v2";
const DEFAULT_BATCH_SIZE = 32;

export type EmbeddingWorkerRequest =
  | { id: string; type: "init" }
  | { id: string; type: "embed-query"; text: string }
  | { id: string; type: "embed-batch"; texts: string[]; batchSize?: number }
  | { id: string; type: "cancel"; targetId: string };

export type EmbeddingWorkerMessage =
  | {
      id: string;
      type: "model-progress";
      progress: number;
      status: string;
      file?: string;
    }
  | {
      id: string;
      type: "batch-progress";
      completed: number;
      total: number;
    }
  | {
      id: string;
      type: "init";
      ok: true;
      modelId: string;
    }
  | {
      id: string;
      type: "embed-query";
      ok: true;
      embedding: Float32Array;
    }
  | {
      id: string;
      type: "embed-batch";
      ok: true;
      embeddings: Float32Array[];
    }
  | {
      id: string;
      type: "init" | "embed-query" | "embed-batch";
      ok: false;
      cancelled?: boolean;
      error: string;
    };

interface WorkerScopeLike {
  addEventListener(
    type: "message",
    listener: (event: MessageEvent<EmbeddingWorkerRequest>) => void
  ): void;
  postMessage(message: EmbeddingWorkerMessage): void;
}

const scope = globalThis as unknown as WorkerScopeLike;

let extractorPromise: Promise<FeatureExtractionPipeline> | null = null;
const cancelledJobs = new Set<string>();

function getExtractor(requestId: string): Promise<FeatureExtractionPipeline> {
  if (!extractorPromise) {
    extractorPromise = pipeline("feature-extraction", MODEL_ID, {
      dtype: "q8",
      progress_callback: (info: ProgressInfo) => {
        if (info.status === "progress") {
          scope.postMessage({
            id: requestId,
            type: "model-progress",
            progress: Math.round(info.progress),
            status: info.status,
            file: info.file,
          });
        } else if (info.status === "ready" || info.status === "initiate") {
          scope.postMessage({
            id: requestId,
            type: "model-progress",
            progress: info.status === "ready" ? 100 : 0,
            status: info.status,
          });
        }
      },
    }).catch((err: unknown) => {
      extractorPromise = null;
      throw err;
    });
  }
  return extractorPromise;
}

function tensorToFloat32ArrayList(
  data: Float32Array | unknown,
  dims: readonly number[]
): Float32Array[] {
  const flat =
    data instanceof Float32Array
      ? data
      : new Float32Array(data as ArrayLike<number>);

  if (dims.length === 1) {
    return [new Float32Array(flat)];
  }

  const batchSize = dims[0] ?? 1;
  const hiddenSize = dims[dims.length - 1] ?? flat.length;
  const vectors: Float32Array[] = [];
  for (let i = 0; i < batchSize; i += 1) {
    const start = i * hiddenSize;
    vectors.push(flat.slice(start, start + hiddenSize));
  }
  return vectors;
}

scope.addEventListener(
  "message",
  (event: MessageEvent<EmbeddingWorkerRequest>) => {
    const request = event.data;

    if (request.type === "cancel") {
      cancelledJobs.add(request.targetId);
      return;
    }

    void (async () => {
      try {
        const extractor = await getExtractor(request.id);

        if (request.type === "init") {
          scope.postMessage({
            id: request.id,
            type: "init",
            ok: true,
            modelId: MODEL_ID,
          });
          return;
        }

        if (request.type === "embed-query") {
          const output = await extractor(request.text, {
            pooling: "mean",
            normalize: true,
          });
          const vectors = tensorToFloat32ArrayList(output.data, output.dims);
          scope.postMessage({
            id: request.id,
            type: "embed-query",
            ok: true,
            embedding: vectors[0] ?? new Float32Array(),
          });
          return;
        }

        if (request.type === "embed-batch") {
          const batchSize = Math.max(1, request.batchSize ?? DEFAULT_BATCH_SIZE);
          const total = request.texts.length;
          const allEmbeddings: Float32Array[] = [];

          for (let offset = 0; offset < total; offset += batchSize) {
            if (cancelledJobs.has(request.id)) {
              cancelledJobs.delete(request.id);
              scope.postMessage({
                id: request.id,
                type: "embed-batch",
                ok: false,
                cancelled: true,
                error: "Embedding cancelled by user",
              });
              return;
            }

            const slice = request.texts.slice(offset, offset + batchSize);
            const output = await extractor(slice, {
              pooling: "mean",
              normalize: true,
            });
            const vectors = tensorToFloat32ArrayList(output.data, output.dims);
            allEmbeddings.push(...vectors);

            scope.postMessage({
              id: request.id,
              type: "batch-progress",
              completed: Math.min(offset + slice.length, total),
              total,
            });
          }

          cancelledJobs.delete(request.id);
          scope.postMessage({
            id: request.id,
            type: "embed-batch",
            ok: true,
            embeddings: allEmbeddings,
          });
        }
      } catch (err) {
        cancelledJobs.delete(request.id);
        scope.postMessage({
          id: request.id,
          type: request.type,
          ok: false,
          error:
            err instanceof Error ? err.message : "Embedding worker failed",
        });
      }
    })();
  }
);

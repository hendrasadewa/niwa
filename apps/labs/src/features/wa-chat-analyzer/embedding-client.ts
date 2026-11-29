import type { EmbeddingProgress } from "./types";
import type {
  EmbeddingWorkerMessage,
  EmbeddingWorkerRequest,
} from "./embedding.worker";

interface PendingJob {
  resolve: (value: unknown) => void;
  reject: (reason: Error) => void;
  onProgress?: (progress: EmbeddingProgress) => void;
}

export class EmbeddingCancelledError extends Error {
  constructor() {
    super("Embedding cancelled");
    this.name = "EmbeddingCancelledError";
  }
}

export interface EmbeddingWorkerClient {
  init: (onModelProgress?: (progress: number) => void) => Promise<string>;
  embedQuery: (text: string) => Promise<Float32Array>;
  embedBatch: (
    texts: string[],
    options?: {
      batchSize?: number;
      signal?: AbortSignal;
      onProgress?: (progress: EmbeddingProgress) => void;
    }
  ) => Promise<Float32Array[]>;
  terminate: () => void;
}

export function createEmbeddingWorkerClient(options?: {
  onModelProgress?: (progress: number) => void;
}): EmbeddingWorkerClient {
  const worker = new Worker(
    new URL("./embedding.worker.ts", import.meta.url),
    { type: "module" }
  );

  const pending = new Map<string, PendingJob>();
  let terminated = false;

  worker.onmessage = (event: MessageEvent<EmbeddingWorkerMessage>) => {
    const msg = event.data;

    if (msg.type === "model-progress") {
      options?.onModelProgress?.(msg.progress);
      const job = pending.get(msg.id);
      job?.onProgress?.({
        completed: 0,
        total: 0,
        stage: "loading-model",
        modelProgress: msg.progress,
      });
      return;
    }

    if (msg.type === "batch-progress") {
      const job = pending.get(msg.id);
      job?.onProgress?.({
        completed: msg.completed,
        total: msg.total,
        stage: "embedding",
      });
      return;
    }

    const job = pending.get(msg.id);
    if (!job) return;
    pending.delete(msg.id);

    if (!msg.ok) {
      if (msg.cancelled) {
        job.reject(new EmbeddingCancelledError());
      } else {
        job.reject(new Error(msg.error));
      }
      return;
    }

    if (msg.type === "init") {
      job.resolve(msg.modelId);
    } else if (msg.type === "embed-query") {
      job.resolve(msg.embedding);
    } else if (msg.type === "embed-batch") {
      job.resolve(msg.embeddings);
    }
  };

  worker.onerror = (event) => {
    const err = new Error(event.message || "Embedding worker crashed");
    for (const job of pending.values()) {
      job.reject(err);
    }
    pending.clear();
  };

  function post(request: EmbeddingWorkerRequest): void {
    worker.postMessage(request);
  }

  return {
    init(onModelProgress) {
      return new Promise<string>((resolve, reject) => {
        if (terminated) {
          reject(new Error("Embedding worker terminated"));
          return;
        }
        const id = crypto.randomUUID();
        pending.set(id, {
          resolve: (val) => resolve(val as string),
          reject,
          onProgress: (p) => {
            if (typeof p.modelProgress === "number") {
              onModelProgress?.(p.modelProgress);
            }
          },
        });
        post({ id, type: "init" });
      });
    },

    embedQuery(text) {
      return new Promise<Float32Array>((resolve, reject) => {
        if (terminated) {
          reject(new Error("Embedding worker terminated"));
          return;
        }
        const id = crypto.randomUUID();
        pending.set(id, {
          resolve: (val) => resolve(val as Float32Array),
          reject,
        });
        post({ id, type: "embed-query", text });
      });
    },

    embedBatch(texts, batchOptions) {
      return new Promise<Float32Array[]>((resolve, reject) => {
        if (terminated) {
          reject(new Error("Embedding worker terminated"));
          return;
        }
        if (batchOptions?.signal?.aborted) {
          reject(new EmbeddingCancelledError());
          return;
        }

        const id = crypto.randomUUID();

        const handleAbort = () => {
          post({ id: crypto.randomUUID(), type: "cancel", targetId: id });
        };

        batchOptions?.signal?.addEventListener("abort", handleAbort, {
          once: true,
        });

        pending.set(id, {
          resolve: (val) => {
            batchOptions?.signal?.removeEventListener("abort", handleAbort);
            resolve(val as Float32Array[]);
          },
          reject: (err) => {
            batchOptions?.signal?.removeEventListener("abort", handleAbort);
            reject(err);
          },
          onProgress: batchOptions?.onProgress,
        });

        post({
          id,
          type: "embed-batch",
          texts,
          batchSize: batchOptions?.batchSize,
        });
      });
    },

    terminate() {
      if (terminated) return;
      terminated = true;
      worker.terminate();
      const err = new Error("Embedding worker terminated");
      for (const job of pending.values()) {
        job.reject(err);
      }
      pending.clear();
    },
  };
}

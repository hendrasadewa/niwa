import type {
  InitProgressReport,
  MLCEngineInterface,
} from "@mlc-ai/web-llm";
import {
  DEFAULT_PROMPT_CONFIG,
  PROMPT_PRESETS,
  type PromptConfig,
  type RetrievedChunk,
  type WebLlmModelId,
} from "./types";

export interface WebLlmLoadProgress {
  progress: number;
  text: string;
}

export interface WebLlmClient {
  loadModel: (
    modelId: WebLlmModelId,
    onProgress?: (report: WebLlmLoadProgress) => void
  ) => Promise<void>;
  getLoadedModelId: () => WebLlmModelId | null;
  streamRagAnswer: (params: {
    question: string;
    chunks: RetrievedChunk[];
    promptConfig?: PromptConfig;
    onToken: (delta: string, accumulated: string) => void;
    signal?: AbortSignal;
  }) => Promise<string>;
  interrupt: () => Promise<void>;
  terminate: () => void;
}

function buildRagMessages(
  question: string,
  chunks: RetrievedChunk[],
  promptConfig: PromptConfig = DEFAULT_PROMPT_CONFIG
) {
  const contextBlock = chunks
    .map((chunk, index) => `--- [Chunk ${index + 1}] ---\n${chunk.content}`)
    .join("\n\n");

  const presetOption = PROMPT_PRESETS.find((p) => p.id === promptConfig.preset);
  const styleLine = presetOption?.instruction?.trim();
  const extraLine = promptConfig.customInstruction.trim();

  const rules = [
    "1. Carefully read EVERY excerpt ([Chunk 1] through [Chunk N]) before answering.",
    "2. Quote exact prices, numbers, dates, names, and decisions from the excerpts.",
    "3. Cite the chunk tag inline, e.g. [Chunk 1] or [Chunk 2].",
    "4. Only say the information is not found if none of the excerpts mention it.",
    "5. Reply in the same language as the user's question (Indonesian or English) unless instructed otherwise.",
  ];

  if (styleLine) {
    rules.push(`6. Style: ${styleLine}`);
  }
  if (extraLine) {
    rules.push(`${rules.length + 1}. Additional user instruction: ${extraLine}`);
  }

  const systemPrompt = [
    "You are a WhatsApp chat analyst. Answer the user's question using ONLY the chat excerpts provided in the user message.",
    "Rules:",
    ...rules,
  ].join("\n");

  const userPrompt = [
    "Here are the retrieved WhatsApp chat excerpts:",
    "",
    contextBlock,
    "",
    `Question: ${question}`,
    "Answer (using only the excerpts above, with [Chunk N] citations):",
  ].join("\n");

  return [
    { role: "system" as const, content: systemPrompt },
    { role: "user" as const, content: userPrompt },
  ];
}

export function createWebLlmClient(): WebLlmClient {
  let worker: Worker | null = null;
  let engine: MLCEngineInterface | null = null;
  let loadedModelId: WebLlmModelId | null = null;

  return {
    async loadModel(modelId, onProgress) {
      if (engine && loadedModelId === modelId) {
        onProgress?.({ progress: 100, text: `${modelId} ready` });
        return;
      }

      if (engine) {
        await engine.reload(modelId);
        loadedModelId = modelId;
        onProgress?.({ progress: 100, text: `${modelId} ready` });
        return;
      }

      const { CreateWebWorkerMLCEngine } = await import("@mlc-ai/web-llm");
      worker = new Worker(new URL("./llm.worker.ts", import.meta.url), {
        type: "module",
      });

      engine = await CreateWebWorkerMLCEngine(worker, modelId, {
        initProgressCallback: (report: InitProgressReport) => {
          onProgress?.({
            progress: Math.round(report.progress * 100),
            text: report.text,
          });
        },
      });
      loadedModelId = modelId;
    },

    getLoadedModelId() {
      return loadedModelId;
    },

    async streamRagAnswer({ question, chunks, promptConfig, onToken, signal }) {
      if (!engine) {
        throw new Error("WebLLM model is not loaded yet.");
      }

      const messages = buildRagMessages(question, chunks, promptConfig);
      const stream = await engine.chat.completions.create({
        messages,
        stream: true,
        temperature: 0.0,
        max_tokens: 512,
      });

      let accumulated = "";
      for await (const chunk of stream) {
        if (signal?.aborted) {
          await engine.interruptGenerate();
          break;
        }
        const delta = chunk.choices[0]?.delta?.content ?? "";
        if (delta) {
          accumulated += delta;
          onToken(delta, accumulated);
        }
      }
      return accumulated;
    },

    async interrupt() {
      if (engine) {
        await engine.interruptGenerate();
      }
    },

    terminate() {
      if (worker) {
        worker.terminate();
        worker = null;
      }
      engine = null;
      loadedModelId = null;
    },
  };
}

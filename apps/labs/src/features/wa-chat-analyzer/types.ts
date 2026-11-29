export interface ParsedMessage {
  sender: string;
  timestamp: number;
  content: string;
}

export interface StoredMessage extends ParsedMessage {
  id: number;
}

export interface ParseWhatsAppResult {
  messages: ParsedMessage[];
  skippedSystemCount: number;
  totalLines: number;
}

export interface ChatChunkDraft {
  startTime: number;
  endTime: number;
  senders: string[];
  content: string;
  wordCount: number;
}

export interface ChatChunkWithEmbedding extends ChatChunkDraft {
  embedding: Float32Array;
}

export interface ChatRecord {
  id: string;
  title: string;
  messageCount: number;
  chunkCount: number;
  createdAt: number;
}

export interface SearchFilters {
  sender: string;
  dateFrom: string;
  dateTo: string;
}

export interface HybridSearchRequest {
  chatId: string;
  query: string;
  queryEmbedding: Float32Array;
  sender?: string;
  dateFrom?: number;
  dateTo?: number;
  limit?: number;
}

export interface RetrievedChunk {
  id: number;
  chatId: string;
  startTime: number;
  endTime: number;
  senders: string[];
  content: string;
  rrfScore: number;
  ftsRank: number | null;
  vectorRank: number | null;
  cosineScore: number | null;
}

export interface InsertChatPayload {
  id: string;
  title: string;
  createdAt: number;
  messages: ParsedMessage[];
  chunks: ChatChunkWithEmbedding[];
}

export type QueryMode = "hybrid" | "ai";

export interface ConversationMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  mode: QueryMode;
  citations?: RetrievedChunk[];
  isStreaming?: boolean;
  error?: string;
  createdAt: number;
}

export interface EmbeddingProgress {
  completed: number;
  total: number;
  stage: "loading-model" | "embedding";
  modelProgress?: number;
}

export type WebLlmModelId =
  | "Qwen2.5-1.5B-Instruct-q4f16_1-MLC"
  | "Qwen2.5-3B-Instruct-q4f16_1-MLC"
  | "Llama-3.2-1B-Instruct-q4f16_1-MLC"
  | "Llama-3.2-3B-Instruct-q4f16_1-MLC"
  | "Phi-3.5-mini-instruct-q4f16_1-MLC";

export interface WebLlmModelOption {
  id: WebLlmModelId;
  label: string;
  sizeHint: string;
  description: string;
}

export const WEB_LLM_MODELS: readonly WebLlmModelOption[] = [
  {
    id: "Qwen2.5-1.5B-Instruct-q4f16_1-MLC",
    label: "Qwen 2.5 1.5B (Recommended ID/EN)",
    sizeHint: "~1.0 GB",
    description: "Strong Indonesian & English RAG comprehension at fast speed.",
  },
  {
    id: "Qwen2.5-3B-Instruct-q4f16_1-MLC",
    label: "Qwen 2.5 3B (Best Multilingual)",
    sizeHint: "~2.0 GB",
    description: "High-accuracy multilingual reasoning and citation following.",
  },
  {
    id: "Llama-3.2-1B-Instruct-q4f16_1-MLC",
    label: "Llama 3.2 1B (Fastest)",
    sizeHint: "~880 MB",
    description: "Smallest download & fastest tokens/sec (best for English).",
  },
  {
    id: "Llama-3.2-3B-Instruct-q4f16_1-MLC",
    label: "Llama 3.2 3B (Balanced)",
    sizeHint: "~2.2 GB",
    description: "Stronger reasoning & citation quality.",
  },
  {
    id: "Phi-3.5-mini-instruct-q4f16_1-MLC",
    label: "Phi-3.5 Mini (Detailed)",
    sizeHint: "~2.4 GB",
    description: "Strong instruction following and structured extraction.",
  },
] as const;

export type EngineLoadStatus = "idle" | "loading" | "ready" | "error";

export type PromptPresetId = "concise" | "bullets" | "detailed" | "custom";

export interface PromptConfig {
  preset: PromptPresetId;
  customInstruction: string;
}

export interface PromptPresetOption {
  id: PromptPresetId;
  label: string;
  instruction: string;
}

export const PROMPT_PRESETS: readonly PromptPresetOption[] = [
  {
    id: "concise",
    label: "Concise & Direct (Default)",
    instruction: "Keep the answer short, factual, and direct.",
  },
  {
    id: "bullets",
    label: "Bullet Summary",
    instruction:
      "Format the answer as clear bullet points highlighting decisions, prices, dates, and owners.",
  },
  {
    id: "detailed",
    label: "Detailed Explanation",
    instruction:
      "Provide a thorough explanation with context and exact supporting quotes from the excerpts.",
  },
  {
    id: "custom",
    label: "Custom Instruction",
    instruction: "",
  },
] as const;

export const DEFAULT_PROMPT_CONFIG: PromptConfig = {
  preset: "concise",
  customInstruction: "",
};

import { useCallback, useEffect, useRef, useState } from "react";
import type { SqliteDatabaseMeta } from "@niwa/sqlite-wasm/types";
import { chunkMessages } from "../../../features/wa-chat-analyzer/chunker";
import {
  createWaChatAnalyzerDbClient,
  type WaChatAnalyzerDbClient,
} from "../../../features/wa-chat-analyzer/db-client";
import {
  createEmbeddingWorkerClient,
  EmbeddingCancelledError,
  type EmbeddingWorkerClient,
} from "../../../features/wa-chat-analyzer/embedding-client";
import {
  createWebLlmClient,
  type WebLlmClient,
} from "../../../features/wa-chat-analyzer/llm-client";
import {
  SAMPLE_CHAT_ID,
  SAMPLE_CHAT_TITLE,
  SAMPLE_WHATSAPP_EXPORT,
} from "../../../features/wa-chat-analyzer/sample-chat";
import { clearBrowserModelCaches } from "../../../features/wa-chat-analyzer/storage-cleanup";
import {
  DEFAULT_PROMPT_CONFIG,
  type ChatRecord,
  type ConversationMessage,
  type EmbeddingProgress,
  type EngineLoadStatus,
  type PromptConfig,
  type RetrievedChunk,
  type SearchFilters,
  type StoredMessage,
  type WebLlmModelId,
} from "../../../features/wa-chat-analyzer/types";
import {
  detectWebGpuSupport,
  type WebGpuSupportInfo,
} from "../../../features/wa-chat-analyzer/webgpu";
import { parseWhatsAppExport } from "../../../features/wa-chat-analyzer/whatsapp-parser";

const DEFAULT_MODEL_ID: WebLlmModelId = "Qwen2.5-1.5B-Instruct-q4f16_1-MLC";

function toStartOfDayMs(dateStr: string): number | undefined {
  if (!dateStr) return undefined;
  const parts = dateStr.split("-").map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) return undefined;
  return new Date(parts[0]!, parts[1]! - 1, parts[2]!, 0, 0, 0, 0).getTime();
}

function toEndOfDayMs(dateStr: string): number | undefined {
  if (!dateStr) return undefined;
  const parts = dateStr.split("-").map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) return undefined;
  return new Date(parts[0]!, parts[1]! - 1, parts[2]!, 23, 59, 59, 999).getTime();
}

function makeUniqueTitle(baseTitle: string, existing: readonly ChatRecord[]): string {
  const existingTitles = new Set(existing.map((c) => c.title.toLowerCase()));
  if (!existingTitles.has(baseTitle.toLowerCase())) {
    return baseTitle;
  }
  let counter = 2;
  while (existingTitles.has(`${baseTitle} (${counter})`.toLowerCase())) {
    counter += 1;
  }
  return `${baseTitle} (${counter})`;
}

export interface IngestionState {
  active: boolean;
  title: string;
  stage: "parsing" | "loading-model" | "embedding" | "saving";
  completed: number;
  total: number;
  modelProgress: number;
}

export function useWaChatAnalyzer() {
  const dbRef = useRef<WaChatAnalyzerDbClient | null>(null);
  const embeddingRef = useRef<EmbeddingWorkerClient | null>(null);
  const llmRef = useRef<WebLlmClient | null>(null);
  const ingestionAbortRef = useRef<AbortController | null>(null);
  const queryAbortRef = useRef<AbortController | null>(null);

  // Database state
  const [dbStatus, setDbStatus] = useState<"initializing" | "ready" | "error">(
    "initializing"
  );
  const [dbMeta, setDbMeta] = useState<SqliteDatabaseMeta | null>(null);
  const [dbError, setDbError] = useState<string | null>(null);

  // Saved chats & selection
  const [chats, setChats] = useState<ChatRecord[]>([]);
  const [selectedChatId, setSelectedChatId] = useState<string | null>(null);
  const [senders, setSenders] = useState<string[]>([]);
  const [chatMessages, setChatMessages] = useState<StoredMessage[]>([]);
  const [filters, setFilters] = useState<SearchFilters>({
    sender: "",
    dateFrom: "",
    dateTo: "",
  });

  // Embedding engine state
  const [embeddingStatus, setEmbeddingStatus] =
    useState<EngineLoadStatus>("idle");
  const [embeddingModelProgress, setEmbeddingModelProgress] = useState(0);
  const [embeddingError, setEmbeddingError] = useState<string | null>(null);

  // WebGPU & WebLLM state
  const [webGpu, setWebGpu] = useState<WebGpuSupportInfo | null>(null);
  const [selectedModelId, setSelectedModelId] =
    useState<WebLlmModelId>(DEFAULT_MODEL_ID);
  const [llmStatus, setLlmStatus] = useState<EngineLoadStatus>("idle");
  const [llmProgress, setLlmProgress] = useState(0);
  const [llmProgressText, setLlmProgressText] = useState("");
  const [llmError, setLlmError] = useState<string | null>(null);

  // Ingestion state
  const [ingestion, setIngestion] = useState<IngestionState | null>(null);
  const [ingestionNotice, setIngestionNotice] = useState<string | null>(null);

  // Hybrid Search state (dedicated chunk search)
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState<RetrievedChunk[]>([]);
  const [hasSearched, setHasSearched] = useState(false);
  const [isSearching, setIsSearching] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);

  // AI Q&A conversational state
  const [promptConfig, setPromptConfig] = useState<PromptConfig>(
    DEFAULT_PROMPT_CONFIG
  );
  const [messages, setMessages] = useState<ConversationMessage[]>([]);
  const [isQuerying, setIsQuerying] = useState(false);
  const [isCleaningUp, setIsCleaningUp] = useState(false);
  const [cleanupNotice, setCleanupNotice] = useState<string | null>(null);

  const loadChatDetails = useCallback(async (chatId: string | null) => {
    if (!chatId || !dbRef.current) {
      setSenders([]);
      setChatMessages([]);
      return;
    }
    try {
      const [senderList, msgList] = await Promise.all([
        dbRef.current.call("getChatSenders", { chatId }),
        dbRef.current.call("getChatMessages", { chatId }),
      ]);
      setSenders(senderList);
      setChatMessages(msgList);
    } catch {
      setSenders([]);
      setChatMessages([]);
    }
  }, []);

  // Initialize DB worker, Embedding worker, LLM client, and WebGPU detection
  useEffect(() => {
    let cancelled = false;

    const dbClient = createWaChatAnalyzerDbClient({
      onError: (err) => {
        if (cancelled) return;
        setDbStatus("error");
        setDbError(err.message);
      },
    });
    dbRef.current = dbClient;

    const embeddingClient = createEmbeddingWorkerClient({
      onModelProgress: (progress) => {
        if (cancelled) return;
        setEmbeddingModelProgress(progress);
        if (progress >= 100) {
          setEmbeddingStatus("ready");
        }
      },
    });
    embeddingRef.current = embeddingClient;

    const llmClient = createWebLlmClient();
    llmRef.current = llmClient;

    void detectWebGpuSupport().then((info) => {
      if (!cancelled) setWebGpu(info);
    });

    void (async () => {
      try {
        const initRes = await dbClient.init();
        if (cancelled) return;
        setDbMeta(initRes.meta);
        setDbStatus("ready");

        const existingChats = await dbClient.call("listChats", undefined);
        if (cancelled) return;
        setChats(existingChats);

        const first = existingChats[0];
        if (first) {
          setSelectedChatId(first.id);
          const [chatSenders, chatMsgs] = await Promise.all([
            dbClient.call("getChatSenders", { chatId: first.id }),
            dbClient.call("getChatMessages", { chatId: first.id }),
          ]);
          if (!cancelled) {
            setSenders(chatSenders);
            setChatMessages(chatMsgs);
          }
        }
      } catch (err) {
        if (cancelled) return;
        setDbStatus("error");
        setDbError(err instanceof Error ? err.message : String(err));
      }
    })();

    return () => {
      cancelled = true;
      ingestionAbortRef.current?.abort();
      queryAbortRef.current?.abort();
      dbClient.terminate();
      embeddingClient.terminate();
      llmClient.terminate();
      dbRef.current = null;
      embeddingRef.current = null;
      llmRef.current = null;
    };
  }, []);

  const selectChat = useCallback(
    (chatId: string) => {
      setSelectedChatId(chatId);
      setFilters({ sender: "", dateFrom: "", dateTo: "" });
      setMessages([]);
      setSearchQuery("");
      setSearchResults([]);
      setHasSearched(false);
      setSearchError(null);
      setIngestionNotice(null);
      void loadChatDetails(chatId);
    },
    [loadChatDetails]
  );

  const ingestRawText = useCallback(
    async (rawText: string, chatId: string, title: string) => {
      const db = dbRef.current;
      const embedder = embeddingRef.current;
      if (!db || !embedder) {
        throw new Error("Local engines are still initializing.");
      }

      setIngestionNotice(null);
      setEmbeddingError(null);
      const abortController = new AbortController();
      ingestionAbortRef.current = abortController;

      setIngestion({
        active: true,
        title,
        stage: "parsing",
        completed: 0,
        total: 0,
        modelProgress: embeddingModelProgress,
      });

      try {
        const parsed = parseWhatsAppExport(rawText);
        if (parsed.messages.length === 0) {
          throw new Error(
            "No valid WhatsApp messages were found in this file. Make sure it is a standard WhatsApp .txt export."
          );
        }

        const chunks = chunkMessages(parsed.messages);
        if (chunks.length === 0) {
          throw new Error("Could not build conversational chunks from chat.");
        }

        if (embeddingStatus !== "ready") {
          setEmbeddingStatus("loading");
        }

        setIngestion({
          active: true,
          title,
          stage: embeddingStatus === "ready" ? "embedding" : "loading-model",
          completed: 0,
          total: chunks.length,
          modelProgress: embeddingModelProgress,
        });

        const embeddings = await embedder.embedBatch(
          chunks.map((c) => c.content),
          {
            batchSize: 32,
            signal: abortController.signal,
            onProgress: (progress: EmbeddingProgress) => {
              if (progress.stage === "loading-model") {
                setEmbeddingStatus("loading");
                setEmbeddingModelProgress(progress.modelProgress ?? 0);
                setIngestion((prev) =>
                  prev
                    ? {
                        ...prev,
                        stage: "loading-model",
                        modelProgress: progress.modelProgress ?? 0,
                      }
                    : null
                );
              } else {
                setEmbeddingStatus("ready");
                setIngestion((prev) =>
                  prev
                    ? {
                        ...prev,
                        stage: "embedding",
                        completed: progress.completed,
                        total: progress.total,
                      }
                    : null
                );
              }
            },
          }
        );

        setEmbeddingStatus("ready");
        setIngestion((prev) =>
          prev
            ? {
                ...prev,
                stage: "saving",
                completed: chunks.length,
                total: chunks.length,
              }
            : null
        );

        const record = await db.call("insertChat", {
          id: chatId,
          title,
          createdAt: Date.now(),
          messages: parsed.messages,
          chunks: chunks.map((chunk, idx) => ({
            ...chunk,
            embedding: embeddings[idx] ?? new Float32Array(384),
          })),
        });

        const updatedChats = await db.call("listChats", undefined);
        setChats(updatedChats);
        setSelectedChatId(record.id);
        setFilters({ sender: "", dateFrom: "", dateTo: "" });
        setMessages([]);
        setSearchQuery("");
        setSearchResults([]);
        setHasSearched(false);
        setSearchError(null);
        await loadChatDetails(record.id);

        setIngestionNotice(
          `Indexed ${record.messageCount.toLocaleString()} messages into ${record.chunkCount.toLocaleString()} chunks${
            parsed.skippedSystemCount > 0
              ? ` (${parsed.skippedSystemCount} system/media notices skipped)`
              : ""
          }.`
        );
      } catch (err) {
        if (err instanceof EmbeddingCancelledError) {
          setIngestionNotice("Chat indexing cancelled.");
        } else {
          const message =
            err instanceof Error ? err.message : "Failed to index chat export.";
          setEmbeddingError(message);
          setIngestionNotice(message);
        }
      } finally {
        ingestionAbortRef.current = null;
        setIngestion(null);
      }
    },
    [embeddingModelProgress, embeddingStatus, loadChatDetails]
  );

  const loadSampleChat = useCallback(async () => {
    const existing = chats.find((c) => c.id === SAMPLE_CHAT_ID);
    if (existing) {
      selectChat(existing.id);
      return;
    }
    await ingestRawText(
      SAMPLE_WHATSAPP_EXPORT,
      SAMPLE_CHAT_ID,
      SAMPLE_CHAT_TITLE
    );
  }, [chats, ingestRawText, selectChat]);

  const importChatFile = useCallback(
    async (file: File) => {
      const rawText = await file.text();
      const baseTitle = file.name.replace(/\.txt$/i, "").trim() || "WhatsApp Chat";
      const uniqueTitle = makeUniqueTitle(baseTitle, chats);
      await ingestRawText(rawText, crypto.randomUUID(), uniqueTitle);
    },
    [chats, ingestRawText]
  );

  const cancelIngestion = useCallback(() => {
    ingestionAbortRef.current?.abort();
  }, []);

  const deleteChat = useCallback(
    async (chatId: string) => {
      const db = dbRef.current;
      if (!db) return;
      await db.call("deleteChat", { chatId });
      const updated = await db.call("listChats", undefined);
      setChats(updated);

      if (selectedChatId === chatId) {
        const next = updated[0]?.id ?? null;
        setSelectedChatId(next);
        setFilters({ sender: "", dateFrom: "", dateTo: "" });
        setMessages([]);
        setSearchQuery("");
        setSearchResults([]);
        setHasSearched(false);
        setSearchError(null);
        await loadChatDetails(next);
      }
    },
    [loadChatDetails, selectedChatId]
  );

  const loadLlmModel = useCallback(
    async (modelId?: WebLlmModelId) => {
      const targetModel = modelId ?? selectedModelId;
      const client = llmRef.current;
      if (!client) return;

      setSelectedModelId(targetModel);
      setLlmStatus("loading");
      setLlmError(null);
      setLlmProgress(0);
      setLlmProgressText("Initializing WebGPU engine...");

      try {
        await client.loadModel(targetModel, (report) => {
          setLlmProgress(report.progress);
          setLlmProgressText(report.text);
        });
        setLlmStatus("ready");
        setLlmProgress(100);
      } catch (err) {
        setLlmStatus("error");
        setLlmError(
          err instanceof Error
            ? err.message
            : "Failed to load WebLLM model on WebGPU."
        );
      }
    },
    [selectedModelId]
  );

  const stopQuery = useCallback(() => {
    queryAbortRef.current?.abort();
    void llmRef.current?.interrupt();
  }, []);

  const runHybridSearch = useCallback(
    async (rawQuery: string) => {
      const query = rawQuery.trim();
      if (!query || !selectedChatId || isSearching) return;

      const db = dbRef.current;
      const embedder = embeddingRef.current;
      if (!db || !embedder) return;

      setSearchQuery(query);
      setIsSearching(true);
      setSearchError(null);

      try {
        if (embeddingStatus !== "ready") {
          setEmbeddingStatus("loading");
        }
        const queryEmbedding = await embedder.embedQuery(query);
        setEmbeddingStatus("ready");

        const chunks = await db.call("searchHybrid", {
          chatId: selectedChatId,
          query,
          queryEmbedding,
          sender: filters.sender || undefined,
          dateFrom: toStartOfDayMs(filters.dateFrom),
          dateTo: toEndOfDayMs(filters.dateTo),
          limit: 10,
        });

        setSearchResults(chunks);
        setHasSearched(true);
      } catch (err) {
        setSearchError(
          err instanceof Error ? err.message : "Failed to run hybrid search."
        );
        setSearchResults([]);
        setHasSearched(true);
      } finally {
        setIsSearching(false);
      }
    },
    [
      embeddingStatus,
      filters.dateFrom,
      filters.dateTo,
      filters.sender,
      isSearching,
      selectedChatId,
    ]
  );

  const clearSearch = useCallback(() => {
    setSearchQuery("");
    setSearchResults([]);
    setHasSearched(false);
    setSearchError(null);
  }, []);

  const submitQuery = useCallback(
    async (rawQuestion: string) => {
      const question = rawQuestion.trim();
      if (!question || !selectedChatId || isQuerying) return;

      const db = dbRef.current;
      const embedder = embeddingRef.current;
      const llm = llmRef.current;
      if (!db || !embedder || !llm || llmStatus !== "ready") return;

      const userMsgId = crypto.randomUUID();
      const assistantMsgId = crypto.randomUUID();

      setMessages((prev) => [
        ...prev,
        {
          id: userMsgId,
          role: "user",
          content: question,
          mode: "ai",
          createdAt: Date.now(),
        },
        {
          id: assistantMsgId,
          role: "assistant",
          content: "",
          mode: "ai",
          isStreaming: true,
          createdAt: Date.now(),
        },
      ]);

      setIsQuerying(true);
      const abortController = new AbortController();
      queryAbortRef.current = abortController;

      try {
        if (embeddingStatus !== "ready") {
          setEmbeddingStatus("loading");
        }
        const queryEmbedding = await embedder.embedQuery(question);
        setEmbeddingStatus("ready");

        const chunks = await db.call("searchHybrid", {
          chatId: selectedChatId,
          query: question,
          queryEmbedding,
          sender: filters.sender || undefined,
          dateFrom: toStartOfDayMs(filters.dateFrom),
          dateTo: toEndOfDayMs(filters.dateTo),
          limit: 5,
        });

        if (chunks.length === 0) {
          setMessages((prev) =>
            prev.map((m) =>
              m.id === assistantMsgId
                ? {
                    ...m,
                    content:
                      "No matching chat excerpts were found for your question and active filters. Try broadening the sender or date range filter.",
                    citations: [],
                    isStreaming: false,
                  }
                : m
            )
          );
          return;
        }

        // Attach citations immediately before streaming tokens
        setMessages((prev) =>
          prev.map((m) =>
            m.id === assistantMsgId ? { ...m, citations: chunks } : m
          )
        );

        const finalAnswer = await llm.streamRagAnswer({
          question,
          chunks,
          promptConfig,
          signal: abortController.signal,
          onToken: (_delta, accumulated) => {
            setMessages((prev) =>
              prev.map((m) =>
                m.id === assistantMsgId ? { ...m, content: accumulated } : m
              )
            );
          },
        });

        setMessages((prev) =>
          prev.map((m) =>
            m.id === assistantMsgId
              ? {
                  ...m,
                  content:
                    finalAnswer.trim() ||
                    "Generation stopped before any response was produced.",
                  isStreaming: false,
                }
              : m
          )
        );
      } catch (err) {
        const message =
          err instanceof Error ? err.message : "Failed to run AI Q&A.";
        setMessages((prev) =>
          prev.map((m) =>
            m.id === assistantMsgId
              ? {
                  ...m,
                  content: "",
                  error: message,
                  isStreaming: false,
                }
              : m
          )
        );
      } finally {
        queryAbortRef.current = null;
        setIsQuerying(false);
      }
    },
    [
      embeddingStatus,
      filters.dateFrom,
      filters.dateTo,
      filters.sender,
      isQuerying,
      llmStatus,
      promptConfig,
      selectedChatId,
    ]
  );

  const clearConversation = useCallback(() => {
    setMessages([]);
  }, []);

  const clearAllChats = useCallback(async () => {
    const db = dbRef.current;
    if (!db) return;

    setIsCleaningUp(true);
    setCleanupNotice(null);
    try {
      ingestionAbortRef.current?.abort();
      queryAbortRef.current?.abort();
      const deletedCount = await db.call("clearAllChats", undefined);
      setChats([]);
      setSelectedChatId(null);
      setSenders([]);
      setChatMessages([]);
      setFilters({ sender: "", dateFrom: "", dateTo: "" });
      setMessages([]);
      setSearchQuery("");
      setSearchResults([]);
      setHasSearched(false);
      setSearchError(null);
      setIngestionNotice(null);
      setCleanupNotice(
        deletedCount > 0
          ? `Cleared ${deletedCount} saved chat${deletedCount === 1 ? "" : "s"} and vacuumed local SQLite storage.`
          : "Local chat storage is already empty."
      );
    } catch (err) {
      setCleanupNotice(
        err instanceof Error ? err.message : "Failed to clear chat storage."
      );
    } finally {
      setIsCleaningUp(false);
    }
  }, []);

  const clearCachedModels = useCallback(async () => {
    setIsCleaningUp(true);
    setCleanupNotice(null);
    try {
      ingestionAbortRef.current?.abort();
      queryAbortRef.current?.abort();

      // Terminate workers holding active model handles before purging caches
      llmRef.current?.terminate();
      embeddingRef.current?.terminate();

      const { deletedCaches, deletedDatabases } =
        await clearBrowserModelCaches();

      // Recreate fresh idle workers so the user can reload models anytime
      llmRef.current = createWebLlmClient();
      embeddingRef.current = createEmbeddingWorkerClient({
        onModelProgress: (progress) => {
          setEmbeddingModelProgress(progress);
          if (progress >= 100) {
            setEmbeddingStatus("ready");
          }
        },
      });

      setLlmStatus("idle");
      setLlmProgress(0);
      setLlmProgressText("");
      setLlmError(null);
      setEmbeddingStatus("idle");
      setEmbeddingModelProgress(0);
      setEmbeddingError(null);

      const totalDeleted = deletedCaches.length + deletedDatabases.length;
      setCleanupNotice(
        totalDeleted > 0
          ? `Cleared ${totalDeleted} cached model store${totalDeleted === 1 ? "" : "s"} (${[...deletedCaches, ...deletedDatabases].join(", ")}).`
          : "No cached model files were found in browser storage."
      );
    } catch (err) {
      setCleanupNotice(
        err instanceof Error ? err.message : "Failed to clear cached models."
      );
    } finally {
      setIsCleaningUp(false);
    }
  }, []);

  const clearAllStorage = useCallback(async () => {
    setIsCleaningUp(true);
    setCleanupNotice(null);
    try {
      ingestionAbortRef.current?.abort();
      queryAbortRef.current?.abort();

      const db = dbRef.current;
      const deletedChats = db ? await db.call("clearAllChats", undefined) : 0;

      llmRef.current?.terminate();
      embeddingRef.current?.terminate();

      const { deletedCaches, deletedDatabases } =
        await clearBrowserModelCaches();

      llmRef.current = createWebLlmClient();
      embeddingRef.current = createEmbeddingWorkerClient({
        onModelProgress: (progress) => {
          setEmbeddingModelProgress(progress);
          if (progress >= 100) {
            setEmbeddingStatus("ready");
          }
        },
      });

      setChats([]);
      setSelectedChatId(null);
      setSenders([]);
      setChatMessages([]);
      setFilters({ sender: "", dateFrom: "", dateTo: "" });
      setMessages([]);
      setSearchQuery("");
      setSearchResults([]);
      setHasSearched(false);
      setSearchError(null);
      setIngestionNotice(null);
      setLlmStatus("idle");
      setLlmProgress(0);
      setLlmProgressText("");
      setLlmError(null);
      setEmbeddingStatus("idle");
      setEmbeddingModelProgress(0);
      setEmbeddingError(null);

      const totalCaches = deletedCaches.length + deletedDatabases.length;
      setCleanupNotice(
        `Clean up complete: removed ${deletedChats} chat${deletedChats === 1 ? "" : "s"} and ${totalCaches} cached model store${totalCaches === 1 ? "" : "s"}.`
      );
    } catch (err) {
      setCleanupNotice(
        err instanceof Error ? err.message : "Failed to clean up local storage."
      );
    } finally {
      setIsCleaningUp(false);
    }
  }, []);

  const selectedChat =
    chats.find((chat) => chat.id === selectedChatId) ?? null;

  return {
    dbStatus,
    dbMeta,
    dbError,
    chats,
    selectedChat,
    selectedChatId,
    senders,
    chatMessages,
    filters,
    setFilters,
    embeddingStatus,
    embeddingModelProgress,
    embeddingError,
    webGpu,
    selectedModelId,
    setSelectedModelId,
    llmStatus,
    llmProgress,
    llmProgressText,
    llmError,
    ingestion,
    ingestionNotice,
    searchQuery,
    searchResults,
    hasSearched,
    isSearching,
    searchError,
    runHybridSearch,
    clearSearch,
    promptConfig,
    setPromptConfig,
    messages,
    isQuerying,
    isCleaningUp,
    cleanupNotice,
    selectChat,
    loadSampleChat,
    importChatFile,
    cancelIngestion,
    deleteChat,
    loadLlmModel,
    submitQuery,
    stopQuery,
    clearConversation,
    clearAllChats,
    clearCachedModels,
    clearAllStorage,
  };
}

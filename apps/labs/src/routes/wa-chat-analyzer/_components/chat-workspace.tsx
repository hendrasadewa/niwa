import {
  Fragment,
  useEffect,
  useMemo,
  useRef,
  useState,
  type FormEvent,
} from "react";
import {
  Download,
  FileText,
  PanelLeft,
  RotateCcw,
  Search,
  Sparkles,
  X,
} from "lucide-react";
import {
  Alert,
  Badge,
  Button,
  Card,
  ChatBubble,
  ChatComposer,
  ChatDateDivider,
  ChatThread,
  EmptyState,
  Progress,
  Spinner,
  TextInput,
} from "@niwa/ui/components";
import { cn } from "@niwa/ui/utils";
import { formatChunkTimestamp } from "../../../features/wa-chat-analyzer/chunker";
import type {
  ChatRecord,
  ConversationMessage,
  EngineLoadStatus,
  RetrievedChunk,
  SearchFilters,
  StoredMessage,
} from "../../../features/wa-chat-analyzer/types";
import type { WebGpuSupportInfo } from "../../../features/wa-chat-analyzer/webgpu";
import type { IngestionState } from "../_hooks";
import { ChunkBubbles } from "./chunk-bubbles";
import { CitationPanel } from "./citation-panel";

type WorkspaceTab = "search" | "ai" | "transcript";

const STARTER_SEARCHES = [
  "Invoice #402",
  "kanvas 14oz",
  "harga tumbler",
  "deadline pengiriman",
] as const;

const STARTER_PROMPTS = [
  "Summarize the key decisions in this chat",
  "List all mentioned invoices, prices, and deadlines",
  "What did Budi say about Invoice #402?",
  "Kenapa bahan totebag di-upgrade ke kanvas 14oz?",
] as const;

const SENDER_NAME_COLORS = [
  "text-primary",
  "text-info-foreground",
  "text-warning-foreground",
  "text-success-foreground",
] as const;

function formatDatePill(timestampMs: number): string {
  return new Date(timestampMs).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function formatTimeShort(timestampMs: number): string {
  const d = new Date(timestampMs);
  return `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
}

function getDateKey(timestampMs: number): string {
  const d = new Date(timestampMs);
  return `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
}

const CHUNK_TAG_RE = /(\[Chunk \d+\])/g;

function renderWithCitationButtons(
  text: string,
  citationCount: number,
  onClickChunk: (chunkNumber: number) => void
) {
  const parts = text.split(CHUNK_TAG_RE);
  return parts.map((part, idx) => {
    const match = /^\[Chunk (\d+)\]$/.exec(part);
    if (match) {
      const num = Number(match[1]);
      if (num >= 1 && num <= citationCount) {
        return (
          <button
            key={`${idx}-${part}`}
            type="button"
            onClick={() => onClickChunk(num)}
            className="mx-0.5 inline-flex items-center rounded-full border border-primary/40 bg-primary-soft px-2 py-0.5 font-mono text-[11px] font-medium text-primary-soft-foreground transition-colors hover:bg-primary hover:text-primary-foreground cursor-pointer"
          >
            {part}
          </button>
        );
      }
    }
    return <Fragment key={idx}>{part}</Fragment>;
  });
}

interface ChatWorkspaceProps {
  selectedChat: ChatRecord | null;
  chatMessages: StoredMessage[];
  filters: SearchFilters;
  isSidebarOpen: boolean;
  onToggleSidebar: () => void;
  activeFilterCount: number;
  ingestion: IngestionState | null;
  onCancelIngestion: () => void;
  webGpu: WebGpuSupportInfo | null;
  llmStatus: EngineLoadStatus;
  llmProgress: number;
  llmProgressText: string;
  searchQuery: string;
  searchResults: RetrievedChunk[];
  hasSearched: boolean;
  isSearching: boolean;
  searchError: string | null;
  onRunHybridSearch: (query: string) => void;
  onClearSearch: () => void;
  messages: ConversationMessage[];
  isQuerying: boolean;
  onSubmitQuery: (query: string) => void;
  onStopQuery: () => void;
  onClearConversation: () => void;
  onLoadSampleChat: () => void;
  onLoadLlm: () => void;
}

export function ChatWorkspace({
  selectedChat,
  chatMessages,
  filters,
  isSidebarOpen,
  onToggleSidebar,
  activeFilterCount,
  ingestion,
  onCancelIngestion,
  webGpu,
  llmStatus,
  llmProgress,
  llmProgressText,
  searchQuery,
  searchResults,
  hasSearched,
  isSearching,
  searchError,
  onRunHybridSearch,
  onClearSearch,
  messages,
  isQuerying,
  onSubmitQuery,
  onStopQuery,
  onClearConversation,
  onLoadSampleChat,
  onLoadLlm,
}: ChatWorkspaceProps) {
  const [activeTab, setActiveTab] = useState<WorkspaceTab>("search");
  const [searchInput, setSearchInput] = useState("");
  const [chatInput, setChatInput] = useState("");
  const [transcriptFilter, setTranscriptFilter] = useState("");
  const [highlightedCitations, setHighlightedCitations] = useState<
    Record<string, number | null>
  >({});
  const threadEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (activeTab === "ai") {
      threadEndRef.current?.scrollIntoView({
        behavior: "smooth",
        block: "end",
      });
    }
  }, [activeTab, messages.length]);

  const primarySender = chatMessages[0]?.sender ?? null;

  const senderColorMap = useMemo(() => {
    const map = new Map<string, string>();
    let idx = 0;
    for (const msg of chatMessages) {
      if (!map.has(msg.sender)) {
        map.set(
          msg.sender,
          SENDER_NAME_COLORS[idx % SENDER_NAME_COLORS.length] ?? "text-primary"
        );
        idx += 1;
      }
    }
    return map;
  }, [chatMessages]);

  const filteredTranscript = useMemo(() => {
    const q = transcriptFilter.trim().toLowerCase();
    return chatMessages.filter((msg) => {
      if (filters.sender && msg.sender !== filters.sender) return false;
      if (q) {
        return (
          msg.content.toLowerCase().includes(q) ||
          msg.sender.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [chatMessages, filters.sender, transcriptFilter]);

  const canUseAi = Boolean(webGpu?.supported && llmStatus === "ready");
  const activeFilterSummary = [
    filters.sender ? `Sender: ${filters.sender}` : null,
    filters.dateFrom ? `From: ${filters.dateFrom}` : null,
    filters.dateTo ? `To: ${filters.dateTo}` : null,
  ].filter(Boolean);

  const ingestionStageLabel = ingestion
    ? ingestion.stage === "loading-model"
      ? `Loading MiniLM embedding model (${ingestion.modelProgress}%)...`
      : ingestion.stage === "embedding"
        ? `Embedding chunk ${ingestion.completed} / ${ingestion.total}...`
        : ingestion.stage === "saving"
          ? "Saving indexed chunks to local SQLite..."
          : "Parsing WhatsApp export..."
    : null;

  const ingestionProgressValue = ingestion
    ? ingestion.stage === "loading-model"
      ? ingestion.modelProgress
      : ingestion.total > 0
        ? ingestion.completed
        : 0
    : 0;

  const ingestionProgressMax = ingestion
    ? ingestion.stage === "loading-model"
      ? 100
      : Math.max(1, ingestion.total)
    : 100;

  function handleSearchSubmit(event: FormEvent) {
    event.preventDefault();
    if (!searchInput.trim() || !selectedChat || isSearching) return;
    onRunHybridSearch(searchInput);
  }

  function handleSendChat() {
    if (!chatInput.trim() || !selectedChat || isQuerying || !canUseAi) return;
    onSubmitQuery(chatInput);
    setChatInput("");
  }

  return (
    <main className="flex flex-col flex-1 min-w-0 min-h-0">
      {/* Workspace Toolbar */}
      <div className="shrink-0 border-b border-border bg-surface/60 px-4 sm:px-5 py-3 flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0 flex flex-wrap items-center gap-2">
          <Button
            variant={isSidebarOpen ? "soft" : "secondary"}
            size="xs"
            onClick={onToggleSidebar}
            aria-label={
              isSidebarOpen ? "Close config sidebar" : "Open config sidebar"
            }
            aria-expanded={isSidebarOpen}
            className="shrink-0"
          >
            <PanelLeft className="h-3.5 w-3.5" aria-hidden="true" />
            <span className="hidden sm:inline">Config</span>
            {activeFilterCount > 0 && (
              <span className="inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-primary px-1 text-[10px] font-semibold text-primary-foreground">
                {activeFilterCount}
              </span>
            )}
          </Button>

          <h2 className="font-serif text-base font-medium text-foreground truncate">
            {ingestion?.active
              ? `Indexing ${ingestion.title}...`
              : selectedChat
                ? selectedChat.title
                : "No chat selected"}
          </h2>

          {ingestion?.active ? (
            <Badge variant="info" dot>
              <Spinner size="sm" />
              <span>
                {ingestion.stage === "embedding" && ingestion.total > 0
                  ? `${ingestion.completed}/${ingestion.total} chunks`
                  : ingestion.stage === "loading-model"
                    ? `Model ${ingestion.modelProgress}%`
                    : "Indexing"}
              </span>
            </Badge>
          ) : (
            selectedChat && (
              <Badge variant="neutral" mono>
                {selectedChat.chunkCount} chunks
              </Badge>
            )
          )}

          {activeFilterSummary.map((label) => (
            <Badge key={label} variant="info">
              {label}
            </Badge>
          ))}
        </div>

        {/* Unified 3-Tab Switcher: Hybrid Search | AI Q&A | Chat */}
        <div className="flex flex-wrap items-center gap-2">
          <div
            role="tablist"
            aria-label="Workspace view"
            className="inline-flex items-center rounded-full border border-border bg-surface-muted/70 p-0.5"
          >
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === "search"}
              onClick={() => setActiveTab("search")}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium transition-colors cursor-pointer",
                activeTab === "search"
                  ? "bg-surface text-foreground shadow-[var(--shadow-card)]"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              <Search className="h-3 w-3" aria-hidden="true" />
              <span>Hybrid Search</span>
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={activeTab === "ai"}
              onClick={() => setActiveTab("ai")}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium transition-colors cursor-pointer",
                activeTab === "ai"
                  ? "bg-primary text-primary-foreground shadow-[var(--shadow-card)]"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              <Sparkles className="h-3 w-3" aria-hidden="true" />
              <span>AI Q&amp;A</span>
              {canUseAi && activeTab !== "ai" && (
                <span
                  aria-hidden="true"
                  className="h-1.5 w-1.5 rounded-full bg-success"
                />
              )}
            </button>

            {selectedChat && (
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === "transcript"}
                onClick={() => setActiveTab("transcript")}
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium transition-colors cursor-pointer",
                  activeTab === "transcript"
                    ? "bg-surface text-foreground shadow-[var(--shadow-card)]"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                <FileText className="h-3 w-3" aria-hidden="true" />
                <span>Chat ({chatMessages.length})</span>
              </button>
            )}
          </div>

          {activeTab === "ai" && messages.length > 0 && (
            <Button
              variant="ghost"
              size="xs"
              onClick={onClearConversation}
              disabled={isQuerying}
            >
              <RotateCcw className="h-3 w-3" aria-hidden="true" />
              <span>Clear</span>
            </Button>
          )}
        </div>
      </div>

      {/* Scrollable Workspace Content */}
      <div className="flex-1 min-h-0 overflow-y-auto px-5 py-5 space-y-4">
        {/* Active Ingestion Banner when a previous chat is already open */}
        {ingestion?.active && selectedChat && (
          <Card contentClassName="p-4 space-y-2.5 max-w-3xl mx-auto">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <Spinner size="sm" />
                <span className="text-xs font-medium text-foreground truncate">
                  Importing <strong>{ingestion.title}</strong> —{" "}
                  {ingestionStageLabel}
                </span>
              </div>
              <Button variant="ghost" size="xs" onClick={onCancelIngestion}>
                <X className="h-3 w-3" aria-hidden="true" />
                <span>Cancel</span>
              </Button>
            </div>
            <Progress
              value={ingestionProgressValue}
              max={ingestionProgressMax}
            />
          </Card>
        )}

        {/* Loading State when no chat is selected yet */}
        {!selectedChat && ingestion?.active ? (
          <div className="py-12 max-w-lg mx-auto">
            <Card contentClassName="p-6 space-y-4 text-center">
              <div className="flex justify-center">
                <Spinner size="lg" />
              </div>
              <div className="space-y-1">
                <h3 className="font-serif text-base font-medium text-foreground">
                  Indexing &ldquo;{ingestion.title}&rdquo;
                </h3>
                <p className="text-xs text-muted-foreground">
                  {ingestionStageLabel}
                </p>
              </div>
              <Progress
                value={ingestionProgressValue}
                max={ingestionProgressMax}
              />
              <div className="flex items-center justify-between gap-2 text-[11px] text-muted-foreground">
                <span>100% local in-browser processing</span>
                <Button variant="ghost" size="xs" onClick={onCancelIngestion}>
                  <X className="h-3 w-3" aria-hidden="true" />
                  <span>Cancel</span>
                </Button>
              </div>
            </Card>
          </div>
        ) : !selectedChat ? (
          <div className="py-10">
            <EmptyState
              title="Analyze WhatsApp exports privately in your browser"
              description="Drop a WhatsApp .txt export in the Config sidebar or load the built-in sample chat to run SQLite FTS5 + vector Hybrid Search and WebGPU AI Q&A."
            />
            <div className="mt-4 flex justify-center">
              <Button
                variant="primary"
                size="md"
                disabled={Boolean(ingestion?.active)}
                onClick={onLoadSampleChat}
              >
                <Sparkles className="h-4 w-4" aria-hidden="true" />
                <span>Load Sample Chat to Try Now</span>
              </Button>
            </div>
          </div>
        ) : activeTab === "search" ? (
          /* ================= HYBRID SEARCH VIEW (CHUNK HITS) ================= */
          <div className="max-w-3xl mx-auto space-y-4">
            <form
              onSubmit={handleSearchSubmit}
              className="flex items-center gap-2"
            >
              <div className="flex-1">
                <TextInput
                  type="search"
                  value={searchInput}
                  disabled={isSearching}
                  onChange={(e) => setSearchInput(e.target.value)}
                  placeholder="Search keywords or semantic concepts (e.g. Invoice #402, totebag price)..."
                  className="text-sm"
                />
              </div>
              <Button
                type="submit"
                variant="primary"
                size="md"
                disabled={isSearching || !searchInput.trim()}
              >
                {isSearching ? (
                  <>
                    <Spinner size="sm" />
                    <span>Searching...</span>
                  </>
                ) : (
                  <>
                    <Search className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Search</span>
                  </>
                )}
              </Button>
              {hasSearched && (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    setSearchInput("");
                    onClearSearch();
                  }}
                >
                  Clear
                </Button>
              )}
            </form>

            {searchError && <Alert variant="error">{searchError}</Alert>}

            {!hasSearched ? (
              <div className="py-6 space-y-4">
                <EmptyState
                  title="Hybrid Search (FTS5 + Semantic Embeddings)"
                  description="Finds and ranks matching conversational chunks using SQLite FTS5 BM25 keyword search + MiniLM cosine similarity fused with Reciprocal Rank Fusion."
                />
                <div className="space-y-2">
                  <p className="text-xs font-medium text-muted-foreground text-center">
                    Try searching
                  </p>
                  <div className="flex flex-wrap justify-center gap-2">
                    {STARTER_SEARCHES.map((term) => (
                      <Button
                        key={term}
                        variant="secondary"
                        size="xs"
                        disabled={isSearching}
                        onClick={() => {
                          setSearchInput(term);
                          onRunHybridSearch(term);
                        }}
                      >
                        <Search className="h-3 w-3" aria-hidden="true" />
                        <span>{term}</span>
                      </Button>
                    ))}
                  </div>
                </div>
              </div>
            ) : searchResults.length === 0 ? (
              <EmptyState
                title={`No chunk hits for "${searchQuery}"`}
                description="Try different keywords or clear active sender/date filters in the Config sidebar."
              />
            ) : (
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
                  <span>
                    Showing{" "}
                    <strong className="text-foreground">
                      {searchResults.length}
                    </strong>{" "}
                    ranked chunk hit{searchResults.length === 1 ? "" : "s"} for{" "}
                    <strong className="text-foreground">
                      &ldquo;{searchQuery}&rdquo;
                    </strong>
                  </span>
                  <span className="font-mono text-[11px]">
                    Ranked by RRF (FTS5 + Semantic)
                  </span>
                </div>

                {searchResults.map((chunk, idx) => {
                  const timeRange =
                    chunk.startTime === chunk.endTime
                      ? formatChunkTimestamp(chunk.startTime)
                      : `${formatChunkTimestamp(chunk.startTime)} → ${formatChunkTimestamp(chunk.endTime)}`;

                  return (
                    <Card key={chunk.id} contentClassName="p-4 space-y-2.5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-2">
                          <Badge variant="primary" mono>
                            Hit #{idx + 1}
                          </Badge>
                          <span className="font-mono text-[11px] text-muted-foreground">
                            {timeRange}
                          </span>
                        </div>

                        <div className="flex flex-wrap items-center gap-1.5">
                          <Badge
                            variant="neutral"
                            mono
                            title="Reciprocal Rank Fusion score"
                          >
                            RRF {chunk.rrfScore.toFixed(4)}
                          </Badge>
                          {chunk.ftsRank !== null && (
                            <Badge
                              variant="info"
                              mono
                              title="SQLite FTS5 BM25 rank"
                            >
                              FTS5 #{chunk.ftsRank}
                            </Badge>
                          )}
                          {chunk.vectorRank !== null && (
                            <Badge
                              variant="success"
                              mono
                              title="Semantic cosine similarity rank"
                            >
                              Semantic #{chunk.vectorRank}
                              {chunk.cosineScore !== null
                                ? ` (${(chunk.cosineScore * 100).toFixed(0)}%)`
                                : ""}
                            </Badge>
                          )}
                        </div>
                      </div>

                      {chunk.senders.length > 0 && (
                        <div className="flex flex-wrap items-center gap-1 text-[11px] text-muted-foreground">
                          <span>Participants:</span>
                          {chunk.senders.map((sender) => (
                            <span
                              key={sender}
                              className="rounded-full bg-surface-muted px-2 py-0.5 text-foreground"
                            >
                              {sender}
                            </span>
                          ))}
                        </div>
                      )}

                      <ChunkBubbles
                        content={chunk.content}
                        primarySender={primarySender}
                        senderColorMap={senderColorMap}
                        highlightQuery={searchQuery}
                      />
                    </Card>
                  );
                })}
              </div>
            )}
          </div>
        ) : activeTab === "transcript" ? (
          /* ================= CHAT BUBBLES TRANSCRIPT VIEW ================= */
          <div className="max-w-3xl mx-auto space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex-1 min-w-[200px]">
                <TextInput
                  type="search"
                  value={transcriptFilter}
                  onChange={(e) => setTranscriptFilter(e.target.value)}
                  placeholder="Filter loaded chat messages by keyword or sender..."
                  className="text-xs py-1.5"
                />
              </div>
              <Badge variant="neutral" mono>
                Showing {filteredTranscript.length} / {chatMessages.length} msgs
              </Badge>
            </div>

            {filteredTranscript.length === 0 ? (
              <EmptyState
                title="No messages match your filter"
                description="Try clearing the search box or sender filter in the Config sidebar."
              />
            ) : (
              <ChatThread className="pb-4">
                {filteredTranscript.map((msg, index) => {
                  const prev = filteredTranscript[index - 1];
                  const dateKey = getDateKey(msg.timestamp);
                  const showDateDivider =
                    !prev || getDateKey(prev.timestamp) !== dateKey;
                  const isSelf = msg.sender === primarySender;
                  const isConsecutiveSameSender =
                    Boolean(prev) &&
                    !showDateDivider &&
                    prev!.sender === msg.sender &&
                    msg.timestamp - prev!.timestamp <= 5 * 60 * 1000;
                  const senderColor =
                    senderColorMap.get(msg.sender) ?? "text-primary";

                  return (
                    <Fragment key={msg.id}>
                      {showDateDivider && (
                        <ChatDateDivider
                          label={formatDatePill(msg.timestamp)}
                        />
                      )}

                      <ChatBubble
                        align={isSelf ? "right" : "left"}
                        grouped={isConsecutiveSameSender}
                        sender={
                          !isConsecutiveSameSender ? msg.sender : undefined
                        }
                        senderClassName={senderColor}
                        timestamp={formatTimeShort(msg.timestamp)}
                      >
                        {msg.content}
                      </ChatBubble>
                    </Fragment>
                  );
                })}
              </ChatThread>
            )}
          </div>
        ) : (
          /* ================= AI Q&A CONVERSATIONAL VIEW ================= */
          <div className="max-w-3xl mx-auto space-y-4">
            {webGpu && !webGpu.supported ? (
              <Alert variant="warning">
                <div className="space-y-2">
                  <p className="font-semibold">
                    WebGPU not detected — AI Q&amp;A requires WebGPU
                  </p>
                  <p>
                    {webGpu.reason} You can still use{" "}
                    <strong>Hybrid Search</strong> (SQLite FTS5 + semantic
                    embeddings) on CPU/Wasm.
                  </p>
                  <Button
                    variant="secondary"
                    size="xs"
                    onClick={() => setActiveTab("search")}
                  >
                    <Search className="h-3 w-3" aria-hidden="true" />
                    <span>Switch to Hybrid Search</span>
                  </Button>
                </div>
              </Alert>
            ) : llmStatus !== "ready" ? (
              <div className="py-8 max-w-lg mx-auto">
                <Card contentClassName="p-6 space-y-4 text-center">
                  <div className="flex justify-center">
                    {llmStatus === "loading" ? (
                      <Spinner size="lg" />
                    ) : (
                      <Sparkles
                        className="h-7 w-7 text-primary"
                        aria-hidden="true"
                      />
                    )}
                  </div>
                  <div className="space-y-1">
                    <h3 className="font-serif text-base font-medium text-foreground">
                      {llmStatus === "loading"
                        ? "Downloading local AI model..."
                        : "Load a local WebLLM model for AI Q&A"}
                    </h3>
                    <p className="text-xs text-muted-foreground leading-relaxed">
                      {llmStatus === "loading"
                        ? llmProgressText || `Loading (${llmProgress}%)...`
                        : "Runs 100% locally on your GPU via WebGPU and caches offline (~1 GB). You can pick a model and answer style in the Config sidebar."}
                    </p>
                  </div>

                  {llmStatus === "loading" ? (
                    <Progress value={llmProgress} />
                  ) : (
                    <div className="flex flex-wrap justify-center gap-2">
                      <Button
                        variant="primary"
                        size="md"
                        onClick={onLoadLlm}
                      >
                        <Download className="h-4 w-4" aria-hidden="true" />
                        <span>Load AI Model</span>
                      </Button>
                      <Button
                        variant="secondary"
                        size="md"
                        onClick={() => setActiveTab("search")}
                      >
                        <Search className="h-4 w-4" aria-hidden="true" />
                        <span>Use Hybrid Search Instead</span>
                      </Button>
                    </div>
                  )}
                </Card>
              </div>
            ) : messages.length === 0 ? (
              <div className="py-8 space-y-5 max-w-2xl mx-auto">
                <EmptyState
                  title={`Ask AI about "${selectedChat.title}"`}
                  description="Each question retrieves the Top 5 chunks via Hybrid Search and streams a grounded answer with clickable [Chunk N] citations."
                />

                <div className="space-y-2">
                  <p className="text-xs font-medium text-muted-foreground text-center">
                    Suggested starter questions
                  </p>
                  <div className="flex flex-wrap justify-center gap-2">
                    {STARTER_PROMPTS.map((prompt) => (
                      <Button
                        key={prompt}
                        variant="secondary"
                        size="xs"
                        disabled={isQuerying}
                        onClick={() => onSubmitQuery(prompt)}
                      >
                        {prompt}
                      </Button>
                    ))}
                  </div>
                </div>
              </div>
            ) : (
              <div className="space-y-4">
                {messages.map((msg) => {
                  if (msg.role === "user") {
                    return (
                      <ChatBubble
                        key={msg.id}
                        align="right"
                        variant="primary"
                      >
                        {msg.content}
                      </ChatBubble>
                    );
                  }

                  const citations = msg.citations ?? [];
                  const highlighted = highlightedCitations[msg.id] ?? null;

                  return (
                    <Card key={msg.id} contentClassName="p-4 space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <Badge variant="primary" dot>
                          AI Answer
                        </Badge>
                        {msg.isStreaming && (
                          <span className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
                            <Spinner size="sm" />
                            <span>Generating...</span>
                          </span>
                        )}
                      </div>

                      {msg.error ? (
                        <Alert variant="error">{msg.error}</Alert>
                      ) : (
                        <div className="text-sm leading-relaxed text-foreground whitespace-pre-wrap">
                          {msg.content
                            ? renderWithCitationButtons(
                                msg.content,
                                citations.length,
                                (chunkNum) => {
                                  setHighlightedCitations((prev) => ({
                                    ...prev,
                                    [msg.id]:
                                      prev[msg.id] === chunkNum
                                        ? null
                                        : chunkNum,
                                  }));
                                }
                              )
                            : msg.isStreaming && (
                                <span className="text-muted-foreground text-xs">
                                  Retrieving relevant chunks via Hybrid Search...
                                </span>
                              )}
                        </div>
                      )}

                      <CitationPanel
                        citations={citations}
                        defaultExpanded={false}
                        highlightedIndex={highlighted}
                        onSelectCitation={(next) =>
                          setHighlightedCitations((prev) => ({
                            ...prev,
                            [msg.id]: next < 0 ? null : next,
                          }))
                        }
                      />
                    </Card>
                  );
                })}
                <div ref={threadEndRef} />
              </div>
            )}
          </div>
        )}
      </div>

      {/* Bottom-Pinned Conversational Composer (AI Q&A tab only) */}
      {activeTab === "ai" && selectedChat && canUseAi && (
        <ChatComposer
          value={chatInput}
          onChange={setChatInput}
          onSubmit={handleSendChat}
          onStop={onStopQuery}
          isSubmitting={isQuerying}
          placeholder="Ask a question about this chat... (Enter to send, Shift+Enter for newline)"
          submitLabel="Ask"
          stopLabel="Stop"
        />
      )}
    </main>
  );
}

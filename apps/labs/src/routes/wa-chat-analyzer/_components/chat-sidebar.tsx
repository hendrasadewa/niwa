import { useRef, useState, type DragEvent } from "react";
import { Link } from "react-router";
import {
  FileText,
  Filter,
  HardDrive,
  MessageSquare,
  SlidersHorizontal,
  Sparkles,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import {
  Alert,
  Badge,
  Button,
  Divider,
  FormField,
  Progress,
  SelectInput,
  Spinner,
  TextArea,
  TextInput,
} from "@niwa/ui/components";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@niwa/ui/primitives";
import { cn } from "@niwa/ui/utils";
import {
  DEFAULT_PROMPT_CONFIG,
  PROMPT_PRESETS,
  type ChatRecord,
  type EngineLoadStatus,
  type PromptConfig,
  type PromptPresetId,
  type SearchFilters,
  type WebLlmModelId,
} from "../../../features/wa-chat-analyzer/types";
import type { WebGpuSupportInfo } from "../../../features/wa-chat-analyzer/webgpu";
import type { IngestionState } from "../_hooks";
import { EngineStatusCard } from "./engine-status-card";

interface ChatSidebarProps {
  dbReady: boolean;
  chats: ChatRecord[];
  selectedChatId: string | null;
  senders: string[];
  filters: SearchFilters;
  onChangeFilters: (next: SearchFilters) => void;
  ingestion: IngestionState | null;
  ingestionNotice: string | null;
  onImportFile: (file: File) => void;
  onLoadSampleChat: () => void;
  onCancelIngestion: () => void;
  onSelectChat: (chatId: string) => void;
  onDeleteChat: (chatId: string) => void;
  webGpu: WebGpuSupportInfo | null;
  embeddingStatus: EngineLoadStatus;
  embeddingModelProgress: number;
  selectedModelId: WebLlmModelId;
  onSelectModelId: (modelId: WebLlmModelId) => void;
  llmStatus: EngineLoadStatus;
  llmProgress: number;
  llmProgressText: string;
  llmError: string | null;
  onLoadLlm: (modelId?: WebLlmModelId) => void;
  promptConfig: PromptConfig;
  onChangePromptConfig: (next: PromptConfig) => void;
  isCleaningUp: boolean;
  cleanupNotice: string | null;
  onClearAllChats: () => Promise<void>;
  onClearCachedModels: () => Promise<void>;
  onClearAllStorage: () => Promise<void>;
  onCloseDrawer?: () => void;
}

export function ChatSidebar({
  dbReady,
  chats,
  selectedChatId,
  senders,
  filters,
  onChangeFilters,
  ingestion,
  ingestionNotice,
  onImportFile,
  onLoadSampleChat,
  onCancelIngestion,
  onSelectChat,
  onDeleteChat,
  webGpu,
  embeddingStatus,
  embeddingModelProgress,
  selectedModelId,
  onSelectModelId,
  llmStatus,
  llmProgress,
  llmProgressText,
  llmError,
  onLoadLlm,
  promptConfig,
  onChangePromptConfig,
  isCleaningUp,
  cleanupNotice,
  onClearAllChats,
  onClearCachedModels,
  onClearAllStorage,
  onCloseDrawer,
}: ChatSidebarProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [confirmTarget, setConfirmTarget] = useState<
    "chats" | "models" | "all" | null
  >(null);

  const isBusy = Boolean(ingestion?.active) || !dbReady || isCleaningUp;
  const hasActiveFilters = Boolean(
    filters.sender || filters.dateFrom || filters.dateTo
  );

  function handleDrop(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();
    setIsDragging(false);
    if (isBusy) return;
    const file = event.dataTransfer.files[0];
    if (file) {
      onImportFile(file);
    }
  }

  return (
    <aside className="h-full bg-surface p-4 space-y-5 overflow-y-auto">
      {/* Drawer Header (mobile / narrow screens) */}
      {onCloseDrawer && (
        <div className="flex items-center justify-between gap-2 pb-1 border-b border-border lg:hidden">
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 rounded-full border border-border bg-surface-muted/70 px-3 py-1 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground"
          >
            <span aria-hidden="true">←</span>
            <span>Labs</span>
          </Link>
          <Button
            variant="ghost"
            size="xs"
            aria-label="Close config sidebar"
            onClick={onCloseDrawer}
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </Button>
        </div>
      )}

      {/* Upload Dropzone & Sample Button */}
      <section className="space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            Import Chat Export
          </h2>
          <Badge variant="neutral" mono>
            .txt
          </Badge>
        </div>

        <div
          onDragOver={(e) => {
            e.preventDefault();
            if (!isBusy) setIsDragging(true);
          }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={handleDrop}
          onClick={() => {
            if (!isBusy) fileInputRef.current?.click();
          }}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => {
            if ((e.key === "Enter" || e.key === " ") && !isBusy) {
              e.preventDefault();
              fileInputRef.current?.click();
            }
          }}
          className={cn(
            "flex flex-col items-center justify-center gap-1.5 rounded-[var(--radius-xl)] border border-dashed px-4 py-5 text-center transition-colors cursor-pointer",
            isDragging
              ? "border-primary bg-primary-soft/40"
              : "border-border-strong/70 bg-surface-muted/40 hover:border-primary/60 hover:bg-surface-muted/70",
            isBusy && "pointer-events-none opacity-60"
          )}
        >
          <Upload className="h-5 w-5 text-primary" aria-hidden="true" />
          <p className="text-xs font-medium text-foreground">
            Drop WhatsApp <code className="font-mono">.txt</code> or click to
            browse
          </p>
          <p className="text-[11px] text-muted-foreground">
            Android &amp; iOS exports · Processed 100% locally
          </p>
          <input
            ref={fileInputRef}
            type="file"
            accept=".txt,text/plain"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) onImportFile(file);
              e.target.value = "";
            }}
          />
        </div>

        <Button
          variant="soft"
          size="sm"
          className="w-full"
          disabled={isBusy}
          onClick={onLoadSampleChat}
        >
          <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Load Sample Chat (~150 msgs)</span>
        </Button>

        {ingestion && (
          <div className="rounded-[var(--radius-lg)] border border-border bg-surface p-3 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-foreground truncate">
                {ingestion.stage === "loading-model"
                  ? `Loading MiniLM model (${ingestion.modelProgress}%)...`
                  : ingestion.stage === "embedding"
                    ? `Embedding chunk ${ingestion.completed} / ${ingestion.total}...`
                    : ingestion.stage === "saving"
                      ? "Saving to OPFS SQLite..."
                      : "Parsing WhatsApp export..."}
              </span>
              <Button
                variant="ghost"
                size="xs"
                onClick={onCancelIngestion}
                title="Cancel indexing"
              >
                <X className="h-3 w-3" aria-hidden="true" />
                <span>Cancel</span>
              </Button>
            </div>
            <Progress
              value={
                ingestion.stage === "loading-model"
                  ? ingestion.modelProgress
                  : ingestion.total > 0
                    ? ingestion.completed
                    : 0
              }
              max={
                ingestion.stage === "loading-model"
                  ? 100
                  : Math.max(1, ingestion.total)
              }
            />
          </div>
        )}

        {ingestionNotice && !ingestion && (
          <Alert variant="info" className="text-[11px] py-2 px-3">
            {ingestionNotice}
          </Alert>
        )}
      </section>

      <Divider />

      {/* Saved Chats List */}
      <section className="space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <h2 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            <MessageSquare className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Saved Chats</span>
          </h2>
          <Badge variant="neutral" mono>
            {chats.length}
          </Badge>
        </div>

        {chats.length === 0 ? (
          <p className="rounded-[var(--radius-lg)] border border-border/70 bg-surface-muted/30 px-3 py-3 text-xs text-muted-foreground">
            No chats saved yet. Load the sample chat or drop a WhatsApp{" "}
            <code className="font-mono">.txt</code> export above.
          </p>
        ) : (
          <ul className="space-y-1.5">
            {chats.map((chat) => {
              const isSelected = chat.id === selectedChatId;
              return (
                <li
                  key={chat.id}
                  className={cn(
                    "group flex items-center justify-between gap-2 rounded-[var(--radius-lg)] border px-3 py-2 transition-colors",
                    isSelected
                      ? "border-primary/60 bg-primary-soft/45"
                      : "border-border bg-surface hover:border-border-strong"
                  )}
                >
                  <button
                    type="button"
                    onClick={() => onSelectChat(chat.id)}
                    className="min-w-0 flex-1 text-left cursor-pointer"
                  >
                    <div className="flex items-center gap-1.5">
                      <FileText
                        className="h-3.5 w-3.5 shrink-0 text-primary"
                        aria-hidden="true"
                      />
                      <span className="truncate text-xs font-medium text-foreground">
                        {chat.title}
                      </span>
                    </div>
                    <p className="mt-0.5 text-[11px] text-muted-foreground">
                      {chat.messageCount.toLocaleString()} msgs ·{" "}
                      {chat.chunkCount.toLocaleString()} chunks
                    </p>
                  </button>

                  <Button
                    variant="ghost"
                    size="xs"
                    aria-label={`Delete ${chat.title}`}
                    onClick={() => onDeleteChat(chat.id)}
                    className="shrink-0 opacity-70 hover:text-danger-foreground hover:opacity-100"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  </Button>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <Divider />

      {/* Search Filters */}
      <section className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h2 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            <Filter className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Search Filters</span>
          </h2>
          {hasActiveFilters && (
            <Button
              variant="ghost"
              size="xs"
              onClick={() =>
                onChangeFilters({ sender: "", dateFrom: "", dateTo: "" })
              }
            >
              Clear
            </Button>
          )}
        </div>

        <FormField label="Sender" htmlFor="filter-sender">
          <SelectInput
            id="filter-sender"
            value={filters.sender}
            disabled={!selectedChatId || senders.length === 0}
            onChange={(e) =>
              onChangeFilters({ ...filters, sender: e.target.value })
            }
            className="text-xs py-1.5"
          >
            <option value="">All participants ({senders.length})</option>
            {senders.map((sender) => (
              <option key={sender} value={sender}>
                {sender}
              </option>
            ))}
          </SelectInput>
        </FormField>

        <div className="grid grid-cols-2 gap-2">
          <FormField label="From" htmlFor="filter-date-from">
            <TextInput
              id="filter-date-from"
              type="date"
              value={filters.dateFrom}
              disabled={!selectedChatId}
              onChange={(e) =>
                onChangeFilters({ ...filters, dateFrom: e.target.value })
              }
              className="text-xs py-1.5 px-2.5"
            />
          </FormField>

          <FormField label="To" htmlFor="filter-date-to">
            <TextInput
              id="filter-date-to"
              type="date"
              value={filters.dateTo}
              disabled={!selectedChatId}
              onChange={(e) =>
                onChangeFilters({ ...filters, dateTo: e.target.value })
              }
              className="text-xs py-1.5 px-2.5"
            />
          </FormField>
        </div>
      </section>

      <Divider />

      {/* Engine Status Card */}
      <EngineStatusCard
        webGpu={webGpu}
        embeddingStatus={embeddingStatus}
        embeddingModelProgress={embeddingModelProgress}
        selectedModelId={selectedModelId}
        onSelectModelId={onSelectModelId}
        llmStatus={llmStatus}
        llmProgress={llmProgress}
        llmProgressText={llmProgressText}
        llmError={llmError}
        onLoadLlm={onLoadLlm}
      />

      <Divider />

      {/* Simple Prompt Style Config */}
      <section className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h2 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Answer Style</span>
          </h2>
          {(promptConfig.preset !== DEFAULT_PROMPT_CONFIG.preset ||
            promptConfig.customInstruction.trim().length > 0) && (
            <Button
              variant="ghost"
              size="xs"
              onClick={() => onChangePromptConfig(DEFAULT_PROMPT_CONFIG)}
            >
              Reset
            </Button>
          )}
        </div>

        <FormField label="Preset" htmlFor="prompt-preset">
          <SelectInput
            id="prompt-preset"
            value={promptConfig.preset}
            onChange={(e) =>
              onChangePromptConfig({
                ...promptConfig,
                preset: e.target.value as PromptPresetId,
              })
            }
            className="text-xs py-1.5"
          >
            {PROMPT_PRESETS.map((preset) => (
              <option key={preset.id} value={preset.id}>
                {preset.label}
              </option>
            ))}
          </SelectInput>
        </FormField>

        <FormField
          label={
            promptConfig.preset === "custom"
              ? "Your instruction"
              : "Extra note (optional)"
          }
          htmlFor="prompt-custom-note"
          hint="Citations ([Chunk N]) and chat-only grounding stay enforced automatically."
        >
          <TextArea
            id="prompt-custom-note"
            rows={2}
            value={promptConfig.customInstruction}
            onChange={(e) =>
              onChangePromptConfig({
                ...promptConfig,
                customInstruction: e.target.value,
              })
            }
            placeholder='e.g. "Always reply in Bahasa Indonesia" or "Focus on prices & deadlines"'
            className="min-h-[56px] resize-none text-xs"
          />
        </FormField>
      </section>

      <Divider />

      {/* Storage & Cleanup */}
      <section className="space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <h2 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            <HardDrive className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Storage Cleanup</span>
          </h2>
        </div>

        <p className="text-[11px] leading-relaxed text-muted-foreground">
          Free local OPFS SQLite space or purge cached WebLLM &amp; MiniLM
          weights from browser Cache Storage.
        </p>

        <div className="grid grid-cols-2 gap-2">
          <Button
            variant="secondary"
            size="xs"
            disabled={isBusy || chats.length === 0}
            onClick={() => setConfirmTarget("chats")}
          >
            <Trash2 className="h-3 w-3" aria-hidden="true" />
            <span>Clear Chats</span>
          </Button>
          <Button
            variant="secondary"
            size="xs"
            disabled={isBusy}
            onClick={() => setConfirmTarget("models")}
          >
            <Trash2 className="h-3 w-3" aria-hidden="true" />
            <span>Clear Models</span>
          </Button>
        </div>

        <Button
          variant="danger"
          size="xs"
          className="w-full"
          disabled={isBusy}
          onClick={() => setConfirmTarget("all")}
        >
          {isCleaningUp ? (
            <>
              <Spinner size="sm" />
              <span>Cleaning up...</span>
            </>
          ) : (
            <>
              <Trash2 className="h-3 w-3" aria-hidden="true" />
              <span>Clean Up Chats &amp; Models</span>
            </>
          )}
        </Button>

        {cleanupNotice && (
          <Alert variant="info" className="text-[11px] py-2 px-3">
            {cleanupNotice}
          </Alert>
        )}
      </section>

      <Dialog
        open={confirmTarget !== null}
        onOpenChange={(open) => {
          if (!open && !isCleaningUp) setConfirmTarget(null);
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {confirmTarget === "chats"
                ? "Clear all saved chats?"
                : confirmTarget === "models"
                  ? "Clear all cached AI models?"
                  : "Clean up all chats & cached models?"}
            </DialogTitle>
            <DialogDescription>
              {confirmTarget === "chats"
                ? "This deletes every imported chat, message, chunk, and FTS5 index from your local SQLite OPFS database and vacuums the file."
                : confirmTarget === "models"
                  ? "This unloads active model workers and deletes cached WebLLM and MiniLM weights from browser Cache Storage. You will need to re-download them to run AI Q&A or indexing again."
                  : "This permanently deletes all saved chats from local SQLite OPFS storage AND purges all cached WebLLM & MiniLM model weights from browser storage."}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              variant="secondary"
              size="sm"
              disabled={isCleaningUp}
              onClick={() => setConfirmTarget(null)}
            >
              Cancel
            </Button>
            <Button
              variant="danger"
              size="sm"
              disabled={isCleaningUp}
              onClick={() => {
                const target = confirmTarget;
                setConfirmTarget(null);
                if (target === "chats") {
                  void onClearAllChats();
                } else if (target === "models") {
                  void onClearCachedModels();
                } else if (target === "all") {
                  void onClearAllStorage();
                }
              }}
            >
              Confirm Clean Up
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </aside>
  );
}

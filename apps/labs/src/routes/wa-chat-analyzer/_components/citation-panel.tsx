import { useState } from "react";
import { ChevronDown, ChevronRight, Quote } from "lucide-react";
import { Badge } from "@niwa/ui/components";
import { cn } from "@niwa/ui/utils";
import { formatChunkTimestamp } from "../../../features/wa-chat-analyzer/chunker";
import type { RetrievedChunk } from "../../../features/wa-chat-analyzer/types";
import { ChunkBubbles } from "./chunk-bubbles";

interface CitationPanelProps {
  citations: RetrievedChunk[];
  defaultExpanded?: boolean;
  highlightedIndex: number | null;
  onSelectCitation?: (index: number) => void;
}

export function CitationPanel({
  citations,
  defaultExpanded = false,
  highlightedIndex,
  onSelectCitation,
}: CitationPanelProps) {
  const [isOpen, setIsOpen] = useState(defaultExpanded);

  if (citations.length === 0) return null;

  const effectiveOpen = isOpen || highlightedIndex !== null;

  return (
    <div className="mt-3 rounded-[var(--radius-lg)] border border-border bg-surface-muted/40 overflow-hidden">
      <button
        type="button"
        onClick={() => {
          if (effectiveOpen && highlightedIndex !== null) {
            onSelectCitation?.(-1);
          }
          setIsOpen((prev) => !prev);
        }}
        className="flex w-full items-center justify-between gap-2 px-3.5 py-2 text-left text-xs font-medium text-muted-foreground transition-colors hover:bg-surface-muted/70 hover:text-foreground cursor-pointer"
      >
        <span className="inline-flex items-center gap-1.5">
          {effectiveOpen ? (
            <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
          ) : (
            <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
          )}
          <Quote className="h-3.5 w-3.5" aria-hidden="true" />
          <span>
            Sources &amp; Citations ({citations.length} chunk
            {citations.length === 1 ? "" : "s"})
          </span>
        </span>
        <span className="text-[11px] text-muted-foreground">
          {effectiveOpen ? "Hide excerpts" : "Inspect raw chat"}
        </span>
      </button>

      {effectiveOpen && (
        <div className="divide-y divide-border border-t border-border">
          {citations.map((chunk, idx) => {
            const chunkNumber = idx + 1;
            const isHighlighted = highlightedIndex === chunkNumber;
            const timeRange =
              chunk.startTime === chunk.endTime
                ? formatChunkTimestamp(chunk.startTime)
                : `${formatChunkTimestamp(chunk.startTime)} → ${formatChunkTimestamp(chunk.endTime)}`;

            return (
              <div
                key={chunk.id}
                className={cn(
                  "p-3.5 space-y-2 transition-colors",
                  isHighlighted
                    ? "bg-primary-soft/50 ring-1 ring-inset ring-primary/40"
                    : "bg-surface/60"
                )}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <Badge
                      variant={isHighlighted ? "primary" : "neutral"}
                      mono
                    >
                      Chunk {chunkNumber}
                    </Badge>
                    <span className="text-[11px] font-mono text-muted-foreground">
                      {timeRange}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5">
                    <Badge variant="neutral" mono title="Reciprocal Rank Fusion score">
                      RRF {chunk.rrfScore.toFixed(4)}
                    </Badge>
                    {chunk.ftsRank !== null && (
                      <Badge variant="info" mono title="SQLite FTS5 BM25 rank">
                        FTS5 #{chunk.ftsRank}
                      </Badge>
                    )}
                    {chunk.vectorRank !== null && (
                      <Badge
                        variant="success"
                        mono
                        title="Cosine similarity rank"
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

                <ChunkBubbles content={chunk.content} />
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

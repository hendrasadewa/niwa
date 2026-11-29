import type { ChatChunkDraft, ParsedMessage } from "./types";

const DEFAULT_MAX_GAP_MS = 15 * 60 * 1000; // 15 minutes
const DEFAULT_MAX_WORDS = 200; // Safe within 256-token limit of all-MiniLM-L6-v2

export interface ChunkerOptions {
  maxGapMs?: number;
  maxWords?: number;
}

function pad2(n: number): string {
  return String(n).padStart(2, "0");
}

export function formatChunkTimestamp(timestampMs: number): string {
  const d = new Date(timestampMs);
  const year = d.getFullYear();
  const month = pad2(d.getMonth() + 1);
  const day = pad2(d.getDate());
  const hours = pad2(d.getHours());
  const minutes = pad2(d.getMinutes());
  return `${year}-${month}-${day} ${hours}:${minutes}`;
}

export function countWords(text: string): number {
  const trimmed = text.trim();
  if (!trimmed) return 0;
  return trimmed.split(/\s+/).length;
}

function formatMessageLine(msg: ParsedMessage): string {
  return `[${formatChunkTimestamp(msg.timestamp)}] ${msg.sender}: ${msg.content}`;
}

/**
 * Groups parsed WhatsApp messages into conversational chunks using a 15-minute
 * silence boundary and a ~200-word ceiling so embeddings stay within the
 * 256-token context window of `all-MiniLM-L6-v2`.
 */
export function chunkMessages(
  messages: readonly ParsedMessage[],
  options?: ChunkerOptions
): ChatChunkDraft[] {
  if (messages.length === 0) return [];

  const maxGapMs = options?.maxGapMs ?? DEFAULT_MAX_GAP_MS;
  const maxWords = options?.maxWords ?? DEFAULT_MAX_WORDS;

  const chunks: ChatChunkDraft[] = [];

  let currentLines: string[] = [];
  let currentSenders = new Set<string>();
  let currentStart = 0;
  let currentEnd = 0;
  let currentWords = 0;

  function flush(): void {
    if (currentLines.length === 0) return;
    chunks.push({
      startTime: currentStart,
      endTime: currentEnd,
      senders: Array.from(currentSenders),
      content: currentLines.join("\n"),
      wordCount: currentWords,
    });
    currentLines = [];
    currentSenders = new Set<string>();
    currentStart = 0;
    currentEnd = 0;
    currentWords = 0;
  }

  for (const msg of messages) {
    const line = formatMessageLine(msg);
    const lineWords = countWords(line);

    const hasOpenChunk = currentLines.length > 0;
    const exceedsGap = hasOpenChunk && msg.timestamp - currentEnd > maxGapMs;
    const exceedsWords = hasOpenChunk && currentWords + lineWords > maxWords;

    if (exceedsGap || exceedsWords) {
      flush();
    }

    if (currentLines.length === 0) {
      currentStart = msg.timestamp;
    }
    currentEnd = msg.timestamp;
    currentSenders.add(msg.sender);
    currentLines.push(line);
    currentWords += lineWords;
  }

  flush();
  return chunks;
}

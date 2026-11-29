import { Fragment } from "react";
import { ChatBubble, ChatThread } from "@niwa/ui/components";

const CHUNK_LINE_RE = /^\[(\d{4}-\d{2}-\d{2})\s+(\d{2}:\d{2})\]\s+([^:]+):\s+(.*)$/;

const SENDER_NAME_COLORS = [
  "text-primary",
  "text-info-foreground",
  "text-warning-foreground",
  "text-success-foreground",
] as const;

interface ParsedChunkLine {
  date: string;
  time: string;
  sender: string;
  text: string;
}

function parseChunkContent(content: string): ParsedChunkLine[] {
  const lines = content.split("\n");
  const result: ParsedChunkLine[] = [];

  for (const line of lines) {
    const match = CHUNK_LINE_RE.exec(line);
    if (match) {
      result.push({
        date: match[1] ?? "",
        time: match[2] ?? "",
        sender: (match[3] ?? "").trim(),
        text: match[4] ?? "",
      });
    } else if (result.length > 0 && line.trim().length > 0) {
      const prev = result[result.length - 1]!;
      prev.text = `${prev.text}\n${line}`;
    } else if (line.trim().length > 0) {
      result.push({
        date: "",
        time: "",
        sender: "",
        text: line,
      });
    }
  }

  return result;
}

function highlightTokens(text: string, query?: string) {
  if (!query?.trim()) return text;
  const tokens = Array.from(
    new Set(
      query
        .match(/[\p{L}\p{N}_]+/gu)
        ?.filter((t) => t.length >= 2)
        .map((t) => t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")) ?? []
    )
  ).slice(0, 8);

  if (tokens.length === 0) return text;
  const re = new RegExp(`(${tokens.join("|")})`, "gi");
  const parts = text.split(re);

  return parts.map((part, i) =>
    i % 2 === 1 ? (
      <mark
        key={i}
        className="rounded-xs bg-primary-soft px-0.5 text-primary-soft-foreground"
      >
        {part}
      </mark>
    ) : (
      <Fragment key={i}>{part}</Fragment>
    )
  );
}

interface ChunkBubblesProps {
  content: string;
  primarySender?: string | null;
  senderColorMap?: Map<string, string>;
  highlightQuery?: string;
}

export function ChunkBubbles({
  content,
  primarySender,
  senderColorMap,
  highlightQuery,
}: ChunkBubblesProps) {
  const messages = parseChunkContent(content);

  if (messages.length === 0) {
    return null;
  }

  const localColorMap = new Map<string, string>(senderColorMap);
  let nextColorIdx = localColorMap.size;
  for (const msg of messages) {
    if (msg.sender && !localColorMap.has(msg.sender)) {
      localColorMap.set(
        msg.sender,
        SENDER_NAME_COLORS[nextColorIdx % SENDER_NAME_COLORS.length] ??
          "text-primary"
      );
      nextColorIdx += 1;
    }
  }

  const resolvedPrimary = primarySender ?? messages[0]?.sender ?? null;

  return (
    <ChatThread variant="surface">
      {messages.map((msg, idx) => {
        const prev = messages[idx - 1];
        const isSelf = Boolean(msg.sender && msg.sender === resolvedPrimary);
        const isConsecutive =
          Boolean(prev) &&
          Boolean(msg.sender) &&
          prev!.sender === msg.sender &&
          prev!.date === msg.date;
        const senderColor = localColorMap.get(msg.sender) ?? "text-primary";

        return (
          <ChatBubble
            key={`${idx}-${msg.time}-${msg.sender}`}
            align={isSelf ? "right" : "left"}
            compact
            grouped={isConsecutive}
            sender={msg.sender && !isConsecutive ? msg.sender : undefined}
            senderClassName={senderColor}
            timestamp={msg.time || undefined}
          >
            {highlightTokens(msg.text, highlightQuery)}
          </ChatBubble>
        );
      })}
    </ChatThread>
  );
}

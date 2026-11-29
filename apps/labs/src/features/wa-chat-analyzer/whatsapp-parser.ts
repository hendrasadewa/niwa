import type { ParsedMessage, ParseWhatsAppResult } from "./types";

const INVISIBLE_MARKS_RE = /^[\ufeff\u200e\u200f\u202a-\u202e]+/;
const INLINE_INVISIBLE_RE = /[\u200e\u200f\u202a-\u202e]/g;

// Android: "12/10/26, 14.02 - Sender: Message" or "10/12/2026, 2:02 PM - Sender: Message"
const ANDROID_LINE_RE =
  /^(\d{1,2})[/.-](\d{1,2})[/.-](\d{2,4}),?\s+(\d{1,2})[:.](\d{2})(?:[:.](\d{2}))?(?:[\s\u202f]*(AM|PM|am|pm))?\s+-\s+(.*)$/;

// iOS: "[12/10/26, 14.02.15] Sender: Message" or "[10/12/2026, 2:02:15 PM] Sender: Message"
const IOS_LINE_RE =
  /^\[(\d{1,2})[/.-](\d{1,2})[/.-](\d{2,4}),?\s+(\d{1,2})[:.](\d{2})(?:[:.](\d{2}))?(?:[\s\u202f]*(AM|PM|am|pm))?\]\s+(.*)$/;

const SYSTEM_CONTENT_PATTERNS: readonly RegExp[] = [
  /^<media omitted>$/i,
  /^(image|video|audio|sticker|gif|document|contact card|location) omitted$/i,
  /^messages and calls are end-to-end encrypted/i,
  /^this message was deleted\.?$/i,
  /^you deleted this message\.?$/i,
  /^pesan ini (telah )?dihapus\.?$/i,
  /^anda menghapus pesan ini\.?$/i,
  /^waiting for this message/i,
  /^missed (voice|video) call$/i,
  /^null$/i,
];

interface RawHeaderMatch {
  part1: number;
  part2: number;
  yearRaw: number;
  hourRaw: number;
  minute: number;
  second: number;
  ampm?: string;
  body: string;
  usesDotTime: boolean;
}

function matchHeaderLine(line: string): RawHeaderMatch | null {
  const cleaned = line.replace(INVISIBLE_MARKS_RE, "");

  const iosMatch = IOS_LINE_RE.exec(cleaned);
  if (iosMatch) {
    return {
      part1: Number(iosMatch[1]),
      part2: Number(iosMatch[2]),
      yearRaw: Number(iosMatch[3]),
      hourRaw: Number(iosMatch[4]),
      minute: Number(iosMatch[5]),
      second: iosMatch[6] ? Number(iosMatch[6]) : 0,
      ampm: iosMatch[7],
      body: (iosMatch[8] ?? "").replace(INLINE_INVISIBLE_RE, ""),
      usesDotTime: cleaned.includes("."),
    };
  }

  const androidMatch = ANDROID_LINE_RE.exec(cleaned);
  if (androidMatch) {
    return {
      part1: Number(androidMatch[1]),
      part2: Number(androidMatch[2]),
      yearRaw: Number(androidMatch[3]),
      hourRaw: Number(androidMatch[4]),
      minute: Number(androidMatch[5]),
      second: androidMatch[6] ? Number(androidMatch[6]) : 0,
      ampm: androidMatch[7],
      body: (androidMatch[8] ?? "").replace(INLINE_INVISIBLE_RE, ""),
      usesDotTime: /\d{1,2}\.\d{2}/.test(cleaned),
    };
  }

  return null;
}

function detectDateOrder(lines: string[]): "DMY" | "MDY" {
  let hasAmPm = false;
  let hasDotTime = false;

  for (const line of lines) {
    const m = matchHeaderLine(line);
    if (!m) continue;
    if (m.part1 > 12) return "DMY";
    if (m.part2 > 12) return "MDY";
    if (m.ampm) hasAmPm = true;
    if (m.usesDotTime) hasDotTime = true;
  }

  if (hasAmPm && !hasDotTime) return "MDY";
  return "DMY";
}

function buildTimestamp(
  match: RawHeaderMatch,
  dateOrder: "DMY" | "MDY"
): number {
  const year = match.yearRaw < 100 ? 2000 + match.yearRaw : match.yearRaw;
  const day = dateOrder === "DMY" ? match.part1 : match.part2;
  const month = dateOrder === "DMY" ? match.part2 : match.part1;

  let hour = match.hourRaw;
  if (match.ampm) {
    const upper = match.ampm.toUpperCase();
    if (upper === "PM" && hour < 12) hour += 12;
    if (upper === "AM" && hour === 12) hour = 0;
  }

  return new Date(year, month - 1, day, hour, match.minute, match.second).getTime();
}

function isSystemContent(content: string): boolean {
  const trimmed = content.trim();
  if (!trimmed) return true;
  return SYSTEM_CONTENT_PATTERNS.some((pattern) => pattern.test(trimmed));
}

function splitSenderAndContent(
  body: string
): { sender: string; content: string } | null {
  const separatorIdx = body.indexOf(": ");
  if (separatorIdx <= 0) {
    return null;
  }
  const sender = body.slice(0, separatorIdx).trim();
  const content = body.slice(separatorIdx + 2).trim();
  if (!sender) return null;
  return { sender, content };
}

/**
 * Parses a standard WhatsApp `.txt` export (Android 24h/12h and iOS formats),
 * merging multi-line messages and filtering out system/omitted-media notices.
 */
export function parseWhatsAppExport(rawText: string): ParseWhatsAppResult {
  const normalized = rawText.replace(/\r\n/g, "\n").replace(/\r/g, "\n");
  const lines = normalized.split("\n");
  const dateOrder = detectDateOrder(lines);

  const messages: ParsedMessage[] = [];
  let skippedSystemCount = 0;
  let activeMessage: ParsedMessage | null = null;

  for (const rawLine of lines) {
    const header = matchHeaderLine(rawLine);

    if (header) {
      const split = splitSenderAndContent(header.body);
      if (!split || isSystemContent(split.content)) {
        skippedSystemCount += 1;
        activeMessage = null;
        continue;
      }

      const timestamp = buildTimestamp(header, dateOrder);
      const nextMessage: ParsedMessage = {
        sender: split.sender,
        timestamp,
        content: split.content,
      };
      messages.push(nextMessage);
      activeMessage = nextMessage;
      continue;
    }

    // Continuation line of a multi-line message
    const cleanedContinuation = rawLine.replace(INLINE_INVISIBLE_RE, "");
    if (activeMessage && cleanedContinuation.trim().length > 0) {
      activeMessage.content = `${activeMessage.content}\n${cleanedContinuation}`;
    }
  }

  return {
    messages,
    skippedSystemCount,
    totalLines: lines.length,
  };
}

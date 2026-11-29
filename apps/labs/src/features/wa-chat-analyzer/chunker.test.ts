import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { chunkMessages } from "./chunker.ts";
import { parseWhatsAppExport } from "./whatsapp-parser.ts";
import { SAMPLE_WHATSAPP_EXPORT } from "./sample-chat.ts";
import type { ParsedMessage } from "./types.ts";

describe("chunkMessages", () => {
  it("groups messages within 15 minutes and splits on >15-minute gaps", () => {
    const base = new Date(2026, 9, 12, 14, 0, 0).getTime();
    const messages: ParsedMessage[] = [
      { sender: "Budi", timestamp: base, content: "Invoice #402 sudah dibayar ya" },
      { sender: "Ani", timestamp: base + 2 * 60_000, content: "Oke siap, saya cek mutasi dulu" },
      { sender: "Raka", timestamp: base + 30 * 60_000, content: "Update mockup baru nih" },
    ];

    const chunks = chunkMessages(messages);
    assert.equal(chunks.length, 2);
    assert.deepEqual(chunks[0]?.senders, ["Budi", "Ani"]);
    assert.equal(chunks[0]?.startTime, base);
    assert.equal(chunks[0]?.endTime, base + 2 * 60_000);
    assert.match(chunks[0]!.content, /^\[2026-10-12 14:00\] Budi: Invoice #402/);
    assert.deepEqual(chunks[1]?.senders, ["Raka"]);
  });

  it("caps chunk word count around maxWords even within 15 minutes", () => {
    const base = new Date(2026, 9, 12, 10, 0, 0).getTime();
    const longSentence = Array.from({ length: 60 }, (_, i) => `word${i}`).join(" ");
    const messages: ParsedMessage[] = Array.from({ length: 6 }, (_, i) => ({
      sender: i % 2 === 0 ? "Budi" : "Ani",
      timestamp: base + i * 60_000,
      content: longSentence,
    }));

    const chunks = chunkMessages(messages, { maxWords: 200 });
    assert.ok(chunks.length >= 2, `Expected >= 2 chunks, got ${chunks.length}`);
    for (const chunk of chunks) {
      assert.ok(chunk.wordCount <= 200, `Expected <= 200 words, got ${chunk.wordCount}`);
    }
  });

  it("chunks the bundled sample chat into well-sized windows", () => {
    const parsed = parseWhatsAppExport(SAMPLE_WHATSAPP_EXPORT);
    const chunks = chunkMessages(parsed.messages);
    assert.ok(chunks.length >= 12, `Expected >= 12 chunks, got ${chunks.length}`);
    for (const chunk of chunks) {
      assert.ok(chunk.senders.length >= 1);
      assert.ok(chunk.startTime <= chunk.endTime);
    }
  });
});

import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { parseWhatsAppExport } from "./whatsapp-parser.ts";
import { SAMPLE_WHATSAPP_EXPORT } from "./sample-chat.ts";

describe("parseWhatsAppExport", () => {
  it("parses Android 24-hour dot-separated format and filters system messages", () => {
    const raw = [
      "12/10/26, 14.00 - Messages and calls are end-to-end encrypted.",
      "12/10/26, 14.02 - Budi: Invoice #402 sudah dibayar ya",
      "12/10/26, 14.03 - Budi: <Media omitted>",
      "12/10/26, 14.04 - Ani: Oke siap, saya cek mutasi dulu",
      "12/10/26, 14.05 - Budi added Raka",
    ].join("\n");

    const result = parseWhatsAppExport(raw);
    assert.equal(result.messages.length, 2);
    assert.equal(result.skippedSystemCount, 3);
    assert.equal(result.messages[0]?.sender, "Budi");
    assert.equal(result.messages[0]?.content, "Invoice #402 sudah dibayar ya");
    assert.equal(result.messages[1]?.sender, "Ani");

    const d = new Date(result.messages[0]!.timestamp);
    assert.equal(d.getFullYear(), 2026);
    assert.equal(d.getMonth(), 9); // October (0-indexed)
    assert.equal(d.getDate(), 12);
    assert.equal(d.getHours(), 14);
    assert.equal(d.getMinutes(), 2);
  });

  it("parses Android 12-hour AM/PM US format (MM/DD/YY)", () => {
    const raw = [
      "10/25/26, 9:15 AM - Alice: Morning, ready for launch?",
      "10/25/26, 12:30 PM - Bob: Yes, all good!",
      "10/25/26, 12:05 AM - Alice: Midnight check",
    ].join("\n");

    const result = parseWhatsAppExport(raw);
    assert.equal(result.messages.length, 3);
    const d0 = new Date(result.messages[0]!.timestamp);
    const d1 = new Date(result.messages[1]!.timestamp);
    const d2 = new Date(result.messages[2]!.timestamp);
    assert.equal(d0.getMonth(), 9);
    assert.equal(d0.getDate(), 25);
    assert.equal(d0.getHours(), 9);
    assert.equal(d1.getHours(), 12);
    assert.equal(d2.getHours(), 0);
  });

  it("parses iOS bracket format with invisible LTR marks and multi-line messages", () => {
    const raw = [
      "\u200e[15/10/26, 10.30.05] Ani: Update harga:",
      "- Totebag: Rp 115.000",
      "- Tumbler: Rp 185.000",
      "\u200e[15/10/26, 10.31.12] Raka: \u200eimage omitted",
      "\u200e[15/10/26, 10.32.00] Budi: Sip, deal!",
    ].join("\r\n");

    const result = parseWhatsAppExport(raw);
    assert.equal(result.messages.length, 2);
    assert.equal(result.skippedSystemCount, 1);
    assert.equal(
      result.messages[0]?.content,
      "Update harga:\n- Totebag: Rp 115.000\n- Tumbler: Rp 185.000"
    );
    assert.equal(result.messages[1]?.sender, "Budi");
    assert.equal(result.messages[1]?.content, "Sip, deal!");
  });

  it("parses the bundled sample chat cleanly", () => {
    const result = parseWhatsAppExport(SAMPLE_WHATSAPP_EXPORT);
    assert.ok(result.messages.length >= 100, `Expected >= 100 messages, got ${result.messages.length}`);
    assert.equal(result.skippedSystemCount, 2); // encryption notice + <Media omitted>
  });
});

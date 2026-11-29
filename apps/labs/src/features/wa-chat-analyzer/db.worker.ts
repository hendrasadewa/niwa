import type { BindingSpec, SqlValue } from "@sqlite.org/sqlite-wasm";
import {
  createSqliteWorkerRuntime,
  type SqliteWorkerContext,
} from "@niwa/sqlite-wasm/worker";
import type {
  ChatRecord,
  HybridSearchRequest,
  InsertChatPayload,
  RetrievedChunk,
  StoredMessage,
} from "./types";

const DB_FILENAME = "/niwa-wa-chat-analyzer.sqlite3";
const RRF_K = 60;
const TOP_K_CANDIDATES = 20;

const SCHEMA_SQL = `
CREATE TABLE IF NOT EXISTS chats (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  message_count INTEGER NOT NULL,
  chunk_count INTEGER NOT NULL,
  created_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS messages (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  chat_id TEXT NOT NULL REFERENCES chats(id) ON DELETE CASCADE,
  sender TEXT NOT NULL,
  timestamp INTEGER NOT NULL,
  content TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS chunks (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  chat_id TEXT NOT NULL REFERENCES chats(id) ON DELETE CASCADE,
  start_time INTEGER NOT NULL,
  end_time INTEGER NOT NULL,
  senders TEXT NOT NULL,
  content TEXT NOT NULL,
  embedding BLOB NOT NULL
);

CREATE VIRTUAL TABLE IF NOT EXISTS chunks_fts USING fts5(
  content,
  content='chunks',
  content_rowid='id'
);

CREATE TRIGGER IF NOT EXISTS chunks_ai AFTER INSERT ON chunks BEGIN
  INSERT INTO chunks_fts(rowid, content) VALUES (new.id, new.content);
END;

CREATE TRIGGER IF NOT EXISTS chunks_ad AFTER DELETE ON chunks BEGIN
  INSERT INTO chunks_fts(chunks_fts, rowid, content)
  VALUES ('delete', old.id, old.content);
END;

CREATE TRIGGER IF NOT EXISTS chunks_au AFTER UPDATE ON chunks BEGIN
  INSERT INTO chunks_fts(chunks_fts, rowid, content)
  VALUES ('delete', old.id, old.content);
  INSERT INTO chunks_fts(rowid, content) VALUES (new.id, new.content);
END;

CREATE INDEX IF NOT EXISTS idx_chunks_chat_time
  ON chunks(chat_id, start_time, end_time);

CREATE INDEX IF NOT EXISTS idx_messages_chat_sender
  ON messages(chat_id, sender);
`;

function float32ToUint8(vec: Float32Array): Uint8Array {
  return new Uint8Array(vec.buffer, vec.byteOffset, vec.byteLength);
}

function blobToFloat32(value: SqlValue): Float32Array | null {
  if (value instanceof Uint8Array || value instanceof Int8Array) {
    if (value.byteOffset % 4 === 0) {
      return new Float32Array(
        value.buffer,
        value.byteOffset,
        value.byteLength / 4
      );
    }
    const copy = new Uint8Array(value.byteLength);
    copy.set(new Uint8Array(value.buffer, value.byteOffset, value.byteLength));
    return new Float32Array(copy.buffer);
  }
  if (value instanceof ArrayBuffer) {
    return new Float32Array(value);
  }
  return null;
}

function dotProduct(a: Float32Array, b: Float32Array): number {
  const len = Math.min(a.length, b.length);
  let sum = 0;
  for (let i = 0; i < len; i += 1) {
    sum += (a[i] ?? 0) * (b[i] ?? 0);
  }
  return sum;
}

function buildFtsQuery(rawQuery: string): string | null {
  const tokens = rawQuery
    .match(/[\p{L}\p{N}_]+/gu)
    ?.map((token) => token.trim())
    .filter((token) => token.length >= 2);

  if (!tokens || tokens.length === 0) return null;

  const unique = Array.from(new Set(tokens)).slice(0, 12);
  return unique
    .map((token) => `"${token.replace(/"/g, '""')}"`)
    .join(" OR ");
}

function parseSendersJson(raw: SqlValue): string[] {
  if (typeof raw !== "string") return [];
  try {
    const parsed = JSON.parse(raw) as unknown;
    return Array.isArray(parsed)
      ? parsed.filter((item): item is string => typeof item === "string")
      : [];
  } catch {
    return [];
  }
}

export const waChatAnalyzerHandlers = {
  listChats(ctx: SqliteWorkerContext, _payload: undefined): ChatRecord[] {
    void _payload;
    const rows = ctx.db.selectObjects(
      `SELECT id, title, message_count, chunk_count, created_at
       FROM chats
       ORDER BY created_at DESC;`
    );

    return rows.map((row) => ({
      id: String(row.id ?? ""),
      title: String(row.title ?? ""),
      messageCount: Number(row.message_count ?? 0),
      chunkCount: Number(row.chunk_count ?? 0),
      createdAt: Number(row.created_at ?? 0),
    }));
  },

  getChatSenders(
    ctx: SqliteWorkerContext,
    payload: { chatId: string }
  ): string[] {
    const rows = ctx.db.selectObjects(
      `SELECT DISTINCT sender
       FROM messages
       WHERE chat_id = ?
       ORDER BY sender COLLATE NOCASE ASC;`,
      [payload.chatId]
    );
    return rows.map((row) => String(row.sender ?? "")).filter(Boolean);
  },

  getChatMessages(
    ctx: SqliteWorkerContext,
    payload: { chatId: string; limit?: number }
  ): StoredMessage[] {
    const limit = payload.limit ?? 2000;
    const rows = ctx.db.selectObjects(
      `SELECT id, sender, timestamp, content
       FROM messages
       WHERE chat_id = ?
       ORDER BY timestamp ASC, id ASC
       LIMIT ?;`,
      [payload.chatId, limit]
    );
    return rows.map((row) => ({
      id: Number(row.id ?? 0),
      sender: String(row.sender ?? ""),
      timestamp: Number(row.timestamp ?? 0),
      content: String(row.content ?? ""),
    }));
  },

  insertChat(ctx: SqliteWorkerContext, payload: InsertChatPayload): ChatRecord {
    const { db } = ctx;
    db.transaction((txDb) => {
      txDb.exec({
        sql: `INSERT INTO chats (id, title, message_count, chunk_count, created_at)
              VALUES (?, ?, ?, ?, ?);`,
        bind: [
          payload.id,
          payload.title,
          payload.messages.length,
          payload.chunks.length,
          payload.createdAt,
        ],
      });

      const msgStmt = txDb.prepare(
        `INSERT INTO messages (chat_id, sender, timestamp, content)
         VALUES (?, ?, ?, ?);`
      );
      try {
        for (const msg of payload.messages) {
          msgStmt.bind([payload.id, msg.sender, msg.timestamp, msg.content]);
          msgStmt.stepReset();
        }
      } finally {
        msgStmt.finalize();
      }

      const chunkStmt = txDb.prepare(
        `INSERT INTO chunks (chat_id, start_time, end_time, senders, content, embedding)
         VALUES (?, ?, ?, ?, ?, ?);`
      );
      try {
        for (const chunk of payload.chunks) {
          chunkStmt.bind([
            payload.id,
            chunk.startTime,
            chunk.endTime,
            JSON.stringify(chunk.senders),
            chunk.content,
            float32ToUint8(chunk.embedding),
          ]);
          chunkStmt.stepReset();
        }
      } finally {
        chunkStmt.finalize();
      }
    });

    return {
      id: payload.id,
      title: payload.title,
      messageCount: payload.messages.length,
      chunkCount: payload.chunks.length,
      createdAt: payload.createdAt,
    };
  },

  deleteChat(ctx: SqliteWorkerContext, payload: { chatId: string }): boolean {
    ctx.db.exec({
      sql: `DELETE FROM chats WHERE id = ?;`,
      bind: [payload.chatId],
    });
    return ctx.db.changes(false) > 0;
  },

  clearAllChats(ctx: SqliteWorkerContext, _payload: undefined): number {
    void _payload;
    const countVal = ctx.db.selectValue(`SELECT COUNT(*) FROM chats;`);
    const deletedCount = Number(countVal ?? 0);
    ctx.db.exec(`DELETE FROM chats;`);
    // Reclaim freed pages from OPFS storage
    ctx.db.exec(`VACUUM;`);
    return deletedCount;
  },

  searchHybrid(
    ctx: SqliteWorkerContext,
    payload: HybridSearchRequest
  ): RetrievedChunk[] {
    const { db } = ctx;
    const limit = payload.limit ?? 5;

    const whereClauses: string[] = ["c.chat_id = ?"];
    const filterBind: SqlValue[] = [payload.chatId];

    if (typeof payload.dateFrom === "number" && Number.isFinite(payload.dateFrom)) {
      whereClauses.push("c.end_time >= ?");
      filterBind.push(payload.dateFrom);
    }

    if (typeof payload.dateTo === "number" && Number.isFinite(payload.dateTo)) {
      whereClauses.push("c.start_time <= ?");
      filterBind.push(payload.dateTo);
    }

    if (payload.sender && payload.sender.trim().length > 0) {
      whereClauses.push(
        "EXISTS (SELECT 1 FROM json_each(c.senders) WHERE value = ?)"
      );
      filterBind.push(payload.sender.trim());
    }

    const whereSql = whereClauses.join(" AND ");

    // 1. Load pre-filtered candidate chunks (for vector similarity & metadata hydration)
    const candidateRows = db.selectObjects(
      `SELECT c.id, c.chat_id, c.start_time, c.end_time, c.senders, c.content, c.embedding
       FROM chunks c
       WHERE ${whereSql};`,
      filterBind as BindingSpec
    );

    if (candidateRows.length === 0) {
      return [];
    }

    interface CandidateChunk {
      id: number;
      chatId: string;
      startTime: number;
      endTime: number;
      senders: string[];
      content: string;
      cosineScore: number;
    }

    const candidatesById = new Map<number, CandidateChunk>();
    const vectorScored: Array<{ id: number; score: number }> = [];

    for (const row of candidateRows) {
      const id = Number(row.id ?? 0);
      const embedding = blobToFloat32(row.embedding ?? null);
      const cosineScore =
        embedding && payload.queryEmbedding.length > 0
          ? dotProduct(payload.queryEmbedding, embedding)
          : 0;

      candidatesById.set(id, {
        id,
        chatId: String(row.chat_id ?? ""),
        startTime: Number(row.start_time ?? 0),
        endTime: Number(row.end_time ?? 0),
        senders: parseSendersJson(row.senders ?? null),
        content: String(row.content ?? ""),
        cosineScore,
      });

      vectorScored.push({ id, score: cosineScore });
    }

    // 2. Top-K Semantic Vector Ranks (1-indexed)
    vectorScored.sort((a, b) => b.score - a.score);
    const vectorRanks = new Map<number, number>();
    const topVector = vectorScored.slice(0, TOP_K_CANDIDATES);
    topVector.forEach((item, idx) => {
      vectorRanks.set(item.id, idx + 1);
    });

    // 3. Top-K FTS5 Keyword Ranks (1-indexed) over the same filtered subset
    const ftsRanks = new Map<number, number>();
    const ftsQuery = buildFtsQuery(payload.query);
    if (ftsQuery) {
      try {
        const ftsRows = db.selectObjects(
          `SELECT c.id
           FROM chunks_fts
           JOIN chunks c ON c.id = chunks_fts.rowid
           WHERE chunks_fts MATCH ? AND ${whereSql}
           ORDER BY bm25(chunks_fts) ASC
           LIMIT ${TOP_K_CANDIDATES};`,
          [ftsQuery, ...filterBind] as BindingSpec
        );
        ftsRows.forEach((row, idx) => {
          ftsRanks.set(Number(row.id ?? 0), idx + 1);
        });
      } catch {
        // Ignore FTS syntax edge cases and fall back gracefully to semantic ranking
      }
    }

    // 4. Reciprocal Rank Fusion (RRF)
    const unionIds = new Set<number>([
      ...vectorRanks.keys(),
      ...ftsRanks.keys(),
    ]);

    const fused: RetrievedChunk[] = [];
    for (const id of unionIds) {
      const chunk = candidatesById.get(id);
      if (!chunk) continue;

      const ftsRank = ftsRanks.get(id) ?? null;
      const vectorRank = vectorRanks.get(id) ?? null;
      const rrfScore =
        (ftsRank !== null ? 1 / (RRF_K + ftsRank) : 0) +
        (vectorRank !== null ? 1 / (RRF_K + vectorRank) : 0);

      fused.push({
        id: chunk.id,
        chatId: chunk.chatId,
        startTime: chunk.startTime,
        endTime: chunk.endTime,
        senders: chunk.senders,
        content: chunk.content,
        rrfScore,
        ftsRank,
        vectorRank,
        cosineScore: chunk.cosineScore,
      });
    }

    fused.sort((a, b) => {
      if (b.rrfScore !== a.rrfScore) return b.rrfScore - a.rrfScore;
      return (b.cosineScore ?? 0) - (a.cosineScore ?? 0);
    });

    return fused.slice(0, limit);
  },
};

export type WaChatAnalyzerDbHandlers = typeof waChatAnalyzerHandlers;

createSqliteWorkerRuntime({
  filename: DB_FILENAME,
  foreignKeys: true,
  onInit: ({ db }) => {
    db.exec(SCHEMA_SQL);
  },
  handlers: waChatAnalyzerHandlers,
});

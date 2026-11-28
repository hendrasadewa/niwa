import { Hono, type Context } from "hono";
import { LibraryErrors } from "../../errors/library";
import {
  authMiddleware,
  getOptionalUser,
  optionalAuthMiddleware,
} from "../../middlewares/auth";
import { createBookRepo } from "../../repositories/books";
import { createCoverStorageRepo } from "../../repositories/cover-storage";
import { createLibraryRepo } from "../../repositories/libraries";
import { createLibraryMemberRepo } from "../../repositories/library-members";
import { createCoverService } from "../../services/covers";
import type { AppEnv } from "../../types/env";
import { validate } from "../../validators";
import { bookIdParamSchema } from "../../validators/books";

function getCoverService(c: Context<AppEnv>) {
  const db = c.get("db");
  return createCoverService({
    bookRepo: createBookRepo(db),
    coverStorageRepo: createCoverStorageRepo(c.env.BUCKET),
    libraryRepo: createLibraryRepo(db),
    libraryMemberRepo: createLibraryMemberRepo(db),
  });
}

const PUBLIC_IMMUTABLE_CACHE_CONTROL = "public, max-age=31536000, immutable";
const PUBLIC_REVALIDATE_CACHE_CONTROL =
  "public, max-age=3600, s-maxage=3600, stale-while-revalidate=86400";
const PRIVATE_CACHE_CONTROL = "private, max-age=3600, must-revalidate";

function getEdgeCache(): Cache | null {
  if (typeof caches === "undefined") {
    return null;
  }
  return (caches as unknown as { default?: Cache }).default ?? null;
}

function normalizeEtag(etag: string): string {
  return etag.trim().replace(/^W\//i, "");
}

function isEtagMatch(
  ifNoneMatch: string | undefined,
  etag: string | null
): boolean {
  if (!ifNoneMatch || !etag) {
    return false;
  }
  if (ifNoneMatch.trim() === "*") {
    return true;
  }
  const target = normalizeEtag(etag);
  return ifNoneMatch
    .split(",")
    .some((candidate) => normalizeEtag(candidate) === target);
}

function scheduleBackground(c: Context<AppEnv>, promise: Promise<unknown>) {
  try {
    c.executionCtx.waitUntil(promise);
  } catch {
    // Ignore when executionCtx is unavailable (e.g. unit tests)
  }
}

export const bookCoversRoutes = new Hono<AppEnv>();

// PUT /api/v1/books/:id/cover
bookCoversRoutes.put(
  "/:id/cover",
  authMiddleware,
  validate("param", bookIdParamSchema),
  async (c) => {
    const { id } = c.req.valid("param");
    const contentTypeHeader = c.req.header("content-type") ?? "";
    let fileBuffer: ArrayBuffer;
    let mimeType: string;

    if (contentTypeHeader.includes("multipart/form-data")) {
      const body = await c.req.parseBody();
      const uploaded = body["cover"] ?? body["file"];
      if (!uploaded || typeof uploaded === "string") {
        throw LibraryErrors.coverMissingFileField();
      }
      mimeType = uploaded.type.toLowerCase();
      fileBuffer = await uploaded.arrayBuffer();
    } else {
      mimeType = contentTypeHeader.split(";")[0]?.trim().toLowerCase() ?? "";
      fileBuffer = await c.req.arrayBuffer();
    }

    const { book, cover_image_key, previousCoverKey } = await getCoverService(
      c
    ).uploadCover(
      {
        bookId: id,
        mimeType,
        fileBuffer,
      },
      c.get("user")
    );

    const edgeCache = getEdgeCache();
    if (edgeCache) {
      const baseUrl = new URL(c.req.url);
      baseUrl.search = "";
      const purgeTasks: Promise<boolean>[] = [
        edgeCache.delete(new Request(baseUrl.toString(), { method: "GET" })),
      ];
      if (previousCoverKey) {
        const prevUrl = new URL(baseUrl.toString());
        prevUrl.searchParams.set("v", previousCoverKey);
        purgeTasks.push(
          edgeCache.delete(new Request(prevUrl.toString(), { method: "GET" }))
        );
      }
      scheduleBackground(c, Promise.allSettled(purgeTasks));
    }

    return c.json({ book, cover_image_key });
  }
);

// GET /api/v1/books/:id/cover
bookCoversRoutes.get(
  "/:id/cover",
  optionalAuthMiddleware,
  validate("param", bookIdParamSchema),
  async (c) => {
    const { id } = c.req.valid("param");
    const ifNoneMatch = c.req.header("if-none-match");
    const hasAuthHeader = Boolean(c.req.header("authorization"));
    const edgeCache = getEdgeCache();
    const cacheKey = new Request(c.req.url, { method: "GET" });

    // Serve public covers directly from Cloudflare Edge Cache without hitting D1/R2
    if (!hasAuthHeader && edgeCache) {
      const cached = await edgeCache.match(cacheKey);
      if (cached) {
        const cachedEtag = cached.headers.get("ETag");
        if (isEtagMatch(ifNoneMatch, cachedEtag)) {
          const notModifiedHeaders = new Headers();
          if (cachedEtag) notModifiedHeaders.set("ETag", cachedEtag);
          const cc = cached.headers.get("Cache-Control");
          if (cc) notModifiedHeaders.set("Cache-Control", cc);
          notModifiedHeaders.set("X-Content-Type-Options", "nosniff");
          notModifiedHeaders.set(
            "Content-Security-Policy",
            "default-src 'none'; sandbox"
          );
          return new Response(null, {
            status: 304,
            headers: notModifiedHeaders,
          });
        }

        return new Response(cached.body, {
          status: cached.status,
          headers: new Headers(cached.headers),
        });
      }
    }

    const { object, isPublic, coverKey } = await getCoverService(c).getCover(
      id,
      getOptionalUser(c)
    );

    const requestedVersion = c.req.query("v");
    const cacheControl = isPublic
      ? requestedVersion === coverKey
        ? PUBLIC_IMMUTABLE_CACHE_CONTROL
        : PUBLIC_REVALIDATE_CACHE_CONTROL
      : PRIVATE_CACHE_CONTROL;

    const headers = new Headers();
    headers.set(
      "Content-Type",
      object.httpMetadata?.contentType ?? "application/octet-stream"
    );
    headers.set("ETag", object.httpEtag);
    headers.set("Cache-Control", cacheControl);
    headers.set("X-Content-Type-Options", "nosniff");
    headers.set("Content-Security-Policy", "default-src 'none'; sandbox");

    if (isEtagMatch(ifNoneMatch, object.httpEtag)) {
      await object.body?.cancel?.();
      headers.delete("Content-Type");
      return new Response(null, {
        status: 304,
        headers,
      });
    }

    const response = new Response(object.body, {
      status: 200,
      headers,
    });

    if (isPublic && edgeCache) {
      scheduleBackground(c, edgeCache.put(cacheKey, response.clone()));
    }

    return response;
  }
);

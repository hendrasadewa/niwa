export interface ModelCacheCleanupResult {
  deletedCaches: string[];
  deletedDatabases: string[];
}

const MODEL_STORAGE_PREFIX_RE = /^(webllm|transformers|mlc)/i;

/**
 * Deletes cached model weights and metadata stored by `@mlc-ai/web-llm`
 * (`webllm/model`, `webllm/config`, `webllm/wasm`) and `@huggingface/transformers`
 * (`transformers-cache`) from Cache Storage and IndexedDB.
 */
export async function clearBrowserModelCaches(): Promise<ModelCacheCleanupResult> {
  const deletedCaches: string[] = [];
  const deletedDatabases: string[] = [];

  if (typeof caches !== "undefined") {
    const cacheNames = await caches.keys();
    for (const name of cacheNames) {
      if (MODEL_STORAGE_PREFIX_RE.test(name)) {
        const deleted = await caches.delete(name);
        if (deleted) {
          deletedCaches.push(name);
        }
      }
    }
  }

  if (
    typeof indexedDB !== "undefined" &&
    typeof indexedDB.databases === "function"
  ) {
    try {
      const databases = await indexedDB.databases();
      for (const dbInfo of databases) {
        const dbName = dbInfo.name;
        if (!dbName || !MODEL_STORAGE_PREFIX_RE.test(dbName)) continue;
        await new Promise<void>((resolve) => {
          const req = indexedDB.deleteDatabase(dbName);
          req.onsuccess = () => {
            deletedDatabases.push(dbName);
            resolve();
          };
          req.onerror = () => resolve();
          req.onblocked = () => resolve();
        });
      }
    } catch {
      // Ignore environments where indexedDB.databases() is restricted
    }
  }

  return { deletedCaches, deletedDatabases };
}

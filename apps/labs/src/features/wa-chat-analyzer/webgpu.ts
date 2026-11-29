export interface WebGpuSupportInfo {
  supported: boolean;
  reason?: string;
}

interface GpuLike {
  requestAdapter: () => Promise<unknown>;
}

export async function detectWebGpuSupport(): Promise<WebGpuSupportInfo> {
  if (typeof navigator === "undefined") {
    return { supported: false, reason: "Not running in a browser environment." };
  }

  const gpu = (navigator as unknown as { gpu?: GpuLike }).gpu;
  if (!gpu) {
    return {
      supported: false,
      reason:
        "WebGPU is not exposed by this browser. Use Chrome/Edge 113+ or Safari 18+ to run local LLM inference.",
    };
  }

  try {
    const adapter = await gpu.requestAdapter();
    if (!adapter) {
      return {
        supported: false,
        reason:
          "No compatible WebGPU adapter was found on this device. Hybrid Search (FTS5 + Embeddings) still works on CPU/Wasm.",
      };
    }
    return { supported: true };
  } catch (err) {
    return {
      supported: false,
      reason:
        err instanceof Error
          ? err.message
          : "Failed to initialize WebGPU adapter.",
    };
  }
}

import { Cpu, Download, Sparkles } from "lucide-react";
import {
  Alert,
  Badge,
  Button,
  Card,
  Divider,
  FormField,
  Progress,
  SelectInput,
  Spinner,
} from "@niwa/ui/components";
import {
  WEB_LLM_MODELS,
  type EngineLoadStatus,
  type WebLlmModelId,
} from "../../../features/wa-chat-analyzer/types";
import type { WebGpuSupportInfo } from "../../../features/wa-chat-analyzer/webgpu";

interface EngineStatusCardProps {
  webGpu: WebGpuSupportInfo | null;
  embeddingStatus: EngineLoadStatus;
  embeddingModelProgress: number;
  selectedModelId: WebLlmModelId;
  onSelectModelId: (modelId: WebLlmModelId) => void;
  llmStatus: EngineLoadStatus;
  llmProgress: number;
  llmProgressText: string;
  llmError: string | null;
  onLoadLlm: (modelId?: WebLlmModelId) => void;
}

function getStatusBadge(status: EngineLoadStatus) {
  switch (status) {
    case "ready":
      return <Badge variant="success" dot>Ready</Badge>;
    case "loading":
      return <Badge variant="info" dot>Loading</Badge>;
    case "error":
      return <Badge variant="danger" dot>Error</Badge>;
    default:
      return <Badge variant="neutral">On Demand</Badge>;
  }
}

export function EngineStatusCard({
  webGpu,
  embeddingStatus,
  embeddingModelProgress,
  selectedModelId,
  onSelectModelId,
  llmStatus,
  llmProgress,
  llmProgressText,
  llmError,
  onLoadLlm,
}: EngineStatusCardProps) {
  const selectedModel = WEB_LLM_MODELS.find((m) => m.id === selectedModelId);

  return (
    <Card
      className="bg-surface-muted/40"
      contentClassName="space-y-3 p-4"
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
          <Cpu className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Local Engines</span>
        </div>
        {webGpu && (
          <Badge variant={webGpu.supported ? "success" : "warning"} mono>
            {webGpu.supported ? "WebGPU" : "No WebGPU"}
          </Badge>
        )}
      </div>

      {/* Embedding Model */}
      <div className="space-y-1.5">
        <div className="flex items-center justify-between gap-2 text-xs">
          <span className="font-medium text-foreground">
            Embeddings (MiniLM-L6-v2)
          </span>
          {getStatusBadge(embeddingStatus)}
        </div>
        {embeddingStatus === "loading" && (
          <div className="space-y-1">
            <Progress value={embeddingModelProgress} />
            <p className="text-[11px] text-muted-foreground">
              Downloading q8 Wasm weights ({embeddingModelProgress}%)...
            </p>
          </div>
        )}
      </div>

      <Divider />

      {/* WebLLM */}
      <div className="space-y-2.5">
        <div className="flex items-center justify-between gap-2 text-xs">
          <span className="inline-flex items-center gap-1 font-medium text-foreground">
            <Sparkles className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
            WebLLM (Optional)
          </span>
          {getStatusBadge(llmStatus)}
        </div>

        {webGpu && !webGpu.supported ? (
          <p className="text-[11px] leading-relaxed text-muted-foreground">
            WebGPU unavailable in this browser. Hybrid Search (FTS5 + Semantic)
            runs fully on CPU/Wasm.
          </p>
        ) : (
          <>
            <FormField
              label="Model"
              htmlFor="webllm-model-select"
              hint={
                selectedModel
                  ? `${selectedModel.sizeHint} cached in browser storage`
                  : undefined
              }
            >
              <SelectInput
                id="webllm-model-select"
                value={selectedModelId}
                disabled={llmStatus === "loading"}
                onChange={(e) =>
                  onSelectModelId(e.target.value as WebLlmModelId)
                }
                className="text-xs py-1.5"
              >
                {WEB_LLM_MODELS.map((model) => (
                  <option key={model.id} value={model.id}>
                    {model.label} ({model.sizeHint})
                  </option>
                ))}
              </SelectInput>
            </FormField>

            {llmStatus === "loading" && (
              <div className="space-y-1.5">
                <Progress value={llmProgress} />
                <p className="text-[11px] text-muted-foreground line-clamp-2">
                  {llmProgressText || `Loading model (${llmProgress}%)...`}
                </p>
              </div>
            )}

            {llmError && (
              <Alert variant="error" className="text-[11px] py-2 px-3">
                {llmError}
              </Alert>
            )}

            <Button
              variant={llmStatus === "ready" ? "secondary" : "primary"}
              size="sm"
              className="w-full"
              disabled={llmStatus === "loading" || !webGpu?.supported}
              onClick={() => onLoadLlm(selectedModelId)}
            >
              {llmStatus === "loading" ? (
                <>
                  <Spinner size="sm" />
                  <span>Loading Model...</span>
                </>
              ) : llmStatus === "ready" ? (
                <>
                  <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Reload / Switch Model</span>
                </>
              ) : (
                <>
                  <Download className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Load AI Model</span>
                </>
              )}
            </Button>
          </>
        )}
      </div>
    </Card>
  );
}

import { Link } from "react-router";
import { Badge, Button, ColorSchemeToggle } from "@niwa/ui/components";
import { BackLink, ToolHeader } from "@niwa/ui/templates";
import type { ScannerCameraStatus } from "../_types";

interface ScannerHeaderProps {
  cameraStatus: ScannerCameraStatus;
  historyCount: number;
  onClearHistory: () => void;
}

const cameraBadgeConfig: Record<
  ScannerCameraStatus,
  {
    label: string;
    variant: "neutral" | "success" | "warning" | "danger" | "info";
  }
> = {
  idle: { label: "Camera Idle", variant: "neutral" },
  starting: { label: "Starting Camera…", variant: "info" },
  scanning: { label: "Live EAN-13 Scanner", variant: "success" },
  unsupported: { label: "Manual / Preset Mode", variant: "warning" },
  "permission-denied": { label: "Camera Blocked", variant: "danger" },
  error: { label: "Camera Error", variant: "danger" },
};

export function ScannerHeader({
  cameraStatus,
  historyCount,
  onClearHistory,
}: ScannerHeaderProps) {
  const badge = cameraBadgeConfig[cameraStatus];

  return (
    <ToolHeader
      backLink={
        <BackLink asChild>
          <Link to="/">
            <span aria-hidden="true">←</span>
            <span>Labs</span>
          </Link>
        </BackLink>
      }
      title="Book Barcode (ISBN) Scanner"
      badges={
        <>
          <Badge variant={badge.variant} dot>
            {badge.label}
          </Badge>
          <Badge
            variant="info"
            mono
            title="Open Library requests are cached indefinitely per ISBN with TanStack Query and use resolved CoverIDs to respect the 100 req / 5 min rate limit."
          >
            OpenLibrary API · Cached
          </Badge>
        </>
      }
      actions={
        <>
          <ColorSchemeToggle variant="icon" />
          {historyCount > 0 && (
            <Button variant="danger" size="sm" onClick={onClearHistory}>
              Clear History ({historyCount})
            </Button>
          )}
        </>
      }
    />
  );
}

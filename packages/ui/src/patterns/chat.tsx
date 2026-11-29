import type { HTMLAttributes, KeyboardEvent, ReactNode } from "react";
import { Send, Square } from "lucide-react";
import { cn } from "../utils/cn";
import { Button } from "../components/button";
import { TextArea } from "../components/textarea";

export type ChatBubbleAlign = "left" | "right";
export type ChatBubbleVariant = "default" | "soft" | "primary";

export interface ChatBubbleProps extends HTMLAttributes<HTMLDivElement> {
  align?: ChatBubbleAlign;
  variant?: ChatBubbleVariant;
  sender?: ReactNode;
  senderClassName?: string;
  timestamp?: ReactNode;
  compact?: boolean;
  grouped?: boolean;
}

const bubbleVariantClasses: Record<ChatBubbleVariant, string> = {
  default: "border border-border bg-surface text-foreground",
  soft: "border border-primary/25 bg-primary-soft/65 text-foreground",
  primary: "border border-transparent bg-primary text-primary-foreground",
};

export function ChatBubble({
  align = "left",
  variant,
  sender,
  senderClassName,
  timestamp,
  compact = false,
  grouped = false,
  className,
  children,
  ...props
}: ChatBubbleProps) {
  const resolvedVariant: ChatBubbleVariant =
    variant ?? (align === "right" ? "soft" : "default");

  return (
    <div
      className={cn(
        "flex",
        align === "right" ? "justify-end" : "justify-start",
        grouped ? "mt-0.5" : compact ? "mt-1.5 first:mt-0" : "mt-2 first:mt-0"
      )}
    >
      <div
        className={cn(
          "shadow-[var(--shadow-card)]",
          compact
            ? "max-w-[88%] sm:max-w-[78%] px-3 py-1.5"
            : "max-w-[85%] sm:max-w-[75%] px-3.5 py-2",
          align === "right"
            ? "rounded-2xl rounded-tr-sm"
            : "rounded-2xl rounded-tl-sm",
          bubbleVariantClasses[resolvedVariant],
          className
        )}
        {...props}
      >
        {sender && (
          <p
            className={cn(
              "mb-0.5 text-[11px] font-semibold",
              resolvedVariant === "primary"
                ? "text-primary-foreground/85"
                : "text-primary",
              senderClassName
            )}
          >
            {sender}
          </p>
        )}

        <div className="flex flex-wrap items-end gap-x-2.5 gap-y-0.5">
          <div
            className={cn(
              "flex-1 min-w-0 leading-relaxed whitespace-pre-wrap break-words",
              compact ? "text-xs" : "text-xs sm:text-sm"
            )}
          >
            {children}
          </div>
          {timestamp && (
            <span
              className={cn(
                "ml-auto shrink-0 font-mono text-[10px]",
                resolvedVariant === "primary"
                  ? "text-primary-foreground/75"
                  : "text-muted-foreground"
              )}
            >
              {timestamp}
            </span>
          )}
        </div>
      </div>
    </div>
  );
}

export interface ChatDateDividerProps extends HTMLAttributes<HTMLDivElement> {
  label: ReactNode;
}

export function ChatDateDivider({
  label,
  className,
  ...props
}: ChatDateDividerProps) {
  return (
    <div
      className={cn("flex justify-center py-2", className)}
      {...props}
    >
      <span className="rounded-full border border-border bg-surface/90 px-3 py-0.5 text-[11px] font-medium text-muted-foreground shadow-[var(--shadow-card)]">
        {label}
      </span>
    </div>
  );
}

export interface ChatThreadProps extends HTMLAttributes<HTMLDivElement> {
  variant?: "plain" | "surface";
}

export function ChatThread({
  variant = "plain",
  className,
  ...props
}: ChatThreadProps) {
  return (
    <div
      className={cn(
        variant === "surface"
          ? "rounded-[var(--radius-lg)] border border-border/70 bg-background/70 p-3 space-y-1.5"
          : "space-y-2",
        className
      )}
      {...props}
    />
  );
}

export interface ChatComposerProps {
  value: string;
  onChange: (value: string) => void;
  onSubmit: () => void;
  onStop?: () => void;
  isSubmitting?: boolean;
  disabled?: boolean;
  placeholder?: string;
  submitLabel?: string;
  stopLabel?: string;
  className?: string;
  innerClassName?: string;
}

export function ChatComposer({
  value,
  onChange,
  onSubmit,
  onStop,
  isSubmitting = false,
  disabled = false,
  placeholder = "Type a message... (Enter to send, Shift+Enter for newline)",
  submitLabel = "Send",
  stopLabel = "Stop",
  className,
  innerClassName,
}: ChatComposerProps) {
  function handleKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      if (!disabled && !isSubmitting && value.trim()) {
        onSubmit();
      }
    }
  }

  return (
    <div
      className={cn(
        "sticky bottom-0 z-10 shrink-0 border-t border-border bg-surface/95 backdrop-blur-xs px-5 py-3",
        className
      )}
    >
      <div
        className={cn(
          "max-w-3xl mx-auto flex items-end gap-2",
          innerClassName
        )}
      >
        <div className="flex-1">
          <TextArea
            rows={2}
            value={value}
            disabled={disabled || isSubmitting}
            onChange={(e) => onChange(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder={placeholder}
            className="min-h-[44px] max-h-32 resize-none text-sm"
          />
        </div>

        {isSubmitting && onStop ? (
          <Button
            variant="danger"
            size="md"
            onClick={onStop}
            className="shrink-0"
          >
            <Square className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{stopLabel}</span>
          </Button>
        ) : (
          <Button
            variant="primary"
            size="md"
            disabled={disabled || isSubmitting || !value.trim()}
            onClick={onSubmit}
            className="shrink-0"
          >
            <Send className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{submitLabel}</span>
          </Button>
        )}
      </div>
    </div>
  );
}

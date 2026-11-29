import { useState } from "react";
import {
  ArrowRight,
  Home,
  Inbox,
  Plus,
  Search,
  ShoppingBag,
  User,
} from "lucide-react";
import {
  Alert,
  Badge,
  Button,
  Card,
  Checkbox,
  CodeTextarea,
  ColorSchemeToggle,
  DataTable,
  Divider,
  EmptyState,
  FormField,
  PageHeader,
  PasswordInput,
  Progress,
  SelectInput,
  Skeleton,
  Spinner,
  Switch,
  TextArea,
  TextInput,
} from "@niwa/ui/components";
import {
  BottomNav,
  BottomNavItem,
  ChatBubble,
  ChatComposer,
  ChatDateDivider,
  ChatThread,
} from "@niwa/ui/patterns";
import { PreviewRow } from "./doc-blocks";

export function ButtonPreview() {
  return (
    <div className="space-y-5">
      <PreviewRow label="Variants">
        <Button variant="primary" size="md">
          Primary
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </Button>
        <Button variant="secondary" size="md">Secondary</Button>
        <Button variant="soft" size="md">Soft</Button>
        <Button variant="ghost" size="md">Ghost</Button>
        <Button variant="danger" size="md">Danger</Button>
      </PreviewRow>
      <PreviewRow label="Sizes">
        <Button size="xs">xs</Button>
        <Button size="sm">sm</Button>
        <Button size="md">md</Button>
        <Button size="lg">lg</Button>
      </PreviewRow>
      <PreviewRow label="States">
        <Button variant="primary" size="md" disabled>
          Disabled
        </Button>
        <Button variant="secondary" size="md" disabled aria-busy="true">
          <Spinner size="sm" />
          Saving…
        </Button>
        <Button variant="secondary" size="md">
          <Plus className="h-4 w-4" aria-hidden="true" />
          With icon
        </Button>
      </PreviewRow>
      <p className="text-xs text-muted-foreground">
        Tab to any button to see the <code className="font-mono text-foreground">--ring</code>{" "}
        focus outline; hover shows <code className="font-mono text-foreground">--primary-hover</code>.
      </p>
    </div>
  );
}

export function InputsPreview() {
  const [role, setRole] = useState("member");
  const [sql, setSql] = useState("SELECT app, brand\nFROM niwa_apps\nORDER BY app;");

  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
      <FormField label="Email" htmlFor="doc-email" hint="TextInput">
        <TextInput id="doc-email" type="email" placeholder="you@hendrasadewa.com" />
      </FormField>
      <FormField label="Email (invalid)" htmlFor="doc-email-invalid" error="Enter a valid email address.">
        <TextInput id="doc-email-invalid" invalid defaultValue="hendra@" />
      </FormField>
      <FormField label="Password" htmlFor="doc-password" hint="PasswordInput with unmask toggle">
        <PasswordInput id="doc-password" defaultValue="niwa-garden-2026" />
      </FormField>
      <FormField label="Disabled" htmlFor="doc-disabled">
        <TextInput id="doc-disabled" disabled defaultValue="Read only value" />
      </FormField>
      <FormField label="Default role" htmlFor="doc-role" hint="SelectInput">
        <SelectInput id="doc-role" value={role} onChange={(e) => setRole(e.target.value)}>
          <option value="member">Member</option>
          <option value="editor">Editor</option>
          <option value="admin">Administrator</option>
        </SelectInput>
      </FormField>
      <FormField label="Allowed origins" htmlFor="doc-origins" hint="TextArea (mono)">
        <TextArea
          id="doc-origins"
          mono
          rows={2}
          defaultValue={"https://hendrasadewa.com\nhttps://auth.hendrasadewa.com"}
        />
      </FormField>
      <div className="lg:col-span-2">
        <FormField label="SQL snippet" htmlFor="doc-sql" hint="CodeTextarea">
          <CodeTextarea id="doc-sql" rows={3} value={sql} onChange={(e) => setSql(e.target.value)} />
        </FormField>
      </div>
    </div>
  );
}

export function BadgePreview() {
  return (
    <div className="space-y-5">
      <PreviewRow label="Semantic variants">
        <Badge variant="neutral">Neutral</Badge>
        <Badge variant="primary">Primary</Badge>
        <Badge variant="success">Success</Badge>
        <Badge variant="warning">Warning</Badge>
        <Badge variant="danger">Danger</Badge>
        <Badge variant="info">Info</Badge>
      </PreviewRow>
      <PreviewRow label="With status dot">
        <Badge variant="primary" dot>Primary</Badge>
        <Badge variant="success" dot>Success</Badge>
        <Badge variant="warning" dot>Warning</Badge>
        <Badge variant="danger" dot>Danger</Badge>
        <Badge variant="info" dot>Info</Badge>
      </PreviewRow>
      <PreviewRow label="Mono (versions, counts, identifiers)">
        <Badge variant="neutral" mono>v1.0.0</Badge>
        <Badge variant="primary" mono>12 items</Badge>
      </PreviewRow>
      <p className="text-xs text-muted-foreground">
        Map domain states in the app (e.g. <em>Revoked</em> → <code className="font-mono text-foreground">danger</code>,{" "}
        <em>Pending</em> → <code className="font-mono text-foreground">warning</code>); the badge API stays semantic.
      </p>
    </div>
  );
}

export function CheckboxSwitchPreview() {
  const [consent, setConsent] = useState(true);
  const [digest, setDigest] = useState(false);
  const [passkeys, setPasskeys] = useState(true);

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
      <div className="space-y-3">
        <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
          Checkbox
        </p>
        <Checkbox
          checked={consent}
          onChange={(e) => setConsent(e.target.checked)}
          label="Remember this device"
        />
        <Checkbox checked={false} onChange={() => undefined} label="Unchecked" />
        <Checkbox checked disabled onChange={() => undefined} label="Disabled (checked)" />
        <Checkbox
          card
          checked={digest}
          onChange={(e) => setDigest(e.target.checked)}
          label="Weekly digest"
          description="Card mode adds a bordered, full-width hit area."
        />
      </div>
      <div className="space-y-3">
        <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
          Switch
        </p>
        <Switch
          checked={passkeys}
          onChange={(e) => setPasskeys(e.target.checked)}
          label="Prefer passkey sign-in"
          description="Applies immediately, no save button needed."
        />
        <Switch checked={false} onChange={() => undefined} label="Off" />
        <Switch checked disabled onChange={() => undefined} label="Disabled (on)" />
      </div>
    </div>
  );
}

export function ProgressPreview() {
  const [value, setValue] = useState(64);

  return (
    <div className="space-y-5">
      <div className="flex items-center gap-4">
        <Progress value={value} aria-label="Upload progress" className="flex-1" />
        <span className="w-12 text-right text-sm font-semibold tabular-nums text-foreground">
          {value}%
        </span>
      </div>
      <label className="flex items-center justify-between gap-3 text-xs text-muted-foreground">
        Adjust value
        <input
          type="range"
          min={0}
          max={100}
          value={value}
          onChange={(e) => setValue(Number(e.target.value))}
          className="w-48 cursor-pointer"
        />
      </label>
      <PreviewRow label="Custom max & height">
        <Progress value={3} max={8} aria-label="Quota used" className="h-1.5 max-w-xs" />
        <span className="text-xs tabular-nums text-muted-foreground">3 of 8 slots</span>
      </PreviewRow>
    </div>
  );
}

export function SpinnerSkeletonPreview() {
  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
      <PreviewRow label="Spinner sizes">
        <Spinner size="sm" />
        <Spinner size="md" />
        <Spinner size="lg" />
      </PreviewRow>
      <div className="space-y-2.5">
        <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
          Skeleton placeholder
        </p>
        <div className="flex items-center gap-3">
          <Skeleton className="h-11 w-11 shrink-0 rounded-full" />
          <div className="flex-1 space-y-2">
            <Skeleton className="h-3.5 w-2/5" />
            <Skeleton className="h-3 w-3/4" />
          </div>
        </div>
        <Skeleton className="h-2.5 w-full rounded-full" />
      </div>
      <p className="text-xs text-muted-foreground lg:col-span-2">
        <code className="font-mono text-foreground">FullPageLoader</code> renders a full-viewport
        centered spinner for route-level loading (e.g. React Router{" "}
        <code className="font-mono text-foreground">HydrateFallback</code>), so it is not embedded here.
      </p>
    </div>
  );
}

export function ColorSchemeTogglePreview() {
  return (
    <div className="space-y-5">
      <PreviewRow label='variant="icon" (default)'>
        <ColorSchemeToggle variant="icon" />
      </PreviewRow>
      <PreviewRow label='variant="segmented"'>
        <ColorSchemeToggle variant="segmented" />
      </PreviewRow>
      <p className="text-xs text-muted-foreground">
        Both variants share one persisted preference, so toggling here also updates the docs header.
      </p>
    </div>
  );
}

export function FormFieldPreview() {
  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
      <FormField label="Display name" htmlFor="doc-ff-name" hint="Shown on your public profile.">
        <TextInput id="doc-ff-name" defaultValue="Hendra Sadewa" />
      </FormField>
      <FormField label="Store slug" htmlFor="doc-ff-slug" required>
        <TextInput id="doc-ff-slug" placeholder="my-garden-store" />
      </FormField>
      <FormField label="Invite code" htmlFor="doc-ff-code" error="This invite code has expired.">
        <TextInput id="doc-ff-code" invalid defaultValue="NIWA-2025" />
      </FormField>
    </div>
  );
}

export function CardPreview() {
  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
      <Card
        title="Workspace preferences"
        description="Header with title, description, and actions."
        actions={<Badge variant="primary" mono>3 apps</Badge>}
      >
        <p className="text-sm text-muted-foreground">
          Card body content uses <code className="font-mono text-foreground">p-6</code> by default.
        </p>
      </Card>
      <Card contentClassName="p-4 space-y-2">
        <p className="text-sm font-medium text-foreground">Headerless card</p>
        <p className="text-xs text-muted-foreground">
          Omit title, description, and actions for a plain elevated surface.
        </p>
      </Card>
    </div>
  );
}

export function DataTablePreview() {
  const columns = ["App", "Brand scope", "Accent", "Status"];
  const rows = [
    ["web", "default", "Botanical Sage", "Live"],
    ["auth-web", 'data-brand="auth"', "Terracotta", "Live"],
    ["open-po-webapp", 'data-brand="preorder"', "Waterlily Pink", "Live"],
    ["toko-web", 'data-brand="toko"', "Aizome Indigo", "Beta"],
  ];

  return (
    <div className="space-y-5">
      <DataTable
        columns={columns}
        rows={rows}
        renderCell={(cell, _row, col) =>
          col === 3 ? (
            <Badge variant={cell === "Live" ? "success" : "info"} dot>
              {cell}
            </Badge>
          ) : (
            cell
          )
        }
      />
      <DataTable columns={columns} rows={[]} emptyMessage="No apps match this filter." />
    </div>
  );
}

export function AlertPreview() {
  return (
    <div className="space-y-3">
      <Alert variant="success">Profile and passkey settings synchronized.</Alert>
      <Alert variant="info">Pre-order batches close automatically when the quota is reached.</Alert>
      <Alert variant="warning">Quota is almost full — 2 items remaining in this batch.</Alert>
      <Alert variant="danger">Invalid credentials. Check your email and password.</Alert>
      <Alert
        variant="info"
        action={
          <Button size="sm" variant="secondary">
            Review
          </Button>
        }
      >
        A new sign-in was detected from a different device.
      </Alert>
    </div>
  );
}

export function EmptyStatePreview() {
  return (
    <EmptyState
      icon={<Inbox className="h-6 w-6" aria-hidden="true" />}
      title="No orders yet"
      description="Orders placed through your storefront will appear here."
      action={
        <Button variant="primary" size="sm">
          <Plus className="h-4 w-4" aria-hidden="true" />
          Create product
        </Button>
      }
    />
  );
}

export function PageHeaderPreview() {
  return (
    <PageHeader
      kicker="Settings"
      title="Connected apps"
      description="Manage which Niwa apps can access your account."
      actions={
        <Button variant="primary" size="sm">
          <Plus className="h-4 w-4" aria-hidden="true" />
          Connect app
        </Button>
      }
    />
  );
}

export function DividerPreview() {
  return (
    <div className="space-y-6">
      <Divider />
      <Divider label="or continue with" />
    </div>
  );
}

export function BottomNavPreview() {
  const items = [
    { id: "home", label: "Home", Icon: Home },
    { id: "catalog", label: "Catalog", Icon: Search },
    { id: "orders", label: "Orders", Icon: ShoppingBag, badge: 2 },
    { id: "profile", label: "Profile", Icon: User },
  ] as const;
  const [active, setActive] = useState<(typeof items)[number]["id"]>("home");

  return (
    <div className="mx-auto max-w-md">
      <BottomNav fixed={false} label="Mobile navigation preview">
        {items.map((item) => (
          <BottomNavItem
            key={item.id}
            active={active === item.id}
            onClick={() => setActive(item.id)}
            icon={<item.Icon className="h-5 w-5" aria-hidden="true" />}
            label={item.label}
            badge={"badge" in item ? item.badge : undefined}
          />
        ))}
      </BottomNav>
    </div>
  );
}

interface DemoMessage {
  id: string;
  align: "left" | "right";
  variant?: "default" | "soft" | "primary";
  sender?: string;
  timestamp: string;
  grouped?: boolean;
  text: string;
}

export function ChatPreview() {
  const [draft, setDraft] = useState("");
  const [messages, setMessages] = useState<DemoMessage[]>([
    {
      id: "1",
      align: "left",
      sender: "Ani",
      timestamp: "09:20",
      text: "The sage tumbler quotation came in: Rp 78.000/pcs (MOQ 100).",
    },
    {
      id: "2",
      align: "right",
      sender: "Budi",
      timestamp: "09:22",
      text: "Great — let's price it at Rp 185.000.",
    },
    {
      id: "3",
      align: "right",
      timestamp: "09:22",
      grouped: true,
      text: "I'll update the staging catalog this afternoon.",
    },
  ]);

  function handleSend() {
    const text = draft.trim();
    if (!text) return;
    const now = new Date();
    const timestamp = `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;
    setMessages((prev) => [
      ...prev,
      { id: crypto.randomUUID(), align: "right", variant: "primary", timestamp, text },
    ]);
    setDraft("");
  }

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
      <div className="overflow-hidden rounded-[var(--radius-xl)] border border-border bg-surface">
        <ChatThread variant="surface" className="max-h-72 overflow-y-auto rounded-none border-0">
          <ChatDateDivider label="1 Oct 2026" />
          {messages.map((m) => (
            <ChatBubble
              key={m.id}
              align={m.align}
              variant={m.variant}
              sender={m.sender}
              timestamp={m.timestamp}
              grouped={m.grouped}
            >
              {m.text}
            </ChatBubble>
          ))}
        </ChatThread>
        <ChatComposer
          value={draft}
          onChange={setDraft}
          onSubmit={handleSend}
          placeholder="Send a primary bubble…"
          className="static px-3 py-2.5"
          innerClassName="max-w-none"
        />
      </div>
      <div className="space-y-3">
        <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
          Compact bubbles (search hits & citations)
        </p>
        <ChatThread variant="surface">
          <ChatBubble align="left" compact sender="Raka" timestamp="13:15">
            Compact bubbles fit tightly inside cards.
          </ChatBubble>
          <ChatBubble align="right" compact sender="Sinta" timestamp="13:16">
            They support{" "}
            <mark className="rounded-xs bg-primary-soft px-0.5 text-primary-soft-foreground">
              highlighted
            </mark>{" "}
            matches.
          </ChatBubble>
        </ChatThread>
      </div>
    </div>
  );
}

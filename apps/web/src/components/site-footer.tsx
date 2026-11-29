import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { Divider } from "@niwa/ui/components";
import { NIWA_APPS, SITE_PROFILE, SOCIAL_LINKS } from "@/content/site";
import { BUILD_INFO } from "@/generated/build-info";

export function SiteFooter() {
  const year = new Date().getFullYear();

  return (
    <footer className="mt-20 border-t border-border bg-surface/60">
      <div className="mx-auto max-w-4xl px-6 py-12 space-y-8">
        <div className="grid gap-8 sm:grid-cols-3">
          <div className="space-y-2.5 sm:col-span-1">
            <p className="font-serif text-base font-medium text-foreground">
              {SITE_PROFILE.name}
            </p>
            <p className="text-xs leading-relaxed text-muted-foreground">
              Tending <span className="font-medium text-foreground">Niwa</span>{" "}
              (庭) — a calm garden of personal web software on Cloudflare
              Workers and the open web.
            </p>
          </div>

          <div className="space-y-2.5">
            <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-muted-foreground">
              Niwa Garden
            </p>
            <ul className="space-y-1.5 text-xs">
              {NIWA_APPS.map((app) => (
                <li key={app.slug}>
                  <a
                    href={app.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-muted-foreground transition-colors hover:text-foreground"
                  >
                    <span>{app.name}</span>
                    <span className="font-mono text-[11px] opacity-60">
                      · {app.domain.replace(".hendrasadewa.com", "")}
                    </span>
                    <ArrowUpRight className="h-3 w-3 opacity-60" aria-hidden="true" />
                  </a>
                </li>
              ))}
            </ul>
          </div>

          <div className="space-y-2.5">
            <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-muted-foreground">
              Elsewhere
            </p>
            <ul className="space-y-1.5 text-xs">
              {SOCIAL_LINKS.map((link) => (
                <li key={link.label}>
                  <a
                    href={link.href}
                    target={link.external ? "_blank" : undefined}
                    rel={link.external ? "noopener noreferrer" : undefined}
                    className="inline-flex items-center gap-1 text-muted-foreground transition-colors hover:text-foreground"
                  >
                    <span>{link.label}</span>
                    <span className="font-mono text-[11px] opacity-60">
                      {link.handle}
                    </span>
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <Divider />

        <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-muted-foreground">
          <p>
            © {year} {SITE_PROFILE.name}. Built with @niwa/ui ·{" "}
            <Link
              href="/releases"
              className="font-mono text-[11px] transition-colors hover:text-foreground"
            >
              build {BUILD_INFO.shortSha}
            </Link>
          </p>
          <div className="flex items-center gap-4">
            <Link href="/about" className="transition-colors hover:text-foreground">
              About
            </Link>
            <Link href="/now" className="transition-colors hover:text-foreground">
              Now
            </Link>
            <Link href="/releases" className="transition-colors hover:text-foreground">
              Releases
            </Link>
            <Link href="/colophon" className="transition-colors hover:text-foreground">
              Colophon
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}

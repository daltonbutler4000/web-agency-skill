"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Moon, Sun, Mountain } from "lucide-react";
import { cn } from "@/lib/utils";
import { useStore } from "@/lib/store";
import { Button } from "@/components/ui/button";

const NAV = [
  { href: "/", label: "Explore" },
  { href: "/compare", label: "Compare" },
  { href: "/weather", label: "Weather" },
  { href: "/map", label: "Map" },
  { href: "/clubs", label: "Clubs" },
  { href: "/shortlist", label: "Shortlist" },
];

export function CurrencyToggle({ className }: { className?: string }) {
  const { state, update } = useStore();
  return (
    <div className={cn("inline-flex rounded-full border bg-card p-0.5 text-xs font-medium", className)} role="group" aria-label="Currency">
      {(["EUR", "GBP"] as const).map((c) => (
        <button
          key={c}
          onClick={() => update({ currency: c })}
          aria-pressed={state.currency === c}
          className={cn("rounded-full px-2.5 py-1 transition-colors", state.currency === c ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground")}
        >
          {c === "EUR" ? "€ EUR" : "£ GBP"}
        </button>
      ))}
    </div>
  );
}

function ThemeToggle() {
  // The class on <html> is the source of truth (set before paint by the inline script in layout.tsx).
  const toggle = () => {
    const next = !document.documentElement.classList.contains("dark");
    document.documentElement.classList.toggle("dark", next);
    try {
      localStorage.setItem("sde-theme", next ? "dark" : "light");
    } catch {}
  };
  return (
    <Button variant="ghost" size="icon" onClick={toggle} aria-label="Switch between light and dark mode">
      <Moon className="dark:hidden" />
      <Sun className="hidden dark:block" />
    </Button>
  );
}

export function SiteHeader() {
  const pathname = usePathname();
  const { compareIds, state } = useStore();
  const shortlisted = Object.values(state.user).filter((u) => u.status === "shortlisted" || u.favourite).length;
  const count = (href: string) => (href === "/compare" ? compareIds.length : href === "/shortlist" ? shortlisted : 0);
  return (
    <header className="sticky top-0 z-40 border-b border-[var(--hairline)] bg-background/85 backdrop-blur-md">
      <div className="mx-auto flex h-14 max-w-[1400px] items-center gap-4 px-4 sm:px-6">
        <Link href="/" className="flex shrink-0 items-center gap-2 font-semibold tracking-tight">
          <span className="grid size-7 place-items-center rounded-full bg-primary text-primary-foreground">
            <Mountain className="size-4" />
          </span>
          <span className="hidden sm:inline">Sol &amp; Sport</span>
        </Link>
        <nav className="-mx-1 flex flex-1 items-center gap-0.5 overflow-x-auto px-1 text-sm" aria-label="Main">
          {NAV.map((n) => {
            const active = n.href === "/" ? pathname === "/" || pathname.startsWith("/destinations") : pathname.startsWith(n.href);
            const c = count(n.href);
            return (
              <Link
                key={n.href}
                href={n.href}
                aria-current={active ? "page" : undefined}
                className={cn("flex items-center gap-1.5 rounded-full px-3 py-1.5 whitespace-nowrap transition-colors", active ? "bg-secondary font-medium text-foreground" : "text-muted-foreground hover:text-foreground")}
              >
                {n.label}
                {c > 0 && <span className="tnum rounded-full bg-[var(--lime)] px-1.5 text-[10px] leading-4 font-semibold text-[#1c2a08]">{c}</span>}
              </Link>
            );
          })}
        </nav>
        <CurrencyToggle className="hidden sm:inline-flex" />
        <ThemeToggle />
      </div>
    </header>
  );
}

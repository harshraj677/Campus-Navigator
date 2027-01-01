"use client";

import {
  ChevronRight,
  Info,
  LayoutDashboard,
  MapPin,
  Menu,
  Navigation,
  PanelLeft,
  Waypoints,
  X,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { api } from "@/lib/api";
import { cn } from "@/lib/utils";

const NAV = [
  { href: "/", label: "Overview", icon: LayoutDashboard },
  { href: "/navigation", label: "Campus Navigation", icon: Navigation },
  { href: "/locations", label: "Campus Locations", icon: MapPin },
  { href: "/visualizer", label: "A* Algorithm Visualizer", icon: Waypoints },
  { href: "/about", label: "About Project", icon: Info },
];

type Status = "checking" | "online" | "offline";

const STATUS = {
  checking: { dot: "bg-slate-400", text: "Checking…" },
  online: { dot: "bg-emerald-500", text: "Campus server online" },
  offline: { dot: "bg-red-500", text: "Campus server offline" },
};

export function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const [status, setStatus] = useState<Status>("checking");
  const current = NAV.find((item) => item.href === pathname) ?? NAV[0];

  useEffect(() => {
    const check = () =>
      api.health().then(
        () => setStatus("online"),
        () => setStatus("offline"),
      );
    void check();
    const timer = setInterval(check, 15000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => setMobileOpen(false), [pathname]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setMobileOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return (
    <div className="flex min-h-screen">
      {mobileOpen && (
        <div className="fixed inset-0 z-30 bg-navy-950/50 lg:hidden" onClick={() => setMobileOpen(false)} />
      )}
      <aside
        className={cn(
          "fixed inset-y-0 left-0 z-40 flex w-64 flex-col bg-navy-900 text-slate-300 transition-all",
          "lg:sticky lg:top-0 lg:h-screen lg:translate-x-0",
          mobileOpen ? "translate-x-0" : "invisible -translate-x-full lg:visible",
          collapsed && "lg:w-[4.5rem]",
        )}
      >
        <div className="flex h-16 items-center gap-3 border-b border-white/10 px-4">
          <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-blue-600 text-white">
            <Navigation className="size-5" />
          </span>
          <span className={cn("font-semibold text-white", collapsed && "lg:hidden")}>Campus Navigator</span>
          <button type="button" className="ml-auto lg:hidden" onClick={() => setMobileOpen(false)} aria-label="Close menu">
            <X className="size-5" />
          </button>
        </div>
        <nav aria-label="Main" className="flex-1 space-y-1 p-3">
          {NAV.map(({ href, label, icon: Icon }) => (
            <Link
              key={href}
              href={href}
              title={label}
              // Tapping the current page does not change the path, so close the menu here.
              onClick={() => setMobileOpen(false)}
              aria-current={href === current.href ? "page" : undefined}
              className={cn(
                "flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors",
                href === current.href ? "bg-blue-600 text-white" : "hover:bg-navy-800 hover:text-white",
              )}
            >
              <Icon className="size-[1.125rem] shrink-0" />
              <span className={cn(collapsed && "lg:sr-only")}>{label}</span>
            </Link>
          ))}
        </nav>
        <p className={cn("border-t border-white/10 p-4 text-xs text-slate-400", collapsed && "lg:hidden")}>
          AI project · A* search in Java
        </p>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-20 flex h-16 items-center gap-3 border-b border-slate-200 bg-white px-4 sm:px-6">
          <button type="button" className="rounded-md p-2 hover:bg-slate-100 lg:hidden" onClick={() => setMobileOpen(true)} aria-label="Open menu">
            <Menu className="size-5" />
          </button>
          <button
            type="button"
            className="hidden rounded-md p-2 text-slate-500 hover:bg-slate-100 lg:block"
            onClick={() => setCollapsed((c) => !c)}
            aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          >
            <PanelLeft className="size-5" />
          </button>
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold text-slate-900">{current.label}</p>
            <nav aria-label="Breadcrumb" className="flex items-center gap-1 text-xs text-slate-500">
              <Link href="/" className="hover:text-blue-700">
                Home
              </Link>
              <ChevronRight className="size-3" />
              <span className="truncate">{current.label}</span>
            </nav>
          </div>
          <div role="status" className="ml-auto flex items-center gap-2 rounded-full border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-600">
            <span className={cn("size-2 rounded-full", STATUS[status].dot)} />
            <span className="sr-only sm:not-sr-only">{STATUS[status].text}</span>
          </div>
        </header>
        <main className="mx-auto w-full max-w-7xl flex-1 p-4 sm:p-6">{children}</main>
      </div>
    </div>
  );
}

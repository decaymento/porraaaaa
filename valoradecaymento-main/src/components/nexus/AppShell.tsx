import { useState, type ReactNode } from "react";
import { Link, useRouterState } from "@tanstack/react-router";
import {
  LayoutDashboard,
  Package,
  Tags,
  Calculator,
  Receipt,
  Boxes,
  Target,
  BarChart3,
  TrendingUp,
  Settings2,
  Menu,
  Hexagon,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Sheet, SheetContent, SheetTrigger, SheetTitle } from "@/components/ui/sheet";
import { useNexus } from "@/lib/nexus/store";
import { brl } from "@/lib/nexus/format";
import { stockAnalysis } from "@/lib/nexus/calc";

const NAV = [
  { to: "/", label: "Dashboard", icon: LayoutDashboard },
  { to: "/produtos", label: "Produtos", icon: Package },
  { to: "/precificacao", label: "Precificação", icon: Tags },
  { to: "/simulador", label: "Simulador", icon: Calculator },
  { to: "/vendas", label: "Vendas", icon: Receipt },
  { to: "/estoque", label: "Estoque", icon: Boxes },
  { to: "/metas", label: "Metas", icon: Target },
  { to: "/analises", label: "Análises", icon: BarChart3 },
  { to: "/tendencias", label: "Tendências", icon: TrendingUp },
  { to: "/configuracoes", label: "Configurações", icon: Settings2 },
] as const;

function NavList({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  return (
    <nav className="flex flex-col gap-1">
      {NAV.map(({ to, label, icon: Icon }) => {
        const active = to === "/" ? pathname === "/" : pathname.startsWith(to);
        return (
          <Link
            key={to}
            to={to}
            onClick={onNavigate}
            className={cn(
              "group relative flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors",
              active
                ? "bg-sidebar-accent text-sidebar-accent-foreground"
                : "text-muted-foreground hover:bg-sidebar-accent/60 hover:text-foreground",
            )}
          >
            <span
              className={cn(
                "absolute left-0 h-5 w-0.5 rounded-full bg-primary transition-opacity",
                active ? "opacity-100" : "opacity-0",
              )}
            />
            <Icon className={cn("size-4 shrink-0", active && "text-primary")} />
            <span className="truncate">{label}</span>
          </Link>
        );
      })}
    </nav>
  );
}

function SidebarInner({ onNavigate }: { onNavigate?: () => void }) {
  const { data } = useNexus();
  const stock = stockAnalysis(data.products, data.settings);
  const invested = stock.reduce((s, v) => s + v.cost, 0);

  return (
    <div className="flex h-full flex-col gap-6 p-4">
      <div className="flex items-center gap-3 px-2 pt-1">
        <div className="grid size-9 shrink-0 place-items-center rounded-xl bg-primary/15 text-primary ring-1 ring-primary/25">
          <Hexagon className="size-4" />
        </div>
        <div className="min-w-0">
          <p className="truncate font-display text-base font-semibold leading-tight">NEXUS</p>
          <p className="truncate text-xs text-muted-foreground">
            {data.settings.businessName || "Inteligência comercial"}
          </p>
        </div>
      </div>

      <NavList onNavigate={onNavigate} />

      <div className="mt-auto rounded-xl border border-border bg-surface-2/70 p-3">
        <p className="label-caps">Capital em estoque</p>
        <p className="metric mt-1 text-lg font-semibold">{brl(invested)}</p>
        <p className="mt-1 text-xs text-muted-foreground">
          {stock.length} item(ns) · {stock.filter((s) => s.stagnant).length} parado(s)
        </p>
      </div>
    </div>
  );
}

export function AppShell({
  title,
  subtitle,
  actions,
  children,
}: {
  title: string;
  subtitle?: string;
  actions?: ReactNode;
  children: ReactNode;
}) {
  const [open, setOpen] = useState(false);

  return (
    <div className="min-h-screen lg:grid lg:grid-cols-[264px_minmax(0,1fr)]">
      <aside className="sticky top-0 hidden h-screen border-r border-sidebar-border bg-sidebar lg:block">
        <SidebarInner />
      </aside>

      <div className="min-w-0">
        <header className="sticky top-0 z-30 border-b border-border bg-background/80 backdrop-blur-xl">
          <div className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 px-4 py-4 sm:px-6 lg:grid-cols-[minmax(0,1fr)_auto]">
            <Sheet open={open} onOpenChange={setOpen}>
              <SheetTrigger
                aria-label="Abrir menu"
                className="grid size-9 place-items-center rounded-lg border border-border bg-surface text-muted-foreground transition-colors hover:text-foreground lg:hidden"
              >
                <Menu className="size-4" />
              </SheetTrigger>
              <SheetContent side="left" className="w-[280px] border-sidebar-border bg-sidebar p-0">
                <SheetTitle className="sr-only">Navegação</SheetTitle>
                <SidebarInner onNavigate={() => setOpen(false)} />
              </SheetContent>
            </Sheet>

            <div className="min-w-0">
              <h1 className="truncate text-lg font-semibold sm:text-xl">{title}</h1>
              {subtitle && (
                <p className="truncate text-xs text-muted-foreground sm:text-sm">{subtitle}</p>
              )}
            </div>

            {actions && <div className="flex shrink-0 items-center gap-2">{actions}</div>}
          </div>
        </header>

        <main className="px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
          <div className="mx-auto w-full max-w-[1400px] space-y-6">{children}</div>
        </main>
      </div>
    </div>
  );
}

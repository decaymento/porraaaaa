import type { ReactNode } from "react";
import { ArrowDownRight, ArrowUpRight, Minus } from "lucide-react";
import { Area, AreaChart, ResponsiveContainer } from "recharts";
import { cn } from "@/lib/utils";
import { pct } from "@/lib/nexus/format";

/** Cartão de indicador com variação e micrográfico opcional. */
export function StatCard({
  label,
  value,
  change,
  hint,
  spark,
  invertChange,
  className,
  delay = 0,
}: {
  label: string;
  value: string;
  change?: number;
  hint?: string;
  spark?: { value: number }[];
  invertChange?: boolean;
  className?: string;
  delay?: number;
}) {
  const good = change == null ? null : invertChange ? change <= 0 : change >= 0;
  const Icon = change == null ? Minus : change === 0 ? Minus : change > 0 ? ArrowUpRight : ArrowDownRight;

  return (
    <div
      className={cn("panel panel-hover rise relative overflow-hidden p-5", className)}
      style={{ animationDelay: `${delay}ms` }}
    >
      <p className="label-caps">{label}</p>
      <p className="metric mt-2 truncate text-xl font-semibold sm:text-2xl">{value}</p>

      <div className="mt-2 flex flex-wrap items-center gap-2 text-xs">
        {change != null && (
          <span
            className={cn(
              "inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 font-medium",
              good === null || change === 0
                ? "bg-muted text-muted-foreground"
                : good
                  ? "bg-success/12 text-success"
                  : "bg-destructive/12 text-destructive",
            )}
          >
            <Icon className="size-3" />
            {pct(Math.abs(change))}
          </span>
        )}
        {hint && <span className="text-muted-foreground">{hint}</span>}
      </div>

      {spark && spark.length > 1 && (
        <div className="pointer-events-none mt-3 h-10 opacity-80">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={spark} margin={{ top: 2, bottom: 0, left: 0, right: 0 }}>
              <defs>
                <linearGradient id={`sp-${label}`} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="var(--color-primary)" stopOpacity={0.35} />
                  <stop offset="100%" stopColor="var(--color-primary)" stopOpacity={0} />
                </linearGradient>
              </defs>
              <Area
                type="monotone"
                dataKey="value"
                stroke="var(--color-primary)"
                strokeWidth={1.6}
                fill={`url(#sp-${label})`}
                isAnimationActive={false}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      )}
    </div>
  );
}

export function Panel({
  title,
  description,
  actions,
  children,
  className,
  bodyClassName,
}: {
  title?: string;
  description?: string;
  actions?: ReactNode;
  children: ReactNode;
  className?: string;
  bodyClassName?: string;
}) {
  return (
    <section className={cn("panel rise overflow-hidden", className)}>
      {(title || actions) && (
        <header className="flex flex-col gap-3 border-b border-border px-5 py-4 sm:grid sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center">
          <div className="min-w-0">
            {title && <h2 className="truncate text-sm font-semibold sm:text-base">{title}</h2>}
            {description && (
              <p className="truncate text-xs text-muted-foreground">{description}</p>
            )}
          </div>
          {actions && <div className="flex shrink-0 items-center gap-2">{actions}</div>}
        </header>
      )}
      <div className={cn("p-5", bodyClassName)}>{children}</div>
    </section>
  );
}

export function EmptyState({ title, detail, action }: { title: string; detail: string; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-border px-6 py-12 text-center">
      <p className="font-medium">{title}</p>
      <p className="max-w-sm text-sm text-muted-foreground">{detail}</p>
      {action && <div className="mt-3">{action}</div>}
    </div>
  );
}

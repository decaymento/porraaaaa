import { useMemo, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { AppShell } from "@/components/nexus/AppShell";
import { Panel, StatCard, EmptyState } from "@/components/nexus/StatCard";
import { PerformanceChart, RangeTabs } from "@/components/nexus/PerformanceChart";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useNexus } from "@/lib/nexus/store";
import { rangeDays, salesInRange, totals, variation, type RangeKey } from "@/lib/nexus/calc";
import { categoryStats, rankings } from "@/lib/nexus/analytics";
import { brl, brlCompact, num, pct } from "@/lib/nexus/format";
import { CATEGORIES } from "@/lib/nexus/types";

export const Route = createFileRoute("/analises")({
  head: () => ({
    meta: [
      { title: "Análises — Nexus" },
      {
        name: "description",
        content:
          "Gráficos de faturamento, lucro, margem, categorias e rankings de produtos mais lucrativos e mais rápidos.",
      },
      { property: "og:title", content: "Análises — Nexus" },
      {
        property: "og:description",
        content: "Faturamento, lucro por categoria, ticket médio e rankings de produtos.",
      },
    ],
  }),
  component: AnalisesPage,
});

const PIE_COLORS = [
  "var(--color-chart-1)",
  "var(--color-chart-2)",
  "var(--color-chart-3)",
  "var(--color-chart-4)",
  "var(--color-chart-5)",
];

function AnalisesPage() {
  const { data } = useNexus();
  const [range, setRange] = useState<RangeKey>("3m");
  const [category, setCategory] = useState("todas");

  const days = rangeDays(range);
  const filtered = useMemo(
    () => data.sales.filter((s) => category === "todas" || s.category === category),
    [data.sales, category],
  );
  const cur = totals(salesInRange(filtered, days, 0));
  const prev = totals(salesInRange(filtered, days, 1));
  const cats = useMemo(() => categoryStats(filtered, days), [filtered, days]);
  const ranks = useMemo(() => rankings({ ...data, sales: filtered }), [data, filtered]);

  const hasData = filtered.length > 0;

  return (
    <AppShell
      title="Análises"
      subtitle="Estatísticas completas do seu negócio"
      actions={
        <Select value={category} onValueChange={setCategory}>
          <SelectTrigger className="h-9 w-40">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="todas">Todas categorias</SelectItem>
            {CATEGORIES.map((c) => (
              <SelectItem key={c} value={c}>
                {c}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      }
    >
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
        <StatCard label="Faturamento" value={brl(cur.revenue)} change={variation(cur.revenue, prev.revenue)} />
        <StatCard label="Lucro" value={brl(cur.profit)} change={variation(cur.profit, prev.profit)} delay={60} />
        <StatCard label="Margem média" value={pct(cur.margin)} change={cur.margin - prev.margin} delay={120} />
        <StatCard label="Ticket médio" value={brl(cur.ticket)} delay={180} />
        <StatCard
          label="Velocidade média"
          value={`${num(cur.avgDays)} dias`}
          hint={`${num(cur.count)} venda(s)`}
          invertChange
          delay={240}
        />
      </div>

      <Panel
        title="Evolução do negócio"
        description="Faturamento e lucro"
        actions={<RangeTabs value={range} onChange={setRange} />}
      >
        {hasData ? (
          <PerformanceChart sales={filtered} range={range} />
        ) : (
          <EmptyState title="Sem dados" detail="Registre vendas para visualizar a evolução." />
        )}
      </Panel>

      <div className="grid gap-4 lg:grid-cols-2">
        <Panel title="Faturamento e lucro por categoria">
          {cats.length ? (
            <div className="h-[300px]">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={cats} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
                  <CartesianGrid stroke="var(--color-border)" strokeDasharray="3 6" vertical={false} />
                  <XAxis
                    dataKey="category"
                    tickLine={false}
                    axisLine={false}
                    interval={0}
                    height={50}
                    tick={{ fill: "var(--color-muted-foreground)", fontSize: 10 }}
                  />
                  <YAxis
                    tickLine={false}
                    axisLine={false}
                    width={64}
                    tickFormatter={(v) => brlCompact(v)}
                    tick={{ fill: "var(--color-muted-foreground)", fontSize: 11 }}
                  />
                  <Tooltip
                    cursor={{ fill: "var(--color-accent)" }}
                    contentStyle={{
                      background: "var(--color-popover)",
                      border: "1px solid var(--color-border)",
                      borderRadius: 12,
                    }}
                    formatter={(v: number) => brl(v)}
                  />
                  <Bar dataKey="revenue" name="Faturamento" fill="var(--color-chart-1)" radius={[6, 6, 0, 0]} />
                  <Bar dataKey="profit" name="Lucro" fill="var(--color-chart-2)" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <EmptyState title="Sem dados por categoria" detail="Registre vendas para comparar categorias." />
          )}
        </Panel>

        <Panel title="Participação no faturamento">
          {cats.length ? (
            <div className="h-[300px]">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={cats}
                    dataKey="revenue"
                    nameKey="category"
                    innerRadius={62}
                    outerRadius={100}
                    paddingAngle={3}
                    stroke="var(--color-background)"
                  >
                    {cats.map((_, i) => (
                      <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{
                      background: "var(--color-popover)",
                      border: "1px solid var(--color-border)",
                      borderRadius: 12,
                    }}
                    formatter={(v: number) => brl(v)}
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <EmptyState title="Sem dados" detail="Registre vendas para ver a distribuição." />
          )}
        </Panel>
      </div>

      <div className="grid gap-4 lg:grid-cols-2 xl:grid-cols-3">
        <Panel title="Mais lucrativos">
          <Rank rows={ranks.maisLucrativos} format={brl} />
        </Panel>
        <Panel title="Vendem mais rápido">
          <Rank rows={ranks.maisRapidos} format={(v) => `${num(v)} dias`} />
        </Panel>
        <Panel title="Mais vendidos">
          <Rank rows={ranks.maisVendidos} format={(v) => `${num(v)}x`} />
        </Panel>
        <Panel title="Maior margem">
          <Rank rows={ranks.maiorMargem} format={(v) => pct(v)} />
        </Panel>
        <Panel title="Prejudicam o capital" className="lg:col-span-2 xl:col-span-2">
          <Rank rows={ranks.capitalPreso} format={brl} />
        </Panel>
      </div>
    </AppShell>
  );
}

function Rank({
  rows,
  format,
}: {
  rows: { id: string; name: string; category: string; value: number; hint: string }[];
  format: (v: number) => string;
}) {
  if (!rows.length)
    return <p className="py-6 text-center text-sm text-muted-foreground">Sem dados suficientes.</p>;
  return (
    <ol className="space-y-2">
      {rows.map((r, i) => (
        <li
          key={`${r.id}-${i}`}
          className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 rounded-lg border border-border/60 bg-surface-2/40 px-3 py-2.5"
        >
          <span className="grid size-6 shrink-0 place-items-center rounded-md bg-primary/12 text-xs font-semibold text-primary">
            {i + 1}
          </span>
          <div className="min-w-0">
            <p className="truncate text-sm font-medium">{r.name}</p>
            <p className="truncate text-xs text-muted-foreground">
              {r.category} · {r.hint}
            </p>
          </div>
          <span className="metric shrink-0 text-sm font-semibold">{format(r.value)}</span>
        </li>
      ))}
    </ol>
  );
}

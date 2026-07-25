import { useMemo, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { Plus, Sparkles, ArrowRight, Lightbulb, AlertTriangle, TrendingUp } from "lucide-react";
import { AppShell } from "@/components/nexus/AppShell";
import { StatCard, Panel, EmptyState } from "@/components/nexus/StatCard";
import { PerformanceChart, RangeTabs } from "@/components/nexus/PerformanceChart";
import { SaleDialog } from "@/components/nexus/SaleDialog";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { useNexus } from "@/lib/nexus/store";
import {
  buildSeries,
  goalProgress,
  rangeDays,
  salesInRange,
  stockAnalysis,
  totals,
  variation,
  type RangeKey,
} from "@/lib/nexus/calc";
import { buildInsights, rankings } from "@/lib/nexus/analytics";
import { brl, num, pct } from "@/lib/nexus/format";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Dashboard — Nexus | Inteligência comercial" },
      {
        name: "description",
        content:
          "Centro de comando do seu negócio: faturamento, lucro, margem, metas e insights automáticos gerados a partir dos seus dados.",
      },
      { property: "og:title", content: "Dashboard — Nexus | Inteligência comercial" },
      {
        property: "og:description",
        content: "Centro de comando do seu negócio: faturamento, lucro, margem, metas e insights automáticos gerados a partir dos seus dados.",
      },
    ],
  }),
  component: Dashboard,
});

const toneStyles = {
  positivo: "border-success/25 bg-success/8",
  neutro: "border-border bg-surface-2/50",
  alerta: "border-warning/25 bg-warning/8",
} as const;

function Dashboard() {
  const { data } = useNexus();
  const [range, setRange] = useState<RangeKey>("30d");
  const [saleOpen, setSaleOpen] = useState(false);

  const days = rangeDays(range);
  const cur = useMemo(() => totals(salesInRange(data.sales, days, 0)), [data.sales, days]);
  const prev = useMemo(() => totals(salesInRange(data.sales, days, 1)), [data.sales, days]);
  const stock = useMemo(() => stockAnalysis(data.products, data.settings), [data]);
  const invested = stock.reduce((s, v) => s + v.cost, 0);
  const insights = useMemo(() => buildInsights(data, range), [data, range]);
  const ranks = useMemo(() => rankings(data), [data]);

  const spark = useMemo(
    () => buildSeries(salesInRange(data.sales, days), days).map((d) => ({ value: d.revenue })),
    [data.sales, days],
  );

  const revenueGoal = data.goals.find((g) => g.type === "faturamento") ?? data.goals[0];
  const gp = revenueGoal ? goalProgress(revenueGoal, data.sales) : null;
  const isCountGoal = revenueGoal?.type === "vendas";
  const fmtGoal = (v: number) => (isCountGoal ? `${num(v)} venda(s)` : brl(v));

  return (
    <AppShell
      title="Dashboard"
      subtitle="Centro de comando do seu negócio"
      actions={
        <>
          <Button variant="outline" size="sm" asChild className="hidden sm:inline-flex">
            <Link to="/produtos">
              <Plus className="size-4" /> Produto
            </Link>
          </Button>
          <Button size="sm" onClick={() => setSaleOpen(true)}>
            <Plus className="size-4" /> Venda
          </Button>
        </>
      }
    >
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
        <StatCard
          label="Faturamento"
          value={brl(cur.revenue)}
          change={variation(cur.revenue, prev.revenue)}
          hint="vs. período anterior"
          spark={spark}
          delay={0}
        />
        <StatCard
          label="Lucro estimado"
          value={brl(cur.profit)}
          change={variation(cur.profit, prev.profit)}
          hint={`Margem média de ${pct(cur.margin)}`}
          delay={60}
        />
        <StatCard
          label="Margem média"
          value={pct(cur.margin)}
          change={cur.margin - prev.margin}
          hint="pontos percentuais"
          delay={120}
        />
        <StatCard
          label="Produtos vendidos"
          value={num(cur.count)}
          change={variation(cur.count, prev.count)}
          hint={`Ticket médio ${brl(cur.ticket)}`}
          delay={180}
        />
        <StatCard
          label="Investido em estoque"
          value={brl(invested)}
          hint={`${stock.length} item(ns) · potencial ${brl(stock.reduce((s, v) => s + v.potential, 0))}`}
          delay={240}
        />
      </div>

      <div className="grid gap-4 xl:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <Panel
          title="Desempenho"
          description="Faturamento e lucro ao longo do tempo"
          actions={<RangeTabs value={range} onChange={setRange} />}
        >
          {data.sales.length ? (
            <PerformanceChart sales={data.sales} range={range} />
          ) : (
            <EmptyState
              title="Sem vendas registradas"
              detail="Registre sua primeira venda para ver a evolução do faturamento e do lucro."
              action={<Button onClick={() => setSaleOpen(true)}>Registrar venda</Button>}
            />
          )}
        </Panel>

        <Panel title="Meta do período" description={gp ? `${revenueGoal!.period} · ${revenueGoal!.type}` : undefined}>
          {gp ? (
            <div className="space-y-5">
              <div>
                <p className="metric text-3xl font-semibold">{fmtGoal(gp.goal.target)}</p>
                <p className="mt-1 text-sm text-muted-foreground">
                  {fmtGoal(gp.achieved)} alcançados
                </p>
              </div>
              <div>
                <div className="mb-2 flex items-center justify-between text-xs">
                  <span className="font-medium text-primary">{pct(gp.percent, 0)} concluído</span>
                  <span className="text-muted-foreground">Faltam {fmtGoal(gp.remaining)}</span>
                </div>
                <Progress value={gp.percent} className="h-2" />
              </div>
              <div className="grid grid-cols-2 gap-3">
                {[
                  ["Dias restantes", num(gp.daysLeft)],
                  ["Por dia", fmtGoal(gp.perDay)],
                  ["Por semana", fmtGoal(gp.perWeek)],
                  ["Vendas necessárias", `${num(gp.salesNeeded)}`],
                ].map(([l, v]) => (
                  <div key={l} className="rounded-lg border border-border bg-surface-2/50 p-3">
                    <p className="label-caps">{l}</p>
                    <p className="metric mt-1 text-sm font-semibold">{v}</p>
                  </div>
                ))}
              </div>
              <p className="rounded-lg border border-primary/25 bg-primary/8 p-3 text-sm leading-relaxed">
                Você precisa {revenueGoal!.type === "vendas" ? "realizar" : "faturar"}{" "}
                <strong className="text-primary">{fmtGoal(gp.perDay)}</strong> por dia para atingir
                sua meta em {num(gp.daysLeft)} dia(s).
              </p>
            </div>
          ) : (
            <EmptyState
              title="Nenhuma meta definida"
              detail="Crie uma meta para acompanhar o ritmo necessário por dia e por semana."
              action={
                <Button asChild>
                  <Link to="/metas">Criar meta</Link>
                </Button>
              }
            />
          )}
        </Panel>
      </div>

      <Panel
        title="Insights do seu negócio"
        description="Gerados automaticamente a partir dos seus dados"
        actions={<Sparkles className="size-4 text-primary" />}
      >
        {insights.length ? (
          <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
            {insights.map((i, idx) => (
              <div
                key={i.id}
                className={`rise rounded-xl border p-4 ${toneStyles[i.tone]}`}
                style={{ animationDelay: `${idx * 50}ms` }}
              >
                <div className="flex items-center gap-2">
                  {i.tone === "alerta" ? (
                    <AlertTriangle className="size-4 shrink-0 text-warning" />
                  ) : i.tone === "positivo" ? (
                    <TrendingUp className="size-4 shrink-0 text-success" />
                  ) : (
                    <Lightbulb className="size-4 shrink-0 text-primary" />
                  )}
                  <p className="truncate text-sm font-semibold">{i.title}</p>
                </div>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{i.detail}</p>
              </div>
            ))}
          </div>
        ) : (
          <EmptyState
            title="Ainda sem dados suficientes"
            detail="Adicione produtos e registre vendas para o Nexus gerar análises."
          />
        )}
      </Panel>

      <div className="grid gap-4 lg:grid-cols-2">
        <Panel
          title="Produtos mais lucrativos"
          actions={
            <Link to="/analises" className="text-xs text-primary hover:underline">
              Ver análises <ArrowRight className="inline size-3" />
            </Link>
          }
        >
          <RankList rows={ranks.maisLucrativos} format={(v) => brl(v)} />
        </Panel>
        <Panel
          title="Capital parado"
          actions={
            <Link to="/estoque" className="text-xs text-primary hover:underline">
              Ver estoque <ArrowRight className="inline size-3" />
            </Link>
          }
        >
          <RankList rows={ranks.capitalPreso} format={(v) => brl(v)} />
        </Panel>
      </div>

      <SaleDialog open={saleOpen} onOpenChange={setSaleOpen} />
    </AppShell>
  );
}

function RankList({
  rows,
  format,
}: {
  rows: { id: string; name: string; category: string; value: number; hint: string }[];
  format: (v: number) => string;
}) {
  if (!rows.length)
    return <p className="py-6 text-center text-sm text-muted-foreground">Sem dados no período.</p>;
  return (
    <ol className="space-y-2">
      {rows.map((r, i) => (
        <li
          key={r.id}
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

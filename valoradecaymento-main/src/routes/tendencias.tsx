import { useMemo, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { ArrowDownRight, ArrowUpRight, Minus, Zap } from "lucide-react";
import { AppShell } from "@/components/nexus/AppShell";
import { Panel, EmptyState } from "@/components/nexus/StatCard";
import { RangeTabs } from "@/components/nexus/PerformanceChart";
import { Progress } from "@/components/ui/progress";
import { useNexus } from "@/lib/nexus/store";
import { rangeDays, type RangeKey } from "@/lib/nexus/calc";
import { buildTrends, categoryStats, priceBands } from "@/lib/nexus/analytics";
import { brl, num, pct } from "@/lib/nexus/format";

export const Route = createFileRoute("/tendencias")({
  head: () => ({
    meta: [
      { title: "Tendências — Nexus" },
      {
        name: "description",
        content:
          "Categorias em crescimento ou queda, faixas de preço mais líquidas e produtos que estão ficando parados.",
      },
      { property: "og:title", content: "Tendências — Nexus" },
      {
        property: "og:description",
        content: "Detecção de tendências reais a partir do histórico do seu próprio negócio.",
      },
    ],
  }),
  component: TendenciasPage,
});

function TendenciasPage() {
  const { data } = useNexus();
  const [range, setRange] = useState<RangeKey>("3m");
  const days = rangeDays(range);

  const trends = useMemo(() => buildTrends(data, range), [data, range]);
  const cats = useMemo(() => categoryStats(data.sales, days), [data.sales, days]);
  const bands = useMemo(() => priceBands(data.sales), [data.sales]);
  const maxBandCount = Math.max(1, ...bands.map((b) => b.count));

  const up = trends.filter((t) => t.direction === "up");
  const down = trends.filter((t) => t.direction === "down");

  return (
    <AppShell
      title="Tendências"
      subtitle="Padrões detectados nos seus próprios dados"
      actions={<RangeTabs value={range} onChange={setRange} />}
    >
      {trends.length === 0 ? (
        <EmptyState
          title="Ainda não há histórico suficiente"
          detail="As tendências surgem a partir da comparação entre períodos. Registre mais vendas para começar."
        />
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          <Panel title="Em crescimento" description={`${up.length} sinal(is) positivo(s)`}>
            <TrendList items={up} />
          </Panel>
          <Panel title="Em atenção" description={`${down.length} sinal(is) de queda`}>
            <TrendList items={down} />
          </Panel>
        </div>
      )}

      <Panel title="Desempenho por categoria" description="Comparação com o período anterior">
        {cats.length ? (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] text-sm">
              <thead>
                <tr className="text-left">
                  {["Categoria", "Faturamento", "Variação", "Margem", "Vendas", "Dias médios"].map(
                    (h) => (
                      <th key={h} className="label-caps pb-3">
                        {h}
                      </th>
                    ),
                  )}
                </tr>
              </thead>
              <tbody>
                {cats.map((c) => (
                  <tr key={c.category} className="border-t border-border/60">
                    <td className="py-3 font-medium">{c.category}</td>
                    <td className="metric py-3">{brl(c.revenue)}</td>
                    <td
                      className={`metric py-3 ${c.revenueChange >= 0 ? "text-success" : "text-destructive"}`}
                    >
                      {c.revenueChange >= 0 ? "+" : ""}
                      {pct(c.revenueChange)}
                    </td>
                    <td className="metric py-3">{pct(c.margin)}</td>
                    <td className="metric py-3">{num(c.count)}</td>
                    <td className="metric py-3">{num(c.avgDays)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <EmptyState title="Sem categorias no período" detail="Escolha um período maior." />
        )}
      </Panel>

      <Panel title="Faixas de preço" description="Onde seus produtos vendem melhor">
        {bands.length ? (
          <div className="space-y-4">
            {bands.map((b) => (
              <div key={b.label}>
                <div className="mb-2 grid grid-cols-[minmax(0,1fr)_auto] gap-3 text-sm">
                  <span className="truncate font-medium">{b.label}</span>
                  <span className="metric shrink-0 text-muted-foreground">
                    {num(b.count)} venda(s) · {num(b.avgDays)} dias · margem {pct(b.avgMargin)}
                  </span>
                </div>
                <Progress value={(b.count / maxBandCount) * 100} className="h-2" />
              </div>
            ))}
            <p className="flex gap-2 rounded-lg border border-primary/25 bg-primary/8 p-3 text-sm leading-relaxed">
              <Zap className="mt-0.5 size-4 shrink-0 text-primary" />
              <span>
                Produtos na faixa{" "}
                <strong className="text-primary">
                  {bands.slice().sort((a, b) => a.avgDays - b.avgDays)[0].label}
                </strong>{" "}
                apresentam a melhor velocidade de venda do seu histórico.
              </span>
            </p>
          </div>
        ) : (
          <EmptyState title="Sem vendas registradas" detail="As faixas aparecem após as primeiras vendas." />
        )}
      </Panel>
    </AppShell>
  );
}

function TrendList({ items }: { items: ReturnType<typeof buildTrends> }) {
  if (!items.length)
    return <p className="py-6 text-center text-sm text-muted-foreground">Nenhum sinal detectado.</p>;
  return (
    <ul className="space-y-3">
      {items.map((t, i) => {
        const Icon = t.direction === "up" ? ArrowUpRight : t.direction === "down" ? ArrowDownRight : Minus;
        return (
          <li
            key={t.id}
            className="rise grid grid-cols-[auto_minmax(0,1fr)_auto] items-start gap-3 rounded-xl border border-border bg-surface-2/40 p-4"
            style={{ animationDelay: `${i * 40}ms` }}
          >
            <span
              className={`grid size-8 shrink-0 place-items-center rounded-lg ${
                t.direction === "up" ? "bg-success/12 text-success" : "bg-warning/12 text-warning"
              }`}
            >
              <Icon className="size-4" />
            </span>
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold">{t.label}</p>
              <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{t.detail}</p>
            </div>
            <span className="metric shrink-0 text-sm font-semibold">{t.value}</span>
          </li>
        );
      })}
    </ul>
  );
}

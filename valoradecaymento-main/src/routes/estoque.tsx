import { useMemo } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { AlertTriangle } from "lucide-react";
import { AppShell } from "@/components/nexus/AppShell";
import { Panel, StatCard, EmptyState } from "@/components/nexus/StatCard";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { useNexus } from "@/lib/nexus/store";
import { margin, SPEED_LABEL, stockAnalysis, type SpeedClass } from "@/lib/nexus/calc";
import { buildRecommendations } from "@/lib/nexus/analytics";
import { brl, dateBR, num, pct } from "@/lib/nexus/format";
import { PRODUCT_STATUS_LABEL } from "@/lib/nexus/types";

export const Route = createFileRoute("/estoque")({
  head: () => ({
    meta: [
      { title: "Estoque e capital parado — Nexus" },
      {
        name: "description",
        content:
          "Veja quanto capital está investido, quanto está parado e quais produtos travam o seu caixa.",
      },
      { property: "og:title", content: "Estoque e capital parado — Nexus" },
      {
        property: "og:description",
        content: "Capital investido, valor potencial de venda e produtos de baixa velocidade.",
      },
    ],
  }),
  component: EstoquePage,
});

const speedTone: Record<SpeedClass, string> = {
  alta: "border-success/40 text-success",
  media: "border-chart-2/40 text-chart-2",
  baixa: "border-warning/40 text-warning",
};

function EstoquePage() {
  const { data } = useNexus();
  const stock = useMemo(() => stockAnalysis(data.products, data.settings), [data]);
  const recs = useMemo(() => buildRecommendations(data), [data]);

  const invested = stock.reduce((s, v) => s + v.cost, 0);
  const potential = stock.reduce((s, v) => s + v.potential, 0);
  const stagnant = stock.filter((s) => s.stagnant);
  const stagnantCapital = stagnant.reduce((s, v) => s + v.cost, 0);

  const groups: { key: SpeedClass; items: typeof stock }[] = (["alta", "media", "baixa"] as const).map(
    (key) => ({ key, items: stock.filter((s) => s.speed === key) }),
  );

  return (
    <AppShell title="Estoque" subtitle="Capital investido, potencial e produtos parados">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Valor investido" value={brl(invested)} hint={`${stock.length} item(ns)`} />
        <StatCard label="Valor potencial de venda" value={brl(potential)} delay={60} />
        <StatCard
          label="Lucro potencial"
          value={brl(potential - invested)}
          hint={`Margem ${pct(margin(potential, invested))}`}
          delay={120}
        />
        <StatCard
          label="Capital parado"
          value={brl(stagnantCapital)}
          hint={`${stagnant.length} produto(s) há +${data.settings.stagnantDays} dias`}
          delay={180}
        />
      </div>

      {stagnantCapital > 0 && (
        <div className="rise flex gap-3 rounded-xl border border-warning/30 bg-warning/8 p-4">
          <AlertTriangle className="mt-0.5 size-4 shrink-0 text-warning" />
          <p className="text-sm leading-relaxed">
            Você possui <strong>{brl(stagnantCapital)}</strong> investidos em produtos parados há
            mais de {data.settings.stagnantDays} dias. Considere reduzir a margem desses produtos
            para liberar capital — isso representa{" "}
            {pct(invested > 0 ? (stagnantCapital / invested) * 100 : 0)} do seu capital em estoque.
          </p>
        </div>
      )}

      <div className="grid gap-4 lg:grid-cols-3">
        {groups.map((g) => (
          <Panel
            key={g.key}
            title={SPEED_LABEL[g.key]}
            description={`${g.items.length} produto(s) · ${brl(g.items.reduce((s, v) => s + v.cost, 0))}`}
            bodyClassName="p-4"
          >
            {g.items.length ? (
              <ul className="space-y-2">
                {g.items.map((item) => (
                  <li
                    key={item.product.id}
                    className="rounded-lg border border-border/60 bg-surface-2/40 p-3"
                  >
                    <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-2">
                      <p className="truncate text-sm font-medium">{item.product.name}</p>
                      <Badge variant="outline" className={speedTone[item.speed]}>
                        {num(item.daysInStock)}d
                      </Badge>
                    </div>
                    <p className="mt-1 text-xs text-muted-foreground">
                      {PRODUCT_STATUS_LABEL[item.product.status]} · desde{" "}
                      {dateBR(item.product.acquiredAt)}
                    </p>
                    <div className="mt-2 flex items-center justify-between text-xs">
                      <span className="text-muted-foreground">Investido {brl(item.cost)}</span>
                      <span className="metric font-semibold text-success">
                        +{brl(item.potentialProfit)}
                      </span>
                    </div>
                    <Progress
                      value={Math.min(100, (item.daysInStock / (data.settings.stagnantDays * 2)) * 100)}
                      className="mt-2 h-1"
                    />
                  </li>
                ))}
              </ul>
            ) : (
              <p className="py-6 text-center text-sm text-muted-foreground">
                Nenhum produto nesta faixa.
              </p>
            )}
          </Panel>
        ))}
      </div>

      <Panel title="Recomendações" description="Baseadas em regras matemáticas sobre seus dados">
        {recs.length ? (
          <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
            {recs.map((r, i) => (
              <div
                key={r.id}
                className={`rise rounded-xl border p-4 ${
                  r.severity === "critico"
                    ? "border-destructive/30 bg-destructive/8"
                    : r.severity === "atencao"
                      ? "border-warning/30 bg-warning/8"
                      : "border-border bg-surface-2/50"
                }`}
                style={{ animationDelay: `${i * 40}ms` }}
              >
                <p className="text-sm font-semibold">{r.title}</p>
                <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">{r.detail}</p>
              </div>
            ))}
          </div>
        ) : (
          <EmptyState
            title="Nada a corrigir"
            detail="Seus produtos estão dentro das faixas de margem e tempo configuradas."
          />
        )}
      </Panel>
    </AppShell>
  );
}

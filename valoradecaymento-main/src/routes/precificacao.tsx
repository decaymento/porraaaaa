import { useEffect, useMemo, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { Tags, Info } from "lucide-react";
import { AppShell } from "@/components/nexus/AppShell";
import { Panel, EmptyState } from "@/components/nexus/StatCard";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Slider } from "@/components/ui/slider";
import { useNexus } from "@/lib/nexus/store";
import { analyzePricing } from "@/lib/nexus/calc";
import { brl, parseNumber, pct } from "@/lib/nexus/format";

export const Route = createFileRoute("/precificacao")({
  head: () => ({
    meta: [
      { title: "Precificação inteligente — Nexus" },
      {
        name: "description",
        content:
          "Calcule preço mínimo, competitivo, recomendado e máximo de cada produto com base em custo real, histórico e mercado.",
      },
      { property: "og:title", content: "Precificação inteligente — Nexus" },
      {
        property: "og:description",
        content: "Preço mínimo, competitivo, recomendado e máximo calculados a partir dos seus dados.",
      },
    ],
  }),
  component: PrecificacaoPage,
});

function PrecificacaoPage() {
  const { data, updateProduct } = useNexus();
  const [productId, setProductId] = useState("");

  useEffect(() => {
    if (!productId && data.products.length) setProductId(data.products[0].id);
  }, [data.products, productId]);

  const product = data.products.find((p) => p.id === productId);
  const analysis = useMemo(
    () => (product ? analyzePricing(product, data.sales, data.settings) : null),
    [product, data.sales, data.settings],
  );

  if (!data.products.length) {
    return (
      <AppShell title="Precificação inteligente" subtitle="Análise de preço ideal por produto">
        <EmptyState
          title="Cadastre um produto primeiro"
          detail="A precificação usa o custo total real do produto e o seu histórico de vendas."
        />
      </AppShell>
    );
  }

  const tierTone = {
    minimo: "border-destructive/30 bg-destructive/8",
    competitivo: "border-chart-2/30 bg-chart-2/8",
    recomendado: "border-primary/40 bg-primary/10",
    maximo: "border-warning/30 bg-warning/8",
  } as const;

  return (
    <AppShell
      title="Precificação inteligente"
      subtitle="Preço mínimo, competitivo, recomendado e máximo"
    >
      <Panel bodyClassName="p-4">
        <div className="grid gap-3 md:grid-cols-[minmax(0,1fr)_180px_180px]">
          <div>
            <Label>Produto</Label>
            <Select value={productId} onValueChange={setProductId}>
              <SelectTrigger>
                <SelectValue placeholder="Selecione" />
              </SelectTrigger>
              <SelectContent>
                {data.products.map((p) => (
                  <SelectItem key={p.id} value={p.id}>
                    {p.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label htmlFor="cur">Preço atual</Label>
            <Input
              id="cur"
              inputMode="decimal"
              value={product?.listPrice || ""}
              onChange={(e) =>
                product && updateProduct(product.id, { listPrice: parseNumber(e.target.value) })
              }
            />
          </div>
          <div>
            <Label htmlFor="mkt">Concorrência</Label>
            <Input
              id="mkt"
              inputMode="decimal"
              placeholder="opcional"
              value={product?.marketPrice ?? ""}
              onChange={(e) =>
                product &&
                updateProduct(product.id, { marketPrice: parseNumber(e.target.value) || undefined })
              }
            />
          </div>
        </div>
      </Panel>

      {analysis && product && (
        <>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {analysis.tiers.map((t, i) => (
              <div
                key={t.key}
                className={`rise rounded-xl border p-5 ${tierTone[t.key]}`}
                style={{ animationDelay: `${i * 60}ms` }}
              >
                <p className="label-caps">{t.label}</p>
                <p className="metric mt-2 text-2xl font-semibold">{brl(t.price)}</p>
                <p className="mt-1 text-sm text-muted-foreground">
                  Lucro {brl(t.profit)} · margem {pct(t.margin)}
                </p>
                <p className="mt-3 text-xs leading-relaxed text-muted-foreground">{t.description}</p>
              </div>
            ))}
          </div>

          <div className="grid gap-4 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
            <Panel title="Diagnóstico do preço atual" actions={<Tags className="size-4 text-primary" />}>
              <div className="grid gap-3 sm:grid-cols-2">
                {[
                  ["Custo total real", brl(analysis.cost)],
                  ["Preço atual", brl(analysis.current)],
                  [
                    "Diferença para o recomendado",
                    `${analysis.gapToRecommended >= 0 ? "+" : ""}${pct(analysis.gapToRecommended)}`,
                  ],
                  ["Pode aumentar até", brl(analysis.headroom)],
                  ["Para vender mais rápido, reduzir", brl(analysis.discountToSellFast)],
                  [
                    "Lucro no preço atual",
                    brl(analysis.current - analysis.cost),
                  ],
                ].map(([l, v]) => (
                  <div key={l} className="rounded-lg border border-border bg-surface-2/40 p-3">
                    <p className="label-caps">{l}</p>
                    <p className="metric mt-1 text-base font-semibold">{v}</p>
                  </div>
                ))}
              </div>

              <div className="mt-4 flex gap-3 rounded-lg border border-primary/25 bg-primary/8 p-4">
                <Info className="mt-0.5 size-4 shrink-0 text-primary" />
                <p className="text-sm leading-relaxed">{analysis.insight}</p>
              </div>

              <div className="mt-4 flex flex-wrap gap-2">
                {analysis.tiers.map((t) => (
                  <Button
                    key={t.key}
                    size="sm"
                    variant={t.key === "recomendado" ? "default" : "outline"}
                    onClick={() => updateProduct(product.id, { listPrice: t.price })}
                  >
                    Aplicar {t.label.toLowerCase()}
                  </Button>
                ))}
              </div>
            </Panel>

            <Panel title="Simular margem desejada">
              <MarginSimulator cost={analysis.cost} />
            </Panel>
          </div>
        </>
      )}
    </AppShell>
  );
}

/** Ajusta a margem alvo e mostra o preço resultante em tempo real. */
function MarginSimulator({ cost }: { cost: number }) {
  const [m, setM] = useState(35);
  const price = m >= 100 ? cost : cost / (1 - m / 100);
  return (
    <div className="space-y-5">
      <div>
        <div className="mb-3 flex items-center justify-between">
          <span className="label-caps">Margem desejada</span>
          <span className="metric text-sm font-semibold text-primary">{pct(m, 0)}</span>
        </div>
        <Slider value={[m]} min={5} max={80} step={1} onValueChange={([v]) => setM(v)} />
      </div>
      <div className="rounded-lg border border-border bg-surface-2/40 p-4">
        <p className="label-caps">Preço necessário</p>
        <p className="metric mt-1 text-3xl font-semibold">{brl(price)}</p>
        <p className="mt-2 text-sm text-muted-foreground">
          Lucro de {brl(price - cost)} sobre um custo total de {brl(cost)}.
        </p>
      </div>
      <p className="text-xs leading-relaxed text-muted-foreground">
        Fórmula aplicada: preço = custo total ÷ (1 − margem). A margem é sempre calculada sobre o
        preço de venda, nunca sobre o custo.
      </p>
    </div>
  );
}

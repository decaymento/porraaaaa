import { useMemo, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { CheckCircle2, AlertTriangle, XCircle } from "lucide-react";
import { AppShell } from "@/components/nexus/AppShell";
import { Panel } from "@/components/nexus/StatCard";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import { useNexus } from "@/lib/nexus/store";
import { simulatePurchase, totals, type SimulationInput } from "@/lib/nexus/calc";
import { brl, num, parseNumber, pct } from "@/lib/nexus/format";

export const Route = createFileRoute("/simulador")({
  head: () => ({
    meta: [
      { title: "Simulador de compra — Nexus" },
      {
        name: "description",
        content:
          "Descubra se vale a pena comprar um produto: custo total, lucro, margem, ROI, capital e tempo de retorno.",
      },
      { property: "og:title", content: "Simulador de compra — Nexus" },
      {
        property: "og:description",
        content: "Análise de viabilidade de compra com lucro, margem, ROI e recomendação objetiva.",
      },
    ],
  }),
  component: SimuladorPage,
});

const FIELDS: { key: keyof SimulationInput; label: string; hint?: string }[] = [
  { key: "askingPrice", label: "Preço pedido pelo vendedor" },
  { key: "repair", label: "Custo estimado de reparo" },
  { key: "parts", label: "Peças" },
  { key: "transport", label: "Transporte / frete" },
  { key: "other", label: "Outros custos" },
  { key: "expectedSale", label: "Preço estimado de venda" },
  { key: "expectedDays", label: "Dias estimados até vender", hint: "dias" },
];

function SimuladorPage() {
  const { data } = useNexus();
  const history = totals(data.sales);

  const [name, setName] = useState("");
  const [input, setInput] = useState<SimulationInput>({
    askingPrice: 600,
    repair: 120,
    parts: 80,
    transport: 60,
    other: 0,
    expectedSale: 1300,
    expectedDays: Math.round(history.avgDays) || 20,
  });

  const result = useMemo(() => simulatePurchase(input, data.settings), [input, data.settings]);

  const verdictUI = {
    vale_a_pena: {
      label: "VALE A PENA",
      cls: "border-success/40 bg-success/10 text-success",
      Icon: CheckCircle2,
    },
    atencao: {
      label: "ATENÇÃO",
      cls: "border-warning/40 bg-warning/10 text-warning",
      Icon: AlertTriangle,
    },
    nao_recomendado: {
      label: "NÃO RECOMENDADO",
      cls: "border-destructive/40 bg-destructive/10 text-destructive",
      Icon: XCircle,
    },
  }[result.verdict];

  const { Icon } = verdictUI;

  return (
    <AppShell title="Simulador de compra" subtitle="Vale a pena comprar este produto?">
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
        <Panel title="Dados da oportunidade">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <Label htmlFor="sim-name">Produto</Label>
              <Input
                id="sim-name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Geladeira Consul 300L"
              />
            </div>
            {FIELDS.map((f) => (
              <div key={f.key}>
                <Label htmlFor={`sim-${f.key}`}>{f.label}</Label>
                <Input
                  id={`sim-${f.key}`}
                  inputMode="decimal"
                  value={input[f.key] || ""}
                  onChange={(e) =>
                    setInput((s) => ({ ...s, [f.key]: parseNumber(e.target.value) }))
                  }
                />
              </div>
            ))}
          </div>
          <p className="mt-4 text-xs leading-relaxed text-muted-foreground">
            Sugestão automática: seu tempo médio histórico até a venda é de{" "}
            {num(history.avgDays, 0)} dias e sua margem média é de {pct(history.margin)}.
          </p>
        </Panel>

        <div className="space-y-4">
          <div className={`rise rounded-xl border p-6 ${verdictUI.cls}`}>
            <div className="flex items-center gap-3">
              <Icon className="size-6 shrink-0" />
              <div className="min-w-0">
                <p className="font-display text-xl font-semibold tracking-tight">
                  {verdictUI.label}
                </p>
                <p className="text-xs opacity-80">
                  Índice de oportunidade: {result.score}/100
                </p>
              </div>
            </div>
            <Progress value={result.score} className="mt-4 h-2" />
            <p className="mt-4 text-sm leading-relaxed text-foreground">{result.reason}</p>
          </div>

          <Panel title="Números da operação">
            <div className="grid gap-3 sm:grid-cols-2">
              {[
                ["Custo total", brl(result.cost)],
                ["Lucro estimado", brl(result.profit)],
                ["Margem", pct(result.margin)],
                ["ROI", pct(result.roi)],
                ["Capital necessário", brl(result.capital)],
                ["Retorno estimado em", `${num(result.paybackDays)} dias`],
              ].map(([l, v]) => (
                <div key={l} className="rounded-lg border border-border bg-surface-2/40 p-3">
                  <p className="label-caps">{l}</p>
                  <p className="metric mt-1 text-base font-semibold">{v}</p>
                </div>
              ))}
            </div>
            <p className="mt-4 text-xs leading-relaxed text-muted-foreground">
              A recomendação considera margem (peso 50), ROI (peso 25) e liquidez esperada (peso
              25), comparados às suas margens mínima ({pct(data.settings.minMargin * 100, 0)}) e
              alvo ({pct(data.settings.targetMargin * 100, 0)}).
            </p>
          </Panel>
        </div>
      </div>
    </AppShell>
  );
}

import { createFileRoute } from "@tanstack/react-router";
import { Database, RotateCcw, Download, Trash2 } from "lucide-react";
import { AppShell } from "@/components/nexus/AppShell";
import { Panel } from "@/components/nexus/StatCard";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import { useNexus } from "@/lib/nexus/store";
import { brl, num, pct } from "@/lib/nexus/format";

export const Route = createFileRoute("/configuracoes")({
  head: () => ({
    meta: [
      { title: "Configurações — Nexus" },
      {
        name: "description",
        content:
          "Ajuste margem mínima, margem alvo, prazo de capital parado e gerencie os dados do seu Nexus.",
      },
      { property: "og:title", content: "Configurações — Nexus" },
      {
        property: "og:description",
        content: "Margens, prazos e gestão dos dados locais do sistema.",
      },
    ],
  }),
  component: ConfiguracoesPage,
});

function ConfiguracoesPage() {
  const { data, updateSettings, resetDemo, wipe } = useNexus();
  const s = data.settings;

  const exportJson = () => {
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "nexus-dados.json";
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <AppShell title="Configurações" subtitle="Parâmetros de cálculo e dados do sistema">
      <div className="grid gap-4 lg:grid-cols-2">
        <Panel title="Negócio">
          <Label htmlFor="biz">Nome do negócio</Label>
          <Input
            id="biz"
            value={s.businessName}
            onChange={(e) => updateSettings({ businessName: e.target.value })}
          />
          <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
            Usado na identificação do painel. Nenhum dado sai do seu dispositivo — tudo é
            armazenado localmente no navegador.
          </p>
        </Panel>

        <Panel title="Parâmetros de precificação">
          <div className="space-y-6">
            <div>
              <div className="mb-3 flex items-center justify-between">
                <span className="text-sm font-medium">Margem mínima aceitável</span>
                <span className="metric text-sm font-semibold text-primary">
                  {pct(s.minMargin * 100, 0)}
                </span>
              </div>
              <Slider
                value={[s.minMargin * 100]}
                min={5}
                max={60}
                step={1}
                onValueChange={([v]) => updateSettings({ minMargin: v / 100 })}
              />
            </div>
            <div>
              <div className="mb-3 flex items-center justify-between">
                <span className="text-sm font-medium">Margem alvo</span>
                <span className="metric text-sm font-semibold text-primary">
                  {pct(s.targetMargin * 100, 0)}
                </span>
              </div>
              <Slider
                value={[s.targetMargin * 100]}
                min={10}
                max={80}
                step={1}
                onValueChange={([v]) => updateSettings({ targetMargin: v / 100 })}
              />
            </div>
            <div>
              <div className="mb-3 flex items-center justify-between">
                <span className="text-sm font-medium">Dias para considerar capital parado</span>
                <span className="metric text-sm font-semibold text-primary">
                  {num(s.stagnantDays)} dias
                </span>
              </div>
              <Slider
                value={[s.stagnantDays]}
                min={7}
                max={120}
                step={1}
                onValueChange={([v]) => updateSettings({ stagnantDays: v })}
              />
            </div>
          </div>
        </Panel>
      </div>

      <Panel title="Dados" description="Armazenamento local (localStorage)">
        <div className="grid gap-3 sm:grid-cols-3">
          {[
            ["Produtos", num(data.products.length)],
            ["Vendas", num(data.sales.length)],
            [
              "Capital em estoque",
              brl(
                data.products
                  .filter((p) => p.status !== "vendido")
                  .reduce((acc, p) => acc + p.costs.reduce((x, c) => x + c.amount, 0), 0),
              ),
            ],
          ].map(([l, v]) => (
            <div key={l} className="rounded-lg border border-border bg-surface-2/40 p-3">
              <p className="label-caps">{l}</p>
              <p className="metric mt-1 text-lg font-semibold">{v}</p>
            </div>
          ))}
        </div>

        <div className="mt-4 flex flex-wrap gap-2">
          <Button variant="outline" onClick={exportJson}>
            <Download className="size-4" /> Exportar dados
          </Button>
          <Button variant="outline" onClick={resetDemo}>
            <RotateCcw className="size-4" /> Restaurar demonstração
          </Button>
          <Button variant="ghost" className="text-destructive hover:text-destructive" onClick={wipe}>
            <Trash2 className="size-4" /> Limpar todos os dados
          </Button>
        </div>

        <p className="mt-4 flex gap-2 text-xs leading-relaxed text-muted-foreground">
          <Database className="mt-0.5 size-4 shrink-0" />
          <span>
            A camada de dados é isolada em <code>src/lib/nexus/storage.ts</code>. Trocar
            localStorage por um backend com banco de dados exige alterar apenas esse arquivo.
          </span>
        </p>
      </Panel>
    </AppShell>
  );
}

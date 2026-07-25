import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { Plus, Trash2, Target } from "lucide-react";
import { AppShell } from "@/components/nexus/AppShell";
import { Panel, EmptyState } from "@/components/nexus/StatCard";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useNexus } from "@/lib/nexus/store";
import { goalProgress } from "@/lib/nexus/calc";
import { brl, num, parseNumber, pct, todayISO, dateBR } from "@/lib/nexus/format";
import { GOAL_TYPE_LABEL, type GoalPeriod, type GoalType } from "@/lib/nexus/types";

export const Route = createFileRoute("/metas")({
  head: () => ({
    meta: [
      { title: "Metas — Nexus" },
      {
        name: "description",
        content:
          "Defina metas de faturamento, lucro e vendas e veja quanto precisa alcançar por dia, por semana e em número de vendas.",
      },
      { property: "og:title", content: "Metas — Nexus" },
      {
        property: "og:description",
        content: "Metas semanais, mensais e anuais com ritmo diário calculado automaticamente.",
      },
    ],
  }),
  component: MetasPage,
});

function MetasPage() {
  const { data, addGoal, removeGoal } = useNexus();
  const [open, setOpen] = useState(false);
  const [type, setType] = useState<GoalType>("faturamento");
  const [period, setPeriod] = useState<GoalPeriod>("mensal");
  const [target, setTarget] = useState(10000);

  const fmt = (t: GoalType, v: number) => (t === "vendas" ? `${num(v)} venda(s)` : brl(v));

  return (
    <AppShell
      title="Metas"
      subtitle="Ritmo necessário para bater seus objetivos"
      actions={
        <Button size="sm" onClick={() => setOpen(true)}>
          <Plus className="size-4" /> Nova meta
        </Button>
      }
    >
      {data.goals.length === 0 ? (
        <EmptyState
          title="Nenhuma meta criada"
          detail="Crie metas de faturamento, lucro ou quantidade de vendas para acompanhar seu ritmo."
          action={<Button onClick={() => setOpen(true)}>Criar meta</Button>}
        />
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          {data.goals.map((g, i) => {
            const gp = goalProgress(g, data.sales);
            return (
              <Panel
                key={g.id}
                title={`Meta de ${GOAL_TYPE_LABEL[g.type].toLowerCase()} — ${g.period}`}
                description={`${dateBR(gp.periodStart)} a ${dateBR(gp.periodEnd)}`}
                className="rise"
                actions={
                  <Button
                    size="icon"
                    variant="ghost"
                    aria-label="Remover meta"
                    className="text-destructive hover:text-destructive"
                    onClick={() => removeGoal(g.id)}
                  >
                    <Trash2 className="size-4" />
                  </Button>
                }
              >
                <div className="flex flex-wrap items-end justify-between gap-3">
                  <div>
                    <p className="label-caps">Objetivo</p>
                    <p className="metric text-3xl font-semibold">{fmt(g.type, g.target)}</p>
                  </div>
                  <div className="text-right">
                    <p className="label-caps">Alcançado</p>
                    <p className="metric text-xl font-semibold text-primary">
                      {fmt(g.type, gp.achieved)}
                    </p>
                  </div>
                </div>

                <div className="mt-4">
                  <div className="mb-2 flex items-center justify-between text-xs">
                    <span className="font-medium text-primary">{pct(gp.percent, 0)} concluído</span>
                    <span className="text-muted-foreground">
                      Faltam {fmt(g.type, gp.remaining)}
                    </span>
                  </div>
                  <Progress value={gp.percent} className="h-2" />
                </div>

                <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
                  {[
                    ["Dias restantes", num(gp.daysLeft)],
                    ["Por dia", fmt(g.type, gp.perDay)],
                    ["Por semana", fmt(g.type, gp.perWeek)],
                    ["Vendas necessárias", num(gp.salesNeeded)],
                  ].map(([l, v]) => (
                    <div key={l} className="rounded-lg border border-border bg-surface-2/40 p-3">
                      <p className="label-caps">{l}</p>
                      <p className="metric mt-1 text-sm font-semibold">{v}</p>
                    </div>
                  ))}
                </div>

                <p className="mt-4 flex gap-2 rounded-lg border border-primary/25 bg-primary/8 p-3 text-sm leading-relaxed">
                  <Target className="mt-0.5 size-4 shrink-0 text-primary" />
                  <span>
                    Você precisa realizar aproximadamente{" "}
                    <strong className="text-primary">{num(gp.salesNeeded)} venda(s)</strong> para
                    atingir esta meta, mantendo seu desempenho médio atual.
                  </span>
                </p>
              </Panel>
            );
          })}
        </div>
      )}

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Nova meta</DialogTitle>
            <DialogDescription>
              O Nexus calcula automaticamente o ritmo diário e semanal necessário.
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-4">
            <div>
              <Label>Tipo</Label>
              <Select value={type} onValueChange={(v) => setType(v as GoalType)}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {Object.entries(GOAL_TYPE_LABEL).map(([k, v]) => (
                    <SelectItem key={k} value={k}>
                      {v}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>Período</Label>
              <Select value={period} onValueChange={(v) => setPeriod(v as GoalPeriod)}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="semanal">Semanal</SelectItem>
                  <SelectItem value="mensal">Mensal</SelectItem>
                  <SelectItem value="anual">Anual</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label htmlFor="g-target">Objetivo</Label>
              <Input
                id="g-target"
                inputMode="decimal"
                value={target || ""}
                onChange={(e) => setTarget(parseNumber(e.target.value))}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setOpen(false)}>
              Cancelar
            </Button>
            <Button
              disabled={target <= 0}
              onClick={() => {
                addGoal({ type, period, target, startDate: todayISO() });
                setOpen(false);
              }}
            >
              Criar meta
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </AppShell>
  );
}

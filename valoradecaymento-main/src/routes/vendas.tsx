import { useMemo, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { Plus, Trash2, Search } from "lucide-react";
import { AppShell } from "@/components/nexus/AppShell";
import { Panel, StatCard, EmptyState } from "@/components/nexus/StatCard";
import { SaleDialog } from "@/components/nexus/SaleDialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useNexus } from "@/lib/nexus/store";
import { margin, totals } from "@/lib/nexus/calc";
import { brl, dateBR, num, pct } from "@/lib/nexus/format";
import { PAYMENT_LABEL } from "@/lib/nexus/types";

export const Route = createFileRoute("/vendas")({
  head: () => ({
    meta: [
      { title: "Vendas — Nexus" },
      {
        name: "description",
        content:
          "Registre vendas e acompanhe faturamento, lucro real, margem e velocidade de venda de cada negócio fechado.",
      },
      { property: "og:title", content: "Vendas — Nexus" },
      {
        property: "og:description",
        content: "Histórico de vendas com lucro real, margem e tempo até a venda.",
      },
    ],
  }),
  component: VendasPage,
});

function VendasPage() {
  const { data, removeSale } = useNexus();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");

  const list = useMemo(() => {
    const q = query.trim().toLowerCase();
    return data.sales
      .filter(
        (s) =>
          !q ||
          [s.productName, s.category, s.customer ?? ""].some((v) => v.toLowerCase().includes(q)),
      )
      .slice()
      .sort((a, b) => b.date.localeCompare(a.date));
  }, [data.sales, query]);

  const t = totals(list);

  return (
    <AppShell
      title="Vendas"
      subtitle={`${data.sales.length} venda(s) registrada(s)`}
      actions={
        <Button size="sm" onClick={() => setOpen(true)}>
          <Plus className="size-4" /> Registrar venda
        </Button>
      }
    >
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Faturamento total" value={brl(t.revenue)} />
        <StatCard label="Lucro total" value={brl(t.profit)} hint={`Margem ${pct(t.margin)}`} delay={60} />
        <StatCard label="Ticket médio" value={brl(t.ticket)} delay={120} />
        <StatCard
          label="Tempo médio até vender"
          value={`${num(t.avgDays)} dias`}
          hint={`Lucro médio ${brl(t.avgProfit)}`}
          delay={180}
        />
      </div>

      <Panel
        title="Histórico"
        actions={
          <div className="relative w-40 sm:w-64">
            <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              className="h-9 pl-9"
              placeholder="Pesquisar"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </div>
        }
        bodyClassName="p-0"
      >
        {list.length ? (
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Produto</TableHead>
                  <TableHead>Data</TableHead>
                  <TableHead className="text-right">Venda</TableHead>
                  <TableHead className="text-right">Custo</TableHead>
                  <TableHead className="text-right">Lucro</TableHead>
                  <TableHead className="text-right">Margem</TableHead>
                  <TableHead>Pagamento</TableHead>
                  <TableHead>Cliente</TableHead>
                  <TableHead className="text-right">Dias</TableHead>
                  <TableHead />
                </TableRow>
              </TableHeader>
              <TableBody>
                {list.map((s) => (
                  <TableRow key={s.id}>
                    <TableCell className="max-w-[220px]">
                      <p className="truncate font-medium">{s.productName}</p>
                      <p className="truncate text-xs text-muted-foreground">{s.category}</p>
                    </TableCell>
                    <TableCell className="whitespace-nowrap text-muted-foreground">
                      {dateBR(s.date)}
                    </TableCell>
                    <TableCell className="metric text-right">{brl(s.price)}</TableCell>
                    <TableCell className="metric text-right text-muted-foreground">
                      {brl(s.cost)}
                    </TableCell>
                    <TableCell className="metric text-right text-success">
                      {brl(s.price - s.cost)}
                    </TableCell>
                    <TableCell className="metric text-right">
                      {pct(margin(s.price, s.cost))}
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline" className="border-border text-muted-foreground">
                        {PAYMENT_LABEL[s.payment]}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-muted-foreground">{s.customer || "—"}</TableCell>
                    <TableCell className="metric text-right">{s.daysToSell}</TableCell>
                    <TableCell className="text-right">
                      <Button
                        size="icon"
                        variant="ghost"
                        aria-label="Remover venda"
                        className="text-destructive hover:text-destructive"
                        onClick={() => removeSale(s.id)}
                      >
                        <Trash2 className="size-4" />
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        ) : (
          <div className="p-5">
            <EmptyState
              title="Nenhuma venda registrada"
              detail="Ao registrar uma venda, todos os indicadores do sistema são recalculados."
              action={<Button onClick={() => setOpen(true)}>Registrar venda</Button>}
            />
          </div>
        )}
      </Panel>

      <SaleDialog open={open} onOpenChange={setOpen} />
    </AppShell>
  );
}

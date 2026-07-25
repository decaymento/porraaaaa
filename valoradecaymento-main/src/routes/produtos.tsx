import { useMemo, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { Plus, Search, Pencil, Trash2, Receipt } from "lucide-react";
import { AppShell } from "@/components/nexus/AppShell";
import { Panel, EmptyState } from "@/components/nexus/StatCard";
import { ProductDialog } from "@/components/nexus/ProductDialog";
import { SaleDialog } from "@/components/nexus/SaleDialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useNexus } from "@/lib/nexus/store";
import { margin, totalCost } from "@/lib/nexus/calc";
import { productSpeed } from "@/lib/nexus/analytics";
import { brl, dateBR, pct } from "@/lib/nexus/format";
import { CATEGORIES, PRODUCT_STATUS_LABEL, type Product } from "@/lib/nexus/types";

export const Route = createFileRoute("/produtos")({
  head: () => ({
    meta: [
      { title: "Produtos — Nexus" },
      {
        name: "description",
        content:
          "Cadastre produtos com todos os custos reais, acompanhe lucro, margem e velocidade de venda de cada item.",
      },
      { property: "og:title", content: "Produtos — Nexus" },
      {
        property: "og:description",
        content: "Cadastro de produtos com custo total real, lucro e margem por item.",
      },
    ],
  }),
  component: ProdutosPage,
});

type SortKey = "recentes" | "preco" | "lucro" | "velocidade";

function ProdutosPage() {
  const { data, removeProduct } = useNexus();
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("todas");
  const [status, setStatus] = useState("todos");
  const [sort, setSort] = useState<SortKey>("recentes");
  const [editing, setEditing] = useState<Product | null>(null);
  const [dialog, setDialog] = useState(false);
  const [saleFor, setSaleFor] = useState<string | undefined>();

  const list = useMemo(() => {
    let out = data.products.filter((p) => {
      const q = query.trim().toLowerCase();
      const matchQ =
        !q ||
        [p.name, p.brand, p.model, p.category].some((v) => (v ?? "").toLowerCase().includes(q));
      return (
        matchQ &&
        (category === "todas" || p.category === category) &&
        (status === "todos" || p.status === status)
      );
    });
    out = out.slice().sort((a, b) => {
      if (sort === "preco") return b.listPrice - a.listPrice;
      if (sort === "lucro")
        return b.listPrice - totalCost(b) - (a.listPrice - totalCost(a));
      if (sort === "velocidade")
        return productSpeed(a, data.sales) - productSpeed(b, data.sales);
      return b.acquiredAt.localeCompare(a.acquiredAt);
    });
    return out;
  }, [data, query, category, status, sort]);

  return (
    <AppShell
      title="Produtos"
      subtitle={`${data.products.length} produto(s) cadastrado(s)`}
      actions={
        <Button
          size="sm"
          onClick={() => {
            setEditing(null);
            setDialog(true);
          }}
        >
          <Plus className="size-4" /> Novo produto
        </Button>
      }
    >
      <Panel bodyClassName="p-4">
        <div className="grid gap-3 md:grid-cols-[minmax(0,1fr)_repeat(3,minmax(0,160px))]">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              className="pl-9"
              placeholder="Pesquisar produto, marca ou modelo"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </div>
          <Select value={category} onValueChange={setCategory}>
            <SelectTrigger>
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
          <Select value={status} onValueChange={setStatus}>
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="todos">Todos status</SelectItem>
              {Object.entries(PRODUCT_STATUS_LABEL).map(([k, v]) => (
                <SelectItem key={k} value={k}>
                  {v}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select value={sort} onValueChange={(v) => setSort(v as SortKey)}>
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="recentes">Mais recentes</SelectItem>
              <SelectItem value="preco">Maior preço</SelectItem>
              <SelectItem value="lucro">Maior lucro</SelectItem>
              <SelectItem value="velocidade">Venda mais rápida</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </Panel>

      {list.length === 0 ? (
        <EmptyState
          title="Nenhum produto encontrado"
          detail="Ajuste os filtros ou cadastre um novo produto para começar."
          action={
            <Button
              onClick={() => {
                setEditing(null);
                setDialog(true);
              }}
            >
              Cadastrar produto
            </Button>
          }
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {list.map((p, i) => {
            const cost = totalCost(p);
            const profit = p.listPrice - cost;
            const m = margin(p.listPrice, cost);
            return (
              <article
                key={p.id}
                className="panel panel-hover rise flex flex-col gap-4 p-5"
                style={{ animationDelay: `${Math.min(i, 8) * 40}ms` }}
              >
                <header className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-3">
                  <div className="min-w-0">
                    <h3 className="truncate text-base font-semibold">{p.name}</h3>
                    <p className="truncate text-xs text-muted-foreground">
                      {p.category}
                      {p.brand ? ` · ${p.brand}` : ""}
                      {p.model ? ` ${p.model}` : ""}
                    </p>
                  </div>
                  <Badge
                    variant="outline"
                    className={
                      p.status === "vendido"
                        ? "border-success/40 text-success"
                        : p.status === "parado"
                          ? "border-warning/40 text-warning"
                          : "border-border text-muted-foreground"
                    }
                  >
                    {PRODUCT_STATUS_LABEL[p.status]}
                  </Badge>
                </header>

                <div className="grid grid-cols-3 gap-2 rounded-lg border border-border bg-surface-2/40 p-3 text-center">
                  <div>
                    <p className="label-caps">Custo</p>
                    <p className="metric mt-1 text-sm font-semibold">{brl(cost)}</p>
                  </div>
                  <div>
                    <p className="label-caps">Preço</p>
                    <p className="metric mt-1 text-sm font-semibold">{brl(p.listPrice)}</p>
                  </div>
                  <div>
                    <p className="label-caps">Margem</p>
                    <p
                      className={`metric mt-1 text-sm font-semibold ${m >= data.settings.minMargin * 100 ? "text-success" : "text-destructive"}`}
                    >
                      {pct(m)}
                    </p>
                  </div>
                </div>

                <p className="text-xs text-muted-foreground">
                  Lucro previsto <strong className="text-foreground">{brl(profit)}</strong> ·
                  adquirido em {dateBR(p.acquiredAt)}
                </p>

                <div className="mt-auto flex flex-wrap gap-2">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      setEditing(p);
                      setDialog(true);
                    }}
                  >
                    <Pencil className="size-3.5" /> Editar
                  </Button>
                  {p.status !== "vendido" && (
                    <Button size="sm" variant="secondary" onClick={() => setSaleFor(p.id)}>
                      <Receipt className="size-3.5" /> Vender
                    </Button>
                  )}
                  <Button
                    size="sm"
                    variant="ghost"
                    className="text-destructive hover:text-destructive"
                    onClick={() => removeProduct(p.id)}
                  >
                    <Trash2 className="size-3.5" />
                  </Button>
                </div>
              </article>
            );
          })}
        </div>
      )}

      <ProductDialog open={dialog} onOpenChange={setDialog} product={editing} />
      <SaleDialog
        open={!!saleFor}
        onOpenChange={(v) => !v && setSaleFor(undefined)}
        presetProductId={saleFor}
      />
    </AppShell>
  );
}

import { useEffect, useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useNexus } from "@/lib/nexus/store";
import { uid } from "@/lib/nexus/storage";
import { brl, parseNumber, todayISO } from "@/lib/nexus/format";
import {
  CATEGORIES,
  COST_PRESETS,
  PRODUCT_STATUS_LABEL,
  type Cost,
  type Product,
  type ProductStatus,
} from "@/lib/nexus/types";

const blank = (): Omit<Product, "id"> => ({
  name: "",
  category: CATEGORIES[0],
  brand: "",
  model: "",
  description: "",
  photo: "",
  acquiredAt: todayISO(),
  status: "em_estoque",
  costs: [{ id: uid(), label: "Preço de compra", amount: 0 }],
  listPrice: 0,
  marketPrice: undefined,
});

export function ProductDialog({
  open,
  onOpenChange,
  product,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  product?: Product | null;
}) {
  const { addProduct, updateProduct } = useNexus();
  const [form, setForm] = useState<Omit<Product, "id">>(blank());

  useEffect(() => {
    if (open) setForm(product ? { ...product } : blank());
  }, [open, product]);

  const set = <K extends keyof Omit<Product, "id">>(k: K, v: Omit<Product, "id">[K]) =>
    setForm((f) => ({ ...f, [k]: v }));

  const setCost = (id: string, patch: Partial<Cost>) =>
    setForm((f) => ({ ...f, costs: f.costs.map((c) => (c.id === id ? { ...c, ...patch } : c)) }));

  const total = form.costs.reduce((s, c) => s + (c.amount || 0), 0);

  const submit = () => {
    if (!form.name.trim()) return;
    if (product) updateProduct(product.id, form);
    else addProduct(form);
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[92vh] max-w-2xl overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{product ? "Editar produto" : "Novo produto"}</DialogTitle>
          <DialogDescription>
            Registre todos os custos — o lucro é sempre calculado sobre o custo total real.
          </DialogDescription>
        </DialogHeader>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <Label htmlFor="p-name">Nome</Label>
            <Input
              id="p-name"
              value={form.name}
              onChange={(e) => set("name", e.target.value)}
              placeholder="Geladeira Frost Free 400L"
            />
          </div>

          <div>
            <Label>Categoria</Label>
            <Select value={form.category} onValueChange={(v) => set("category", v)}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {CATEGORIES.map((c) => (
                  <SelectItem key={c} value={c}>
                    {c}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div>
            <Label>Status</Label>
            <Select
              value={form.status}
              onValueChange={(v) => set("status", v as ProductStatus)}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {Object.entries(PRODUCT_STATUS_LABEL).map(([k, v]) => (
                  <SelectItem key={k} value={k}>
                    {v}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div>
            <Label htmlFor="p-brand">Marca</Label>
            <Input id="p-brand" value={form.brand} onChange={(e) => set("brand", e.target.value)} />
          </div>
          <div>
            <Label htmlFor="p-model">Modelo</Label>
            <Input id="p-model" value={form.model} onChange={(e) => set("model", e.target.value)} />
          </div>

          <div>
            <Label htmlFor="p-date">Data de aquisição</Label>
            <Input
              id="p-date"
              type="date"
              value={form.acquiredAt}
              onChange={(e) => set("acquiredAt", e.target.value)}
            />
          </div>
          <div>
            <Label htmlFor="p-photo">Foto (URL)</Label>
            <Input
              id="p-photo"
              value={form.photo}
              onChange={(e) => set("photo", e.target.value)}
              placeholder="https://..."
            />
          </div>

          <div>
            <Label htmlFor="p-list">Preço de venda anunciado</Label>
            <Input
              id="p-list"
              inputMode="decimal"
              value={form.listPrice || ""}
              onChange={(e) => set("listPrice", parseNumber(e.target.value))}
              placeholder="1299"
            />
          </div>
          <div>
            <Label htmlFor="p-market">Preço da concorrência (opcional)</Label>
            <Input
              id="p-market"
              inputMode="decimal"
              value={form.marketPrice ?? ""}
              onChange={(e) => set("marketPrice", parseNumber(e.target.value) || undefined)}
              placeholder="1350"
            />
          </div>

          <div className="sm:col-span-2">
            <Label htmlFor="p-desc">Descrição</Label>
            <Textarea
              id="p-desc"
              rows={2}
              value={form.description}
              onChange={(e) => set("description", e.target.value)}
            />
          </div>
        </div>

        <div className="rounded-xl border border-border bg-surface-2/50 p-4">
          <div className="mb-3 flex items-center justify-between">
            <p className="label-caps">Custos do produto</p>
            <Button
              type="button"
              size="sm"
              variant="ghost"
              onClick={() =>
                setForm((f) => ({
                  ...f,
                  costs: [...f.costs, { id: uid(), label: COST_PRESETS[1], amount: 0 }],
                }))
              }
            >
              <Plus className="size-4" /> Adicionar custo
            </Button>
          </div>

          <div className="space-y-2">
            {form.costs.map((c) => (
              <div key={c.id} className="grid grid-cols-[minmax(0,1fr)_110px_auto] gap-2">
                <Select value={c.label} onValueChange={(v) => setCost(c.id, { label: v })}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {[...new Set([...COST_PRESETS, c.label])].map((p) => (
                      <SelectItem key={p} value={p}>
                        {p}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <Input
                  inputMode="decimal"
                  value={c.amount || ""}
                  onChange={(e) => setCost(c.id, { amount: parseNumber(e.target.value) })}
                  placeholder="0"
                />
                <Button
                  type="button"
                  size="icon"
                  variant="ghost"
                  aria-label="Remover custo"
                  onClick={() =>
                    setForm((f) => ({ ...f, costs: f.costs.filter((x) => x.id !== c.id) }))
                  }
                >
                  <Trash2 className="size-4" />
                </Button>
              </div>
            ))}
          </div>

          <div className="mt-3 flex items-center justify-between border-t border-border pt-3">
            <span className="text-sm text-muted-foreground">Custo total real</span>
            <span className="metric text-lg font-semibold text-primary">{brl(total)}</span>
          </div>
        </div>

        <DialogFooter>
          <Button variant="ghost" onClick={() => onOpenChange(false)}>
            Cancelar
          </Button>
          <Button onClick={submit} disabled={!form.name.trim()}>
            {product ? "Salvar alterações" : "Adicionar produto"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

import { useEffect, useMemo, useState } from "react";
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
import { brl, parseNumber, pct, todayISO } from "@/lib/nexus/format";
import { margin, totalCost } from "@/lib/nexus/calc";
import { PAYMENT_LABEL, type PaymentMethod } from "@/lib/nexus/types";

export function SaleDialog({
  open,
  onOpenChange,
  presetProductId,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  presetProductId?: string;
}) {
  const { data, addSale } = useNexus();
  const available = data.products.filter((p) => p.status !== "vendido");

  const [productId, setProductId] = useState("");
  const [date, setDate] = useState(todayISO());
  const [price, setPrice] = useState(0);
  const [payment, setPayment] = useState<PaymentMethod>("pix");
  const [customer, setCustomer] = useState("");
  const [notes, setNotes] = useState("");

  useEffect(() => {
    if (!open) return;
    const initial = presetProductId ?? available[0]?.id ?? "";
    setProductId(initial);
    const p = data.products.find((x) => x.id === initial);
    setPrice(p?.listPrice ?? 0);
    setDate(todayISO());
    setCustomer("");
    setNotes("");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, presetProductId]);

  const product = data.products.find((p) => p.id === productId);
  const cost = product ? totalCost(product) : 0;
  const result = useMemo(
    () => ({ profit: price - cost, margin: margin(price, cost) }),
    [price, cost],
  );

  const submit = () => {
    if (!productId || price <= 0) return;
    addSale({ productId, date, price, payment, customer, notes });
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[92vh] max-w-lg overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Registrar venda</DialogTitle>
          <DialogDescription>
            Faturamento, lucro, estoque, metas e gráficos são atualizados automaticamente.
          </DialogDescription>
        </DialogHeader>

        <div className="grid gap-4">
          <div>
            <Label>Produto</Label>
            <Select
              value={productId}
              onValueChange={(v) => {
                setProductId(v);
                setPrice(data.products.find((p) => p.id === v)?.listPrice ?? 0);
              }}
            >
              <SelectTrigger>
                <SelectValue placeholder="Selecione o produto" />
              </SelectTrigger>
              <SelectContent>
                {available.map((p) => (
                  <SelectItem key={p.id} value={p.id}>
                    {p.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <Label htmlFor="s-price">Preço de venda</Label>
              <Input
                id="s-price"
                inputMode="decimal"
                value={price || ""}
                onChange={(e) => setPrice(parseNumber(e.target.value))}
              />
            </div>
            <div>
              <Label htmlFor="s-date">Data</Label>
              <Input
                id="s-date"
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
              />
            </div>
            <div>
              <Label>Forma de pagamento</Label>
              <Select value={payment} onValueChange={(v) => setPayment(v as PaymentMethod)}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {Object.entries(PAYMENT_LABEL).map(([k, v]) => (
                    <SelectItem key={k} value={k}>
                      {v}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label htmlFor="s-customer">Cliente (opcional)</Label>
              <Input
                id="s-customer"
                value={customer}
                onChange={(e) => setCustomer(e.target.value)}
              />
            </div>
          </div>

          <div>
            <Label htmlFor="s-notes">Observações</Label>
            <Textarea id="s-notes" rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} />
          </div>

          <div className="grid grid-cols-3 gap-3 rounded-xl border border-border bg-surface-2/50 p-4 text-center">
            <div>
              <p className="label-caps">Custo total</p>
              <p className="metric mt-1 text-sm font-semibold">{brl(cost)}</p>
            </div>
            <div>
              <p className="label-caps">Lucro</p>
              <p
                className={`metric mt-1 text-sm font-semibold ${result.profit >= 0 ? "text-success" : "text-destructive"}`}
              >
                {brl(result.profit)}
              </p>
            </div>
            <div>
              <p className="label-caps">Margem</p>
              <p className="metric mt-1 text-sm font-semibold">{pct(result.margin)}</p>
            </div>
          </div>
        </div>

        <DialogFooter>
          <Button variant="ghost" onClick={() => onOpenChange(false)}>
            Cancelar
          </Button>
          <Button onClick={submit} disabled={!productId || price <= 0}>
            Registrar venda
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

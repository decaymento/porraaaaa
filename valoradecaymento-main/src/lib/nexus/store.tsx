/**
 * Store global do NEXUS (React Context + localStorage).
 * Camada única de mutação de dados — a UI nunca escreve no storage direto.
 */
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { toast } from "sonner";
import type { Goal, NexusData, Product, Sale } from "./types";
import { DEFAULT_SETTINGS, type Settings } from "./types";
import { clearData, loadData, saveData, uid } from "./storage";
import { demoData, emptyData } from "./demo";
import { totalCost } from "./calc";
import { daysBetween, todayISO } from "./format";

interface NexusContextValue {
  data: NexusData;
  ready: boolean;
  addProduct: (p: Omit<Product, "id">) => Product;
  updateProduct: (id: string, patch: Partial<Product>) => void;
  removeProduct: (id: string) => void;
  addSale: (s: Omit<Sale, "id" | "productName" | "category" | "cost" | "daysToSell">) => void;
  removeSale: (id: string) => void;
  addGoal: (g: Omit<Goal, "id">) => void;
  updateGoal: (id: string, patch: Partial<Goal>) => void;
  removeGoal: (id: string) => void;
  updateSettings: (patch: Partial<Settings>) => void;
  resetDemo: () => void;
  wipe: () => void;
}

const NexusContext = createContext<NexusContextValue | null>(null);

const INITIAL: NexusData = {
  products: [],
  sales: [],
  goals: [],
  settings: DEFAULT_SETTINGS,
};

export function NexusProvider({ children }: { children: ReactNode }) {
  const [data, setData] = useState<NexusData>(INITIAL);
  const [ready, setReady] = useState(false);

  // Hidratação: localStorage só existe no cliente.
  useEffect(() => {
    setData(loadData());
    setReady(true);
  }, []);

  useEffect(() => {
    if (ready) saveData(data);
  }, [data, ready]);

  const addProduct = useCallback((p: Omit<Product, "id">) => {
    const product: Product = { ...p, id: uid() };
    setData((d) => ({ ...d, products: [product, ...d.products] }));
    toast.success("Produto adicionado", { description: product.name });
    return product;
  }, []);

  const updateProduct = useCallback((id: string, patch: Partial<Product>) => {
    setData((d) => ({
      ...d,
      products: d.products.map((p) => (p.id === id ? { ...p, ...patch } : p)),
    }));
  }, []);

  const removeProduct = useCallback((id: string) => {
    setData((d) => ({ ...d, products: d.products.filter((p) => p.id !== id) }));
    toast.success("Produto excluído");
  }, []);

  const addSale = useCallback<NexusContextValue["addSale"]>((input) => {
    setData((d) => {
      const product = d.products.find((p) => p.id === input.productId);
      if (!product) return d;
      const sale: Sale = {
        ...input,
        id: uid(),
        productName: product.name,
        category: product.category,
        cost: totalCost(product),
        daysToSell: daysBetween(product.acquiredAt, input.date || todayISO()),
      };
      return {
        ...d,
        sales: [sale, ...d.sales],
        // Venda registrada → produto sai do estoque automaticamente.
        products: d.products.map((p) => (p.id === product.id ? { ...p, status: "vendido" } : p)),
      };
    });
    toast.success("Venda registrada", { description: "Métricas, metas e gráficos atualizados." });
  }, []);

  const removeSale = useCallback((id: string) => {
    setData((d) => {
      const sale = d.sales.find((s) => s.id === id);
      return {
        ...d,
        sales: d.sales.filter((s) => s.id !== id),
        products: sale
          ? d.products.map((p) => (p.id === sale.productId ? { ...p, status: "em_estoque" } : p))
          : d.products,
      };
    });
    toast.success("Venda removida");
  }, []);

  const addGoal = useCallback((g: Omit<Goal, "id">) => {
    setData((d) => ({ ...d, goals: [...d.goals, { ...g, id: uid() }] }));
    toast.success("Meta criada");
  }, []);

  const updateGoal = useCallback((id: string, patch: Partial<Goal>) => {
    setData((d) => ({ ...d, goals: d.goals.map((g) => (g.id === id ? { ...g, ...patch } : g)) }));
  }, []);

  const removeGoal = useCallback((id: string) => {
    setData((d) => ({ ...d, goals: d.goals.filter((g) => g.id !== id) }));
    toast.success("Meta removida");
  }, []);

  const updateSettings = useCallback((patch: Partial<Settings>) => {
    setData((d) => ({ ...d, settings: { ...d.settings, ...patch } }));
  }, []);

  const resetDemo = useCallback(() => {
    setData(demoData());
    toast.success("Dados de demonstração restaurados");
  }, []);

  const wipe = useCallback(() => {
    clearData();
    setData(emptyData());
    toast.success("Todos os dados foram removidos");
  }, []);

  const value = useMemo(
    () => ({
      data,
      ready,
      addProduct,
      updateProduct,
      removeProduct,
      addSale,
      removeSale,
      addGoal,
      updateGoal,
      removeGoal,
      updateSettings,
      resetDemo,
      wipe,
    }),
    [
      data,
      ready,
      addProduct,
      updateProduct,
      removeProduct,
      addSale,
      removeSale,
      addGoal,
      updateGoal,
      removeGoal,
      updateSettings,
      resetDemo,
      wipe,
    ],
  );

  return <NexusContext.Provider value={value}>{children}</NexusContext.Provider>;
}

export function useNexus() {
  const ctx = useContext(NexusContext);
  if (!ctx) throw new Error("useNexus precisa estar dentro de <NexusProvider>");
  return ctx;
}

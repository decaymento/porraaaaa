/**
 * NEXUS — Modelo de dados central.
 * Toda a aplicação opera sobre estas estruturas. Um backend futuro pode
 * substituir apenas a camada de storage mantendo estes contratos.
 */

export type ProductStatus =
  | "em_estoque"
  | "reservado"
  | "vendido"
  | "parado"
  | "manutencao";

export const PRODUCT_STATUS_LABEL: Record<ProductStatus, string> = {
  em_estoque: "Em estoque",
  reservado: "Reservado",
  vendido: "Vendido",
  parado: "Parado",
  manutencao: "Em manutenção",
};

/** Um custo individual atrelado a um produto (compra, frete, peças, etc.). */
export interface Cost {
  id: string;
  label: string;
  amount: number;
}

export interface Product {
  id: string;
  name: string;
  category: string;
  brand?: string;
  model?: string;
  description?: string;
  /** URL ou dataURL da foto principal. */
  photo?: string;
  /** ISO date (aquisição). */
  acquiredAt: string;
  status: ProductStatus;
  costs: Cost[];
  /** Preço de venda atualmente anunciado. */
  listPrice: number;
  /** Preço praticado pela concorrência, quando informado. */
  marketPrice?: number;
}

export type PaymentMethod = "pix" | "dinheiro" | "cartao" | "transferencia" | "parcelado";

export const PAYMENT_LABEL: Record<PaymentMethod, string> = {
  pix: "PIX",
  dinheiro: "Dinheiro",
  cartao: "Cartão",
  transferencia: "Transferência",
  parcelado: "Parcelado",
};

export interface Sale {
  id: string;
  productId: string;
  /** Snapshot do nome/categoria caso o produto seja removido. */
  productName: string;
  category: string;
  date: string;
  price: number;
  /** Custo total no momento da venda (snapshot). */
  cost: number;
  payment: PaymentMethod;
  customer?: string;
  notes?: string;
  /** Dias entre aquisição e venda. */
  daysToSell: number;
}

export type GoalType = "faturamento" | "lucro" | "vendas";
export type GoalPeriod = "semanal" | "mensal" | "anual";

export const GOAL_TYPE_LABEL: Record<GoalType, string> = {
  faturamento: "Faturamento",
  lucro: "Lucro",
  vendas: "Vendas",
};

export interface Goal {
  id: string;
  type: GoalType;
  period: GoalPeriod;
  target: number;
  /** ISO date de início do ciclo. */
  startDate: string;
}

export interface Settings {
  businessName: string;
  /** Margem mínima aceitável (0-1). */
  minMargin: number;
  /** Margem alvo (0-1). */
  targetMargin: number;
  /** Dias sem venda para considerar capital parado. */
  stagnantDays: number;
}

export interface NexusData {
  products: Product[];
  sales: Sale[];
  goals: Goal[];
  settings: Settings;
}

export const DEFAULT_SETTINGS: Settings = {
  businessName: "Nexus",
  minMargin: 0.18,
  targetMargin: 0.35,
  stagnantDays: 30,
};

export const CATEGORIES = [
  "Geladeiras",
  "Máquinas de lavar",
  "Fogões",
  "Micro-ondas",
  "Freezers",
  "Ar-condicionado",
  "Eletrônicos",
  "Outros",
];

export const COST_PRESETS = [
  "Preço de compra",
  "Frete",
  "Transporte",
  "Peças",
  "Conserto",
  "Mão de obra",
  "Limpeza",
  "Embalagem",
  "Taxas",
  "Outros custos",
];

/**
 * NEXUS — Motor de cálculo.
 * Funções puras: nenhuma dependência de UI ou storage.
 */
import type { Goal, Product, Sale, Settings } from "./types";
import { daysBetween, daysSince, todayISO } from "./format";

/* ------------------------------------------------------------------ */
/* Fundamentos                                                         */
/* ------------------------------------------------------------------ */

/** Custo total real: soma de TODOS os custos registrados. */
export const totalCost = (p: Product) => p.costs.reduce((s, c) => s + (c.amount || 0), 0);

/** Lucro = preço de venda − custo total. */
export const profit = (price: number, cost: number) => price - cost;

/** Margem = lucro / preço × 100. */
export const margin = (price: number, cost: number) =>
  price > 0 ? ((price - cost) / price) * 100 : 0;

/** ROI = lucro / investimento × 100. */
export const roi = (price: number, cost: number) => (cost > 0 ? ((price - cost) / cost) * 100 : 0);

/** Preço a partir de uma margem desejada: custo / (1 − margem). */
export const priceForMargin = (cost: number, marginRate: number) =>
  marginRate >= 1 ? cost : cost / (1 - marginRate);

export const round = (v: number, step = 1) => Math.round(v / step) * step;

/* ------------------------------------------------------------------ */
/* Precificação inteligente                                            */
/* ------------------------------------------------------------------ */

export interface PriceTier {
  key: "minimo" | "competitivo" | "recomendado" | "maximo";
  label: string;
  price: number;
  profit: number;
  margin: number;
  description: string;
}

export interface PricingAnalysis {
  cost: number;
  tiers: PriceTier[];
  current: number;
  /** Diferença % entre preço atual e recomendado. */
  gapToRecommended: number;
  headroom: number;
  discountToSellFast: number;
  insight: string;
}

/**
 * Calcula faixas de preço combinando custo, margens configuradas,
 * histórico de vendas da categoria e preço de concorrência (se informado).
 */
export function analyzePricing(
  product: Product,
  sales: Sale[],
  settings: Settings,
): PricingAnalysis {
  const cost = totalCost(product);
  const catSales = sales.filter((s) => s.category === product.category);
  const avgSalePrice = catSales.length
    ? catSales.reduce((s, v) => s + v.price, 0) / catSales.length
    : 0;
  const avgDays = catSales.length
    ? catSales.reduce((s, v) => s + v.daysToSell, 0) / catSales.length
    : 0;

  const min = priceForMargin(cost, settings.minMargin);
  const recommended = priceForMargin(cost, settings.targetMargin);

  // Competitivo: concorrência (levemente abaixo) ou média histórica; fallback entre min e recomendado.
  const reference = product.marketPrice || avgSalePrice;
  const competitive = reference
    ? Math.max(min, reference * 0.97)
    : min + (recommended - min) * 0.55;

  // Máximo: teto antes de sair da faixa de mercado.
  const max = Math.max(
    recommended * 1.1,
    reference ? reference * 1.08 : recommended * 1.18,
    competitive * 1.12,
  );

  // Velocidade de venda lenta na categoria empurra o recomendado para baixo.
  const speedFactor = avgDays > 45 ? 0.96 : avgDays > 0 && avgDays < 15 ? 1.04 : 1;
  const rec = Math.max(min, recommended * speedFactor);

  const mk = (
    key: PriceTier["key"],
    label: string,
    price: number,
    description: string,
  ): PriceTier => ({
    key,
    label,
    price: round(price, 1),
    profit: profit(price, cost),
    margin: margin(price, cost),
    description,
  });

  const tiers: PriceTier[] = [
    mk("minimo", "Preço mínimo", min, "Piso para não comprometer a margem mínima configurada."),
    mk(
      "competitivo",
      "Preço competitivo",
      Math.min(competitive, rec),
      reference
        ? "Alinhado ao mercado e ao seu histórico de vendas."
        : "Estimado entre o piso e o preço ideal (sem dados de mercado).",
    ),
    mk("recomendado", "Preço recomendado", rec, "Melhor equilíbrio entre lucro e liquidez."),
    mk("maximo", "Preço máximo", max, "Limite antes de perder competitividade."),
  ];

  const current = product.listPrice || rec;
  const gapToRecommended = rec > 0 ? ((current - rec) / rec) * 100 : 0;
  const headroom = Math.max(0, rec - current);
  const discountToSellFast = Math.max(0, current - Math.min(competitive, rec));

  let insight: string;
  if (gapToRecommended < -3) {
    insight = `Seu preço atual está ${Math.abs(gapToRecommended).toFixed(1)}% abaixo do recomendado. Com base no seu histórico, você pode aumentar cerca de ${headroom.toFixed(0)} reais sem sair da faixa competitiva.`;
  } else if (gapToRecommended > 8) {
    insight = `Seu preço está ${gapToRecommended.toFixed(1)}% acima do recomendado. Reduzir cerca de ${discountToSellFast.toFixed(0)} reais tende a acelerar a venda.`;
  } else {
    insight = "Seu preço atual está dentro da faixa ideal calculada para este produto.";
  }

  return { cost, tiers, current, gapToRecommended, headroom, discountToSellFast, insight };
}

/* ------------------------------------------------------------------ */
/* Simulador de compra                                                 */
/* ------------------------------------------------------------------ */

export interface SimulationInput {
  askingPrice: number;
  repair: number;
  parts: number;
  transport: number;
  other: number;
  expectedSale: number;
  /** Dias médios de venda esperados (histórico da categoria). */
  expectedDays: number;
}

export interface SimulationResult {
  cost: number;
  profit: number;
  margin: number;
  roi: number;
  capital: number;
  paybackDays: number;
  verdict: "vale_a_pena" | "atencao" | "nao_recomendado";
  score: number;
  reason: string;
}

export function simulatePurchase(input: SimulationInput, settings: Settings): SimulationResult {
  const cost = input.askingPrice + input.repair + input.parts + input.transport + input.other;
  const p = profit(input.expectedSale, cost);
  const m = margin(input.expectedSale, cost);
  const r = roi(input.expectedSale, cost);
  const days = input.expectedDays || 30;

  // Score 0-100: margem (50) + ROI (25) + liquidez (25)
  const marginScore = Math.max(0, Math.min(50, (m / (settings.targetMargin * 100)) * 50));
  const roiScore = Math.max(0, Math.min(25, (r / 60) * 25));
  const speedScore = Math.max(0, Math.min(25, ((60 - days) / 60) * 25));
  const score = Math.round(marginScore + roiScore + speedScore);

  const verdict: SimulationResult["verdict"] =
    p <= 0 || m < settings.minMargin * 100
      ? "nao_recomendado"
      : score >= 62
        ? "vale_a_pena"
        : "atencao";

  const reason =
    verdict === "vale_a_pena"
      ? `Este produto pode gerar aproximadamente ${p.toFixed(0)} reais de lucro, com margem de ${m.toFixed(1)}%. Com base nos seus dados, a oportunidade parece favorável.`
      : verdict === "atencao"
        ? `A margem de ${m.toFixed(1)}% fica abaixo da sua meta de ${(settings.targetMargin * 100).toFixed(0)}%. É negociável, mas exige atenção ao capital imobilizado por ~${days} dias.`
        : `Com custo total de ${cost.toFixed(0)} reais, o retorno fica abaixo da sua margem mínima de ${(settings.minMargin * 100).toFixed(0)}%. Não recomendado nas condições atuais.`;

  return {
    cost,
    profit: p,
    margin: m,
    roi: r,
    capital: cost,
    paybackDays: days,
    verdict,
    score,
    reason,
  };
}

/* ------------------------------------------------------------------ */
/* Períodos e séries                                                   */
/* ------------------------------------------------------------------ */

export type RangeKey = "7d" | "30d" | "3m" | "6m" | "1a";

export const RANGES: { key: RangeKey; label: string; days: number }[] = [
  { key: "7d", label: "7 dias", days: 7 },
  { key: "30d", label: "30 dias", days: 30 },
  { key: "3m", label: "3 meses", days: 90 },
  { key: "6m", label: "6 meses", days: 180 },
  { key: "1a", label: "1 ano", days: 365 },
];

export const rangeDays = (key: RangeKey) => RANGES.find((r) => r.key === key)?.days ?? 30;

export const shiftDays = (days: number, base = todayISO()) =>
  new Date(new Date(base).getTime() - days * 86_400_000).toISOString().slice(0, 10);

export function salesInRange(sales: Sale[], days: number, offset = 0): Sale[] {
  const end = shiftDays(offset * days);
  const start = shiftDays((offset + 1) * days);
  return sales.filter((s) => s.date > start && s.date <= end);
}

export interface Totals {
  revenue: number;
  profit: number;
  margin: number;
  count: number;
  ticket: number;
  avgProfit: number;
  avgDays: number;
}

export function totals(sales: Sale[]): Totals {
  const revenue = sales.reduce((s, v) => s + v.price, 0);
  const cost = sales.reduce((s, v) => s + v.cost, 0);
  const p = revenue - cost;
  return {
    revenue,
    profit: p,
    margin: revenue > 0 ? (p / revenue) * 100 : 0,
    count: sales.length,
    ticket: sales.length ? revenue / sales.length : 0,
    avgProfit: sales.length ? p / sales.length : 0,
    avgDays: sales.length ? sales.reduce((s, v) => s + v.daysToSell, 0) / sales.length : 0,
  };
}

export const variation = (current: number, previous: number) =>
  previous > 0 ? ((current - previous) / previous) * 100 : current > 0 ? 100 : 0;

/** Série temporal agregada (diária ou mensal conforme o período). */
export function buildSeries(sales: Sale[], days: number) {
  const monthly = days > 90;
  const buckets = new Map<string, { label: string; revenue: number; profit: number }>();
  const steps = monthly ? Math.ceil(days / 30) : days;

  for (let i = steps - 1; i >= 0; i--) {
    const d = new Date();
    if (monthly) d.setMonth(d.getMonth() - i, 1);
    else d.setDate(d.getDate() - i);
    const iso = d.toISOString().slice(0, 10);
    const key = monthly ? iso.slice(0, 7) : iso;
    const label = monthly
      ? new Intl.DateTimeFormat("pt-BR", { month: "short" }).format(d)
      : new Intl.DateTimeFormat("pt-BR", { day: "2-digit", month: "2-digit" }).format(d);
    buckets.set(key, { label, revenue: 0, profit: 0 });
  }

  for (const s of sales) {
    const key = monthly ? s.date.slice(0, 7) : s.date;
    const b = buckets.get(key);
    if (b) {
      b.revenue += s.price;
      b.profit += s.price - s.cost;
    }
  }
  return [...buckets.values()];
}

/* ------------------------------------------------------------------ */
/* Metas                                                               */
/* ------------------------------------------------------------------ */

export interface GoalProgress {
  goal: Goal;
  achieved: number;
  remaining: number;
  percent: number;
  daysLeft: number;
  weeksLeft: number;
  perDay: number;
  perWeek: number;
  salesNeeded: number;
  periodStart: string;
  periodEnd: string;
}

const periodBounds = (goal: Goal) => {
  const now = new Date();
  let start: Date;
  let end: Date;
  if (goal.period === "semanal") {
    const day = (now.getDay() + 6) % 7;
    start = new Date(now);
    start.setDate(now.getDate() - day);
    end = new Date(start);
    end.setDate(start.getDate() + 6);
  } else if (goal.period === "mensal") {
    start = new Date(now.getFullYear(), now.getMonth(), 1);
    end = new Date(now.getFullYear(), now.getMonth() + 1, 0);
  } else {
    start = new Date(now.getFullYear(), 0, 1);
    end = new Date(now.getFullYear(), 11, 31);
  }
  return { start: start.toISOString().slice(0, 10), end: end.toISOString().slice(0, 10) };
};

export function goalProgress(goal: Goal, sales: Sale[]): GoalProgress {
  const { start, end } = periodBounds(goal);
  const inPeriod = sales.filter((s) => s.date >= start && s.date <= end);
  const t = totals(inPeriod);
  const achieved =
    goal.type === "faturamento" ? t.revenue : goal.type === "lucro" ? t.profit : t.count;

  const remaining = Math.max(0, goal.target - achieved);
  const daysLeft = Math.max(1, daysBetween(todayISO(), end) + 1);
  const weeksLeft = Math.max(1, Math.ceil(daysLeft / 7));
  const avgProfit = totals(sales).avgProfit;
  const avgTicket = totals(sales).ticket;

  const unit =
    goal.type === "lucro" ? avgProfit : goal.type === "faturamento" ? avgTicket : 1;

  return {
    goal,
    achieved,
    remaining,
    percent: goal.target > 0 ? Math.min(100, (achieved / goal.target) * 100) : 0,
    daysLeft,
    weeksLeft,
    perDay: remaining / daysLeft,
    perWeek: remaining / weeksLeft,
    salesNeeded: unit > 0 ? Math.ceil(remaining / unit) : 0,
    periodStart: start,
    periodEnd: end,
  };
}

/* ------------------------------------------------------------------ */
/* Estoque                                                             */
/* ------------------------------------------------------------------ */

export type SpeedClass = "alta" | "media" | "baixa";

export const speedOf = (days: number): SpeedClass =>
  days <= 15 ? "alta" : days <= 35 ? "media" : "baixa";

export const SPEED_LABEL: Record<SpeedClass, string> = {
  alta: "Alta velocidade",
  media: "Velocidade média",
  baixa: "Baixa velocidade",
};

export interface StockItem {
  product: Product;
  cost: number;
  potential: number;
  potentialProfit: number;
  daysInStock: number;
  speed: SpeedClass;
  stagnant: boolean;
}

export function stockAnalysis(products: Product[], settings: Settings): StockItem[] {
  return products
    .filter((p) => p.status !== "vendido")
    .map((p) => {
      const cost = totalCost(p);
      const days = daysSince(p.acquiredAt);
      return {
        product: p,
        cost,
        potential: p.listPrice,
        potentialProfit: p.listPrice - cost,
        daysInStock: days,
        speed: speedOf(days),
        stagnant: days >= settings.stagnantDays,
      };
    })
    .sort((a, b) => b.daysInStock - a.daysInStock);
}

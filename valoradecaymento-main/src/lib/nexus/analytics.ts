/**
 * NEXUS — Inteligência: insights, rankings, tendências e recomendações.
 * Todas as conclusões vêm de regras matemáticas sobre os dados reais.
 * Arquitetura pronta para, no futuro, delegar a geração a uma API de IA.
 */
import type { NexusData, Product, Sale } from "./types";
import {
  RangeKey,
  rangeDays,
  salesInRange,
  speedOf,
  stockAnalysis,
  totalCost,
  totals,
  variation,
  margin,
  goalProgress,
} from "./calc";
import { brl, pct, daysSince } from "./format";

export interface Insight {
  id: string;
  tone: "positivo" | "neutro" | "alerta";
  title: string;
  detail: string;
}

/* ------------------------------- Categorias ------------------------------ */

export interface CategoryStat {
  category: string;
  revenue: number;
  profit: number;
  margin: number;
  count: number;
  avgDays: number;
  prevRevenue: number;
  revenueChange: number;
  prevDays: number;
  speedChange: number;
}

export function categoryStats(sales: Sale[], days: number): CategoryStat[] {
  const cur = salesInRange(sales, days, 0);
  const prev = salesInRange(sales, days, 1);
  const names = [...new Set(cur.concat(prev).map((s) => s.category))];

  return names
    .map((category) => {
      const c = cur.filter((s) => s.category === category);
      const p = prev.filter((s) => s.category === category);
      const tc = totals(c);
      const tp = totals(p);
      return {
        category,
        revenue: tc.revenue,
        profit: tc.profit,
        margin: tc.margin,
        count: tc.count,
        avgDays: tc.avgDays,
        prevRevenue: tp.revenue,
        revenueChange: variation(tc.revenue, tp.revenue),
        prevDays: tp.avgDays,
        // Positivo = vendeu mais rápido
        speedChange: tp.avgDays > 0 && tc.avgDays > 0 ? ((tp.avgDays - tc.avgDays) / tp.avgDays) * 100 : 0,
      };
    })
    .sort((a, b) => b.revenue - a.revenue);
}

/* ------------------------------ Faixas de preço --------------------------- */

export interface PriceBand {
  label: string;
  min: number;
  max: number;
  count: number;
  avgDays: number;
  avgMargin: number;
}

const BANDS: [string, number, number][] = [
  ["Até R$ 500", 0, 500],
  ["R$ 500 a R$ 800", 500, 800],
  ["R$ 800 a R$ 1.500", 800, 1500],
  ["R$ 1.500 a R$ 2.500", 1500, 2500],
  ["Acima de R$ 2.500", 2500, Infinity],
];

export function priceBands(sales: Sale[]): PriceBand[] {
  return BANDS.map(([label, min, max]) => {
    const list = sales.filter((s) => s.price >= min && s.price < max);
    return {
      label,
      min,
      max,
      count: list.length,
      avgDays: list.length ? list.reduce((s, v) => s + v.daysToSell, 0) / list.length : 0,
      avgMargin: list.length
        ? list.reduce((s, v) => s + margin(v.price, v.cost), 0) / list.length
        : 0,
    };
  }).filter((b) => b.count > 0);
}

/* --------------------------------- Rankings ------------------------------- */

export interface RankRow {
  id: string;
  name: string;
  category: string;
  value: number;
  hint: string;
}

export function rankings(data: NexusData) {
  const { sales, products, settings } = data;
  const byProduct = new Map<string, Sale[]>();
  for (const s of sales) {
    byProduct.set(s.productId, [...(byProduct.get(s.productId) ?? []), s]);
  }

  const agg = [...byProduct.entries()].map(([id, list]) => {
    const t = totals(list);
    return {
      id,
      name: list[0].productName,
      category: list[0].category,
      profit: t.profit,
      revenue: t.revenue,
      count: t.count,
      margin: t.margin,
      avgDays: t.avgDays,
    };
  });

  const stock = stockAnalysis(products, settings);

  return {
    maisLucrativos: agg
      .slice()
      .sort((a, b) => b.profit - a.profit)
      .slice(0, 5)
      .map<RankRow>((a) => ({
        id: a.id,
        name: a.name,
        category: a.category,
        value: a.profit,
        hint: `${a.count} venda(s)`,
      })),
    maisRapidos: agg
      .slice()
      .sort((a, b) => a.avgDays - b.avgDays)
      .slice(0, 5)
      .map<RankRow>((a) => ({
        id: a.id,
        name: a.name,
        category: a.category,
        value: a.avgDays,
        hint: "dias em média",
      })),
    maisVendidos: agg
      .slice()
      .sort((a, b) => b.count - a.count)
      .slice(0, 5)
      .map<RankRow>((a) => ({
        id: a.id,
        name: a.name,
        category: a.category,
        value: a.count,
        hint: `${brl(a.revenue)} faturados`,
      })),
    maiorMargem: agg
      .slice()
      .sort((a, b) => b.margin - a.margin)
      .slice(0, 5)
      .map<RankRow>((a) => ({
        id: a.id,
        name: a.name,
        category: a.category,
        value: a.margin,
        hint: `${brl(a.profit)} de lucro`,
      })),
    capitalPreso: stock
      .filter((s) => s.stagnant)
      .sort((a, b) => b.cost * b.daysInStock - a.cost * a.daysInStock)
      .slice(0, 5)
      .map<RankRow>((s) => ({
        id: s.product.id,
        name: s.product.name,
        category: s.product.category,
        value: s.cost,
        hint: `${s.daysInStock} dias parado`,
      })),
  };
}

/* --------------------------------- Insights ------------------------------- */

export function buildInsights(data: NexusData, range: RangeKey = "30d"): Insight[] {
  const days = rangeDays(range);
  const cur = totals(salesInRange(data.sales, days, 0));
  const prev = totals(salesInRange(data.sales, days, 1));
  const out: Insight[] = [];

  if (cur.count > 0 || prev.count > 0) {
    const v = variation(cur.revenue, prev.revenue);
    out.push({
      id: "rev",
      tone: v >= 0 ? "positivo" : "alerta",
      title: v >= 0 ? "Faturamento em crescimento" : "Faturamento em queda",
      detail: `Seu faturamento ${v >= 0 ? "cresceu" : "caiu"} ${pct(Math.abs(v))} em comparação ao período anterior (${brl(cur.revenue)} contra ${brl(prev.revenue)}).`,
    });
  }

  if (cur.count && prev.count) {
    const diff = cur.margin - prev.margin;
    out.push({
      id: "margin",
      tone: diff >= 0 ? "positivo" : "alerta",
      title: "Margem média",
      detail: `Sua margem média é de ${pct(cur.margin)}, ${diff >= 0 ? "alta" : "queda"} de ${pct(Math.abs(diff))} ponto(s) percentual(is) frente ao período anterior.`,
    });
  }

  const cats = categoryStats(data.sales, days).filter((c) => c.count > 0);
  if (cats.length) {
    const best = cats.slice().sort((a, b) => b.margin - a.margin)[0];
    out.push({
      id: "cat-margin",
      tone: "neutro",
      title: "Categoria mais rentável",
      detail: `${best.category} apresentam a maior margem média entre suas categorias: ${pct(best.margin)}.`,
    });
    const growing = cats.filter((c) => c.prevRevenue > 0).sort((a, b) => b.revenueChange - a.revenueChange)[0];
    if (growing && growing.revenueChange > 5) {
      out.push({
        id: "cat-growth",
        tone: "positivo",
        title: "Categoria em alta",
        detail: `A categoria ${growing.category} apresentou aumento de ${pct(growing.revenueChange)} no faturamento.`,
      });
    }
  }

  const stock = stockAnalysis(data.products, data.settings);
  const stagnant = stock.filter((s) => s.stagnant);
  if (stagnant.length) {
    const capital = stagnant.reduce((s, v) => s + v.cost, 0);
    out.push({
      id: "stagnant",
      tone: "alerta",
      title: "Capital parado",
      detail: `Você possui ${brl(capital)} investidos em ${stagnant.length} produto(s) parado(s) há mais de ${data.settings.stagnantDays} dias. Considere reduzir a margem desses itens para liberar capital.`,
    });
  }

  const bands = priceBands(data.sales).filter((b) => b.count >= 2);
  if (bands.length) {
    const fastest = bands.slice().sort((a, b) => a.avgDays - b.avgDays)[0];
    out.push({
      id: "band",
      tone: "neutro",
      title: "Faixa de preço mais líquida",
      detail: `Produtos na faixa ${fastest.label} apresentam a melhor velocidade de venda: ${fastest.avgDays.toFixed(0)} dias em média.`,
    });
  }

  if (cur.count) {
    out.push({
      id: "ticket",
      tone: "neutro",
      title: "Lucro médio por venda",
      detail: `Seu ticket médio é de ${brl(cur.ticket)} com lucro médio de ${brl(cur.avgProfit)} por venda e ${cur.avgDays.toFixed(0)} dias médios até a venda.`,
    });
  }

  const mainGoal = data.goals.find((g) => g.type === "faturamento") ?? data.goals[0];
  if (mainGoal) {
    const gp = goalProgress(mainGoal, data.sales);
    out.push({
      id: "goal",
      tone: gp.percent >= 70 ? "positivo" : "neutro",
      title: "Ritmo da meta",
      detail: `Você concluiu ${pct(gp.percent)} da meta de ${mainGoal.type}. Faltam ${mainGoal.type === "vendas" ? `${gp.remaining} venda(s)` : brl(gp.remaining)} em ${gp.daysLeft} dia(s) — cerca de ${mainGoal.type === "vendas" ? `${gp.perDay.toFixed(1)} venda(s)` : brl(gp.perDay)} por dia.`,
    });
  }

  return out;
}

/* ------------------------------ Recomendações ----------------------------- */

export interface Recommendation {
  id: string;
  severity: "info" | "atencao" | "critico";
  title: string;
  detail: string;
  productId?: string;
}

export function buildRecommendations(data: NexusData): Recommendation[] {
  const { products, settings } = data;
  const out: Recommendation[] = [];
  const stock = stockAnalysis(products, settings);

  for (const item of stock) {
    const m = margin(item.product.listPrice, item.cost);
    if (m < settings.minMargin * 100) {
      out.push({
        id: `low-${item.product.id}`,
        severity: "critico",
        productId: item.product.id,
        title: "Margem muito baixa",
        detail: `${item.product.name} está anunciado com margem de ${pct(m)}, abaixo da sua margem mínima de ${pct(settings.minMargin * 100, 0)}.`,
      });
    } else if (m > settings.targetMargin * 100 + 20) {
      out.push({
        id: `high-${item.product.id}`,
        severity: "info",
        productId: item.product.id,
        title: "Preço acima da faixa",
        detail: `${item.product.name} está com margem de ${pct(m)}. Reduzir o preço pode acelerar a venda.`,
      });
    }
    if (item.stagnant) {
      out.push({
        id: `stag-${item.product.id}`,
        severity: "atencao",
        productId: item.product.id,
        title: "Produto parado",
        detail: `${item.product.name} está há ${item.daysInStock} dias no estoque com ${brl(item.cost)} investidos. Considere revisar o preço.`,
      });
    }
  }

  const stagnantCapital = stock.filter((s) => s.stagnant).reduce((s, v) => s + v.cost, 0);
  const totalCapital = stock.reduce((s, v) => s + v.cost, 0);
  if (totalCapital > 0 && stagnantCapital / totalCapital > 0.35) {
    out.push({
      id: "capital-conc",
      severity: "atencao",
      title: "Concentração de capital lento",
      detail: `${pct((stagnantCapital / totalCapital) * 100)} do seu capital está em produtos de baixa velocidade. Priorize liquidez nas próximas compras.`,
    });
  }

  const t30 = totals(salesInRange(data.sales, 30));
  const profitGoal = data.goals.find((g) => g.type === "lucro");
  if (profitGoal) {
    const gp = goalProgress(profitGoal, data.sales);
    if (gp.percent < 50 && gp.daysLeft < 12) {
      out.push({
        id: "goal-risk",
        severity: "critico",
        title: "Meta de lucro em risco",
        detail: `Faltam ${brl(gp.remaining)} e apenas ${gp.daysLeft} dia(s). Com lucro médio de ${brl(t30.avgProfit || 1)}, seriam necessárias ~${gp.salesNeeded} venda(s).`,
      });
    }
  }

  return out.slice(0, 12);
}

/* ------------------------------- Tendências ------------------------------- */

export interface TrendItem {
  id: string;
  label: string;
  direction: "up" | "down" | "flat";
  value: string;
  detail: string;
}

export function buildTrends(data: NexusData, range: RangeKey = "3m"): TrendItem[] {
  const days = rangeDays(range);
  const cats = categoryStats(data.sales, days);
  const out: TrendItem[] = [];

  for (const c of cats) {
    if (c.prevRevenue > 0 && Math.abs(c.revenueChange) >= 5) {
      out.push({
        id: `rev-${c.category}`,
        label: c.category,
        direction: c.revenueChange > 0 ? "up" : "down",
        value: pct(Math.abs(c.revenueChange)),
        detail: `A categoria ${c.category} ${c.revenueChange > 0 ? "cresceu" : "caiu"} ${pct(Math.abs(c.revenueChange))} em faturamento no período.`,
      });
    }
    if (c.prevDays > 0 && c.avgDays > 0 && Math.abs(c.speedChange) >= 8) {
      out.push({
        id: `spd-${c.category}`,
        label: `${c.category} — velocidade`,
        direction: c.speedChange > 0 ? "up" : "down",
        value: pct(Math.abs(c.speedChange)),
        detail: `${c.category} venderam ${pct(Math.abs(c.speedChange))} ${c.speedChange > 0 ? "mais rápido" : "mais devagar"} neste período.`,
      });
    }
  }

  for (const b of priceBands(data.sales).filter((x) => x.count >= 2).slice(0, 2)) {
    out.push({
      id: `band-${b.label}`,
      label: `Faixa ${b.label}`,
      direction: b.avgDays <= 15 ? "up" : b.avgDays >= 35 ? "down" : "flat",
      value: `${b.avgDays.toFixed(0)} dias`,
      detail: `Produtos na faixa ${b.label} vendem em média em ${b.avgDays.toFixed(0)} dias com margem de ${pct(b.avgMargin)}.`,
    });
  }

  for (const item of stockAnalysis(data.products, data.settings).filter((s) => s.stagnant).slice(0, 4)) {
    out.push({
      id: `stag-${item.product.id}`,
      label: item.product.name,
      direction: "down",
      value: `${item.daysInStock} dias`,
      detail: `Este produto está há ${item.daysInStock} dias no estoque. Considere revisar o preço.`,
    });
  }

  return out;
}

export const productSpeed = (p: Product, sales: Sale[]) => {
  const list = sales.filter((s) => s.productId === p.id);
  if (list.length) return list.reduce((s, v) => s + v.daysToSell, 0) / list.length;
  return daysSince(p.acquiredAt);
};

export const productSpeedClass = (p: Product, sales: Sale[]) => speedOf(productSpeed(p, sales));

export const productProfit = (p: Product) => p.listPrice - totalCost(p);

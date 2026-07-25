/**
 * DADOS DE DEMONSTRAÇÃO
 * ---------------------------------------------------------------
 * Para começar com a base vazia, chame `emptyData()` em vez de
 * `demoData()` em src/lib/nexus/storage.ts (ou use Configurações →
 * "Limpar todos os dados"). Nada além deste arquivo depende deles.
 */
import { DEFAULT_SETTINGS, type NexusData, type Product, type Sale } from "./types";
import { totalCost } from "./calc";

const uid = (p: string, i: number) => `${p}-${i}`;
const ago = (days: number) => new Date(Date.now() - days * 86_400_000).toISOString().slice(0, 10);

interface Seed {
  name: string;
  category: string;
  brand: string;
  model: string;
  buy: number;
  extras: [string, number][];
  list: number;
  market?: number;
  acquired: number;
  soldAfter?: number;
  soldFor?: number;
  status?: Product["status"];
}

const SEEDS: Seed[] = [
  { name: "Geladeira Frost Free 400L", category: "Geladeiras", brand: "Brastemp", model: "BRM54", buy: 620, extras: [["Frete", 80], ["Peças", 90], ["Limpeza", 40]], list: 1299, market: 1350, acquired: 62, soldAfter: 11, soldFor: 1290 },
  { name: "Geladeira Duplex 300L", category: "Geladeiras", brand: "Consul", model: "CRM39", buy: 480, extras: [["Transporte", 70], ["Conserto", 130]], list: 1149, market: 1180, acquired: 48, soldAfter: 9, soldFor: 1100 },
  { name: "Geladeira Inverse 450L", category: "Geladeiras", brand: "Electrolux", model: "DB53X", buy: 900, extras: [["Frete", 110], ["Mão de obra", 150]], list: 2190, market: 2250, acquired: 20 },
  { name: "Máquina de Lavar 12kg", category: "Máquinas de lavar", brand: "Electrolux", model: "LED12", buy: 520, extras: [["Peças", 160], ["Mão de obra", 100], ["Limpeza", 35]], list: 1290, market: 1320, acquired: 74, soldAfter: 18, soldFor: 1250 },
  { name: "Máquina de Lavar 8kg", category: "Máquinas de lavar", brand: "Consul", model: "CWB08", buy: 380, extras: [["Transporte", 60], ["Conserto", 95]], list: 899, acquired: 40, soldAfter: 14, soldFor: 880 },
  { name: "Lava e Seca 11kg", category: "Máquinas de lavar", brand: "Samsung", model: "WD11", buy: 1100, extras: [["Frete", 140], ["Peças", 220]], list: 2490, market: 2600, acquired: 15 },
  { name: "Fogão 5 bocas Inox", category: "Fogões", brand: "Atlas", model: "Mônaco", buy: 320, extras: [["Limpeza", 40], ["Peças", 60]], list: 749, acquired: 33, soldAfter: 7, soldFor: 730 },
  { name: "Fogão 4 bocas", category: "Fogões", brand: "Esmaltec", model: "E4", buy: 190, extras: [["Transporte", 45], ["Limpeza", 25]], list: 449, acquired: 58, status: "parado" },
  { name: "Micro-ondas 30L", category: "Micro-ondas", brand: "Panasonic", model: "NN-ST", buy: 180, extras: [["Peças", 55], ["Limpeza", 20]], list: 429, acquired: 26, soldAfter: 5, soldFor: 420 },
  { name: "Micro-ondas 20L", category: "Micro-ondas", brand: "Midea", model: "MTAS2", buy: 120, extras: [["Transporte", 30]], list: 329, acquired: 12 },
  { name: "Freezer Horizontal 300L", category: "Freezers", brand: "Metalfrio", model: "HC300", buy: 780, extras: [["Frete", 120], ["Conserto", 180]], list: 1890, market: 1950, acquired: 88, status: "parado" },
  { name: "Ar-condicionado Split 12000", category: "Ar-condicionado", brand: "LG", model: "Dual", buy: 640, extras: [["Peças", 130], ["Mão de obra", 180], ["Taxas", 40]], list: 1590, market: 1620, acquired: 45, soldAfter: 12, soldFor: 1550 },
  { name: "Ar-condicionado Split 9000", category: "Ar-condicionado", brand: "Springer", model: "Midea", buy: 500, extras: [["Frete", 90], ["Conserto", 140]], list: 1290, acquired: 9, status: "manutencao" },
  { name: "Geladeira Compacta 120L", category: "Geladeiras", brand: "Consul", model: "CRC12", buy: 300, extras: [["Transporte", 50], ["Limpeza", 30]], list: 799, acquired: 30, soldAfter: 8, soldFor: 780 },
  { name: "Máquina de Lavar 16kg", category: "Máquinas de lavar", brand: "Brastemp", model: "BWK16", buy: 900, extras: [["Frete", 130], ["Peças", 190], ["Mão de obra", 120]], list: 2290, market: 2350, acquired: 6, status: "reservado" },
  { name: "Fogão Cooktop 5 bocas", category: "Fogões", brand: "Fischer", model: "Gourmet", buy: 260, extras: [["Limpeza", 30], ["Embalagem", 20]], list: 640, acquired: 100, soldAfter: 21, soldFor: 620 },
];

const PAYMENTS = ["pix", "cartao", "dinheiro", "transferencia", "parcelado"] as const;

export function demoData(): NexusData {
  const products: Product[] = [];
  const sales: Sale[] = [];

  SEEDS.forEach((s, i) => {
    const product: Product = {
      id: uid("p", i + 1),
      name: s.name,
      category: s.category,
      brand: s.brand,
      model: s.model,
      description: `${s.brand} ${s.model} recondicionado, testado e higienizado.`,
      acquiredAt: ago(s.acquired),
      status: s.soldAfter != null ? "vendido" : (s.status ?? "em_estoque"),
      costs: [
        { id: `${i}-c0`, label: "Preço de compra", amount: s.buy },
        ...s.extras.map(([label, amount], j) => ({ id: `${i}-c${j + 1}`, label, amount })),
      ],
      listPrice: s.list,
      marketPrice: s.market,
    };
    products.push(product);

    if (s.soldAfter != null && s.soldFor != null) {
      sales.push({
        id: uid("s", i + 1),
        productId: product.id,
        productName: product.name,
        category: product.category,
        date: ago(Math.max(0, s.acquired - s.soldAfter)),
        price: s.soldFor,
        cost: totalCost(product),
        payment: PAYMENTS[i % PAYMENTS.length],
        customer: ["Marcos", "Ana", "Júlia", "Carlos", "Rita", "Pedro"][i % 6],
        notes: "",
        daysToSell: s.soldAfter,
      });
    }
  });

  return {
    products,
    sales,
    goals: [
      { id: "g-1", type: "faturamento", period: "mensal", target: 15000, startDate: ago(0) },
      { id: "g-2", type: "lucro", period: "mensal", target: 5000, startDate: ago(0) },
      { id: "g-3", type: "vendas", period: "semanal", target: 3, startDate: ago(0) },
    ],
    settings: { ...DEFAULT_SETTINGS, businessName: "Nexus Comercial" },
  };
}

export const emptyData = (): NexusData => ({
  products: [],
  sales: [],
  goals: [],
  settings: DEFAULT_SETTINGS,
});

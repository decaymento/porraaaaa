/**
 * Camada de armazenamento (localStorage).
 * Trocar por chamadas de API/banco no futuro só exige alterar este arquivo.
 */
import type { NexusData } from "./types";
import { DEFAULT_SETTINGS } from "./types";
import { demoData } from "./demo";

const KEY = "nexus:data:v1";

export function loadData(): NexusData {
  if (typeof window === "undefined") return demoData();
  try {
    const raw = window.localStorage.getItem(KEY);
    if (!raw) {
      // Primeira abertura → popula com dados de demonstração.
      const seed = demoData();
      window.localStorage.setItem(KEY, JSON.stringify(seed));
      return seed;
    }
    const parsed = JSON.parse(raw) as NexusData;
    return {
      products: parsed.products ?? [],
      sales: parsed.sales ?? [],
      goals: parsed.goals ?? [],
      settings: { ...DEFAULT_SETTINGS, ...parsed.settings },
    };
  } catch {
    return demoData();
  }
}

export function saveData(data: NexusData) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(KEY, JSON.stringify(data));
  } catch {
    /* quota excedida — ignora silenciosamente */
  }
}

export function clearData() {
  if (typeof window !== "undefined") window.localStorage.removeItem(KEY);
}

export const uid = () =>
  `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`;

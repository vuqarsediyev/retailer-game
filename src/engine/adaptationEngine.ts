import { getUnlockedProducts } from '../data/catalog';
import type { AdaptationEntry, GameStateSnapshot } from '../types/game';

export const MIN_DEMAND_MULTIPLIER = 0.5;
export const MAX_DEMAND_MULTIPLIER = 2.5;

export function makeAdaptationKey(storeId: string, productId: string): string {
  return `${storeId}:${productId}`;
}

export function getDemandMultiplier(
  state: GameStateSnapshot,
  storeId: string,
  productId: string
): number {
  const key = makeAdaptationKey(storeId, productId);
  return state.adaptation.entries[key]?.demandMultiplier ?? 1.0;
}

function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

function round2(val: number): number {
  return Math.round(val * 100) / 100;
}

/**
 * Pure EWMA / sliding-window demand adaptation.
 * Only updates future demand multipliers; never mutates past transactions.
 */
export function updateDemandAdaptation(state: GameStateSnapshot): GameStateSnapshot {
  const currentDay = state.currentTime.day;
  const windowDays = Math.max(1, state.adaptation.windowDays);
  const minDay = Math.max(1, currentDay - windowDays + 1);
  const alpha = clamp(state.adaptation.learningRate, 0.1, 0.5);

  const salesByKey: Record<string, number> = {};
  for (const tx of state.transactions) {
    if (tx.type !== 'SALE' || !tx.productId) continue;
    if (tx.timestamp.day < minDay) break; // transactions are newest-first
    const key = makeAdaptationKey(tx.storeId, tx.productId);
    salesByKey[key] = (salesByKey[key] ?? 0) + tx.quantity;
  }

  const missedByKey: Record<string, number> = {};
  for (const ms of state.missedSales) {
    if (ms.timestamp.day < minDay) break;
    const key = makeAdaptationKey(ms.storeId, ms.productId);
    missedByKey[key] = (missedByKey[key] ?? 0) + ms.missedQty;
  }

  const unlockedProducts = getUnlockedProducts(state.stage);
  const nextEntries: Record<string, AdaptationEntry> = { ...state.adaptation.entries };
  const effectiveWindow = Math.min(windowDays, currentDay);

  for (const store of state.stores) {
    if (!store.unlocked) continue;
    for (const product of unlockedProducts) {
      const key = makeAdaptationKey(store.id, product.id);
      const prevEntry = state.adaptation.entries[key];
      const prevMult = prevEntry?.demandMultiplier ?? 1.0;

      const recentSalesQty = salesByKey[key] ?? 0;
      const recentMissedQty = missedByKey[key] ?? 0;
      const totalDemandSignals = recentSalesQty + recentMissedQty * 1.35;

      // Baseline expected units over the rolling window for this product & store
      const catFactor = store.categoryDemandProfile[product.category] ?? 1.0;
      const baselinePerDay = Math.max(1.5, (product.baseDemand / 6) * (store.baseCustomersPerDay / 12) * catFactor);
      const expectedInWindow = baselinePerDay * effectiveWindow;

      const activityRatio = expectedInWindow > 0 ? totalDemandSignals / expectedInWindow : 1;

      // Target multiplier based on observed demand ratio
      const targetMult = clamp(0.6 + activityRatio * 0.55, MIN_DEMAND_MULTIPLIER, MAX_DEMAND_MULTIPLIER);

      // EWMA smoothing
      const rawNext = prevMult * (1 - alpha) + targetMult * alpha;
      const nextMult = round2(clamp(rawNext, MIN_DEMAND_MULTIPLIER, MAX_DEMAND_MULTIPLIER));

      const pctFromBase = Math.round((nextMult - 1) * 100);
      let reason: string;
      if (nextMult > 1.05) {
        reason =
          recentMissedQty > 0
            ? `Спрос вырос на +${pctFromBase}%: ${recentSalesQty} продаж и ${recentMissedQty} упущ. за ${effectiveWindow} дн.`
            : `Спрос вырос на +${pctFromBase}% из-за ${recentSalesQty} продаж за последние ${effectiveWindow} дн.`;
      } else if (nextMult < 0.95) {
        reason = `Спрос снизился на ${pctFromBase}%: слабые продажи (${recentSalesQty} шт.) за ${effectiveWindow} дн.`;
      } else {
        reason = `Стабильный спрос (${recentSalesQty} продаж за ${effectiveWindow} дн.).`;
      }

      nextEntries[key] = {
        key,
        storeId: store.id,
        productId: product.id,
        demandMultiplier: nextMult,
        previousMultiplier: prevMult,
        recentSalesQty,
        recentMissedQty,
        lastUpdatedDay: currentDay,
        reason,
      };
    }
  }

  return {
    ...state,
    adaptation: {
      ...state.adaptation,
      entries: nextEntries,
    },
  };
}

export function resetDemandAdaptation(state: GameStateSnapshot): GameStateSnapshot {
  const unlockedProducts = getUnlockedProducts(state.stage);
  const resetEntries: Record<string, AdaptationEntry> = {};

  for (const store of state.stores) {
    if (!store.unlocked) continue;
    for (const product of unlockedProducts) {
      const key = makeAdaptationKey(store.id, product.id);
      resetEntries[key] = {
        key,
        storeId: store.id,
        productId: product.id,
        demandMultiplier: 1.0,
        previousMultiplier: 1.0,
        recentSalesQty: 0,
        recentMissedQty: 0,
        lastUpdatedDay: state.currentTime.day,
        reason: 'Сброшено к базовому значению (1.00x).',
      };
    }
  }

  return {
    ...state,
    adaptation: {
      ...state.adaptation,
      entries: resetEntries,
    },
  };
}

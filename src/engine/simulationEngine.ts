import { getUnlockedProducts } from '../data/catalog';
import type {
  GameStateSnapshot,
  ProductDefinition,
  SceneVisualEvent,
  SimulationSummary,
  StoreState,
  ToastNotification,
  TriggerSource,
} from '../types/game';
import { getDemandMultiplier, updateDemandAdaptation } from './adaptationEngine';
import { evaluateAutomationRules } from './automationEngine';
import { advanceClock, executeExpense, executeSale, roundMoney } from './economyEngine';

function pickWeightedProduct(
  state: GameStateSnapshot,
  store: StoreState,
  products: ProductDefinition[]
): ProductDefinition {
  let totalWeight = 0;
  const weights = products.map((p) => {
    const districtFactor = store.categoryDemandProfile[p.category] ?? 1.0;
    const adaptMult = getDemandMultiplier(state, store.id, p.id);
    const w = Math.max(0.1, p.baseDemand * districtFactor * adaptMult);
    totalWeight += w;
    return w;
  });

  let r = Math.random() * totalWeight;
  for (let i = 0; i < products.length; i++) {
    r -= weights[i]!;
    if (r <= 0) {
      return products[i]!;
    }
  }
  return products[products.length - 1]!;
}

function pickRequestedQuantity(adaptMultiplier: number): number {
  const baseRoll = Math.random();
  let qty = 1;
  if (baseRoll > 0.85) qty = 3;
  else if (baseRoll > 0.5) qty = 2;

  if (adaptMultiplier >= 1.45 && Math.random() < 0.35) {
    qty += 1;
  } else if (adaptMultiplier <= 0.7 && qty > 1 && Math.random() < 0.5) {
    qty -= 1;
  }
  return Math.max(1, Math.min(4, qty));
}

export interface SingleCustomerResult {
  state: GameStateSnapshot;
  visualEvents: SceneVisualEvent[];
  toasts: ToastNotification[];
  soldQty: number;
  missedQty: number;
  revenue: number;
}

export function simulateSingleCustomer(
  initialState: GameStateSnapshot,
  options?: { storeId?: string; triggerSource?: TriggerSource; emitToasts?: boolean }
): SingleCustomerResult {
  const unlockedStores = initialState.stores.filter((s) => s.unlocked);
  if (unlockedStores.length === 0) {
    return {
      state: initialState,
      visualEvents: [],
      toasts: [],
      soldQty: 0,
      missedQty: 0,
      revenue: 0,
    };
  }

  let targetStore = unlockedStores.find((s) => s.id === options?.storeId);
  if (!targetStore) {
    targetStore = unlockedStores[Math.floor(Math.random() * unlockedStores.length)]!;
  }

  const unlockedProducts = getUnlockedProducts(initialState.stage);
  const product = pickWeightedProduct(initialState, targetStore, unlockedProducts);
  const adaptMult = getDemandMultiplier(initialState, targetStore.id, product.id);
  const requestedQuantity = pickRequestedQuantity(adaptMult);

  let state: GameStateSnapshot = {
    ...initialState,
    currentTime: advanceClock(initialState.currentTime, 12 + Math.floor(Math.random() * 15)),
  };

  const saleRes = executeSale(state, {
    storeId: targetStore.id,
    productId: product.id,
    requestedQuantity,
    triggerSource: options?.triggerSource ?? 'CUSTOMER',
  });
  state = saleRes.state;

  const visualEvents: SceneVisualEvent[] = [];
  const now = Date.now();

  if (saleRes.soldQty > 0) {
    visualEvents.push({
      id: `ev-sale-${state.nextSeq}-${now}`,
      kind: 'SALE',
      storeId: targetStore.id,
      productId: product.id,
      productEmoji: product.emoji,
      label: `+${saleRes.revenue.toLocaleString('ru-RU')} ₽ (−${saleRes.soldQty} шт.)`,
      createdAt: now,
    });
  } else if (saleRes.missedQty > 0) {
    visualEvents.push({
      id: `ev-miss-${state.nextSeq}-${now}`,
      kind: 'MISSED',
      storeId: targetStore.id,
      productId: product.id,
      productEmoji: product.emoji,
      label: `Нет в наличии! (${product.name})`,
      createdAt: now,
    });
  }

  const autoRes = evaluateAutomationRules(state, { emitToasts: options?.emitToasts ?? true });
  state = autoRes.state;
  if (autoRes.executedCount > 0) {
    visualEvents.push({
      id: `ev-auto-${state.nextSeq}-${now}`,
      kind: 'DELIVERY',
      storeId: targetStore.id,
      label: `Автопоставка (+${autoRes.executedCount})`,
      createdAt: now,
    });
  }

  return {
    state,
    visualEvents,
    toasts: autoRes.toasts,
    soldQty: saleRes.soldQty,
    missedQty: saleRes.missedQty,
    revenue: saleRes.revenue,
  };
}

export interface BulkSimulationResult {
  state: GameStateSnapshot;
  summary: SimulationSummary;
}

/**
 * High-speed synchronous bulk day simulator (1, 7, 30+ days).
 * Generates hundreds/thousands of ledger records in milliseconds without UI freezes.
 */
export function simulateDays(
  initialState: GameStateSnapshot,
  daysCount: number
): BulkSimulationResult {
  const startTime = typeof performance !== 'undefined' ? performance.now() : Date.now();
  const safeDays = Math.max(1, Math.min(90, Math.floor(daysCount)));

  let state = initialState;
  let salesCount = 0;
  let unitsSold = 0;
  let revenue = 0;
  let missedSalesCount = 0;
  let automationExecuted = 0;
  let automationSkipped = 0;
  let rentPaid = 0;

  const unlockedProducts = getUnlockedProducts(state.stage);

  for (let d = 0; d < safeDays; d++) {
    const unlockedStores = state.stores.filter((s) => s.unlocked);

    // Pre-day automation check so shelves start stocked if rules allow
    const morningAuto = evaluateAutomationRules(state, { emitToasts: false });
    state = morningAuto.state;
    automationExecuted += morningAuto.executedCount;
    automationSkipped += morningAuto.skippedCount;

    for (const store of unlockedStores) {
      // Traffic varies +/- 20% daily around baseCustomersPerDay
      const variance = 0.8 + Math.random() * 0.4;
      const customersToday = Math.max(4, Math.round(store.baseCustomersPerDay * variance));
      const midPoint = Math.floor(customersToday / 2);

      for (let c = 0; c < customersToday; c++) {
        // Spread timestamps realistically across 08:00..21:30
        const minuteOfDay = 8 * 60 + Math.floor((c / customersToday) * (13.5 * 60));
        state = {
          ...state,
          currentTime: {
            day: state.currentTime.day,
            hour: Math.floor(minuteOfDay / 60),
            minute: minuteOfDay % 60,
          },
        };

        const freshStore = state.stores.find((s) => s.id === store.id)!;
        const product = pickWeightedProduct(state, freshStore, unlockedProducts);
        const adaptMult = getDemandMultiplier(state, freshStore.id, product.id);
        const reqQty = pickRequestedQuantity(adaptMult);

        const saleRes = executeSale(state, {
          storeId: freshStore.id,
          productId: product.id,
          requestedQuantity: reqQty,
          triggerSource: safeDays === 1 ? 'CUSTOMER' : 'SIMULATION',
        });
        state = saleRes.state;

        if (saleRes.soldQty > 0) {
          salesCount += 1;
          unitsSold += saleRes.soldQty;
          revenue = roundMoney(revenue + saleRes.revenue);
        }
        if (saleRes.missedQty > 0) {
          missedSalesCount += 1;
        }

        // Mid-day automation restock check
        if (c === midPoint) {
          const midAuto = evaluateAutomationRules(state, { emitToasts: false });
          state = midAuto.state;
          automationExecuted += midAuto.executedCount;
          automationSkipped += midAuto.skippedCount;
        }
      }
    }

    // End of day: pay daily rent/maintenance per unlocked store
    state = {
      ...state,
      currentTime: { day: state.currentTime.day, hour: 22, minute: 0 },
    };

    for (const store of unlockedStores) {
      const expRes = executeExpense(state, {
        storeId: store.id,
        amount: store.dailyRent,
        note: `Аренда и содержание «${store.name}» за день ${state.currentTime.day}`,
        triggerSource: 'SYSTEM',
      });
      state = expRes.state;
      rentPaid = roundMoney(rentPaid + store.dailyRent);
    }

    // Update adaptive demand multipliers based on sliding window (affects FUTURE days only)
    state = updateDemandAdaptation(state);

    // Advance to next morning
    state = {
      ...state,
      currentTime: { day: state.currentTime.day + 1, hour: 8, minute: 0 },
    };
  }

  const endTime = typeof performance !== 'undefined' ? performance.now() : Date.now();

  return {
    state,
    summary: {
      daysSimulated: safeDays,
      salesCount,
      unitsSold,
      revenue,
      missedSalesCount,
      automationExecuted,
      automationSkipped,
      rentPaid,
      elapsedMs: Math.max(1, Math.round(endTime - startTime)),
    },
  };
}

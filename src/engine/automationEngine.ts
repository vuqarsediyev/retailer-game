import { getUnlockedProducts } from '../data/catalog';
import type {
  AutomationLogEntry,
  GameStateSnapshot,
  ToastNotification,
} from '../types/game';
import {
  executePurchase,
  getStoreStock,
  getStoreTotalStock,
  roundMoney,
} from './economyEngine';

export interface AutomationRunResult {
  state: GameStateSnapshot;
  executedCount: number;
  skippedCount: number;
  newLogs: AutomationLogEntry[];
  toasts: ToastNotification[];
}

export function evaluateAutomationRules(
  initialState: GameStateSnapshot,
  options?: { emitToasts?: boolean }
): AutomationRunResult {
  // Automation unlocks at Stage 2
  if (initialState.stage < 2) {
    return {
      state: initialState,
      executedCount: 0,
      skippedCount: 0,
      newLogs: [],
      toasts: [],
    };
  }

  const emitToasts = options?.emitToasts ?? true;
  const activeRules = initialState.automationRules.filter((r) => r.enabled);
  if (activeRules.length === 0) {
    return {
      state: initialState,
      executedCount: 0,
      skippedCount: 0,
      newLogs: [],
      toasts: [],
    };
  }

  let state = initialState;
  const unlockedProducts = getUnlockedProducts(state.stage);
  const newLogs: AutomationLogEntry[] = [];
  const toasts: ToastNotification[] = [];
  let executedCount = 0;
  let skippedCount = 0;

  // Track (storeId, productId) pairs already handled in this pass to avoid duplicate triggers
  const handledPairs = new Set<string>();

  for (const rule of activeRules) {
    const targetStores = state.stores.filter(
      (s) => s.unlocked && (rule.storeId === 'ALL' || s.id === rule.storeId)
    );
    const targetProducts = unlockedProducts.filter(
      (p) => rule.productId === 'ALL' || p.id === rule.productId
    );

    for (const storeRef of targetStores) {
      for (const product of targetProducts) {
        const pairKey = `${storeRef.id}:${product.id}`;
        if (handledPairs.has(pairKey)) continue;

        const currentStore = state.stores.find((s) => s.id === storeRef.id);
        if (!currentStore) continue;

        const currentStock = getStoreStock(currentStore, product.id);
        if (currentStock > rule.threshold) continue;

        handledPairs.add(pairKey);

        const availableSpace = currentStore.capacity - getStoreTotalStock(currentStore);
        const desiredQty = Math.min(rule.orderQuantity, availableSpace);

        if (desiredQty <= 0) {
          const logEntry: AutomationLogEntry = {
            id: `AUTO-${String(state.nextSeq).padStart(6, '0')}`,
            timestamp: { ...state.currentTime },
            ruleId: rule.id,
            ruleName: rule.name,
            storeId: currentStore.id,
            storeName: currentStore.name,
            productId: product.id,
            productName: product.name,
            status: 'SKIPPED_CAPACITY',
            orderedQuantity: 0,
            totalCost: 0,
            stockBefore: currentStock,
            stockAfter: currentStock,
            balanceBefore: state.storeBalance,
            balanceAfter: state.storeBalance,
            reason: `Склад «${currentStore.name}» заполнен (${currentStore.capacity}/${currentStore.capacity}).`,
          };
          state = {
            ...state,
            automationLogs: [logEntry, ...state.automationLogs].slice(0, 500),
            nextSeq: state.nextSeq + 1,
          };
          newLogs.push(logEntry);
          skippedCount += 1;
          continue;
        }

        const totalCost = roundMoney(desiredQty * product.purchasePrice);

        if (state.storeBalance < totalCost) {
          const logEntry: AutomationLogEntry = {
            id: `AUTO-${String(state.nextSeq).padStart(6, '0')}`,
            timestamp: { ...state.currentTime },
            ruleId: rule.id,
            ruleName: rule.name,
            storeId: currentStore.id,
            storeName: currentStore.name,
            productId: product.id,
            productName: product.name,
            status: 'SKIPPED_NO_FUNDS',
            orderedQuantity: 0,
            totalCost,
            stockBefore: currentStock,
            stockAfter: currentStock,
            balanceBefore: state.storeBalance,
            balanceAfter: state.storeBalance,
            reason: `Недостаточно средств: требуется ${totalCost.toLocaleString('ru-RU')} ₽, на счете ${state.storeBalance.toLocaleString('ru-RU')} ₽.`,
          };
          state = {
            ...state,
            automationLogs: [logEntry, ...state.automationLogs].slice(0, 500),
            nextSeq: state.nextSeq + 1,
          };
          newLogs.push(logEntry);
          skippedCount += 1;
          if (emitToasts) {
            toasts.push({
              id: `toast-${logEntry.id}`,
              tone: 'warning',
              title: `Автозаказ пропущен: ${product.name}`,
              description: logEntry.reason,
              createdAt: Date.now(),
            });
          }
          continue;
        }

        if (roundMoney(state.storeBalance - totalCost) < rule.minCashReserve) {
          const logEntry: AutomationLogEntry = {
            id: `AUTO-${String(state.nextSeq).padStart(6, '0')}`,
            timestamp: { ...state.currentTime },
            ruleId: rule.id,
            ruleName: rule.name,
            storeId: currentStore.id,
            storeName: currentStore.name,
            productId: product.id,
            productName: product.name,
            status: 'SKIPPED_RESERVE',
            orderedQuantity: 0,
            totalCost,
            stockBefore: currentStock,
            stockAfter: currentStock,
            balanceBefore: state.storeBalance,
            balanceAfter: state.storeBalance,
            reason: `Сработал лимит резерва: после закупки на ${totalCost.toLocaleString('ru-RU')} ₽ останется меньше ${rule.minCashReserve.toLocaleString('ru-RU')} ₽.`,
          };
          state = {
            ...state,
            automationLogs: [logEntry, ...state.automationLogs].slice(0, 500),
            nextSeq: state.nextSeq + 1,
          };
          newLogs.push(logEntry);
          skippedCount += 1;
          continue;
        }

        const purchaseRes = executePurchase(state, {
          storeId: currentStore.id,
          productId: product.id,
          quantity: desiredQty,
          triggerSource: 'AUTOMATION',
          note: `Автозаказ по правилу «${rule.name}» (остаток ${currentStock} ≤ ${rule.threshold})`,
        });

        if (purchaseRes.ok) {
          const tx = purchaseRes.transaction;
          const logEntry: AutomationLogEntry = {
            id: `AUTO-${String(purchaseRes.state.nextSeq).padStart(6, '0')}`,
            timestamp: { ...purchaseRes.state.currentTime },
            ruleId: rule.id,
            ruleName: rule.name,
            storeId: currentStore.id,
            storeName: currentStore.name,
            productId: product.id,
            productName: product.name,
            status: 'EXECUTED',
            orderedQuantity: desiredQty,
            totalCost: tx.totalAmount,
            stockBefore: tx.stockBefore ?? currentStock,
            stockAfter: tx.stockAfter ?? currentStock + desiredQty,
            balanceBefore: tx.balanceBefore,
            balanceAfter: tx.balanceAfter,
            reason: `Заказано ${desiredQty} шт. за ${tx.totalAmount.toLocaleString('ru-RU')} ₽ (остаток ${tx.stockBefore} → ${tx.stockAfter}).`,
          };
          state = {
            ...purchaseRes.state,
            automationLogs: [logEntry, ...purchaseRes.state.automationLogs].slice(0, 500),
            nextSeq: purchaseRes.state.nextSeq + 1,
          };
          newLogs.push(logEntry);
          executedCount += 1;
          if (emitToasts) {
            toasts.push({
              id: `toast-${logEntry.id}`,
              tone: 'info',
              title: `Автозаказ: ${product.name} (+${desiredQty} шт.)`,
              description: `${currentStore.name} • −${tx.totalAmount.toLocaleString('ru-RU')} ₽`,
              createdAt: Date.now(),
            });
          }
        }
      }
    }
  }

  return {
    state,
    executedCount,
    skippedCount,
    newLogs,
    toasts,
  };
}

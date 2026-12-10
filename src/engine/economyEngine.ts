import {
  DEFAULT_AUTOMATION_RULES,
  PRODUCT_MAP,
  PRODUCTS,
  SCHEMA_VERSION,
  STAGE_REQUIREMENTS,
  STARTER_PURCHASES,
  STARTING_CAPITAL,
  STORES,
} from '../data/catalog';
import type {
  BusinessStage,
  GameStateSnapshot,
  GameTimestamp,
  MissedSaleRecord,
  ReconciliationProductCheck,
  ReconciliationReport,
  StoreState,
  TransactionRecord,
  TriggerSource,
} from '../types/game';

export function roundMoney(value: number): number {
  return Math.round(value * 100) / 100;
}

export function formatTime(ts: GameTimestamp): string {
  const hh = String(ts.hour).padStart(2, '0');
  const mm = String(ts.minute).padStart(2, '0');
  return `День ${ts.day}, ${hh}:${mm}`;
}

export function advanceClock(ts: GameTimestamp, minutesToAdd: number): GameTimestamp {
  const totalMinutes = ts.hour * 60 + ts.minute + minutesToAdd;
  if (totalMinutes >= 22 * 60) {
    return { day: ts.day, hour: 21, minute: 55 };
  }
  return {
    day: ts.day,
    hour: Math.floor(totalMinutes / 60),
    minute: totalMinutes % 60,
  };
}

export function getStoreTotalStock(store: StoreState): number {
  let total = 0;
  for (const qty of Object.values(store.inventory)) {
    total += qty;
  }
  return total;
}

export function getStoreStock(store: StoreState, productId: string): number {
  return store.inventory[productId] ?? 0;
}

export function createInitialGameState(): GameStateSnapshot {
  const stores: StoreState[] = STORES.map((def) => ({
    id: def.id,
    name: def.name,
    district: def.district,
    description: def.description,
    unlocked: def.unlockStage === 1,
    capacity: def.baseCapacity,
    dailyRent: def.dailyRent,
    baseCustomersPerDay: def.baseCustomersPerDay,
    categoryDemandProfile: { ...def.categoryDemandProfile },
    inventory: {},
  }));

  let state: GameStateSnapshot = {
    schemaVersion: SCHEMA_VERSION,
    initialCapital: STARTING_CAPITAL,
    storeBalance: STARTING_CAPITAL,
    ownerPersonalWallet: 0,
    stage: 1,
    currentTime: { day: 1, hour: 8, minute: 0 },
    selectedStoreId: 'store_kiosk',
    stores,
    transactions: [],
    missedSales: [],
    automationRules: DEFAULT_AUTOMATION_RULES.map((r) => ({ ...r })),
    automationLogs: [],
    adaptation: {
      windowDays: 3,
      learningRate: 0.25,
      entries: {},
    },
    nextSeq: 1,
  };

  for (const starter of STARTER_PURCHASES) {
    const res = executePurchase(state, {
      storeId: 'store_kiosk',
      productId: starter.productId,
      quantity: starter.quantity,
      triggerSource: 'SYSTEM',
      note: 'Стартовая закупка при открытии ларька',
    });
    if (res.ok) {
      state = res.state;
    }
  }

  return state;
}

export interface PurchaseParams {
  storeId: string;
  productId: string;
  quantity: number;
  triggerSource: TriggerSource;
  note?: string;
}

export type PurchaseResult =
  | {
      ok: true;
      state: GameStateSnapshot;
      transaction: TransactionRecord;
    }
  | {
      ok: false;
      code: 'NO_FUNDS' | 'NO_CAPACITY' | 'INVALID';
      reason: string;
    };

export function executePurchase(
  state: GameStateSnapshot,
  params: PurchaseParams
): PurchaseResult {
  const qty = Math.floor(params.quantity);
  if (!Number.isFinite(qty) || qty <= 0) {
    return { ok: false, code: 'INVALID', reason: 'Количество закупки должно быть больше 0.' };
  }

  const storeIndex = state.stores.findIndex((s) => s.id === params.storeId);
  if (storeIndex === -1) {
    return { ok: false, code: 'INVALID', reason: 'Торговая точка не найдена.' };
  }
  const store = state.stores[storeIndex]!;
  if (!store.unlocked) {
    return { ok: false, code: 'INVALID', reason: 'Торговая точка еще не открыта.' };
  }

  const product = PRODUCT_MAP[params.productId];
  if (!product) {
    return { ok: false, code: 'INVALID', reason: 'Товар не найден в каталоге.' };
  }
  if (product.unlockStage > state.stage) {
    return {
      ok: false,
      code: 'INVALID',
      reason: `Товар «${product.name}» откроется на этапе ${product.unlockStage}.`,
    };
  }

  const currentTotalStock = getStoreTotalStock(store);
  const availableSpace = store.capacity - currentTotalStock;
  if (qty > availableSpace) {
    return {
      ok: false,
      code: 'NO_CAPACITY',
      reason: `Недостаточно места на складе «${store.name}» (свободно ${availableSpace} шт., запрошено ${qty} шт.).`,
    };
  }

  const totalCost = roundMoney(product.purchasePrice * qty);
  if (state.storeBalance < totalCost) {
    return {
      ok: false,
      code: 'NO_FUNDS',
      reason: `Недостаточно средств на счете бизнеса: нужно ${totalCost.toLocaleString('ru-RU')} ₽, доступно ${state.storeBalance.toLocaleString('ru-RU')} ₽.`,
    };
  }

  const stockBefore = getStoreStock(store, product.id);
  const stockAfter = stockBefore + qty;
  const balanceBefore = state.storeBalance;
  const balanceAfter = roundMoney(balanceBefore - totalCost);

  const txId = `TX-${String(state.nextSeq).padStart(6, '0')}`;
  const transaction: TransactionRecord = {
    id: txId,
    timestamp: { ...state.currentTime },
    createdAtMs: Date.now(),
    storeId: store.id,
    storeName: store.name,
    type: 'PURCHASE',
    productId: product.id,
    productName: product.name,
    quantity: qty,
    unitPrice: product.purchasePrice,
    totalAmount: totalCost,
    balanceBefore,
    balanceAfter,
    stockBefore,
    stockAfter,
    triggerSource: params.triggerSource,
    note: params.note ?? `Закупка «${product.name}» (${qty} шт.)`,
  };

  const nextStores = state.stores.map((s, idx) =>
    idx === storeIndex
      ? {
          ...s,
          inventory: {
            ...s.inventory,
            [product.id]: stockAfter,
          },
        }
      : s
  );

  const nextState: GameStateSnapshot = {
    ...state,
    storeBalance: balanceAfter,
    stores: nextStores,
    transactions: [transaction, ...state.transactions],
    nextSeq: state.nextSeq + 1,
  };

  return { ok: true, state: nextState, transaction };
}

export interface SaleParams {
  storeId: string;
  productId: string;
  requestedQuantity: number;
  triggerSource: TriggerSource;
  note?: string;
}

export interface SaleResult {
  state: GameStateSnapshot;
  soldQty: number;
  missedQty: number;
  revenue: number;
  transaction?: TransactionRecord;
  missedRecord?: MissedSaleRecord;
}

export function executeSale(state: GameStateSnapshot, params: SaleParams): SaleResult {
  const reqQty = Math.floor(params.requestedQuantity);
  if (!Number.isFinite(reqQty) || reqQty <= 0) {
    return { state, soldQty: 0, missedQty: 0, revenue: 0 };
  }

  const storeIndex = state.stores.findIndex((s) => s.id === params.storeId);
  if (storeIndex === -1) {
    return { state, soldQty: 0, missedQty: 0, revenue: 0 };
  }
  const store = state.stores[storeIndex]!;
  if (!store.unlocked) {
    return { state, soldQty: 0, missedQty: 0, revenue: 0 };
  }

  const product = PRODUCT_MAP[params.productId];
  if (!product) {
    return { state, soldQty: 0, missedQty: 0, revenue: 0 };
  }

  const stockBefore = getStoreStock(store, product.id);
  const soldQty = Math.max(0, Math.min(stockBefore, reqQty));
  const missedQty = Math.max(0, reqQty - soldQty);

  let nextSeq = state.nextSeq;
  let nextTransactions = state.transactions;
  let nextMissedSales = state.missedSales;
  let nextStores = state.stores;
  let nextBalance = state.storeBalance;
  let transaction: TransactionRecord | undefined;
  let missedRecord: MissedSaleRecord | undefined;

  if (soldQty > 0) {
    const stockAfter = stockBefore - soldQty; // strictly >= 0
    const revenue = roundMoney(product.salePrice * soldQty);
    const balanceBefore = nextBalance;
    const balanceAfter = roundMoney(balanceBefore + revenue);

    transaction = {
      id: `TX-${String(nextSeq).padStart(6, '0')}`,
      timestamp: { ...state.currentTime },
      createdAtMs: Date.now(),
      storeId: store.id,
      storeName: store.name,
      type: 'SALE',
      productId: product.id,
      productName: product.name,
      quantity: soldQty,
      unitPrice: product.salePrice,
      totalAmount: revenue,
      balanceBefore,
      balanceAfter,
      stockBefore,
      stockAfter,
      triggerSource: params.triggerSource,
      note:
        params.note ??
        (missedQty > 0
          ? `Частичная продажа «${product.name}»: ${soldQty} из ${reqQty} шт. (дефицит ${missedQty} шт.)`
          : `Продажа «${product.name}» (${soldQty} шт.)`),
    };

    nextSeq += 1;
    nextBalance = balanceAfter;
    nextTransactions = [transaction, ...nextTransactions];
    nextStores = state.stores.map((s, idx) =>
      idx === storeIndex
        ? {
            ...s,
            inventory: {
              ...s.inventory,
              [product.id]: stockAfter,
            },
          }
        : s
    );
  }

  if (missedQty > 0) {
    missedRecord = {
      id: `MS-${String(nextSeq).padStart(6, '0')}`,
      timestamp: { ...state.currentTime },
      storeId: store.id,
      storeName: store.name,
      productId: product.id,
      productName: product.name,
      requestedQty: reqQty,
      fulfilledQty: soldQty,
      missedQty,
      lostRevenue: roundMoney(missedQty * product.salePrice),
      triggerSource: params.triggerSource,
    };
    nextSeq += 1;
    nextMissedSales = [missedRecord, ...nextMissedSales];
  }

  const nextState: GameStateSnapshot = {
    ...state,
    storeBalance: nextBalance,
    stores: nextStores,
    transactions: nextTransactions,
    missedSales: nextMissedSales,
    nextSeq,
  };

  return {
    state: nextState,
    soldQty,
    missedQty,
    revenue: transaction ? transaction.totalAmount : 0,
    transaction,
    missedRecord,
  };
}

export interface ExpenseParams {
  storeId: string;
  amount: number;
  note: string;
  triggerSource: TriggerSource;
}

export function executeExpense(
  state: GameStateSnapshot,
  params: ExpenseParams
): { state: GameStateSnapshot; transaction: TransactionRecord } {
  const amount = roundMoney(Math.max(0, params.amount));
  const store = state.stores.find((s) => s.id === params.storeId);
  const storeName = store ? store.name : 'Компания';
  const balanceBefore = state.storeBalance;
  const balanceAfter = roundMoney(balanceBefore - amount);

  const transaction: TransactionRecord = {
    id: `TX-${String(state.nextSeq).padStart(6, '0')}`,
    timestamp: { ...state.currentTime },
    createdAtMs: Date.now(),
    storeId: params.storeId,
    storeName,
    type: 'EXPENSE',
    productId: null,
    productName: null,
    quantity: 1,
    unitPrice: amount,
    totalAmount: amount,
    balanceBefore,
    balanceAfter,
    stockBefore: null,
    stockAfter: null,
    triggerSource: params.triggerSource,
    note: params.note,
  };

  return {
    state: {
      ...state,
      storeBalance: balanceAfter,
      transactions: [transaction, ...state.transactions],
      nextSeq: state.nextSeq + 1,
    },
    transaction,
  };
}

export type OwnerWithdrawalResult =
  | {
      ok: true;
      state: GameStateSnapshot;
      transaction: TransactionRecord;
    }
  | {
      ok: false;
      reason: string;
    };

export function executeOwnerWithdrawal(
  state: GameStateSnapshot,
  amountInput: number,
  note?: string
): OwnerWithdrawalResult {
  const amount = roundMoney(amountInput);
  if (!Number.isFinite(amount) || amount <= 0) {
    return { ok: false, reason: 'Сумма вывода должна быть больше 0 ₽.' };
  }
  if (amount > state.storeBalance) {
    return {
      ok: false,
      reason: `Нельзя вывести больше доступного баланса бизнеса (${state.storeBalance.toLocaleString('ru-RU')} ₽).`,
    };
  }

  const balanceBefore = state.storeBalance;
  const balanceAfter = roundMoney(balanceBefore - amount);
  const nextPersonal = roundMoney(state.ownerPersonalWallet + amount);

  const transaction: TransactionRecord = {
    id: `TX-${String(state.nextSeq).padStart(6, '0')}`,
    timestamp: { ...state.currentTime },
    createdAtMs: Date.now(),
    storeId: 'treasury',
    storeName: 'Казначейство сети',
    type: 'OWNER_WITHDRAWAL',
    productId: null,
    productName: null,
    quantity: 1,
    unitPrice: amount,
    totalAmount: amount,
    balanceBefore,
    balanceAfter,
    stockBefore: null,
    stockAfter: null,
    triggerSource: 'MANUAL',
    note: note?.trim() || 'Вывод дивидендов в личный кошелек владельца',
  };

  return {
    ok: true,
    state: {
      ...state,
      storeBalance: balanceAfter,
      ownerPersonalWallet: nextPersonal,
      transactions: [transaction, ...state.transactions],
      nextSeq: state.nextSeq + 1,
    },
    transaction,
  };
}

export interface StageProgressInfo {
  nextStage: BusinessStage | null;
  canUpgrade: boolean;
  revenue: { current: number; required: number; met: boolean };
  salesCount: { current: number; required: number; met: boolean };
  netProfit: { current: number; required: number; met: boolean };
  cash: { current: number; required: number; met: boolean };
  overallPercent: number;
}

export function getStageProgress(state: GameStateSnapshot): StageProgressInfo {
  if (state.stage >= 3) {
    return {
      nextStage: null,
      canUpgrade: false,
      revenue: { current: 0, required: 0, met: true },
      salesCount: { current: 0, required: 0, met: true },
      netProfit: { current: 0, required: 0, met: true },
      cash: { current: state.storeBalance, required: 0, met: true },
      overallPercent: 100,
    };
  }

  const nextStage = (state.stage + 1) as BusinessStage;
  const req = STAGE_REQUIREMENTS[nextStage];
  const report = computeReconciliation(state);
  const salesCount = state.transactions.filter((t) => t.type === 'SALE').length;

  const revenueMet = report.totalSalesRevenue >= req.minRevenue;
  const salesMet = salesCount >= req.minSalesCount;
  const profitMet = report.netBusinessProfit >= req.minNetProfit;
  const cashMet = state.storeBalance >= req.upgradeCost;

  const pRev = req.minRevenue > 0 ? Math.min(1, report.totalSalesRevenue / req.minRevenue) : 1;
  const pSales = req.minSalesCount > 0 ? Math.min(1, salesCount / req.minSalesCount) : 1;
  const pProfit =
    req.minNetProfit > 0
      ? Math.min(1, Math.max(0, report.netBusinessProfit) / req.minNetProfit)
      : 1;
  const pCash =
    req.upgradeCost > 0 ? Math.min(1, Math.max(0, state.storeBalance) / req.upgradeCost) : 1;

  return {
    nextStage,
    canUpgrade: revenueMet && salesMet && profitMet && cashMet,
    revenue: { current: report.totalSalesRevenue, required: req.minRevenue, met: revenueMet },
    salesCount: { current: salesCount, required: req.minSalesCount, met: salesMet },
    netProfit: { current: report.netBusinessProfit, required: req.minNetProfit, met: profitMet },
    cash: { current: state.storeBalance, required: req.upgradeCost, met: cashMet },
    overallPercent: Math.round(((pRev + pSales + pProfit + pCash) / 4) * 100),
  };
}

export type StageUpgradeResult =
  | {
      ok: true;
      state: GameStateSnapshot;
      newStage: BusinessStage;
      transaction: TransactionRecord;
    }
  | {
      ok: false;
      reason: string;
    };

export function executeStageUpgrade(state: GameStateSnapshot): StageUpgradeResult {
  const progress = getStageProgress(state);
  if (!progress.nextStage) {
    return { ok: false, reason: 'Достигнут максимальный этап развития — Торговая сеть!' };
  }
  if (!progress.canUpgrade) {
    return { ok: false, reason: 'Не все условия перехода на следующий этап выполнены.' };
  }

  const nextStage = progress.nextStage;
  const req = STAGE_REQUIREMENTS[nextStage];
  const balanceBefore = state.storeBalance;
  const balanceAfter = roundMoney(balanceBefore - req.upgradeCost);

  const transaction: TransactionRecord = {
    id: `TX-${String(state.nextSeq).padStart(6, '0')}`,
    timestamp: { ...state.currentTime },
    createdAtMs: Date.now(),
    storeId: 'treasury',
    storeName: 'Казначейство сети',
    type: 'UPGRADE',
    productId: null,
    productName: null,
    quantity: 1,
    unitPrice: req.upgradeCost,
    totalAmount: req.upgradeCost,
    balanceBefore,
    balanceAfter,
    stockBefore: null,
    stockAfter: null,
    triggerSource: 'MANUAL',
    note: `Переход на этап ${nextStage}: ${req.title}`,
  };

  const nextStores = state.stores.map((store) => {
    if (nextStage === 2 && store.id === 'store_kiosk') {
      return {
        ...store,
        name: 'Минимаркет «У дома»',
        capacity: 260,
        dailyRent: 600,
        baseCustomersPerDay: 22,
      };
    }
    if (nextStage === 3) {
      if (store.id === 'store_kiosk') {
        return {
          ...store,
          name: 'Супермаркет №1 «У дома»',
          capacity: 360,
          dailyRent: 750,
          baseCustomersPerDay: 26,
        };
      }
      return {
        ...store,
        unlocked: true,
      };
    }
    return store;
  });

  const nextState: GameStateSnapshot = {
    ...state,
    stage: nextStage,
    storeBalance: balanceAfter,
    stores: nextStores,
    transactions: [transaction, ...state.transactions],
    nextSeq: state.nextSeq + 1,
  };

  return { ok: true, state: nextState, newStage: nextStage, transaction };
}

export function computeReconciliation(state: GameStateSnapshot): ReconciliationReport {
  let totalSalesRevenue = 0;
  let totalPurchaseCost = 0;
  let totalExpenses = 0;
  let totalUpgrades = 0;
  let totalOwnerWithdrawals = 0;

  let totalPurchasedUnits = 0;
  let totalSoldUnits = 0;

  const purchasedByProduct: Record<string, number> = {};
  const soldByProduct: Record<string, number> = {};

  for (const tx of state.transactions) {
    switch (tx.type) {
      case 'SALE':
        totalSalesRevenue = roundMoney(totalSalesRevenue + tx.totalAmount);
        totalSoldUnits += tx.quantity;
        if (tx.productId) {
          soldByProduct[tx.productId] = (soldByProduct[tx.productId] ?? 0) + tx.quantity;
        }
        break;
      case 'PURCHASE':
        totalPurchaseCost = roundMoney(totalPurchaseCost + tx.totalAmount);
        totalPurchasedUnits += tx.quantity;
        if (tx.productId) {
          purchasedByProduct[tx.productId] = (purchasedByProduct[tx.productId] ?? 0) + tx.quantity;
        }
        break;
      case 'EXPENSE':
        totalExpenses = roundMoney(totalExpenses + tx.totalAmount);
        break;
      case 'UPGRADE':
        totalUpgrades = roundMoney(totalUpgrades + tx.totalAmount);
        break;
      case 'OWNER_WITHDRAWAL':
        totalOwnerWithdrawals = roundMoney(totalOwnerWithdrawals + tx.totalAmount);
        break;
    }
  }

  const expectedStoreBalance = roundMoney(
    state.initialCapital +
      totalSalesRevenue -
      totalPurchaseCost -
      totalExpenses -
      totalUpgrades -
      totalOwnerWithdrawals
  );

  const actualStoreBalance = roundMoney(state.storeBalance);
  const balanceDiff = roundMoney(actualStoreBalance - expectedStoreBalance);

  // Net business profit explicitly excludes OWNER_WITHDRAWAL
  const netBusinessProfit = roundMoney(
    totalSalesRevenue - totalPurchaseCost - totalExpenses - totalUpgrades
  );

  let actualTotalStock = 0;
  const actualByProduct: Record<string, number> = {};
  for (const store of state.stores) {
    for (const [productId, qty] of Object.entries(store.inventory)) {
      actualTotalStock += qty;
      actualByProduct[productId] = (actualByProduct[productId] ?? 0) + qty;
    }
  }

  const expectedTotalStock = totalPurchasedUnits - totalSoldUnits;
  const stockDiff = actualTotalStock - expectedTotalStock;

  const productChecks: ReconciliationProductCheck[] = PRODUCTS.map((p) => {
    const purchasedQty = purchasedByProduct[p.id] ?? 0;
    const soldQty = soldByProduct[p.id] ?? 0;
    const expectedStock = purchasedQty - soldQty;
    const actualStock = actualByProduct[p.id] ?? 0;
    return {
      productId: p.id,
      productName: p.name,
      purchasedQty,
      soldQty,
      expectedStock,
      actualStock,
      diff: actualStock - expectedStock,
    };
  }).filter((c) => c.purchasedQty > 0 || c.soldQty > 0 || c.actualStock > 0);

  const isBalanced =
    Math.abs(balanceDiff) < 0.005 &&
    stockDiff === 0 &&
    productChecks.every((check) => check.diff === 0);

  return {
    initialCapital: state.initialCapital,
    totalSalesRevenue,
    totalPurchaseCost,
    totalExpenses,
    totalUpgrades,
    totalOwnerWithdrawals,
    expectedStoreBalance,
    actualStoreBalance,
    balanceDiff,
    netBusinessProfit,
    totalPurchasedUnits,
    totalSoldUnits,
    expectedTotalStock,
    actualTotalStock,
    stockDiff,
    productChecks,
    isBalanced,
  };
}

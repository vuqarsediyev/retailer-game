export type BusinessStage = 1 | 2 | 3;

export type TransactionType =
  | 'PURCHASE'
  | 'SALE'
  | 'EXPENSE'
  | 'OWNER_WITHDRAWAL'
  | 'UPGRADE';

export type TriggerSource =
  | 'MANUAL'
  | 'CUSTOMER'
  | 'AUTOMATION'
  | 'SIMULATION'
  | 'SYSTEM';

export type ProductCategory =
  | 'Напитки'
  | 'Снеки'
  | 'Выпечка'
  | 'Готовая еда'
  | 'Продукты'
  | 'Хозтовары';

export interface ProductDefinition {
  id: string;
  name: string;
  category: ProductCategory;
  emoji: string;
  purchasePrice: number;
  salePrice: number;
  baseDemand: number; // relative weight 1..10
  unlockStage: BusinessStage;
  color: string; // tailwind accent key
}

export interface StoreDefinition {
  id: string;
  name: string;
  district: string;
  description: string;
  unlockStage: BusinessStage;
  baseCapacity: number;
  dailyRent: number;
  baseCustomersPerDay: number;
  categoryDemandProfile: Partial<Record<ProductCategory, number>>;
}

export interface StoreState {
  id: string;
  name: string;
  district: string;
  description: string;
  unlocked: boolean;
  capacity: number;
  dailyRent: number;
  baseCustomersPerDay: number;
  categoryDemandProfile: Partial<Record<ProductCategory, number>>;
  /** productId -> current unit count (always >= 0) */
  inventory: Record<string, number>;
}

export interface GameTimestamp {
  day: number;
  hour: number;
  minute: number;
}

export interface TransactionRecord {
  id: string;
  timestamp: GameTimestamp;
  createdAtMs: number;
  storeId: string;
  storeName: string;
  type: TransactionType;
  productId: string | null;
  productName: string | null;
  quantity: number;
  unitPrice: number;
  totalAmount: number;
  balanceBefore: number;
  balanceAfter: number;
  stockBefore: number | null;
  stockAfter: number | null;
  triggerSource: TriggerSource;
  note: string;
}

export interface MissedSaleRecord {
  id: string;
  timestamp: GameTimestamp;
  storeId: string;
  storeName: string;
  productId: string;
  productName: string;
  requestedQty: number;
  fulfilledQty: number;
  missedQty: number;
  lostRevenue: number;
  triggerSource: TriggerSource;
}

export interface AutomationRule {
  id: string;
  name: string;
  enabled: boolean;
  storeId: string; // 'ALL' or specific storeId
  productId: string; // 'ALL' or specific productId
  threshold: number;
  orderQuantity: number;
  minCashReserve: number;
}

export type AutomationLogStatus =
  | 'EXECUTED'
  | 'SKIPPED_NO_FUNDS'
  | 'SKIPPED_RESERVE'
  | 'SKIPPED_CAPACITY';

export interface AutomationLogEntry {
  id: string;
  timestamp: GameTimestamp;
  ruleId: string;
  ruleName: string;
  storeId: string;
  storeName: string;
  productId: string;
  productName: string;
  status: AutomationLogStatus;
  orderedQuantity: number;
  totalCost: number;
  stockBefore: number;
  stockAfter: number;
  balanceBefore: number;
  balanceAfter: number;
  reason: string;
}

export interface AdaptationEntry {
  key: string; // `${storeId}:${productId}`
  storeId: string;
  productId: string;
  demandMultiplier: number; // clamped [0.5, 2.5]
  previousMultiplier: number;
  recentSalesQty: number;
  recentMissedQty: number;
  lastUpdatedDay: number;
  reason: string;
}

export interface AdaptationState {
  windowDays: number;
  learningRate: number; // 0.1 .. 0.5
  entries: Record<string, AdaptationEntry>;
}

export interface StageRequirement {
  stage: BusinessStage;
  title: string;
  subtitle: string;
  description: string;
  upgradeCost: number;
  minRevenue: number;
  minSalesCount: number;
  minNetProfit: number;
  unlocks: string[];
}

export type TimeSpeed = 0 | 1 | 3;

export interface SceneVisualEvent {
  id: string;
  kind: 'SALE' | 'MISSED' | 'DELIVERY' | 'AUTOMATION';
  storeId: string;
  productId?: string;
  productEmoji?: string;
  label: string;
  createdAt: number;
}

export interface ToastNotification {
  id: string;
  tone: 'success' | 'warning' | 'error' | 'info';
  title: string;
  description?: string;
  createdAt: number;
}

export interface GameStateSnapshot {
  schemaVersion: number;
  initialCapital: number;
  storeBalance: number;
  ownerPersonalWallet: number;
  stage: BusinessStage;
  currentTime: GameTimestamp;
  selectedStoreId: string; // specific storeId or 'ALL'
  stores: StoreState[];
  transactions: TransactionRecord[];
  missedSales: MissedSaleRecord[];
  automationRules: AutomationRule[];
  automationLogs: AutomationLogEntry[];
  adaptation: AdaptationState;
  nextSeq: number;
}

export interface ReconciliationProductCheck {
  productId: string;
  productName: string;
  purchasedQty: number;
  soldQty: number;
  expectedStock: number;
  actualStock: number;
  diff: number;
}

export interface ReconciliationReport {
  initialCapital: number;
  totalSalesRevenue: number;
  totalPurchaseCost: number;
  totalExpenses: number;
  totalUpgrades: number;
  totalOwnerWithdrawals: number;
  expectedStoreBalance: number;
  actualStoreBalance: number;
  balanceDiff: number;
  netBusinessProfit: number;
  totalPurchasedUnits: number;
  totalSoldUnits: number;
  expectedTotalStock: number;
  actualTotalStock: number;
  stockDiff: number;
  productChecks: ReconciliationProductCheck[];
  isBalanced: boolean;
}

export interface SimulationSummary {
  daysSimulated: number;
  salesCount: number;
  unitsSold: number;
  revenue: number;
  missedSalesCount: number;
  automationExecuted: number;
  automationSkipped: number;
  rentPaid: number;
  elapsedMs: number;
}

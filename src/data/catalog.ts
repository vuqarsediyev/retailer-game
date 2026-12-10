import type {
  AutomationRule,
  BusinessStage,
  ProductDefinition,
  StageRequirement,
  StoreDefinition,
} from '../types/game';

export const SCHEMA_VERSION = 1;
export const STARTING_CAPITAL = 18000;

export const PRODUCTS: ProductDefinition[] = [
  // Stage 1 — Уличный ларёк (5 товаров)
  {
    id: 'water',
    name: 'Вода 0.5л',
    category: 'Напитки',
    emoji: '💧',
    purchasePrice: 25,
    salePrice: 65,
    baseDemand: 9,
    unlockStage: 1,
    color: 'sky',
  },
  {
    id: 'coffee',
    name: 'Кофе с собой',
    category: 'Напитки',
    emoji: '☕',
    purchasePrice: 55,
    salePrice: 145,
    baseDemand: 8,
    unlockStage: 1,
    color: 'amber',
  },
  {
    id: 'snacks',
    name: 'Чипсы и снеки',
    category: 'Снеки',
    emoji: '🥨',
    purchasePrice: 45,
    salePrice: 110,
    baseDemand: 7,
    unlockStage: 1,
    color: 'orange',
  },
  {
    id: 'pastry',
    name: 'Свежая выпечка',
    category: 'Выпечка',
    emoji: '🥐',
    purchasePrice: 40,
    salePrice: 105,
    baseDemand: 7,
    unlockStage: 1,
    color: 'yellow',
  },
  {
    id: 'chocolate',
    name: 'Шоколадный батончик',
    category: 'Снеки',
    emoji: '🍫',
    purchasePrice: 35,
    salePrice: 85,
    baseDemand: 6,
    unlockStage: 1,
    color: 'rose',
  },

  // Stage 2 — Минимаркет у метро (+5 товаров, итого 10)
  {
    id: 'energy',
    name: 'Энергетик 0.45л',
    category: 'Напитки',
    emoji: '⚡',
    purchasePrice: 70,
    salePrice: 165,
    baseDemand: 6,
    unlockStage: 2,
    color: 'lime',
  },
  {
    id: 'sandwich',
    name: 'Сэндвич-ролл',
    category: 'Готовая еда',
    emoji: '🥪',
    purchasePrice: 110,
    salePrice: 245,
    baseDemand: 6,
    unlockStage: 2,
    color: 'emerald',
  },
  {
    id: 'milk',
    name: 'Молоко фермерское',
    category: 'Продукты',
    emoji: '🥛',
    purchasePrice: 65,
    salePrice: 135,
    baseDemand: 5,
    unlockStage: 2,
    color: 'cyan',
  },
  {
    id: 'fruit_box',
    name: 'Фруктовый микс',
    category: 'Продукты',
    emoji: '🍎',
    purchasePrice: 95,
    salePrice: 215,
    baseDemand: 5,
    unlockStage: 2,
    color: 'red',
  },
  {
    id: 'household',
    name: 'Набор хозтоваров',
    category: 'Хозтовары',
    emoji: '🧴',
    purchasePrice: 160,
    salePrice: 340,
    baseDemand: 4,
    unlockStage: 2,
    color: 'violet',
  },
];

export const PRODUCT_MAP: Record<string, ProductDefinition> = Object.fromEntries(
  PRODUCTS.map((p) => [p.id, p])
);

export const STORES: StoreDefinition[] = [
  {
    id: 'store_kiosk',
    name: 'Точка №1 «У дома»',
    district: 'Спальный район',
    description: 'Уютная точка с постоянными соседями. Отлично идут выпечка, вода и продукты.',
    unlockStage: 1,
    baseCapacity: 120,
    dailyRent: 350,
    baseCustomersPerDay: 14,
    categoryDemandProfile: {
      Выпечка: 1.25,
      Напитки: 1.1,
      Продукты: 1.2,
      Снеки: 1.0,
      'Готовая еда': 0.9,
      Хозтовары: 1.15,
    },
  },
  {
    id: 'store_metro',
    name: 'Филиал №2 «У метро»',
    district: 'Транспортный узел',
    description: 'Высокий трафик спешащих пассажиров. Пик спроса на кофе, напитки и сэндвичи.',
    unlockStage: 3,
    baseCapacity: 280,
    dailyRent: 850,
    baseCustomersPerDay: 24,
    categoryDemandProfile: {
      Напитки: 1.45,
      'Готовая еда': 1.4,
      Выпечка: 1.2,
      Снеки: 1.15,
      Продукты: 0.75,
      Хозтовары: 0.7,
    },
  },
  {
    id: 'store_business',
    name: 'Филиал №3 «Сити-Плаза»',
    district: 'Деловой центр',
    description: 'Офисные сотрудники с высоким средним чеком. Лидеры — кофе, готовая еда и фрукты.',
    unlockStage: 3,
    baseCapacity: 320,
    dailyRent: 1100,
    baseCustomersPerDay: 22,
    categoryDemandProfile: {
      'Готовая еда': 1.5,
      Напитки: 1.3,
      Продукты: 1.25,
      Хозтовары: 1.2,
      Снеки: 0.95,
      Выпечка: 1.1,
    },
  },
];

export const STAGE_REQUIREMENTS: Record<BusinessStage, StageRequirement> = {
  1: {
    stage: 1,
    title: 'Уличный ларёк «У дома»',
    subtitle: 'Этап 1 из 3 • Старт бизнеса',
    description:
      'Ваш первый торговый киоск. Изучите спрос, следите за остатками на полках и накопите капитал на расширение.',
    upgradeCost: 0,
    minRevenue: 0,
    minSalesCount: 0,
    minNetProfit: 0,
    unlocks: [
      '1 торговая точка (склад 120 ед.)',
      '5 базовых товаров повседневного спроса',
      'Ручные закупки и базовый учет Ledger',
    ],
  },
  2: {
    stage: 2,
    title: 'Минимаркет у метро',
    subtitle: 'Этап 2 из 3 • Масштабирование',
    description:
      'Переезд в просторный павильон с витринами, расширенным ассортиментом и умной системой автозакупок.',
    upgradeCost: 6000,
    minRevenue: 8000,
    minSalesCount: 30,
    minNetProfit: 1500,
    unlocks: [
      'Расширенный ассортимент (+5 дорогих категорий, всего 10 товаров)',
      'Увеличение вместимости склада до 260 ед.',
      'Разблокировка правил Автоматизации (Автозаказ)',
      'Рост потока покупателей (+60% трафика)',
    ],
  },
  3: {
    stage: 3,
    title: 'Торговая сеть (3 филиала)',
    subtitle: 'Этап 3 из 3 • Империя ритейла',
    description:
      'Полноценная сеть из 3 магазинов в разных районах города со сводной аналитикой и индивидуальным спросом.',
    upgradeCost: 16000,
    minRevenue: 30000,
    minSalesCount: 100,
    minNetProfit: 6000,
    unlocks: [
      'Открытие 2 новых филиалов («У метро» и «Сити-Плаза»)',
      'Управление каждым филиалом и сводный режим «Вся сеть»',
      'Разные профили спроса по районам города',
      'Склад главной точки расширен до 360 ед.',
    ],
  },
};

export const DEFAULT_AUTOMATION_RULES: AutomationRule[] = [
  {
    id: 'rule_default_drinks',
    name: 'Автозаказ напитков при низком остатке',
    enabled: true,
    storeId: 'ALL',
    productId: 'water',
    threshold: 8,
    orderQuantity: 20,
    minCashReserve: 1500,
  },
  {
    id: 'rule_default_coffee',
    name: 'Пополнение кофе-зоны',
    enabled: true,
    storeId: 'ALL',
    productId: 'coffee',
    threshold: 6,
    orderQuantity: 15,
    minCashReserve: 1500,
  },
  {
    id: 'rule_default_all',
    name: 'Страховочный автозаказ всех товаров',
    enabled: false,
    storeId: 'ALL',
    productId: 'ALL',
    threshold: 5,
    orderQuantity: 12,
    minCashReserve: 2500,
  },
];

export const STARTER_PURCHASES: Array<{ productId: string; quantity: number }> = [
  { productId: 'water', quantity: 22 },
  { productId: 'coffee', quantity: 14 },
  { productId: 'snacks', quantity: 14 },
  { productId: 'pastry', quantity: 14 },
  { productId: 'chocolate', quantity: 14 },
];

export function getUnlockedProducts(stage: BusinessStage): ProductDefinition[] {
  return PRODUCTS.filter((p) => p.unlockStage <= stage);
}

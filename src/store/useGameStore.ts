import {
  createContext,
  createElement,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { PRODUCT_MAP, SCHEMA_VERSION } from '../data/catalog';
import {
  resetDemandAdaptation,
  updateDemandAdaptation,
} from '../engine/adaptationEngine';
import { evaluateAutomationRules } from '../engine/automationEngine';
import {
  computeReconciliation,
  createInitialGameState,
  executeExpense,
  executeOwnerWithdrawal,
  executePurchase,
  executeStageUpgrade,
  getStageProgress,
  type StageProgressInfo,
} from '../engine/economyEngine';
import { simulateDays, simulateSingleCustomer } from '../engine/simulationEngine';
import type {
  AutomationRule,
  GameStateSnapshot,
  ReconciliationReport,
  SceneVisualEvent,
  SimulationSummary,
  TimeSpeed,
  ToastNotification,
} from '../types/game';

const STORAGE_KEY = 'retailer_tycoon_state_v1';

function isValidSnapshot(raw: unknown): raw is GameStateSnapshot {
  if (!raw || typeof raw !== 'object') return false;
  const obj = raw as Partial<GameStateSnapshot>;
  return (
    obj.schemaVersion === SCHEMA_VERSION &&
    typeof obj.storeBalance === 'number' &&
    typeof obj.initialCapital === 'number' &&
    typeof obj.ownerPersonalWallet === 'number' &&
    Array.isArray(obj.stores) &&
    Array.isArray(obj.transactions) &&
    Array.isArray(obj.automationRules) &&
    typeof obj.adaptation === 'object' &&
    obj.adaptation !== null
  );
}

function loadSavedState(): GameStateSnapshot {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return createInitialGameState();
    const parsed: unknown = JSON.parse(raw);
    if (isValidSnapshot(parsed)) {
      return parsed;
    }
  } catch {
    // Corrupted storage -> fresh state
  }
  return createInitialGameState();
}

export interface GameStoreValue {
  state: GameStateSnapshot;
  reconciliation: ReconciliationReport;
  stageProgress: StageProgressInfo;
  timeSpeed: TimeSpeed;
  setTimeSpeed: (speed: TimeSpeed) => void;
  toasts: ToastNotification[];
  dismissToast: (id: string) => void;
  sceneEvents: SceneVisualEvent[];
  lastSimSummary: SimulationSummary | null;
  setSelectedStoreId: (storeId: string) => void;
  purchaseProduct: (storeId: string, productId: string, quantity: number) => boolean;
  withdrawToOwner: (amount: number, note?: string) => boolean;
  upgradeStage: () => boolean;
  triggerSingleCustomer: (storeId?: string) => void;
  runSimulationDays: (days: number) => SimulationSummary;
  addAutomationRule: (rule: Omit<AutomationRule, 'id'>) => void;
  updateAutomationRule: (id: string, patch: Partial<Omit<AutomationRule, 'id'>>) => void;
  deleteAutomationRule: (id: string) => void;
  runAutomationNow: () => void;
  updateAdaptationConfig: (patch: { windowDays?: number; learningRate?: number }) => void;
  resetAdaptation: () => void;
  exportSaveJson: () => string;
  importSaveJson: (json: string) => { ok: boolean; error?: string };
  resetGame: () => void;
}

const GameStoreContext = createContext<GameStoreValue | null>(null);

export function GameStoreProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<GameStateSnapshot>(() => loadSavedState());
  const stateRef = useRef<GameStateSnapshot>(state);
  stateRef.current = state;
  const [timeSpeed, setTimeSpeed] = useState<TimeSpeed>(0);
  const [toasts, setToasts] = useState<ToastNotification[]>([]);
  const [sceneEvents, setSceneEvents] = useState<SceneVisualEvent[]>([]);
  const [lastSimSummary, setLastSimSummary] = useState<SimulationSummary | null>(null);

  const commitState = useCallback((next: GameStateSnapshot) => {
    stateRef.current = next;
    setState(next);
  }, []);

  // Persist to localStorage whenever state changes
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Storage quota exceeded - ignore gracefully
    }
  }, [state]);

  const pushToasts = useCallback((items: ToastNotification[]) => {
    if (items.length === 0) return;
    setToasts((prev) => [...items, ...prev].slice(0, 5));
  }, []);

  const pushToast = useCallback(
    (tone: ToastNotification['tone'], title: string, description?: string) => {
      pushToasts([
        {
          id: `t-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          tone,
          title,
          description,
          createdAt: Date.now(),
        },
      ]);
    },
    [pushToasts]
  );

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  // Auto-expire toasts after 4.5s
  useEffect(() => {
    if (toasts.length === 0) return;
    const timer = window.setTimeout(() => {
      const cutoff = Date.now() - 4500;
      setToasts((prev) => prev.filter((t) => t.createdAt > cutoff));
    }, 1500);
    return () => window.clearTimeout(timer);
  }, [toasts]);

  const pushSceneEvents = useCallback((events: SceneVisualEvent[]) => {
    if (events.length === 0) return;
    setSceneEvents((prev) => [...events, ...prev].slice(0, 10));
  }, []);

  // Auto-clean scene events after 2.6s
  useEffect(() => {
    if (sceneEvents.length === 0) return;
    const timer = window.setTimeout(() => {
      const cutoff = Date.now() - 2600;
      setSceneEvents((prev) => prev.filter((e) => e.createdAt > cutoff));
    }, 900);
    return () => window.clearTimeout(timer);
  }, [sceneEvents]);

  const setSelectedStoreId = useCallback(
    (storeId: string) => {
      commitState({ ...stateRef.current, selectedStoreId: storeId });
    },
    [commitState]
  );

  const purchaseProduct = useCallback(
    (storeId: string, productId: string, quantity: number): boolean => {
      const prev = stateRef.current;
      const res = executePurchase(prev, {
        storeId,
        productId,
        quantity,
        triggerSource: 'MANUAL',
      });
      if (!res.ok) {
        pushToast('error', 'Закупка отклонена', res.reason);
        return false;
      }
      commitState(res.state);
      const prod = PRODUCT_MAP[productId];
      pushToast(
        'success',
        `Закуплено: ${prod?.name ?? productId} (+${quantity} шт.)`,
        `Списано ${res.transaction.totalAmount.toLocaleString('ru-RU')} ₽`
      );
      pushSceneEvents([
        {
          id: `ev-deliv-${res.transaction.id}`,
          kind: 'DELIVERY',
          storeId,
          productId,
          productEmoji: prod?.emoji ?? '📦',
          label: `Поставка +${quantity} шт.`,
          createdAt: Date.now(),
        },
      ]);
      return true;
    },
    [commitState, pushToast, pushSceneEvents]
  );

  const withdrawToOwner = useCallback(
    (amount: number, note?: string): boolean => {
      const prev = stateRef.current;
      const res = executeOwnerWithdrawal(prev, amount, note);
      if (!res.ok) {
        pushToast('error', 'Вывод не выполнен', res.reason);
        return false;
      }
      commitState(res.state);
      pushToast(
        'success',
        `Выведено ${res.transaction.totalAmount.toLocaleString('ru-RU')} ₽`,
        'Средства зачислены в личный кошелек. Чистая прибыль бизнеса не уменьшилась.'
      );
      return true;
    },
    [commitState, pushToast]
  );

  const upgradeStage = useCallback((): boolean => {
    const prev = stateRef.current;
    const res = executeStageUpgrade(prev);
    if (!res.ok) {
      pushToast('warning', 'Апгрейд недоступен', res.reason);
      return false;
    }
    commitState(res.state);
    pushToast(
      'success',
      `Поздравляем! Открыт этап ${res.newStage}`,
      res.newStage === 2
        ? 'Доступны 10 товаров, расширенный склад и Автоматизация закупок!'
        : 'Открыта торговая сеть из 3 филиалов в разных районах!'
    );
    return true;
  }, [commitState, pushToast]);

  const triggerSingleCustomer = useCallback(
    (storeId?: string) => {
      const prev = stateRef.current;
      const targetId =
        storeId ?? (prev.selectedStoreId !== 'ALL' ? prev.selectedStoreId : undefined);
      const res = simulateSingleCustomer(prev, {
        storeId: targetId,
        triggerSource: 'CUSTOMER',
        emitToasts: true,
      });
      commitState(res.state);
      pushSceneEvents(res.visualEvents);
      pushToasts(res.toasts);
    },
    [commitState, pushSceneEvents, pushToasts]
  );

  const runSimulationDays = useCallback(
    (days: number): SimulationSummary => {
      const prev = stateRef.current;
      const res = simulateDays(prev, days);
      commitState(res.state);
      setLastSimSummary(res.summary);
      pushToast(
        'info',
        `Симуляция ${days} дн. завершена за ${res.summary.elapsedMs} мс`,
        `Продаж: ${res.summary.salesCount} • Выручка: ${res.summary.revenue.toLocaleString('ru-RU')} ₽ • Автозаказов: ${res.summary.automationExecuted}`
      );
      return res.summary;
    },
    [commitState, pushToast]
  );

  const addAutomationRule = useCallback(
    (rule: Omit<AutomationRule, 'id'>) => {
      const prev = stateRef.current;
      commitState({
        ...prev,
        automationRules: [
          {
            ...rule,
            id: `rule-${Date.now()}-${prev.nextSeq}`,
          },
          ...prev.automationRules,
        ],
        nextSeq: prev.nextSeq + 1,
      });
      pushToast('success', 'Правило автоматизации добавлено', rule.name);
    },
    [commitState, pushToast]
  );

  const updateAutomationRule = useCallback(
    (id: string, patch: Partial<Omit<AutomationRule, 'id'>>) => {
      const prev = stateRef.current;
      commitState({
        ...prev,
        automationRules: prev.automationRules.map((r) =>
          r.id === id ? { ...r, ...patch } : r
        ),
      });
    },
    [commitState]
  );

  const deleteAutomationRule = useCallback(
    (id: string) => {
      const prev = stateRef.current;
      commitState({
        ...prev,
        automationRules: prev.automationRules.filter((r) => r.id !== id),
      });
      pushToast('info', 'Правило удалено');
    },
    [commitState, pushToast]
  );

  const runAutomationNow = useCallback(() => {
    const prev = stateRef.current;
    if (prev.stage < 2) {
      pushToast(
        'warning',
        'Автоматизация закрыта',
        'Откройте Этап 2 «Минимаркет», чтобы активировать автозаказы.'
      );
      return;
    }
    const res = evaluateAutomationRules(prev, { emitToasts: true });
    commitState(res.state);
    pushToasts(res.toasts);
    if (res.executedCount === 0 && res.skippedCount === 0) {
      pushToast('info', 'Проверка правил завершена', 'Все остатки выше пороговых значений.');
    } else if (res.executedCount > 0) {
      pushSceneEvents([
        {
          id: `ev-auto-now-${Date.now()}`,
          kind: 'DELIVERY',
          storeId: prev.selectedStoreId === 'ALL' ? 'store_kiosk' : prev.selectedStoreId,
          label: `Автозаказ выполнен (${res.executedCount})`,
          createdAt: Date.now(),
        },
      ]);
    }
  }, [commitState, pushToast, pushToasts, pushSceneEvents]);

  const updateAdaptationConfig = useCallback(
    (patch: { windowDays?: number; learningRate?: number }) => {
      const prev = stateRef.current;
      commitState({
        ...prev,
        adaptation: {
          ...prev.adaptation,
          windowDays: patch.windowDays ?? prev.adaptation.windowDays,
          learningRate: patch.learningRate ?? prev.adaptation.learningRate,
        },
      });
    },
    [commitState]
  );

  const resetAdaptation = useCallback(() => {
    commitState(resetDemandAdaptation(stateRef.current));
    pushToast('info', 'Адаптация спроса сброшена', 'Все множители возвращены к базовым 1.00x.');
  }, [commitState, pushToast]);

  const exportSaveJson = useCallback((): string => {
    return JSON.stringify(stateRef.current, null, 2);
  }, []);

  const importSaveJson = useCallback(
    (json: string): { ok: boolean; error?: string } => {
      try {
        const parsed: unknown = JSON.parse(json);
        if (!isValidSnapshot(parsed)) {
          return { ok: false, error: 'Некорректный формат или несовместимая версия сохранения.' };
        }
        commitState(parsed);
        setTimeSpeed(0);
        pushToast('success', 'Сохранение загружено', `Восстановлен День ${parsed.currentTime.day}.`);
        return { ok: true };
      } catch {
        return { ok: false, error: 'Ошибка разбора JSON.' };
      }
    },
    [commitState, pushToast]
  );

  const resetGame = useCallback(() => {
    const fresh = createInitialGameState();
    commitState(fresh);
    setTimeSpeed(0);
    setLastSimSummary(null);
    setSceneEvents([]);
    pushToast('info', 'Игра сброшена', 'Начинаем заново с чистого листа и капиталом 15 000 ₽.');
  }, [commitState, pushToast]);

  // Live time loop (1x or 3x)
  const tickCountRef = useRef(0);
  useEffect(() => {
    if (timeSpeed === 0) return;
    const intervalMs = timeSpeed === 3 ? 650 : 1900;
    const timer = window.setInterval(() => {
      tickCountRef.current += 1;
      const prev = stateRef.current;
      if (prev.currentTime.hour >= 21 && prev.currentTime.minute >= 35) {
        let next = {
          ...prev,
          currentTime: { day: prev.currentTime.day, hour: 22, minute: 0 },
        };
        for (const store of next.stores) {
          if (!store.unlocked) continue;
          next = executeExpense(next, {
            storeId: store.id,
            amount: store.dailyRent,
            note: `Аренда и содержание «${store.name}» за день ${next.currentTime.day}`,
            triggerSource: 'SYSTEM',
          }).state;
        }
        next = updateDemandAdaptation(next);
        commitState({
          ...next,
          currentTime: { day: next.currentTime.day + 1, hour: 8, minute: 0 },
        });
        return;
      }

      const res = simulateSingleCustomer(prev, {
        triggerSource: 'CUSTOMER',
        emitToasts: timeSpeed === 1,
      });
      commitState(res.state);
      pushSceneEvents(res.visualEvents);
      if (res.toasts.length > 0) {
        pushToasts(res.toasts);
      }
    }, intervalMs);

    return () => window.clearInterval(timer);
  }, [timeSpeed, commitState, pushSceneEvents, pushToasts]);

  const reconciliation = useMemo(() => computeReconciliation(state), [state]);
  const stageProgress = useMemo(() => getStageProgress(state), [state]);

  const value: GameStoreValue = useMemo(
    () => ({
      state,
      reconciliation,
      stageProgress,
      timeSpeed,
      setTimeSpeed,
      toasts,
      dismissToast,
      sceneEvents,
      lastSimSummary,
      setSelectedStoreId,
      purchaseProduct,
      withdrawToOwner,
      upgradeStage,
      triggerSingleCustomer,
      runSimulationDays,
      addAutomationRule,
      updateAutomationRule,
      deleteAutomationRule,
      runAutomationNow,
      updateAdaptationConfig,
      resetAdaptation,
      exportSaveJson,
      importSaveJson,
      resetGame,
    }),
    [
      state,
      reconciliation,
      stageProgress,
      timeSpeed,
      toasts,
      dismissToast,
      sceneEvents,
      lastSimSummary,
      setSelectedStoreId,
      purchaseProduct,
      withdrawToOwner,
      upgradeStage,
      triggerSingleCustomer,
      runSimulationDays,
      addAutomationRule,
      updateAutomationRule,
      deleteAutomationRule,
      runAutomationNow,
      updateAdaptationConfig,
      resetAdaptation,
      exportSaveJson,
      importSaveJson,
      resetGame,
    ]
  );

  return createElement(GameStoreContext.Provider, { value }, children);
}

export function useGameStore(): GameStoreValue {
  const ctx = useContext(GameStoreContext);
  if (!ctx) {
    throw new Error('useGameStore must be used within GameStoreProvider');
  }
  return ctx;
}

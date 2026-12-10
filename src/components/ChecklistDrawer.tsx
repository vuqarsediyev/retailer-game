import { CheckCircle2, Circle, ClipboardCheck, X } from 'lucide-react';
import { useState } from 'react';
import { useGameStore } from '../store/useGameStore';

export type AppTab = 'overview' | 'products' | 'ledger' | 'automation' | 'roadmap';

export function ChecklistDrawer({ onNavigate }: { onNavigate: (tab: AppTab) => void }) {
  const { state, reconciliation, triggerSingleCustomer, runSimulationDays } = useGameStore();
  const [open, setOpen] = useState(false);

  const hasManualPurchase = state.transactions.some(
    (t) => t.type === 'PURCHASE' && t.triggerSource === 'MANUAL'
  );
  const hasSale = state.transactions.some((t) => t.type === 'SALE');
  const hasWithdrawal = state.transactions.some((t) => t.type === 'OWNER_WITHDRAWAL');
  const hasSimulatedWeek = state.currentTime.day >= 8;
  const hasAutomation = state.automationLogs.some((l) => l.status === 'EXECUTED');
  const hasAdaptedDemand = Object.values(state.adaptation.entries).some(
    (e) => Math.abs(e.demandMultiplier - 1) >= 0.03
  );

  const items = [
    {
      id: 'purchase',
      label: 'Ручная закупка товара на склад',
      done: hasManualPurchase,
      actionLabel: 'К товарам',
      action: () => onNavigate('products'),
    },
    {
      id: 'sale',
      label: 'Продажа покупателю (без ухода в минус)',
      done: hasSale,
      actionLabel: '+1 клиент',
      action: () => triggerSingleCustomer(),
    },
    {
      id: 'withdraw',
      label: 'Вывод дивидендов в личный кошелек',
      done: hasWithdrawal,
      actionLabel: 'В шапке ↑',
      action: () => onNavigate('overview'),
    },
    {
      id: 'sim7',
      label: 'Симуляция 7+ дней (поток операций)',
      done: hasSimulatedWeek,
      actionLabel: '+7 дней',
      action: () => runSimulationDays(7),
    },
    {
      id: 'auto',
      label: 'Этап 2 и срабатывание Автозаказа',
      done: hasAutomation,
      actionLabel: 'Открыть',
      action: () => onNavigate(state.stage < 2 ? 'roadmap' : 'automation'),
    },
    {
      id: 'adapt',
      label: 'Адаптация спроса (EWMA ≠ 1.00x)',
      done: hasAdaptedDemand,
      actionLabel: 'Смотреть',
      action: () => onNavigate('automation'),
    },
    {
      id: 'audit',
      label: 'Сверка баланса и склада (0.00 ₽)',
      done: reconciliation.isBalanced,
      actionLabel: 'Сверка',
      action: () => onNavigate('roadmap'),
    },
  ];

  const completedCount = items.filter((i) => i.done).length;

  return (
    <div className="fixed right-4 bottom-4 z-40">
      {!open ? (
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="inline-flex items-center gap-2 rounded-full border border-emerald-500/40 bg-slate-900/95 px-4 py-2.5 text-xs font-bold text-white shadow-2xl shadow-emerald-950/50 backdrop-blur transition hover:border-emerald-400 hover:bg-slate-800"
        >
          <ClipboardCheck className="h-4 w-4 text-emerald-400" />
          <span>Чек-лист проверки</span>
          <span className="rounded-full bg-emerald-500/20 px-2 py-0.5 text-[11px] text-emerald-300 tabular-nums">
            {completedCount}/{items.length}
          </span>
        </button>
      ) : (
        <div className="w-80 rounded-2xl border border-slate-700 bg-slate-900/95 p-4 shadow-2xl backdrop-blur sm:w-96">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <ClipboardCheck className="h-4 w-4 text-emerald-400" />
              <h4 className="text-xs font-bold text-white">
                Интерактивный чек-лист ({completedCount}/{items.length})
              </h4>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="rounded-lg p-1 text-slate-400 hover:bg-slate-800 hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="mt-3 space-y-2">
            {items.map((item) => (
              <div
                key={item.id}
                className="flex items-center justify-between gap-2 rounded-xl border border-slate-800 bg-slate-950/75 px-3 py-2 text-xs"
              >
                <div className="flex items-center gap-2">
                  {item.done ? (
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
                  ) : (
                    <Circle className="h-4 w-4 shrink-0 text-slate-600" />
                  )}
                  <span className={item.done ? 'text-slate-300 line-through decoration-emerald-500/50' : 'text-slate-200'}>
                    {item.label}
                  </span>
                </div>
                {!item.done && (
                  <button
                    type="button"
                    onClick={item.action}
                    className="shrink-0 rounded-md bg-slate-800 px-2 py-1 text-[10px] font-semibold text-emerald-300 hover:bg-slate-700"
                  >
                    {item.actionLabel}
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

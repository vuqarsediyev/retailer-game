import {
  AlertCircle,
  ArrowRight,
  BarChart3,
  Bot,
  Sparkles,
  Store,
} from 'lucide-react';
import { useMemo } from 'react';
import { STAGE_REQUIREMENTS } from '../data/catalog';
import { formatTime, getStoreTotalStock, roundMoney } from '../engine/economyEngine';
import { useGameStore } from '../store/useGameStore';
import type { AppTab } from './ChecklistDrawer';

export function OverviewSummaryCards({ onNavigate }: { onNavigate: (tab: AppTab) => void }) {
  const { state, stageProgress, upgradeStage } = useGameStore();

  const branchMetrics = useMemo(() => {
    const unlocked = state.stores.filter((s) => s.unlocked);
    return unlocked.map((store) => {
      let rev = 0;
      let sales = 0;
      let missed = 0;
      for (const tx of state.transactions) {
        if (tx.storeId === store.id && tx.type === 'SALE') {
          rev = roundMoney(rev + tx.totalAmount);
          sales += 1;
        }
      }
      for (const ms of state.missedSales) {
        if (ms.storeId === store.id) {
          missed += ms.missedQty;
        }
      }
      return {
        store,
        rev,
        sales,
        missed,
        stock: getStoreTotalStock(store),
      };
    });
  }, [state.stores, state.transactions, state.missedSales]);

  const totalLostRevenue = useMemo(
    () => state.missedSales.reduce((acc, m) => roundMoney(acc + m.lostRevenue), 0),
    [state.missedSales]
  );

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
      {/* Next Stage Roadmap Mini-Card */}
      <div className="rounded-2xl border border-slate-800 bg-slate-900/85 p-4 text-xs">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 font-bold text-white">
            <Sparkles className="h-4 w-4 text-indigo-400" />
            <span>Прогресс развития</span>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('roadmap')}
            className="inline-flex items-center gap-1 text-[11px] font-semibold text-indigo-300 hover:text-indigo-200"
          >
            Дорожная карта <ArrowRight className="h-3 w-3" />
          </button>
        </div>

        {stageProgress.nextStage ? (
          <div className="mt-3 space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-slate-300">
                Цель: <strong>{STAGE_REQUIREMENTS[stageProgress.nextStage].title}</strong>
              </span>
              <span className="font-bold text-emerald-400 tabular-nums">
                {stageProgress.overallPercent}%
              </span>
            </div>
            <div className="h-2 w-full overflow-hidden rounded-full bg-slate-800">
              <div
                className="h-full rounded-full bg-gradient-to-r from-indigo-500 to-emerald-400 transition-all duration-300"
                style={{ width: `${stageProgress.overallPercent}%` }}
              />
            </div>
            <div className="grid grid-cols-2 gap-1.5 text-[11px] text-slate-400 tabular-nums">
              <div>
                Выручка: <strong className="text-slate-200">{stageProgress.revenue.current.toLocaleString('ru-RU')}</strong> /{' '}
                {stageProgress.revenue.required.toLocaleString('ru-RU')} ₽
              </div>
              <div>
                Продажи: <strong className="text-slate-200">{stageProgress.salesCount.current}</strong> /{' '}
                {stageProgress.salesCount.required}
              </div>
            </div>
            {stageProgress.canUpgrade && (
              <button
                type="button"
                onClick={upgradeStage}
                className="mt-1 w-full rounded-xl bg-emerald-500 py-2 text-xs font-bold text-slate-950 hover:bg-emerald-400"
              >
                Перейти на Этап {stageProgress.nextStage}!
              </button>
            )}
          </div>
        ) : (
          <div className="mt-3 rounded-xl border border-indigo-500/30 bg-indigo-950/30 p-3 text-indigo-200">
            Максимальный этап достигнут! Управляйте сетью из 3 филиалов, оптимизируйте автозаказы и
            увеличивайте дивиденды.
          </div>
        )}
      </div>

      {/* Store & Missed Demand Analytics */}
      <div className="rounded-2xl border border-slate-800 bg-slate-900/85 p-4 text-xs">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 font-bold text-white">
            <BarChart3 className="h-4 w-4 text-emerald-400" />
            <span>Аналитика по точкам</span>
          </div>
          {state.missedSales.length > 0 && (
            <span className="inline-flex items-center gap-1 rounded-full bg-rose-500/15 px-2 py-0.5 text-[10px] font-semibold text-rose-300">
              <AlertCircle className="h-3 w-3" />
              Упущено: {totalLostRevenue.toLocaleString('ru-RU')} ₽
            </span>
          )}
        </div>

        <div className="mt-3 space-y-2">
          {branchMetrics.map(({ store, rev, sales, missed, stock }) => (
            <div
              key={store.id}
              className="flex items-center justify-between rounded-xl border border-slate-800 bg-slate-950/70 px-3 py-2"
            >
              <div className="min-w-0">
                <div className="flex items-center gap-1.5 font-semibold text-slate-200">
                  <Store className="h-3.5 w-3.5 text-emerald-400" />
                  <span className="truncate">{store.name}</span>
                </div>
                <div className="text-[11px] text-slate-400">
                  Склад {stock}/{store.capacity} • Продаж: {sales}
                  {missed > 0 ? ` • Дефицит: ${missed} шт.` : ''}
                </div>
              </div>
              <div className="text-right font-bold text-emerald-400 tabular-nums">
                {rev.toLocaleString('ru-RU')} ₽
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Recent Operations Feed */}
      <div className="rounded-2xl border border-slate-800 bg-slate-900/85 p-4 text-xs">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 font-bold text-white">
            <Bot className="h-4 w-4 text-sky-400" />
            <span>Последние операции</span>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('ledger')}
            className="inline-flex items-center gap-1 text-[11px] font-semibold text-sky-300 hover:text-sky-200"
          >
            Весь журнал ({state.transactions.length}) <ArrowRight className="h-3 w-3" />
          </button>
        </div>

        <div className="mt-3 space-y-1.5">
          {state.transactions.slice(0, 5).map((tx) => (
            <div
              key={tx.id}
              className="flex items-center justify-between gap-2 rounded-lg bg-slate-950/70 px-2.5 py-1.5"
            >
              <div className="min-w-0">
                <div className="truncate font-medium text-slate-200">
                  {tx.productName ? `${tx.productName} ×${tx.quantity}` : tx.note}
                </div>
                <div className="text-[10px] text-slate-500">
                  {formatTime(tx.timestamp)} • {tx.storeName}
                </div>
              </div>
              <span
                className={`shrink-0 font-bold tabular-nums ${
                  tx.type === 'SALE' ? 'text-emerald-400' : 'text-rose-300'
                }`}
              >
                {tx.type === 'SALE' ? '+' : '−'}
                {tx.totalAmount.toLocaleString('ru-RU')} ₽
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

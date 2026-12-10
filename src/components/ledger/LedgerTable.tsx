import {
  ChevronLeft,
  ChevronRight,
  Filter,
  Search,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { formatTime } from '../../engine/economyEngine';
import { useGameStore } from '../../store/useGameStore';
import type { TransactionType, TriggerSource } from '../../types/game';

const TYPE_LABELS: Record<TransactionType, { label: string; badge: string; sign: '+' | '−' }> = {
  SALE: {
    label: 'Продажа',
    badge: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
    sign: '+',
  },
  PURCHASE: {
    label: 'Закупка',
    badge: 'bg-sky-500/15 text-sky-300 border-sky-500/30',
    sign: '−',
  },
  EXPENSE: {
    label: 'Расходы',
    badge: 'bg-rose-500/15 text-rose-300 border-rose-500/30',
    sign: '−',
  },
  OWNER_WITHDRAWAL: {
    label: 'Вывод игроку',
    badge: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
    sign: '−',
  },
  UPGRADE: {
    label: 'Апгрейд',
    badge: 'bg-violet-500/15 text-violet-300 border-violet-500/30',
    sign: '−',
  },
};

const SOURCE_LABELS: Record<TriggerSource, string> = {
  MANUAL: 'Вручную',
  CUSTOMER: 'Покупатель',
  AUTOMATION: 'Автозаказ',
  SIMULATION: 'Симуляция',
  SYSTEM: 'Система',
};

export function LedgerTable() {
  const { state } = useGameStore();

  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState<TransactionType | 'ALL'>('ALL');
  const [sourceFilter, setSourceFilter] = useState<TriggerSource | 'ALL'>('ALL');
  const [storeFilter, setStoreFilter] = useState<string>('ALL');
  const [pageSize, setPageSize] = useState<number>(25);
  const [page, setPage] = useState<number>(1);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return state.transactions.filter((tx) => {
      if (typeFilter !== 'ALL' && tx.type !== typeFilter) return false;
      if (sourceFilter !== 'ALL' && tx.triggerSource !== sourceFilter) return false;
      if (storeFilter !== 'ALL' && tx.storeId !== storeFilter) return false;
      if (q) {
        const hay = `${tx.id} ${tx.productName ?? ''} ${tx.storeName} ${tx.note}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [state.transactions, search, typeFilter, sourceFilter, storeFilter]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const pageItems = useMemo(() => {
    const start = (safePage - 1) * pageSize;
    return filtered.slice(start, start + pageSize);
  }, [filtered, safePage, pageSize]);

  return (
    <div className="space-y-4">
      {/* Filter Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2.5 rounded-2xl border border-slate-800 bg-slate-900/80 p-4">
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-500" />
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Поиск по ID, товару, комментарию..."
              className="w-56 rounded-lg border border-slate-700 bg-slate-950 py-1.5 pr-3 pl-9 text-xs text-white placeholder-slate-500 focus:border-emerald-500 focus:outline-none sm:w-64"
            />
          </div>

          <div className="inline-flex items-center gap-1.5 text-xs text-slate-400">
            <Filter className="h-3.5 w-3.5" />
          </div>

          <select
            value={typeFilter}
            onChange={(e) => {
              setTypeFilter(e.target.value as TransactionType | 'ALL');
              setPage(1);
            }}
            className="rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-xs text-slate-200 focus:border-emerald-500 focus:outline-none"
          >
            <option value="ALL">Все типы операций</option>
            <option value="SALE">Продажа (SALE)</option>
            <option value="PURCHASE">Закупка (PURCHASE)</option>
            <option value="EXPENSE">Расходы (EXPENSE)</option>
            <option value="OWNER_WITHDRAWAL">Вывод игроку</option>
            <option value="UPGRADE">Апгрейд этапа</option>
          </select>

          <select
            value={sourceFilter}
            onChange={(e) => {
              setSourceFilter(e.target.value as TriggerSource | 'ALL');
              setPage(1);
            }}
            className="rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-xs text-slate-200 focus:border-emerald-500 focus:outline-none"
          >
            <option value="ALL">Все источники</option>
            <option value="MANUAL">Вручную</option>
            <option value="CUSTOMER">Покупатель</option>
            <option value="AUTOMATION">Автозаказ</option>
            <option value="SIMULATION">Симуляция</option>
            <option value="SYSTEM">Система</option>
          </select>

          <select
            value={storeFilter}
            onChange={(e) => {
              setStoreFilter(e.target.value);
              setPage(1);
            }}
            className="rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-xs text-slate-200 focus:border-emerald-500 focus:outline-none"
          >
            <option value="ALL">Все точки</option>
            {state.stores
              .filter((s) => s.unlocked)
              .map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            <option value="treasury">Казначейство сети</option>
          </select>
        </div>

        <div className="flex items-center gap-2 text-xs text-slate-400">
          <span>
            Найдено: <strong className="text-white tabular-nums">{filtered.length}</strong> из{' '}
            {state.transactions.length}
          </span>
          <select
            value={pageSize}
            onChange={(e) => {
              setPageSize(Number(e.target.value));
              setPage(1);
            }}
            className="rounded-lg border border-slate-700 bg-slate-950 px-2 py-1 text-xs text-slate-200"
          >
            <option value={25}>25 / стр.</option>
            <option value={50}>50 / стр.</option>
            <option value={100}>100 / стр.</option>
          </select>
        </div>
      </div>

      {/* Desktop Ledger Table */}
      <div className="hidden overflow-hidden rounded-2xl border border-slate-800 bg-slate-900/80 lg:block">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-800 bg-slate-950/70 text-[11px] uppercase tracking-wider text-slate-400">
              <tr>
                <th className="px-3.5 py-3">ID / Время</th>
                <th className="px-3 py-3">Точка</th>
                <th className="px-3 py-3">Операция</th>
                <th className="px-3 py-3">Товар / Детали</th>
                <th className="px-3 py-3 text-right">Сумма</th>
                <th className="px-3 py-3 text-right">Баланс (до → после)</th>
                <th className="px-3 py-3 text-right">Остаток</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {pageItems.map((tx) => {
                const meta = TYPE_LABELS[tx.type];
                return (
                  <tr key={tx.id} className="hover:bg-slate-800/35">
                    <td className="px-3.5 py-2.5 whitespace-nowrap">
                      <div className="font-mono text-[11px] text-slate-300">{tx.id}</div>
                      <div className="text-[11px] text-slate-500">{formatTime(tx.timestamp)}</div>
                    </td>
                    <td className="px-3 py-2.5">
                      <div className="font-medium text-slate-200">{tx.storeName}</div>
                      <div className="text-[10px] text-slate-500">
                        {SOURCE_LABELS[tx.triggerSource]}
                      </div>
                    </td>
                    <td className="px-3 py-2.5 whitespace-nowrap">
                      <span
                        className={`inline-flex rounded-md border px-2 py-0.5 text-[11px] font-semibold ${meta.badge}`}
                      >
                        {meta.label}
                      </span>
                    </td>
                    <td className="max-w-xs px-3 py-2.5">
                      {tx.productName ? (
                        <div className="font-medium text-white">
                          {tx.productName}{' '}
                          <span className="text-slate-400">
                            × {tx.quantity} шт. ({tx.unitPrice} ₽)
                          </span>
                        </div>
                      ) : null}
                      <div className="truncate text-[11px] text-slate-400" title={tx.note}>
                        {tx.note}
                      </div>
                    </td>
                    <td className="px-3 py-2.5 text-right font-bold whitespace-nowrap tabular-nums">
                      <span className={meta.sign === '+' ? 'text-emerald-400' : 'text-rose-300'}>
                        {meta.sign}
                        {tx.totalAmount.toLocaleString('ru-RU')} ₽
                      </span>
                    </td>
                    <td className="px-3 py-2.5 text-right text-[11px] whitespace-nowrap text-slate-300 tabular-nums">
                      {tx.balanceBefore.toLocaleString('ru-RU')} →{' '}
                      <strong className="text-white">
                        {tx.balanceAfter.toLocaleString('ru-RU')} ₽
                      </strong>
                    </td>
                    <td className="px-3 py-2.5 text-right text-[11px] whitespace-nowrap text-slate-400 tabular-nums">
                      {tx.stockBefore !== null && tx.stockAfter !== null ? (
                        <span>
                          {tx.stockBefore} → <strong className="text-slate-200">{tx.stockAfter}</strong>
                        </span>
                      ) : (
                        '—'
                      )}
                    </td>
                  </tr>
                );
              })}
              {pageItems.length === 0 && (
                <tr>
                  <td colSpan={7} className="px-4 py-10 text-center text-slate-400">
                    Записей по заданным фильтрам нет.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Mobile / Tablet Compact Cards */}
      <div className="space-y-2 lg:hidden">
        {pageItems.map((tx) => {
          const meta = TYPE_LABELS[tx.type];
          return (
            <div key={tx.id} className="rounded-xl border border-slate-800 bg-slate-900/90 p-3 text-xs">
              <div className="flex items-center justify-between gap-2">
                <span className={`rounded-md border px-2 py-0.5 text-[11px] font-semibold ${meta.badge}`}>
                  {meta.label}
                </span>
                <span className={`font-bold tabular-nums ${meta.sign === '+' ? 'text-emerald-400' : 'text-rose-300'}`}>
                  {meta.sign}
                  {tx.totalAmount.toLocaleString('ru-RU')} ₽
                </span>
              </div>
              <div className="mt-1.5 font-medium text-white">
                {tx.productName ? `${tx.productName} × ${tx.quantity} шт.` : tx.note}
              </div>
              <div className="mt-1 flex flex-wrap justify-between gap-1 text-[11px] text-slate-400">
                <span>
                  {tx.storeName} • {SOURCE_LABELS[tx.triggerSource]}
                </span>
                <span className="tabular-nums">
                  {formatTime(tx.timestamp)} • {tx.balanceBefore.toLocaleString('ru-RU')} →{' '}
                  {tx.balanceAfter.toLocaleString('ru-RU')} ₽
                </span>
              </div>
            </div>
          );
        })}
      </div>

      {/* Pagination Bar */}
      <div className="flex items-center justify-between rounded-xl border border-slate-800 bg-slate-900/80 px-4 py-2.5 text-xs text-slate-300">
        <span>
          Страница <strong>{safePage}</strong> из <strong>{totalPages}</strong>
        </span>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            disabled={safePage <= 1}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-800 px-2.5 py-1 hover:bg-slate-700 disabled:opacity-40"
          >
            <ChevronLeft className="h-3.5 w-3.5" /> Назад
          </button>
          <button
            type="button"
            disabled={safePage >= totalPages}
            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-800 px-2.5 py-1 hover:bg-slate-700 disabled:opacity-40"
          >
            Вперед <ChevronRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}

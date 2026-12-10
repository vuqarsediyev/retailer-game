import {
  ArrowUpRight,
  Calendar,
  CheckCircle2,
  Coins,
  TrendingUp,
  Wallet,
  AlertTriangle,
  X,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { STAGE_REQUIREMENTS } from '../data/catalog';
import { formatTime, roundMoney } from '../engine/economyEngine';
import { useGameStore } from '../store/useGameStore';

type PeriodFilter = 'ALL' | '7D' | 'TODAY';

export function TopBar({ onOpenAudit }: { onOpenAudit: () => void }) {
  const { state, reconciliation, withdrawToOwner } = useGameStore();
  const [period, setPeriod] = useState<PeriodFilter>('ALL');
  const [withdrawOpen, setWithdrawOpen] = useState(false);
  const [withdrawAmount, setWithdrawAmount] = useState('1000');
  const [withdrawNote, setWithdrawNote] = useState('');

  const periodStats = useMemo(() => {
    const currentDay = state.currentTime.day;
    const minDay = period === 'TODAY' ? currentDay : period === '7D' ? Math.max(1, currentDay - 6) : 1;

    let revenue = 0;
    let purchases = 0;
    let expenses = 0;
    let upgrades = 0;

    for (const tx of state.transactions) {
      if (tx.timestamp.day < minDay) break;
      if (tx.type === 'SALE') revenue = roundMoney(revenue + tx.totalAmount);
      else if (tx.type === 'PURCHASE') purchases = roundMoney(purchases + tx.totalAmount);
      else if (tx.type === 'EXPENSE') expenses = roundMoney(expenses + tx.totalAmount);
      else if (tx.type === 'UPGRADE') upgrades = roundMoney(upgrades + tx.totalAmount);
    }

    const totalCosts = roundMoney(purchases + expenses + upgrades);
    const netProfit = roundMoney(revenue - totalCosts);
    return { revenue, totalCosts, netProfit };
  }, [state.transactions, state.currentTime.day, period]);

  const stageInfo = STAGE_REQUIREMENTS[state.stage];

  const handleWithdrawSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const numeric = Number(withdrawAmount);
    if (withdrawToOwner(numeric, withdrawNote)) {
      setWithdrawOpen(false);
      setWithdrawNote('');
    }
  };

  return (
    <>
      <header className="sticky top-0 z-30 border-b border-slate-800/90 bg-slate-950/90 backdrop-blur-md">
        <div className="mx-auto max-w-7xl px-4 py-3">
          {/* Top row: Brand + Clock + Audit badge */}
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3">
            <div className="flex items-center gap-3">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-400 to-teal-600 text-slate-950 shadow-lg shadow-emerald-500/20">
                <TrendingUp className="h-5 w-5" />
              </div>
              <div>
                <h1 className="text-base font-bold tracking-tight text-white sm:text-lg">
                  От ларька до торговой сети
                </h1>
                <p className="text-xs text-slate-400">{stageInfo.subtitle}</p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="inline-flex items-center gap-1.5 rounded-lg border border-slate-800 bg-slate-900 px-3 py-1.5 text-xs font-medium text-slate-200 tabular-nums">
                <Calendar className="h-3.5 w-3.5 text-emerald-400" />
                {formatTime(state.currentTime)}
              </div>

              <button
                type="button"
                onClick={onOpenAudit}
                className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition ${
                  reconciliation.isBalanced
                    ? 'border-emerald-500/40 bg-emerald-950/60 text-emerald-300 hover:bg-emerald-900/60'
                    : 'border-rose-500/50 bg-rose-950/60 text-rose-300'
                }`}
              >
                {reconciliation.isBalanced ? (
                  <>
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    Баланс сошелся ✓
                  </>
                ) : (
                  <>
                    <AlertTriangle className="h-3.5 w-3.5" />
                    Расхождение!
                  </>
                )}
              </button>
            </div>
          </div>

          {/* KPI Cards Row */}
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
            {/* Business Balance */}
            <div className="flex items-center justify-between rounded-xl border border-slate-800 bg-slate-900/90 px-3.5 py-2.5">
              <div>
                <div className="flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-wider text-slate-400">
                  <Coins className="h-3.5 w-3.5 text-emerald-400" />
                  Счет бизнеса
                </div>
                <div
                  className={`mt-0.5 text-lg font-bold tabular-nums ${
                    state.storeBalance < 0 ? 'text-rose-400' : 'text-white'
                  }`}
                >
                  {state.storeBalance.toLocaleString('ru-RU')} ₽
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  setWithdrawAmount(String(Math.min(1000, Math.max(0, Math.floor(state.storeBalance)))));
                  setWithdrawOpen(true);
                }}
                disabled={state.storeBalance <= 0}
                className="inline-flex items-center gap-1 rounded-lg border border-emerald-500/40 bg-emerald-500/15 px-2.5 py-1.5 text-xs font-semibold text-emerald-300 transition hover:bg-emerald-500/25 disabled:cursor-not-allowed disabled:opacity-40"
              >
                Вывести себе
                <ArrowUpRight className="h-3.5 w-3.5" />
              </button>
            </div>

            {/* Owner Personal Wallet */}
            <div className="rounded-xl border border-slate-800 bg-slate-900/90 px-3.5 py-2.5">
              <div className="flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-wider text-slate-400">
                <Wallet className="h-3.5 w-3.5 text-amber-400" />
                Личный кошелек игрока
              </div>
              <div className="mt-0.5 flex items-baseline justify-between">
                <span className="text-lg font-bold text-amber-300 tabular-nums">
                  {state.ownerPersonalWallet.toLocaleString('ru-RU')} ₽
                </span>
                <span className="text-[11px] text-slate-500">дивиденды</span>
              </div>
            </div>

            {/* Revenue & Costs for selected period */}
            <div className="rounded-xl border border-slate-800 bg-slate-900/90 px-3.5 py-2.5">
              <div className="flex items-center justify-between text-[11px] font-medium uppercase tracking-wider text-slate-400">
                <span>Выручка / Затраты</span>
                <div className="flex gap-1">
                  {(['ALL', '7D', 'TODAY'] as const).map((p) => (
                    <button
                      key={p}
                      type="button"
                      onClick={() => setPeriod(p)}
                      className={`rounded px-1.5 py-0.5 text-[10px] font-semibold transition ${
                        period === p
                          ? 'bg-slate-700 text-white'
                          : 'text-slate-500 hover:text-slate-300'
                      }`}
                    >
                      {p === 'ALL' ? 'Всё' : p === '7D' ? '7д' : '1д'}
                    </button>
                  ))}
                </div>
              </div>
              <div className="mt-0.5 flex items-baseline gap-2 tabular-nums">
                <span className="text-base font-bold text-emerald-400">
                  +{periodStats.revenue.toLocaleString('ru-RU')} ₽
                </span>
                <span className="text-xs text-slate-500">/</span>
                <span className="text-sm font-semibold text-rose-400">
                  −{periodStats.totalCosts.toLocaleString('ru-RU')} ₽
                </span>
              </div>
            </div>

            {/* Net Business Profit */}
            <div className="rounded-xl border border-slate-800 bg-slate-900/90 px-3.5 py-2.5">
              <div className="flex items-center justify-between text-[11px] font-medium uppercase tracking-wider text-slate-400">
                <span>Чистая прибыль бизнеса</span>
                <span className="text-[10px] normal-case text-slate-500">без учета вывода</span>
              </div>
              <div
                className={`mt-0.5 text-lg font-bold tabular-nums ${
                  periodStats.netProfit >= 0 ? 'text-emerald-400' : 'text-rose-400'
                }`}
              >
                {periodStats.netProfit >= 0 ? '+' : ''}
                {periodStats.netProfit.toLocaleString('ru-RU')} ₽
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* Owner Withdrawal Modal */}
      {withdrawOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl border border-slate-700 bg-slate-900 p-5 shadow-2xl">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-white">Вывод дивидендов в личный кошелек</h3>
              <button
                type="button"
                onClick={() => setWithdrawOpen(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-800 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <p className="mt-2 rounded-lg border border-amber-500/30 bg-amber-950/30 p-2.5 text-xs text-amber-200/90">
              Вывод создает запись <code className="font-mono font-bold">OWNER_WITHDRAWAL</code>:
              уменьшает счет бизнеса и пополняет ваш личный кошелек, но{' '}
              <strong>не является операционным расходом</strong> и не снижает чистую прибыль бизнеса.
            </p>

            <form onSubmit={handleWithdrawSubmit} className="mt-4 space-y-3">
              <div>
                <label className="block text-xs font-medium text-slate-300">
                  Сумма вывода (доступно {state.storeBalance.toLocaleString('ru-RU')} ₽)
                </label>
                <input
                  type="number"
                  min={1}
                  max={Math.floor(state.storeBalance)}
                  step="1"
                  value={withdrawAmount}
                  onChange={(e) => setWithdrawAmount(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white focus:border-emerald-500 focus:outline-none"
                  required
                />
                <div className="mt-1.5 flex gap-1.5">
                  {[500, 1000, 2500, 5000].map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() =>
                        setWithdrawAmount(String(Math.min(preset, Math.floor(state.storeBalance))))
                      }
                      className="rounded-md bg-slate-800 px-2 py-1 text-xs text-slate-300 hover:bg-slate-700"
                    >
                      {preset.toLocaleString('ru-RU')} ₽
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300">
                  Комментарий (необязательно)
                </label>
                <input
                  type="text"
                  value={withdrawNote}
                  onChange={(e) => setWithdrawNote(e.target.value)}
                  placeholder="Например: Дивиденды за неделю"
                  className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white focus:border-emerald-500 focus:outline-none"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setWithdrawOpen(false)}
                  className="rounded-lg border border-slate-700 px-3.5 py-2 text-xs font-semibold text-slate-300 hover:bg-slate-800"
                >
                  Отмена
                </button>
                <button
                  type="submit"
                  className="rounded-lg bg-emerald-500 px-4 py-2 text-xs font-semibold text-slate-950 hover:bg-emerald-400"
                >
                  Перевести себе
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}

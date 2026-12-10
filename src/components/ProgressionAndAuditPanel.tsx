import {
  AlertTriangle,
  Award,
  CheckCircle2,
  Download,
  Info,
  Lock,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Upload,
} from 'lucide-react';
import { useState } from 'react';
import { STAGE_REQUIREMENTS } from '../data/catalog';
import { useGameStore } from '../store/useGameStore';
import type { BusinessStage } from '../types/game';

export function ProgressionAndAuditPanel() {
  const {
    state,
    reconciliation,
    stageProgress,
    upgradeStage,
    exportSaveJson,
    importSaveJson,
    resetGame,
  } = useGameStore();

  const [importText, setImportText] = useState('');
  const [importError, setImportError] = useState<string | null>(null);
  const [showImport, setShowImport] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);

  const handleDownloadSave = () => {
    const json = exportSaveJson();
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `retailer-save-day-${state.currentTime.day}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportSubmit = () => {
    const res = importSaveJson(importText);
    if (res.ok) {
      setImportText('');
      setImportError(null);
      setShowImport(false);
    } else {
      setImportError(res.error ?? 'Ошибка импорта');
    }
  };

  const stages: BusinessStage[] = [1, 2, 3];

  return (
    <div className="space-y-6">
      {/* SECTION 1: ROADMAP & STAGE PROGRESSION */}
      <section className="rounded-2xl border border-slate-800 bg-slate-900/85 p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-500/15 text-indigo-400">
              <Award className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-white">
                Дорожная карта развития (От ларька к сети)
              </h3>
              <p className="text-xs text-slate-400">
                Выполните целевые показатели и откройте новые механики, ассортимент и филиалы
              </p>
            </div>
          </div>

          {stageProgress.nextStage && (
            <div className="flex items-center gap-3">
              <div className="text-right text-xs">
                <div className="text-slate-400">До Этапа {stageProgress.nextStage}</div>
                <div className="font-bold text-emerald-400 tabular-nums">
                  {stageProgress.overallPercent}% выполнено
                </div>
              </div>
              <button
                type="button"
                disabled={!stageProgress.canUpgrade}
                onClick={upgradeStage}
                className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-400 px-4 py-2 text-xs font-bold text-slate-950 shadow-lg shadow-emerald-500/20 transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-40"
              >
                <Sparkles className="h-4 w-4" />
                Открыть Этап {stageProgress.nextStage} (
                {STAGE_REQUIREMENTS[stageProgress.nextStage].upgradeCost.toLocaleString('ru-RU')} ₽)
              </button>
            </div>
          )}
        </div>

        {/* Next Stage Requirements Progress Bars */}
        {stageProgress.nextStage && (
          <div className="mt-4 grid grid-cols-1 gap-3 rounded-xl border border-slate-800 bg-slate-950/70 p-4 sm:grid-cols-2 lg:grid-cols-4">
            {[
              {
                label: 'Суммарная выручка',
                cur: `${stageProgress.revenue.current.toLocaleString('ru-RU')} ₽`,
                req: `${stageProgress.revenue.required.toLocaleString('ru-RU')} ₽`,
                pct: Math.min(
                  100,
                  Math.round(
                    (stageProgress.revenue.current / Math.max(1, stageProgress.revenue.required)) *
                      100
                  )
                ),
                met: stageProgress.revenue.met,
              },
              {
                label: 'Количество продаж',
                cur: `${stageProgress.salesCount.current}`,
                req: `${stageProgress.salesCount.required}`,
                pct: Math.min(
                  100,
                  Math.round(
                    (stageProgress.salesCount.current /
                      Math.max(1, stageProgress.salesCount.required)) *
                      100
                  )
                ),
                met: stageProgress.salesCount.met,
              },
              {
                label: 'Чистая прибыль бизнеса',
                cur: `${stageProgress.netProfit.current.toLocaleString('ru-RU')} ₽`,
                req: `${stageProgress.netProfit.required.toLocaleString('ru-RU')} ₽`,
                pct: Math.min(
                  100,
                  Math.max(
                    0,
                    Math.round(
                      (stageProgress.netProfit.current /
                        Math.max(1, stageProgress.netProfit.required)) *
                        100
                    )
                  )
                ),
                met: stageProgress.netProfit.met,
              },
              {
                label: 'Деньги на апгрейд',
                cur: `${stageProgress.cash.current.toLocaleString('ru-RU')} ₽`,
                req: `${stageProgress.cash.required.toLocaleString('ru-RU')} ₽`,
                pct: Math.min(
                  100,
                  Math.max(
                    0,
                    Math.round(
                      (stageProgress.cash.current / Math.max(1, stageProgress.cash.required)) * 100
                    )
                  )
                ),
                met: stageProgress.cash.met,
              },
            ].map((item) => (
              <div key={item.label} className="space-y-1.5 text-xs">
                <div className="flex items-center justify-between">
                  <span className="text-slate-400">{item.label}</span>
                  {item.met ? (
                    <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
                  ) : (
                    <span className="text-[11px] font-semibold text-slate-300 tabular-nums">
                      {item.pct}%
                    </span>
                  )}
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-slate-800">
                  <div
                    className={`h-full rounded-full transition-all duration-300 ${
                      item.met ? 'bg-emerald-400' : 'bg-indigo-400'
                    }`}
                    style={{ width: `${item.pct}%` }}
                  />
                </div>
                <div className="flex justify-between text-[11px] text-slate-400 tabular-nums">
                  <strong className="text-slate-200">{item.cur}</strong>
                  <span>цель: {item.req}</span>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* 3 Stage Cards */}
        <div className="mt-4 grid grid-cols-1 gap-3 lg:grid-cols-3">
          {stages.map((st) => {
            const info = STAGE_REQUIREMENTS[st];
            const isCompleted = state.stage > st;
            const isCurrent = state.stage === st;
            const isLocked = state.stage < st;

            return (
              <div
                key={st}
                className={`rounded-xl border p-4 text-xs ${
                  isCurrent
                    ? 'border-emerald-500/50 bg-emerald-950/20'
                    : isCompleted
                      ? 'border-slate-700 bg-slate-950/60'
                      : 'border-slate-800 bg-slate-950/40 opacity-80'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="font-bold text-white">
                    Этап {st}: {info.title}
                  </span>
                  {isCurrent && (
                    <span className="rounded-full bg-emerald-500/20 px-2 py-0.5 text-[10px] font-bold text-emerald-300">
                      Текущий
                    </span>
                  )}
                  {isCompleted && <CheckCircle2 className="h-4 w-4 text-emerald-400" />}
                  {isLocked && <Lock className="h-3.5 w-3.5 text-slate-500" />}
                </div>
                <p className="mt-1.5 text-[11px] text-slate-400">{info.description}</p>
                <ul className="mt-3 space-y-1.5 text-[11px] text-slate-300">
                  {info.unlocks.map((u) => (
                    <li key={u} className="flex items-start gap-1.5">
                      <span className="mt-0.5 text-emerald-400">•</span>
                      <span>{u}</span>
                    </li>
                  ))}
                </ul>
              </div>
            );
          })}
        </div>
      </section>

      {/* SECTION 2: AUDIT & RECONCILIATION PANEL */}
      <section className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        <div className="rounded-2xl border border-slate-800 bg-slate-900/85 p-5 lg:col-span-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-400">
                <ShieldCheck className="h-5 w-5" />
              </div>
              <div>
                <h3 className="text-base font-bold text-white">
                  Сверка баланса и товарного учета (Audit)
                </h3>
                <p className="text-xs text-slate-400">
                  Пересчет всех {state.transactions.length} записей финансового реестра в реальном
                  времени
                </p>
              </div>
            </div>

            <span
              className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-bold ${
                reconciliation.isBalanced
                  ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300'
                  : 'border-rose-500/50 bg-rose-500/15 text-rose-300'
              }`}
            >
              {reconciliation.isBalanced ? (
                <>
                  <CheckCircle2 className="h-4 w-4" />
                  Баланс сошелся до копейки ✓
                </>
              ) : (
                <>
                  <AlertTriangle className="h-4 w-4" />
                  Обнаружено расхождение!
                </>
              )}
            </span>
          </div>

          {/* Financial Reconciliation Table */}
          <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="rounded-xl border border-slate-800 bg-slate-950/75 p-4 text-xs">
              <h4 className="font-bold text-slate-200">Денежный баланс бизнеса</h4>
              <dl className="mt-3 space-y-2 tabular-nums">
                <div className="flex justify-between">
                  <dt className="text-slate-400">Стартовый капитал</dt>
                  <dd className="font-medium text-slate-200">
                    {reconciliation.initialCapital.toLocaleString('ru-RU')} ₽
                  </dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-slate-400">+ Σ Продажи (SALE)</dt>
                  <dd className="font-medium text-emerald-400">
                    +{reconciliation.totalSalesRevenue.toLocaleString('ru-RU')} ₽
                  </dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-slate-400">− Σ Закупки (PURCHASE)</dt>
                  <dd className="font-medium text-sky-300">
                    −{reconciliation.totalPurchaseCost.toLocaleString('ru-RU')} ₽
                  </dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-slate-400">− Σ Аренда и расходы (EXPENSE)</dt>
                  <dd className="font-medium text-rose-300">
                    −{reconciliation.totalExpenses.toLocaleString('ru-RU')} ₽
                  </dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-slate-400">− Σ Апгрейды (UPGRADE)</dt>
                  <dd className="font-medium text-violet-300">
                    −{reconciliation.totalUpgrades.toLocaleString('ru-RU')} ₽
                  </dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-slate-400">− Σ Вывод игроку (OWNER_WITHDRAWAL)</dt>
                  <dd className="font-medium text-amber-300">
                    −{reconciliation.totalOwnerWithdrawals.toLocaleString('ru-RU')} ₽
                  </dd>
                </div>
                <div className="border-t border-slate-800 pt-2 flex justify-between font-bold">
                  <dt className="text-slate-200">= Расчетный баланс</dt>
                  <dd className="text-white">
                    {reconciliation.expectedStoreBalance.toLocaleString('ru-RU')} ₽
                  </dd>
                </div>
                <div className="flex justify-between font-bold">
                  <dt className="text-slate-200">Фактический storeBalance</dt>
                  <dd className="text-white">
                    {reconciliation.actualStoreBalance.toLocaleString('ru-RU')} ₽
                  </dd>
                </div>
                <div className="flex justify-between text-[11px]">
                  <dt className="text-slate-400">Расхождение</dt>
                  <dd
                    className={
                      Math.abs(reconciliation.balanceDiff) < 0.005
                        ? 'font-bold text-emerald-400'
                        : 'font-bold text-rose-400'
                    }
                  >
                    {reconciliation.balanceDiff.toFixed(2)} ₽
                  </dd>
                </div>
              </dl>
            </div>

            {/* Inventory Reconciliation */}
            <div className="rounded-xl border border-slate-800 bg-slate-950/75 p-4 text-xs">
              <h4 className="font-bold text-slate-200">Товарная сверка (Σ Закуплено − Σ Продано)</h4>
              <dl className="mt-3 space-y-2 tabular-nums">
                <div className="flex justify-between">
                  <dt className="text-slate-400">Всего закуплено единиц</dt>
                  <dd className="font-medium text-sky-300">
                    {reconciliation.totalPurchasedUnits} шт.
                  </dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-slate-400">Всего продано единиц</dt>
                  <dd className="font-medium text-emerald-400">
                    −{reconciliation.totalSoldUnits} шт.
                  </dd>
                </div>
                <div className="border-t border-slate-800 pt-2 flex justify-between font-bold">
                  <dt className="text-slate-200">Ожидаемый остаток</dt>
                  <dd className="text-white">{reconciliation.expectedTotalStock} шт.</dd>
                </div>
                <div className="flex justify-between font-bold">
                  <dt className="text-slate-200">Фактически на полках</dt>
                  <dd className="text-white">{reconciliation.actualTotalStock} шт.</dd>
                </div>
                <div className="flex justify-between text-[11px]">
                  <dt className="text-slate-400">Расхождение по складу</dt>
                  <dd
                    className={
                      reconciliation.stockDiff === 0
                        ? 'font-bold text-emerald-400'
                        : 'font-bold text-rose-400'
                    }
                  >
                    {reconciliation.stockDiff} шт.
                  </dd>
                </div>
              </dl>

              <div className="mt-3 max-h-36 space-y-1 overflow-y-auto border-t border-slate-800 pt-2">
                {reconciliation.productChecks.map((pc) => (
                  <div
                    key={pc.productId}
                    className="flex items-center justify-between text-[11px] text-slate-400 tabular-nums"
                  >
                    <span className="truncate">{pc.productName}</span>
                    <span>
                      {pc.purchasedQty} − {pc.soldQty} ={' '}
                      <strong className={pc.diff === 0 ? 'text-emerald-400' : 'text-rose-400'}>
                        {pc.actualStock}
                      </strong>
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Formula Explanation Card + Save Management */}
        <div className="space-y-4">
          <div className="rounded-2xl border border-emerald-500/30 bg-emerald-950/20 p-5 text-xs">
            <div className="flex items-center gap-2 text-emerald-300">
              <Info className="h-4 w-4" />
              <h4 className="text-sm font-bold">Как считается результат за период</h4>
            </div>

            <div className="mt-3 rounded-xl border border-emerald-500/20 bg-slate-950/80 p-3 font-mono text-[11px] leading-relaxed text-emerald-200">
              Выручка (Продажи)
              <br />− Себестоимость закупок
              <br />− Аренда и улучшения
              <br />= <strong>Чистая прибыль бизнеса</strong>
            </div>

            <p className="mt-3 leading-relaxed text-slate-300">
              <strong>Важно:</strong> вывод средств игроку (
              <code className="text-amber-300">OWNER_WITHDRAWAL</code>) распределяет накопленную
              прибыль между счетом бизнеса и вашим личным кошельком, но{' '}
              <strong>не является операционным расходом</strong> и не снижает эффективность
              магазина.
            </p>

            <div className="mt-3 flex items-center justify-between rounded-lg bg-slate-950/70 px-3 py-2 tabular-nums">
              <span className="text-slate-400">Чистая прибыль за всё время:</span>
              <strong
                className={
                  reconciliation.netBusinessProfit >= 0 ? 'text-emerald-400' : 'text-rose-400'
                }
              >
                {reconciliation.netBusinessProfit >= 0 ? '+' : ''}
                {reconciliation.netBusinessProfit.toLocaleString('ru-RU')} ₽
              </strong>
            </div>
          </div>

          {/* Save / Export / Import / Reset */}
          <div className="rounded-2xl border border-slate-800 bg-slate-900/85 p-4 text-xs">
            <h4 className="text-sm font-bold text-white">Управление сохранением</h4>
            <p className="mt-1 text-[11px] text-slate-400">
              Автосохранение в <code className="text-slate-300">localStorage</code> (схема v
              {state.schemaVersion}) активно постоянно.
            </p>

            <div className="mt-3 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={handleDownloadSave}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800 px-3 py-1.5 font-semibold text-slate-200 hover:bg-slate-700"
              >
                <Download className="h-3.5 w-3.5" />
                Экспорт JSON
              </button>
              <button
                type="button"
                onClick={() => setShowImport((v) => !v)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800 px-3 py-1.5 font-semibold text-slate-200 hover:bg-slate-700"
              >
                <Upload className="h-3.5 w-3.5" />
                Импорт JSON
              </button>
              {!confirmReset ? (
                <button
                  type="button"
                  onClick={() => setConfirmReset(true)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-rose-500/40 bg-rose-950/40 px-3 py-1.5 font-semibold text-rose-300 hover:bg-rose-900/50"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Сбросить игру
                </button>
              ) : (
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      resetGame();
                      setConfirmReset(false);
                    }}
                    className="rounded-lg bg-rose-500 px-3 py-1.5 font-bold text-white hover:bg-rose-400"
                  >
                    Точно сбросить
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmReset(false)}
                    className="rounded-lg bg-slate-800 px-2.5 py-1.5 text-slate-300"
                  >
                    Отмена
                  </button>
                </div>
              )}
            </div>

            {showImport && (
              <div className="mt-3 space-y-2">
                <textarea
                  rows={4}
                  value={importText}
                  onChange={(e) => setImportText(e.target.value)}
                  placeholder="Вставьте JSON сохранения..."
                  className="w-full rounded-lg border border-slate-700 bg-slate-950 p-2 font-mono text-[11px] text-slate-200 focus:border-emerald-500 focus:outline-none"
                />
                {importError && <p className="text-[11px] text-rose-400">{importError}</p>}
                <button
                  type="button"
                  onClick={handleImportSubmit}
                  className="rounded-lg bg-emerald-500 px-3 py-1.5 font-bold text-slate-950 hover:bg-emerald-400"
                >
                  Загрузить сохранение
                </button>
              </div>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}

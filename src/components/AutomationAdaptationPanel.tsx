import {
  Activity,
  ArrowDownRight,
  ArrowRight,
  ArrowUpRight,
  Bot,
  Lock,
  PlayCircle,
  Plus,
  RotateCcw,
  Trash2,
} from 'lucide-react';
import { useState } from 'react';
import { getUnlockedProducts, PRODUCT_MAP } from '../data/catalog';
import { makeAdaptationKey } from '../engine/adaptationEngine';
import { formatTime } from '../engine/economyEngine';
import { useGameStore } from '../store/useGameStore';

export function AutomationAdaptationPanel({
  onGoToRoadmap,
}: {
  onGoToRoadmap: () => void;
}) {
  const {
    state,
    addAutomationRule,
    updateAutomationRule,
    deleteAutomationRule,
    runAutomationNow,
    updateAdaptationConfig,
    resetAdaptation,
  } = useGameStore();

  const unlockedStores = state.stores.filter((s) => s.unlocked);
  const unlockedProducts = getUnlockedProducts(state.stage);
  const isAutomationUnlocked = state.stage >= 2;

  // New rule form state
  const [ruleName, setRuleName] = useState('');
  const [storeId, setStoreId] = useState('ALL');
  const [productId, setProductId] = useState('ALL');
  const [threshold, setThreshold] = useState('6');
  const [orderQuantity, setOrderQuantity] = useState('15');
  const [minCashReserve, setMinCashReserve] = useState('2000');

  // Adaptation view store filter & reset confirmation
  const [adaptStoreId, setAdaptStoreId] = useState(unlockedStores[0]!.id);
  const [confirmResetAdapt, setConfirmResetAdapt] = useState(false);

  const handleAddRule = (e: React.FormEvent) => {
    e.preventDefault();
    const thr = Math.max(0, Math.floor(Number(threshold) || 0));
    const qty = Math.max(1, Math.floor(Number(orderQuantity) || 1));
    const res = Math.max(0, Math.floor(Number(minCashReserve) || 0));
    const prodLabel =
      productId === 'ALL' ? 'Все товары' : PRODUCT_MAP[productId]?.name ?? productId;
    const autoName = ruleName.trim() || `Автозаказ: ${prodLabel} (≤ ${thr} шт.)`;

    addAutomationRule({
      name: autoName,
      enabled: true,
      storeId,
      productId,
      threshold: thr,
      orderQuantity: qty,
      minCashReserve: res,
    });
    setRuleName('');
  };

  const activeAdaptStore =
    unlockedStores.find((s) => s.id === adaptStoreId) ?? unlockedStores[0]!;

  return (
    <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
      {/* LEFT: AUTOMATION ENGINE */}
      <div className="space-y-4">
        <div className="rounded-2xl border border-slate-800 bg-slate-900/85 p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-sky-500/15 text-sky-400">
                <Bot className="h-4 w-4" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-white">Правила автозакупки</h3>
                <p className="text-xs text-slate-400">
                  Автоматическое пополнение полок с контролем денежного резерва
                </p>
              </div>
            </div>
            {isAutomationUnlocked && (
              <button
                type="button"
                onClick={runAutomationNow}
                className="inline-flex items-center gap-1.5 rounded-lg bg-sky-500 px-3 py-1.5 text-xs font-semibold text-slate-950 transition hover:bg-sky-400"
              >
                <PlayCircle className="h-3.5 w-3.5" />
                Проверить сейчас
              </button>
            )}
          </div>

          {!isAutomationUnlocked && (
            <div className="mt-4 flex flex-col items-start justify-between gap-3 rounded-xl border border-amber-500/40 bg-amber-950/30 p-3.5 sm:flex-row sm:items-center">
              <div className="flex items-start gap-2.5">
                <Lock className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
                <div className="text-xs text-amber-200">
                  <strong>Автоматизация откроется на Этапе 2 («Минимаркет у метро»).</strong>
                  <p className="mt-0.5 text-amber-200/80">
                    Вы можете заранее настроить правила ниже — они начнут срабатывать сразу после
                    перехода на Этап 2.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={onGoToRoadmap}
                className="shrink-0 rounded-lg bg-amber-400 px-3 py-1.5 text-xs font-bold text-slate-950 hover:bg-amber-300"
              >
                К условиям Этапа 2
              </button>
            </div>
          )}

          {/* Create Rule Form */}
          <form
            onSubmit={handleAddRule}
            className="mt-4 grid grid-cols-1 gap-2.5 rounded-xl border border-slate-800 bg-slate-950/70 p-3.5 sm:grid-cols-2"
          >
            <div className="sm:col-span-2">
              <label className="text-[11px] font-medium text-slate-400">Название правила</label>
              <input
                type="text"
                value={ruleName}
                onChange={(e) => setRuleName(e.target.value)}
                placeholder="Например: Срочный дозаказ кофе"
                className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-xs text-white focus:border-sky-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="text-[11px] font-medium text-slate-400">Магазин</label>
              <select
                value={storeId}
                onChange={(e) => setStoreId(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-xs text-white"
              >
                <option value="ALL">Все открытые точки</option>
                {unlockedStores.map((st) => (
                  <option key={st.id} value={st.id}>
                    {st.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="text-[11px] font-medium text-slate-400">Товар</label>
              <select
                value={productId}
                onChange={(e) => setProductId(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-xs text-white"
              >
                <option value="ALL">Все доступные товары</option>
                {unlockedProducts.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.emoji} {p.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="text-[11px] font-medium text-slate-400">
                Если остаток ≤ (шт.)
              </label>
              <input
                type="number"
                min={0}
                max={200}
                value={threshold}
                onChange={(e) => setThreshold(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-xs text-white"
              />
            </div>

            <div>
              <label className="text-[11px] font-medium text-slate-400">
                Заказать (шт.)
              </label>
              <input
                type="number"
                min={1}
                max={200}
                value={orderQuantity}
                onChange={(e) => setOrderQuantity(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-xs text-white"
              />
            </div>

            <div className="sm:col-span-2 flex flex-wrap items-end justify-between gap-2">
              <div className="flex-1 min-w-[160px]">
                <label className="text-[11px] font-medium text-slate-400">
                  Не тратить, если резерв денег ниже (₽)
                </label>
                <input
                  type="number"
                  min={0}
                  step={100}
                  value={minCashReserve}
                  onChange={(e) => setMinCashReserve(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-xs text-white"
                />
              </div>
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-500 px-3.5 py-2 text-xs font-bold text-slate-950 hover:bg-emerald-400"
              >
                <Plus className="h-3.5 w-3.5" />
                Добавить правило
              </button>
            </div>
          </form>

          {/* Existing Rules List */}
          <div className="mt-4 space-y-2">
            {state.automationRules.map((rule) => {
              const stName =
                rule.storeId === 'ALL'
                  ? 'Все точки'
                  : state.stores.find((s) => s.id === rule.storeId)?.name ?? rule.storeId;
              const prName =
                rule.productId === 'ALL'
                  ? 'Все товары'
                  : PRODUCT_MAP[rule.productId]?.name ?? rule.productId;
              return (
                <div
                  key={rule.id}
                  className={`flex items-center justify-between gap-3 rounded-xl border p-3 text-xs transition ${
                    rule.enabled
                      ? 'border-slate-700 bg-slate-950/80'
                      : 'border-slate-800/60 bg-slate-950/30 opacity-60'
                  }`}
                >
                  <div className="min-w-0">
                    <div className="font-semibold text-white">{rule.name}</div>
                    <div className="mt-0.5 text-[11px] text-slate-400">
                      {stName} • {prName} • Если ≤ <strong>{rule.threshold}</strong> шт. → заказать{' '}
                      <strong>{rule.orderQuantity}</strong> шт. (резерв ≥{' '}
                      {rule.minCashReserve.toLocaleString('ru-RU')} ₽)
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    <button
                      type="button"
                      onClick={() => updateAutomationRule(rule.id, { enabled: !rule.enabled })}
                      className={`rounded-full px-2.5 py-1 text-[11px] font-bold transition ${
                        rule.enabled
                          ? 'bg-emerald-500/20 text-emerald-300'
                          : 'bg-slate-800 text-slate-400'
                      }`}
                    >
                      {rule.enabled ? 'Вкл' : 'Выкл'}
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteAutomationRule(rule.id)}
                      className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-950 hover:text-rose-400"
                      title="Удалить правило"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Automation Execution Log */}
        <div className="rounded-2xl border border-slate-800 bg-slate-900/85 p-4">
          <div className="flex items-center justify-between">
            <h4 className="text-sm font-bold text-white">Журнал срабатываний автоматизации</h4>
            <span className="text-xs text-slate-400">
              Записей: {state.automationLogs.length}
            </span>
          </div>
          <div className="mt-3 max-h-72 space-y-2 overflow-y-auto pr-1">
            {state.automationLogs.slice(0, 40).map((log) => (
              <div
                key={log.id}
                className="rounded-xl border border-slate-800 bg-slate-950/75 p-2.5 text-xs"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold text-slate-200">
                    {log.productName} ({log.storeName})
                  </span>
                  <span
                    className={`rounded px-2 py-0.5 text-[10px] font-bold ${
                      log.status === 'EXECUTED'
                        ? 'bg-emerald-500/20 text-emerald-300'
                        : log.status === 'SKIPPED_NO_FUNDS'
                          ? 'bg-rose-500/20 text-rose-300'
                          : 'bg-amber-500/20 text-amber-300'
                    }`}
                  >
                    {log.status}
                  </span>
                </div>
                <p className="mt-1 text-[11px] text-slate-400">{log.reason}</p>
                <div className="mt-1 flex justify-between text-[10px] text-slate-500 tabular-nums">
                  <span>{formatTime(log.timestamp)}</span>
                  <span>
                    Баланс: {log.balanceBefore.toLocaleString('ru-RU')} →{' '}
                    {log.balanceAfter.toLocaleString('ru-RU')} ₽
                  </span>
                </div>
              </div>
            ))}
            {state.automationLogs.length === 0 && (
              <div className="rounded-xl border border-dashed border-slate-800 py-6 text-center text-xs text-slate-500">
                Срабатываний пока не было. После перехода на Этап 2 автозаказы будут логироваться
                здесь.
              </div>
            )}
          </div>
        </div>
      </div>

      {/* RIGHT: DATA-DRIVEN DEMAND ADAPTATION */}
      <div className="space-y-4">
        <div className="rounded-2xl border border-slate-800 bg-slate-900/85 p-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="flex items-center gap-2">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-violet-500/15 text-violet-400">
                <Activity className="h-4 w-4" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-white">Адаптация спроса по данным (EWMA)</h3>
                <p className="text-xs text-slate-400">
                  Влияет только на будущих покупателей, не изменяя прошлую историю
                </p>
              </div>
            </div>

            {!confirmResetAdapt ? (
              <button
                type="button"
                onClick={() => setConfirmResetAdapt(true)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800 px-2.5 py-1.5 text-xs font-semibold text-slate-200 hover:bg-slate-700"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Сбросить к 1.0x
              </button>
            ) : (
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    resetAdaptation();
                    setConfirmResetAdapt(false);
                  }}
                  className="rounded-lg bg-rose-500 px-2.5 py-1.5 text-xs font-bold text-white hover:bg-rose-400"
                >
                  Подтвердить сброс
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmResetAdapt(false)}
                  className="rounded-lg bg-slate-800 px-2 py-1.5 text-xs text-slate-300"
                >
                  Отмена
                </button>
              </div>
            )}
          </div>

          {/* Adaptation Hyperparameters (persisted in localStorage) */}
          <div className="mt-4 grid grid-cols-1 gap-3 rounded-xl border border-slate-800 bg-slate-950/70 p-3.5 sm:grid-cols-3">
            <div>
              <label className="text-[11px] font-medium text-slate-400">
                Окно анализа: <strong className="text-white">{state.adaptation.windowDays} дн.</strong>
              </label>
              <input
                type="range"
                min={1}
                max={7}
                step={1}
                value={state.adaptation.windowDays}
                onChange={(e) => updateAdaptationConfig({ windowDays: Number(e.target.value) })}
                className="mt-1.5 w-full accent-violet-500"
              />
            </div>

            <div>
              <label className="text-[11px] font-medium text-slate-400">
                Скорость обучения:{' '}
                <strong className="text-white">
                  {Math.round(state.adaptation.learningRate * 100)}%
                </strong>
              </label>
              <input
                type="range"
                min={10}
                max={50}
                step={5}
                value={Math.round(state.adaptation.learningRate * 100)}
                onChange={(e) =>
                  updateAdaptationConfig({ learningRate: Number(e.target.value) / 100 })
                }
                className="mt-1.5 w-full accent-violet-500"
              />
            </div>

            <div>
              <label className="text-[11px] font-medium text-slate-400">Точка продаж</label>
              <select
                value={activeAdaptStore.id}
                onChange={(e) => setAdaptStoreId(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1 text-xs text-white"
              >
                {unlockedStores.map((st) => (
                  <option key={st.id} value={st.id}>
                    {st.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Per-product demand multiplier list */}
          <div className="mt-4 space-y-2">
            {unlockedProducts.map((product) => {
              const key = makeAdaptationKey(activeAdaptStore.id, product.id);
              const entry = state.adaptation.entries[key];
              const mult = entry?.demandMultiplier ?? 1.0;
              const prev = entry?.previousMultiplier ?? 1.0;
              const delta = mult - prev;
              const barPct = Math.round(((mult - 0.5) / 2.0) * 100);

              return (
                <div
                  key={product.id}
                  className="rounded-xl border border-slate-800 bg-slate-950/70 p-3 text-xs"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="text-base">{product.emoji}</span>
                      <span className="font-semibold text-white">{product.name}</span>
                    </div>
                    <div className="flex items-center gap-1.5 tabular-nums">
                      <span
                        className={`font-bold ${
                          mult > 1.05
                            ? 'text-emerald-400'
                            : mult < 0.95
                              ? 'text-amber-400'
                              : 'text-slate-200'
                        }`}
                      >
                        {mult.toFixed(2)}x
                      </span>
                      {delta > 0.01 ? (
                        <ArrowUpRight className="h-4 w-4 text-emerald-400" />
                      ) : delta < -0.01 ? (
                        <ArrowDownRight className="h-4 w-4 text-amber-400" />
                      ) : (
                        <ArrowRight className="h-3.5 w-3.5 text-slate-500" />
                      )}
                    </div>
                  </div>

                  {/* Multiplier gauge (0.5x .. 2.5x) */}
                  <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
                    <div
                      className={`h-full rounded-full transition-all duration-300 ${
                        mult > 1.05
                          ? 'bg-emerald-400'
                          : mult < 0.95
                            ? 'bg-amber-400'
                            : 'bg-violet-400'
                      }`}
                      style={{ width: `${Math.max(4, Math.min(100, barPct))}%` }}
                    />
                  </div>

                  <p className="mt-1.5 text-[11px] text-slate-400">
                    {entry?.reason ??
                      'Ожидается завершение игрового дня для первого пересчета спроса.'}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}

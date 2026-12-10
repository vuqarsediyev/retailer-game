import {
  Building2,
  FastForward,
  PackagePlus,
  Pause,
  Play,
  Store,
  Truck,
  UserPlus,
  Zap,
} from 'lucide-react';
import { getUnlockedProducts } from '../../data/catalog';
import { getStoreStock, getStoreTotalStock } from '../../engine/economyEngine';
import { useGameStore } from '../../store/useGameStore';
import type { TimeSpeed } from '../../types/game';

export function StoreScene() {
  const {
    state,
    timeSpeed,
    setTimeSpeed,
    sceneEvents,
    setSelectedStoreId,
    triggerSingleCustomer,
    runSimulationDays,
    purchaseProduct,
    lastSimSummary,
  } = useGameStore();

  const unlockedStores = state.stores.filter((s) => s.unlocked);
  const activeStore =
    state.selectedStoreId === 'ALL'
      ? unlockedStores[0]!
      : unlockedStores.find((s) => s.id === state.selectedStoreId) ?? unlockedStores[0]!;

  const unlockedProducts = getUnlockedProducts(state.stage);
  const totalStock = getStoreTotalStock(activeStore);
  const capacityPct = Math.min(100, Math.round((totalStock / activeStore.capacity) * 100));

  const recentStoreEvents = sceneEvents.filter(
    (e) => state.selectedStoreId === 'ALL' || e.storeId === activeStore.id
  );
  const hasDelivery = recentStoreEvents.some((e) => e.kind === 'DELIVERY');
  const latestSaleOrMiss = recentStoreEvents.find(
    (e) => e.kind === 'SALE' || e.kind === 'MISSED'
  );

  // Stage-specific visual theme
  const stageVisual =
    state.stage === 1
      ? {
          badge: 'Этап 1 • Уличный ларёк',
          skyClass: 'from-amber-950/60 via-slate-900 to-slate-950',
          awningA: '#d97706',
          awningB: '#fef3c7',
          wallColor: '#78350f',
          signBg: '#451a03',
          signText: '#fde68a',
          accentBorder: 'border-amber-500/30',
        }
      : state.stage === 2
        ? {
            badge: 'Этап 2 • Минимаркет у метро',
            skyClass: 'from-emerald-950/60 via-slate-900 to-slate-950',
            awningA: '#059669',
            awningB: '#d1fae5',
            wallColor: '#1e293b',
            signBg: '#064e3b',
            signText: '#6ee7b7',
            accentBorder: 'border-emerald-500/30',
          }
        : {
            badge: 'Этап 3 • Торговая сеть',
            skyClass: 'from-indigo-950/70 via-slate-900 to-slate-950',
            awningA: '#4f46e5',
            awningB: '#e0e7ff',
            wallColor: '#0f172a',
            signBg: '#312e81',
            signText: '#c7d2fe',
            accentBorder: 'border-indigo-500/30',
          };

  const speeds: Array<{ value: TimeSpeed; label: string }> = [
    { value: 0, label: 'Пауза' },
    { value: 1, label: '1x' },
    { value: 3, label: '3x' },
  ];

  return (
    <div
      className={`rounded-2xl border ${stageVisual.accentBorder} bg-gradient-to-b ${stageVisual.skyClass} overflow-hidden shadow-xl`}
    >
      {/* Header strip + branch switcher */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800/80 bg-slate-950/60 px-4 py-2.5">
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-800/90 text-emerald-400">
            {state.stage === 3 ? <Building2 className="h-4 w-4" /> : <Store className="h-4 w-4" />}
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-sm font-semibold text-white">{activeStore.name}</h2>
              <span className="rounded-full bg-slate-800 px-2 py-0.5 text-[11px] font-medium text-slate-300">
                {stageVisual.badge}
              </span>
            </div>
            <p className="text-xs text-slate-400">
              {activeStore.district} • Аренда {activeStore.dailyRent} ₽/день • Склад {totalStock}/
              {activeStore.capacity} ед. ({capacityPct}%)
            </p>
          </div>
        </div>

        {/* Branch Switcher (especially active in Stage 3) */}
        <div className="flex flex-wrap items-center gap-1.5">
          {unlockedStores.length > 1 && (
            <button
              type="button"
              onClick={() => setSelectedStoreId('ALL')}
              className={`rounded-lg px-2.5 py-1 text-xs font-medium transition ${
                state.selectedStoreId === 'ALL'
                  ? 'bg-indigo-500 text-white shadow-sm'
                  : 'bg-slate-800/80 text-slate-300 hover:bg-slate-700'
              }`}
            >
              Вся сеть ({unlockedStores.length})
            </button>
          )}
          {unlockedStores.map((st) => (
            <button
              key={st.id}
              type="button"
              onClick={() => setSelectedStoreId(st.id)}
              className={`rounded-lg px-2.5 py-1 text-xs font-medium transition ${
                state.selectedStoreId === st.id
                  ? 'bg-emerald-500 text-slate-950 font-semibold shadow-sm'
                  : 'bg-slate-800/80 text-slate-300 hover:bg-slate-700'
              }`}
            >
              {st.district}
            </button>
          ))}
        </div>
      </div>

      {/* Main 2.5D Isometric / Stylized Storefront Canvas */}
      <div className="relative px-4 pt-4 pb-3">
        <div className="relative mx-auto overflow-hidden rounded-xl border border-slate-800/80 bg-slate-950/70 p-3">
          {/* SVG Architectural Storefront */}
          <svg
            viewBox="0 0 800 220"
            className="h-44 w-full select-none sm:h-52"
            role="img"
            aria-label="Визуальная сцена магазина"
          >
            <defs>
              <linearGradient id="groundGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#1e293b" />
                <stop offset="100%" stopColor="#0f172a" />
              </linearGradient>
              <linearGradient id="glassGrad" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#38bdf8" stopOpacity="0.22" />
                <stop offset="100%" stopColor="#0ea5e9" stopOpacity="0.06" />
              </linearGradient>
            </defs>

            {/* Night/evening city horizon */}
            <rect x="0" y="0" width="800" height="165" fill="transparent" />
            <g opacity="0.25" fill="#475569">
              <rect x="24" y="65" width="46" height="100" rx="3" />
              <rect x="80" y="45" width="58" height="120" rx="3" />
              <rect x="665" y="50" width="54" height="115" rx="3" />
              <rect x="728" y="75" width="48" height="90" rx="3" />
            </g>

            {/* Ground / Pavement */}
            <rect x="0" y="162" width="800" height="58" fill="url(#groundGrad)" />
            <line x1="0" y1="162" x2="800" y2="162" stroke="#334155" strokeWidth="2" />
            {/* Road dashes */}
            <g stroke="#475569" strokeWidth="2" strokeDasharray="16 14" opacity="0.5">
              <line x1="20" y1="196" x2="780" y2="196" />
            </g>

            {/* Building Body — scales in width/detail by Stage */}
            {state.stage === 1 && (
              <g>
                {/* Wooden Kiosk */}
                <rect
                  x="230"
                  y="54"
                  width="340"
                  height="108"
                  rx="8"
                  fill={stageVisual.wallColor}
                  stroke="#b45309"
                  strokeWidth="2"
                />
                {/* Signboard */}
                <rect
                  x="275"
                  y="24"
                  width="250"
                  height="30"
                  rx="6"
                  fill={stageVisual.signBg}
                  stroke="#f59e0b"
                  strokeWidth="1.5"
                />
                <text
                  x="400"
                  y="44"
                  textAnchor="middle"
                  fill={stageVisual.signText}
                  fontSize="13"
                  fontWeight="700"
                >
                  ЛАРЁК «У ДОМА» • 24/7
                </text>
                {/* Striped Awning */}
                {Array.from({ length: 10 }).map((_, idx) => (
                  <rect
                    key={idx}
                    x={222 + idx * 35.6}
                    y="52"
                    width="35.6"
                    height="18"
                    rx="3"
                    fill={idx % 2 === 0 ? stageVisual.awningA : stageVisual.awningB}
                  />
                ))}
                {/* Counter Window */}
                <rect
                  x="265"
                  y="80"
                  width="270"
                  height="56"
                  rx="6"
                  fill="url(#glassGrad)"
                  stroke="#fbbf24"
                  strokeWidth="1.5"
                />
                {/* Wooden Counter Ledge */}
                <rect x="255" y="134" width="290" height="10" rx="3" fill="#d97706" />
                {/* Cash Register */}
                <rect x="488" y="112" width="32" height="22" rx="3" fill="#0f172a" stroke="#94a3b8" />
                <text x="504" y="127" textAnchor="middle" fill="#34d399" fontSize="10" fontWeight="700">
                  ₽
                </text>
              </g>
            )}

            {state.stage === 2 && (
              <g>
                {/* Modern Minimarket */}
                <rect
                  x="165"
                  y="46"
                  width="470"
                  height="116"
                  rx="10"
                  fill={stageVisual.wallColor}
                  stroke="#10b981"
                  strokeWidth="2"
                />
                {/* Signboard */}
                <rect
                  x="220"
                  y="16"
                  width="360"
                  height="32"
                  rx="8"
                  fill={stageVisual.signBg}
                  stroke="#34d399"
                  strokeWidth="1.8"
                />
                <text
                  x="400"
                  y="37"
                  textAnchor="middle"
                  fill={stageVisual.signText}
                  fontSize="14"
                  fontWeight="700"
                >
                  МИНИМАРКЕТ «У МЕТРО» • FRESH
                </text>
                {/* Awning */}
                {Array.from({ length: 12 }).map((_, idx) => (
                  <rect
                    key={idx}
                    x={160 + idx * 40}
                    y="46"
                    width="40"
                    height="14"
                    rx="2"
                    fill={idx % 2 === 0 ? stageVisual.awningA : stageVisual.awningB}
                  />
                ))}
                {/* Panoramic Display Windows */}
                <rect
                  x="185"
                  y="72"
                  width="315"
                  height="76"
                  rx="6"
                  fill="url(#glassGrad)"
                  stroke="#34d399"
                  strokeOpacity="0.6"
                  strokeWidth="1.5"
                />
                {/* Automatic Glass Door */}
                <rect
                  x="518"
                  y="72"
                  width="96"
                  height="90"
                  rx="4"
                  fill="#0f172a"
                  stroke="#34d399"
                  strokeWidth="1.5"
                />
                <line x1="566" y1="72" x2="566" y2="162" stroke="#34d399" strokeOpacity="0.6" />
                <text x="566" y="120" textAnchor="middle" fill="#6ee7b7" fontSize="10" fontWeight="600">
                  ВХОД
                </text>
              </g>
            )}

            {state.stage === 3 && (
              <g>
                {/* Flagship Supermarket Chain */}
                <rect
                  x="120"
                  y="40"
                  width="560"
                  height="122"
                  rx="12"
                  fill={stageVisual.wallColor}
                  stroke="#6366f1"
                  strokeWidth="2.2"
                />
                {/* Neon Roof Strip */}
                <rect x="120" y="40" width="560" height="8" rx="4" fill="#6366f1" />
                {/* Signboard */}
                <rect
                  x="195"
                  y="10"
                  width="410"
                  height="32"
                  rx="8"
                  fill={stageVisual.signBg}
                  stroke="#818cf8"
                  strokeWidth="2"
                />
                <text
                  x="400"
                  y="31"
                  textAnchor="middle"
                  fill={stageVisual.signText}
                  fontSize="14"
                  fontWeight="800"
                >
                  ТОРГОВАЯ СЕТЬ • {activeStore.district.toUpperCase()}
                </text>
                {/* Panoramic Glass */}
                <rect
                  x="140"
                  y="62"
                  width="395"
                  height="88"
                  rx="6"
                  fill="url(#glassGrad)"
                  stroke="#818cf8"
                  strokeOpacity="0.7"
                  strokeWidth="1.5"
                />
                {/* Double Automatic Doors */}
                <rect
                  x="552"
                  y="62"
                  width="110"
                  height="100"
                  rx="4"
                  fill="#020617"
                  stroke="#818cf8"
                  strokeWidth="1.5"
                />
                <line x1="607" y1="62" x2="607" y2="162" stroke="#818cf8" strokeOpacity="0.6" />
                <text x="607" y="114" textAnchor="middle" fill="#a5b4fc" fontSize="11" fontWeight="700">
                  SUPERMARKET
                </text>
              </g>
            )}

            {/* Animated Customer Silhouette at Counter */}
            <g className="animate-customer-bob">
              {/* Customer 1 */}
              <circle cx="330" cy="144" r="10" fill="#38bdf8" />
              <path d="M316 176 C316 158 344 158 344 176 Z" fill="#0284c7" />
              {/* Customer 2 (Stage 2+) */}
              {state.stage >= 2 && (
                <>
                  <circle cx="445" cy="146" r="9" fill="#f472b6" />
                  <path d="M432 176 C432 160 458 160 458 176 Z" fill="#db2777" />
                </>
              )}
              {/* Customer 3 (Stage 3) */}
              {state.stage >= 3 && (
                <>
                  <circle cx="595" cy="148" r="9" fill="#a78bfa" />
                  <path d="M582 178 C582 162 608 162 608 178 Z" fill="#7c3aed" />
                </>
              )}
            </g>

            {/* Speech Bubble over Customer when sale/miss occurs */}
            {latestSaleOrMiss && (
              <g>
                <rect
                  x="298"
                  y="94"
                  width="64"
                  height="30"
                  rx="12"
                  fill={latestSaleOrMiss.kind === 'SALE' ? '#064e3b' : '#7f1d1d'}
                  stroke={latestSaleOrMiss.kind === 'SALE' ? '#34d399' : '#f87171'}
                  strokeWidth="1.5"
                />
                <text x="330" y="114" textAnchor="middle" fontSize="15">
                  {latestSaleOrMiss.kind === 'SALE'
                    ? `${latestSaleOrMiss.productEmoji ?? '🛒'} ✓`
                    : `${latestSaleOrMiss.productEmoji ?? '❗'} !`}
                </text>
              </g>
            )}
          </svg>

          {/* Animated Delivery Van Overlay */}
          {hasDelivery && (
            <div className="animate-van-drive pointer-events-none absolute bottom-3 left-4 flex items-center gap-2 rounded-xl border border-sky-400/50 bg-sky-950/90 px-3 py-1.5 text-xs font-semibold text-sky-200 shadow-lg backdrop-blur">
              <Truck className="h-4 w-4 text-sky-400" />
              <span>Фургон поставщика разгружает товар...</span>
            </div>
          )}

          {/* Floating +₽ / Missed Events */}
          <div className="pointer-events-none absolute inset-x-0 top-4 flex flex-col items-center gap-1">
            {recentStoreEvents.slice(0, 3).map((ev) => (
              <div
                key={ev.id}
                className={`animate-float-up rounded-full px-3 py-1 text-xs font-bold shadow-lg backdrop-blur ${
                  ev.kind === 'SALE'
                    ? 'border border-emerald-400/50 bg-emerald-950/90 text-emerald-300'
                    : ev.kind === 'MISSED'
                      ? 'border border-rose-400/50 bg-rose-950/90 text-rose-300'
                      : 'border border-sky-400/50 bg-sky-950/90 text-sky-300'
                }`}
              >
                {ev.productEmoji ? `${ev.productEmoji} ` : ''}
                {ev.label}
              </div>
            ))}
          </div>
        </div>

        {/* Visual Shelves Strip (Real Inventory Fill Levels + Quick +10 Restock) */}
        <div className="mt-3">
          <div className="mb-1.5 flex items-center justify-between text-xs text-slate-400">
            <span className="font-medium text-slate-300">
              Полки витрины ({unlockedProducts.length} поз.) — кликните по товару для быстрой закупки +10 шт.
            </span>
            <span>Заполнено {capacityPct}% склада</span>
          </div>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
            {unlockedProducts.map((product) => {
              const qty = getStoreStock(activeStore, product.id);
              const targetShelf = 25;
              const fillPct = Math.min(100, Math.round((qty / targetShelf) * 100));
              const statusColor =
                qty === 0
                  ? 'border-rose-500/50 bg-rose-950/30'
                  : qty <= 6
                    ? 'border-amber-500/40 bg-amber-950/25'
                    : 'border-slate-700/70 bg-slate-900/80';
              const barColor =
                qty === 0 ? 'bg-rose-500' : qty <= 6 ? 'bg-amber-400' : 'bg-emerald-400';

              return (
                <button
                  key={product.id}
                  type="button"
                  onClick={() => purchaseProduct(activeStore.id, product.id, 10)}
                  title={`Быстрая закупка +10 шт. (${product.purchasePrice * 10} ₽)`}
                  className={`group flex flex-col justify-between rounded-xl border p-2 text-left transition hover:border-emerald-400/60 hover:bg-slate-800/80 ${statusColor}`}
                >
                  <div className="flex items-center justify-between gap-1">
                    <span className="text-base leading-none">{product.emoji}</span>
                    <span
                      className={`text-xs font-bold tabular-nums ${
                        qty === 0
                          ? 'text-rose-400'
                          : qty <= 6
                            ? 'text-amber-300'
                            : 'text-emerald-300'
                      }`}
                    >
                      {qty} шт.
                    </span>
                  </div>
                  <div className="mt-1 truncate text-[11px] font-medium text-slate-200">
                    {product.name}
                  </div>
                  <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
                    <div
                      className={`h-full rounded-full transition-all duration-300 ${barColor}`}
                      style={{ width: `${fillPct}%` }}
                    />
                  </div>
                  <div className="mt-1 flex items-center justify-between text-[10px] text-slate-400">
                    <span>{product.salePrice} ₽</span>
                    <span className="flex items-center gap-0.5 text-emerald-400 opacity-0 transition group-hover:opacity-100">
                      <PackagePlus className="h-3 w-3" /> +10
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Simulation & Time Controls Footer */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-800/80 bg-slate-950/80 px-4 py-3">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
            Симуляция:
          </span>
          <button
            type="button"
            onClick={() => triggerSingleCustomer(activeStore.id)}
            className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-500 px-3 py-1.5 text-xs font-semibold text-slate-950 transition hover:bg-emerald-400 active:scale-95"
          >
            <UserPlus className="h-3.5 w-3.5" />
            +1 покупатель
          </button>
          <button
            type="button"
            onClick={() => runSimulationDays(1)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800 px-3 py-1.5 text-xs font-semibold text-slate-100 transition hover:bg-slate-700 active:scale-95"
          >
            <Play className="h-3.5 w-3.5 text-emerald-400" />
            +1 день
          </button>
          <button
            type="button"
            onClick={() => runSimulationDays(7)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-sky-500/40 bg-sky-950/60 px-3 py-1.5 text-xs font-semibold text-sky-200 transition hover:bg-sky-900/70 active:scale-95"
          >
            <FastForward className="h-3.5 w-3.5 text-sky-400" />
            Симулировать 7 дней
          </button>
          <button
            type="button"
            onClick={() => runSimulationDays(30)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-violet-500/40 bg-violet-950/60 px-3 py-1.5 text-xs font-semibold text-violet-200 transition hover:bg-violet-900/70 active:scale-95"
          >
            <Zap className="h-3.5 w-3.5 text-violet-400" />
            Симулировать 30 дней
          </button>
        </div>

        {/* Live Speed Switcher */}
        <div className="flex items-center gap-1 rounded-lg border border-slate-800 bg-slate-900 p-1">
          {speeds.map((sp) => (
            <button
              key={sp.value}
              type="button"
              onClick={() => setTimeSpeed(sp.value)}
              className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-semibold transition ${
                timeSpeed === sp.value
                  ? sp.value === 0
                    ? 'bg-slate-700 text-white'
                    : 'bg-emerald-500 text-slate-950'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              {sp.value === 0 ? <Pause className="h-3 w-3" /> : <Play className="h-3 w-3" />}
              {sp.label}
            </button>
          ))}
        </div>
      </div>

      {/* Last bulk simulation summary strip */}
      {lastSimSummary && (
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-800/60 bg-slate-900/70 px-4 py-1.5 text-[11px] text-slate-300">
          <span>
            Последняя симуляция ({lastSimSummary.daysSimulated} дн. за {lastSimSummary.elapsedMs} мс):
          </span>
          <div className="flex flex-wrap items-center gap-3 tabular-nums">
            <span className="text-emerald-400">
              Продаж: <strong>{lastSimSummary.salesCount}</strong> ({lastSimSummary.unitsSold} шт.)
            </span>
            <span className="text-emerald-300">
              Выручка: <strong>+{lastSimSummary.revenue.toLocaleString('ru-RU')} ₽</strong>
            </span>
            <span className="text-amber-300">
              Упущено: <strong>{lastSimSummary.missedSalesCount}</strong>
            </span>
            <span className="text-sky-300">
              Автозаказов: <strong>{lastSimSummary.automationExecuted}</strong>
            </span>
          </div>
        </div>
      )}
    </div>
  );
}

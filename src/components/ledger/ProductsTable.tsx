import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  Package,
  Search,
  ShoppingCart,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { getUnlockedProducts } from '../../data/catalog';
import { getDemandMultiplier } from '../../engine/adaptationEngine';
import { getStoreStock, getStoreTotalStock } from '../../engine/economyEngine';
import { useGameStore } from '../../store/useGameStore';

type StockFilter = 'ALL' | 'OUT' | 'LOW' | 'OK';
type SortField = 'name' | 'stock' | 'purchasePrice' | 'salePrice' | 'margin' | 'demand';

export function ProductsTable() {
  const { state, purchaseProduct } = useGameStore();
  const unlockedStores = state.stores.filter((s) => s.unlocked);

  const [storeFilter, setStoreFilter] = useState<string>(
    state.selectedStoreId === 'ALL' ? unlockedStores[0]!.id : state.selectedStoreId
  );
  const [search, setSearch] = useState('');
  const [stockFilter, setStockFilter] = useState<StockFilter>('ALL');
  const [sortField, setSortField] = useState<SortField>('name');
  const [sortAsc, setSortAsc] = useState(true);
  const [customQty, setCustomQty] = useState<Record<string, string>>({});

  const targetStore =
    unlockedStores.find((s) => s.id === storeFilter) ?? unlockedStores[0]!;
  const unlockedProducts = getUnlockedProducts(state.stage);
  const usedSpace = getStoreTotalStock(targetStore);
  const freeSpace = targetStore.capacity - usedSpace;

  const rows = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = unlockedProducts
      .map((product) => {
        const stock = getStoreStock(targetStore, product.id);
        const margin = product.salePrice - product.purchasePrice;
        const marginPct = Math.round((margin / product.purchasePrice) * 100);
        const demand = getDemandMultiplier(state, targetStore.id, product.id);
        return { product, stock, margin, marginPct, demand };
      })
      .filter(({ product, stock }) => {
        if (
          q &&
          !product.name.toLowerCase().includes(q) &&
          !product.id.toLowerCase().includes(q) &&
          !product.category.toLowerCase().includes(q)
        ) {
          return false;
        }
        if (stockFilter === 'OUT') return stock === 0;
        if (stockFilter === 'LOW') return stock > 0 && stock <= 6;
        if (stockFilter === 'OK') return stock > 6;
        return true;
      });

    list.sort((a, b) => {
      let cmp = 0;
      switch (sortField) {
        case 'name':
          cmp = a.product.name.localeCompare(b.product.name, 'ru');
          break;
        case 'stock':
          cmp = a.stock - b.stock;
          break;
        case 'purchasePrice':
          cmp = a.product.purchasePrice - b.product.purchasePrice;
          break;
        case 'salePrice':
          cmp = a.product.salePrice - b.product.salePrice;
          break;
        case 'margin':
          cmp = a.margin - b.margin;
          break;
        case 'demand':
          cmp = a.demand - b.demand;
          break;
      }
      return sortAsc ? cmp : -cmp;
    });

    return list;
  }, [unlockedProducts, targetStore, state, search, stockFilter, sortField, sortAsc]);

  const toggleSort = (field: SortField) => {
    if (sortField === field) {
      setSortAsc((prev) => !prev);
    } else {
      setSortField(field);
      setSortAsc(field === 'name');
    }
  };

  const renderSortIcon = (field: SortField) => {
    if (sortField !== field) return <ArrowUpDown className="h-3 w-3 opacity-40" />;
    return sortAsc ? (
      <ArrowUp className="h-3 w-3 text-emerald-400" />
    ) : (
      <ArrowDown className="h-3 w-3 text-emerald-400" />
    );
  };

  return (
    <div className="space-y-4">
      {/* Filter & Store Selection Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-800 bg-slate-900/80 p-4">
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-500" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Поиск товара, категории, ID..."
              className="w-56 rounded-lg border border-slate-700 bg-slate-950 py-1.5 pr-3 pl-9 text-xs text-white placeholder-slate-500 focus:border-emerald-500 focus:outline-none sm:w-64"
            />
          </div>

          <select
            value={targetStore.id}
            onChange={(e) => setStoreFilter(e.target.value)}
            className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-1.5 text-xs font-medium text-slate-200 focus:border-emerald-500 focus:outline-none"
          >
            {unlockedStores.map((st) => (
              <option key={st.id} value={st.id}>
                {st.name} ({st.district})
              </option>
            ))}
          </select>

          <div className="flex rounded-lg border border-slate-800 bg-slate-950 p-0.5 text-xs">
            {(
              [
                ['ALL', 'Все'],
                ['OUT', 'Пусто (0)'],
                ['LOW', 'Мало (≤6)'],
                ['OK', 'В норме'],
              ] as const
            ).map(([val, label]) => (
              <button
                key={val}
                type="button"
                onClick={() => setStockFilter(val)}
                className={`rounded-md px-2.5 py-1 font-medium transition ${
                  stockFilter === val
                    ? 'bg-slate-800 text-white'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <div className="flex items-center gap-2 text-xs text-slate-300">
          <Package className="h-4 w-4 text-emerald-400" />
          <span>
            Склад: <strong className="text-white">{usedSpace}</strong> / {targetStore.capacity} ед.{' '}
            <span className="text-slate-400">(свободно {freeSpace})</span>
          </span>
        </div>
      </div>

      {/* Desktop Table */}
      <div className="hidden overflow-hidden rounded-2xl border border-slate-800 bg-slate-900/80 md:block">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-800 bg-slate-950/70 text-[11px] uppercase tracking-wider text-slate-400">
              <tr>
                <th className="px-4 py-3">
                  <button
                    type="button"
                    onClick={() => toggleSort('name')}
                    className="inline-flex items-center gap-1 hover:text-white"
                  >
                    Товар {renderSortIcon('name')}
                  </button>
                </th>
                <th className="px-3 py-3 text-right">
                  <button
                    type="button"
                    onClick={() => toggleSort('stock')}
                    className="inline-flex items-center gap-1 hover:text-white"
                  >
                    Остаток {renderSortIcon('stock')}
                  </button>
                </th>
                <th className="px-3 py-3 text-right">
                  <button
                    type="button"
                    onClick={() => toggleSort('purchasePrice')}
                    className="inline-flex items-center gap-1 hover:text-white"
                  >
                    Закупка {renderSortIcon('purchasePrice')}
                  </button>
                </th>
                <th className="px-3 py-3 text-right">
                  <button
                    type="button"
                    onClick={() => toggleSort('salePrice')}
                    className="inline-flex items-center gap-1 hover:text-white"
                  >
                    Продажа {renderSortIcon('salePrice')}
                  </button>
                </th>
                <th className="px-3 py-3 text-right">
                  <button
                    type="button"
                    onClick={() => toggleSort('margin')}
                    className="inline-flex items-center gap-1 hover:text-white"
                  >
                    Маржа {renderSortIcon('margin')}
                  </button>
                </th>
                <th className="px-3 py-3 text-right">
                  <button
                    type="button"
                    onClick={() => toggleSort('demand')}
                    className="inline-flex items-center gap-1 hover:text-white"
                  >
                    Спрос {renderSortIcon('demand')}
                  </button>
                </th>
                <th className="px-4 py-3 text-right">Закупка на склад</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/70">
              {rows.map(({ product, stock, margin, marginPct, demand }) => {
                const qtyVal = Number(customQty[product.id] ?? '15');
                return (
                  <tr key={product.id} className="transition hover:bg-slate-800/40">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2.5">
                        <span className="text-lg">{product.emoji}</span>
                        <div>
                          <div className="font-semibold text-white">{product.name}</div>
                          <div className="text-[11px] text-slate-400">
                            {product.category} • <span className="font-mono">{product.id}</span>
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="px-3 py-3 text-right tabular-nums">
                      <span
                        className={`inline-flex rounded-full px-2.5 py-0.5 font-bold ${
                          stock === 0
                            ? 'bg-rose-500/20 text-rose-300'
                            : stock <= 6
                              ? 'bg-amber-500/20 text-amber-300'
                              : 'bg-emerald-500/15 text-emerald-300'
                        }`}
                      >
                        {stock} шт.
                      </span>
                    </td>
                    <td className="px-3 py-3 text-right font-medium text-slate-300 tabular-nums">
                      {product.purchasePrice} ₽
                    </td>
                    <td className="px-3 py-3 text-right font-semibold text-emerald-300 tabular-nums">
                      {product.salePrice} ₽
                    </td>
                    <td className="px-3 py-3 text-right tabular-nums">
                      <span className="font-semibold text-sky-300">+{margin} ₽</span>{' '}
                      <span className="text-[10px] text-slate-400">({marginPct}%)</span>
                    </td>
                    <td className="px-3 py-3 text-right tabular-nums">
                      <span
                        className={`font-semibold ${
                          demand > 1.05
                            ? 'text-emerald-400'
                            : demand < 0.95
                              ? 'text-amber-400'
                              : 'text-slate-300'
                        }`}
                      >
                        {demand.toFixed(2)}x
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-end gap-1.5">
                        {[5, 10, 25].map((preset) => (
                          <button
                            key={preset}
                            type="button"
                            onClick={() => purchaseProduct(targetStore.id, product.id, preset)}
                            title={`Купить ${preset} шт. за ${(preset * product.purchasePrice).toLocaleString('ru-RU')} ₽`}
                            className="rounded-lg border border-slate-700 bg-slate-800 px-2 py-1 text-[11px] font-semibold text-slate-200 transition hover:border-emerald-500/60 hover:bg-emerald-500/20 hover:text-emerald-200"
                          >
                            +{preset}
                          </button>
                        ))}
                        <div className="flex items-center overflow-hidden rounded-lg border border-slate-700 bg-slate-950">
                          <input
                            type="number"
                            min={1}
                            max={500}
                            value={customQty[product.id] ?? '15'}
                            onChange={(e) =>
                              setCustomQty((prev) => ({ ...prev, [product.id]: e.target.value }))
                            }
                            className="w-12 bg-transparent px-1.5 py-1 text-center text-[11px] text-white focus:outline-none"
                          />
                          <button
                            type="button"
                            onClick={() =>
                              purchaseProduct(targetStore.id, product.id, Math.max(1, qtyVal))
                            }
                            className="inline-flex items-center gap-1 bg-emerald-500 px-2 py-1 text-[11px] font-bold text-slate-950 hover:bg-emerald-400"
                          >
                            <ShoppingCart className="h-3 w-3" />
                            Купить
                          </button>
                        </div>
                      </div>
                    </td>
                  </tr>
                );
              })}
              {rows.length === 0 && (
                <tr>
                  <td colSpan={7} className="px-4 py-8 text-center text-slate-400">
                    По выбранным фильтрам товары не найдены.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Mobile Card View */}
      <div className="grid grid-cols-1 gap-2.5 md:hidden">
        {rows.map(({ product, stock, margin, demand }) => (
          <div
            key={product.id}
            className="rounded-xl border border-slate-800 bg-slate-900/90 p-3.5"
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="text-xl">{product.emoji}</span>
                <div>
                  <div className="text-sm font-semibold text-white">{product.name}</div>
                  <div className="text-[11px] text-slate-400">{product.category}</div>
                </div>
              </div>
              <span
                className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${
                  stock === 0
                    ? 'bg-rose-500/20 text-rose-300'
                    : stock <= 6
                      ? 'bg-amber-500/20 text-amber-300'
                      : 'bg-emerald-500/15 text-emerald-300'
                }`}
              >
                {stock} шт.
              </span>
            </div>
            <div className="mt-2.5 grid grid-cols-3 gap-2 rounded-lg bg-slate-950/70 p-2 text-center text-[11px]">
              <div>
                <div className="text-slate-400">Закупка</div>
                <div className="font-semibold text-slate-200">{product.purchasePrice} ₽</div>
              </div>
              <div>
                <div className="text-slate-400">Продажа</div>
                <div className="font-semibold text-emerald-300">
                  {product.salePrice} ₽ (+{margin})
                </div>
              </div>
              <div>
                <div className="text-slate-400">Спрос</div>
                <div className="font-semibold text-sky-300">{demand.toFixed(2)}x</div>
              </div>
            </div>
            <div className="mt-2.5 flex gap-2">
              {[5, 10, 25].map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => purchaseProduct(targetStore.id, product.id, preset)}
                  className="flex-1 rounded-lg border border-emerald-500/40 bg-emerald-500/15 py-1.5 text-xs font-semibold text-emerald-200"
                >
                  +{preset} ({preset * product.purchasePrice} ₽)
                </button>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

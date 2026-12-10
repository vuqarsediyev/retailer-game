import {
  Award,
  Bot,
  LayoutDashboard,
  Package,
  ReceiptText,
} from 'lucide-react';
import { useState } from 'react';
import { AutomationAdaptationPanel } from './components/AutomationAdaptationPanel';
import { ChecklistDrawer, type AppTab } from './components/ChecklistDrawer';
import { LedgerTable } from './components/ledger/LedgerTable';
import { ProductsTable } from './components/ledger/ProductsTable';
import { OverviewSummaryCards } from './components/OverviewSummaryCards';
import { ProgressionAndAuditPanel } from './components/ProgressionAndAuditPanel';
import { ToastContainer } from './components/ToastContainer';
import { TopBar } from './components/TopBar';
import { StoreScene } from './components/world/StoreScene';
import { useGameStore } from './store/useGameStore';

export function App() {
  const [activeTab, setActiveTab] = useState<AppTab>('overview');
  const { state, stageProgress } = useGameStore();

  const tabs: Array<{
    id: AppTab;
    label: string;
    shortLabel: string;
    icon: typeof LayoutDashboard;
    badge?: string;
  }> = [
    {
      id: 'overview',
      label: 'Обзор и Сцена',
      shortLabel: 'Сцена',
      icon: LayoutDashboard,
    },
    {
      id: 'products',
      label: 'Товары и Закупки',
      shortLabel: 'Товары',
      icon: Package,
    },
    {
      id: 'ledger',
      label: 'Журнал операций (Ledger)',
      shortLabel: 'Журнал',
      icon: ReceiptText,
      badge: String(state.transactions.length),
    },
    {
      id: 'automation',
      label: 'Автоматизация и Адаптация',
      shortLabel: 'Авто / Спрос',
      icon: Bot,
    },
    {
      id: 'roadmap',
      label: 'Развитие и Сверка',
      shortLabel: 'Развитие',
      icon: Award,
      badge: stageProgress.canUpgrade ? '!' : undefined,
    },
  ];

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 pb-16">
      <TopBar onOpenAudit={() => setActiveTab('roadmap')} />
      <ToastContainer />

      <main className="mx-auto max-w-7xl px-4 pt-4">
        {/* Responsive Navigation Tabs */}
        <nav
          className="mb-4 flex gap-1.5 overflow-x-auto rounded-2xl border border-slate-800 bg-slate-900/80 p-1.5"
          aria-label="Основные разделы"
        >
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`inline-flex shrink-0 items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-semibold transition ${
                  isActive
                    ? 'bg-emerald-500 text-slate-950 shadow-md shadow-emerald-500/15'
                    : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                }`}
              >
                <Icon className="h-4 w-4" />
                <span className="hidden sm:inline">{tab.label}</span>
                <span className="sm:hidden">{tab.shortLabel}</span>
                {tab.badge && (
                  <span
                    className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold tabular-nums ${
                      isActive
                        ? 'bg-slate-950/20 text-slate-950'
                        : tab.badge === '!'
                          ? 'bg-emerald-500 text-slate-950'
                          : 'bg-slate-800 text-slate-300'
                    }`}
                  >
                    {tab.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Active Tab Content */}
        {activeTab === 'overview' && (
          <div className="space-y-5">
            <StoreScene />
            <OverviewSummaryCards onNavigate={setActiveTab} />
          </div>
        )}

        {activeTab === 'products' && <ProductsTable />}

        {activeTab === 'ledger' && <LedgerTable />}

        {activeTab === 'automation' && (
          <AutomationAdaptationPanel onGoToRoadmap={() => setActiveTab('roadmap')} />
        )}

        {activeTab === 'roadmap' && <ProgressionAndAuditPanel />}
      </main>

      <ChecklistDrawer onNavigate={setActiveTab} />
    </div>
  );
}

export default App;

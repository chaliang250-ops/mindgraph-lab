import {
  BookOpenCheck,
  Bug,
  Cpu,
  FlaskConical,
  LayoutDashboard,
  Network,
  Sparkles,
} from 'lucide-react';
import type { AiConfig, NavTab } from '../types';

interface NavbarProps {
  activeTab: NavTab;
  onTabChange: (tab: NavTab) => void;
  aiConfig: AiConfig;
  onOpenAiModal: () => void;
}

const NAV_ITEMS: Array<{ id: NavTab; label: string; icon: typeof Network }> = [
  { id: 'graph', label: '知识图谱', icon: Network },
  { id: 'lab', label: '实验工作台', icon: FlaskConical },
  { id: 'vault', label: '错题代码库', icon: Bug },
  { id: 'overview', label: '项目概览', icon: LayoutDashboard },
];

export function Navbar({
  activeTab,
  onTabChange,
  aiConfig,
  onOpenAiModal,
}: NavbarProps) {
  const isRemote = aiConfig.enabled && Boolean(aiConfig.apiKey.trim());

  return (
    <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/90 backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
        {/* Brand */}
        <button
          type="button"
          onClick={() => onTabChange('graph')}
          className="flex items-center gap-2.5 text-left transition-opacity hover:opacity-85"
        >
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-blue-600 to-teal-500 text-white shadow-sm shadow-blue-500/20">
            <BookOpenCheck className="h-5 w-5" />
          </div>
          <div>
            <div className="flex items-center gap-1.5">
              <span className="text-base font-bold tracking-tight text-slate-900">
                智图笔记
              </span>
              <span className="rounded-md bg-blue-50 px-1.5 py-0.5 text-[11px] font-semibold text-blue-700">
                MindGraph Lab
              </span>
            </div>
            <p className="hidden text-[11px] text-slate-500 sm:block">
              AI 知识图谱与理工科实验报告工作台
            </p>
          </div>
        </button>

        {/* Navigation Tabs */}
        <nav className="flex items-center gap-1 rounded-xl bg-slate-100/90 p-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onTabChange(item.id)}
                className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium transition-all ${
                  active
                    ? 'bg-white text-blue-700 shadow-xs'
                    : 'text-slate-600 hover:bg-white/60 hover:text-slate-900'
                }`}
              >
                <Icon className="h-4 w-4" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        {/* AI Engine Status Button */}
        <button
          type="button"
          onClick={onOpenAiModal}
          className={`flex items-center gap-2 rounded-xl border px-3 py-1.5 text-xs font-medium transition-all ${
            isRemote
              ? 'border-teal-200 bg-teal-50 text-teal-700 hover:bg-teal-100'
              : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
          }`}
        >
          {isRemote ? (
            <Sparkles className="h-3.5 w-3.5 text-teal-600" />
          ) : (
            <Cpu className="h-3.5 w-3.5 text-blue-600" />
          )}
          <span>{isRemote ? `已连 ${aiConfig.model || '自定义 API'}` : '本地智能引擎'}</span>
          <span className="rounded bg-white px-1.5 py-0.5 text-[10px] text-slate-500 shadow-2xs">
            配置
          </span>
        </button>
      </div>
    </header>
  );
}

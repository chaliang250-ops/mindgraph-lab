import {
  Bug,
  Command,
  Cpu,
  FlaskConical,
  LayoutDashboard,
  Moon,
  Network,
  Palette,
  Sparkles,
  Sun,
} from 'lucide-react';
import type { AiConfig, NavTab } from '../types';

interface NavbarProps {
  activeTab: NavTab;
  onTabChange: (tab: NavTab) => void;
  aiConfig: AiConfig;
  uiScale: number;
  themeMode: 'light' | 'dark';
  dueReviewCount: number;
  totalNodeCount: number;
  courseCount: number;
  onToggleTheme: () => void;
  onOpenCommandPalette: () => void;
  onOpenAiModal: () => void;
  onOpenAppearanceModal: () => void;
}

const NAV_ITEMS: Array<{ id: NavTab; num: string; label: string; icon: typeof Network }> = [
  { id: 'graph', num: '01', label: '知识图谱', icon: Network },
  { id: 'lab', num: '02', label: '实验工作台', icon: FlaskConical },
  { id: 'vault', num: '03', label: '错题代码库', icon: Bug },
  { id: 'overview', num: '04', label: '总览与曲线', icon: LayoutDashboard },
];

export function Navbar({
  activeTab,
  onTabChange,
  aiConfig,
  uiScale,
  themeMode,
  dueReviewCount,
  totalNodeCount,
  courseCount,
  onToggleTheme,
  onOpenCommandPalette,
  onOpenAiModal,
  onOpenAppearanceModal,
}: NavbarProps) {
  const isRemote = aiConfig.enabled && Boolean(aiConfig.apiKey.trim());
  const telemetrySegments = [
    'MINDGRAPH LAB v1.0',
    `${courseCount} COURSES`,
    `${totalNodeCount} NODES`,
    `${dueReviewCount} DUE FOR REVIEW (<70%)`,
    'PRESS CTRL+K FOR COMMAND PALETTE',
    'CTRL+WHEEL TO ZOOM UI',
    themeMode === 'dark' ? 'THEME: CARBON #232323' : 'THEME: BONE #F1EEE7',
  ];
  const tickerText = `${telemetrySegments.join('  //  ')}  //  `;

  return (
    <header className="sticky top-0 z-30 px-3 pt-2.5 sm:px-5 lg:px-7">
      <div className="mx-auto w-full max-w-[2320px]">
        <div className="arch-halftone-frame overflow-hidden rounded-[12px] p-1">
          <div className="overflow-hidden rounded-[8px] border border-white/12 bg-[#191919] text-[#f1eee7]">
            {/* 主导航行 */}
            <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 sm:px-4">
              {/* 左侧 Brand Mark (斜纹方块 + 标题) */}
              <button
                type="button"
                onClick={() => onTabChange('graph')}
                className="flex shrink-0 items-center gap-2 text-left transition-opacity hover:opacity-85"
              >
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[4px] border border-white/20 bg-[#141414]">
                  <svg viewBox="0 0 24 24" className="h-5 w-5" aria-hidden="true">
                    <path
                      d="M3 8L8 3M3 14L14 3M3 20L20 3M8 21L21 8M14 21L21 14"
                      stroke="#f1eee7"
                      strokeWidth="1.5"
                      strokeLinecap="square"
                      opacity="0.72"
                    />
                    <rect x="15.5" y="4.5" width="4" height="4" rx="1" fill="#ff9100" />
                  </svg>
                </div>
                <div className="leading-tight">
                  <div className="flex items-center gap-1.5">
                    <span className="text-sm font-bold tracking-tight text-[#f1eee7]">
                      CL-智图笔记
                    </span>
                    <span className="rounded-[4px] border border-white/15 bg-white/8 px-1.5 py-0.5 font-mono text-[10px] font-semibold tracking-wider text-[#ff9100]">
                      MINDGRAPH
                    </span>
                  </div>
                  <p className="hidden font-mono text-[9.5px] tracking-wide text-[#8a8882] 2xl:block">
                    AI KNOWLEDGE GRAPH &amp; LAB ARCHITECTURE
                  </p>
                </div>
              </button>

              {/* 中部 4 项建筑风编号导航 */}
              <nav className="flex flex-wrap items-center gap-0.5 rounded-[6px] border border-white/10 bg-[#141414] p-1 xl:gap-1">
                {NAV_ITEMS.map((item) => {
                  const Icon = item.icon;
                  const active = activeTab === item.id;
                  const hasReviewDot = item.id === 'overview' && dueReviewCount > 0;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => onTabChange(item.id)}
                      title={
                        hasReviewDot
                          ? `${dueReviewCount} 个知识点记忆保留率低于 70%，建议及时打卡`
                          : undefined
                      }
                      className={`relative flex items-center gap-1.5 rounded-[4px] px-2 py-1.5 text-xs font-medium transition-colors xl:px-2.5 ${
                        active
                          ? 'bg-white/14 text-[#f1eee7]'
                          : 'text-[#9e9b93] hover:bg-white/6 hover:text-[#f1eee7]'
                      }`}
                    >
                      <span
                        className={`font-mono text-[10px] ${
                          active ? 'text-[#ff9100]' : 'text-[#7c7a74]'
                        }`}
                      >
                        {item.num}
                      </span>
                      <Icon className="h-3.5 w-3.5 shrink-0" />
                      <span className="whitespace-nowrap">{item.label}</span>
                      {hasReviewDot && (
                        <span
                          className="ml-0.5 inline-block h-1.5 w-1.5 rounded-full bg-[#ff9100]"
                          aria-label={`${dueReviewCount} 项待复习`}
                        />
                      )}
                      {active && (
                        <span className="absolute right-2 bottom-0.5 left-2 h-[1.5px] rounded-full bg-[#ff9100]" />
                      )}
                    </button>
                  );
                })}
              </nav>

              {/* 右侧控制组 */}
              <div className="flex shrink-0 items-center gap-1.5">
                <button
                  type="button"
                  onClick={onOpenCommandPalette}
                  title="打开全局命令面板 (Ctrl+K)"
                  className="flex items-center gap-1.5 rounded-[4px] border border-white/15 bg-[#141414] px-2 py-1.5 font-mono text-[11px] font-medium text-[#cbcbcb] transition-colors hover:border-[#ff9100]/60 hover:text-[#f1eee7]"
                >
                  <Command className="h-3 w-3 text-[#ff9100]" />
                  <span className="hidden 2xl:inline">搜索</span>
                  <span className="arch-kbd-dark">Ctrl K</span>
                </button>

                <button
                  type="button"
                  onClick={onToggleTheme}
                  title={
                    themeMode === 'dark'
                      ? '切换至建筑暖纸浅色主题 (#F1EEE7)'
                      : '切换至碳黑极客深色主题 (#232323)'
                  }
                  aria-label="切换明暗主题"
                  className="flex items-center justify-center rounded-[4px] border border-white/15 bg-[#141414] p-1.5 text-[#f1eee7] transition-colors hover:border-[#ff9100]/60 hover:text-[#ff9100]"
                >
                  {themeMode === 'dark' ? (
                    <Sun className="h-3.5 w-3.5 text-[#ff9100]" />
                  ) : (
                    <Moon className="h-3.5 w-3.5 text-[#cbcbcb]" />
                  )}
                </button>

                <button
                  type="button"
                  onClick={onOpenAppearanceModal}
                  title="自定义背景与 UI 缩放（支持 Ctrl+滚轮）"
                  className="flex items-center gap-1.5 rounded-[4px] border border-white/15 bg-[#141414] px-2 py-1.5 text-xs font-medium text-[#cbcbcb] transition-colors hover:border-white/35 hover:text-[#f1eee7]"
                >
                  <Palette className="h-3.5 w-3.5 text-[#ff9100]" />
                  <span className="hidden sm:inline">外观</span>
                  <span className="rounded-[3px] bg-white/10 px-1 py-0.5 font-mono text-[10px] font-semibold text-[#f1eee7]">
                    {Math.round(uiScale * 100)}%
                  </span>
                </button>

                <button
                  type="button"
                  onClick={onOpenAiModal}
                  className={`flex items-center gap-1.5 rounded-[4px] border px-2 py-1.5 text-xs font-medium transition-colors ${
                    isRemote
                      ? 'border-emerald-500/40 bg-emerald-500/12 text-emerald-200 hover:bg-emerald-500/20'
                      : 'border-white/15 bg-[#141414] text-[#cbcbcb] hover:border-white/35 hover:text-[#f1eee7]'
                  }`}
                >
                  <span
                    className={`h-1.5 w-1.5 rounded-full ${
                      isRemote ? 'bg-emerald-400' : 'bg-[#ff9100]'
                    }`}
                  />
                  {isRemote ? (
                    <Sparkles className="h-3.5 w-3.5 text-emerald-300" />
                  ) : (
                    <Cpu className="h-3.5 w-3.5 text-[#cbcbcb]" />
                  )}
                  <span className="hidden lg:inline">
                    {isRemote ? `${aiConfig.model || 'API'}` : '本地引擎'}
                  </span>
                  <span className="rounded-[3px] bg-white/10 px-1 py-0.5 font-mono text-[10px] text-[#cbcbcb]">
                    BYOK
                  </span>
                </button>
              </div>
            </div>

            {/* 底部等宽状态跑马条 */}
            <div
              className={`arch-marquee-wrap overflow-hidden border-t px-3 py-1 font-mono text-[10px] font-medium tracking-widest uppercase ${
                themeMode === 'dark'
                  ? 'border-white/10 bg-[#232323] text-[#cbcbcb]'
                  : 'border-black/15 bg-[#f1eee7] text-[#232323]'
              }`}
            >
              <div className="arch-marquee-track whitespace-nowrap">
                <span className="pr-8">{tickerText}</span>
                <span className="pr-8" aria-hidden="true">
                  {tickerText}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </header>
  );
}

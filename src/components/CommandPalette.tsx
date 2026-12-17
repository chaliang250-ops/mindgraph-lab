import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  Bug,
  Check,
  Command,
  Cpu,
  FlaskConical,
  LayoutDashboard,
  Moon,
  Network,
  Palette,
  RotateCcw,
  Search,
  Sun,
  Tag,
} from 'lucide-react';
import type { CourseGraph, DebugEntry, MasteryStatus, NavTab } from '../types';
import { calcRetention } from '../utils/ebbinghaus';

interface CommandPaletteProps {
  isOpen: boolean;
  onClose: () => void;
  courses: CourseGraph[];
  debugEntries: DebugEntry[];
  themeMode: 'light' | 'dark';
  onNavigateTab: (tab: NavTab) => void;
  onLocateNode: (courseId: string, nodeId: string) => void;
  onLocateVaultTag: (tag: string) => void;
  onReviewNode: (courseId: string, nodeId: string) => void;
  onToggleTheme: () => void;
  onOpenAppearance: () => void;
  onOpenAi: () => void;
  onResetScale: () => void;
}

interface PaletteItem {
  id: string;
  group: string;
  title: string;
  subtitle: string;
  keywords: string;
  badge?: string;
  badgeTone?: 'accent' | 'emerald' | 'rose' | 'neutral';
  icon: React.ReactNode;
  onSelect: () => void;
}

const MASTERY_TONE: Record<MasteryStatus, 'emerald' | 'rose' | 'accent'> = {
  mastered: 'emerald',
  weak: 'rose',
  review: 'accent',
};

const MASTERY_LABEL: Record<MasteryStatus, string> = {
  mastered: '已掌握',
  weak: '薄弱点',
  review: '待复习',
};

export function CommandPalette({
  isOpen,
  onClose,
  courses,
  debugEntries,
  themeMode,
  onNavigateTab,
  onLocateNode,
  onLocateVaultTag,
  onReviewNode,
  onToggleTheme,
  onOpenAppearance,
  onOpenAi,
  onResetScale,
}: CommandPaletteProps) {
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (isOpen) {
      setQuery('');
      setActiveIndex(0);
      window.setTimeout(() => inputRef.current?.focus(), 20);
    }
  }, [isOpen]);

  const urgentNode = useMemo(() => {
    let lowest: { courseId: string; courseName: string; nodeId: string; label: string; retention: number } | null =
      null;
    for (const c of courses) {
      for (const n of c.nodes) {
        const ret = calcRetention(n);
        if (!lowest || ret.retention < lowest.retention) {
          lowest = {
            courseId: c.id,
            courseName: c.name,
            nodeId: n.id,
            label: n.label,
            retention: ret.retention,
          };
        }
      }
    }
    return lowest;
  }, [courses]);

  const allItems = useMemo<PaletteItem[]>(() => {
    const items: PaletteItem[] = [];

    // 1. 快捷操作
    if (urgentNode) {
      items.push({
        id: 'act-urgent-review',
        group: 'ACTIONS // 快捷动作',
        title: `打卡最紧急待复习节点：${urgentNode.label}`,
        subtitle: `${urgentNode.courseName} · 当前保留率 ${urgentNode.retention}%`,
        keywords: `review checkin 打卡 复习 ${urgentNode.label} ${urgentNode.courseName}`,
        badge: `${urgentNode.retention}%`,
        badgeTone: urgentNode.retention < 70 ? 'rose' : 'accent',
        icon: <Check className="h-3.5 w-3.5 text-[#ff9100]" />,
        onSelect: () => {
          onReviewNode(urgentNode.courseId, urgentNode.nodeId);
          onClose();
        },
      });
    }

    items.push(
      {
        id: 'act-theme',
        group: 'ACTIONS // 快捷动作',
        title: themeMode === 'light' ? '切换为碳黑工作台深色模式 (#232323)' : '切换为建筑暖纸浅色模式 (#F1EEE7)',
        subtitle: '全局切换建筑明暗主题',
        keywords: 'theme dark light 主题 暗黑 浅色 暖纸 碳黑',
        badge: themeMode === 'light' ? 'TO DARK' : 'TO LIGHT',
        badgeTone: 'neutral',
        icon:
          themeMode === 'light' ? (
            <Moon className="h-3.5 w-3.5 text-[#ff9100]" />
          ) : (
            <Sun className="h-3.5 w-3.5 text-[#ff9100]" />
          ),
        onSelect: () => {
          onToggleTheme();
          onClose();
        },
      },
      {
        id: 'act-appearance',
        group: 'ACTIONS // 快捷动作',
        title: '打开界面外观、壁纸与缩放设置',
        subtitle: '支持自定义壁纸上传与 Ctrl+滚轮 无损缩放',
        keywords: 'appearance wallpaper background scale 外观 壁纸 背景 缩放',
        badge: 'PREFS',
        badgeTone: 'neutral',
        icon: <Palette className="h-3.5 w-3.5 text-[#cbcbcb]" />,
        onSelect: () => {
          onClose();
          onOpenAppearance();
        },
      },
      {
        id: 'act-ai',
        group: 'ACTIONS // 快捷动作',
        title: '配置自定义 AI 模型接口 (BYOK)',
        subtitle: 'DeepSeek / SiliconFlow / OpenAI 兼容或本地静态分析',
        keywords: 'ai api key deepseek model 模型 配置',
        badge: 'BYOK',
        badgeTone: 'neutral',
        icon: <Cpu className="h-3.5 w-3.5 text-[#cbcbcb]" />,
        onSelect: () => {
          onClose();
          onOpenAi();
        },
      },
      {
        id: 'act-reset-scale',
        group: 'ACTIONS // 快捷动作',
        title: '重置全局 UI 缩放至 100%',
        subtitle: '恢复默认 16px 基准字号',
        keywords: 'reset scale zoom 重置 缩放 100%',
        badge: '100%',
        badgeTone: 'neutral',
        icon: <RotateCcw className="h-3.5 w-3.5 text-[#cbcbcb]" />,
        onSelect: () => {
          onResetScale();
          onClose();
        },
      },
    );

    // 2. 工作区视图
    items.push(
      {
        id: 'tab-graph',
        group: 'VIEWS // 工作区切换',
        title: '01 知识图谱 (Knowledge Graph)',
        subtitle: '课程前置拓扑画布与节点详情检查器',
        keywords: 'graph 图谱 课程 视图',
        badge: '01',
        badgeTone: 'neutral',
        icon: <Network className="h-3.5 w-3.5 text-[#f1eee7]" />,
        onSelect: () => {
          onNavigateTab('graph');
          onClose();
        },
      },
      {
        id: 'tab-lab',
        group: 'VIEWS // 工作区切换',
        title: '02 实验工作台 (Lab Workbench)',
        subtitle: '学术合规双闸门代码审校与 Word/Markdown 导出',
        keywords: 'lab workbench 实验 报告 代码 工作台',
        badge: '02',
        badgeTone: 'neutral',
        icon: <FlaskConical className="h-3.5 w-3.5 text-[#f1eee7]" />,
        onSelect: () => {
          onNavigateTab('lab');
          onClose();
        },
      },
      {
        id: 'tab-vault',
        group: 'VIEWS // 工作区切换',
        title: '03 错题代码库 (Debug Vault)',
        subtitle: 'Before/After Diff 对比与高频标签联动',
        keywords: 'debug vault 错题 代码库 diff 标签',
        badge: '03',
        badgeTone: 'neutral',
        icon: <Bug className="h-3.5 w-3.5 text-[#f1eee7]" />,
        onSelect: () => {
          onNavigateTab('vault');
          onClose();
        },
      },
      {
        id: 'tab-overview',
        group: 'VIEWS // 工作区切换',
        title: '04 总览与曲线 (Overview & Ebbinghaus)',
        subtitle: '全站掌握度分布、艾宾浩斯遗忘曲线与 JSON 备份',
        keywords: 'overview ebbinghaus 总览 曲线 遗忘 备份',
        badge: '04',
        badgeTone: 'neutral',
        icon: <LayoutDashboard className="h-3.5 w-3.5 text-[#ff9100]" />,
        onSelect: () => {
          onNavigateTab('overview');
          onClose();
        },
      },
    );

    // 3. 全部课程知识节点
    for (const c of courses) {
      for (const n of c.nodes) {
        const ret = calcRetention(n);
        items.push({
          id: `node-${c.id}-${n.id}`,
          group: 'NODES // 知识节点定位',
          title: n.label,
          subtitle: `${c.code} ${c.name} · ${n.chapter} · 保留率 ${ret.retention}%`,
          keywords: `${n.label} ${c.name} ${c.code} ${n.chapter} ${n.keyPoints.join(' ')} ${MASTERY_LABEL[n.mastery]}`,
          badge: `${MASTERY_LABEL[n.mastery]} · ${ret.retention}%`,
          badgeTone: MASTERY_TONE[n.mastery],
          icon: <ArrowRight className="h-3.5 w-3.5 text-[#9e9b93]" />,
          onSelect: () => {
            onLocateNode(c.id, n.id);
            onClose();
          },
        });
      }
    }

    // 4. 错题记录与标签
    const seenTags = new Set<string>();
    for (const d of debugEntries) {
      for (const t of d.tags) seenTags.add(t);
      const course = courses.find((c) => c.id === d.courseId);
      items.push({
        id: `dbg-${d.id}`,
        group: 'DEBUG // 错题记录与标签',
        title: d.title,
        subtitle: `${course?.name || '专业课'} · ${d.errorMessage}`,
        keywords: `${d.title} ${d.errorMessage} ${d.rootCause} ${d.tags.join(' ')} ${d.language}`,
        badge: d.language,
        badgeTone: 'rose',
        icon: <Bug className="h-3.5 w-3.5 text-rose-400" />,
        onSelect: () => {
          onLocateNode(d.courseId, d.nodeId);
          onClose();
        },
      });
    }

    for (const tag of seenTags) {
      items.push({
        id: `tag-${tag}`,
        group: 'DEBUG // 错题记录与标签',
        title: `按标签筛选错题：#${tag}`,
        subtitle: '跳转至错题代码库并按该标签过滤',
        keywords: `tag 标签 #${tag} ${tag}`,
        badge: 'TAG',
        badgeTone: 'accent',
        icon: <Tag className="h-3.5 w-3.5 text-[#ff9100]" />,
        onSelect: () => {
          onLocateVaultTag(tag);
          onClose();
        },
      });
    }

    return items;
  }, [
    courses,
    debugEntries,
    onClose,
    onLocateNode,
    onLocateVaultTag,
    onNavigateTab,
    onOpenAi,
    onOpenAppearance,
    onResetScale,
    onReviewNode,
    onToggleTheme,
    themeMode,
    urgentNode,
  ]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) {
      return allItems.slice(0, 18);
    }
    const tokens = q.split(/\s+/).filter(Boolean);
    return allItems
      .filter((item) => {
        const hay = `${item.title} ${item.subtitle} ${item.keywords}`.toLowerCase();
        return tokens.every((tk) => hay.includes(tk));
      })
      .slice(0, 24);
  }, [allItems, query]);

  useEffect(() => {
    setActiveIndex(0);
  }, [query]);

  useEffect(() => {
    if (!isOpen) return;
    const el = listRef.current?.querySelector(`[data-idx="${activeIndex}"]`);
    el?.scrollIntoView({ block: 'nearest' });
  }, [activeIndex, isOpen]);

  if (!isOpen) return null;

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      onClose();
      return;
    }
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIndex((prev) => (filtered.length > 0 ? (prev + 1) % filtered.length : 0));
      return;
    }
    if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIndex((prev) =>
        filtered.length > 0 ? (prev - 1 + filtered.length) % filtered.length : 0,
      );
      return;
    }
    if (e.key === 'Enter' && filtered[activeIndex]) {
      e.preventDefault();
      filtered[activeIndex].onSelect();
    }
  };

  let lastGroup = '';

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-black/60 px-4 pt-[10vh] backdrop-blur-[3px]"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className="arch-halftone-frame w-full max-w-2xl rounded-[12px] p-1.5"
        onKeyDown={handleKeyDown}
      >
        <div className="overflow-hidden rounded-[8px] border border-white/15 bg-[#191919] text-[#f1eee7]">
          {/* 搜索栏 */}
          <div className="flex items-center gap-2.5 border-b border-white/12 px-4 py-3">
            <Search className="h-4 w-4 shrink-0 text-[#ff9100]" />
            <input
              ref={inputRef}
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="输入课程节点、错题关键词、#标签 或操作指令..."
              className="w-full bg-transparent text-sm text-[#f1eee7] placeholder:text-[#8a8882] focus:outline-none"
            />
            <button
              type="button"
              onClick={onClose}
              className="arch-kbd-dark shrink-0 cursor-pointer hover:border-white/40"
            >
              ESC
            </button>
          </div>

          {/* 候选列表 */}
          <div ref={listRef} className="max-h-[54vh] overflow-y-auto px-2 py-2">
            {filtered.length === 0 ? (
              <div className="py-12 text-center">
                <p className="font-mono text-xs uppercase tracking-wider text-[#8a8882]">
                  NO MATCHING NODE OR COMMAND
                </p>
                <p className="mt-1 text-xs text-[#cbcbcb]">
                  试试搜索「链表」「死锁」「图谱」「深色」或「打卡」
                </p>
              </div>
            ) : (
              filtered.map((item, idx) => {
                const showGroup = item.group !== lastGroup;
                lastGroup = item.group;
                const active = idx === activeIndex;
                const badgeClass =
                  item.badgeTone === 'emerald'
                    ? 'border-emerald-500/30 bg-emerald-500/15 text-emerald-300'
                    : item.badgeTone === 'rose'
                    ? 'border-rose-500/30 bg-rose-500/15 text-rose-300'
                    : item.badgeTone === 'accent'
                    ? 'border-[#ff9100]/40 bg-[#ff9100]/15 text-[#ff9100]'
                    : 'border-white/15 bg-white/8 text-[#cbcbcb]';

                return (
                  <div key={item.id}>
                    {showGroup && (
                      <div className="px-2.5 pt-2.5 pb-1 font-mono text-[10px] font-semibold tracking-widest text-[#8a8882]">
                        {item.group}
                      </div>
                    )}
                    <button
                      type="button"
                      data-idx={idx}
                      onMouseEnter={() => setActiveIndex(idx)}
                      onClick={item.onSelect}
                      className={`flex w-full items-center justify-between gap-3 rounded-[4px] border px-2.5 py-2 text-left transition-colors ${
                        active
                          ? 'border-[#ff9100]/60 bg-white/10 text-[#f1eee7]'
                          : 'border-transparent text-[#cbcbcb] hover:bg-white/5'
                      }`}
                    >
                      <div className="flex min-w-0 items-center gap-2.5">
                        <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-[4px] border border-white/12 bg-[#141414]">
                          {item.icon}
                        </span>
                        <div className="min-w-0">
                          <p className="truncate text-xs font-semibold text-[#f1eee7]">
                            {item.title}
                          </p>
                          <p className="truncate text-[11px] text-[#8a8882]">{item.subtitle}</p>
                        </div>
                      </div>
                      {item.badge && (
                        <span
                          className={`shrink-0 rounded-[4px] border px-2 py-0.5 font-mono text-[10px] font-semibold ${badgeClass}`}
                        >
                          {item.badge}
                        </span>
                      )}
                    </button>
                  </div>
                );
              })
            )}
          </div>

          {/* 底部快捷键栏 */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/12 bg-[#141414] px-4 py-2 font-mono text-[10px] text-[#8a8882]">
            <div className="flex items-center gap-3">
              <span className="inline-flex items-center gap-1">
                <span className="arch-kbd-dark">↑</span>
                <span className="arch-kbd-dark">↓</span>
                <span>选择</span>
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="arch-kbd-dark">ENTER</span>
                <span>执行 / 定位</span>
              </span>
            </div>
            <span className="inline-flex items-center gap-1 text-[#cbcbcb]">
              <Command className="h-3 w-3 text-[#ff9100]" />
              <span>MINDGRAPH COMMAND PALETTE</span>
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}

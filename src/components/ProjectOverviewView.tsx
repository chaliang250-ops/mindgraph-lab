import { useMemo, useRef, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  BookOpen,
  BrainCircuit,
  Bug,
  Check,
  Download,
  Layers,
  RotateCcw,
  ShieldAlert,
  Sparkles,
  Tag,
  Upload,
} from 'lucide-react';
import type { AppState, GraphNode } from '../types';
import { downloadTextFile } from '../services/aiEngine';
import { exportBackupJson } from '../services/storage';
import { buildEbbinghausCurves, calcRetention, type RetentionInfo } from '../utils/ebbinghaus';

interface ProjectOverviewViewProps {
  state: AppState;
  isDark: boolean;
  onResetSeed: () => void;
  onImportJson: (jsonText: string) => void;
  onOpenAiModal: () => void;
  onReviewNode: (courseId: string, nodeId: string) => void;
  onLocateNode: (courseId: string, nodeId: string) => void;
}

interface NodeWithRetention {
  courseId: string;
  courseName: string;
  node: GraphNode;
  info: RetentionInfo;
}

export function ProjectOverviewView({
  state,
  isDark,
  onResetSeed,
  onImportJson,
  onOpenAiModal,
  onReviewNode,
  onLocateNode,
}: ProjectOverviewViewProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [hoveredPoint, setHoveredPoint] = useState<NodeWithRetention | null>(null);

  const stats = useMemo(() => {
    let totalNodes = 0;
    let masteredCount = 0;
    let reviewCount = 0;
    let weakCount = 0;

    const allNodes: NodeWithRetention[] = [];
    const weakNodes: Array<{ courseId: string; courseName: string; node: GraphNode }> = [];

    for (const c of state.courses) {
      for (const n of c.nodes) {
        totalNodes += 1;
        if (n.mastery === 'mastered') masteredCount += 1;
        else if (n.mastery === 'review') reviewCount += 1;
        else {
          weakCount += 1;
          weakNodes.push({ courseId: c.id, courseName: c.name, node: n });
        }
        allNodes.push({
          courseId: c.id,
          courseName: c.name,
          node: n,
          info: calcRetention(n),
        });
      }
    }

    const sortedReviewQueue = [...allNodes].sort((a, b) => a.info.retention - b.info.retention);
    const avgRetention =
      allNodes.length > 0
        ? Math.round(allNodes.reduce((s, item) => s + item.info.retention, 0) / allNodes.length)
        : 100;

    const tagMap = new Map<string, number>();
    for (const d of state.debugEntries) {
      for (const t of d.tags) {
        tagMap.set(t, (tagMap.get(t) || 0) + 1);
      }
    }
    const topTags = Array.from(tagMap.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 8);

    const dueCount = sortedReviewQueue.filter((i) => i.info.retention < 70).length;

    return {
      totalNodes,
      masteredCount,
      reviewCount,
      weakCount,
      dueCount,
      masteryRate: totalNodes > 0 ? Math.round((masteredCount / totalNodes) * 100) : 0,
      avgRetention,
      allNodes,
      sortedReviewQueue,
      weakNodes,
      topTags,
    };
  }, [state.courses, state.debugEntries]);

  // 环形图参数（r=48, circumference ≈ 301.59）
  const R = 48;
  const C = 2 * Math.PI * R;
  const totalSafe = Math.max(1, stats.totalNodes);
  const segMastered = (stats.masteredCount / totalSafe) * C;
  const segReview = (stats.reviewCount / totalSafe) * C;
  const segWeak = (stats.weakCount / totalSafe) * C;

  // 艾宾浩斯 SVG 坐标系
  const curveData = useMemo(() => buildEbbinghausCurves(), []);
  const W = 640;
  const H = 260;
  const PAD_L = 44;
  const PAD_R = 20;
  const PAD_T = 18;
  const PAD_B = 34;
  const plotW = W - PAD_L - PAD_R;
  const plotH = H - PAD_T - PAD_B;
  const xOf = (day: number) => PAD_L + (Math.min(15, Math.max(0, day)) / 15) * plotW;
  const yOf = (ret: number) => PAD_T + ((100 - Math.min(100, Math.max(0, ret))) / 100) * plotH;

  const naturalPath = curveData
    .map(
      (p, idx) =>
        `${idx === 0 ? 'M' : 'L'} ${xOf(p.day).toFixed(1)} ${yOf(p.naturalRetention).toFixed(1)}`,
    )
    .join(' ');
  const spacedPath = curveData
    .map(
      (p, idx) =>
        `${idx === 0 ? 'M' : 'L'} ${xOf(p.day).toFixed(1)} ${yOf(p.spacedRetention).toFixed(1)}`,
    )
    .join(' ');

  const svgGridStroke = isDark ? 'rgba(255,255,255,0.1)' : 'rgba(35,35,35,0.12)';
  const svgVGridStroke = isDark ? 'rgba(255,255,255,0.05)' : 'rgba(35,35,35,0.06)';
  const svgLabelMuted = isDark ? '#8a8882' : '#7c7a74';
  const svgDotStroke = isDark ? '#191919' : '#faf8f4';
  const svgDonutTrack = isDark ? '#2b2b2b' : '#e2ddd1';
  const svgDonutText = isDark ? '#f1eee7' : '#232323';

  const handleExportBackup = () => {
    const json = exportBackupJson(state);
    downloadTextFile(
      `mindgraph-lab-backup-${new Date().toISOString().slice(0, 10)}.json`,
      json,
      'application/json;charset=utf-8',
    );
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    onImportJson(text);
    e.target.value = '';
  };

  return (
    <div className="arch-fade-in mx-auto w-full max-w-[2320px] space-y-5 px-3 py-4 sm:px-5 lg:px-7">
      {/* 顶部标志性票据切口 Hero 卡 (Content Architecture SOTD Ticket Blueprint) */}
      <div className="arch-ticket-card rounded-lg">
        {/* 桌面端中间虚线接缝半圆切口 */}
        <span className="arch-ticket-notch-top hidden lg:block lg:left-[58.3333%] lg:-translate-x-1/2" />
        <span className="arch-ticket-notch-bottom hidden lg:block lg:left-[58.3333%] lg:-translate-x-1/2" />

        <div className="grid grid-cols-1 lg:grid-cols-12">
          {/* 左半区：大字号核心指标 */}
          <div className="flex flex-col justify-between p-6 lg:col-span-7 lg:border-r lg:border-dashed lg:border-white/20">
            <div>
              <div className="inline-flex items-center gap-1.5 rounded-[4px] border border-white/15 bg-white/6 px-2.5 py-1 font-mono text-[10px] font-semibold tracking-widest text-[#ff9100] uppercase">
                <Sparkles className="h-3 w-3" />
                <span>04 // SYSTEM OVERVIEW &amp; EBBINGHAUS</span>
              </div>
              <h1 className="mt-3 text-xl font-bold tracking-tight text-[#f1eee7] sm:text-2xl">
                CL-智图笔记 MindGraph Lab · 学情与记忆巩固看板
              </h1>
              <p className="mt-1.5 max-w-2xl text-xs leading-relaxed text-[#cbcbcb]">
                实时量化各专业课知识图谱掌握比例与 7 阶艾宾浩斯遗忘衰减状态，精准定位低于 70% 预警阈值的薄弱节点并驱动复盘闭环。
              </p>
            </div>

            <div className="mt-5 flex flex-wrap items-end gap-8 border-t border-white/10 pt-4">
              <div>
                <p className="font-mono text-[10px] tracking-widest text-[#8a8882] uppercase">
                  AVG MEMORY RETENTION
                </p>
                <p className="mt-0.5 font-mono text-4xl font-semibold tracking-tight text-[#f1eee7] tabular-nums sm:text-5xl">
                  {stats.avgRetention}
                  <span className="ml-0.5 text-xl text-[#ff9100]">%</span>
                </p>
              </div>
              <div>
                <p className="font-mono text-[10px] tracking-widest text-[#8a8882] uppercase">
                  MASTERY COVERAGE
                </p>
                <p className="mt-0.5 font-mono text-4xl font-semibold tracking-tight text-[#f1eee7] tabular-nums sm:text-5xl">
                  {stats.masteryRate}
                  <span className="ml-0.5 text-xl text-emerald-400">%</span>
                </p>
              </div>
            </div>
          </div>

          {/* 右半区：编号状态清单 + 票据切口双瓣按钮 */}
          <div className="flex flex-col justify-between border-t border-dashed border-white/20 p-6 lg:col-span-5 lg:border-t-0">
            <div className="divide-y divide-white/10 font-mono text-xs">
              <div className="flex items-center justify-between py-2">
                <span className="text-[#8a8882]">01 // ACTIVE COURSES</span>
                <span className="font-bold text-[#f1eee7]">{state.courses.length} 门专业课</span>
              </div>
              <div className="flex items-center justify-between py-2">
                <span className="text-[#8a8882]">02 // MASTERED NODES</span>
                <span className="font-bold text-emerald-400">
                  {stats.masteredCount} / {stats.totalNodes} 节点
                </span>
              </div>
              <div className="flex items-center justify-between py-2">
                <span className="text-[#8a8882]">03 // DUE FOR REVIEW (&lt;70%)</span>
                <span className="font-bold text-[#ff9100]">{stats.dueCount} 项待巩固</span>
              </div>
              <div className="flex items-center justify-between py-2">
                <span className="text-[#8a8882]">04 // DEBUG VAULT / REPORTS</span>
                <span className="font-bold text-[#f1eee7]">
                  {state.debugEntries.length} 条 / {state.reportHistory.length} 份
                </span>
              </div>
            </div>

            <div className="mt-5 flex items-center justify-between gap-3">
              <span className="font-mono text-[10px] text-[#8a8882]">
                {state.aiConfig.enabled && state.aiConfig.apiKey
                  ? `ACTIVE: ${state.aiConfig.model}`
                  : 'ENGINE: LOCAL STATIC'}
              </span>

              {/* 仿 SOTD 双瓣票据切口 CTA 按钮 */}
              <button
                type="button"
                onClick={onOpenAiModal}
                className="group relative inline-flex items-stretch overflow-hidden rounded-[4px] bg-[#f1eee7] font-mono text-xs font-bold text-[#191919] transition-colors hover:bg-[#ff9100]"
              >
                <span className="border-r border-dashed border-[#191919]/30 px-3 py-2">
                  配置 AI
                </span>
                <span className="flex items-center gap-1.5 px-3 py-2">
                  <span>BYOK</span>
                  <span className="h-1.5 w-1.5 rounded-full bg-[#ff9100] group-hover:bg-[#191919]" />
                </span>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Row 1: 4 列 Bento KPI 条 */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div className="arch-panel rounded-lg p-4">
          <div className="flex items-center justify-between text-[var(--ink-muted)]">
            <span className="font-mono text-[10px] font-semibold tracking-wider uppercase">
              01 // 专业课程图谱
            </span>
            <BookOpen className="h-4 w-4 text-[#ff9100]" />
          </div>
          <p className="mt-2 font-mono text-2xl font-bold text-[var(--ink-primary)] tabular-nums">
            {state.courses.length} <span className="text-xs font-normal text-[var(--ink-muted)]">门</span>
          </p>
          <p className="mt-1 text-xs text-[var(--ink-muted)]">含预置核心课 + 笔记生图</p>
        </div>

        <div className="arch-panel rounded-lg p-4">
          <div className="flex items-center justify-between text-[var(--ink-muted)]">
            <span className="font-mono text-[10px] font-semibold tracking-wider uppercase">
              02 // 知识节点总览
            </span>
            <Layers className="h-4 w-4 text-emerald-500" />
          </div>
          <p className="mt-2 font-mono text-2xl font-bold text-[var(--ink-primary)] tabular-nums">
            {stats.totalNodes} <span className="text-xs font-normal text-[var(--ink-muted)]">个</span>
          </p>
          <p className="mt-1 text-xs text-[var(--ink-muted)]">
            已掌握 {stats.masteredCount} ({stats.masteryRate}%) · 薄弱 {stats.weakCount}
          </p>
        </div>

        <div className="arch-panel rounded-lg p-4">
          <div className="flex items-center justify-between text-[var(--ink-muted)]">
            <span className="font-mono text-[10px] font-semibold tracking-wider uppercase">
              03 // 遗忘预警节点
            </span>
            <BrainCircuit className="h-4 w-4 text-[#ff9100]" />
          </div>
          <p className="mt-2 font-mono text-2xl font-bold text-[#ff9100] tabular-nums">
            {stats.dueCount} <span className="text-xs font-normal text-[var(--ink-muted)]">项</span>
          </p>
          <p className="mt-1 text-xs text-[var(--ink-muted)]">低于 70% 建议复习临界线</p>
        </div>

        <div className="arch-panel rounded-lg p-4">
          <div className="flex items-center justify-between text-[var(--ink-muted)]">
            <span className="font-mono text-[10px] font-semibold tracking-wider uppercase">
              04 // 错题 / 实验报告
            </span>
            <Bug className="h-4 w-4 text-rose-500" />
          </div>
          <p className="mt-2 font-mono text-2xl font-bold text-[var(--ink-primary)] tabular-nums">
            {state.debugEntries.length} / {state.reportHistory.length}
          </p>
          <p className="mt-1 text-xs text-[var(--ink-muted)]">每条错题均绑定知识节点</p>
        </div>
      </div>

      {/* Row 2: 7 + 5 非对称 Bento — 艾宾浩斯遗忘曲线 & 今日优先复习队列 */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        {/* 左侧：艾宾浩斯遗忘曲线 SVG */}
        <div className="arch-panel rounded-lg p-5 lg:col-span-7">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="flex items-center gap-1.5 text-sm font-bold text-[var(--ink-primary)]">
                <BrainCircuit className="h-4 w-4 text-[#ff9100]" />
                <span>艾宾浩斯遗忘曲线 &amp; 个人记忆散点分布</span>
              </h2>
              <p className="mt-0.5 text-xs text-[var(--ink-muted)]">
                横轴为距上次复习天数 (0~15天)，纵轴为记忆保留率；悬停或点击圆点查看并直达图谱
              </p>
            </div>
            <div className="flex items-center gap-3 font-mono text-[10px] font-semibold">
              <span className="inline-flex items-center gap-1 text-rose-500">
                <i className="inline-block h-0.5 w-3 border-t-2 border-dashed border-rose-500" /> 自然遗忘
              </span>
              <span className="inline-flex items-center gap-1 text-emerald-500">
                <i className="inline-block h-0.5 w-3 bg-emerald-500" /> 间隔复习巩固
              </span>
            </div>
          </div>

          <div className="relative mt-3 overflow-x-auto">
            <svg viewBox={`0 0 ${W} ${H}`} className="w-full min-w-[520px] select-none">
              {[0, 25, 50, 70, 100].map((val) => {
                const y = yOf(val);
                const isThreshold = val === 70;
                return (
                  <g key={val}>
                    <line
                      x1={PAD_L}
                      y1={y}
                      x2={W - PAD_R}
                      y2={y}
                      stroke={isThreshold ? '#ff9100' : svgGridStroke}
                      strokeDasharray={isThreshold ? '5 4' : undefined}
                      strokeWidth={isThreshold ? 1.5 : 1}
                    />
                    <text
                      x={PAD_L - 8}
                      y={y + 4}
                      textAnchor="end"
                      fontSize="10"
                      fontWeight={isThreshold ? '700' : '500'}
                      fill={isThreshold ? '#ff9100' : svgLabelMuted}
                    >
                      {val}%
                    </text>
                  </g>
                );
              })}

              <g>
                <rect
                  x={xOf(11.1) - 54}
                  y={yOf(70) - 16}
                  width="108"
                  height="13"
                  rx="3"
                  fill={isDark ? '#1c1c1c' : '#faf8f4'}
                />
                <text
                  x={xOf(11.1)}
                  y={yOf(70) - 6}
                  textAnchor="middle"
                  fontSize="9.5"
                  fill="#ff9100"
                  fontWeight="700"
                >
                  70% 建议复习预警线
                </text>
              </g>

              {[0, 1, 2, 4, 7, 10, 15].map((d) => (
                <g key={d}>
                  <line
                    x1={xOf(d)}
                    y1={PAD_T}
                    x2={xOf(d)}
                    y2={H - PAD_B}
                    stroke={svgVGridStroke}
                    strokeWidth="1"
                  />
                  <text x={xOf(d)} y={H - 12} textAnchor="middle" fontSize="10" fill={svgLabelMuted}>
                    第{d}天
                  </text>
                </g>
              ))}

              <path
                d={naturalPath}
                fill="none"
                stroke="#f43f5e"
                strokeWidth="2"
                strokeDasharray="6 4"
                opacity="0.82"
              />

              <path
                d={spacedPath}
                fill="none"
                stroke="#10b981"
                strokeWidth="2.4"
                opacity="0.92"
              />

              {stats.allNodes.map((item) => {
                const cx = xOf(item.info.elapsedDays);
                const cy = yOf(item.info.retention);
                const fill =
                  item.info.urgency === 'critical'
                    ? '#e11d48'
                    : item.info.urgency === 'due'
                    ? '#ff9100'
                    : '#10b981';
                const active = hoveredPoint?.node.id === item.node.id;
                return (
                  <circle
                    key={item.node.id}
                    cx={cx}
                    cy={cy}
                    r={active ? 7 : 5}
                    fill={fill}
                    stroke={svgDotStroke}
                    strokeWidth="2"
                    style={{ cursor: 'pointer', transition: 'r 120ms ease' }}
                    onMouseEnter={() => setHoveredPoint(item)}
                    onClick={() => onLocateNode(item.courseId, item.node.id)}
                  />
                );
              })}
            </svg>

            {/* 底部悬浮节点遥测条 */}
            <div className="arch-surface-2 mt-2 flex min-h-[36px] items-center justify-between rounded-[4px] px-3 py-1.5 text-xs">
              {hoveredPoint ? (
                <>
                  <span className="text-[var(--ink-secondary)]">
                    <strong className="text-[var(--ink-primary)]">
                      [{hoveredPoint.courseName}] {hoveredPoint.node.label}
                    </strong>
                    {' · '}保留率{' '}
                    <strong className="font-mono text-[#ff9100]">{hoveredPoint.info.retention}%</strong>
                    {' · '}第 {hoveredPoint.info.stage + 1} 轮周期（已过 {hoveredPoint.info.elapsedDays} 天）
                  </span>
                  <button
                    type="button"
                    onClick={() => onReviewNode(hoveredPoint.courseId, hoveredPoint.node.id)}
                    className="rounded-[4px] bg-[#ff9100] px-2.5 py-0.5 font-mono text-[11px] font-bold text-[#191919] hover:opacity-90"
                  >
                    打卡复习
                  </button>
                </>
              ) : (
                <span className="font-mono text-[11px] text-[var(--ink-muted)]">
                  HOVER DOT FOR RETENTION DETAILS · CLICK TO LOCATE ON GRAPH
                </span>
              )}
            </div>
          </div>
        </div>

        {/* 右侧：今日优先复习队列 (Top 6) */}
        <div className="arch-panel flex flex-col rounded-lg p-5 lg:col-span-5">
          <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-3">
            <div>
              <h2 className="text-sm font-bold text-[var(--ink-primary)]">
                今日优先复习队列 (Top 6)
              </h2>
              <p className="text-[11px] text-[var(--ink-muted)]">
                按记忆保留率升序排列，打卡后保留率实时回升至 100%
              </p>
            </div>
            <span className="rounded-[4px] border border-rose-500/35 bg-rose-500/12 px-2 py-0.5 font-mono text-[11px] font-semibold text-rose-600 dark:text-rose-300">
              {stats.sortedReviewQueue.filter((i) => i.info.retention < 75).length} 待巩固
            </span>
          </div>

          <div className="mt-3 flex-1 space-y-2.5">
            {stats.sortedReviewQueue.slice(0, 6).map((item) => {
              const barColor =
                item.info.urgency === 'critical'
                  ? 'bg-rose-500'
                  : item.info.urgency === 'due'
                  ? 'bg-[#ff9100]'
                  : 'bg-emerald-500';
              const badgeClass =
                item.info.urgency === 'critical'
                  ? 'text-rose-600 dark:text-rose-300 bg-rose-500/12 border-rose-500/30'
                  : item.info.urgency === 'due'
                  ? 'text-amber-800 dark:text-[#ff9100] bg-[#ff9100]/14 border-[#ff9100]/35'
                  : 'text-emerald-700 dark:text-emerald-300 bg-emerald-500/12 border-emerald-500/30';

              return (
                <div
                  key={item.node.id}
                  className="arch-surface-2 flex items-center justify-between gap-3 rounded-[6px] px-3 py-2.5"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5">
                      <span className="truncate text-xs font-bold text-[var(--ink-primary)]">
                        {item.node.label}
                      </span>
                      <span
                        className={`shrink-0 rounded-[3px] border px-1.5 py-0.5 font-mono text-[10px] font-semibold ${badgeClass}`}
                      >
                        {item.info.retention}%
                      </span>
                    </div>
                    <div className="mt-1 flex items-center gap-2 text-[10px] text-[var(--ink-muted)]">
                      <span>{item.courseName}</span>
                      <span>·</span>
                      <span className="font-mono">{item.info.nextReviewLabel}</span>
                    </div>
                    <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-[var(--border-subtle)]">
                      <div
                        className={`h-full rounded-full transition-all ${barColor}`}
                        style={{ width: `${item.info.retention}%` }}
                      />
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center gap-1.5">
                    <button
                      type="button"
                      title="前往图谱查看"
                      onClick={() => onLocateNode(item.courseId, item.node.id)}
                      className="rounded-[4px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-1.5 text-[var(--ink-secondary)] hover:border-[#ff9100] hover:text-[#ff9100]"
                    >
                      <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onReviewNode(item.courseId, item.node.id)}
                      className="inline-flex items-center gap-1 rounded-[4px] bg-[#ff9100] px-2.5 py-1.5 font-mono text-[11px] font-bold text-[#191919] transition-opacity hover:opacity-90"
                    >
                      <Check className="h-3 w-3" />
                      <span>打卡</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Row 3: 4 + 4 + 4 Bento 图表分析区 */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        {/* 1. 全站掌握度环形图 */}
        <div className="arch-panel rounded-lg p-5 lg:col-span-4">
          <h2 className="flex items-center gap-1.5 text-sm font-bold text-[var(--ink-primary)]">
            <Activity className="h-4 w-4 text-[#ff9100]" />
            <span>全站知识图谱掌握分布</span>
          </h2>
          <div className="mt-4 flex items-center gap-5">
            <svg width="128" height="128" viewBox="0 0 128 128" className="shrink-0">
              <circle cx="64" cy="64" r={R} fill="none" stroke={svgDonutTrack} strokeWidth="14" />
              <circle
                cx="64"
                cy="64"
                r={R}
                fill="none"
                stroke="#10b981"
                strokeWidth="14"
                strokeDasharray={`${segMastered} ${C}`}
                strokeDashoffset={0}
                transform="rotate(-90 64 64)"
              />
              <circle
                cx="64"
                cy="64"
                r={R}
                fill="none"
                stroke="#ff9100"
                strokeWidth="14"
                strokeDasharray={`${segReview} ${C}`}
                strokeDashoffset={-segMastered}
                transform="rotate(-90 64 64)"
              />
              <circle
                cx="64"
                cy="64"
                r={R}
                fill="none"
                stroke="#e11d48"
                strokeWidth="14"
                strokeDasharray={`${segWeak} ${C}`}
                strokeDashoffset={-(segMastered + segReview)}
                transform="rotate(-90 64 64)"
              />
              <text x="64" y="60" textAnchor="middle" fontSize="18" fontWeight="700" fill={svgDonutText}>
                {stats.masteryRate}%
              </text>
              <text x="64" y="77" textAnchor="middle" fontSize="10" fill={svgLabelMuted}>
                掌握比例
              </text>
            </svg>

            <div className="flex-1 space-y-2 text-xs">
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-1.5 text-[var(--ink-secondary)]">
                  <i className="h-2.5 w-2.5 rounded-full bg-emerald-500" /> 已掌握
                </span>
                <span className="font-mono font-bold text-[var(--ink-primary)]">
                  {stats.masteredCount} 个
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-1.5 text-[var(--ink-secondary)]">
                  <i className="h-2.5 w-2.5 rounded-full bg-[#ff9100]" /> 待复习
                </span>
                <span className="font-mono font-bold text-[var(--ink-primary)]">
                  {stats.reviewCount} 个
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-1.5 text-[var(--ink-secondary)]">
                  <i className="h-2.5 w-2.5 rounded-full bg-rose-500" /> 薄弱点
                </span>
                <span className="font-mono font-bold text-[var(--ink-primary)]">
                  {stats.weakCount} 个
                </span>
              </div>
            </div>
          </div>

          {stats.weakNodes.length > 0 && (
            <div className="mt-4 border-t border-dashed border-[var(--border-subtle)] pt-3">
              <p className="mb-1.5 flex items-center gap-1 text-[11px] font-semibold text-rose-500">
                <AlertTriangle className="h-3 w-3" />
                <span>待攻克薄弱节点（点击直达图谱）：</span>
              </p>
              <div className="flex flex-wrap gap-1.5">
                {stats.weakNodes.slice(0, 6).map((w) => (
                  <button
                    key={w.node.id}
                    type="button"
                    onClick={() => onLocateNode(w.courseId, w.node.id)}
                    className="rounded-[4px] border border-rose-500/35 bg-rose-500/12 px-2 py-0.5 text-[11px] font-medium text-rose-700 hover:bg-rose-500/20 dark:text-rose-300"
                  >
                    {w.node.label}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* 2. 各课程图谱进度堆叠对比 */}
        <div className="arch-panel rounded-lg p-5 lg:col-span-4">
          <h2 className="flex items-center gap-1.5 text-sm font-bold text-[var(--ink-primary)]">
            <BookOpen className="h-4 w-4 text-emerald-500" />
            <span>各专业课图谱掌握对比</span>
          </h2>
          <div className="mt-3 space-y-2.5">
            {state.courses.map((c) => {
              const total = Math.max(1, c.nodes.length);
              const m = c.nodes.filter((n) => n.mastery === 'mastered').length;
              const r = c.nodes.filter((n) => n.mastery === 'review').length;
              const w = c.nodes.filter((n) => n.mastery === 'weak').length;
              const bugs = state.debugEntries.filter((d) => d.courseId === c.id).length;

              return (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => onLocateNode(c.id, c.nodes[0]?.id || '')}
                  className="arch-surface-2 block w-full rounded-[6px] p-2.5 text-left transition-colors hover:border-[#ff9100]"
                >
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold text-[var(--ink-primary)]">{c.name}</span>
                    <span className="font-mono text-[10px] text-[var(--ink-muted)]">
                      {m}/{c.nodes.length} · {bugs} BUGS
                    </span>
                  </div>
                  <div className="mt-1.5 flex h-2 w-full overflow-hidden rounded-full bg-[var(--border-subtle)]">
                    <div className="bg-emerald-500" style={{ width: `${(m / total) * 100}%` }} />
                    <div className="bg-[#ff9100]" style={{ width: `${(r / total) * 100}%` }} />
                    <div className="bg-rose-500" style={{ width: `${(w / total) * 100}%` }} />
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* 3. 错题高频标签统计 */}
        <div className="arch-panel rounded-lg p-5 lg:col-span-4">
          <h2 className="flex items-center gap-1.5 text-sm font-bold text-[var(--ink-primary)]">
            <Tag className="h-4 w-4 text-[#ff9100]" />
            <span>高频错题标签统计</span>
          </h2>
          {stats.topTags.length === 0 ? (
            <p className="mt-8 text-center font-mono text-xs text-[var(--ink-muted)]">
              NO TAGS RECORDED YET
            </p>
          ) : (
            <div className="mt-3 space-y-2.5">
              {stats.topTags.map(([tag, cnt]) => {
                const maxCnt = stats.topTags[0][1];
                const pct = Math.max(18, Math.round((cnt / maxCnt) * 100));
                return (
                  <div key={tag} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-mono font-medium text-[var(--ink-secondary)]">
                        #{tag}
                      </span>
                      <span className="font-mono font-bold text-[var(--ink-primary)]">
                        {cnt} 次
                      </span>
                    </div>
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--border-subtle)]">
                      <div
                        className="h-full rounded-full bg-[#ff9100]"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Row 4: 本地数据备份与恢复管理 */}
      <div className="arch-panel flex flex-col justify-between gap-4 rounded-lg p-5 sm:flex-row sm:items-center">
        <div>
          <h3 className="flex items-center gap-1.5 text-sm font-bold text-[var(--ink-primary)]">
            <ShieldAlert className="h-4 w-4 text-[#ff9100]" />
            <span>LOCAL STORAGE // 本地数据管理与 JSON 备份</span>
          </h3>
          <p className="mt-1 text-xs text-[var(--ink-muted)]">
            所有学习图谱、艾宾浩斯记忆打卡、错题记录与外观偏好均保存在本地浏览器，支持一键导出 JSON 迁移。
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleExportBackup}
            className="inline-flex items-center gap-1.5 rounded-[4px] border border-[var(--border-strong)] bg-[var(--bg-surface-2)] px-3.5 py-2 font-mono text-xs font-medium text-[var(--ink-primary)] hover:border-[#ff9100]"
          >
            <Download className="h-3.5 w-3.5" />
            <span>导出 JSON</span>
          </button>

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-1.5 rounded-[4px] border border-[var(--border-strong)] bg-[var(--bg-surface-2)] px-3.5 py-2 font-mono text-xs font-medium text-[var(--ink-primary)] hover:border-[#ff9100]"
          >
            <Upload className="h-3.5 w-3.5" />
            <span>导入备份</span>
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept=".json,application/json"
            onChange={handleFileChange}
            className="hidden"
          />

          <button
            type="button"
            onClick={onResetSeed}
            className="inline-flex items-center gap-1.5 rounded-[4px] border border-rose-500/40 bg-rose-500/10 px-3.5 py-2 font-mono text-xs font-medium text-rose-600 hover:bg-rose-500/20 dark:text-rose-300"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>重置演示数据</span>
          </button>
        </div>
      </div>
    </div>
  );
}

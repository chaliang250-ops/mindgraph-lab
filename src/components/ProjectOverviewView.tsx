import { useMemo, useRef, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  BookOpen,
  BrainCircuit,
  Bug,
  Check,
  CheckCircle2,
  Download,
  FileText,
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
  onResetSeed: () => void;
  onImportJson: (jsonText: string) => void;
  onOpenAiModal: () => void;
  onReviewNode: (courseId: string, nodeId: string) => void;
  onLocateNode: (courseId: string, nodeId: string) => void;
}

const BMC_BLOCKS = [
  {
    title: '重要伙伴 (KP)',
    items: '大模型 API 算力平台；学院学霸与助教共创官；校级创新创业孵化基地。',
    bg: 'bg-slate-50 border-slate-200',
  },
  {
    title: '关键业务 (KA)',
    items: 'AI 图谱抽取与工作流调优；理工科课程模板库迭代；学术合规风控。',
    bg: 'bg-white border-slate-200',
  },
  {
    title: '价值主张 (VP)',
    items: '3 分钟生成课程图谱；实验报告梳理提效 70%；不替代思考、拒绝幻觉的知识闭环。',
    bg: 'bg-blue-50/70 border-blue-200',
  },
  {
    title: '客户关系 (CR)',
    items: '微信种子共创群敏捷响应；期末复习打卡挑战赛；老带新算力双向激励。',
    bg: 'bg-white border-slate-200',
  },
  {
    title: '客户细分 (CS)',
    items: '核心：高校计科、物联网等理工科在校生；延伸：蓝桥杯与考研 408 冲刺群体。',
    bg: 'bg-amber-50/70 border-amber-200',
  },
  {
    title: '核心资源 (KR)',
    items: '轻量化图谱抽取引擎；计科/物联课纲本体模板库；本院 700+ 同学首批信任池。',
    bg: 'bg-white border-slate-200',
  },
  {
    title: '渠道通路 (CH)',
    items: '班级学习群与技术社团口碑裂变；GitHub 开源示范；CSDN/B站教程引流。',
    bg: 'bg-white border-slate-200',
  },
  {
    title: '成本结构 (C$)',
    items: '静态托管零服务器费用（GitHub Pages/Vercel）；BYOK 模式大幅压低算力成本。',
    bg: 'bg-rose-50/60 border-rose-200',
  },
  {
    title: '收入来源 (R$)',
    items: '基础功能免费（本地引擎）；订阅会员 19.9 元/学期 · 35 元/学年；冲刺图谱包 9.9 元。',
    bg: 'bg-teal-50/70 border-teal-200',
  },
];

interface NodeWithRetention {
  courseId: string;
  courseName: string;
  node: GraphNode;
  info: RetentionInfo;
}

export function ProjectOverviewView({
  state,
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

    return {
      totalNodes,
      masteredCount,
      reviewCount,
      weakCount,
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
    .map((p, idx) => `${idx === 0 ? 'M' : 'L'} ${xOf(p.day).toFixed(1)} ${yOf(p.naturalRetention).toFixed(1)}`)
    .join(' ');
  const spacedPath = curveData
    .map((p, idx) => `${idx === 0 ? 'M' : 'L'} ${xOf(p.day).toFixed(1)} ${yOf(p.spacedRetention).toFixed(1)}`)
    .join(' ');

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
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-6 sm:px-6">
      {/* 顶部 Banner */}
      <div className="rounded-2xl bg-gradient-to-r from-slate-900 via-blue-950 to-slate-900 p-6 text-white shadow-md">
        <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
          <div>
            <div className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-xs font-medium text-teal-300">
              <Sparkles className="h-3.5 w-3.5" />
              <span>全局知识图谱统计 · 艾宾浩斯遗忘曲线闭环</span>
            </div>
            <h1 className="mt-2.5 text-xl font-bold sm:text-2xl">
              智图笔记 MindGraph Lab —— 学习总览与记忆曲线看板
            </h1>
            <p className="mt-1.5 max-w-3xl text-sm text-slate-300">
              实时追踪各专业课图谱掌握比例、高频错题标签分布及每个知识点的记忆保留率，按遗忘临界点精准提醒打卡复习。
            </p>
          </div>
          <button
            type="button"
            onClick={onOpenAiModal}
            className="shrink-0 rounded-xl bg-blue-600 px-4 py-2.5 text-xs font-semibold text-white shadow-sm hover:bg-blue-500"
          >
            配置自定义 AI 模型 (BYOK)
          </button>
        </div>
      </div>

      {/* 顶部 4 项统计卡片 */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div className="rounded-2xl border border-slate-200 bg-white/95 p-4 shadow-2xs backdrop-blur-xs">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-xs font-medium">已构建专业课程</span>
            <BookOpen className="h-4 w-4 text-blue-600" />
          </div>
          <p className="mt-2 text-2xl font-bold text-slate-900">{state.courses.length} 门</p>
          <p className="mt-1 text-xs text-slate-500">含预置核心课 + 笔记生图</p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white/95 p-4 shadow-2xs backdrop-blur-xs">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-xs font-medium">知识节点掌握度</span>
            <Layers className="h-4 w-4 text-teal-600" />
          </div>
          <p className="mt-2 text-2xl font-bold text-slate-900">{stats.totalNodes} 个</p>
          <p className="mt-1 text-xs text-slate-500">
            已掌握 {stats.masteredCount} ({stats.masteryRate}%) · 薄弱 {stats.weakCount}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white/95 p-4 shadow-2xs backdrop-blur-xs">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-xs font-medium">平均记忆保留率</span>
            <BrainCircuit className="h-4 w-4 text-indigo-600" />
          </div>
          <p className="mt-2 text-2xl font-bold text-slate-900">{stats.avgRetention}%</p>
          <p className="mt-1 text-xs text-slate-500">
            {stats.sortedReviewQueue.filter((i) => i.info.retention < 70).length} 个知识点低于 70% 预警线
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white/95 p-4 shadow-2xs backdrop-blur-xs">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-xs font-medium">错题库 / 实验报告</span>
            <Bug className="h-4 w-4 text-amber-600" />
          </div>
          <p className="mt-2 text-2xl font-bold text-slate-900">
            {state.debugEntries.length} / {state.reportHistory.length}
          </p>
          <p className="mt-1 text-xs text-slate-500">每条错题均挂载至知识节点</p>
        </div>
      </div>

      {/* 全站图表总览区：左环形图 + 中课程掌握堆叠条 + 右错题标签频次 */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        {/* 1. 全站掌握度环形图 */}
        <div className="rounded-2xl border border-slate-200 bg-white/95 p-5 shadow-2xs backdrop-blur-xs lg:col-span-4">
          <h2 className="flex items-center gap-1.5 text-sm font-bold text-slate-900">
            <Activity className="h-4 w-4 text-blue-600" />
            <span>全站知识图谱掌握分布</span>
          </h2>
          <div className="mt-4 flex items-center gap-5">
            <svg width="128" height="128" viewBox="0 0 128 128" className="shrink-0">
              <circle cx="64" cy="64" r={R} fill="none" stroke="#e2e8f0" strokeWidth="14" />
              {/* 已掌握 */}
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
              {/* 待复习 */}
              <circle
                cx="64"
                cy="64"
                r={R}
                fill="none"
                stroke="#f59e0b"
                strokeWidth="14"
                strokeDasharray={`${segReview} ${C}`}
                strokeDashoffset={-segMastered}
                transform="rotate(-90 64 64)"
              />
              {/* 薄弱点 */}
              <circle
                cx="64"
                cy="64"
                r={R}
                fill="none"
                stroke="#f43f5e"
                strokeWidth="14"
                strokeDasharray={`${segWeak} ${C}`}
                strokeDashoffset={-(segMastered + segReview)}
                transform="rotate(-90 64 64)"
              />
              <text x="64" y="60" textAnchor="middle" fontSize="18" fontWeight="700" fill="#0f172a">
                {stats.masteryRate}%
              </text>
              <text x="64" y="77" textAnchor="middle" fontSize="10" fill="#64748b">
                掌握比例
              </text>
            </svg>

            <div className="flex-1 space-y-2 text-xs">
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-1.5 text-slate-700">
                  <i className="h-2.5 w-2.5 rounded-full bg-emerald-500" /> 已掌握
                </span>
                <span className="font-bold text-slate-900">{stats.masteredCount} 个</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-1.5 text-slate-700">
                  <i className="h-2.5 w-2.5 rounded-full bg-amber-500" /> 待复习
                </span>
                <span className="font-bold text-slate-900">{stats.reviewCount} 个</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-1.5 text-slate-700">
                  <i className="h-2.5 w-2.5 rounded-full bg-rose-500" /> 薄弱点
                </span>
                <span className="font-bold text-slate-900">{stats.weakCount} 个</span>
              </div>
            </div>
          </div>

          {/* 薄弱点快捷跳转胶囊 */}
          {stats.weakNodes.length > 0 && (
            <div className="mt-4 border-t border-slate-100 pt-3">
              <p className="mb-1.5 flex items-center gap-1 text-[11px] font-semibold text-rose-700">
                <AlertTriangle className="h-3 w-3" />
                <span>待攻克薄弱节点（点击直达图谱）：</span>
              </p>
              <div className="flex flex-wrap gap-1.5">
                {stats.weakNodes.slice(0, 6).map((w) => (
                  <button
                    key={w.node.id}
                    type="button"
                    onClick={() => onLocateNode(w.courseId, w.node.id)}
                    className="rounded-full border border-rose-200 bg-rose-50 px-2.5 py-0.5 text-[11px] font-medium text-rose-700 hover:bg-rose-100"
                  >
                    {w.node.label}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* 2. 各课程图谱进度堆叠对比 */}
        <div className="rounded-2xl border border-slate-200 bg-white/95 p-5 shadow-2xs backdrop-blur-xs lg:col-span-4">
          <h2 className="flex items-center gap-1.5 text-sm font-bold text-slate-900">
            <BookOpen className="h-4 w-4 text-teal-600" />
            <span>各专业课图谱掌握对比</span>
          </h2>
          <div className="mt-3 space-y-3">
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
                  className="block w-full rounded-xl border border-slate-100 bg-slate-50/70 p-2.5 text-left transition-colors hover:border-blue-200 hover:bg-blue-50/40"
                >
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold text-slate-800">{c.name}</span>
                    <span className="text-[11px] text-slate-500">
                      {m}/{c.nodes.length} 掌握 · {bugs} 错题
                    </span>
                  </div>
                  <div className="mt-1.5 flex h-2 w-full overflow-hidden rounded-full bg-slate-200">
                    <div className="bg-emerald-500" style={{ width: `${(m / total) * 100}%` }} />
                    <div className="bg-amber-400" style={{ width: `${(r / total) * 100}%` }} />
                    <div className="bg-rose-500" style={{ width: `${(w / total) * 100}%` }} />
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* 3. 错题高频标签统计 */}
        <div className="rounded-2xl border border-slate-200 bg-white/95 p-5 shadow-2xs backdrop-blur-xs lg:col-span-4">
          <h2 className="flex items-center gap-1.5 text-sm font-bold text-slate-900">
            <Tag className="h-4 w-4 text-amber-600" />
            <span>高频错题标签统计</span>
          </h2>
          {stats.topTags.length === 0 ? (
            <p className="mt-8 text-center text-xs text-slate-400">暂无错题标签数据</p>
          ) : (
            <div className="mt-3 space-y-2.5">
              {stats.topTags.map(([tag, cnt]) => {
                const maxCnt = stats.topTags[0][1];
                const pct = Math.max(18, Math.round((cnt / maxCnt) * 100));
                return (
                  <div key={tag} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-medium text-slate-700">#{tag}</span>
                      <span className="font-semibold text-slate-900">{cnt} 次</span>
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-blue-500 to-teal-500"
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

      {/* 艾宾浩斯遗忘曲线与智能待复习队列 */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        {/* 左侧：艾宾浩斯遗忘曲线交互式 SVG 图表 */}
        <div className="rounded-2xl border border-slate-200 bg-white/95 p-5 shadow-2xs backdrop-blur-xs lg:col-span-7">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="flex items-center gap-1.5 text-base font-bold text-slate-900">
                <BrainCircuit className="h-4 w-4 text-blue-600" />
                <span>艾宾浩斯遗忘曲线 & 个人记忆分布</span>
              </h2>
              <p className="mt-0.5 text-xs text-slate-500">
                横轴为距上次复习天数 (0~15天)，纵轴为记忆保留率；悬停或点击圆点可查看并定位节点
              </p>
            </div>
            <div className="flex items-center gap-3 text-[11px] font-medium">
              <span className="inline-flex items-center gap-1 text-rose-600">
                <i className="inline-block h-0.5 w-3 border-t-2 border-dashed border-rose-500" /> 自然遗忘
              </span>
              <span className="inline-flex items-center gap-1 text-blue-600">
                <i className="inline-block h-0.5 w-3 bg-blue-600" /> 间隔复习巩固
              </span>
            </div>
          </div>

          <div className="relative mt-3 overflow-x-auto">
            <svg viewBox={`0 0 ${W} ${H}`} className="w-full min-w-[520px] select-none">
              {/* 水平网格线 & Y 轴刻度 */}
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
                      stroke={isThreshold ? '#f59e0b' : '#e2e8f0'}
                      strokeDasharray={isThreshold ? '5 4' : undefined}
                      strokeWidth={isThreshold ? 1.4 : 1}
                    />
                    <text
                      x={PAD_L - 8}
                      y={y + 4}
                      textAnchor="end"
                      fontSize="10"
                      fontWeight={isThreshold ? '700' : '500'}
                      fill={isThreshold ? '#d97706' : '#64748b'}
                    >
                      {val}%
                    </text>
                  </g>
                );
              })}

              {/* 70% 阈值文字提示 */}
              <text x={W - PAD_R - 4} y={yOf(70) - 5} textAnchor="end" fontSize="9.5" fill="#d97706" fontWeight="600">
                70% 建议复习预警线
              </text>

              {/* X 轴天数刻度 */}
              {[0, 1, 2, 4, 7, 10, 15].map((d) => (
                <g key={d}>
                  <line x1={xOf(d)} y1={PAD_T} x2={xOf(d)} y2={H - PAD_B} stroke="#f1f5f9" strokeWidth="1" />
                  <text x={xOf(d)} y={H - 12} textAnchor="middle" fontSize="10" fill="#64748b">
                    第{d}天
                  </text>
                </g>
              ))}

              {/* 无复习自然遗忘曲线 */}
              <path
                d={naturalPath}
                fill="none"
                stroke="#f43f5e"
                strokeWidth="2"
                strokeDasharray="6 4"
                opacity="0.75"
              />

              {/* 间隔复习巩固曲线 */}
              <path
                d={spacedPath}
                fill="none"
                stroke="#2563eb"
                strokeWidth="2.5"
                opacity="0.88"
              />

              {/* 课程知识节点记忆散点 */}
              {stats.allNodes.map((item) => {
                const cx = xOf(item.info.elapsedDays);
                const cy = yOf(item.info.retention);
                const fill =
                  item.info.urgency === 'critical'
                    ? '#e11d48'
                    : item.info.urgency === 'due'
                    ? '#f59e0b'
                    : '#0d9488';
                const active = hoveredPoint?.node.id === item.node.id;
                return (
                  <circle
                    key={item.node.id}
                    cx={cx}
                    cy={cy}
                    r={active ? 7 : 5}
                    fill={fill}
                    stroke="#ffffff"
                    strokeWidth="2"
                    style={{ cursor: 'pointer', transition: 'r 120ms ease' }}
                    onMouseEnter={() => setHoveredPoint(item)}
                    onClick={() => onLocateNode(item.courseId, item.node.id)}
                  />
                );
              })}
            </svg>

            {/* 悬浮/选中节点提示条 */}
            <div className="mt-2 flex min-h-[34px] items-center justify-between rounded-xl border border-slate-100 bg-slate-50 px-3 py-1.5 text-xs">
              {hoveredPoint ? (
                <>
                  <span className="text-slate-700">
                    <strong className="text-slate-900">
                      [{hoveredPoint.courseName}] {hoveredPoint.node.label}
                    </strong>
                    {' · '}记忆保留率{' '}
                    <strong className="text-blue-700">{hoveredPoint.info.retention}%</strong>
                    {' · '}第 {hoveredPoint.info.stage + 1} 轮周期（已过 {hoveredPoint.info.elapsedDays} 天）
                  </span>
                  <button
                    type="button"
                    onClick={() => onReviewNode(hoveredPoint.courseId, hoveredPoint.node.id)}
                    className="rounded-lg bg-blue-600 px-2.5 py-0.5 text-[11px] font-semibold text-white hover:bg-blue-700"
                  >
                    打卡复习
                  </button>
                </>
              ) : (
                <span className="text-slate-400">
                  提示：将鼠标移至曲线上的彩色圆点可查看具体知识点记忆状态，点击圆点直达知识图谱。
                </span>
              )}
            </div>
          </div>
        </div>

        {/* 右侧：今日智能待复习队列 */}
        <div className="flex flex-col rounded-2xl border border-slate-200 bg-white/95 p-5 shadow-2xs backdrop-blur-xs lg:col-span-5">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <div>
              <h2 className="text-sm font-bold text-slate-900">今日优先复习队列 (Top 6)</h2>
              <p className="text-[11px] text-slate-500">按记忆保留率从低到高排序，打卡后保留率实时回升</p>
            </div>
            <span className="rounded-full bg-rose-50 px-2.5 py-0.5 text-[11px] font-semibold text-rose-700">
              {stats.sortedReviewQueue.filter((i) => i.info.retention < 75).length} 项待巩固
            </span>
          </div>

          <div className="mt-3 flex-1 space-y-2.5">
            {stats.sortedReviewQueue.slice(0, 6).map((item) => {
              const barColor =
                item.info.urgency === 'critical'
                  ? 'bg-rose-500'
                  : item.info.urgency === 'due'
                  ? 'bg-amber-500'
                  : 'bg-teal-500';
              const badgeClass =
                item.info.urgency === 'critical'
                  ? 'text-rose-700 bg-rose-50'
                  : item.info.urgency === 'due'
                  ? 'text-amber-700 bg-amber-50'
                  : 'text-teal-700 bg-teal-50';

              return (
                <div
                  key={item.node.id}
                  className="flex items-center justify-between gap-3 rounded-xl border border-slate-100 bg-slate-50/70 px-3 py-2.5"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5">
                      <span className="truncate text-xs font-bold text-slate-900">
                        {item.node.label}
                      </span>
                      <span className={`shrink-0 rounded px-1.5 py-0.5 text-[10px] font-semibold ${badgeClass}`}>
                        {item.info.retention}%
                      </span>
                    </div>
                    <div className="mt-1 flex items-center gap-2 text-[10px] text-slate-500">
                      <span>{item.courseName}</span>
                      <span>·</span>
                      <span>{item.info.nextReviewLabel}</span>
                    </div>
                    <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-200">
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
                      className="rounded-lg border border-slate-200 bg-white p-1.5 text-slate-600 hover:bg-slate-100"
                    >
                      <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onReviewNode(item.courseId, item.node.id)}
                      className="inline-flex items-center gap-1 rounded-lg bg-blue-600 px-2.5 py-1.5 text-[11px] font-semibold text-white hover:bg-blue-700"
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

      {/* 商业模式画布 BMC 九宫格展示 */}
      <div className="rounded-2xl border border-slate-200 bg-white/95 p-5 shadow-2xs backdrop-blur-xs">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-bold text-slate-900">商业模式画布 (BMC) 全景视图</h2>
            <p className="text-xs text-slate-500">对应期末商业计划书九大核心模块与风险合规设计</p>
          </div>
          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-medium text-emerald-700">
            <CheckCircle2 className="h-3.5 w-3.5" />
            P1 风险已内置硬性合规拦截
          </span>
        </div>

        <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
          {BMC_BLOCKS.map((b) => (
            <div key={b.title} className={`rounded-xl border p-3.5 ${b.bg}`}>
              <h3 className="text-xs font-bold text-slate-800">{b.title}</h3>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-600">{b.items}</p>
            </div>
          ))}
        </div>
      </div>

      {/* 数据备份与恢复管理 */}
      <div className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200 bg-white/95 p-5 shadow-2xs backdrop-blur-xs sm:flex-row sm:items-center">
        <div>
          <h3 className="flex items-center gap-1.5 text-sm font-bold text-slate-900">
            <ShieldAlert className="h-4 w-4 text-blue-600" />
            <span>本地数据管理与 JSON 备份</span>
          </h3>
          <p className="mt-1 text-xs text-slate-500">
            所有学习图谱、记忆打卡、错题记录与外观偏好均自动存储在当前浏览器，支持导出 JSON 备份迁移。
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleExportBackup}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
          >
            <Download className="h-3.5 w-3.5" />
            <span>导出备份 JSON</span>
          </button>

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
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
            className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2 text-xs font-medium text-rose-700 hover:bg-rose-100"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>重置演示数据</span>
          </button>
        </div>
      </div>

      {/* 隐藏引用保证图标导入不报未使用（或可直接展示） */}
      <span className="hidden">
        <FileText />
      </span>
    </div>
  );
}

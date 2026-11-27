import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  BookOpen,
  BrainCircuit,
  Bug,
  Check,
  CheckCircle2,
  Clock,
  Download,
  FileUp,
  Loader2,
  Maximize2,
  Plus,
  Search,
  Sparkles,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import type { AiConfig, CourseGraph, DebugEntry, GraphNode, MasteryStatus } from '../types';
import { generateGraphFromNotes } from '../services/aiEngine';
import { calcRetention } from '../utils/ebbinghaus';

interface KnowledgeGraphViewProps {
  courses: CourseGraph[];
  activeCourseId: string;
  selectedNodeId: string | null;
  debugEntries: DebugEntry[];
  aiConfig: AiConfig;
  onSelectCourse: (courseId: string) => void;
  onSelectNode: (nodeId: string | null) => void;
  onUpdateNodeMastery: (courseId: string, nodeId: string, mastery: MasteryStatus) => void;
  onReviewNode: (courseId: string, nodeId: string) => void;
  onAddCourse: (course: CourseGraph) => void;
  onJumpToVaultWithNode: (courseId: string, nodeId: string) => void;
  onJumpToLab: (courseId: string) => void;
  onToast: (msg: string) => void;
}

const NODE_W = 166;
const NODE_H = 60;

const MASTERY_STYLE: Record<
  MasteryStatus,
  { label: string; badge: string; stroke: string; fill: string; dot: string }
> = {
  mastered: {
    label: '已掌握',
    badge: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    stroke: '#10b981',
    fill: '#ffffff',
    dot: '#10b981',
  },
  weak: {
    label: '薄弱点',
    badge: 'bg-rose-50 text-rose-700 border-rose-200',
    stroke: '#f43f5e',
    fill: '#fff1f2',
    dot: '#f43f5e',
  },
  review: {
    label: '待复习',
    badge: 'bg-amber-50 text-amber-700 border-amber-200',
    stroke: '#f59e0b',
    fill: '#fffbeb',
    dot: '#f59e0b',
  },
};

function computeLayout(nodes: GraphNode[]): Record<string, { x: number; y: number }> {
  const byLevel = new Map<number, GraphNode[]>();
  for (const n of nodes) {
    const arr = byLevel.get(n.level) || [];
    arr.push(n);
    byLevel.set(n.level, arr);
  }
  const levels = Array.from(byLevel.keys()).sort((a, b) => a - b);
  const maxPerLevel = Math.max(1, ...levels.map((lv) => (byLevel.get(lv) || []).length));
  const canvasH = Math.max(460, maxPerLevel * 108 + 80);

  const pos: Record<string, { x: number; y: number }> = {};
  levels.forEach((lv, colIdx) => {
    const group = byLevel.get(lv) || [];
    const x = 60 + colIdx * 225;
    const stepY = canvasH / (group.length + 1);
    group.forEach((node, rowIdx) => {
      pos[node.id] = {
        x: node.x ?? x,
        y: node.y ?? Math.round(stepY * (rowIdx + 1) - NODE_H / 2),
      };
    });
  });
  return pos;
}

const SAMPLE_NOTE_TEMPLATE = `# 计算机组成原理核心脉络
- 冯诺依曼体系结构 -> 指令流水线 -> Cache 高速缓存 -> 虚拟地址映射
## 指令周期
取指、译码、执行、访存与写回阶段，数据冒险可通过旁路转发缓解。
## Cache 映射策略
直接映射、全相联映射与组相联映射；注意计算 Tag 标记位与块内偏移位数。`;

export function KnowledgeGraphView({
  courses,
  activeCourseId,
  selectedNodeId,
  debugEntries,
  aiConfig,
  onSelectCourse,
  onSelectNode,
  onUpdateNodeMastery,
  onReviewNode,
  onAddCourse,
  onJumpToVaultWithNode,
  onJumpToLab,
  onToast,
}: KnowledgeGraphViewProps) {
  const activeCourse = courses.find((c) => c.id === activeCourseId) || courses[0];

  const [searchTerm, setSearchTerm] = useState('');
  const [weakOnly, setWeakOnly] = useState(false);
  const [hoveredNodeId, setHoveredNodeId] = useState<string | null>(null);

  // 画布缩放、平移与节点临时拖拽坐标
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [dragPositions, setDragPositions] = useState<Record<string, { x: number; y: number }>>({});
  const panDragRef = useRef<{ active: boolean; startX: number; startY: number; origX: number; origY: number }>({
    active: false,
    startX: 0,
    startY: 0,
    origX: 0,
    origY: 0,
  });
  const nodeDragRef = useRef<{ id: string | null; startX: number; startY: number; origX: number; origY: number }>({
    id: null,
    startX: 0,
    startY: 0,
    origX: 0,
    origY: 0,
  });
  const svgRef = useRef<SVGSVGElement>(null);

  // 生成新图谱弹窗状态
  const [showGenModal, setShowGenModal] = useState(false);
  const [genCourseName, setGenCourseName] = useState('');
  const [genNotes, setGenNotes] = useState('');
  const [generating, setGenerating] = useState(false);

  // 切换课程时重置局部拖拽与视口
  useEffect(() => {
    setDragPositions({});
    setZoom(1);
    setPan({ x: 0, y: 0 });
  }, [activeCourse.id]);

  const basePositions = useMemo(() => computeLayout(activeCourse.nodes), [activeCourse.nodes]);

  const nodePositions = useMemo(() => {
    const merged: Record<string, { x: number; y: number }> = { ...basePositions };
    for (const [id, p] of Object.entries(dragPositions)) {
      if (merged[id]) merged[id] = p;
    }
    return merged;
  }, [basePositions, dragPositions]);

  const activeSelectedNode =
    activeCourse.nodes.find((n) => n.id === selectedNodeId) || activeCourse.nodes[0] || null;

  const focusNodeId = hoveredNodeId || activeSelectedNode?.id || null;

  const relatedNodeIds = useMemo(() => {
    const set = new Set<string>();
    if (!focusNodeId) return set;
    set.add(focusNodeId);
    for (const e of activeCourse.edges) {
      if (e.source === focusNodeId) set.add(e.target);
      if (e.target === focusNodeId) set.add(e.source);
    }
    return set;
  }, [activeCourse.edges, focusNodeId]);

  const debugCountByNode = useMemo(() => {
    const map: Record<string, number> = {};
    for (const d of debugEntries) {
      if (d.courseId === activeCourse.id) {
        map[d.nodeId] = (map[d.nodeId] || 0) + 1;
      }
    }
    return map;
  }, [debugEntries, activeCourse.id]);

  const selectedNodeDebugs = useMemo(() => {
    if (!activeSelectedNode) return [];
    return debugEntries.filter(
      (d) => d.courseId === activeCourse.id && d.nodeId === activeSelectedNode.id,
    );
  }, [debugEntries, activeCourse.id, activeSelectedNode]);

  const handleSvgMouseDown = (e: React.MouseEvent<SVGSVGElement>) => {
    if (e.target === svgRef.current || (e.target as HTMLElement).dataset.canvasBg === '1') {
      panDragRef.current = {
        active: true,
        startX: e.clientX,
        startY: e.clientY,
        origX: pan.x,
        origY: pan.y,
      };
    }
  };

  const handleSvgMouseMove = (e: React.MouseEvent<SVGSVGElement>) => {
    if (nodeDragRef.current.id) {
      const id = nodeDragRef.current.id;
      const dx = (e.clientX - nodeDragRef.current.startX) / zoom;
      const dy = (e.clientY - nodeDragRef.current.startY) / zoom;
      setDragPositions((prev) => ({
        ...prev,
        [id]: {
          x: Math.round(nodeDragRef.current.origX + dx),
          y: Math.round(nodeDragRef.current.origY + dy),
        },
      }));
      return;
    }
    if (panDragRef.current.active) {
      const dx = e.clientX - panDragRef.current.startX;
      const dy = e.clientY - panDragRef.current.startY;
      setPan({ x: panDragRef.current.origX + dx, y: panDragRef.current.origY + dy });
    }
  };

  const handleSvgMouseUp = () => {
    panDragRef.current.active = false;
    nodeDragRef.current.id = null;
  };

  const handleExportSvg = () => {
    if (!svgRef.current) return;
    const serializer = new XMLSerializer();
    const raw = serializer.serializeToString(svgRef.current);
    const blob = new Blob([raw], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${activeCourse.name}-知识图谱.svg`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    onToast('已导出高清矢量图谱 SVG 文件');
  };

  const handleNoteFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const content = await file.text();
    setGenNotes(content);
    if (!genCourseName.trim()) {
      setGenCourseName(file.name.replace(/\.(md|txt)$/i, ''));
    }
    e.target.value = '';
  };

  const handleGenerateGraph = async () => {
    if (!genCourseName.trim() || genNotes.trim().length < 15) {
      onToast('请填写课程名称并输入至少 15 字笔记内容');
      return;
    }
    setGenerating(true);
    try {
      const result = await generateGraphFromNotes(genCourseName, genNotes, aiConfig);
      onAddCourse(result.course);
      setShowGenModal(false);
      setGenCourseName('');
      setGenNotes('');
      onToast(
        result.notice ||
          `已通过${result.usedRemote ? '自定义大模型' : '本地智能引擎'}生成《${result.course.name}》知识图谱`,
      );
    } finally {
      setGenerating(false);
    }
  };

  const weakCount = activeCourse.nodes.filter((n) => n.mastery === 'weak').length;
  const masteredCount = activeCourse.nodes.filter((n) => n.mastery === 'mastered').length;

  return (
    <div className="mx-auto max-w-7xl space-y-4 px-4 py-5 sm:px-6">
      {/* 顶部课程切换与工具栏 */}
      <div className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center gap-2">
          {courses.map((c) => {
            const active = c.id === activeCourse.id;
            return (
              <button
                key={c.id}
                type="button"
                onClick={() => {
                  onSelectCourse(c.id);
                  onSelectNode(c.nodes[0]?.id ?? null);
                }}
                className={`flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition-all ${
                  active
                    ? 'border-blue-600 bg-blue-600 text-white shadow-xs'
                    : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
                }`}
              >
                <BookOpen className="h-3.5 w-3.5" />
                <span>{c.name}</span>
                <span className={`rounded px-1 text-[10px] ${active ? 'bg-blue-500 text-white' : 'bg-white text-slate-500'}`}>
                  {c.nodes.length}
                </span>
              </button>
            );
          })}

          <button
            type="button"
            onClick={() => setShowGenModal(true)}
            className="inline-flex items-center gap-1 rounded-xl border border-dashed border-blue-400 bg-blue-50/70 px-3 py-1.5 text-xs font-semibold text-blue-700 hover:bg-blue-100"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>从笔记生成图谱</span>
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="搜索知识节点..."
              className="w-40 rounded-xl border border-slate-200 bg-slate-50 py-1.5 pr-3 pl-8 text-xs focus:border-blue-500 focus:bg-white focus:outline-none sm:w-48"
            />
          </div>

          <button
            type="button"
            onClick={() => setWeakOnly((v) => !v)}
            className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-medium transition-all ${
              weakOnly
                ? 'border-rose-300 bg-rose-50 text-rose-700'
                : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
            }`}
          >
            <AlertTriangle className="h-3.5 w-3.5" />
            <span>仅高亮薄弱点 ({weakCount})</span>
          </button>

          <button
            type="button"
            onClick={handleExportSvg}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
          >
            <Download className="h-3.5 w-3.5" />
            <span>导出 SVG</span>
          </button>
        </div>
      </div>

      {/* 主体：左侧 SVG 交互图谱 + 右侧节点详情抽屉 */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        {/* SVG 画布 */}
        <div className="relative overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xs lg:col-span-8">
          {/* 课程摘要条与图例 */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 px-4 py-2.5 text-xs">
            <div className="flex items-center gap-2 text-slate-600">
              <span className="font-semibold text-slate-800">{activeCourse.name}</span>
              <span className="text-slate-300">|</span>
              <span>已掌握 {masteredCount}/{activeCourse.nodes.length}</span>
            </div>
            <div className="flex items-center gap-3 text-[11px] text-slate-600">
              <span className="inline-flex items-center gap-1">
                <i className="h-2.5 w-2.5 rounded-full bg-emerald-500" /> 已掌握
              </span>
              <span className="inline-flex items-center gap-1">
                <i className="h-2.5 w-2.5 rounded-full bg-rose-500" /> 薄弱点
              </span>
              <span className="inline-flex items-center gap-1">
                <i className="h-2.5 w-2.5 rounded-full bg-amber-500" /> 待复习
              </span>
            </div>
          </div>

          <div className="bg-dot-grid relative h-[520px] w-full select-none">
            <svg
              ref={svgRef}
              className="h-full w-full cursor-grab active:cursor-grabbing"
              viewBox="0 0 1160 540"
              onMouseDown={handleSvgMouseDown}
              onMouseMove={handleSvgMouseMove}
              onMouseUp={handleSvgMouseUp}
              onMouseLeave={handleSvgMouseUp}
              onWheel={(e) => {
                // 按住 Ctrl/Cmd 时放行给全局 UI 缩放监听
                if (e.ctrlKey || e.metaKey) return;
                e.preventDefault();
                const delta = e.deltaY < 0 ? 0.08 : -0.08;
                setZoom((z) => Math.min(1.6, Math.max(0.65, Number((z + delta).toFixed(2)))));
              }}
            >
              <defs>
                <marker
                  id="arrow-default"
                  viewBox="0 0 10 10"
                  refX="8"
                  refY="5"
                  markerWidth="6"
                  markerHeight="6"
                  orient="auto-start-reverse"
                >
                  <path d="M 0 1 L 10 5 L 0 9 z" fill="#94a3b8" />
                </marker>
                <marker
                  id="arrow-active"
                  viewBox="0 0 10 10"
                  refX="8"
                  refY="5"
                  markerWidth="6"
                  markerHeight="6"
                  orient="auto-start-reverse"
                >
                  <path d="M 0 1 L 10 5 L 0 9 z" fill="#2563eb" />
                </marker>
              </defs>

              <rect data-canvas-bg="1" x="0" y="0" width="1160" height="540" fill="transparent" />

              <g transform={`translate(${pan.x}, ${pan.y}) scale(${zoom})`}>
                {/* 连线 */}
                {activeCourse.edges.map((edge) => {
                  const sPos = nodePositions[edge.source];
                  const tPos = nodePositions[edge.target];
                  if (!sPos || !tPos) return null;

                  const x1 = sPos.x + NODE_W;
                  const y1 = sPos.y + NODE_H / 2;
                  const x2 = tPos.x;
                  const y2 = tPos.y + NODE_H / 2;
                  const mx = (x1 + x2) / 2;

                  const isHighlighted =
                    focusNodeId !== null &&
                    (edge.source === focusNodeId || edge.target === focusNodeId);

                  const pathD =
                    x2 >= x1 - 20
                      ? `M ${x1} ${y1} C ${mx} ${y1}, ${mx} ${y2}, ${x2} ${y2}`
                      : `M ${sPos.x + NODE_W / 2} ${sPos.y + NODE_H} C ${sPos.x + NODE_W / 2} ${y1 + 50}, ${tPos.x + NODE_W / 2} ${y2 - 50}, ${tPos.x + NODE_W / 2} ${tPos.y}`;

                  return (
                    <g key={edge.id} opacity={weakOnly ? 0.25 : isHighlighted ? 1 : 0.6}>
                      <path
                        d={pathD}
                        fill="none"
                        stroke={isHighlighted ? '#2563eb' : '#cbd5e1'}
                        strokeWidth={isHighlighted ? 2.4 : 1.6}
                        markerEnd={isHighlighted ? 'url(#arrow-active)' : 'url(#arrow-default)'}
                      />
                      {isHighlighted && (
                        <text
                          x={(x1 + x2) / 2}
                          y={(y1 + y2) / 2 - 6}
                          textAnchor="middle"
                          fontSize="10"
                          fontWeight="600"
                          fill="#1d4ed8"
                        >
                          {edge.relation}
                        </text>
                      )}
                    </g>
                  );
                })}

                {/* 节点卡片 */}
                {activeCourse.nodes.map((node) => {
                  const pos = nodePositions[node.id];
                  if (!pos) return null;
                  const style = MASTERY_STYLE[node.mastery];
                  const isSelected = activeSelectedNode?.id === node.id;
                  const matchesSearch =
                    !searchTerm.trim() ||
                    node.label.toLowerCase().includes(searchTerm.toLowerCase()) ||
                    node.chapter.toLowerCase().includes(searchTerm.toLowerCase());

                  const dimmed =
                    (weakOnly && node.mastery !== 'weak') ||
                    (!matchesSearch) ||
                    (focusNodeId !== null && !weakOnly && !relatedNodeIds.has(node.id) && !searchTerm.trim());

                  const bugCnt = debugCountByNode[node.id] || 0;

                  return (
                    <g
                      key={node.id}
                      transform={`translate(${pos.x}, ${pos.y})`}
                      style={{ cursor: 'pointer', transition: 'opacity 180ms ease' }}
                      opacity={dimmed ? 0.26 : 1}
                      onMouseEnter={() => setHoveredNodeId(node.id)}
                      onMouseLeave={() => setHoveredNodeId(null)}
                      onMouseDown={(e) => {
                        e.stopPropagation();
                        onSelectNode(node.id);
                        nodeDragRef.current = {
                          id: node.id,
                          startX: e.clientX,
                          startY: e.clientY,
                          origX: pos.x,
                          origY: pos.y,
                        };
                      }}
                    >
                      <rect
                        width={NODE_W}
                        height={NODE_H}
                        rx="12"
                        fill={style.fill}
                        stroke={isSelected ? '#2563eb' : style.stroke}
                        strokeWidth={isSelected ? 2.8 : 1.6}
                        filter={isSelected ? 'drop-shadow(0px 4px 10px rgba(37,99,235,0.22))' : 'drop-shadow(0px 2px 4px rgba(15,23,42,0.06))'}
                      />
                      {/* 左侧掌握度色条 */}
                      <rect x="0" y="10" width="5" height={NODE_H - 20} rx="2.5" fill={style.dot} />
                      <text x="14" y="23" fontSize="10" fill="#64748b" fontWeight="500">
                        {node.chapter.slice(0, 12)}
                      </text>
                      <text x="14" y="43" fontSize="12.5" fill="#0f172a" fontWeight="700">
                        {node.label.length > 11 ? `${node.label.slice(0, 10)}…` : node.label}
                      </text>

                      {/* 关联错题徽章 */}
                      {bugCnt > 0 && (
                        <g transform={`translate(${NODE_W - 22}, -8)`}>
                          <circle cx="10" cy="10" r="10" fill="#e11d48" stroke="#ffffff" strokeWidth="2" />
                          <text x="10" y="14" textAnchor="middle" fontSize="10" fontWeight="700" fill="#ffffff">
                            {bugCnt}
                          </text>
                        </g>
                      )}
                    </g>
                  );
                })}
              </g>
            </svg>

            {/* 左下角缩放控件 */}
            <div className="absolute bottom-3 left-3 flex items-center gap-1 rounded-xl border border-slate-200 bg-white/95 p-1 shadow-xs backdrop-blur-xs">
              <button
                type="button"
                title="缩小"
                onClick={() => setZoom((z) => Math.max(0.65, Number((z - 0.1).toFixed(2))))}
                className="rounded-lg p-1.5 text-slate-600 hover:bg-slate-100"
              >
                <ZoomOut className="h-3.5 w-3.5" />
              </button>
              <span className="px-1.5 text-[11px] font-semibold text-slate-600">
                {Math.round(zoom * 100)}%
              </span>
              <button
                type="button"
                title="放大"
                onClick={() => setZoom((z) => Math.min(1.6, Number((z + 0.1).toFixed(2))))}
                className="rounded-lg p-1.5 text-slate-600 hover:bg-slate-100"
              >
                <ZoomIn className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                title="复位视图"
                onClick={() => {
                  setZoom(1);
                  setPan({ x: 0, y: 0 });
                  setDragPositions({});
                }}
                className="rounded-lg p-1.5 text-slate-600 hover:bg-slate-100"
              >
                <Maximize2 className="h-3.5 w-3.5" />
              </button>
            </div>

            <div className="pointer-events-none absolute right-3 bottom-3 rounded-lg bg-white/90 px-2.5 py-1 text-[11px] text-slate-500 shadow-2xs">
              提示：点击节点查看要点 · 拖拽节点微调位置 · 滚轮缩放画布
            </div>
          </div>
        </div>

        {/* 右侧节点详情抽屉 */}
        <div className="flex flex-col rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs lg:col-span-4">
          {activeSelectedNode ? (
            <div className="flex h-full flex-col justify-between space-y-4">
              <div className="space-y-4">
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600">
                      {activeSelectedNode.chapter}
                    </span>
                    <span
                      className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${
                        MASTERY_STYLE[activeSelectedNode.mastery].badge
                      }`}
                    >
                      {MASTERY_STYLE[activeSelectedNode.mastery].label}
                    </span>
                  </div>
                  <h2 className="mt-2 text-lg font-bold text-slate-900">
                    {activeSelectedNode.label}
                  </h2>
                  <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
                    {activeSelectedNode.summary}
                  </p>
                </div>

                {/* 一键切换掌握度 */}
                <div>
                  <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                    标记我的掌握状态
                  </p>
                  <div className="grid grid-cols-3 gap-1.5">
                    {(
                      [
                        ['mastered', '已掌握', CheckCircle2],
                        ['weak', '薄弱点', AlertTriangle],
                        ['review', '待复习', Clock],
                      ] as const
                    ).map(([status, text, Icon]) => {
                      const active = activeSelectedNode.mastery === status;
                      return (
                        <button
                          key={status}
                          type="button"
                          onClick={() => onUpdateNodeMastery(activeCourse.id, activeSelectedNode.id, status)}
                          className={`flex items-center justify-center gap-1 rounded-xl border py-1.5 text-xs font-medium transition-all ${
                            active
                              ? MASTERY_STYLE[status].badge + ' ring-1 ring-current'
                              : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                          }`}
                        >
                          <Icon className="h-3.5 w-3.5" />
                          <span>{text}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* 艾宾浩斯记忆保留率 */}
                {(() => {
                  const ret = calcRetention(activeSelectedNode);
                  const barColor =
                    ret.urgency === 'critical'
                      ? 'bg-rose-500'
                      : ret.urgency === 'due'
                      ? 'bg-amber-500'
                      : 'bg-teal-500';
                  return (
                    <div className="rounded-xl border border-blue-100 bg-blue-50/50 p-3">
                      <div className="flex items-center justify-between gap-2">
                        <span className="flex items-center gap-1.5 text-xs font-bold text-slate-800">
                          <BrainCircuit className="h-3.5 w-3.5 text-blue-600" />
                          <span>记忆保留率：{ret.retention}%</span>
                        </span>
                        <button
                          type="button"
                          onClick={() => onReviewNode(activeCourse.id, activeSelectedNode.id)}
                          className="inline-flex items-center gap-1 rounded-lg bg-blue-600 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-blue-700"
                        >
                          <Check className="h-3 w-3" />
                          <span>打卡复习</span>
                        </button>
                      </div>
                      <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-200">
                        <div
                          className={`h-full rounded-full transition-all ${barColor}`}
                          style={{ width: `${ret.retention}%` }}
                        />
                      </div>
                      <p className="mt-1.5 text-[11px] text-slate-600">
                        第 {ret.stage + 1} 轮记忆周期 · 已间隔 {ret.elapsedDays} 天 · {ret.nextReviewLabel}
                      </p>
                    </div>
                  );
                })()}

                {/* 核心要点 */}
                <div className="rounded-xl bg-slate-50 p-3">
                  <h3 className="text-xs font-bold text-slate-800">核心考点与要点</h3>
                  <ul className="mt-1.5 space-y-1">
                    {activeSelectedNode.keyPoints.map((kp, idx) => (
                      <li key={idx} className="flex items-start gap-1.5 text-xs text-slate-700">
                        <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-blue-500" />
                        <span>{kp}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                {/* 常见易错点 */}
                <div className="rounded-xl border border-rose-100 bg-rose-50/50 p-3">
                  <h3 className="text-xs font-bold text-rose-800">高频易错预警</h3>
                  <ul className="mt-1.5 space-y-1">
                    {activeSelectedNode.commonPitfalls.map((pf, idx) => (
                      <li key={idx} className="flex items-start gap-1.5 text-xs text-rose-700">
                        <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-rose-500" />
                        <span>{pf}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                {/* 关联错题记录 */}
                <div>
                  <div className="flex items-center justify-between">
                    <h3 className="flex items-center gap-1.5 text-xs font-bold text-slate-800">
                      <Bug className="h-3.5 w-3.5 text-rose-600" />
                      <span>挂载错题 ({selectedNodeDebugs.length})</span>
                    </h3>
                    <button
                      type="button"
                      onClick={() => onJumpToVaultWithNode(activeCourse.id, activeSelectedNode.id)}
                      className="text-[11px] font-medium text-blue-600 hover:underline"
                    >
                      去错题库查看 →
                    </button>
                  </div>
                  {selectedNodeDebugs.length > 0 ? (
                    <div className="mt-2 space-y-1.5">
                      {selectedNodeDebugs.map((d) => (
                        <button
                          key={d.id}
                          type="button"
                          onClick={() => onJumpToVaultWithNode(activeCourse.id, activeSelectedNode.id)}
                          className="block w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-left text-xs hover:border-blue-300 hover:bg-blue-50/40"
                        >
                          <p className="font-semibold text-slate-800 line-clamp-1">{d.title}</p>
                          <p className="mt-0.5 font-mono text-[10px] text-rose-600 line-clamp-1">
                            {d.errorMessage}
                          </p>
                        </button>
                      ))}
                    </div>
                  ) : (
                    <p className="mt-1.5 text-xs text-slate-400">
                      该知识点暂无挂载 Debug 记录，可在实验工作台或错题库关联添加。
                    </p>
                  )}
                </div>
              </div>

              <button
                type="button"
                onClick={() => onJumpToLab(activeCourse.id)}
                className="w-full rounded-xl bg-slate-900 py-2.5 text-xs font-semibold text-white hover:bg-slate-800"
              >
                前往《{activeCourse.name}》实验工作台 →
              </button>
            </div>
          ) : (
            <div className="flex h-full items-center justify-center text-xs text-slate-400">
              请在左侧图谱中点击任意知识节点
            </div>
          )}
        </div>
      </div>

      {/* 从笔记生成新课程图谱模态框 */}
      {showGenModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs">
          <div className="w-full max-w-xl rounded-2xl border border-slate-200 bg-white shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
              <div className="flex items-center gap-2">
                <Sparkles className="h-5 w-5 text-blue-600" />
                <h2 className="text-base font-bold text-slate-900">从课堂笔记 / 提纲一键生成知识图谱</h2>
              </div>
              <button
                type="button"
                onClick={() => setShowGenModal(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="space-y-4 px-6 py-5">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">课程名称</label>
                <input
                  type="text"
                  value={genCourseName}
                  onChange={(e) => setGenCourseName(e.target.value)}
                  placeholder="例如：计算机组成原理 / 数据库系统"
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
                />
              </div>

              <div>
                <div className="mb-1 flex items-center justify-between">
                  <label className="text-xs font-semibold text-slate-700">
                    粘贴 Markdown 笔记、提纲或箭头链路
                  </label>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setGenCourseName('计算机组成原理');
                        setGenNotes(SAMPLE_NOTE_TEMPLATE);
                      }}
                      className="text-xs font-medium text-blue-600 hover:underline"
                    >
                      填入示例笔记
                    </button>
                    <label className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-slate-200 px-2 py-0.5 text-xs text-slate-600 hover:bg-slate-50">
                      <FileUp className="h-3 w-3" />
                      <span>上传 .md/.txt</span>
                      <input
                        type="file"
                        accept=".md,.txt,text/plain,text/markdown"
                        onChange={handleNoteFileUpload}
                        className="hidden"
                      />
                    </label>
                  </div>
                </div>
                <textarea
                  rows={8}
                  value={genNotes}
                  onChange={(e) => setGenNotes(e.target.value)}
                  placeholder="支持 Markdown 标题 (# / ##)、编号列表，或使用 A -> B -> C 描述知识依赖链..."
                  className="w-full rounded-xl border border-slate-200 p-3 font-mono text-xs leading-relaxed focus:border-blue-500 focus:outline-none"
                />
              </div>
            </div>

            <div className="flex items-center justify-between border-t border-slate-100 px-6 py-4">
              <span className="text-[11px] text-slate-500">
                当前引擎：{aiConfig.enabled && aiConfig.apiKey ? aiConfig.model : '本地智能抽取引擎'}
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setShowGenModal(false)}
                  className="rounded-xl px-4 py-2 text-xs font-medium text-slate-600 hover:bg-slate-100"
                >
                  取消
                </button>
                <button
                  type="button"
                  disabled={generating}
                  onClick={handleGenerateGraph}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-4 py-2 text-xs font-semibold text-white shadow-xs hover:bg-blue-700 disabled:opacity-60"
                >
                  {generating && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                  <span>开始构建图谱</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

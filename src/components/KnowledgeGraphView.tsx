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
  isDark: boolean;
  onSelectCourse: (courseId: string) => void;
  onSelectNode: (nodeId: string | null) => void;
  onUpdateNodeMastery: (courseId: string, nodeId: string, mastery: MasteryStatus) => void;
  onReviewNode: (courseId: string, nodeId: string) => void;
  onAddCourse: (course: CourseGraph) => void;
  onJumpToVaultWithNode: (courseId: string, nodeId: string) => void;
  onJumpToLab: (courseId: string) => void;
  onToast: (msg: string) => void;
}

const NODE_W = 170;
const NODE_H = 60;

const MASTERY_STYLE: Record<
  MasteryStatus,
  {
    label: string;
    badge: string;
    dot: string;
    strokeLight: string;
    strokeDark: string;
    fillLight: string;
    fillDark: string;
  }
> = {
  mastered: {
    label: '已掌握',
    badge: 'border-emerald-500/35 bg-emerald-500/12 text-emerald-700 dark:text-emerald-300',
    dot: '#10b981',
    strokeLight: 'rgba(35, 35, 35, 0.24)',
    strokeDark: 'rgba(241, 238, 231, 0.22)',
    fillLight: '#faf8f4',
    fillDark: '#191919',
  },
  weak: {
    label: '薄弱点',
    badge: 'border-rose-500/35 bg-rose-500/12 text-rose-700 dark:text-rose-300',
    dot: '#e11d48',
    strokeLight: 'rgba(225, 29, 72, 0.65)',
    strokeDark: 'rgba(244, 63, 94, 0.72)',
    fillLight: '#fdf2f4',
    fillDark: '#26171a',
  },
  review: {
    label: '待复习',
    badge: 'border-[#ff9100]/45 bg-[#ff9100]/14 text-amber-800 dark:text-[#ff9100]',
    dot: '#ff9100',
    strokeLight: 'rgba(255, 145, 0, 0.7)',
    strokeDark: 'rgba(255, 145, 0, 0.72)',
    fillLight: '#fbf5ea',
    fillDark: '#261f14',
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
    const x = 48 + colIdx * 242;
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

function computeFitTransform(
  positions: Record<string, { x: number; y: number }>,
  viewW: number,
  viewH: number,
): { zoom: number; pan: { x: number; y: number } } {
  const vals = Object.values(positions);
  if (vals.length === 0 || viewW <= 80 || viewH <= 80) {
    return { zoom: 1, pan: { x: 0, y: 0 } };
  }
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  for (const p of vals) {
    if (p.x < minX) minX = p.x;
    if (p.y < minY) minY = p.y;
    if (p.x + NODE_W > maxX) maxX = p.x + NODE_W;
    if (p.y + NODE_H > maxY) maxY = p.y + NODE_H;
  }
  const graphW = Math.max(1, maxX - minX);
  const graphH = Math.max(1, maxY - minY);
  const padX = Math.max(36, Math.round(viewW * 0.045));
  const padTop = 36;
  const padBottom = 86;
  const availW = Math.max(200, viewW - padX * 2);
  const availH = Math.max(200, viewH - padTop - padBottom);
  const rawZoom = Math.min(availW / graphW, availH / graphH);
  const zoom = Math.min(1.35, Math.max(0.65, Number(rawZoom.toFixed(2))));
  const panX = Math.round((viewW - graphW * zoom) / 2 - minX * zoom);
  const panY = Math.round(padTop + (availH - graphH * zoom) / 2 - minY * zoom);
  return { zoom, pan: { x: panX, y: panY } };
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
  isDark,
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

  // 画布缩放、平移、自适应容器尺寸与节点临时拖拽坐标
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [canvasSize, setCanvasSize] = useState({ w: 1000, h: 560 });
  const [dragPositions, setDragPositions] = useState<Record<string, { x: number; y: number }>>({});
  const userInteractedRef = useRef(false);
  const canvasWrapRef = useRef<HTMLDivElement>(null);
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

  // 实时监听画布容器真实像素宽高，驱动自适应 SVG viewBox
  useEffect(() => {
    const el = canvasWrapRef.current;
    if (!el) return;
    const updateSize = (w: number, h: number) => {
      const rw = Math.round(w);
      const rh = Math.round(h);
      if (rw > 100 && rh > 100) {
        setCanvasSize((prev) => (prev.w === rw && prev.h === rh ? prev : { w: rw, h: rh }));
      }
    };
    const rect = el.getBoundingClientRect();
    updateSize(rect.width, rect.height);
    if (typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver((entries) => {
      for (const entry of entries) {
        updateSize(entry.contentRect.width, entry.contentRect.height);
      }
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  // 切换课程时重置交互与拖拽坐标，准备自适应居中
  useEffect(() => {
    setDragPositions({});
    userInteractedRef.current = false;
  }, [activeCourse.id]);

  const basePositions = useMemo(() => computeLayout(activeCourse.nodes), [activeCourse.nodes]);

  // 根据容器真实尺寸自动居中与缩放图谱（用户未手动拖拽缩放时）
  useEffect(() => {
    if (userInteractedRef.current) return;
    const fit = computeFitTransform(basePositions, canvasSize.w, canvasSize.h);
    setZoom(fit.zoom);
    setPan(fit.pan);
  }, [activeCourse.id, basePositions, canvasSize.w, canvasSize.h]);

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
      userInteractedRef.current = true;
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
      if (Math.abs(dx) > 2 || Math.abs(dy) > 2) {
        userInteractedRef.current = true;
      }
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

  const svgArrowDefault = isDark ? '#66635b' : '#9c988e';
  const svgEdgeDefault = isDark ? '#3a3936' : '#c9c4b8';
  const svgTextTitle = isDark ? '#f1eee7' : '#232323';
  const svgTextSub = isDark ? '#8a8882' : '#7c7a74';
  const svgBadgeStroke = isDark ? '#191919' : '#faf8f4';

  return (
    <div className="arch-fade-in mx-auto flex w-full max-w-[2320px] flex-1 flex-col gap-4 px-3 py-4 sm:px-5 lg:px-7">
      {/* 顶部建筑工具栏 */}
      <div className="arch-panel flex flex-col gap-3 rounded-lg p-3.5 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center gap-2">
          <span className="rounded-[4px] bg-[#191919] px-2 py-1 font-mono text-[10px] font-semibold tracking-wider text-[#ff9100]">
            01 // GRAPH
          </span>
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
                className={`flex items-center gap-1.5 rounded-[4px] border px-3 py-1.5 text-xs font-semibold transition-colors ${
                  active
                    ? 'border-[#ff9100] bg-[#191919] text-[#f1eee7]'
                    : 'border-[var(--border-subtle)] bg-[var(--bg-surface-2)] text-[var(--ink-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--ink-primary)]'
                }`}
              >
                <BookOpen className={`h-3.5 w-3.5 ${active ? 'text-[#ff9100]' : ''}`} />
                <span>{c.name}</span>
                <span
                  className={`rounded-[3px] px-1 font-mono text-[10px] ${
                    active
                      ? 'bg-[#ff9100]/20 text-[#ff9100]'
                      : 'bg-[var(--bg-surface)] text-[var(--ink-muted)]'
                  }`}
                >
                  {c.nodes.length}
                </span>
              </button>
            );
          })}

          <button
            type="button"
            onClick={() => setShowGenModal(true)}
            className="inline-flex items-center gap-1 rounded-[4px] border border-dashed border-[#ff9100]/70 bg-[#ff9100]/10 px-3 py-1.5 text-xs font-semibold text-amber-800 transition-colors hover:bg-[#ff9100]/20 dark:text-[#ff9100]"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>从笔记生成图谱</span>
          </button>
        </div>

        <div className="relative">
          <Search className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-[var(--ink-muted)]" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="检索知识节点或章节..."
            className="w-full rounded-[4px] border border-[var(--border-subtle)] bg-[var(--bg-surface-2)] py-1.5 pr-7 pl-8 text-xs text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] focus:border-[#ff9100] focus:outline-none sm:w-56"
          />
          {searchTerm && (
            <button
              type="button"
              onClick={() => setSearchTerm('')}
              className="absolute top-1/2 right-2 -translate-y-1/2 text-[var(--ink-muted)] hover:text-[var(--ink-primary)]"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* 主体：左侧沉浸式自适应画布 + 右侧固定舒适宽检查器 */}
      <div className="grid flex-1 grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1fr)_360px] xl:grid-cols-[minmax(0,1fr)_400px] 2xl:grid-cols-[minmax(0,1fr)_430px]">
        {/* 左侧图谱画布 */}
        <div className="arch-panel relative flex flex-col overflow-hidden rounded-lg lg:h-[calc(100vh-14.5rem)] lg:min-h-[520px]">
          {/* 顶部遥测信息条 */}
          <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-[var(--border-subtle)] px-4 py-2 text-xs">
            <div className="flex items-center gap-2 font-mono text-[11px] text-[var(--ink-secondary)]">
              <span className="font-bold text-[var(--ink-primary)]">
                {activeCourse.code} // {activeCourse.name}
              </span>
              <span className="text-[var(--ink-muted)]">|</span>
              <span>
                MASTERED <strong className="text-[var(--ink-primary)]">{masteredCount}</strong>/
                {activeCourse.nodes.length}
              </span>
            </div>
            <div className="flex items-center gap-3 font-mono text-[10px] text-[var(--ink-secondary)]">
              <span className="inline-flex items-center gap-1">
                <i className="h-2 w-2 rounded-full bg-emerald-500" /> 已掌握
              </span>
              <span className="inline-flex items-center gap-1">
                <i className="h-2 w-2 rounded-full bg-rose-500" /> 薄弱点
              </span>
              <span className="inline-flex items-center gap-1">
                <i className="h-2 w-2 rounded-full bg-[#ff9100]" /> 待复习
              </span>
            </div>
          </div>

          <div
            ref={canvasWrapRef}
            className="arch-dot-grid relative min-h-[440px] flex-1 w-full select-none"
          >
            {/* 右上角实时视口标尺 */}
            <div className="pointer-events-none absolute top-3 right-3 z-10 rounded-[4px] border border-[var(--border-subtle)] bg-[var(--bg-surface)]/90 px-2 py-0.5 font-mono text-[10px] text-[var(--ink-muted)] backdrop-blur-xs">
              ZOOM {Math.round(zoom * 100)}% // {canvasSize.w}×{canvasSize.h}
            </div>

            <svg
              ref={svgRef}
              className="h-full w-full cursor-grab active:cursor-grabbing"
              viewBox={`0 0 ${canvasSize.w} ${canvasSize.h}`}
              onMouseDown={handleSvgMouseDown}
              onMouseMove={handleSvgMouseMove}
              onMouseUp={handleSvgMouseUp}
              onMouseLeave={handleSvgMouseUp}
              onWheel={(e) => {
                // 按住 Ctrl/Cmd 时放行给全局 UI 缩放监听
                if (e.ctrlKey || e.metaKey) return;
                e.preventDefault();
                userInteractedRef.current = true;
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
                  <path d="M 0 1 L 10 5 L 0 9 z" fill={svgArrowDefault} />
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
                  <path d="M 0 1 L 10 5 L 0 9 z" fill="#ff9100" />
                </marker>
              </defs>

              <rect
                data-canvas-bg="1"
                x="0"
                y="0"
                width={canvasSize.w}
                height={canvasSize.h}
                fill="transparent"
              />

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
                    <g key={edge.id} opacity={weakOnly ? 0.2 : isHighlighted ? 1 : 0.65}>
                      <path
                        d={pathD}
                        fill="none"
                        stroke={isHighlighted ? '#ff9100' : svgEdgeDefault}
                        strokeWidth={isHighlighted ? 2.4 : 1.5}
                        markerEnd={isHighlighted ? 'url(#arrow-active)' : 'url(#arrow-default)'}
                      />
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
                    !matchesSearch ||
                    (focusNodeId !== null &&
                      !weakOnly &&
                      !relatedNodeIds.has(node.id) &&
                      !searchTerm.trim());

                  const bugCnt = debugCountByNode[node.id] || 0;
                  const nodeFill = isDark ? style.fillDark : style.fillLight;
                  const nodeStroke = isSelected
                    ? '#ff9100'
                    : isDark
                    ? style.strokeDark
                    : style.strokeLight;

                  return (
                    <g
                      key={node.id}
                      transform={`translate(${pos.x}, ${pos.y})`}
                      style={{ cursor: 'pointer', transition: 'opacity 180ms ease' }}
                      opacity={dimmed ? 0.22 : 1}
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
                        rx="6"
                        fill={nodeFill}
                        stroke={nodeStroke}
                        strokeWidth={isSelected ? 2.4 : 1.25}
                        filter={
                          isSelected
                            ? 'drop-shadow(0px 0px 10px rgba(255,145,0,0.28))'
                            : undefined
                        }
                      />
                      {/* 左侧掌握度状态竖条 */}
                      <rect x="6" y="10" width="3.5" height={NODE_H - 20} rx="1.5" fill={style.dot} />
                      <text x="16" y="23" fontSize="9.5" fill={svgTextSub} fontWeight="600">
                        {node.chapter.slice(0, 12)}
                      </text>
                      <text x="16" y="43" fontSize="12" fill={svgTextTitle} fontWeight="700">
                        {node.label.length > 13 ? `${node.label.slice(0, 12)}…` : node.label}
                      </text>

                      {/* 关联错题徽章 */}
                      {bugCnt > 0 && (
                        <g transform={`translate(${NODE_W - 18}, -8)`}>
                          <circle
                            cx="9"
                            cy="9"
                            r="9"
                            fill="#e11d48"
                            stroke={svgBadgeStroke}
                            strokeWidth="2"
                          />
                          <text
                            x="9"
                            y="12.5"
                            textAnchor="middle"
                            fontSize="9.5"
                            fontWeight="700"
                            fill="#ffffff"
                          >
                            {bugCnt}
                          </text>
                        </g>
                      )}
                    </g>
                  );
                })}

                {/* 高亮连线关系标签（置于节点上方防止截断） */}
                {!weakOnly &&
                  activeCourse.edges.map((edge) => {
                    const isHighlighted =
                      focusNodeId !== null &&
                      edge.relation &&
                      (edge.source === focusNodeId || edge.target === focusNodeId);
                    if (!isHighlighted) return null;
                    const sPos = nodePositions[edge.source];
                    const tPos = nodePositions[edge.target];
                    if (!sPos || !tPos) return null;
                    const x1 = sPos.x + NODE_W;
                    const y1 = sPos.y + NODE_H / 2;
                    const x2 = tPos.x;
                    const y2 = tPos.y + NODE_H / 2;
                    const lx = (x1 + x2) / 2;
                    const ly = (y1 + y2) / 2 - 4;
                    const pillW = Math.max(46, edge.relation.length * 11 + 14);
                    return (
                      <g key={`lbl-${edge.id}`} transform={`translate(${lx}, ${ly})`} style={{ pointerEvents: 'none' }}>
                        <rect
                          x={-pillW / 2}
                          y="-9"
                          width={pillW}
                          height="16"
                          rx="3"
                          fill={isDark ? '#161616' : '#f6f3ec'}
                          stroke="rgba(255, 145, 0, 0.5)"
                          strokeWidth="0.9"
                        />
                        <text
                          x="0"
                          y="2.5"
                          textAnchor="middle"
                          fontSize="9.5"
                          fontWeight="700"
                          fill="#ff9100"
                        >
                          {edge.relation}
                        </text>
                      </g>
                    );
                  })}
              </g>
            </svg>

            {/* 底部居中悬浮建筑 Dock */}
            <div className="absolute bottom-3.5 left-1/2 z-10 -translate-x-1/2">
              <div className="arch-halftone-frame rounded-[10px] p-1">
                <div className="flex items-center gap-1 rounded-[6px] border border-white/15 bg-[#191919] px-2 py-1 text-xs text-[#f1eee7]">
                  <button
                    type="button"
                    title="缩小画布"
                    onClick={() => {
                      userInteractedRef.current = true;
                      setZoom((z) => Math.max(0.65, Number((z - 0.1).toFixed(2))));
                    }}
                    className="rounded-[4px] p-1.5 text-[#cbcbcb] hover:bg-white/10 hover:text-[#f1eee7]"
                  >
                    <ZoomOut className="h-3.5 w-3.5" />
                  </button>
                  <span className="min-w-[42px] text-center font-mono text-[11px] font-semibold text-[#ff9100]">
                    {Math.round(zoom * 100)}%
                  </span>
                  <button
                    type="button"
                    title="放大画布"
                    onClick={() => {
                      userInteractedRef.current = true;
                      setZoom((z) => Math.min(1.6, Number((z + 0.1).toFixed(2))));
                    }}
                    className="rounded-[4px] p-1.5 text-[#cbcbcb] hover:bg-white/10 hover:text-[#f1eee7]"
                  >
                    <ZoomIn className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    title="自动适配并复位画布"
                    onClick={() => {
                      userInteractedRef.current = false;
                      setDragPositions({});
                      const fit = computeFitTransform(basePositions, canvasSize.w, canvasSize.h);
                      setZoom(fit.zoom);
                      setPan(fit.pan);
                    }}
                    className="inline-flex items-center gap-1 rounded-[4px] px-2 py-1 text-[11px] text-[#cbcbcb] hover:bg-white/10 hover:text-[#f1eee7]"
                  >
                    <Maximize2 className="h-3 w-3" />
                    <span className="hidden sm:inline">复位</span>
                  </button>

                  <span className="mx-1 h-4 w-px bg-white/15" />

                  <button
                    type="button"
                    onClick={() => setWeakOnly((v) => !v)}
                    className={`inline-flex items-center gap-1.5 rounded-[4px] border px-2.5 py-1 text-[11px] font-medium transition-colors ${
                      weakOnly
                        ? 'border-rose-500/60 bg-rose-500/20 text-rose-200'
                        : 'border-transparent text-[#cbcbcb] hover:bg-white/10 hover:text-[#f1eee7]'
                    }`}
                  >
                    <AlertTriangle className={`h-3 w-3 ${weakOnly ? 'text-rose-400' : 'text-[#ff9100]'}`} />
                    <span>薄弱点 ({weakCount})</span>
                  </button>

                  <span className="mx-1 h-4 w-px bg-white/15" />

                  <button
                    type="button"
                    onClick={handleExportSvg}
                    className="inline-flex items-center gap-1 rounded-[4px] bg-white/10 px-2.5 py-1 font-mono text-[11px] font-semibold text-[#f1eee7] hover:bg-[#ff9100] hover:text-[#191919]"
                  >
                    <Download className="h-3 w-3" />
                    <span>SVG</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* 右侧技术节点检查器 */}
        <div className="arch-panel flex flex-col justify-between overflow-y-auto rounded-lg p-5 lg:h-[calc(100vh-14.5rem)] lg:min-h-[520px]">
          {activeSelectedNode ? (
            <div className="flex h-full flex-col justify-between space-y-4">
              <div className="space-y-4">
                <div>
                  <div className="flex items-center justify-between gap-2 border-b border-dashed border-[var(--border-subtle)] pb-2.5">
                    <span className="font-mono text-[10px] font-semibold tracking-wider text-[var(--ink-muted)] uppercase">
                      NODE_SPEC // {activeSelectedNode.chapter}
                    </span>
                    <span
                      className={`rounded-[4px] border px-2 py-0.5 font-mono text-[10px] font-semibold ${
                        MASTERY_STYLE[activeSelectedNode.mastery].badge
                      }`}
                    >
                      {MASTERY_STYLE[activeSelectedNode.mastery].label}
                    </span>
                  </div>
                  <h2 className="mt-3 text-lg font-bold tracking-tight text-[var(--ink-primary)]">
                    {activeSelectedNode.label}
                  </h2>
                  <p className="mt-1.5 text-xs leading-relaxed text-[var(--ink-secondary)]">
                    {activeSelectedNode.summary}
                  </p>
                </div>

                {/* 一键切换掌握度 */}
                <div>
                  <p className="mb-1.5 font-mono text-[10px] font-semibold tracking-wider text-[var(--ink-muted)] uppercase">
                    MASTERY STATUS // 标记掌握度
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
                          onClick={() =>
                            onUpdateNodeMastery(activeCourse.id, activeSelectedNode.id, status)
                          }
                          className={`flex items-center justify-center gap-1 rounded-[4px] border py-1.5 text-xs font-medium transition-colors ${
                            active
                              ? `${MASTERY_STYLE[status].badge} ring-1 ring-current`
                              : 'border-[var(--border-subtle)] bg-[var(--bg-surface-2)] text-[var(--ink-secondary)] hover:border-[var(--border-strong)]'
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
                      ? 'bg-[#ff9100]'
                      : 'bg-emerald-500';
                  return (
                    <div className="arch-surface-2 rounded-lg p-3.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="flex items-center gap-1.5 font-mono text-xs font-bold text-[var(--ink-primary)]">
                          <BrainCircuit className="h-3.5 w-3.5 text-[#ff9100]" />
                          <span>记忆保留率：{ret.retention}%</span>
                        </span>
                        <button
                          type="button"
                          onClick={() => onReviewNode(activeCourse.id, activeSelectedNode.id)}
                          className="inline-flex items-center gap-1 rounded-[4px] bg-[#ff9100] px-2.5 py-1 font-mono text-[11px] font-bold text-[#191919] transition-opacity hover:opacity-90"
                        >
                          <Check className="h-3 w-3" />
                          <span>打卡复习</span>
                        </button>
                      </div>
                      <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-[var(--border-subtle)]">
                        <div
                          className={`h-full rounded-full transition-all ${barColor}`}
                          style={{ width: `${ret.retention}%` }}
                        />
                      </div>
                      <p className="mt-1.5 font-mono text-[10px] text-[var(--ink-muted)]">
                        STAGE {ret.stage + 1} · {ret.elapsedDays}D ELAPSED · {ret.nextReviewLabel}
                      </p>
                    </div>
                  );
                })()}

                {/* 核心要点 */}
                <div className="arch-surface-2 rounded-lg p-3">
                  <h3 className="font-mono text-[10px] font-bold tracking-wider text-[var(--ink-primary)] uppercase">
                    KEY POINTS // 核心考点与要点
                  </h3>
                  <ul className="mt-2 space-y-1.5">
                    {activeSelectedNode.keyPoints.map((kp, idx) => (
                      <li key={idx} className="flex items-start gap-2 text-xs text-[var(--ink-secondary)]">
                        <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-[#ff9100]" />
                        <span>{kp}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                {/* 常见易错点 */}
                <div className="rounded-lg border border-rose-500/30 bg-rose-500/8 p-3">
                  <h3 className="font-mono text-[10px] font-bold tracking-wider text-rose-700 uppercase dark:text-rose-300">
                    PITFALLS // 高频易错预警
                  </h3>
                  <ul className="mt-2 space-y-1.5">
                    {activeSelectedNode.commonPitfalls.map((pf, idx) => (
                      <li
                        key={idx}
                        className="flex items-start gap-2 text-xs text-rose-700 dark:text-rose-300"
                      >
                        <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-rose-500" />
                        <span>{pf}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                {/* 关联错题记录 */}
                <div>
                  <div className="flex items-center justify-between">
                    <h3 className="flex items-center gap-1.5 font-mono text-[11px] font-bold text-[var(--ink-primary)]">
                      <Bug className="h-3.5 w-3.5 text-rose-500" />
                      <span>挂载错题 ({selectedNodeDebugs.length})</span>
                    </h3>
                    <button
                      type="button"
                      onClick={() => onJumpToVaultWithNode(activeCourse.id, activeSelectedNode.id)}
                      className="font-mono text-[11px] font-semibold text-[#ff9100] hover:underline"
                    >
                      去错题库 →
                    </button>
                  </div>
                  {selectedNodeDebugs.length > 0 ? (
                    <div className="mt-2 space-y-1.5">
                      {selectedNodeDebugs.map((d) => (
                        <button
                          key={d.id}
                          type="button"
                          onClick={() => onJumpToVaultWithNode(activeCourse.id, activeSelectedNode.id)}
                          className="block w-full rounded-[4px] border border-[var(--border-subtle)] bg-[var(--bg-surface-2)] px-3 py-2 text-left text-xs transition-colors hover:border-[#ff9100]"
                        >
                          <p className="line-clamp-1 font-semibold text-[var(--ink-primary)]">{d.title}</p>
                          <p className="mt-0.5 line-clamp-1 font-mono text-[10px] text-rose-600 dark:text-rose-400">
                            {d.errorMessage}
                          </p>
                        </button>
                      ))}
                    </div>
                  ) : (
                    <p className="mt-1.5 text-xs text-[var(--ink-muted)]">
                      该知识点暂无挂载 Debug 记录，可在实验工作台或错题库关联添加。
                    </p>
                  )}
                </div>
              </div>

              <button
                type="button"
                onClick={() => onJumpToLab(activeCourse.id)}
                className="w-full rounded-[4px] bg-[#191919] py-2.5 text-xs font-semibold text-[#f1eee7] transition-colors hover:bg-[#ff9100] hover:text-[#191919] dark:border dark:border-white/20"
              >
                前往《{activeCourse.name}》实验工作台 →
              </button>
            </div>
          ) : (
            <div className="flex h-full items-center justify-center font-mono text-xs text-[var(--ink-muted)]">
              SELECT A NODE ON GRAPH
            </div>
          )}
        </div>
      </div>

      {/* 从笔记生成新课程图谱模态框 */}
      {showGenModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-[3px]"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setShowGenModal(false);
          }}
        >
          <div className="arch-panel w-full max-w-xl overflow-hidden rounded-lg">
            <div className="flex items-center justify-between border-b border-[var(--border-subtle)] px-6 py-4">
              <div className="flex items-center gap-2.5">
                <span className="flex h-7 w-7 items-center justify-center rounded-[4px] bg-[#191919] text-[#ff9100]">
                  <Sparkles className="h-4 w-4" />
                </span>
                <div>
                  <h2 className="text-sm font-bold text-[var(--ink-primary)]">
                    从课堂笔记 / 提纲一键生成知识图谱
                  </h2>
                  <p className="font-mono text-[10px] text-[var(--ink-muted)] uppercase">
                    MARKDOWN &amp; DEPENDENCY PARSER
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowGenModal(false)}
                className="rounded-[4px] p-1 text-[var(--ink-muted)] hover:bg-[var(--bg-surface-2)] hover:text-[var(--ink-primary)]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="space-y-4 px-6 py-5">
              <div>
                <label className="mb-1 block font-mono text-[11px] font-semibold text-[var(--ink-secondary)]">
                  课程名称 *
                </label>
                <input
                  type="text"
                  value={genCourseName}
                  onChange={(e) => setGenCourseName(e.target.value)}
                  placeholder="例如：计算机组成原理 / 数据库系统"
                  className="w-full rounded-[4px] border border-[var(--border-subtle)] bg-[var(--bg-surface-2)] px-3 py-2 text-xs text-[var(--ink-primary)] focus:border-[#ff9100] focus:outline-none"
                />
              </div>

              <div>
                <div className="mb-1 flex items-center justify-between">
                  <label className="font-mono text-[11px] font-semibold text-[var(--ink-secondary)]">
                    粘贴 Markdown 笔记、提纲或箭头链路
                  </label>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setGenCourseName('计算机组成原理');
                        setGenNotes(SAMPLE_NOTE_TEMPLATE);
                      }}
                      className="font-mono text-[11px] font-semibold text-[#ff9100] hover:underline"
                    >
                      填入示例笔记
                    </button>
                    <label className="inline-flex cursor-pointer items-center gap-1 rounded-[4px] border border-[var(--border-subtle)] bg-[var(--bg-surface-2)] px-2 py-0.5 text-xs text-[var(--ink-secondary)] hover:border-[#ff9100]">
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
                  className="w-full rounded-[4px] border border-[var(--border-subtle)] bg-[#141414] p-3 font-mono text-xs leading-relaxed text-[#f1eee7] placeholder:text-[#8a8882] focus:border-[#ff9100] focus:outline-none"
                />
              </div>
            </div>

            <div className="flex items-center justify-between border-t border-[var(--border-subtle)] px-6 py-3.5">
              <span className="font-mono text-[11px] text-[var(--ink-muted)]">
                ENGINE: {aiConfig.enabled && aiConfig.apiKey ? aiConfig.model : 'LOCAL STATIC PARSER'}
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setShowGenModal(false)}
                  className="rounded-[4px] px-4 py-2 text-xs font-medium text-[var(--ink-secondary)] hover:bg-[var(--bg-surface-2)]"
                >
                  取消
                </button>
                <button
                  type="button"
                  disabled={generating}
                  onClick={handleGenerateGraph}
                  className="inline-flex items-center gap-1.5 rounded-[4px] bg-[#ff9100] px-4 py-2 font-mono text-xs font-bold text-[#191919] transition-opacity hover:opacity-90 disabled:opacity-60"
                >
                  {generating && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                  <span>构建图谱</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

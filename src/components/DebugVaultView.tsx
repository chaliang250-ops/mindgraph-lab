import { useEffect, useMemo, useState } from 'react';
import { Bug, Compass, Plus, Search, Tag, Trash2, X } from 'lucide-react';
import type { CourseGraph, DebugEntry } from '../types';

interface DebugVaultViewProps {
  courses: CourseGraph[];
  debugEntries: DebugEntry[];
  filterCourseId: string;
  filterNodeId: string | null;
  filterTag?: string | null;
  onClearNodeFilter: () => void;
  onClearTagFilter?: () => void;
  onLocateInGraph: (courseId: string, nodeId: string) => void;
  onAddDebugEntry: (entry: DebugEntry) => void;
  onDeleteDebugEntry: (id: string) => void;
  onUpdateEntryTags: (entryId: string, tags: string[]) => void;
  onToast: (msg: string) => void;
}

export const RECOMMENDED_DEBUG_TAGS = [
  '野指针',
  '边界条件',
  '段错误',
  '递归出口',
  '死锁',
  '内存泄漏',
  'TCP粘包',
  '数组越界',
];

function parseTagList(raw: string): string[] {
  return Array.from(
    new Set(
      raw
        .split(/[,，、\s]+/)
        .map((t) => t.trim())
        .filter(Boolean),
    ),
  );
}

function renderSplitDiffLines(code: string, kind: 'before' | 'after') {
  const lines = code.split(/\r?\n/);
  const marker = kind === 'before' ? '-' : '+';
  const markerColor = kind === 'before' ? 'text-rose-400' : 'text-emerald-400';
  const bgHover = kind === 'before' ? 'hover:bg-rose-500/8' : 'hover:bg-emerald-500/8';

  return lines.map((line, idx) => (
    <div key={idx} className={`flex font-mono text-[11px] leading-[1.6] ${bgHover}`}>
      <span className="w-8 shrink-0 select-none border-r border-white/8 bg-[#141414] pr-1.5 text-right text-[#5b5a56]">
        {String(idx + 1).padStart(2, '0')}
      </span>
      <span className={`w-5 shrink-0 select-none text-center font-bold ${markerColor}`}>
        {marker}
      </span>
      <span className="whitespace-pre pr-3 text-[#f1eee7]">{line || ' '}</span>
    </div>
  ));
}

export function DebugVaultView({
  courses,
  debugEntries,
  filterCourseId,
  filterNodeId,
  filterTag,
  onClearNodeFilter,
  onClearTagFilter,
  onLocateInGraph,
  onAddDebugEntry,
  onDeleteDebugEntry,
  onUpdateEntryTags,
  onToast,
}: DebugVaultViewProps) {
  const [courseFilter, setCourseFilter] = useState<string>(filterCourseId || 'all');
  const [tagFilter, setTagFilter] = useState<string | null>(filterTag ?? null);
  const [searchTerm, setSearchTerm] = useState('');
  const [inlineTagInputs, setInlineTagInputs] = useState<Record<string, string>>({});
  const [showAddModal, setShowAddModal] = useState(false);

  // 同步外部从 CommandPalette 传入的标签过滤
  useEffect(() => {
    if (filterTag !== undefined) {
      setTagFilter(filterTag);
    }
  }, [filterTag]);

  // 新增表单状态
  const [newCourseId, setNewCourseId] = useState(courses[0]?.id || 'ds');
  const [newNodeId, setNewNodeId] = useState(courses[0]?.nodes[0]?.id || '');
  const [newTitle, setNewTitle] = useState('');
  const [newError, setNewError] = useState('');
  const [newRootCause, setNewRootCause] = useState('');
  const [newLang, setNewLang] = useState('C');
  const [newTagsInput, setNewTagsInput] = useState('');
  const [newBefore, setNewBefore] = useState('');
  const [newAfter, setNewAfter] = useState('');

  const courseMap = useMemo(() => {
    const map = new Map<string, CourseGraph>();
    courses.forEach((c) => map.set(c.id, c));
    return map;
  }, [courses]);

  // 汇总全部标签及出现频次
  const tagCounts = useMemo(() => {
    const counts = new Map<string, number>();
    for (const entry of debugEntries) {
      for (const tag of entry.tags) {
        counts.set(tag, (counts.get(tag) || 0) + 1);
      }
    }
    return Array.from(counts.entries()).sort((a, b) => b[1] - a[1]);
  }, [debugEntries]);

  const filteredEntries = useMemo(() => {
    return debugEntries.filter((entry) => {
      if (filterNodeId && entry.nodeId !== filterNodeId) return false;
      if (courseFilter !== 'all' && entry.courseId !== courseFilter) return false;
      if (tagFilter && !entry.tags.includes(tagFilter)) return false;
      if (searchTerm.trim()) {
        const q = searchTerm.toLowerCase();
        const hit =
          entry.title.toLowerCase().includes(q) ||
          entry.errorMessage.toLowerCase().includes(q) ||
          entry.rootCause.toLowerCase().includes(q) ||
          entry.tags.some((t) => t.toLowerCase().includes(q));
        if (!hit) return false;
      }
      return true;
    });
  }, [debugEntries, filterNodeId, courseFilter, tagFilter, searchTerm]);

  const modalCourse = courseMap.get(newCourseId) || courses[0];

  const handleToggleRecommendedTag = (tag: string) => {
    const current = parseTagList(newTagsInput);
    const exists = current.includes(tag);
    const next = exists ? current.filter((t) => t !== tag) : [...current, tag];
    setNewTagsInput(next.join(', '));
  };

  const handleCreateEntry = () => {
    if (!newTitle.trim() || !newError.trim() || !newNodeId) {
      onToast('请填写错题标题、报错信息并选择关联知识点');
      return;
    }
    const parsedTags = parseTagList(newTagsInput);
    const tags = Array.from(
      new Set([newLang, ...(parsedTags.length > 0 ? parsedTags : ['手动记录'])]),
    );

    const entry: DebugEntry = {
      id: `dbg-${Date.now()}`,
      courseId: modalCourse.id,
      nodeId: newNodeId,
      title: newTitle.trim(),
      errorMessage: newError.trim(),
      rootCause: newRootCause.trim() || '请补充根因复盘',
      beforeCode: newBefore || '// 修复前代码',
      afterCode: newAfter || '// 修复后代码',
      language: newLang,
      tags,
      createdAt: new Date().toLocaleString('zh-CN', { hour12: false }),
    };
    onAddDebugEntry(entry);
    setShowAddModal(false);
    setNewTitle('');
    setNewError('');
    setNewRootCause('');
    setNewTagsInput('');
    setNewBefore('');
    setNewAfter('');
    onToast('已新增错题并关联至对应知识图谱节点');
  };

  const handleAddInlineTag = (entry: DebugEntry) => {
    const raw = (inlineTagInputs[entry.id] || '').trim();
    if (!raw) return;
    const additions = parseTagList(raw);
    if (additions.length === 0) return;
    const nextTags = Array.from(new Set([...entry.tags, ...additions]));
    onUpdateEntryTags(entry.id, nextTags);
    setInlineTagInputs((prev) => ({ ...prev, [entry.id]: '' }));
  };

  const handleRemoveInlineTag = (entry: DebugEntry, tagToRemove: string) => {
    if (tagFilter === tagToRemove && entry.tags.length === 1) {
      setTagFilter(null);
      onClearTagFilter?.();
    }
    onUpdateEntryTags(
      entry.id,
      entry.tags.filter((t) => t !== tagToRemove),
    );
  };

  const handleSelectTag = (next: string | null) => {
    setTagFilter(next);
    if (next === null) {
      onClearTagFilter?.();
    }
  };

  return (
    <div className="arch-fade-in mx-auto w-full max-w-[2320px] space-y-4 px-3 py-4 sm:px-5 lg:px-7">
      {/* 顶部建筑筛选条与标签云 */}
      <div className="arch-panel space-y-3 rounded-lg p-4">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-[4px] bg-[#191919] px-2 py-1 font-mono text-[10px] font-semibold tracking-wider text-[#ff9100]">
              03 // DEBUG VAULT
            </span>

            <select
              value={courseFilter}
              onChange={(e) => {
                onClearNodeFilter();
                setCourseFilter(e.target.value);
              }}
              className="rounded-[4px] border border-[var(--border-subtle)] bg-[var(--bg-surface-2)] px-3 py-1.5 text-xs font-semibold text-[var(--ink-primary)] focus:border-[#ff9100] focus:outline-none"
            >
              <option value="all">全部课程 ({debugEntries.length})</option>
              {courses.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>

            {filterNodeId && (
              <span className="inline-flex items-center gap-1 rounded-[4px] border border-[#ff9100]/50 bg-[#ff9100]/12 px-2.5 py-1 font-mono text-[11px] font-semibold text-amber-800 dark:text-[#ff9100]">
                <span>NODE FILTER ACTIVE</span>
                <button type="button" onClick={onClearNodeFilter} className="hover:opacity-75">
                  <X className="h-3.5 w-3.5" />
                </button>
              </span>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-[var(--ink-muted)]" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="搜索报错日志 / 标签 / 关键词..."
                className="w-48 rounded-[4px] border border-[var(--border-subtle)] bg-[var(--bg-surface-2)] py-1.5 pr-3 pl-8 text-xs text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] focus:border-[#ff9100] focus:outline-none sm:w-64"
              />
            </div>

            <button
              type="button"
              onClick={() => {
                setNewCourseId(courses[0]?.id || 'ds');
                setNewNodeId(courses[0]?.nodes[0]?.id || '');
                setShowAddModal(true);
              }}
              className="inline-flex items-center gap-1.5 rounded-[4px] bg-[#ff9100] px-3.5 py-1.5 font-mono text-xs font-bold text-[#191919] transition-opacity hover:opacity-90"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>记录新错题</span>
            </button>
          </div>
        </div>

        {/* 标签云筛选栏 */}
        <div className="flex flex-wrap items-center gap-1.5 border-t border-dashed border-[var(--border-subtle)] pt-2.5">
          <span className="inline-flex items-center gap-1 font-mono text-[10px] font-semibold tracking-wider text-[var(--ink-muted)] uppercase">
            <Tag className="h-3 w-3 text-[#ff9100]" />
            <span>TAGS:</span>
          </span>
          <button
            type="button"
            onClick={() => handleSelectTag(null)}
            className={`rounded-[4px] border px-2.5 py-0.5 font-mono text-[11px] font-medium transition-colors ${
              tagFilter === null
                ? 'border-[#ff9100] bg-[#191919] text-[#f1eee7]'
                : 'border-[var(--border-subtle)] bg-[var(--bg-surface-2)] text-[var(--ink-secondary)] hover:border-[var(--border-strong)]'
            }`}
          >
            全部 ({debugEntries.length})
          </button>
          {tagCounts.map(([tag, count]) => {
            const active = tagFilter === tag;
            return (
              <button
                key={tag}
                type="button"
                onClick={() => handleSelectTag(active ? null : tag)}
                className={`inline-flex items-center gap-1 rounded-[4px] border px-2.5 py-0.5 font-mono text-[11px] font-medium transition-colors ${
                  active
                    ? 'border-[#ff9100] bg-[#191919] text-[#ff9100]'
                    : 'border-[var(--border-subtle)] bg-[var(--bg-surface-2)] text-[var(--ink-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--ink-primary)]'
                }`}
              >
                {active && <span className="h-1.5 w-1.5 rounded-full bg-[#ff9100]" />}
                <span>#{tag}</span>
                <span className="opacity-65">({count})</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* 错题卡片列表 */}
      {filteredEntries.length === 0 ? (
        <div className="arch-panel flex flex-col items-center justify-center rounded-lg border-dashed py-16 text-center">
          <Bug className="h-10 w-10 text-[var(--ink-muted)]" />
          <p className="mt-3 font-mono text-xs font-bold tracking-wider text-[var(--ink-primary)] uppercase">
            NO MATCHING DEBUG RECORDS
          </p>
          <p className="mt-1 text-xs text-[var(--ink-muted)]">
            可调整筛选条件或取消标签过滤，也可以点击右上角新增一条错题。
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 min-[1900px]:grid-cols-2">
          {filteredEntries.map((entry) => {
            const course = courseMap.get(entry.courseId);
            const node = course?.nodes.find((n) => n.id === entry.nodeId);

            return (
              <div key={entry.id} className="arch-panel rounded-lg p-5">
                <div className="flex flex-col justify-between gap-3 border-b border-[var(--border-subtle)] pb-3 sm:flex-row sm:items-start">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-[4px] border border-[var(--border-subtle)] bg-[var(--bg-surface-2)] px-2 py-0.5 font-mono text-[10px] font-semibold text-[var(--ink-primary)]">
                        {course?.code || 'CS'} · {course?.name || '专业课'}
                      </span>
                      {node && (
                        <span className="rounded-[4px] border border-[#ff9100]/40 bg-[#ff9100]/12 px-2 py-0.5 text-[11px] font-semibold text-amber-800 dark:text-[#ff9100]">
                          节点：{node.label}
                        </span>
                      )}
                      <span className="rounded-[4px] bg-[#191919] px-2 py-0.5 font-mono text-[10px] font-semibold text-[#f1eee7]">
                        {entry.language}
                      </span>
                      <span className="font-mono text-[10px] text-[var(--ink-muted)]">
                        {entry.createdAt}
                      </span>
                    </div>

                    <h3 className="mt-2 text-base font-bold text-[var(--ink-primary)]">
                      {entry.title}
                    </h3>

                    {/* 卡片标签展示与行内编辑 */}
                    <div className="mt-2 flex flex-wrap items-center gap-1.5">
                      {entry.tags.map((tag) => {
                        const isTagActive = tagFilter === tag;
                        return (
                          <span
                            key={tag}
                            className={`inline-flex items-center gap-1 rounded-[4px] border px-2 py-0.5 font-mono text-[11px] font-medium ${
                              isTagActive
                                ? 'border-[#ff9100] bg-[#191919] text-[#ff9100]'
                                : 'border-[var(--border-subtle)] bg-[var(--bg-surface-2)] text-[var(--ink-secondary)]'
                            }`}
                          >
                            <button
                              type="button"
                              onClick={() => handleSelectTag(isTagActive ? null : tag)}
                              className="hover:underline"
                            >
                              #{tag}
                            </button>
                            <button
                              type="button"
                              title={`移除标签 ${tag}`}
                              onClick={() => handleRemoveInlineTag(entry, tag)}
                              className="opacity-65 hover:text-rose-500 hover:opacity-100"
                            >
                              <X className="h-3 w-3" />
                            </button>
                          </span>
                        );
                      })}

                      <form
                        onSubmit={(e) => {
                          e.preventDefault();
                          handleAddInlineTag(entry);
                        }}
                        className="inline-flex items-center gap-1"
                      >
                        <input
                          type="text"
                          value={inlineTagInputs[entry.id] || ''}
                          onChange={(e) =>
                            setInlineTagInputs((prev) => ({
                              ...prev,
                              [entry.id]: e.target.value,
                            }))
                          }
                          placeholder="+ 标签"
                          className="w-20 rounded-[4px] border border-dashed border-[var(--border-strong)] bg-transparent px-2 py-0.5 font-mono text-[11px] text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] focus:w-28 focus:border-[#ff9100] focus:outline-none"
                        />
                      </form>
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center gap-2">
                    <button
                      type="button"
                      onClick={() => onLocateInGraph(entry.courseId, entry.nodeId)}
                      className="inline-flex items-center gap-1 rounded-[4px] border border-[var(--border-strong)] bg-[var(--bg-surface-2)] px-3 py-1.5 font-mono text-[11px] font-semibold text-[var(--ink-primary)] transition-colors hover:border-[#ff9100] hover:text-[#ff9100]"
                    >
                      <Compass className="h-3.5 w-3.5 text-[#ff9100]" />
                      <span>在图谱中定位</span>
                    </button>
                    <button
                      type="button"
                      title="删除记录"
                      onClick={() => onDeleteDebugEntry(entry.id)}
                      className="rounded-[4px] border border-[var(--border-subtle)] p-1.5 text-[var(--ink-muted)] hover:border-rose-500/50 hover:bg-rose-500/12 hover:text-rose-500"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                {/* 报错与根因 */}
                <div className="mt-3 space-y-2">
                  <div className="rounded-[4px] border border-rose-500/35 bg-[#191919] px-3 py-2 font-mono text-xs text-rose-300">
                    <span className="mr-2 font-bold text-rose-500">[ERR]</span>
                    {entry.errorMessage}
                  </div>
                  <p className="text-xs leading-relaxed text-[var(--ink-secondary)]">
                    <strong className="text-[var(--ink-primary)]">根因复盘：</strong>
                    {entry.rootCause}
                  </p>
                </div>

                {/* IDE Split Diff 修复前后对比 */}
                <div className="mt-3 grid grid-cols-1 gap-3 md:grid-cols-2">
                  <div className="overflow-hidden rounded-[6px] border border-rose-500/35 bg-[#191919]">
                    <div className="flex items-center justify-between border-b border-white/10 bg-[#141414] px-3 py-1.5 font-mono text-[10px] font-bold">
                      <span className="text-rose-400">BEFORE // 修复前 (BUGGY)</span>
                      <span className="text-[#66635b]">{entry.language}</span>
                    </div>
                    <div className="overflow-x-auto py-2">
                      {renderSplitDiffLines(entry.beforeCode, 'before')}
                    </div>
                  </div>

                  <div className="overflow-hidden rounded-[6px] border border-emerald-500/35 bg-[#191919]">
                    <div className="flex items-center justify-between border-b border-white/10 bg-[#141414] px-3 py-1.5 font-mono text-[10px] font-bold">
                      <span className="text-emerald-400">AFTER // 修复后 (FIXED)</span>
                      <span className="text-[#66635b]">{entry.language}</span>
                    </div>
                    <div className="overflow-x-auto py-2">
                      {renderSplitDiffLines(entry.afterCode, 'after')}
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* 新增错题弹窗 */}
      {showAddModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-[3px]"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setShowAddModal(false);
          }}
        >
          <div className="arch-panel w-full max-w-xl overflow-hidden rounded-lg">
            <div className="flex items-center justify-between border-b border-[var(--border-subtle)] px-6 py-4">
              <div className="flex items-center gap-2">
                <Bug className="h-5 w-5 text-[#ff9100]" />
                <h2 className="text-sm font-bold text-[var(--ink-primary)]">
                  记录新 Debug 错题并绑定知识节点
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                className="rounded-[4px] p-1 text-[var(--ink-muted)] hover:bg-[var(--bg-surface-2)]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="max-h-[72vh] space-y-3 overflow-y-auto px-6 py-5">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[var(--ink-secondary)]">
                    课程
                  </label>
                  <select
                    value={newCourseId}
                    onChange={(e) => {
                      const cid = e.target.value;
                      setNewCourseId(cid);
                      const c = courseMap.get(cid);
                      setNewNodeId(c?.nodes[0]?.id || '');
                    }}
                    className="w-full rounded-[4px] border border-[var(--border-subtle)] bg-[var(--bg-surface-2)] px-3 py-2 text-xs text-[var(--ink-primary)] focus:border-[#ff9100] focus:outline-none"
                  >
                    {courses.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-[var(--ink-secondary)]">
                    绑定图谱节点
                  </label>
                  <select
                    value={newNodeId}
                    onChange={(e) => setNewNodeId(e.target.value)}
                    className="w-full rounded-[4px] border border-[var(--border-subtle)] bg-[var(--bg-surface-2)] px-3 py-2 text-xs text-[var(--ink-primary)] focus:border-[#ff9100] focus:outline-none"
                  >
                    {modalCourse.nodes.map((n) => (
                      <option key={n.id} value={n.id}>
                        {n.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-[var(--ink-secondary)]">
                    语言
                  </label>
                  <select
                    value={newLang}
                    onChange={(e) => setNewLang(e.target.value)}
                    className="w-full rounded-[4px] border border-[var(--border-subtle)] bg-[var(--bg-surface-2)] px-3 py-2 text-xs text-[var(--ink-primary)] focus:border-[#ff9100] focus:outline-none"
                  >
                    {['C', 'C++', 'Python', 'Java', 'TypeScript'].map((l) => (
                      <option key={l} value={l}>
                        {l}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-[var(--ink-secondary)]">
                  错题标题 *
                </label>
                <input
                  type="text"
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  placeholder="例如：Dijkstra 未跳过堆中过期节点导致超时"
                  className="w-full rounded-[4px] border border-[var(--border-subtle)] bg-[var(--bg-surface-2)] px-3 py-2 text-xs text-[var(--ink-primary)] focus:border-[#ff9100] focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-[var(--ink-secondary)]">
                  报错信息 *
                </label>
                <input
                  type="text"
                  value={newError}
                  onChange={(e) => setNewError(e.target.value)}
                  placeholder="例如：Time Limit Exceeded / Segmentation fault"
                  className="w-full rounded-[4px] border border-[var(--border-subtle)] bg-[var(--bg-surface-2)] px-3 py-2 font-mono text-xs text-rose-600 focus:border-[#ff9100] focus:outline-none dark:text-rose-400"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-[var(--ink-secondary)]">
                  标签（逗号或空格分隔，也可点选推荐标签）
                </label>
                <input
                  type="text"
                  value={newTagsInput}
                  onChange={(e) => setNewTagsInput(e.target.value)}
                  placeholder="例如：边界条件, 堆优化, 超时"
                  className="w-full rounded-[4px] border border-[var(--border-subtle)] bg-[var(--bg-surface-2)] px-3 py-2 text-xs text-[var(--ink-primary)] focus:border-[#ff9100] focus:outline-none"
                />
                <div className="mt-1.5 flex flex-wrap gap-1.5">
                  {RECOMMENDED_DEBUG_TAGS.map((tag) => {
                    const selected = parseTagList(newTagsInput).includes(tag);
                    return (
                      <button
                        key={tag}
                        type="button"
                        onClick={() => handleToggleRecommendedTag(tag)}
                        className={`rounded-[4px] border px-2 py-0.5 font-mono text-[10px] font-medium transition-colors ${
                          selected
                            ? 'border-[#ff9100] bg-[#ff9100] text-[#191919]'
                            : 'border-[var(--border-subtle)] bg-[var(--bg-surface-2)] text-[var(--ink-secondary)] hover:border-[var(--border-strong)]'
                        }`}
                      >
                        + {tag}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-[var(--ink-secondary)]">
                  根因分析
                </label>
                <textarea
                  rows={2}
                  value={newRootCause}
                  onChange={(e) => setNewRootCause(e.target.value)}
                  placeholder="为什么会出现这个 Bug？下次如何避免？"
                  className="w-full rounded-[4px] border border-[var(--border-subtle)] bg-[var(--bg-surface-2)] p-2.5 text-xs text-[var(--ink-primary)] focus:border-[#ff9100] focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block font-mono text-[11px] font-semibold text-rose-500">
                    修复前代码
                  </label>
                  <textarea
                    rows={4}
                    value={newBefore}
                    onChange={(e) => setNewBefore(e.target.value)}
                    className="w-full rounded-[4px] border border-rose-500/35 bg-[#141414] p-2.5 font-mono text-xs text-[#f1eee7] focus:border-[#ff9100] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-mono text-[11px] font-semibold text-emerald-500">
                    修复后代码
                  </label>
                  <textarea
                    rows={4}
                    value={newAfter}
                    onChange={(e) => setNewAfter(e.target.value)}
                    className="w-full rounded-[4px] border border-emerald-500/35 bg-[#141414] p-2.5 font-mono text-xs text-[#f1eee7] focus:border-[#ff9100] focus:outline-none"
                  />
                </div>
              </div>
            </div>

            <div className="flex justify-end gap-2 border-t border-[var(--border-subtle)] px-6 py-3.5">
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                className="rounded-[4px] px-4 py-2 text-xs font-medium text-[var(--ink-secondary)] hover:bg-[var(--bg-surface-2)]"
              >
                取消
              </button>
              <button
                type="button"
                onClick={handleCreateEntry}
                className="rounded-[4px] bg-[#ff9100] px-4 py-2 font-mono text-xs font-bold text-[#191919] transition-opacity hover:opacity-90"
              >
                保存入库
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

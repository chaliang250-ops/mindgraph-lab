import { useMemo, useState } from 'react';
import { Bug, Compass, Plus, Search, Tag, Trash2, X } from 'lucide-react';
import type { CourseGraph, DebugEntry } from '../types';

interface DebugVaultViewProps {
  courses: CourseGraph[];
  debugEntries: DebugEntry[];
  filterCourseId: string;
  filterNodeId: string | null;
  onClearNodeFilter: () => void;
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

const TAG_PALETTE = [
  'bg-blue-50 text-blue-700 border-blue-200',
  'bg-teal-50 text-teal-700 border-teal-200',
  'bg-amber-50 text-amber-700 border-amber-200',
  'bg-indigo-50 text-indigo-700 border-indigo-200',
  'bg-rose-50 text-rose-700 border-rose-200',
];

function getTagBadgeClass(tag: string, active: boolean): string {
  if (active) return 'bg-blue-600 text-white border-blue-600';
  let hash = 0;
  for (let i = 0; i < tag.length; i++) {
    hash = (hash * 31 + tag.charCodeAt(i)) | 0;
  }
  return TAG_PALETTE[Math.abs(hash) % TAG_PALETTE.length];
}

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

export function DebugVaultView({
  courses,
  debugEntries,
  filterCourseId,
  filterNodeId,
  onClearNodeFilter,
  onLocateInGraph,
  onAddDebugEntry,
  onDeleteDebugEntry,
  onUpdateEntryTags,
  onToast,
}: DebugVaultViewProps) {
  const [courseFilter, setCourseFilter] = useState<string>(filterCourseId || 'all');
  const [tagFilter, setTagFilter] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [inlineTagInputs, setInlineTagInputs] = useState<Record<string, string>>({});
  const [showAddModal, setShowAddModal] = useState(false);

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
    const tags = Array.from(new Set([newLang, ...(parsedTags.length > 0 ? parsedTags : ['手动记录'])]));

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
    }
    onUpdateEntryTags(
      entry.id,
      entry.tags.filter((t) => t !== tagToRemove),
    );
  };

  return (
    <div className="mx-auto max-w-7xl space-y-4 px-4 py-5 sm:px-6">
      {/* 顶部筛选条 */}
      <div className="space-y-3 rounded-2xl border border-slate-200 bg-white/95 p-4 shadow-2xs backdrop-blur-xs">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div className="flex flex-wrap items-center gap-2">
            <select
              value={courseFilter}
              onChange={(e) => {
                onClearNodeFilter();
                setCourseFilter(e.target.value);
              }}
              className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700 focus:border-blue-500 focus:outline-none"
            >
              <option value="all">全部课程 ({debugEntries.length})</option>
              {courses.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>

            {filterNodeId && (
              <span className="inline-flex items-center gap-1 rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-700">
                <span>仅看选中知识节点</span>
                <button type="button" onClick={onClearNodeFilter} className="hover:text-blue-900">
                  <X className="h-3.5 w-3.5" />
                </button>
              </span>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="搜索报错日志 / 标签 / 关键词..."
                className="w-48 rounded-xl border border-slate-200 bg-slate-50 py-1.5 pr-3 pl-8 text-xs focus:border-blue-500 focus:bg-white focus:outline-none sm:w-64"
              />
            </div>

            <button
              type="button"
              onClick={() => {
                setNewCourseId(courses[0]?.id || 'ds');
                setNewNodeId(courses[0]?.nodes[0]?.id || '');
                setShowAddModal(true);
              }}
              className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-3.5 py-1.5 text-xs font-semibold text-white shadow-xs hover:bg-blue-700"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>记录新错题</span>
            </button>
          </div>
        </div>

        {/* 标签云筛选栏 */}
        <div className="flex flex-wrap items-center gap-1.5 border-t border-slate-100 pt-2.5">
          <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-500">
            <Tag className="h-3 w-3 text-blue-600" />
            <span>标签筛选：</span>
          </span>
          <button
            type="button"
            onClick={() => setTagFilter(null)}
            className={`rounded-full border px-2.5 py-0.5 text-[11px] font-medium transition-all ${
              tagFilter === null
                ? 'border-slate-900 bg-slate-900 text-white'
                : 'border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100'
            }`}
          >
            全部标签
          </button>
          {tagCounts.map(([tag, count]) => {
            const active = tagFilter === tag;
            return (
              <button
                key={tag}
                type="button"
                onClick={() => setTagFilter(active ? null : tag)}
                className={`rounded-full border px-2.5 py-0.5 text-[11px] font-medium transition-all ${getTagBadgeClass(
                  tag,
                  active,
                )}`}
              >
                #{tag} ({count})
              </button>
            );
          })}
        </div>
      </div>

      {/* 错题卡片列表 */}
      {filteredEntries.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-white/95 py-16 text-center">
          <Bug className="h-10 w-10 text-slate-300" />
          <p className="mt-3 text-sm font-semibold text-slate-700">未找到匹配的 Debug 错题记录</p>
          <p className="mt-1 text-xs text-slate-400">可调整筛选条件或取消标签过滤，也可以新增一条错题。</p>
        </div>
      ) : (
        <div className="space-y-4">
          {filteredEntries.map((entry) => {
            const course = courseMap.get(entry.courseId);
            const node = course?.nodes.find((n) => n.id === entry.nodeId);

            return (
              <div
                key={entry.id}
                className="rounded-2xl border border-slate-200 bg-white/95 p-5 shadow-2xs backdrop-blur-xs transition-shadow hover:shadow-sm"
              >
                <div className="flex flex-col justify-between gap-3 border-b border-slate-100 pb-3 sm:flex-row sm:items-start">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-700">
                        {course?.name || '专业课'}
                      </span>
                      {node && (
                        <span className="rounded-md bg-blue-50 px-2 py-0.5 text-[11px] font-semibold text-blue-700">
                          节点：{node.label}
                        </span>
                      )}
                      <span className="rounded-md bg-slate-900 px-2 py-0.5 font-mono text-[10px] text-white">
                        {entry.language}
                      </span>
                      <span className="text-[11px] text-slate-400">{entry.createdAt}</span>
                    </div>
                    <h3 className="mt-2 text-base font-bold text-slate-900">{entry.title}</h3>

                    {/* 卡片标签展示与行内编辑 */}
                    <div className="mt-2 flex flex-wrap items-center gap-1.5">
                      {entry.tags.map((tag) => (
                        <span
                          key={tag}
                          className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-medium ${getTagBadgeClass(
                            tag,
                            tagFilter === tag,
                          )}`}
                        >
                          <button
                            type="button"
                            onClick={() => setTagFilter(tagFilter === tag ? null : tag)}
                            className="hover:underline"
                          >
                            #{tag}
                          </button>
                          <button
                            type="button"
                            title={`移除标签 ${tag}`}
                            onClick={() => handleRemoveInlineTag(entry, tag)}
                            className="opacity-65 hover:opacity-100"
                          >
                            <X className="h-3 w-3" />
                          </button>
                        </span>
                      ))}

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
                          className="w-20 rounded-full border border-dashed border-slate-300 bg-slate-50 px-2.5 py-0.5 text-[11px] text-slate-700 placeholder:text-slate-400 focus:w-28 focus:border-blue-400 focus:bg-white focus:outline-none"
                        />
                      </form>
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center gap-2">
                    <button
                      type="button"
                      onClick={() => onLocateInGraph(entry.courseId, entry.nodeId)}
                      className="inline-flex items-center gap-1 rounded-xl border border-blue-200 bg-blue-50 px-3 py-1.5 text-xs font-semibold text-blue-700 hover:bg-blue-100"
                    >
                      <Compass className="h-3.5 w-3.5" />
                      <span>在图谱中定位</span>
                    </button>
                    <button
                      type="button"
                      title="删除记录"
                      onClick={() => onDeleteDebugEntry(entry.id)}
                      className="rounded-xl border border-slate-200 p-1.5 text-slate-400 hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                {/* 报错与根因 */}
                <div className="mt-3 space-y-2">
                  <div className="rounded-xl border border-rose-200 bg-rose-50/80 px-3 py-2 font-mono text-xs text-rose-800">
                    {entry.errorMessage}
                  </div>
                  <p className="text-xs leading-relaxed text-slate-700">
                    <strong className="text-slate-900">根因分析：</strong>
                    {entry.rootCause}
                  </p>
                </div>

                {/* 修复前后对比 */}
                <div className="mt-3 grid grid-cols-1 gap-3 md:grid-cols-2">
                  <div className="overflow-hidden rounded-xl border border-rose-200 bg-rose-50/40">
                    <div className="border-b border-rose-200/70 bg-rose-100/70 px-3 py-1 text-[11px] font-bold text-rose-800">
                      修复前 (Buggy)
                    </div>
                    <pre className="overflow-x-auto p-3 font-mono text-[11px] leading-relaxed text-slate-800">
                      {entry.beforeCode}
                    </pre>
                  </div>

                  <div className="overflow-hidden rounded-xl border border-emerald-200 bg-emerald-50/40">
                    <div className="border-b border-emerald-200/70 bg-emerald-100/70 px-3 py-1 text-[11px] font-bold text-emerald-800">
                      修复后 (Fixed)
                    </div>
                    <pre className="overflow-x-auto p-3 font-mono text-[11px] leading-relaxed text-slate-800">
                      {entry.afterCode}
                    </pre>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* 新增错题弹窗 */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs">
          <div className="w-full max-w-xl rounded-2xl border border-slate-200 bg-white shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
              <div className="flex items-center gap-2">
                <Bug className="h-5 w-5 text-blue-600" />
                <h2 className="text-base font-bold text-slate-900">记录新 Debug 错题并绑定知识节点</h2>
              </div>
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="max-h-[72vh] space-y-3 overflow-y-auto px-6 py-5">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">课程</label>
                  <select
                    value={newCourseId}
                    onChange={(e) => {
                      const cid = e.target.value;
                      setNewCourseId(cid);
                      const c = courseMap.get(cid);
                      setNewNodeId(c?.nodes[0]?.id || '');
                    }}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs focus:border-blue-500 focus:outline-none"
                  >
                    {courses.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">绑定图谱节点</label>
                  <select
                    value={newNodeId}
                    onChange={(e) => setNewNodeId(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs focus:border-blue-500 focus:outline-none"
                  >
                    {modalCourse.nodes.map((n) => (
                      <option key={n.id} value={n.id}>
                        {n.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">语言</label>
                  <select
                    value={newLang}
                    onChange={(e) => setNewLang(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs focus:border-blue-500 focus:outline-none"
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
                <label className="mb-1 block text-xs font-semibold text-slate-700">错题标题 *</label>
                <input
                  type="text"
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  placeholder="例如：Dijkstra 未跳过堆中过期节点导致超时"
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs focus:border-blue-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">报错信息 *</label>
                <input
                  type="text"
                  value={newError}
                  onChange={(e) => setNewError(e.target.value)}
                  placeholder="例如：Time Limit Exceeded / Segmentation fault"
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 font-mono text-xs text-rose-700 focus:border-blue-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  标签（逗号或空格分隔，也可点选推荐标签）
                </label>
                <input
                  type="text"
                  value={newTagsInput}
                  onChange={(e) => setNewTagsInput(e.target.value)}
                  placeholder="例如：边界条件, 堆优化, 超时"
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs focus:border-blue-500 focus:outline-none"
                />
                <div className="mt-1.5 flex flex-wrap gap-1.5">
                  {RECOMMENDED_DEBUG_TAGS.map((tag) => {
                    const selected = parseTagList(newTagsInput).includes(tag);
                    return (
                      <button
                        key={tag}
                        type="button"
                        onClick={() => handleToggleRecommendedTag(tag)}
                        className={`rounded-full border px-2 py-0.5 text-[10px] font-medium transition-all ${
                          selected
                            ? 'border-blue-600 bg-blue-600 text-white'
                            : 'border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100'
                        }`}
                      >
                        + {tag}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">根因分析</label>
                <textarea
                  rows={2}
                  value={newRootCause}
                  onChange={(e) => setNewRootCause(e.target.value)}
                  placeholder="为什么会出现这个 Bug？下次如何避免？"
                  className="w-full rounded-xl border border-slate-200 p-2.5 text-xs focus:border-blue-500 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-rose-700">修复前代码</label>
                  <textarea
                    rows={4}
                    value={newBefore}
                    onChange={(e) => setNewBefore(e.target.value)}
                    className="w-full rounded-xl border border-rose-200 bg-rose-50/30 p-2.5 font-mono text-xs focus:border-blue-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-emerald-700">修复后代码</label>
                  <textarea
                    rows={4}
                    value={newAfter}
                    onChange={(e) => setNewAfter(e.target.value)}
                    className="w-full rounded-xl border border-emerald-200 bg-emerald-50/30 p-2.5 font-mono text-xs focus:border-blue-500 focus:outline-none"
                  />
                </div>
              </div>
            </div>

            <div className="flex justify-end gap-2 border-t border-slate-100 px-6 py-4">
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                className="rounded-xl px-4 py-2 text-xs font-medium text-slate-600 hover:bg-slate-100"
              >
                取消
              </button>
              <button
                type="button"
                onClick={handleCreateEntry}
                className="rounded-xl bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700"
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

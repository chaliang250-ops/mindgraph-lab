import { useState } from 'react';
import {
  AlertOctagon,
  Bug,
  Check,
  Copy,
  Download,
  FileText,
  ImagePlus,
  Loader2,
  ShieldCheck,
  Sparkles,
  Terminal,
  Trash2,
  X,
} from 'lucide-react';
import { DEMO_LAB_SAMPLE } from '../data/seedData';
import { RECOMMENDED_DEBUG_TAGS } from './DebugVaultView';
import {
  downloadTextFile,
  exportReportToMarkdown,
  exportReportToWordDoc,
  generateLabReport,
} from '../services/aiEngine';
import type { AiConfig, CourseGraph, DebugEntry, LabReportDraft } from '../types';

interface LabWorkbenchViewProps {
  courses: CourseGraph[];
  activeCourseId: string;
  aiConfig: AiConfig;
  onSaveReport: (report: LabReportDraft) => void;
  onAddDebugEntry: (entry: DebugEntry) => void;
  onToast: (msg: string) => void;
}

export function LabWorkbenchView({
  courses,
  activeCourseId,
  aiConfig,
  onSaveReport,
  onAddDebugEntry,
  onToast,
}: LabWorkbenchViewProps) {
  const [courseId, setCourseId] = useState(activeCourseId || courses[0]?.id || 'ds');
  const [title, setTitle] = useState('');
  const [objective, setObjective] = useState('');
  const [language, setLanguage] = useState('C');
  const [code, setCode] = useState('');
  const [terminalOutput, setTerminalOutput] = useState('');
  const [screenshotDataUrl, setScreenshotDataUrl] = useState('');

  const [complianceError, setComplianceError] = useState<string | null>(null);
  const [generating, setGenerating] = useState(false);
  const [activeReport, setActiveReport] = useState<LabReportDraft | null>(null);
  const [copied, setCopied] = useState(false);

  // 沉淀至错题库弹窗
  const [showSaveBugModal, setShowSaveBugModal] = useState(false);
  const [bugNodeId, setBugNodeId] = useState('');
  const [bugTitle, setBugTitle] = useState('');
  const [bugErrorMsg, setBugErrorMsg] = useState('');
  const [bugRootCause, setBugRootCause] = useState('');
  const [bugTagsInput, setBugTagsInput] = useState('');
  const [bugBeforeCode, setBugBeforeCode] = useState('');

  const selectedCourse = courses.find((c) => c.id === courseId) || courses[0];

  const handleFillDemo = () => {
    setCourseId(DEMO_LAB_SAMPLE.courseId);
    setTitle(DEMO_LAB_SAMPLE.title);
    setObjective(DEMO_LAB_SAMPLE.objective);
    setLanguage(DEMO_LAB_SAMPLE.language);
    setCode(DEMO_LAB_SAMPLE.code);
    setTerminalOutput(DEMO_LAB_SAMPLE.terminalOutput);
    setScreenshotDataUrl(DEMO_LAB_SAMPLE.screenshotDataUrl);
    setComplianceError(null);
    onToast('已一键填入「单链表原地反转」实操代码与运行截图演示数据');
  };

  const handleScreenshotUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setScreenshotDataUrl(reader.result);
        setComplianceError(null);
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleGenerate = async () => {
    // 学术合规双闸门校验
    const cleanCodeLen = code.replace(/\s+/g, '').length;
    const hasOutputProof = Boolean(screenshotDataUrl) || terminalOutput.trim().length >= 10;

    if (!title.trim()) {
      setComplianceError('请先填写本次实验题目，以便围绕具体实验目标梳理原理。');
      return;
    }
    if (cleanCodeLen < 20) {
      setComplianceError(
        '【学术合规拦截】拒绝空题代写！请先粘贴你本人编写的实操代码（至少 20 个有效字符）。',
      );
      return;
    }
    if (!hasOutputProof) {
      setComplianceError(
        '【学术合规拦截】缺少实机运行凭证！请先上传终端运行截图，或粘贴不少于 10 字的真实运行输出日志。',
      );
      return;
    }

    setComplianceError(null);
    setGenerating(true);
    try {
      const result = await generateLabReport(
        {
          courseName: selectedCourse.name,
          title: title.trim(),
          objective: objective.trim(),
          code,
          language,
          terminalOutput: terminalOutput.trim(),
          hasScreenshot: Boolean(screenshotDataUrl),
        },
        aiConfig,
      );

      const draft: LabReportDraft = {
        id: `rep-${Date.now()}`,
        courseId: selectedCourse.id,
        title: title.trim(),
        objective: objective.trim(),
        code,
        language,
        screenshotDataUrl,
        terminalOutput: terminalOutput.trim(),
        principleSection: result.principleSection,
        codeWalkthrough: result.codeWalkthrough,
        bugAnalysis: result.bugAnalysis,
        conclusion: result.conclusion,
        createdAt: new Date().toLocaleString('zh-CN', { hour12: false }),
      };

      setActiveReport(draft);
      onSaveReport(draft);
      onToast(
        result.notice ||
          `结构化实验报告草稿已生成（${result.usedRemote ? '自定义大模型' : '本地静态分析引擎'}）`,
      );
    } finally {
      setGenerating(false);
    }
  };

  const handleCopyMarkdown = async () => {
    if (!activeReport) return;
    const md = exportReportToMarkdown(activeReport, selectedCourse.name);
    await navigator.clipboard.writeText(md);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
    onToast('已复制 Markdown 格式实验报告到剪贴板');
  };

  const openSaveBugModal = () => {
    if (!activeReport) return;
    setBugNodeId(selectedCourse.nodes[0]?.id || '');
    setBugTitle(`${activeReport.title} — 调试排错记录`);
    setBugErrorMsg(
      activeReport.terminalOutput.split(/\r?\n/)[0] || '边界指针未判空 / 运行异常',
    );
    setBugRootCause('在修改指针或访问边界元素前，缺少空值检查与上下文暂存。');
    setBugTagsInput('实验工作台沉淀');
    setBugBeforeCode('// 请补充修复前的缺陷代码片段\n' + activeReport.code.slice(0, 260));
    setShowSaveBugModal(true);
  };

  const handleConfirmSaveBug = () => {
    if (!activeReport || !bugTitle.trim() || !bugNodeId) {
      onToast('请完善错题标题并选择关联的知识图谱节点');
      return;
    }
    const extraTags = bugTagsInput
      .split(/[,，、\s]+/)
      .map((t) => t.trim())
      .filter(Boolean);
    const entry: DebugEntry = {
      id: `dbg-${Date.now()}`,
      courseId: selectedCourse.id,
      nodeId: bugNodeId,
      title: bugTitle.trim(),
      errorMessage: bugErrorMsg.trim() || '实验调试异常',
      rootCause: bugRootCause.trim() || '请补充根因分析',
      beforeCode: bugBeforeCode,
      afterCode: activeReport.code.slice(0, 420),
      language: activeReport.language,
      tags: Array.from(new Set([activeReport.language, ...(extraTags.length ? extraTags : ['实验工作台沉淀'])])),
      createdAt: new Date().toLocaleString('zh-CN', { hour12: false }),
    };
    onAddDebugEntry(entry);
    setShowSaveBugModal(false);
    onToast('已成功沉淀至「错题代码库」并绑定对应知识图谱节点！');
  };

  return (
    <div className="mx-auto max-w-7xl space-y-4 px-4 py-5 sm:px-6">
      {/* 学术诚信合规硬约束横幅 */}
      <div className="flex flex-col justify-between gap-3 rounded-2xl border border-teal-200 bg-gradient-to-r from-teal-50 to-blue-50 px-5 py-3.5 sm:flex-row sm:items-center">
        <div className="flex items-start gap-3">
          <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-teal-600 text-white">
            <ShieldCheck className="h-4 w-4" />
          </div>
          <div>
            <h2 className="text-sm font-bold text-slate-900">
              学术合规双闸门机制 · 拒绝“一键代写”，只消灭机械排版内耗
            </h2>
            <p className="mt-0.5 text-xs text-slate-600">
              系统架构硬性要求先提交<strong>「本人实操代码」</strong>与<strong>「终端运行截图或运行日志」</strong>，方可解锁实验原理梳理与标准 Word/Markdown 草稿生成。
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={handleFillDemo}
          className="shrink-0 rounded-xl border border-blue-200 bg-white px-3.5 py-2 text-xs font-semibold text-blue-700 shadow-2xs hover:bg-blue-50"
        >
          一键填入演示案例
        </button>
      </div>

      {/* 合规拦截错误提示 */}
      {complianceError && (
        <div className="flex items-start gap-2.5 rounded-2xl border border-rose-300 bg-rose-50 px-4 py-3 text-xs font-medium text-rose-800 shadow-2xs">
          <AlertOctagon className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
          <span>{complianceError}</span>
        </div>
      )}

      {/* 双栏工作台 */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* 左侧：实操代码与运行凭证录入区 */}
        <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs lg:col-span-6">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <h3 className="text-sm font-bold text-slate-900">1. 提交实操输入与运行凭证</h3>
            <span className="text-[11px] text-slate-400">必填：代码 + 运行截图/日志</span>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-semibold text-slate-700">关联专业课程</label>
              <select
                value={courseId}
                onChange={(e) => setCourseId(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium focus:border-blue-500 focus:outline-none"
              >
                {courses.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name} ({c.code})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">编程语言</label>
              <select
                value={language}
                onChange={(e) => setLanguage(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium focus:border-blue-500 focus:outline-none"
              >
                {['C', 'C++', 'Python', 'Java', 'TypeScript'].map((lang) => (
                  <option key={lang} value={lang}>
                    {lang}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">实验题目 *</label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="例如：实验二 单链表原地反转与内存释放"
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs focus:border-blue-500 focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">实验目的（选填）</label>
            <input
              type="text"
              value={objective}
              onChange={(e) => setObjective(e.target.value)}
              placeholder="简述本次实验要验证的核心算法或系统机制..."
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs focus:border-blue-500 focus:outline-none"
            />
          </div>

          <div>
            <div className="mb-1 flex items-center justify-between">
              <label className="text-xs font-semibold text-slate-700">本人实操代码 *</label>
              <span className="text-[11px] text-slate-400">
                有效字符：{code.replace(/\s+/g, '').length} / 20+
              </span>
            </div>
            <textarea
              rows={8}
              value={code}
              onChange={(e) => setCode(e.target.value)}
              placeholder="请粘贴你自己编写调试的实验源码..."
              className="w-full rounded-xl border border-slate-200 bg-slate-950 p-3 font-mono text-xs leading-relaxed text-slate-100 placeholder:text-slate-500 focus:border-blue-500 focus:outline-none"
            />
          </div>

          {/* 运行结果验证区 */}
          <div className="space-y-3 rounded-xl border border-slate-200 bg-slate-50/70 p-3.5">
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-1.5 text-xs font-bold text-slate-800">
                <Terminal className="h-3.5 w-3.5 text-teal-600" />
                <span>运行结果验证（上传截图或粘贴日志二选一/全填）*</span>
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100">
                <ImagePlus className="h-3.5 w-3.5 text-blue-600" />
                <span>{screenshotDataUrl ? '更换终端截图' : '上传运行截图'}</span>
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleScreenshotUpload}
                  className="hidden"
                />
              </label>

              {screenshotDataUrl && (
                <button
                  type="button"
                  onClick={() => setScreenshotDataUrl('')}
                  className="inline-flex items-center gap-1 rounded-xl border border-rose-200 bg-rose-50 px-2.5 py-1.5 text-xs text-rose-700 hover:bg-rose-100"
                >
                  <Trash2 className="h-3 w-3" />
                  <span>移除截图</span>
                </button>
              )}
            </div>

            {screenshotDataUrl && (
              <div className="overflow-hidden rounded-lg border border-slate-200 bg-slate-900">
                <img
                  src={screenshotDataUrl}
                  alt="终端运行截图预览"
                  className="max-h-40 w-full object-contain"
                />
              </div>
            )}

            <textarea
              rows={3}
              value={terminalOutput}
              onChange={(e) => setTerminalOutput(e.target.value)}
              placeholder="粘贴终端输出结果或编译报错日志（例如：gcc output / Python Traceback）..."
              className="w-full rounded-xl border border-slate-200 bg-white p-2.5 font-mono text-xs text-slate-800 focus:border-blue-500 focus:outline-none"
            />
          </div>

          <button
            type="button"
            disabled={generating}
            onClick={handleGenerate}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-blue-700 disabled:opacity-60"
          >
            {generating ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Sparkles className="h-4 w-4" />
            )}
            <span>{generating ? '正在结构化梳理中...' : '生成结构化实验报告草稿'}</span>
          </button>
        </div>

        {/* 右侧：结构化实验报告生成与编辑区 */}
        <div className="flex flex-col rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs lg:col-span-6">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
            <h3 className="flex items-center gap-1.5 text-sm font-bold text-slate-900">
              <FileText className="h-4 w-4 text-blue-600" />
              <span>2. 结构化报告草稿（支持直接修订与导出）</span>
            </h3>
            {activeReport && (
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={handleCopyMarkdown}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
                >
                  {copied ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
                  <span>复制 MD</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const md = exportReportToMarkdown(activeReport, selectedCourse.name);
                    downloadTextFile(`${activeReport.title}.md`, md);
                    onToast('已下载 Markdown 实验报告 (.md)');
                  }}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
                >
                  <Download className="h-3.5 w-3.5" />
                  <span>导出 .md</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    exportReportToWordDoc(activeReport, selectedCourse.name);
                    onToast('已生成标准 Word 排版报告 (.doc)');
                  }}
                  className="inline-flex items-center gap-1 rounded-lg bg-slate-900 px-2.5 py-1 text-xs font-semibold text-white hover:bg-slate-800"
                >
                  <Download className="h-3.5 w-3.5" />
                  <span>导出 Word (.doc)</span>
                </button>
              </div>
            )}
          </div>

          {activeReport ? (
            <div className="mt-4 flex-1 space-y-4">
              <div>
                <label className="mb-1 block text-xs font-bold text-blue-700">一、实验原理梳理</label>
                <textarea
                  rows={4}
                  value={activeReport.principleSection}
                  onChange={(e) =>
                    setActiveReport({ ...activeReport, principleSection: e.target.value })
                  }
                  className="w-full rounded-xl border border-slate-200 bg-slate-50/70 p-2.5 text-xs leading-relaxed text-slate-800 focus:border-blue-500 focus:bg-white focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold text-blue-700">二、核心代码逻辑拆解</label>
                <textarea
                  rows={4}
                  value={activeReport.codeWalkthrough}
                  onChange={(e) =>
                    setActiveReport({ ...activeReport, codeWalkthrough: e.target.value })
                  }
                  className="w-full rounded-xl border border-slate-200 bg-slate-50/70 p-2.5 text-xs leading-relaxed text-slate-800 focus:border-blue-500 focus:bg-white focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold text-blue-700">三、报错诊断与踩坑自查</label>
                <textarea
                  rows={4}
                  value={activeReport.bugAnalysis}
                  onChange={(e) =>
                    setActiveReport({ ...activeReport, bugAnalysis: e.target.value })
                  }
                  className="w-full rounded-xl border border-slate-200 bg-slate-50/70 p-2.5 text-xs leading-relaxed text-slate-800 focus:border-blue-500 focus:bg-white focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold text-blue-700">
                  四、实验结论框架（请保留个人实测思考）
                </label>
                <textarea
                  rows={3}
                  value={activeReport.conclusion}
                  onChange={(e) =>
                    setActiveReport({ ...activeReport, conclusion: e.target.value })
                  }
                  className="w-full rounded-xl border border-amber-200 bg-amber-50/50 p-2.5 text-xs leading-relaxed text-slate-800 focus:border-amber-400 focus:bg-white focus:outline-none"
                />
              </div>

              <button
                type="button"
                onClick={openSaveBugModal}
                className="flex w-full items-center justify-center gap-2 rounded-xl border border-rose-200 bg-rose-50 py-2.5 text-xs font-semibold text-rose-700 hover:bg-rose-100"
              >
                <Bug className="h-4 w-4" />
                <span>将本次调试踩坑一键沉淀至「错题代码库」并绑定知识节点</span>
              </button>
            </div>
          ) : (
            <div className="flex flex-1 flex-col items-center justify-center py-16 text-center">
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-100 text-slate-400">
                <FileText className="h-7 w-7" />
              </div>
              <p className="mt-3 text-sm font-semibold text-slate-700">等待提交代码与运行凭证</p>
              <p className="mt-1 max-w-xs text-xs text-slate-400">
                请在左侧填写实验代码与终端输出（或点击右上角“一键填入演示案例”），生成后支持在线微调并一键导出 Word/Markdown。
              </p>
            </div>
          )}
        </div>
      </div>

      {/* 沉淀至错题库弹窗 */}
      {showSaveBugModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs">
          <div className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
              <div className="flex items-center gap-2">
                <Bug className="h-5 w-5 text-rose-600" />
                <h2 className="text-base font-bold text-slate-900">沉淀调试记录至错题代码库</h2>
              </div>
              <button
                type="button"
                onClick={() => setShowSaveBugModal(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="space-y-3 px-6 py-5">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  绑定《{selectedCourse.name}》知识图谱节点
                </label>
                <select
                  value={bugNodeId}
                  onChange={(e) => setBugNodeId(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs font-medium focus:border-blue-500 focus:outline-none"
                >
                  {selectedCourse.nodes.map((n) => (
                    <option key={n.id} value={n.id}>
                      {n.chapter} · {n.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">错题摘要标题</label>
                <input
                  type="text"
                  value={bugTitle}
                  onChange={(e) => setBugTitle(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs focus:border-blue-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">核心报错信息</label>
                <input
                  type="text"
                  value={bugErrorMsg}
                  onChange={(e) => setBugErrorMsg(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 font-mono text-xs text-rose-700 focus:border-blue-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">根因复盘</label>
                <textarea
                  rows={2}
                  value={bugRootCause}
                  onChange={(e) => setBugRootCause(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 p-2.5 text-xs focus:border-blue-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">标签（逗号/空格分隔，支持推荐点选）</label>
                <input
                  type="text"
                  value={bugTagsInput}
                  onChange={(e) => setBugTagsInput(e.target.value)}
                  placeholder="例如：野指针, 边界条件"
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs focus:border-blue-500 focus:outline-none"
                />
                <div className="mt-1.5 flex flex-wrap gap-1">
                  {RECOMMENDED_DEBUG_TAGS.map((tag) => {
                    const arr = bugTagsInput.split(/[,，、\s]+/).map((t) => t.trim()).filter(Boolean);
                    const active = arr.includes(tag);
                    return (
                      <button
                        key={tag}
                        type="button"
                        onClick={() => {
                          const next = active ? arr.filter((t) => t !== tag) : [...arr, tag];
                          setBugTagsInput(next.join(', '));
                        }}
                        className={`rounded-full border px-2 py-0.5 text-[10px] font-medium ${
                          active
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
                <label className="mb-1 block text-xs font-semibold text-slate-700">修复前有问题的代码片段</label>
                <textarea
                  rows={3}
                  value={bugBeforeCode}
                  onChange={(e) => setBugBeforeCode(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-rose-50/40 p-2.5 font-mono text-xs focus:border-blue-500 focus:outline-none"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 border-t border-slate-100 px-6 py-4">
              <button
                type="button"
                onClick={() => setShowSaveBugModal(false)}
                className="rounded-xl px-4 py-2 text-xs font-medium text-slate-600 hover:bg-slate-100"
              >
                取消
              </button>
              <button
                type="button"
                onClick={handleConfirmSaveBug}
                className="rounded-xl bg-rose-600 px-4 py-2 text-xs font-semibold text-white hover:bg-rose-700"
              >
                确认绑定并入库
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

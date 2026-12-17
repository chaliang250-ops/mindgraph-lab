import { useEffect, useState } from 'react';
import {
  AlertOctagon,
  Bug,
  Check,
  Copy,
  Download,
  FileCode2,
  FileText,
  ImagePlus,
  Loader2,
  Maximize2,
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

const LANG_EXT: Record<string, string> = {
  C: 'LAB_MAIN.C',
  'C++': 'LAB_MAIN.CPP',
  Python: 'LAB_MAIN.PY',
  Java: 'LabMain.java',
  TypeScript: 'lab_main.ts',
};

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
  const [showScreenshotLightbox, setShowScreenshotLightbox] = useState(false);

  useEffect(() => {
    if (!showScreenshotLightbox) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setShowScreenshotLightbox(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [showScreenshotLightbox]);

  // 沉淀至错题库弹窗
  const [showSaveBugModal, setShowSaveBugModal] = useState(false);
  const [bugNodeId, setBugNodeId] = useState('');
  const [bugTitle, setBugTitle] = useState('');
  const [bugErrorMsg, setBugErrorMsg] = useState('');
  const [bugRootCause, setBugRootCause] = useState('');
  const [bugTagsInput, setBugTagsInput] = useState('');
  const [bugBeforeCode, setBugBeforeCode] = useState('');

  const selectedCourse = courses.find((c) => c.id === courseId) || courses[0];
  const cleanCodeLen = code.replace(/\s+/g, '').length;
  const gate1Ready = cleanCodeLen >= 20;
  const gate2Ready = Boolean(screenshotDataUrl) || terminalOutput.trim().length >= 10;

  const codeLineCount = Math.max(8, code.split('\n').length);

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
    if (!title.trim()) {
      setComplianceError('请先填写本次实验题目，以便围绕具体实验目标梳理原理。');
      return;
    }
    if (!gate1Ready) {
      setComplianceError(
        '【学术合规拦截】拒绝空题代写！请先粘贴你本人编写的实操代码（至少 20 个有效字符）。',
      );
      return;
    }
    if (!gate2Ready) {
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
      tags: Array.from(
        new Set([activeReport.language, ...(extraTags.length ? extraTags : ['实验工作台沉淀'])]),
      ),
      createdAt: new Date().toLocaleString('zh-CN', { hour12: false }),
    };
    onAddDebugEntry(entry);
    setShowSaveBugModal(false);
    onToast('已成功沉淀至「错题代码库」并绑定对应知识图谱节点！');
  };

  return (
    <div className="arch-fade-in mx-auto flex w-full max-w-[2320px] flex-1 flex-col gap-4 px-3 py-4 sm:px-5 lg:px-7">
      {/* 顶部学术诚信双闸门横幅 */}
      <div className="arch-panel flex flex-col justify-between gap-3 rounded-lg px-5 py-3.5 lg:flex-row lg:items-center">
        <div className="flex items-start gap-3">
          <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-[4px] bg-[#191919] text-[#ff9100]">
            <ShieldCheck className="h-4 w-4" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-mono text-[10px] font-bold tracking-wider text-[#ff9100]">
                02 // COMPLIANCE GATES
              </span>
              <h2 className="text-sm font-bold text-[var(--ink-primary)]">
                学术合规双闸门机制 · 不代写全文，只消灭机械排版内耗
              </h2>
            </div>
            <div className="mt-1.5 flex flex-wrap items-center gap-2 font-mono text-[10px]">
              <span
                className={`inline-flex items-center gap-1.5 rounded-[4px] border px-2 py-0.5 ${
                  gate1Ready
                    ? 'border-emerald-500/40 bg-emerald-500/12 text-emerald-700 dark:text-emerald-300'
                    : 'border-[var(--border-subtle)] bg-[var(--bg-surface-2)] text-[var(--ink-muted)]'
                }`}
              >
                <i className={`h-1.5 w-1.5 rounded-full ${gate1Ready ? 'bg-emerald-500' : 'bg-[#8a8882]'}`} />
                GATE_01: CODE {cleanCodeLen}/20+ CHARS
              </span>
              <span
                className={`inline-flex items-center gap-1.5 rounded-[4px] border px-2 py-0.5 ${
                  gate2Ready
                    ? 'border-emerald-500/40 bg-emerald-500/12 text-emerald-700 dark:text-emerald-300'
                    : 'border-[var(--border-subtle)] bg-[var(--bg-surface-2)] text-[var(--ink-muted)]'
                }`}
              >
                <i className={`h-1.5 w-1.5 rounded-full ${gate2Ready ? 'bg-emerald-500' : 'bg-[#8a8882]'}`} />
                GATE_02: RUNTIME PROOF {gate2Ready ? 'VERIFIED' : 'PENDING'}
              </span>
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={handleFillDemo}
          className="shrink-0 rounded-[4px] border border-[#ff9100] bg-[#ff9100]/12 px-3.5 py-2 font-mono text-xs font-bold text-amber-800 transition-colors hover:bg-[#ff9100] hover:text-[#191919] dark:text-[#ff9100] dark:hover:text-[#191919]"
        >
          一键填入演示案例
        </button>
      </div>

      {/* 合规拦截错误提示 */}
      {complianceError && (
        <div className="flex items-start gap-2.5 rounded-lg border border-rose-500/45 bg-rose-500/12 px-4 py-3 text-xs font-medium text-rose-700 dark:text-rose-300">
          <AlertOctagon className="mt-0.5 h-4 w-4 shrink-0 text-rose-500" />
          <span>{complianceError}</span>
        </div>
      )}

      {/* 双栏工作台：左侧深色 IDE + 右侧建筑编辑风报告审校 */}
      <div className="grid flex-1 grid-cols-1 items-stretch gap-5 lg:grid-cols-12">
        {/* 左侧：仿 SOTD #the-repo 暗色 IDE 面板 */}
        <div className="flex flex-col lg:col-span-6">
          <div className="arch-halftone-frame flex flex-1 flex-col overflow-hidden rounded-[10px] p-1">
            <div className="flex flex-1 flex-col overflow-hidden rounded-[6px] border border-white/12 bg-[#191919] text-[#f1eee7]">
              {/* IDE 顶部标题栏 */}
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/12 bg-[#141414] px-3.5 py-2">
                <div className="flex items-center gap-2">
                  <FileCode2 className="h-3.5 w-3.5 text-[#ff9100]" />
                  <span className="font-mono text-[11px] font-bold tracking-wider text-[#f1eee7]">
                    {LANG_EXT[language] || 'LAB_MAIN.SRC'}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <select
                    aria-label="关联专业课程"
                    value={courseId}
                    onChange={(e) => setCourseId(e.target.value)}
                    className="rounded-[4px] border border-white/15 bg-[#191919] px-2 py-1 font-mono text-[11px] text-[#cbcbcb] focus:border-[#ff9100] focus:outline-none"
                  >
                    {courses.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.code} · {c.name}
                      </option>
                    ))}
                  </select>
                  <select
                    aria-label="编程语言"
                    value={language}
                    onChange={(e) => setLanguage(e.target.value)}
                    className="rounded-[4px] border border-white/15 bg-[#191919] px-2 py-1 font-mono text-[11px] text-[#ff9100] focus:border-[#ff9100] focus:outline-none"
                  >
                    {['C', 'C++', 'Python', 'Java', 'TypeScript'].map((lang) => (
                      <option key={lang} value={lang}>
                        {lang}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* 题目与目标元数据栏 */}
              <div className="grid grid-cols-1 gap-2.5 border-b border-white/10 bg-[#191919] p-3.5 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block font-mono text-[10px] font-semibold tracking-wider text-[#8a8882] uppercase">
                    EXPERIMENT_TITLE *
                  </label>
                  <input
                    type="text"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="例如：实验二 单链表原地反转与内存释放"
                    className="w-full rounded-[4px] border border-white/15 bg-[#141414] px-2.5 py-1.5 text-xs text-[#f1eee7] placeholder:text-[#66635b] focus:border-[#ff9100] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-mono text-[10px] font-semibold tracking-wider text-[#8a8882] uppercase">
                    OBJECTIVE（选填）
                  </label>
                  <input
                    type="text"
                    value={objective}
                    onChange={(e) => setObjective(e.target.value)}
                    placeholder="简述本次实验要验证的核心算法..."
                    className="w-full rounded-[4px] border border-white/15 bg-[#141414] px-2.5 py-1.5 text-xs text-[#f1eee7] placeholder:text-[#66635b] focus:border-[#ff9100] focus:outline-none"
                  />
                </div>
              </div>

              {/* 带等宽行号的代码编辑器 */}
              <div className="flex min-h-[220px] flex-[1_1_0%] flex-col border-b border-white/10">
                <div className="flex shrink-0 items-center justify-between border-b border-white/8 bg-[#191919] px-3.5 py-1.5 font-mono text-[10px]">
                  <span className="text-[#8a8882]">SOURCE CODE // 本人实操代码 *</span>
                  <span className={gate1Ready ? 'text-emerald-400' : 'text-[#ff9100]'}>
                    CHARS: {cleanCodeLen} / 20+
                  </span>
                </div>
                <div className="flex min-h-[190px] flex-1 overflow-hidden bg-[#141414]">
                  <div
                    aria-hidden="true"
                    className="w-9 shrink-0 overflow-hidden border-r border-white/8 bg-[#161616] py-3 pr-2 text-right font-mono text-[11px] leading-[1.6] text-[#5b5a56] select-none"
                  >
                    {Array.from({ length: Math.min(Math.max(codeLineCount, 12), 28) }).map((_, i) => (
                      <div key={i}>{String(i + 1).padStart(2, '0')}</div>
                    ))}
                  </div>
                  <textarea
                    rows={8}
                    value={code}
                    onChange={(e) => setCode(e.target.value)}
                    placeholder="// 请粘贴你自己编写调试的实验源码..."
                    className="h-full min-h-[190px] w-full flex-1 resize-none bg-[#141414] p-3 font-mono text-xs leading-[1.6] text-[#f1eee7] placeholder:text-[#5b5a56] focus:outline-none"
                  />
                </div>
              </div>

              {/* 集成 Terminal 运行凭证区（1440px+双栏放大 + 灯箱预览） */}
              <div className="flex min-h-[300px] flex-[1.05_1_0%] flex-col bg-[#161616] p-4">
                <div className="mb-2.5 flex shrink-0 flex-wrap items-center justify-between gap-2">
                  <span className="flex items-center gap-1.5 font-mono text-[10px] font-bold tracking-wider text-[#cbcbcb] uppercase">
                    <Terminal className="h-3.5 w-3.5 text-[#ff9100]" />
                    <span>TERMINAL // 运行结果凭证（截图或日志二选一）*</span>
                  </span>
                  <div className="flex items-center gap-1.5">
                    <label className="inline-flex cursor-pointer items-center gap-1 rounded-[4px] border border-white/15 bg-[#191919] px-2.5 py-1 text-[11px] font-medium text-[#f1eee7] hover:border-[#ff9100]">
                      <ImagePlus className="h-3 w-3 text-[#ff9100]" />
                      <span>{screenshotDataUrl ? '更换终端截图' : '上传截图'}</span>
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
                        className="inline-flex items-center gap-1 rounded-[4px] border border-rose-500/40 bg-rose-500/15 px-2 py-1 text-[11px] text-rose-300 hover:bg-rose-500/25"
                      >
                        <Trash2 className="h-3 w-3" />
                        <span>移除</span>
                      </button>
                    )}
                  </div>
                </div>

                {screenshotDataUrl ? (
                  <div className="grid flex-1 grid-cols-1 gap-3 min-[1440px]:grid-cols-2">
                    <button
                      type="button"
                      onClick={() => setShowScreenshotLightbox(true)}
                      title="点击放大查看终端运行截图"
                      className="group relative flex min-h-[230px] cursor-zoom-in items-center justify-center overflow-hidden rounded-[6px] border border-white/15 bg-[#0e0e0e] p-2 transition-colors hover:border-[#ff9100]/70"
                    >
                      <img
                        src={screenshotDataUrl}
                        alt="终端运行截图预览"
                        className="h-full max-h-[380px] w-full object-contain transition-transform duration-200 group-hover:scale-[1.01]"
                      />
                      <span className="pointer-events-none absolute top-2 right-2 inline-flex items-center gap-1 rounded-[4px] border border-white/15 bg-[#191919]/90 px-2 py-0.5 font-mono text-[10px] text-[#f1eee7] backdrop-blur-xs group-hover:border-[#ff9100] group-hover:text-[#ff9100]">
                        <Maximize2 className="h-3 w-3" />
                        <span>点击放大</span>
                      </span>
                    </button>

                    <div className="flex min-h-[220px] flex-col rounded-[6px] border border-white/12 bg-[#121212] p-3">
                      <div className="mb-1.5 flex items-center justify-between font-mono text-[10px] text-[#ff9100]">
                        <span>~/mindgraph-lab &gt; stdout / stderr</span>
                        <span className="text-[#8a8882]">{terminalOutput.trim().length} CHARS</span>
                      </div>
                      <textarea
                        rows={8}
                        value={terminalOutput}
                        onChange={(e) => setTerminalOutput(e.target.value)}
                        placeholder="粘贴终端输出结果或编译报错日志（例如：gcc output / Python Traceback）..."
                        className="w-full flex-1 resize-none bg-transparent font-mono text-xs leading-relaxed text-[#98c379] placeholder:text-[#5b5a56] focus:outline-none"
                      />
                    </div>
                  </div>
                ) : (
                  <div className="flex min-h-[200px] flex-1 flex-col rounded-[6px] border border-white/12 bg-[#121212] p-3">
                    <div className="mb-1.5 flex items-center justify-between font-mono text-[10px] text-[#ff9100]">
                      <span>~/mindgraph-lab &gt; stdout / stderr</span>
                      <span className="text-[#8a8882]">{terminalOutput.trim().length} CHARS</span>
                    </div>
                    <textarea
                      rows={8}
                      value={terminalOutput}
                      onChange={(e) => setTerminalOutput(e.target.value)}
                      placeholder="粘贴终端输出结果或编译报错日志（例如：gcc output / Python Traceback）..."
                      className="w-full flex-1 resize-none bg-transparent font-mono text-xs leading-relaxed text-[#98c379] placeholder:text-[#5b5a56] focus:outline-none"
                    />
                  </div>
                )}
              </div>

              {/* IDE 底部状态条 & 提交按钮 */}
              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/12 bg-[#191919] px-3.5 py-2.5">
                <span className="font-mono text-[10px] text-[#8a8882]">
                  {aiConfig.enabled && aiConfig.apiKey ? `REMOTE: ${aiConfig.model}` : 'ENGINE: LOCAL STATIC ANALYZER'}
                </span>
                <button
                  type="button"
                  disabled={generating}
                  onClick={handleGenerate}
                  className="inline-flex items-center gap-1.5 rounded-[4px] bg-[#ff9100] px-4 py-2 font-mono text-xs font-bold text-[#191919] transition-opacity hover:opacity-90 disabled:opacity-60"
                >
                  {generating ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Sparkles className="h-3.5 w-3.5" />
                  )}
                  <span>{generating ? 'ANALYZING...' : '生成结构化报告草稿'}</span>
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* 右侧：Editorial Markdown 报告草稿审校区 */}
        <div className="arch-panel flex flex-col rounded-lg p-5 lg:col-span-6">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-subtle)] pb-3">
            <h3 className="flex items-center gap-1.5 text-sm font-bold text-[var(--ink-primary)]">
              <FileText className="h-4 w-4 text-[#ff9100]" />
              <span>结构化报告审校（支持编辑与标准导出）</span>
            </h3>
            {activeReport && (
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={handleCopyMarkdown}
                  className="inline-flex items-center gap-1 rounded-[4px] border border-[var(--border-subtle)] bg-[var(--bg-surface-2)] px-2.5 py-1 font-mono text-[11px] font-medium text-[var(--ink-primary)] hover:border-[#ff9100]"
                >
                  {copied ? (
                    <Check className="h-3.5 w-3.5 text-emerald-500" />
                  ) : (
                    <Copy className="h-3.5 w-3.5" />
                  )}
                  <span>复制 MD</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const md = exportReportToMarkdown(activeReport, selectedCourse.name);
                    downloadTextFile(`${activeReport.title}.md`, md);
                    onToast('已下载 Markdown 实验报告 (.md)');
                  }}
                  className="inline-flex items-center gap-1 rounded-[4px] border border-[var(--border-subtle)] bg-[var(--bg-surface-2)] px-2.5 py-1 font-mono text-[11px] font-medium text-[var(--ink-primary)] hover:border-[#ff9100]"
                >
                  <Download className="h-3.5 w-3.5" />
                  <span>.MD</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    exportReportToWordDoc(activeReport, selectedCourse.name);
                    onToast('已生成标准 Word 排版报告 (.doc)');
                  }}
                  className="inline-flex items-center gap-1 rounded-[4px] bg-[#191919] px-2.5 py-1 font-mono text-[11px] font-bold text-[#f1eee7] hover:bg-[#ff9100] hover:text-[#191919] dark:border dark:border-white/20"
                >
                  <Download className="h-3.5 w-3.5" />
                  <span>WORD (.DOC)</span>
                </button>
              </div>
            )}
          </div>

          {activeReport ? (
            <div className="mt-4 flex flex-1 flex-col gap-3.5">
              <div className="flex flex-1 flex-col">
                <label className="mb-1 block font-mono text-[11px] font-bold text-[var(--ink-primary)]">
                  01 // 实验原理梳理
                </label>
                <textarea
                  rows={5}
                  value={activeReport.principleSection}
                  onChange={(e) =>
                    setActiveReport({ ...activeReport, principleSection: e.target.value })
                  }
                  className="min-h-[105px] w-full flex-1 rounded-[4px] border border-[var(--border-subtle)] bg-[var(--bg-surface-2)] p-2.5 text-xs leading-relaxed text-[var(--ink-primary)] focus:border-[#ff9100] focus:outline-none"
                />
              </div>

              <div className="flex flex-1 flex-col">
                <label className="mb-1 block font-mono text-[11px] font-bold text-[var(--ink-primary)]">
                  02 // 核心代码逻辑拆解
                </label>
                <textarea
                  rows={5}
                  value={activeReport.codeWalkthrough}
                  onChange={(e) =>
                    setActiveReport({ ...activeReport, codeWalkthrough: e.target.value })
                  }
                  className="min-h-[105px] w-full flex-1 rounded-[4px] border border-[var(--border-subtle)] bg-[var(--bg-surface-2)] p-2.5 text-xs leading-relaxed text-[var(--ink-primary)] focus:border-[#ff9100] focus:outline-none"
                />
              </div>

              <div className="flex flex-1 flex-col">
                <label className="mb-1 block font-mono text-[11px] font-bold text-[var(--ink-primary)]">
                  03 // 报错诊断与踩坑自查
                </label>
                <textarea
                  rows={5}
                  value={activeReport.bugAnalysis}
                  onChange={(e) =>
                    setActiveReport({ ...activeReport, bugAnalysis: e.target.value })
                  }
                  className="min-h-[105px] w-full flex-1 rounded-[4px] border border-[var(--border-subtle)] bg-[var(--bg-surface-2)] p-2.5 text-xs leading-relaxed text-[var(--ink-primary)] focus:border-[#ff9100] focus:outline-none"
                />
              </div>

              <div className="flex flex-1 flex-col">
                <label className="mb-1 block font-mono text-[11px] font-bold text-[#ff9100]">
                  04 // 实验结论框架（保留学生个人实测思考留白）
                </label>
                <textarea
                  rows={4}
                  value={activeReport.conclusion}
                  onChange={(e) =>
                    setActiveReport({ ...activeReport, conclusion: e.target.value })
                  }
                  className="min-h-[105px] w-full flex-1 rounded-[4px] border border-dashed border-[#ff9100]/70 bg-[#ff9100]/8 p-2.5 text-xs leading-relaxed text-[var(--ink-primary)] focus:border-[#ff9100] focus:outline-none"
                />
              </div>

              <button
                type="button"
                onClick={openSaveBugModal}
                className="flex shrink-0 w-full items-center justify-center gap-2 rounded-[4px] border border-rose-500/40 bg-rose-500/10 py-2.5 text-xs font-semibold text-rose-700 transition-colors hover:bg-rose-500/20 dark:text-rose-300"
              >
                <Bug className="h-4 w-4" />
                <span>将本次调试踩坑一键沉淀至「错题代码库」并绑定知识节点</span>
              </button>
            </div>
          ) : (
            <div className="flex flex-1 flex-col items-center justify-center py-16 text-center">
              <div className="flex h-12 w-12 items-center justify-center rounded-[6px] border border-[var(--border-subtle)] bg-[var(--bg-surface-2)] text-[#ff9100]">
                <FileText className="h-6 w-6" />
              </div>
              <p className="mt-3 font-mono text-xs font-bold tracking-wider text-[var(--ink-primary)] uppercase">
                AWAITING CODE &amp; RUNTIME PROOF
              </p>
              <p className="mt-1.5 max-w-xs text-xs text-[var(--ink-muted)]">
                请在左侧 IDE 填写实操代码与运行输出（或点击上方「一键填入演示案例」），生成后可在此修订并一键导出 Word/Markdown。
              </p>
            </div>
          )}
        </div>
      </div>

      {/* 沉淀至错题库弹窗 */}
      {showSaveBugModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-[3px]"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setShowSaveBugModal(false);
          }}
        >
          <div className="arch-panel w-full max-w-lg overflow-hidden rounded-lg">
            <div className="flex items-center justify-between border-b border-[var(--border-subtle)] px-6 py-4">
              <div className="flex items-center gap-2">
                <Bug className="h-5 w-5 text-rose-500" />
                <h2 className="text-sm font-bold text-[var(--ink-primary)]">
                  沉淀调试记录至错题代码库
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setShowSaveBugModal(false)}
                className="rounded-[4px] p-1 text-[var(--ink-muted)] hover:bg-[var(--bg-surface-2)]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="space-y-3 px-6 py-5">
              <div>
                <label className="mb-1 block text-xs font-semibold text-[var(--ink-secondary)]">
                  绑定《{selectedCourse.name}》知识图谱节点
                </label>
                <select
                  value={bugNodeId}
                  onChange={(e) => setBugNodeId(e.target.value)}
                  className="w-full rounded-[4px] border border-[var(--border-subtle)] bg-[var(--bg-surface-2)] px-3 py-2 text-xs font-medium text-[var(--ink-primary)] focus:border-[#ff9100] focus:outline-none"
                >
                  {selectedCourse.nodes.map((n) => (
                    <option key={n.id} value={n.id}>
                      {n.chapter} · {n.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-[var(--ink-secondary)]">
                  错题摘要标题
                </label>
                <input
                  type="text"
                  value={bugTitle}
                  onChange={(e) => setBugTitle(e.target.value)}
                  className="w-full rounded-[4px] border border-[var(--border-subtle)] bg-[var(--bg-surface-2)] px-3 py-2 text-xs text-[var(--ink-primary)] focus:border-[#ff9100] focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-[var(--ink-secondary)]">
                  核心报错信息
                </label>
                <input
                  type="text"
                  value={bugErrorMsg}
                  onChange={(e) => setBugErrorMsg(e.target.value)}
                  className="w-full rounded-[4px] border border-[var(--border-subtle)] bg-[var(--bg-surface-2)] px-3 py-2 font-mono text-xs text-rose-600 focus:border-[#ff9100] focus:outline-none dark:text-rose-400"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-[var(--ink-secondary)]">
                  根因复盘
                </label>
                <textarea
                  rows={2}
                  value={bugRootCause}
                  onChange={(e) => setBugRootCause(e.target.value)}
                  className="w-full rounded-[4px] border border-[var(--border-subtle)] bg-[var(--bg-surface-2)] p-2.5 text-xs text-[var(--ink-primary)] focus:border-[#ff9100] focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-[var(--ink-secondary)]">
                  标签（逗号/空格分隔，支持推荐点选）
                </label>
                <input
                  type="text"
                  value={bugTagsInput}
                  onChange={(e) => setBugTagsInput(e.target.value)}
                  placeholder="例如：野指针, 边界条件"
                  className="w-full rounded-[4px] border border-[var(--border-subtle)] bg-[var(--bg-surface-2)] px-3 py-2 text-xs text-[var(--ink-primary)] focus:border-[#ff9100] focus:outline-none"
                />
                <div className="mt-1.5 flex flex-wrap gap-1">
                  {RECOMMENDED_DEBUG_TAGS.map((tag) => {
                    const arr = bugTagsInput
                      .split(/[,，、\s]+/)
                      .map((t) => t.trim())
                      .filter(Boolean);
                    const active = arr.includes(tag);
                    return (
                      <button
                        key={tag}
                        type="button"
                        onClick={() => {
                          const next = active ? arr.filter((t) => t !== tag) : [...arr, tag];
                          setBugTagsInput(next.join(', '));
                        }}
                        className={`rounded-[4px] border px-2 py-0.5 font-mono text-[10px] font-medium ${
                          active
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
                  修复前有问题的代码片段
                </label>
                <textarea
                  rows={3}
                  value={bugBeforeCode}
                  onChange={(e) => setBugBeforeCode(e.target.value)}
                  className="w-full rounded-[4px] border border-rose-500/35 bg-[#141414] p-2.5 font-mono text-xs text-[#f1eee7] focus:border-[#ff9100] focus:outline-none"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 border-t border-[var(--border-subtle)] px-6 py-3.5">
              <button
                type="button"
                onClick={() => setShowSaveBugModal(false)}
                className="rounded-[4px] px-4 py-2 text-xs font-medium text-[var(--ink-secondary)] hover:bg-[var(--bg-surface-2)]"
              >
                取消
              </button>
              <button
                type="button"
                onClick={handleConfirmSaveBug}
                className="rounded-[4px] bg-rose-600 px-4 py-2 font-mono text-xs font-bold text-white hover:bg-rose-700"
              >
                确认绑定并入库
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 终端运行截图全屏灯箱预览 */}
      {showScreenshotLightbox && screenshotDataUrl && (
        <div
          className="fixed inset-0 z-[70] flex items-center justify-center bg-black/82 p-4 backdrop-blur-xs sm:p-8"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setShowScreenshotLightbox(false);
          }}
        >
          <div className="arch-halftone-frame relative max-w-[92vw] overflow-hidden rounded-[10px] p-1">
            <div className="relative overflow-hidden rounded-[6px] border border-white/20 bg-[#0e0e0e]">
              <div className="flex items-center justify-between border-b border-white/12 bg-[#191919] px-4 py-2.5 font-mono text-xs text-[#f1eee7]">
                <span className="flex items-center gap-2">
                  <Terminal className="h-3.5 w-3.5 text-[#ff9100]" />
                  <span>RUNTIME PROOF // 终端运行截图高清预览</span>
                </span>
                <button
                  type="button"
                  aria-label="关闭大图预览"
                  onClick={() => setShowScreenshotLightbox(false)}
                  className="rounded-[4px] border border-white/15 bg-[#141414] p-1 text-[#cbcbcb] hover:border-[#ff9100] hover:text-[#ff9100]"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <div className="flex items-center justify-center p-3">
                <img
                  src={screenshotDataUrl}
                  alt="终端运行截图高清大图"
                  className="max-h-[80vh] max-w-[88vw] rounded-[4px] object-contain"
                />
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

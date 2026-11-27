import { useRef } from 'react';
import {
  BookOpen,
  Bug,
  CheckCircle2,
  Download,
  FileText,
  Layers,
  RotateCcw,
  ShieldAlert,
  Sparkles,
  Upload,
} from 'lucide-react';
import type { AppState } from '../types';
import { downloadTextFile } from '../services/aiEngine';
import { exportBackupJson } from '../services/storage';

interface ProjectOverviewViewProps {
  state: AppState;
  onResetSeed: () => void;
  onImportJson: (jsonText: string) => void;
  onOpenAiModal: () => void;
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

export function ProjectOverviewView({
  state,
  onResetSeed,
  onImportJson,
  onOpenAiModal,
}: ProjectOverviewViewProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const totalNodes = state.courses.reduce((sum, c) => sum + c.nodes.length, 0);
  const masteredCount = state.courses.reduce(
    (sum, c) => sum + c.nodes.filter((n) => n.mastery === 'mastered').length,
    0,
  );
  const weakCount = state.courses.reduce(
    (sum, c) => sum + c.nodes.filter((n) => n.mastery === 'weak').length,
    0,
  );
  const masteryRate = totalNodes > 0 ? Math.round((masteredCount / totalNodes) * 100) : 0;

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
      {/* 顶部个人介绍 Banner */}
      <div className="rounded-2xl bg-gradient-to-r from-slate-900 via-blue-950 to-slate-900 p-6 text-white shadow-md">
        <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
          <div>
            <div className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-xs font-medium text-teal-300">
              <Sparkles className="h-3.5 w-3.5" />
              <span>始于热爱 · 赋能理工科学习闭环</span>
            </div>
            <h1 className="mt-2.5 text-xl font-bold sm:text-2xl">
              智图笔记 MindGraph Lab —— 商业模式创新落地原型
            </h1>
            <p className="mt-1.5 max-w-3xl text-sm text-slate-300">
              不替代思考，只消灭机械整理内耗。集「课程知识图谱 + 学术合规实验工作台 + 错题代码库联动」于一体，支持纯前端静态部署至 GitHub Pages 与 Vercel。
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

      {/* 统计仪表盘 */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-xs font-medium">已构建专业课程</span>
            <BookOpen className="h-4 w-4 text-blue-600" />
          </div>
          <p className="mt-2 text-2xl font-bold text-slate-900">{state.courses.length} 门</p>
          <p className="mt-1 text-xs text-slate-500">含计科核心预置 + 自定义图谱</p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-xs font-medium">知识图谱节点总数</span>
            <Layers className="h-4 w-4 text-teal-600" />
          </div>
          <p className="mt-2 text-2xl font-bold text-slate-900">{totalNodes} 个</p>
          <p className="mt-1 text-xs text-slate-500">
            已掌握 {masteredCount} ({masteryRate}%) · 薄弱 {weakCount}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-xs font-medium">沉淀错题与 Debug</span>
            <Bug className="h-4 w-4 text-amber-600" />
          </div>
          <p className="mt-2 text-2xl font-bold text-slate-900">{state.debugEntries.length} 条</p>
          <p className="mt-1 text-xs text-slate-500">每条均挂载至知识图谱节点</p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-xs font-medium">生成实验报告草稿</span>
            <FileText className="h-4 w-4 text-indigo-600" />
          </div>
          <p className="mt-2 text-2xl font-bold text-slate-900">{state.reportHistory.length} 份</p>
          <p className="mt-1 text-xs text-slate-500">受学术合规双闸门机制保护</p>
        </div>
      </div>

      {/* 商业模式画布 BMC 九宫格展示 */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs">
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
      <div className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs sm:flex-row sm:items-center">
        <div>
          <h3 className="flex items-center gap-1.5 text-sm font-bold text-slate-900">
            <ShieldAlert className="h-4 w-4 text-blue-600" />
            <span>本地数据管理与 JSON 备份</span>
          </h3>
          <p className="mt-1 text-xs text-slate-500">
            所有学习图谱与错题记录均自动存储在当前浏览器，支持随时导出 JSON 跨设备迁移或一键重置回初始演示数据。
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
    </div>
  );
}

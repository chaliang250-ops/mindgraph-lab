import { useEffect, useState } from 'react';
import { CheckCircle2 } from 'lucide-react';
import { AiSettingsModal } from './components/AiSettingsModal';
import { DebugVaultView } from './components/DebugVaultView';
import { KnowledgeGraphView } from './components/KnowledgeGraphView';
import { LabWorkbenchView } from './components/LabWorkbenchView';
import { Navbar } from './components/Navbar';
import { ProjectOverviewView } from './components/ProjectOverviewView';
import { importBackupJson, loadState, resetToSeed, saveState } from './services/storage';
import type {
  AiConfig,
  AppState,
  CourseGraph,
  DebugEntry,
  LabReportDraft,
  MasteryStatus,
  NavTab,
} from './types';

export function App() {
  const [state, setState] = useState<AppState>(() => loadState());
  const [activeTab, setActiveTab] = useState<NavTab>('graph');
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(
    () => loadState().courses[0]?.nodes[0]?.id ?? null,
  );
  const [vaultNodeFilter, setVaultNodeFilter] = useState<string | null>(null);
  const [showAiModal, setShowAiModal] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    saveState(state);
  }, [state]);

  const showToast = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => {
      setToast((curr) => (curr === msg ? null : curr));
    }, 3200);
  };

  const handleSelectCourse = (courseId: string) => {
    setState((prev) => ({ ...prev, activeCourseId: courseId }));
  };

  const handleUpdateNodeMastery = (
    courseId: string,
    nodeId: string,
    mastery: MasteryStatus,
  ) => {
    setState((prev) => ({
      ...prev,
      courses: prev.courses.map((c) =>
        c.id !== courseId
          ? c
          : {
              ...c,
              nodes: c.nodes.map((n) => (n.id === nodeId ? { ...n, mastery } : n)),
            },
      ),
    }));
    showToast('已更新知识点掌握状态');
  };

  const handleAddCourse = (course: CourseGraph) => {
    setState((prev) => ({
      ...prev,
      courses: [course, ...prev.courses],
      activeCourseId: course.id,
    }));
    setSelectedNodeId(course.nodes[0]?.id ?? null);
  };

  const handleSaveReport = (report: LabReportDraft) => {
    setState((prev) => ({
      ...prev,
      reportHistory: [report, ...prev.reportHistory].slice(0, 20),
    }));
  };

  const handleAddDebugEntry = (entry: DebugEntry) => {
    setState((prev) => ({
      ...prev,
      debugEntries: [entry, ...prev.debugEntries],
    }));
  };

  const handleDeleteDebugEntry = (id: string) => {
    setState((prev) => ({
      ...prev,
      debugEntries: prev.debugEntries.filter((d) => d.id !== id),
    }));
    showToast('已删除该条错题记录');
  };

  const handleSaveAiConfig = (nextConfig: AiConfig) => {
    setState((prev) => ({ ...prev, aiConfig: nextConfig }));
    showToast(
      nextConfig.enabled && nextConfig.apiKey.trim()
        ? '自定义 AI 接口配置已保存至本地浏览器'
        : '已切换为免 Key 本地智能引擎',
    );
  };

  const handleResetSeed = () => {
    const fresh = resetToSeed();
    setState(fresh);
    setSelectedNodeId(fresh.courses[0]?.nodes[0]?.id ?? null);
    setVaultNodeFilter(null);
    showToast('已重置为初始计科核心课程与演示数据');
  };

  const handleImportJson = (jsonText: string) => {
    try {
      const imported = importBackupJson(jsonText);
      setState(imported);
      setSelectedNodeId(imported.courses[0]?.nodes[0]?.id ?? null);
      showToast('备份数据导入成功！');
    } catch (err) {
      showToast(err instanceof Error ? err.message : '导入失败：无效的 JSON 文件');
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <Navbar
        activeTab={activeTab}
        onTabChange={(tab) => {
          if (tab !== 'vault') setVaultNodeFilter(null);
          setActiveTab(tab);
        }}
        aiConfig={state.aiConfig}
        onOpenAiModal={() => setShowAiModal(true)}
      />

      <main className="pb-12">
        {activeTab === 'graph' && (
          <KnowledgeGraphView
            courses={state.courses}
            activeCourseId={state.activeCourseId}
            selectedNodeId={selectedNodeId}
            debugEntries={state.debugEntries}
            aiConfig={state.aiConfig}
            onSelectCourse={handleSelectCourse}
            onSelectNode={setSelectedNodeId}
            onUpdateNodeMastery={handleUpdateNodeMastery}
            onAddCourse={handleAddCourse}
            onJumpToVaultWithNode={(cid, nid) => {
              setState((prev) => ({ ...prev, activeCourseId: cid }));
              setVaultNodeFilter(nid);
              setActiveTab('vault');
            }}
            onJumpToLab={(cid) => {
              setState((prev) => ({ ...prev, activeCourseId: cid }));
              setActiveTab('lab');
            }}
            onToast={showToast}
          />
        )}

        {activeTab === 'lab' && (
          <LabWorkbenchView
            courses={state.courses}
            activeCourseId={state.activeCourseId}
            aiConfig={state.aiConfig}
            onSaveReport={handleSaveReport}
            onAddDebugEntry={handleAddDebugEntry}
            onToast={showToast}
          />
        )}

        {activeTab === 'vault' && (
          <DebugVaultView
            courses={state.courses}
            debugEntries={state.debugEntries}
            filterCourseId={vaultNodeFilter ? state.activeCourseId : 'all'}
            filterNodeId={vaultNodeFilter}
            onClearNodeFilter={() => setVaultNodeFilter(null)}
            onLocateInGraph={(cid, nid) => {
              setState((prev) => ({ ...prev, activeCourseId: cid }));
              setSelectedNodeId(nid);
              setActiveTab('graph');
              showToast('已定位并高亮该错题所属知识图谱节点');
            }}
            onAddDebugEntry={handleAddDebugEntry}
            onDeleteDebugEntry={handleDeleteDebugEntry}
            onToast={showToast}
          />
        )}

        {activeTab === 'overview' && (
          <ProjectOverviewView
            state={state}
            onResetSeed={handleResetSeed}
            onImportJson={handleImportJson}
            onOpenAiModal={() => setShowAiModal(true)}
          />
        )}
      </main>

      <AiSettingsModal
        isOpen={showAiModal}
        aiConfig={state.aiConfig}
        onClose={() => setShowAiModal(false)}
        onSave={handleSaveAiConfig}
      />

      {toast && (
        <div className="fixed right-5 bottom-5 z-50 flex items-center gap-2 rounded-xl bg-slate-900 px-4 py-2.5 text-xs font-medium text-white shadow-lg">
          <CheckCircle2 className="h-4 w-4 text-teal-400" />
          <span>{toast}</span>
        </div>
      )}
    </div>
  );
}

export default App;

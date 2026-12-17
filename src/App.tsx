import { useEffect, useMemo, useState } from 'react';
import { CheckCircle2, Monitor } from 'lucide-react';
import { AiSettingsModal } from './components/AiSettingsModal';
import { AppearanceModal, BACKGROUND_PRESETS } from './components/AppearanceModal';
import { CommandPalette } from './components/CommandPalette';
import { DebugVaultView } from './components/DebugVaultView';
import { KnowledgeGraphView } from './components/KnowledgeGraphView';
import { LabWorkbenchView } from './components/LabWorkbenchView';
import { Navbar } from './components/Navbar';
import { ProjectOverviewView } from './components/ProjectOverviewView';
import { importBackupJson, loadState, resetToSeed, saveState } from './services/storage';
import { calcRetention } from './utils/ebbinghaus';
import type {
  AiConfig,
  AppState,
  CourseGraph,
  DebugEntry,
  LabReportDraft,
  MasteryStatus,
  NavTab,
  UiPreferences,
} from './types';

export function App() {
  const [state, setState] = useState<AppState>(() => loadState());
  const [activeTab, setActiveTab] = useState<NavTab>('graph');
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(
    () => loadState().courses[0]?.nodes[0]?.id ?? null,
  );
  const [vaultNodeFilter, setVaultNodeFilter] = useState<string | null>(null);
  const [vaultTagFilter, setVaultTagFilter] = useState<string | null>(null);
  const [showAiModal, setShowAiModal] = useState(false);
  const [showAppearanceModal, setShowAppearanceModal] = useState(false);
  const [showCommandPalette, setShowCommandPalette] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [scaleBadge, setScaleBadge] = useState<number | null>(null);

  const prefs = state.uiPreferences;
  const activePreset = BACKGROUND_PRESETS.find((p) => p.id === prefs.bgPreset);
  const themeMode: 'light' | 'dark' =
    prefs.themeMode ?? (activePreset?.isDark ? 'dark' : 'light');
  const isDark = themeMode === 'dark';
  const isCustomImage = prefs.bgPreset === 'custom' && Boolean(prefs.customBgUrl.trim());

  useEffect(() => {
    saveState(state);
  }, [state]);

  // 同步建筑明暗主题与自定义壁纸标识到 html 根元素
  useEffect(() => {
    document.documentElement.dataset.theme = themeMode;
    document.documentElement.dataset.hasWallpaper = isCustomImage ? 'true' : 'false';
  }, [themeMode, isCustomImage]);

  // 同步全局 UI 缩放比例到 html 根字体大小
  useEffect(() => {
    const scale = Math.min(1.3, Math.max(0.8, state.uiPreferences.uiScale));
    document.documentElement.style.fontSize = `${(16 * scale).toFixed(2)}px`;
    return () => {
      document.documentElement.style.fontSize = '';
    };
  }, [state.uiPreferences.uiScale]);

  // 全局 Ctrl + 滚轮缩放监听
  useEffect(() => {
    let badgeTimer: number | undefined;

    const handleWheel = (e: WheelEvent) => {
      if (!(e.ctrlKey || e.metaKey)) return;
      e.preventDefault();
      const step = e.deltaY < 0 ? 0.05 : -0.05;
      setState((prev) => {
        const nextScale = Math.min(
          1.3,
          Math.max(0.8, Number((prev.uiPreferences.uiScale + step).toFixed(2))),
        );
        setScaleBadge(Math.round(nextScale * 100));
        if (badgeTimer) window.clearTimeout(badgeTimer);
        badgeTimer = window.setTimeout(() => setScaleBadge(null), 1400);
        return {
          ...prev,
          uiPreferences: {
            ...prev.uiPreferences,
            uiScale: nextScale,
          },
        };
      });
    };

    window.addEventListener('wheel', handleWheel, { passive: false });
    return () => {
      window.removeEventListener('wheel', handleWheel);
      if (badgeTimer) window.clearTimeout(badgeTimer);
    };
  }, []);

  // 全局 Ctrl + K / Cmd + K 命令面板快捷键监听
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setShowCommandPalette((open) => !open);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const { totalNodeCount, dueReviewCount } = useMemo(() => {
    let total = 0;
    let due = 0;
    for (const c of state.courses) {
      for (const n of c.nodes) {
        total += 1;
        if (calcRetention(n).retention < 70) due += 1;
      }
    }
    return { totalNodeCount: total, dueReviewCount: due };
  }, [state.courses]);

  const showToast = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => {
      setToast((curr) => (curr === msg ? null : curr));
    }, 3200);
  };

  const handleToggleTheme = () => {
    const nextMode: 'light' | 'dark' = isDark ? 'light' : 'dark';
    setState((prev) => {
      const currPreset = prev.uiPreferences.bgPreset;
      let nextPreset = currPreset;
      if (nextMode === 'dark' && currPreset === 'slate') nextPreset = 'midnight';
      if (nextMode === 'light' && currPreset === 'midnight') nextPreset = 'slate';
      return {
        ...prev,
        uiPreferences: {
          ...prev.uiPreferences,
          themeMode: nextMode,
          bgPreset: nextPreset,
        },
      };
    });
    showToast(nextMode === 'dark' ? '已切换至碳黑极客工作台 (#232323)' : '已切换至建筑暖纸浅色 (#F1EEE7)');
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

  const handleReviewNode = (courseId: string, nodeId: string) => {
    const nowIso = new Date().toISOString();
    setState((prev) => ({
      ...prev,
      courses: prev.courses.map((c) =>
        c.id !== courseId
          ? c
          : {
              ...c,
              nodes: c.nodes.map((n) => {
                if (n.id !== nodeId) return n;
                const nextStage = Math.min(6, (n.reviewStage ?? 0) + 1);
                return {
                  ...n,
                  reviewStage: nextStage,
                  lastReviewedAt: nowIso,
                  mastery: nextStage >= 3 && n.mastery === 'weak' ? 'review' : n.mastery,
                };
              }),
            },
      ),
    }));
    showToast('已完成艾宾浩斯复习打卡，记忆保留率已回升至 100%！');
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

  const handleUpdateDebugTags = (entryId: string, tags: string[]) => {
    setState((prev) => ({
      ...prev,
      debugEntries: prev.debugEntries.map((d) =>
        d.id === entryId ? { ...d, tags } : d,
      ),
    }));
  };

  const handleSaveAiConfig = (nextConfig: AiConfig) => {
    setState((prev) => ({ ...prev, aiConfig: nextConfig }));
    showToast(
      nextConfig.enabled && nextConfig.apiKey.trim()
        ? '自定义 AI 接口配置已保存至本地浏览器'
        : '已切换为免 Key 本地智能引擎',
    );
  };

  const handleUpdateUiPreferences = (nextPrefs: UiPreferences) => {
    setState((prev) => ({ ...prev, uiPreferences: nextPrefs }));
  };

  const handleResetSeed = () => {
    const fresh = resetToSeed();
    setState(fresh);
    setSelectedNodeId(fresh.courses[0]?.nodes[0]?.id ?? null);
    setVaultNodeFilter(null);
    setVaultTagFilter(null);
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

  // 计算底层背景样式（确保明暗主题与预设/壁纸完美协同）
  const fallbackBg = isDark ? '#232323' : '#f1eee7';
  const presetBg =
    activePreset && Boolean(activePreset.isDark) === isDark ? activePreset.previewStyle : fallbackBg;

  const bgStyle: React.CSSProperties = isCustomImage
    ? {
        backgroundImage: `url("${prefs.customBgUrl}")`,
        backgroundSize: 'cover',
        backgroundPosition: 'center',
        filter: prefs.bgBlur > 0 ? `blur(${prefs.bgBlur}px)` : undefined,
        transform: prefs.bgBlur > 0 ? 'scale(1.04)' : undefined,
      }
    : {
        background: presetBg,
      };

  return (
    <div className="relative min-h-screen text-[var(--ink-primary)]">
      {/* 固定底层自定义背景与可读性保护遮罩 */}
      <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden">
        <div className="absolute inset-0 transition-all duration-300" style={bgStyle} />
        {(isCustomImage || isDark) && (
          <div
            className="absolute inset-0 transition-opacity duration-300"
            style={{
              backgroundColor: isDark
                ? `rgba(25, 25, 25, ${isCustomImage ? Math.max(0.55, prefs.bgOverlayOpacity * 0.85) : 0.28})`
                : `rgba(241, 238, 231, ${prefs.bgOverlayOpacity})`,
            }}
          />
        )}
      </div>

      <div className="relative z-10 flex min-h-screen flex-col">
        <Navbar
          activeTab={activeTab}
          onTabChange={(tab) => {
            if (tab !== 'vault') {
              setVaultNodeFilter(null);
              setVaultTagFilter(null);
            }
            setActiveTab(tab);
          }}
          aiConfig={state.aiConfig}
          uiScale={prefs.uiScale}
          themeMode={themeMode}
          dueReviewCount={dueReviewCount}
          totalNodeCount={totalNodeCount}
          courseCount={state.courses.length}
          onToggleTheme={handleToggleTheme}
          onOpenCommandPalette={() => setShowCommandPalette(true)}
          onOpenAiModal={() => setShowAiModal(true)}
          onOpenAppearanceModal={() => setShowAppearanceModal(true)}
        />

        <main className="flex flex-1 flex-col pb-5">
          {activeTab === 'graph' && (
            <KnowledgeGraphView
              courses={state.courses}
              activeCourseId={state.activeCourseId}
              selectedNodeId={selectedNodeId}
              debugEntries={state.debugEntries}
              aiConfig={state.aiConfig}
              isDark={isDark}
              onSelectCourse={handleSelectCourse}
              onSelectNode={setSelectedNodeId}
              onUpdateNodeMastery={handleUpdateNodeMastery}
              onReviewNode={handleReviewNode}
              onAddCourse={handleAddCourse}
              onJumpToVaultWithNode={(cid, nid) => {
                setState((prev) => ({ ...prev, activeCourseId: cid }));
                setVaultNodeFilter(nid);
                setVaultTagFilter(null);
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
              filterTag={vaultTagFilter}
              onClearNodeFilter={() => setVaultNodeFilter(null)}
              onClearTagFilter={() => setVaultTagFilter(null)}
              onLocateInGraph={(cid, nid) => {
                setState((prev) => ({ ...prev, activeCourseId: cid }));
                setSelectedNodeId(nid);
                setActiveTab('graph');
                showToast('已定位并高亮该错题所属知识图谱节点');
              }}
              onAddDebugEntry={handleAddDebugEntry}
              onDeleteDebugEntry={handleDeleteDebugEntry}
              onUpdateEntryTags={handleUpdateDebugTags}
              onToast={showToast}
            />
          )}

          {activeTab === 'overview' && (
            <ProjectOverviewView
              state={state}
              isDark={isDark}
              onResetSeed={handleResetSeed}
              onImportJson={handleImportJson}
              onOpenAiModal={() => setShowAiModal(true)}
              onReviewNode={handleReviewNode}
              onLocateNode={(cid, nid) => {
                setState((prev) => ({ ...prev, activeCourseId: cid }));
                setSelectedNodeId(nid || null);
                setActiveTab('graph');
                showToast('已定位至对应知识图谱节点');
              }}
            />
          )}
        </main>
      </div>

      <CommandPalette
        isOpen={showCommandPalette}
        onClose={() => setShowCommandPalette(false)}
        courses={state.courses}
        debugEntries={state.debugEntries}
        themeMode={themeMode}
        onNavigateTab={(tab) => {
          if (tab !== 'vault') {
            setVaultNodeFilter(null);
            setVaultTagFilter(null);
          }
          setActiveTab(tab);
        }}
        onLocateNode={(cid, nid) => {
          setState((prev) => ({ ...prev, activeCourseId: cid }));
          setSelectedNodeId(nid);
          setActiveTab('graph');
          showToast('已跳转并定位该知识节点');
        }}
        onLocateVaultTag={(tag) => {
          setVaultNodeFilter(null);
          setVaultTagFilter(tag);
          setActiveTab('vault');
          showToast(`已筛选标签 #${tag}`);
        }}
        onReviewNode={handleReviewNode}
        onToggleTheme={handleToggleTheme}
        onOpenAppearance={() => setShowAppearanceModal(true)}
        onOpenAi={() => setShowAiModal(true)}
        onResetScale={() => {
          setState((prev) => ({
            ...prev,
            uiPreferences: { ...prev.uiPreferences, uiScale: 1 },
          }));
          showToast('全局 UI 缩放已重置为 100%');
        }}
      />

      <AiSettingsModal
        isOpen={showAiModal}
        aiConfig={state.aiConfig}
        onClose={() => setShowAiModal(false)}
        onSave={handleSaveAiConfig}
      />

      <AppearanceModal
        isOpen={showAppearanceModal}
        preferences={prefs}
        onClose={() => setShowAppearanceModal(false)}
        onUpdate={handleUpdateUiPreferences}
      />

      {scaleBadge !== null && (
        <div className="arch-halftone-frame fixed top-24 right-5 z-50 rounded-[8px] p-1">
          <div className="flex items-center gap-2 rounded-[4px] bg-[#191919] px-3 py-1.5 font-mono text-xs font-semibold text-[#f1eee7]">
            <Monitor className="h-3.5 w-3.5 text-[#ff9100]" />
            <span>UI SCALE: {scaleBadge}%</span>
          </div>
        </div>
      )}

      {toast && (
        <div className="arch-halftone-frame fixed right-5 bottom-5 z-50 rounded-[8px] p-1">
          <div className="flex items-center gap-2 rounded-[4px] bg-[#191919] px-3.5 py-2 text-xs font-medium text-[#f1eee7]">
            <CheckCircle2 className="h-4 w-4 shrink-0 text-[#ff9100]" />
            <span>{toast}</span>
          </div>
        </div>
      )}
    </div>
  );
}

export default App;

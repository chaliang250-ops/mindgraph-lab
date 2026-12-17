import {
  DEFAULT_AI_CONFIG,
  DEFAULT_UI_PREFERENCES,
  INITIAL_COURSES,
  INITIAL_DEBUG_ENTRIES,
} from '../data/seedData';
import type { AppState } from '../types';

const STORAGE_KEY = 'mindgraph_lab_state_v1';

export function getInitialState(): AppState {
  return {
    courses: structuredClone(INITIAL_COURSES),
    activeCourseId: INITIAL_COURSES[0].id,
    debugEntries: structuredClone(INITIAL_DEBUG_ENTRIES),
    reportHistory: [],
    aiConfig: { ...DEFAULT_AI_CONFIG },
    uiPreferences: { ...DEFAULT_UI_PREFERENCES },
  };
}

function resolveThemeMode(prefs?: Partial<AppState['uiPreferences']>): 'light' | 'dark' {
  if (prefs?.themeMode === 'dark' || prefs?.themeMode === 'light') {
    return prefs.themeMode;
  }
  return prefs?.bgPreset === 'midnight' ? 'dark' : 'light';
}

export function loadState(): AppState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return getInitialState();
    const parsed = JSON.parse(raw) as Partial<AppState>;
    if (!Array.isArray(parsed.courses) || parsed.courses.length === 0) {
      return getInitialState();
    }
    const mergedPrefs = {
      ...DEFAULT_UI_PREFERENCES,
      ...(parsed.uiPreferences || {}),
    };
    return {
      courses: parsed.courses,
      activeCourseId: parsed.activeCourseId || parsed.courses[0].id,
      debugEntries: Array.isArray(parsed.debugEntries)
        ? parsed.debugEntries
        : structuredClone(INITIAL_DEBUG_ENTRIES),
      reportHistory: Array.isArray(parsed.reportHistory) ? parsed.reportHistory : [],
      aiConfig: {
        ...DEFAULT_AI_CONFIG,
        ...(parsed.aiConfig || {}),
      },
      uiPreferences: {
        ...mergedPrefs,
        themeMode: resolveThemeMode(parsed.uiPreferences),
      },
    };
  } catch {
    return getInitialState();
  }
}

export function saveState(state: AppState): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // 忽略浏览器隐私模式或配额异常，防止打断主流程
  }
}

export function resetToSeed(): AppState {
  const seed = getInitialState();
  saveState(seed);
  return seed;
}

export function exportBackupJson(state: AppState): string {
  return JSON.stringify(state, null, 2);
}

export function importBackupJson(jsonText: string): AppState {
  const parsed = JSON.parse(jsonText) as Partial<AppState>;
  if (!Array.isArray(parsed.courses) || parsed.courses.length === 0) {
    throw new Error('备份文件格式不正确：缺少有效的课程图谱数据');
  }
  const next: AppState = {
    courses: parsed.courses,
    activeCourseId: parsed.activeCourseId || parsed.courses[0].id,
    debugEntries: Array.isArray(parsed.debugEntries) ? parsed.debugEntries : [],
    reportHistory: Array.isArray(parsed.reportHistory) ? parsed.reportHistory : [],
    aiConfig: {
      ...DEFAULT_AI_CONFIG,
      ...(parsed.aiConfig || {}),
    },
    uiPreferences: {
      ...DEFAULT_UI_PREFERENCES,
      ...(parsed.uiPreferences || {}),
      themeMode: resolveThemeMode(parsed.uiPreferences),
    },
  };
  saveState(next);
  return next;
}

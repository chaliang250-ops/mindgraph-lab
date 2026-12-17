export type MasteryStatus = 'mastered' | 'weak' | 'review';

export type NavTab = 'graph' | 'lab' | 'vault' | 'overview';

export type BackgroundPreset = 'slate' | 'aurora' | 'mint' | 'paper' | 'midnight' | 'custom';

export interface UiPreferences {
  uiScale: number;
  themeMode?: 'light' | 'dark';
  bgPreset: BackgroundPreset;
  customBgUrl: string;
  bgOverlayOpacity: number;
  bgBlur: number;
}

export interface GraphNode {
  id: string;
  label: string;
  chapter: string;
  level: number;
  summary: string;
  keyPoints: string[];
  commonPitfalls: string[];
  mastery: MasteryStatus;
  lastReviewedAt?: string;
  reviewStage?: number;
  x?: number;
  y?: number;
}

export interface GraphEdge {
  id: string;
  source: string;
  target: string;
  relation: string;
}

export interface CourseGraph {
  id: string;
  name: string;
  code: string;
  description: string;
  nodes: GraphNode[];
  edges: GraphEdge[];
  updatedAt: string;
}

export interface LabReportDraft {
  id: string;
  courseId: string;
  title: string;
  objective: string;
  code: string;
  language: string;
  screenshotDataUrl: string;
  terminalOutput: string;
  principleSection: string;
  codeWalkthrough: string;
  bugAnalysis: string;
  conclusion: string;
  createdAt: string;
}

export interface DebugEntry {
  id: string;
  courseId: string;
  nodeId: string;
  title: string;
  errorMessage: string;
  rootCause: string;
  beforeCode: string;
  afterCode: string;
  language: string;
  tags: string[];
  createdAt: string;
}

export interface AiConfig {
  enabled: boolean;
  baseUrl: string;
  apiKey: string;
  model: string;
}

export interface AppState {
  courses: CourseGraph[];
  activeCourseId: string;
  debugEntries: DebugEntry[];
  reportHistory: LabReportDraft[];
  aiConfig: AiConfig;
  uiPreferences: UiPreferences;
}

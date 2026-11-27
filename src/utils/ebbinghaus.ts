import type { GraphNode } from '../types';

export const EBBINGHAUS_INTERVALS_DAYS = [0.02, 0.05, 1, 2, 4, 7, 15];
export const STABILITY_DAYS = [0.6, 1.5, 3.2, 6.5, 12, 22, 40];

export type RetentionUrgency = 'critical' | 'due' | 'good';

export interface RetentionInfo {
  retention: number;
  elapsedDays: number;
  stage: number;
  nextReviewLabel: string;
  urgency: RetentionUrgency;
}

function getDefaultStageAndDays(node: GraphNode): { stage: number; fallbackDays: number } {
  if (node.mastery === 'mastered') return { stage: 4, fallbackDays: 1.5 };
  if (node.mastery === 'review') return { stage: 2, fallbackDays: 2.8 };
  return { stage: 0, fallbackDays: 1.2 };
}

export function calcRetention(node: GraphNode, nowMs = Date.now()): RetentionInfo {
  const defaults = getDefaultStageAndDays(node);
  const stage = Math.min(
    STABILITY_DAYS.length - 1,
    Math.max(0, node.reviewStage ?? defaults.stage),
  );

  let elapsedDays = defaults.fallbackDays;
  if (node.lastReviewedAt) {
    const parsed = Date.parse(node.lastReviewedAt);
    if (!Number.isNaN(parsed)) {
      elapsedDays = Math.max(0, (nowMs - parsed) / 86_400_000);
    }
  }

  const stability = STABILITY_DAYS[stage];
  const rawRetention = Math.exp(-elapsedDays / stability) * 100;
  const retention = Math.max(5, Math.min(100, Math.round(rawRetention)));

  const targetInterval = EBBINGHAUS_INTERVALS_DAYS[Math.min(stage + 1, EBBINGHAUS_INTERVALS_DAYS.length - 1)];
  const remainDays = targetInterval - elapsedDays;

  let urgency: RetentionUrgency = 'good';
  if (retention < 55) urgency = 'critical';
  else if (retention < 75) urgency = 'due';

  let nextReviewLabel = '';
  if (retention < 55 || remainDays <= 0) {
    nextReviewLabel = '建议立即复习';
  } else if (remainDays < 1) {
    const hours = Math.max(1, Math.round(remainDays * 24));
    nextReviewLabel = `${hours} 小时后复习`;
  } else {
    nextReviewLabel = `${remainDays.toFixed(1).replace(/\.0$/, '')} 天后复习`;
  }

  return {
    retention,
    elapsedDays: Number(elapsedDays.toFixed(1)),
    stage,
    nextReviewLabel,
    urgency,
  };
}

export interface CurvePoint {
  day: number;
  naturalRetention: number;
  spacedRetention: number;
}

/**
 * 生成 0~15 天内「无复习自然遗忘曲线」与「艾宾浩斯间隔复习巩固曲线」采样点
 */
export function buildEbbinghausCurves(): CurvePoint[] {
  const points: CurvePoint[] = [];
  const reviewDays = [1, 2, 4, 7, 15];

  for (let d = 0; d <= 15; d += 0.25) {
    const day = Number(d.toFixed(2));
    // 自然遗忘：接近艾宾浩斯经典无复习衰减（第1天~35%，第6天~25%）
    const naturalRetention = Math.round(100 * (0.2 + 0.8 * Math.exp(-day / 1.45)));

    // 间隔复习巩固曲线：在第 1、2、4、7、15 天复习后稳定性跃升
    let lastRev = 0;
    let stage = 0;
    for (let i = 0; i < reviewDays.length; i++) {
      if (day >= reviewDays[i]) {
        lastRev = reviewDays[i];
        stage = i + 1;
      }
    }
    const stability = STABILITY_DAYS[Math.min(stage + 1, STABILITY_DAYS.length - 1)];
    const dt = Math.max(0, day - lastRev);
    const spacedRetention = Math.round(100 * Math.exp(-dt / stability));

    points.push({ day, naturalRetention, spacedRetention });
  }

  return points;
}

import { useEffect, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  KeyRound,
  Loader2,
  ShieldCheck,
  Sparkles,
  X,
} from 'lucide-react';
import type { AiConfig } from '../types';
import { testAiConnection } from '../services/aiEngine';

interface AiSettingsModalProps {
  isOpen: boolean;
  aiConfig: AiConfig;
  onClose: () => void;
  onSave: (next: AiConfig) => void;
}

const PRESETS = [
  {
    name: 'DeepSeek',
    baseUrl: 'https://api.deepseek.com/v1',
    model: 'deepseek-chat',
  },
  {
    name: 'SiliconFlow (硅基流动)',
    baseUrl: 'https://api.siliconflow.cn/v1',
    model: 'Qwen/Qwen2.5-7B-Instruct',
  },
  {
    name: 'OpenAI 兼容接口',
    baseUrl: 'https://api.openai.com/v1',
    model: 'gpt-4o-mini',
  },
];

export function AiSettingsModal({
  isOpen,
  aiConfig,
  onClose,
  onSave,
}: AiSettingsModalProps) {
  const [draft, setDraft] = useState<AiConfig>(aiConfig);
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState<{ ok: boolean; message: string } | null>(null);

  useEffect(() => {
    if (isOpen) {
      setDraft(aiConfig);
      setTestResult(null);
    }
  }, [isOpen, aiConfig]);

  if (!isOpen) return null;

  const handleTest = async () => {
    setTesting(true);
    setTestResult(null);
    const res = await testAiConnection(draft);
    setTestResult(res);
    setTesting(false);
  };

  const handleSave = () => {
    onSave(draft);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-[3px]"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="arch-panel w-full max-w-lg overflow-hidden rounded-lg">
        <div className="flex items-center justify-between border-b border-[var(--border-subtle)] px-6 py-4">
          <div className="flex items-center gap-2.5">
            <span className="flex h-7 w-7 items-center justify-center rounded-[4px] bg-[#191919] text-[#ff9100]">
              <Sparkles className="h-4 w-4" />
            </span>
            <div>
              <h2 className="text-sm font-bold text-[var(--ink-primary)]">
                AI 引擎与大模型配置（BYOK）
              </h2>
              <p className="font-mono text-[10px] tracking-wider text-[var(--ink-muted)] uppercase">
                LOCAL STATIC ENGINE OR EXTERNAL API
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-[4px] p-1 text-[var(--ink-muted)] hover:bg-[var(--bg-surface-2)] hover:text-[var(--ink-primary)]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="space-y-4 px-6 py-5">
          {/* 安全声明 */}
          <div className="flex items-start gap-2.5 rounded-lg border border-emerald-500/35 bg-emerald-500/10 p-3 text-xs text-emerald-700 dark:text-emerald-300">
            <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-500" />
            <div>
              <p className="font-semibold">纯前端安全运行机制 · 零 Key 泄漏风险</p>
              <p className="mt-0.5 opacity-90">
                不配置 API Key 时默认使用内置「本地智能引擎」，无需花费即可完整体验全部功能；若开启远程 API，Key 仅保存于当前浏览器 localStorage，直接直连目标接口。
              </p>
            </div>
          </div>

          {/* 开关 */}
          <label className="arch-surface-2 flex cursor-pointer items-center justify-between rounded-lg px-4 py-3">
            <div>
              <p className="text-sm font-semibold text-[var(--ink-primary)]">
                启用自定义 OpenAI 兼容大模型
              </p>
              <p className="text-xs text-[var(--ink-muted)]">
                开启后优先调用外部大模型生成图谱与实验解析
              </p>
            </div>
            <input
              type="checkbox"
              checked={draft.enabled}
              onChange={(e) => setDraft({ ...draft, enabled: e.target.checked })}
              className="h-4 w-4 accent-[#ff9100]"
            />
          </label>

          {/* 快捷模板 */}
          <div>
            <p className="mb-1.5 font-mono text-[10px] font-semibold tracking-wider text-[var(--ink-muted)] uppercase">
              QUICK PRESETS // 常用接口快捷填充
            </p>
            <div className="flex flex-wrap gap-2">
              {PRESETS.map((p) => (
                <button
                  key={p.name}
                  type="button"
                  onClick={() =>
                    setDraft({
                      ...draft,
                      enabled: true,
                      baseUrl: p.baseUrl,
                      model: p.model,
                    })
                  }
                  className="rounded-[4px] border border-[var(--border-subtle)] bg-[var(--bg-surface-2)] px-2.5 py-1 font-mono text-xs font-medium text-[var(--ink-primary)] transition-colors hover:border-[#ff9100]"
                >
                  {p.name}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-3">
            <div>
              <label className="mb-1 block font-mono text-[11px] font-semibold text-[var(--ink-secondary)]">
                API Base URL
              </label>
              <input
                type="text"
                value={draft.baseUrl}
                onChange={(e) => setDraft({ ...draft, baseUrl: e.target.value })}
                placeholder="https://api.deepseek.com/v1"
                className="w-full rounded-[4px] border border-[var(--border-subtle)] bg-[var(--bg-surface-2)] px-3 py-2 font-mono text-xs text-[var(--ink-primary)] focus:border-[#ff9100] focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block font-mono text-[11px] font-semibold text-[var(--ink-secondary)]">
                模型名称 (Model)
              </label>
              <input
                type="text"
                value={draft.model}
                onChange={(e) => setDraft({ ...draft, model: e.target.value })}
                placeholder="deepseek-chat"
                className="w-full rounded-[4px] border border-[var(--border-subtle)] bg-[var(--bg-surface-2)] px-3 py-2 font-mono text-xs text-[var(--ink-primary)] focus:border-[#ff9100] focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 flex items-center gap-1 font-mono text-[11px] font-semibold text-[var(--ink-secondary)]">
                <KeyRound className="h-3.5 w-3.5 text-[#ff9100]" />
                <span>API Key（仅存本地浏览器）</span>
              </label>
              <input
                type="password"
                value={draft.apiKey}
                onChange={(e) => setDraft({ ...draft, apiKey: e.target.value })}
                placeholder="sk-..."
                className="w-full rounded-[4px] border border-[var(--border-subtle)] bg-[var(--bg-surface-2)] px-3 py-2 font-mono text-xs text-[var(--ink-primary)] focus:border-[#ff9100] focus:outline-none"
              />
            </div>
          </div>

          {testResult && (
            <div
              className={`flex items-start gap-2 rounded-lg border p-3 text-xs ${
                testResult.ok
                  ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
                  : 'border-rose-500/40 bg-rose-500/10 text-rose-700 dark:text-rose-300'
              }`}
            >
              {testResult.ok ? (
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
              ) : (
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              )}
              <span>{testResult.message}</span>
            </div>
          )}
        </div>

        <div className="flex items-center justify-between border-t border-[var(--border-subtle)] px-6 py-3.5">
          <button
            type="button"
            disabled={testing}
            onClick={handleTest}
            className="flex items-center gap-1.5 rounded-[4px] border border-[var(--border-subtle)] bg-[var(--bg-surface-2)] px-3.5 py-2 text-xs font-medium text-[var(--ink-primary)] hover:border-[#ff9100] disabled:opacity-50"
          >
            {testing && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
            <span>测试连通性</span>
          </button>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-[4px] px-4 py-2 text-xs font-medium text-[var(--ink-secondary)] hover:bg-[var(--bg-surface-2)]"
            >
              取消
            </button>
            <button
              type="button"
              onClick={handleSave}
              className="rounded-[4px] bg-[#ff9100] px-4 py-2 font-mono text-xs font-bold text-[#191919] transition-opacity hover:opacity-90"
            >
              SAVE CONFIG
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

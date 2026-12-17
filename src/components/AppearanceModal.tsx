import { useState } from 'react';
import {
  ImagePlus,
  Minus,
  Monitor,
  Moon,
  Palette,
  Plus,
  RotateCcw,
  Sun,
  Trash2,
  X,
} from 'lucide-react';
import { DEFAULT_UI_PREFERENCES } from '../data/seedData';
import type { BackgroundPreset, UiPreferences } from '../types';

interface AppearanceModalProps {
  isOpen: boolean;
  preferences: UiPreferences;
  onClose: () => void;
  onUpdate: (next: UiPreferences) => void;
}

export const BACKGROUND_PRESETS: Array<{
  id: BackgroundPreset;
  name: string;
  desc: string;
  previewStyle: string;
  isDark?: boolean;
}> = [
  {
    id: 'slate',
    name: '建筑暖纸',
    desc: 'SOTD 默认 #F1EEE7 暖米石',
    previewStyle: 'linear-gradient(135deg, #f1eee7 0%, #e7e2d6 100%)',
  },
  {
    id: 'midnight',
    name: '碳黑工作台',
    desc: '#232323 极客高对比碳黑',
    previewStyle:
      'radial-gradient(circle at 82% 18%, rgba(255,145,0,0.22) 0%, transparent 42%), linear-gradient(135deg, #191919 0%, #232323 100%)',
    isDark: true,
  },
  {
    id: 'paper',
    name: '暖杏手稿',
    desc: '温润书卷弱光晕底色',
    previewStyle:
      'radial-gradient(circle at 20% 80%, rgba(245, 194, 107, 0.35) 0%, transparent 50%), linear-gradient(135deg, #f5efe2 0%, #ede4d0 100%)',
  },
  {
    id: 'aurora',
    name: '冷灰蓝图',
    desc: '工程建筑蓝图冷灰调',
    previewStyle:
      'radial-gradient(circle at 85% 20%, rgba(148, 163, 184, 0.25) 0%, transparent 45%), linear-gradient(135deg, #edf0f3 0%, #e2e7ed 100%)',
  },
  {
    id: 'mint',
    name: '静谧灰绿',
    desc: '低饱和护眼实验室调',
    previewStyle:
      'radial-gradient(circle at 80% 80%, rgba(110, 175, 145, 0.24) 0%, transparent 50%), linear-gradient(135deg, #ebf2ee 0%, #e1ebe5 100%)',
  },
];

async function compressImageToDataUrl(file: File): Promise<string> {
  const rawUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('图片读取失败'));
    reader.readAsDataURL(file);
  });

  return new Promise<string>((resolve) => {
    const img = new Image();
    img.onload = () => {
      const maxWidth = 1600;
      const ratio = img.width > maxWidth ? maxWidth / img.width : 1;
      const w = Math.round(img.width * ratio);
      const h = Math.round(img.height * ratio);
      const canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        resolve(rawUrl);
        return;
      }
      ctx.drawImage(img, 0, 0, w, h);
      resolve(canvas.toDataURL('image/jpeg', 0.78));
    };
    img.onerror = () => resolve(rawUrl);
    img.src = rawUrl;
  });
}

export function AppearanceModal({
  isOpen,
  preferences,
  onClose,
  onUpdate,
}: AppearanceModalProps) {
  const [urlInput, setUrlInput] = useState(
    preferences.customBgUrl.startsWith('data:') ? '' : preferences.customBgUrl,
  );
  const [uploading, setUploading] = useState(false);

  if (!isOpen) return null;

  const activeTheme: 'light' | 'dark' =
    preferences.themeMode ?? (preferences.bgPreset === 'midnight' ? 'dark' : 'light');
  const scalePercent = Math.round(preferences.uiScale * 100);

  const clampScale = (val: number) =>
    Math.min(1.3, Math.max(0.8, Number(val.toFixed(2))));

  const handleUploadBg = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const compressed = await compressImageToDataUrl(file);
      onUpdate({
        ...preferences,
        bgPreset: 'custom',
        customBgUrl: compressed,
      });
      setUrlInput('');
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  const handleApplyUrl = () => {
    if (!urlInput.trim()) return;
    onUpdate({
      ...preferences,
      bgPreset: 'custom',
      customBgUrl: urlInput.trim(),
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-[3px]"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="arch-panel w-full max-w-xl overflow-hidden rounded-lg">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[var(--border-subtle)] px-6 py-4">
          <div className="flex items-center gap-2.5">
            <span className="flex h-7 w-7 items-center justify-center rounded-[4px] bg-[#191919] text-[#ff9100]">
              <Palette className="h-4 w-4" />
            </span>
            <div>
              <h2 className="text-sm font-bold text-[var(--ink-primary)]">
                界面主题、壁纸与 UI 缩放调节
              </h2>
              <p className="font-mono text-[10px] tracking-wider text-[var(--ink-muted)] uppercase">
                APPEARANCE &amp; VIEWPORT SCALE ARCHITECTURE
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

        <div className="max-h-[75vh] space-y-5 overflow-y-auto px-6 py-5">
          {/* 明暗主题切换栏 */}
          <div className="arch-surface-2 rounded-lg p-3.5">
            <div className="mb-2 flex items-center justify-between">
              <span className="font-mono text-[11px] font-semibold tracking-wider text-[var(--ink-primary)] uppercase">
                THEME MODE // 建筑明暗模式
              </span>
              <span className="font-mono text-[10px] text-[#ff9100]">
                {activeTheme === 'dark' ? 'CARBON #232323' : 'BONE #F1EEE7'}
              </span>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() =>
                  onUpdate({
                    ...preferences,
                    themeMode: 'light',
                    bgPreset: preferences.bgPreset === 'midnight' ? 'slate' : preferences.bgPreset,
                  })
                }
                className={`flex items-center justify-center gap-2 rounded-[4px] border px-3 py-2 text-xs font-semibold transition-colors ${
                  activeTheme === 'light'
                    ? 'border-[#232323] bg-[#232323] text-[#f1eee7]'
                    : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--ink-secondary)] hover:border-[var(--border-strong)]'
                }`}
              >
                <Sun className="h-3.5 w-3.5 text-[#ff9100]" />
                <span>建筑暖纸浅色 (#F1EEE7)</span>
              </button>

              <button
                type="button"
                onClick={() =>
                  onUpdate({
                    ...preferences,
                    themeMode: 'dark',
                    bgPreset: preferences.bgPreset === 'slate' ? 'midnight' : preferences.bgPreset,
                  })
                }
                className={`flex items-center justify-center gap-2 rounded-[4px] border px-3 py-2 text-xs font-semibold transition-colors ${
                  activeTheme === 'dark'
                    ? 'border-[#ff9100] bg-[#141414] text-[#f1eee7]'
                    : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--ink-secondary)] hover:border-[var(--border-strong)]'
                }`}
              >
                <Moon className="h-3.5 w-3.5 text-[#ff9100]" />
                <span>碳黑工作台深色 (#232323)</span>
              </button>
            </div>
          </div>

          {/* UI 大小调节 */}
          <div className="arch-surface-2 rounded-lg p-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Monitor className="h-4 w-4 text-[#ff9100]" />
                <span className="text-xs font-bold text-[var(--ink-primary)]">全局 UI 缩放比例</span>
              </div>
              <span className="rounded-[4px] bg-[#191919] px-2.5 py-0.5 font-mono text-xs font-bold text-[#ff9100]">
                {scalePercent}%
              </span>
            </div>

            <div className="mt-3 flex items-center gap-2.5">
              <button
                type="button"
                aria-label="缩小界面"
                onClick={() =>
                  onUpdate({ ...preferences, uiScale: clampScale(preferences.uiScale - 0.05) })
                }
                className="rounded-[4px] border border-[var(--border-strong)] bg-[var(--bg-surface)] p-1.5 text-[var(--ink-primary)] hover:border-[#ff9100]"
              >
                <Minus className="h-3.5 w-3.5" />
              </button>

              <input
                type="range"
                min={0.8}
                max={1.3}
                step={0.05}
                value={preferences.uiScale}
                onChange={(e) =>
                  onUpdate({ ...preferences, uiScale: clampScale(Number(e.target.value)) })
                }
                className="flex-1 accent-[#ff9100]"
              />

              <button
                type="button"
                aria-label="放大界面"
                onClick={() =>
                  onUpdate({ ...preferences, uiScale: clampScale(preferences.uiScale + 0.05) })
                }
                className="rounded-[4px] border border-[var(--border-strong)] bg-[var(--bg-surface)] p-1.5 text-[var(--ink-primary)] hover:border-[#ff9100]"
              >
                <Plus className="h-3.5 w-3.5" />
              </button>

              <button
                type="button"
                onClick={() => onUpdate({ ...preferences, uiScale: 1 })}
                className="rounded-[4px] border border-[var(--border-strong)] bg-[var(--bg-surface)] px-2.5 py-1 font-mono text-xs font-medium text-[var(--ink-primary)] hover:border-[#ff9100]"
              >
                100%
              </button>
            </div>

            <p className="mt-2.5 text-xs text-[var(--ink-secondary)]">
              快捷键：按住 <span className="arch-kbd">Ctrl</span> +{' '}
              <span className="font-semibold text-[var(--ink-primary)]">鼠标滚轮</span> 也可直接无损缩放 UI（80% ~ 130%）。
            </p>
          </div>

          {/* 预设背景 */}
          <div>
            <p className="mb-2 font-mono text-[11px] font-semibold tracking-wider text-[var(--ink-primary)] uppercase">
              SURFACE PRESETS // 精选建筑材质底色
            </p>
            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-5">
              {BACKGROUND_PRESETS.map((preset) => {
                const active = preferences.bgPreset === preset.id;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() =>
                      onUpdate({
                        ...preferences,
                        bgPreset: preset.id,
                        themeMode: preset.isDark ? 'dark' : 'light',
                      })
                    }
                    className={`group overflow-hidden rounded-lg border text-left transition-colors ${
                      active
                        ? 'border-[#ff9100] ring-1 ring-[#ff9100]'
                        : 'border-[var(--border-subtle)] hover:border-[var(--border-strong)]'
                    }`}
                  >
                    <div
                      className="h-11 w-full border-b border-[var(--border-subtle)]"
                      style={{ background: preset.previewStyle }}
                    />
                    <div className="bg-[var(--bg-surface)] p-2">
                      <p className="text-[11px] font-bold text-[var(--ink-primary)]">{preset.name}</p>
                      <p className="mt-0.5 line-clamp-1 text-[10px] text-[var(--ink-muted)]">
                        {preset.desc}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 自定义图片背景 */}
          <div className="space-y-3 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4">
            <div className="flex items-center justify-between">
              <p className="text-xs font-bold text-[var(--ink-primary)]">
                自定义背景图片（支持本地上传或图床 URL）
              </p>
              {preferences.customBgUrl && (
                <button
                  type="button"
                  onClick={() => {
                    setUrlInput('');
                    onUpdate({
                      ...preferences,
                      bgPreset: activeTheme === 'dark' ? 'midnight' : 'slate',
                      customBgUrl: '',
                    });
                  }}
                  className="inline-flex items-center gap-1 text-[11px] font-medium text-rose-500 hover:underline"
                >
                  <Trash2 className="h-3 w-3" />
                  <span>清除图片</span>
                </button>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-[4px] border border-[var(--border-strong)] bg-[var(--bg-surface-2)] px-3 py-1.5 text-xs font-semibold text-[var(--ink-primary)] hover:border-[#ff9100]">
                <ImagePlus className="h-3.5 w-3.5 text-[#ff9100]" />
                <span>{uploading ? '正在压缩图片...' : '上传本地图片'}</span>
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleUploadBg}
                  className="hidden"
                />
              </label>

              <div className="flex min-w-[220px] flex-1 items-center gap-1.5">
                <input
                  type="text"
                  value={urlInput}
                  onChange={(e) => setUrlInput(e.target.value)}
                  placeholder="或粘贴图片 URL（https://...）"
                  className="w-full rounded-[4px] border border-[var(--border-subtle)] bg-[var(--bg-surface-2)] px-3 py-1.5 text-xs text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] focus:border-[#ff9100] focus:outline-none"
                />
                <button
                  type="button"
                  onClick={handleApplyUrl}
                  className="shrink-0 rounded-[4px] bg-[#191919] px-3 py-1.5 text-xs font-semibold text-[#f1eee7] hover:bg-[#ff9100] hover:text-[#191919]"
                >
                  应用
                </button>
              </div>
            </div>

            {/* 遮罩透明度与背景模糊调节 */}
            <div className="grid grid-cols-1 gap-3 pt-1 sm:grid-cols-2">
              <div>
                <div className="mb-1 flex items-center justify-between text-[11px] text-[var(--ink-secondary)]">
                  <span>内容保护遮罩透明度</span>
                  <span className="font-mono font-semibold text-[var(--ink-primary)]">
                    {Math.round(preferences.bgOverlayOpacity * 100)}%
                  </span>
                </div>
                <input
                  type="range"
                  min={0.25}
                  max={0.92}
                  step={0.05}
                  value={preferences.bgOverlayOpacity}
                  onChange={(e) =>
                    onUpdate({ ...preferences, bgOverlayOpacity: Number(e.target.value) })
                  }
                  className="w-full accent-[#ff9100]"
                />
              </div>

              <div>
                <div className="mb-1 flex items-center justify-between text-[11px] text-[var(--ink-secondary)]">
                  <span>背景高斯模糊度</span>
                  <span className="font-mono font-semibold text-[var(--ink-primary)]">
                    {preferences.bgBlur} px
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={16}
                  step={2}
                  value={preferences.bgBlur}
                  onChange={(e) =>
                    onUpdate({ ...preferences, bgBlur: Number(e.target.value) })
                  }
                  className="w-full accent-[#ff9100]"
                />
              </div>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between border-t border-[var(--border-subtle)] px-6 py-3.5">
          <button
            type="button"
            onClick={() => {
              setUrlInput('');
              onUpdate({ ...DEFAULT_UI_PREFERENCES });
            }}
            className="inline-flex items-center gap-1.5 rounded-[4px] border border-[var(--border-subtle)] px-3 py-1.5 text-xs font-medium text-[var(--ink-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--ink-primary)]"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>恢复默认外观</span>
          </button>

          <button
            type="button"
            onClick={onClose}
            className="rounded-[4px] bg-[#ff9100] px-4 py-1.5 font-mono text-xs font-bold text-[#191919] transition-opacity hover:opacity-90"
          >
            DONE / 完成设置
          </button>
        </div>
      </div>
    </div>
  );
}

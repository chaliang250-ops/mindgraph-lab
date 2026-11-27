import { useState } from 'react';
import {
  ImagePlus,
  Minus,
  Monitor,
  Palette,
  Plus,
  RotateCcw,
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
    name: '极简科技灰',
    desc: '清爽学术默认底色',
    previewStyle: 'linear-gradient(135deg, #f8fafc 0%, #e2e8f0 100%)',
  },
  {
    id: 'aurora',
    name: '极光蓝青',
    desc: '蓝青渐变轻盈通透',
    previewStyle:
      'radial-gradient(circle at 15% 20%, #bfdbfe 0%, transparent 45%), radial-gradient(circle at 85% 25%, #99f6e4 0%, transparent 45%), linear-gradient(135deg, #eff6ff 0%, #f0fdfa 100%)',
  },
  {
    id: 'mint',
    name: '护眼薄荷',
    desc: '柔和绿调久看不累',
    previewStyle:
      'radial-gradient(circle at 80% 80%, #bbf7d0 0%, transparent 50%), linear-gradient(135deg, #ecfdf5 0%, #f0fdf4 100%)',
  },
  {
    id: 'paper',
    name: '暖纸书卷',
    desc: '类纸质护眼阅读感',
    previewStyle:
      'radial-gradient(circle at 20% 80%, #fde68a 0%, transparent 45%), linear-gradient(135deg, #fffbeb 0%, #fef3c7 100%)',
  },
  {
    id: 'midnight',
    name: '深海暗夜',
    desc: '深蓝极客沉浸氛围',
    previewStyle:
      'radial-gradient(circle at 20% 20%, #1d4ed8 0%, transparent 45%), radial-gradient(circle at 80% 75%, #0f766e 0%, transparent 45%), linear-gradient(135deg, #0f172a 0%, #1e293b 100%)',
    isDark: true,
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
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs">
      <div className="w-full max-w-xl rounded-2xl border border-slate-200 bg-white shadow-xl">
        <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
          <div className="flex items-center gap-2">
            <Palette className="h-5 w-5 text-blue-600" />
            <h2 className="text-base font-bold text-slate-900">界面外观与 UI 大小调节</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="max-h-[75vh] space-y-5 overflow-y-auto px-6 py-5">
          {/* UI 大小调节 */}
          <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Monitor className="h-4 w-4 text-blue-600" />
                <span className="text-sm font-bold text-slate-900">全局 UI 缩放比例</span>
              </div>
              <span className="rounded-lg bg-blue-600 px-2.5 py-0.5 text-xs font-bold text-white">
                {scalePercent}%
              </span>
            </div>

            <div className="mt-3 flex items-center gap-3">
              <button
                type="button"
                aria-label="缩小界面"
                onClick={() =>
                  onUpdate({ ...preferences, uiScale: clampScale(preferences.uiScale - 0.05) })
                }
                className="rounded-lg border border-slate-200 bg-white p-1.5 text-slate-700 hover:bg-slate-100"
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
                className="flex-1 accent-blue-600"
              />

              <button
                type="button"
                aria-label="放大界面"
                onClick={() =>
                  onUpdate({ ...preferences, uiScale: clampScale(preferences.uiScale + 0.05) })
                }
                className="rounded-lg border border-slate-200 bg-white p-1.5 text-slate-700 hover:bg-slate-100"
              >
                <Plus className="h-3.5 w-3.5" />
              </button>

              <button
                type="button"
                onClick={() => onUpdate({ ...preferences, uiScale: 1 })}
                className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-600 hover:bg-slate-100"
              >
                100%
              </button>
            </div>

            <p className="mt-2 text-xs text-slate-500">
              快捷键提示：在页面任意位置按住 <kbd className="rounded border border-slate-300 bg-white px-1.5 py-0.5 font-mono text-[10px] font-semibold text-slate-700">Ctrl</kbd> + <span className="font-semibold text-slate-700">鼠标滚轮</span> 也可直接无损缩放 UI（范围 80% ~ 130%）。
            </p>
          </div>

          {/* 预设背景 */}
          <div>
            <p className="mb-2 text-xs font-bold text-slate-800">精选主题背景</p>
            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-5">
              {BACKGROUND_PRESETS.map((preset) => {
                const active = preferences.bgPreset === preset.id;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => onUpdate({ ...preferences, bgPreset: preset.id })}
                    className={`group overflow-hidden rounded-xl border text-left transition-all ${
                      active
                        ? 'border-blue-600 ring-2 ring-blue-500/30'
                        : 'border-slate-200 hover:border-slate-300'
                    }`}
                  >
                    <div
                      className="h-12 w-full"
                      style={{ background: preset.previewStyle }}
                    />
                    <div className="bg-white p-2">
                      <p className="text-[11px] font-bold text-slate-800">{preset.name}</p>
                      <p className="mt-0.5 text-[10px] text-slate-400 line-clamp-1">{preset.desc}</p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 自定义图片背景 */}
          <div className="space-y-3 rounded-xl border border-slate-200 p-4">
            <div className="flex items-center justify-between">
              <p className="text-xs font-bold text-slate-800">自定义背景图片（支持本地上传或图床链接）</p>
              {preferences.customBgUrl && (
                <button
                  type="button"
                  onClick={() => {
                    setUrlInput('');
                    onUpdate({ ...preferences, bgPreset: 'slate', customBgUrl: '' });
                  }}
                  className="inline-flex items-center gap-1 text-[11px] font-medium text-rose-600 hover:underline"
                >
                  <Trash2 className="h-3 w-3" />
                  <span>清除图片</span>
                </button>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-blue-200 bg-blue-50 px-3 py-1.5 text-xs font-semibold text-blue-700 hover:bg-blue-100">
                <ImagePlus className="h-3.5 w-3.5" />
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
                  className="w-full rounded-xl border border-slate-200 px-3 py-1.5 text-xs focus:border-blue-500 focus:outline-none"
                />
                <button
                  type="button"
                  onClick={handleApplyUrl}
                  className="shrink-0 rounded-xl bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-800"
                >
                  应用
                </button>
              </div>
            </div>

            {/* 遮罩透明度与背景模糊调节 */}
            <div className="grid grid-cols-1 gap-3 pt-1 sm:grid-cols-2">
              <div>
                <div className="mb-1 flex items-center justify-between text-[11px] text-slate-600">
                  <span>内容保护遮罩透明度</span>
                  <span className="font-semibold">{Math.round(preferences.bgOverlayOpacity * 100)}%</span>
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
                  className="w-full accent-blue-600"
                />
              </div>

              <div>
                <div className="mb-1 flex items-center justify-between text-[11px] text-slate-600">
                  <span>背景高斯模糊度</span>
                  <span className="font-semibold">{preferences.bgBlur} px</span>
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
                  className="w-full accent-blue-600"
                />
              </div>
            </div>
          </div>
        </div>

        <div className="flex items-center justify-between border-t border-slate-100 px-6 py-4">
          <button
            type="button"
            onClick={() => {
              setUrlInput('');
              onUpdate({ ...DEFAULT_UI_PREFERENCES });
            }}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-2 text-xs font-medium text-slate-600 hover:bg-slate-50"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>恢复默认外观</span>
          </button>

          <button
            type="button"
            onClick={onClose}
            className="rounded-xl bg-blue-600 px-5 py-2 text-xs font-semibold text-white shadow-xs hover:bg-blue-700"
          >
            完成
          </button>
        </div>
      </div>
    </div>
  );
}

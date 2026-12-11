import React, { useEffect, useState } from 'react';
import { Volume2, X } from 'lucide-react';
import {
  DEFAULT_SETTINGS,
  TickSoundType,
  WHEEL_PALETTES,
  WheelSettings,
  WinSoundType,
} from '../types/wheel';
import { soundEngine } from '../utils/soundEngine';

interface SettingsModalProps {
  open: boolean;
  settings: WheelSettings;
  onUpdate: (next: WheelSettings) => void;
  onClose: () => void;
}

const TICK_OPTIONS: { value: TickSoundType; label: string; desc: string }[] = [
  { value: 'wood', label: 'Gõ gỗ cổ điển', desc: 'Tiếng kim chạm chốt giống vòng quay thật' },
  { value: 'marimba', label: 'Chuông marimba', desc: 'Âm thanh nhạc cụ nhẹ nhàng, vui tai' },
  { value: 'synth', label: 'Điện tử', desc: 'Tiếng nhịp điện tử gọn gàng, rõ ràng' },
  { value: 'none', label: 'Tắt tiếng khi quay', desc: 'Chỉ phát âm thanh khi có kết quả' },
];

const WIN_OPTIONS: { value: WinSoundType; label: string; desc: string }[] = [
  { value: 'applause', label: 'Vỗ tay & Nhạc chào', desc: 'Tiếng chuông kết hợp tràng pháo tay lớp học' },
  { value: 'chime', label: 'Chuông chúc mừng', desc: 'Hòa âm chuông ngân sáng, êm dịu' },
  { value: 'fanfare', label: 'Kèn chiến thắng', desc: 'Giai điệu kèn rộn ràng tạo không khí sôi nổi' },
  { value: 'none', label: 'Không phát nhạc', desc: 'Chỉ hiển thị bảng kết quả' },
];

export const SettingsModal: React.FC<SettingsModalProps> = ({
  open,
  settings,
  onUpdate,
  onClose,
}) => {
  const [activeTab, setActiveTab] = useState<'sound' | 'appearance'>('sound');

  useEffect(() => {
    if (!open) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [open, onClose]);

  if (!open) return null;

  const updateField = <K extends keyof WheelSettings>(
    key: K,
    value: WheelSettings[K]
  ) => {
    onUpdate({ ...settings, [key]: value });
  };

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="settings-modal-title"
      onClick={onClose}
    >
      <div
        className="flex max-h-[88vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl dark:border-slate-800 dark:bg-slate-900"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4 dark:border-slate-800">
          <h2
            id="settings-modal-title"
            className="font-display text-lg font-bold text-slate-900 dark:text-white"
          >
            Tùy chỉnh vòng quay
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng cài đặt"
            className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Segmented tabs */}
        <div className="border-b border-slate-200 px-6 py-3 dark:border-slate-800">
          <div className="inline-flex items-center gap-1 rounded-lg bg-slate-100 p-1 dark:bg-slate-800">
            <button
              type="button"
              onClick={() => setActiveTab('sound')}
              className={`min-h-9 rounded-md px-4 py-1.5 text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
                activeTab === 'sound'
                  ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-900 dark:text-white'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white'
              }`}
            >
              Âm thanh & Giọng đọc
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('appearance')}
              className={`min-h-9 rounded-md px-4 py-1.5 text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
                activeTab === 'appearance'
                  ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-900 dark:text-white'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white'
              }`}
            >
              Quay & Màu sắc
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-6">
          {activeTab === 'sound' ? (
            <>
              {/* Master sound toggle & volume */}
              <div className="flex flex-col gap-4 rounded-xl border border-slate-200 p-4 dark:border-slate-800">
                <div className="flex items-center justify-between gap-4">
                  <div>
                    <p className="text-sm font-semibold text-slate-900 dark:text-white">
                      Bật âm thanh vòng quay
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      Phát tiếng chốt quay và nhạc chúc mừng khi chọn được tên
                    </p>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={settings.soundEnabled}
                    onClick={() => updateField('soundEnabled', !settings.soundEnabled)}
                    className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full transition-colors ${
                      settings.soundEnabled
                        ? 'bg-blue-600'
                        : 'bg-slate-300 dark:bg-slate-700'
                    }`}
                  >
                    <span
                      className={`inline-block h-5 w-5 transform rounded-full bg-white transition-transform ${
                        settings.soundEnabled ? 'translate-x-6' : 'translate-x-1'
                      }`}
                    />
                  </button>
                </div>

                <div>
                  <div className="mb-1.5 flex items-center justify-between text-sm">
                    <label
                      htmlFor="volume-slider"
                      className="font-medium text-slate-700 dark:text-slate-300"
                    >
                      Âm lượng tổng
                    </label>
                    <span className="font-mono text-xs font-semibold tabular-nums text-slate-600 dark:text-slate-300">
                      {Math.round(settings.volume * 100)}%
                    </span>
                  </div>
                  <input
                    id="volume-slider"
                    type="range"
                    min={0}
                    max={100}
                    value={Math.round(settings.volume * 100)}
                    onChange={(e) =>
                      updateField('volume', Number(e.target.value) / 100)
                    }
                    className="w-full accent-blue-600"
                  />
                </div>
              </div>

              {/* Tick sound selection */}
              <div>
                <div className="mb-2.5 flex items-center justify-between">
                  <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                    Âm thanh khi đang quay
                  </h3>
                  <button
                    type="button"
                    onClick={() => {
                      soundEngine.unlock();
                      soundEngine.playTick(settings.tickSound, settings.volume, 0.7);
                    }}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-100 whitespace-nowrap shrink-0 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                  >
                    <Volume2 className="h-3.5 w-3.5" />
                    <span>Nghe thử</span>
                  </button>
                </div>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {TICK_OPTIONS.map((opt) => {
                    const selected = settings.tickSound === opt.value;
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() => {
                          updateField('tickSound', opt.value);
                          soundEngine.unlock();
                          soundEngine.playTick(opt.value, settings.volume, 0.7);
                        }}
                        className={`flex flex-col items-start rounded-xl border p-3 text-left transition-colors ${
                          selected
                            ? 'border-blue-600 bg-blue-50/70 dark:border-blue-500 dark:bg-blue-950/40'
                            : 'border-slate-200 hover:bg-slate-50 dark:border-slate-800 dark:hover:bg-slate-800/60'
                        }`}
                      >
                        <span className="text-sm font-semibold text-slate-900 dark:text-white">
                          {opt.label}
                        </span>
                        <span className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                          {opt.desc}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Winner sound selection */}
              <div>
                <div className="mb-2.5 flex items-center justify-between">
                  <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                    Âm thanh khi trúng thưởng
                  </h3>
                  <button
                    type="button"
                    onClick={() => {
                      soundEngine.unlock();
                      soundEngine.playWin(settings.winSound, settings.volume);
                    }}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-100 whitespace-nowrap shrink-0 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                  >
                    <Volume2 className="h-3.5 w-3.5" />
                    <span>Nghe thử</span>
                  </button>
                </div>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {WIN_OPTIONS.map((opt) => {
                    const selected = settings.winSound === opt.value;
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() => {
                          updateField('winSound', opt.value);
                          soundEngine.unlock();
                          soundEngine.playWin(opt.value, settings.volume);
                        }}
                        className={`flex flex-col items-start rounded-xl border p-3 text-left transition-colors ${
                          selected
                            ? 'border-blue-600 bg-blue-50/70 dark:border-blue-500 dark:bg-blue-950/40'
                            : 'border-slate-200 hover:bg-slate-50 dark:border-slate-800 dark:hover:bg-slate-800/60'
                        }`}
                      >
                        <span className="text-sm font-semibold text-slate-900 dark:text-white">
                          {opt.label}
                        </span>
                        <span className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                          {opt.desc}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Voice readout */}
              <div className="flex items-center justify-between gap-4 rounded-xl border border-slate-200 p-4 dark:border-slate-800">
                <div>
                  <p className="text-sm font-semibold text-slate-900 dark:text-white">
                    Đọc to tên học sinh được chọn
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Sử dụng giọng đọc của trình duyệt để đọc tên sau khi vòng quay dừng
                  </p>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={settings.speakWinner}
                  onClick={() => updateField('speakWinner', !settings.speakWinner)}
                  className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full transition-colors ${
                    settings.speakWinner
                      ? 'bg-blue-600'
                      : 'bg-slate-300 dark:bg-slate-700'
                  }`}
                >
                  <span
                    className={`inline-block h-5 w-5 transform rounded-full bg-white transition-transform ${
                      settings.speakWinner ? 'translate-x-6' : 'translate-x-1'
                    }`}
                  />
                </button>
              </div>
            </>
          ) : (
            <>
              {/* Wheel title */}
              <div>
                <label
                  htmlFor="wheel-title-input"
                  className="mb-1.5 block text-sm font-semibold text-slate-900 dark:text-white"
                >
                  Tiêu đề vòng quay
                </label>
                <input
                  id="wheel-title-input"
                  type="text"
                  value={settings.wheelTitle}
                  onChange={(e) => updateField('wheelTitle', e.target.value)}
                  placeholder="Ví dụ: Lớp 6A1 · Kiểm tra bài cũ"
                  className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                />
              </div>

              {/* Spin duration */}
              <div className="rounded-xl border border-slate-200 p-4 dark:border-slate-800">
                <div className="mb-2 flex items-center justify-between text-sm">
                  <label
                    htmlFor="spin-duration-slider"
                    className="font-semibold text-slate-900 dark:text-white"
                  >
                    Thời gian quay
                  </label>
                  <span className="font-mono text-xs font-semibold tabular-nums text-blue-600 dark:text-blue-400">
                    {settings.spinDuration} giây
                  </span>
                </div>
                <input
                  id="spin-duration-slider"
                  type="range"
                  min={2}
                  max={15}
                  step={1}
                  value={settings.spinDuration}
                  onChange={(e) =>
                    updateField('spinDuration', Number(e.target.value))
                  }
                  className="w-full accent-blue-600"
                />
                <div className="mt-1 flex justify-between text-xs text-slate-500 dark:text-slate-400">
                  <span>Nhanh (2s)</span>
                  <span>Tiêu chuẩn (6s)</span>
                  <span>Hồi hộp (15s)</span>
                </div>
              </div>

              {/* Color palettes */}
              <div>
                <h3 className="mb-2.5 text-sm font-semibold text-slate-900 dark:text-white">
                  Bảng màu vòng quay
                </h3>
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  {WHEEL_PALETTES.map((palette) => {
                    const active = settings.paletteId === palette.id;
                    return (
                      <button
                        key={palette.id}
                        type="button"
                        onClick={() => updateField('paletteId', palette.id)}
                        className={`flex items-center justify-between gap-3 rounded-xl border p-3 text-left transition-colors ${
                          active
                            ? 'border-blue-600 bg-blue-50/70 dark:border-blue-500 dark:bg-blue-950/40'
                            : 'border-slate-200 hover:bg-slate-50 dark:border-slate-800 dark:hover:bg-slate-800/60'
                        }`}
                      >
                        <span className="text-sm font-medium text-slate-900 dark:text-white truncate">
                          {palette.name}
                        </span>
                        <span className="flex shrink-0 items-center gap-1">
                          {palette.colors.slice(0, 4).map((hex) => (
                            <span
                              key={hex}
                              className="h-4 w-4 rounded-sm border border-black/10"
                              style={{ backgroundColor: hex }}
                            />
                          ))}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Behavior switches */}
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-4 rounded-xl border border-slate-200 p-3.5 dark:border-slate-800">
                  <div>
                    <p className="text-sm font-semibold text-slate-900 dark:text-white">
                      Tự động ẩn tên sau khi gọi
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      Không gọi trùng một học sinh trong cùng tiết học
                    </p>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={settings.autoRemoveWinner}
                    onClick={() =>
                      updateField('autoRemoveWinner', !settings.autoRemoveWinner)
                    }
                    className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full transition-colors ${
                      settings.autoRemoveWinner
                        ? 'bg-blue-600'
                        : 'bg-slate-300 dark:bg-slate-700'
                    }`}
                  >
                    <span
                      className={`inline-block h-5 w-5 transform rounded-full bg-white transition-transform ${
                        settings.autoRemoveWinner ? 'translate-x-6' : 'translate-x-1'
                      }`}
                    />
                  </button>
                </div>

                <div className="flex items-center justify-between gap-4 rounded-xl border border-slate-200 p-3.5 dark:border-slate-800">
                  <div>
                    <p className="text-sm font-semibold text-slate-900 dark:text-white">
                      Hiệu ứng pháo giấy khi trúng tên
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      Bắn pháo giấy chúc mừng khi vòng quay dừng lại
                    </p>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={settings.showConfetti}
                    onClick={() => updateField('showConfetti', !settings.showConfetti)}
                    className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full transition-colors ${
                      settings.showConfetti
                        ? 'bg-blue-600'
                        : 'bg-slate-300 dark:bg-slate-700'
                    }`}
                  >
                    <span
                      className={`inline-block h-5 w-5 transform rounded-full bg-white transition-transform ${
                        settings.showConfetti ? 'translate-x-6' : 'translate-x-1'
                      }`}
                    />
                  </button>
                </div>

                <div className="flex items-center justify-between gap-4 rounded-xl border border-slate-200 p-3.5 dark:border-slate-800">
                  <div>
                    <p className="text-sm font-semibold text-slate-900 dark:text-white">
                      Xoay nhẹ khi đang chờ
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      Vòng quay xoay từ từ khi chưa bấm nút quay
                    </p>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={settings.idleSpin}
                    onClick={() => updateField('idleSpin', !settings.idleSpin)}
                    className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full transition-colors ${
                      settings.idleSpin
                        ? 'bg-blue-600'
                        : 'bg-slate-300 dark:bg-slate-700'
                    }`}
                  >
                    <span
                      className={`inline-block h-5 w-5 transform rounded-full bg-white transition-transform ${
                        settings.idleSpin ? 'translate-x-6' : 'translate-x-1'
                      }`}
                    />
                  </button>
                </div>
              </div>
            </>
          )}
        </div>

        <div className="flex items-center justify-between border-t border-slate-200 bg-slate-50 px-6 py-4 dark:border-slate-800 dark:bg-slate-950/50">
          <button
            type="button"
            onClick={() => onUpdate(DEFAULT_SETTINGS)}
            className="min-h-10 rounded-lg px-3 py-2 text-sm font-medium text-slate-600 transition-colors hover:bg-slate-200/70 hover:text-slate-900 whitespace-nowrap shrink-0 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white"
          >
            Khôi phục mặc định
          </button>
          <button
            type="button"
            onClick={onClose}
            className="min-h-10 rounded-lg bg-blue-600 px-5 py-2 text-sm font-semibold text-white transition-colors hover:bg-blue-700 whitespace-nowrap shrink-0"
          >
            Xong
          </button>
        </div>
      </div>
    </div>
  );
};

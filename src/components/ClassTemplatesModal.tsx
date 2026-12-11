import React, { useEffect, useState } from 'react';
import { BookmarkPlus, FolderOpen, Trash2, X } from 'lucide-react';
import { CLASS_PRESETS, ClassPreset, SavedClassList } from '../types/wheel';

interface ClassTemplatesModalProps {
  open: boolean;
  savedLists: SavedClassList[];
  currentCount: number;
  onSaveCurrentList: (name: string) => void;
  onLoadSavedList: (list: SavedClassList) => void;
  onDeleteSavedList: (id: string) => void;
  onApplyPreset: (preset: ClassPreset) => void;
  onClose: () => void;
}

export const ClassTemplatesModal: React.FC<ClassTemplatesModalProps> = ({
  open,
  savedLists,
  currentCount,
  onSaveCurrentList,
  onLoadSavedList,
  onDeleteSavedList,
  onApplyPreset,
  onClose,
}) => {
  const [newClassName, setNewClassName] = useState('');

  useEffect(() => {
    if (!open) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [open, onClose]);

  if (!open) return null;

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newClassName.trim();
    if (!trimmed) return;
    onSaveCurrentList(trimmed);
    setNewClassName('');
  };

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="templates-modal-title"
      onClick={onClose}
    >
      <div
        className="flex max-h-[88vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl dark:border-slate-800 dark:bg-slate-900"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4 dark:border-slate-800">
          <h2
            id="templates-modal-title"
            className="font-display text-lg font-bold text-slate-900 dark:text-white"
          >
            Danh sách lớp & Mẫu có sẵn
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng cửa sổ mẫu lớp"
            className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-6">
          {/* Save current class roster */}
          <form
            onSubmit={handleSave}
            className="rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-950/50"
          >
            <label
              htmlFor="save-class-name"
              className="mb-2 block text-sm font-semibold text-slate-900 dark:text-white"
            >
              Lưu danh sách hiện tại ({currentCount} mục)
            </label>
            <div className="flex flex-col gap-2 sm:flex-row">
              <input
                id="save-class-name"
                type="text"
                value={newClassName}
                onChange={(e) => setNewClassName(e.target.value)}
                placeholder="Nhập tên lớp (ví dụ: Lớp 7A2)"
                className="flex-1 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-white"
              />
              <button
                type="submit"
                disabled={!newClassName.trim() || currentCount === 0}
                className="inline-flex min-h-10 items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50 whitespace-nowrap shrink-0"
              >
                <BookmarkPlus className="h-4 w-4" />
                <span>Lưu lớp này</span>
              </button>
            </div>
          </form>

          {/* Saved rosters */}
          <div>
            <h3 className="mb-2.5 text-sm font-semibold text-slate-900 dark:text-white">
              Danh sách lớp đã lưu ({savedLists.length})
            </h3>
            {savedLists.length === 0 ? (
              <p className="rounded-xl border border-dashed border-slate-300 px-4 py-5 text-center text-sm text-slate-500 dark:border-slate-700 dark:text-slate-400">
                Chưa có lớp nào được lưu. Nhập tên lớp ở trên để lưu lại dùng cho các tiết sau.
              </p>
            ) : (
              <div className="space-y-2">
                {savedLists.map((list) => {
                  const count = list.rawText
                    .split('\n')
                    .map((s) => s.trim())
                    .filter(Boolean).length;
                  return (
                    <div
                      key={list.id}
                      className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 px-4 py-3 dark:border-slate-800"
                    >
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-slate-900 dark:text-white">
                          {list.name}
                        </p>
                        <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                          {count} học sinh
                        </p>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => {
                            onLoadSavedList(list);
                            onClose();
                          }}
                          className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-100 whitespace-nowrap shrink-0 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
                        >
                          <FolderOpen className="h-3.5 w-3.5" />
                          <span>Mở danh sách</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteSavedList(list.id)}
                          aria-label={`Xóa ${list.name}`}
                          className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/50 dark:hover:text-red-400"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Built-in presets */}
          <div>
            <h3 className="mb-2.5 text-sm font-semibold text-slate-900 dark:text-white">
              Mẫu có sẵn để dùng nhanh
            </h3>
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              {CLASS_PRESETS.map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => {
                    onApplyPreset(preset);
                    onClose();
                  }}
                  className="flex flex-col items-start justify-between rounded-xl border border-slate-200 p-3.5 text-left transition-colors hover:border-blue-500 hover:bg-blue-50/40 dark:border-slate-800 dark:hover:border-blue-500 dark:hover:bg-blue-950/30"
                >
                  <div>
                    <p className="text-sm font-semibold text-slate-900 dark:text-white">
                      {preset.name}
                    </p>
                    <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                      {preset.description}
                    </p>
                  </div>
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="flex justify-end border-t border-slate-200 bg-slate-50 px-6 py-3.5 dark:border-slate-800 dark:bg-slate-950/50">
          <button
            type="button"
            onClick={onClose}
            className="min-h-10 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-100 whitespace-nowrap shrink-0 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
          >
            Đóng
          </button>
        </div>
      </div>
    </div>
  );
};

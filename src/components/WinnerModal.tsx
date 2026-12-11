import React, { useEffect } from 'react';
import { RotateCw, Trash2, X } from 'lucide-react';
import { getContrastTextColor } from '../types/wheel';

interface WinnerModalProps {
  winner: { name: string; color: string; index: number } | null;
  autoRemoved: boolean;
  remainingCount: number;
  onClose: () => void;
  onRemoveWinner: () => void;
  onSpinAgain: () => void;
}

export const WinnerModal: React.FC<WinnerModalProps> = ({
  winner,
  autoRemoved,
  remainingCount,
  onClose,
  onRemoveWinner,
  onSpinAgain,
}) => {
  useEffect(() => {
    if (!winner) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [winner, onClose]);

  if (!winner) return null;

  const headerTextColor = getContrastTextColor(winner.color);

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="winner-modal-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl dark:border-slate-800 dark:bg-slate-900"
        onClick={(e) => e.stopPropagation()}
      >
        <div
          className="flex items-center justify-between px-6 py-4"
          style={{ backgroundColor: winner.color, color: headerTextColor }}
        >
          <span className="font-display text-sm font-semibold">
            Học sinh được chọn
          </span>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng thông báo"
            className="flex h-8 w-8 items-center justify-center rounded-lg transition-opacity hover:opacity-80 focus-visible:outline-2 focus-visible:outline-current"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="px-6 py-8 text-center">
          <h2
            id="winner-modal-title"
            className="font-display text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white sm:text-4xl"
            style={{ textWrap: 'balance' }}
          >
            {winner.name}
          </h2>
          <p className="mt-3 text-sm text-slate-500 dark:text-slate-400">
            {autoRemoved
              ? `Đã tự động ẩn khỏi vòng quay · Còn ${remainingCount} học sinh`
              : `Đang có ${remainingCount} học sinh trên vòng quay`}
          </p>
        </div>

        <div className="flex flex-wrap items-center justify-end gap-3 border-t border-slate-200 bg-slate-50 px-6 py-4 dark:border-slate-800 dark:bg-slate-950/50">
          <button
            type="button"
            onClick={onClose}
            className="min-h-10 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-100 whitespace-nowrap shrink-0 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
          >
            Đóng
          </button>

          {!autoRemoved && (
            <button
              type="button"
              onClick={onRemoveWinner}
              className="inline-flex min-h-10 items-center gap-2 rounded-lg border border-red-200 bg-red-50 px-4 py-2 text-sm font-medium text-red-700 transition-colors hover:bg-red-100 whitespace-nowrap shrink-0 dark:border-red-900/60 dark:bg-red-950/50 dark:text-red-300 dark:hover:bg-red-900/50"
            >
              <Trash2 className="h-4 w-4" />
              <span>Ẩn tên này</span>
            </button>
          )}

          {remainingCount > 0 && (
            <button
              type="button"
              onClick={onSpinAgain}
              className="inline-flex min-h-10 items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-blue-700 whitespace-nowrap shrink-0"
            >
              <RotateCw className="h-4 w-4" />
              <span>Quay tiếp</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowDownAZ,
  Check,
  Copy,
  Maximize2,
  Minimize2,
  Moon,
  Pencil,
  Plus,
  RotateCcw,
  Shuffle,
  Sun,
  Trash2,
  Upload,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { ClassTemplatesModal } from './components/ClassTemplatesModal';
import { ConfettiOverlay } from './components/ConfettiOverlay';
import { SettingsModal } from './components/SettingsModal';
import { SpinResult, WheelCanvas } from './components/WheelCanvas';
import { WinnerModal } from './components/WinnerModal';
import {
  ClassPreset,
  DEFAULT_SETTINGS,
  DEFAULT_STUDENTS,
  SavedClassList,
  WHEEL_PALETTES,
  WheelSettings,
  WinnerRecord,
} from './types/wheel';
import { soundEngine } from './utils/soundEngine';

const STORAGE_KEYS = {
  RAW_TEXT: 'vongquay_raw_text_v1',
  SETTINGS: 'vongquay_settings_v1',
  HISTORY: 'vongquay_history_v1',
  SAVED_LISTS: 'vongquay_saved_lists_v1',
  ACTIVE_CLASS_ID: 'vongquay_active_class_id_v1',
  THEME: 'vongquay_theme_v1',
};

function safeLoadJSON<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export default function App() {
  const [savedLists, setSavedLists] = useState<SavedClassList[]>(() => {
    const existing = safeLoadJSON<SavedClassList[] | null>(
      STORAGE_KEYS.SAVED_LISTS,
      null
    );
    if (existing !== null) {
      return existing;
    }
    let initialText = DEFAULT_STUDENTS.join('\n');
    try {
      const savedRaw = localStorage.getItem(STORAGE_KEYS.RAW_TEXT);
      if (savedRaw !== null) initialText = savedRaw;
    } catch {
      // ignore
    }
    return [
      {
        id: 'default-class-1',
        name: 'Lớp mẫu (6A1)',
        rawText: initialText,
        updatedAt: Date.now(),
      },
    ];
  });

  const [activeClassId, setActiveClassId] = useState<string | null>(() => {
    try {
      const storedId = localStorage.getItem(STORAGE_KEYS.ACTIVE_CLASS_ID);
      const existing = safeLoadJSON<SavedClassList[] | null>(
        STORAGE_KEYS.SAVED_LISTS,
        null
      );
      if (existing === null) {
        return 'default-class-1';
      }
      if (storedId && existing.some((c) => c.id === storedId)) {
        return storedId;
      }
      return existing.length > 0 ? existing[0].id : null;
    } catch {
      return 'default-class-1';
    }
  });

  const [rawText, setRawText] = useState<string>(() => {
    try {
      const existing = safeLoadJSON<SavedClassList[] | null>(
        STORAGE_KEYS.SAVED_LISTS,
        null
      );
      const storedId = localStorage.getItem(STORAGE_KEYS.ACTIVE_CLASS_ID);
      if (existing && existing.length > 0) {
        const matched =
          existing.find((c) => c.id === storedId) || existing[0];
        if (matched) return matched.rawText;
      }
      const saved = localStorage.getItem(STORAGE_KEYS.RAW_TEXT);
      return saved !== null ? saved : DEFAULT_STUDENTS.join('\n');
    } catch {
      return DEFAULT_STUDENTS.join('\n');
    }
  });

  const [previousRawText, setPreviousRawText] = useState<string | null>(null);

  const [settings, setSettings] = useState<WheelSettings>(() => ({
    ...DEFAULT_SETTINGS,
    ...safeLoadJSON<Partial<WheelSettings>>(STORAGE_KEYS.SETTINGS, {}),
  }));

  const [history, setHistory] = useState<WinnerRecord[]>(() =>
    safeLoadJSON<WinnerRecord[]>(STORAGE_KEYS.HISTORY, [])
  );

  const [isDark, setIsDark] = useState<boolean>(() => {
    try {
      return localStorage.getItem(STORAGE_KEYS.THEME) === 'dark';
    } catch {
      return false;
    }
  });

  const [activeDeckTab, setActiveDeckTab] = useState<'entries' | 'results'>('entries');
  const [isSpinning, setIsSpinning] = useState<boolean>(false);
  const [spinRequestCounter, setSpinRequestCounter] = useState<number>(0);

  const [activeWinner, setActiveWinner] = useState<{
    name: string;
    color: string;
    index: number;
  } | null>(null);
  const [winnerAutoRemoved, setWinnerAutoRemoved] = useState<boolean>(false);
  const [showConfetti, setShowConfetti] = useState<boolean>(false);

  const [settingsOpen, setSettingsOpen] = useState<boolean>(false);
  const [templatesOpen, setTemplatesOpen] = useState<boolean>(false);
  const [isTheaterMode, setIsTheaterMode] = useState<boolean>(false);
  const [copiedNotice, setCopiedNotice] = useState<boolean>(false);

  const [classFormMode, setClassFormMode] = useState<'none' | 'create' | 'rename' | 'delete'>('none');
  const [classNameInput, setClassNameInput] = useState<string>('');
  const [copyCurrentOnCreate, setCopyCurrentOnCreate] = useState<boolean>(false);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const stageRef = useRef<HTMLDivElement | null>(null);

  // Sync dark mode class on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (isDark) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      localStorage.setItem(STORAGE_KEYS.THEME, isDark ? 'dark' : 'light');
    } catch {
      // ignore storage errors
    }
  }, [isDark]);

  // Persist app state
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.RAW_TEXT, rawText);
    } catch {
      // ignore
    }
  }, [rawText]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify(settings));
    } catch {
      // ignore
    }
  }, [settings]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.HISTORY, JSON.stringify(history));
    } catch {
      // ignore
    }
  }, [history]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.SAVED_LISTS, JSON.stringify(savedLists));
    } catch {
      // ignore
    }
  }, [savedLists]);

  useEffect(() => {
    try {
      if (activeClassId) {
        localStorage.setItem(STORAGE_KEYS.ACTIVE_CLASS_ID, activeClassId);
      } else {
        localStorage.removeItem(STORAGE_KEYS.ACTIVE_CLASS_ID);
      }
    } catch {
      // ignore
    }
  }, [activeClassId]);

  // Automatically save changes to the currently selected class
  useEffect(() => {
    if (!activeClassId) return;
    setSavedLists((prev) => {
      const target = prev.find((c) => c.id === activeClassId);
      if (!target || target.rawText === rawText) return prev;
      return prev.map((c) =>
        c.id === activeClassId
          ? { ...c, rawText, updatedAt: Date.now() }
          : c
      );
    });
  }, [rawText, activeClassId]);

  const entries = useMemo(() => {
    return rawText
      .split('\n')
      .map((line) => line.trim())
      .filter((line) => line.length > 0);
  }, [rawText]);

  const hasDuplicates = useMemo(() => {
    const seen = new Set<string>();
    for (const item of entries) {
      const key = item.toLowerCase();
      if (seen.has(key)) return true;
      seen.add(key);
    }
    return false;
  }, [entries]);

  const currentPalette = useMemo(() => {
    return (
      WHEEL_PALETTES.find((p) => p.id === settings.paletteId) || WHEEL_PALETTES[0]
    );
  }, [settings.paletteId]);

  const activeClass = useMemo(() => {
    if (!activeClassId) return null;
    return savedLists.find((c) => c.id === activeClassId) || null;
  }, [savedLists, activeClassId]);

  const requestSpin = useCallback(() => {
    if (isSpinning || entries.length === 0) return;
    soundEngine.unlock();
    setActiveWinner(null);
    setShowConfetti(false);
    setSpinRequestCounter((c) => c + 1);
  }, [isSpinning, entries.length]);

  // Global Spacebar shortcut when not typing in inputs/textarea or modals
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Space') {
        const tag = (e.target as HTMLElement)?.tagName;
        if (
          tag === 'TEXTAREA' ||
          tag === 'INPUT' ||
          tag === 'BUTTON' ||
          settingsOpen ||
          templatesOpen ||
          activeWinner
        ) {
          return;
        }
        e.preventDefault();
        requestSpin();
      } else if (e.key === 'Escape' && isTheaterMode && !activeWinner) {
        setIsTheaterMode(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [requestSpin, settingsOpen, templatesOpen, activeWinner, isTheaterMode]);

  const handleSpinStart = useCallback(() => {
    setIsSpinning(true);
    setShowConfetti(false);
  }, []);

  const removeEntryAtIndex = useCallback(
    (indexToRemove: number) => {
      const next = entries.filter((_, idx) => idx !== indexToRemove);
      setRawText(next.join('\n'));
    },
    [entries]
  );

  const handleSpinEnd = useCallback(
    (result: SpinResult) => {
      setIsSpinning(false);

      if (settings.soundEnabled) {
        soundEngine.playWin(settings.winSound, settings.volume);
        if (settings.speakWinner) {
          setTimeout(() => {
            soundEngine.speakName(result.name);
          }, 420);
        }
      }

      if (settings.showConfetti) {
        setShowConfetti(true);
      }

      const removedAutomatically = settings.autoRemoveWinner;
      if (removedAutomatically) {
        removeEntryAtIndex(result.index);
      }

      const record: WinnerRecord = {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        name: result.name,
        color: result.color,
        timestamp: Date.now(),
        removedFromWheel: removedAutomatically,
      };

      setHistory((prev) => [record, ...prev]);
      setWinnerAutoRemoved(removedAutomatically);
      setActiveWinner(result);
    },
    [settings, removeEntryAtIndex]
  );

  const handleManualRemoveWinner = () => {
    if (!activeWinner) return;
    removeEntryAtIndex(activeWinner.index);
    setHistory((prev) =>
      prev.map((item, idx) =>
        idx === 0 && item.name === activeWinner.name
          ? { ...item, removedFromWheel: true }
          : item
      )
    );
    setActiveWinner(null);
    setShowConfetti(false);
  };

  const handleSpinAgain = () => {
    setActiveWinner(null);
    setShowConfetti(false);
    setTimeout(() => {
      requestSpin();
    }, 60);
  };

  const handleShuffle = () => {
    if (entries.length < 2 || isSpinning) return;
    const copy = [...entries];
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    setRawText(copy.join('\n'));
  };

  const handleSortAZ = () => {
    if (entries.length < 2 || isSpinning) return;
    const sorted = [...entries].sort((a, b) =>
      a.localeCompare(b, 'vi', { sensitivity: 'base' })
    );
    setRawText(sorted.join('\n'));
  };

  const handleDeduplicate = () => {
    const seen = new Set<string>();
    const unique: string[] = [];
    for (const item of entries) {
      const key = item.toLowerCase();
      if (!seen.has(key)) {
        seen.add(key);
        unique.push(item);
      }
    }
    setRawText(unique.join('\n'));
  };

  const handleClearAll = () => {
    if (isSpinning || entries.length === 0) return;
    setPreviousRawText(rawText);
    setRawText('');
  };

  const handleUndoClear = () => {
    if (previousRawText !== null) {
      setRawText(previousRawText);
      setPreviousRawText(null);
    }
  };

  const handleFileImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const content = typeof reader.result === 'string' ? reader.result : '';
      const parsed = content
        .split(/\r?\n/)
        .map((line) => line.split(',')[0].replace(/^"|"$/g, '').trim())
        .filter(Boolean);
      if (parsed.length > 0) {
        setPreviousRawText(rawText);
        setRawText(parsed.join('\n'));
        setActiveDeckTab('entries');
      }
    };
    reader.readAsText(file, 'UTF-8');
    e.target.value = '';
  };

  const handleRestoreStudent = (recordId: string, name: string) => {
    setRawText((prev) => (prev.trim() ? `${prev.trim()}\n${name}` : name));
    setHistory((prev) =>
      prev.map((item) =>
        item.id === recordId ? { ...item, removedFromWheel: false } : item
      )
    );
  };

  const handleRestoreAllRemoved = () => {
    const removedNames = history
      .filter((item) => item.removedFromWheel)
      .map((item) => item.name);
    if (removedNames.length === 0) return;
    setRawText((prev) => {
      const current = prev.trim();
      const restored = removedNames.join('\n');
      return current ? `${current}\n${restored}` : restored;
    });
    setHistory((prev) =>
      prev.map((item) => ({ ...item, removedFromWheel: false }))
    );
  };

  const handleCopyHistory = async () => {
    if (history.length === 0) return;
    const text = history
      .slice()
      .reverse()
      .map((item, idx) => `${idx + 1}. ${item.name}`)
      .join('\n');
    try {
      await navigator.clipboard.writeText(text);
      setCopiedNotice(true);
      setTimeout(() => setCopiedNotice(false), 2000);
    } catch {
      // ignore clipboard errors
    }
  };

  const handleToggleFullscreen = () => {
    const next = !isTheaterMode;
    setIsTheaterMode(next);
    if (next && stageRef.current?.requestFullscreen) {
      stageRef.current.requestFullscreen().catch(() => {
        // Fallback smoothly to theater mode inside iframe
      });
    } else if (!next && document.fullscreenElement) {
      document.exitFullscreen().catch(() => {
        // ignore
      });
    }
  };

  useEffect(() => {
    const onFsChange = () => {
      if (!document.fullscreenElement && isTheaterMode) {
        // Keep theater mode toggle synced only if user pressed browser Esc from native fullscreen
        setIsTheaterMode(false);
      }
    };
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, [isTheaterMode]);

  const handleCreateClass = (name: string, initialText: string) => {
    const newEntry: SavedClassList = {
      id: `class-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      name,
      rawText: initialText,
      updatedAt: Date.now(),
    };
    setSavedLists((prev) => [newEntry, ...prev]);
    setActiveClassId(newEntry.id);
    setRawText(initialText);
    setSettings((prev) => ({ ...prev, wheelTitle: name }));
    setPreviousRawText(null);
  };

  const handleSaveCurrentList = (name: string) => {
    handleCreateClass(name, rawText);
  };

  const handleSelectClass = (classId: string) => {
    if (isSpinning) return;
    const found = savedLists.find((c) => c.id === classId);
    if (!found) return;
    setActiveClassId(found.id);
    setRawText(found.rawText);
    setSettings((prev) => ({ ...prev, wheelTitle: found.name }));
    setPreviousRawText(null);
    setClassFormMode('none');
  };

  const handleLoadSavedList = (list: SavedClassList) => {
    handleSelectClass(list.id);
  };

  const handleRenameActiveClass = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = classNameInput.trim();
    if (!trimmed || !activeClassId) return;
    setSavedLists((prev) =>
      prev.map((c) =>
        c.id === activeClassId
          ? { ...c, name: trimmed, updatedAt: Date.now() }
          : c
      )
    );
    setSettings((prev) => ({ ...prev, wheelTitle: trimmed }));
    setClassFormMode('none');
    setClassNameInput('');
  };

  const handleCreateInlineClass = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = classNameInput.trim();
    if (!trimmed) return;
    const initialContent = copyCurrentOnCreate ? rawText : '';
    handleCreateClass(trimmed, initialContent);
    setClassFormMode('none');
    setClassNameInput('');
    setActiveDeckTab('entries');
  };

  const handleDeleteSavedList = (id: string) => {
    const remaining = savedLists.filter((item) => item.id !== id);
    setSavedLists(remaining);
    if (activeClassId === id) {
      if (remaining.length > 0) {
        const nextClass = remaining[0];
        setActiveClassId(nextClass.id);
        setRawText(nextClass.rawText);
        setSettings((prev) => ({ ...prev, wheelTitle: nextClass.name }));
      } else {
        setActiveClassId(null);
        setSettings((prev) => ({
          ...prev,
          wheelTitle: DEFAULT_SETTINGS.wheelTitle,
        }));
      }
      setPreviousRawText(null);
    }
    setClassFormMode('none');
  };

  const handleApplyPreset = (preset: ClassPreset) => {
    setPreviousRawText(rawText);
    setRawText(preset.entries.join('\n'));
    if (!activeClass) {
      setSettings((prev) => ({ ...prev, wheelTitle: preset.name }));
    }
  };

  const toggleSound = () => {
    soundEngine.unlock();
    setSettings((prev) => ({ ...prev, soundEnabled: !prev.soundEnabled }));
  };

  const hasRemovedHistory = history.some((item) => item.removedFromWheel);

  return (
    <div
      id="top"
      ref={stageRef}
      className="min-h-screen bg-slate-50 text-slate-900 transition-colors duration-150 dark:bg-slate-950 dark:text-slate-100"
    >
      {/* Top Navigation Bar - Strict 3-Zone Contract */}
      {!isTheaterMode && (
        <header className="border-b border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
          <div className="mx-auto flex max-w-[1440px] items-center justify-between gap-4 px-4 py-3.5 sm:gap-8 sm:px-6">
            {/* Zone 1: Single-line Brand Title */}
            <a
              href="#top"
              className="font-display text-lg font-extrabold tracking-tight text-slate-900 whitespace-nowrap shrink-0 dark:text-white"
            >
              Vòng Quay Lớp Học
            </a>

            {/* Zone 2: Clean single-line utility links */}
            <nav
              aria-label="Công cụ chính"
              className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600 dark:text-slate-300"
            >
              <button
                type="button"
                onClick={() => setTemplatesOpen(true)}
                className="hover:text-slate-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 dark:hover:text-white"
              >
                Lớp học mẫu
              </button>
              <button
                type="button"
                onClick={() => setSettingsOpen(true)}
                className="hover:text-slate-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 dark:hover:text-white"
              >
                Tùy chỉnh
              </button>
              <button
                type="button"
                onClick={toggleSound}
                className="inline-flex items-center gap-1.5 hover:text-slate-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 dark:hover:text-white"
              >
                {settings.soundEnabled ? (
                  <Volume2 className="h-4 w-4 text-blue-600 dark:text-blue-400" />
                ) : (
                  <VolumeX className="h-4 w-4 text-slate-400" />
                )}
                <span>{settings.soundEnabled ? 'Âm thanh: Bật' : 'Âm thanh: Tắt'}</span>
              </button>
              <button
                type="button"
                onClick={() => setIsDark((d) => !d)}
                className="inline-flex items-center gap-1.5 hover:text-slate-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 dark:hover:text-white"
              >
                {isDark ? (
                  <Sun className="h-4 w-4 text-amber-400" />
                ) : (
                  <Moon className="h-4 w-4 text-slate-500" />
                )}
                <span>{isDark ? 'Chế độ Sáng' : 'Chế độ Tối'}</span>
              </button>
            </nav>

            {/* Zone 3: Single Primary Action */}
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={requestSpin}
                disabled={isSpinning || entries.length === 0}
                className="min-h-10 rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50 whitespace-nowrap shrink-0"
              >
                {isSpinning ? 'Đang quay...' : 'Quay ngay'}
              </button>
            </div>
          </div>

          {/* Mobile secondary action strip (keeps header single-row on desktop, accessible on phone) */}
          <div className="flex items-center justify-between gap-2 overflow-x-auto border-t border-slate-100 px-4 py-2 md:hidden dark:border-slate-800">
            <button
              type="button"
              onClick={() => setTemplatesOpen(true)}
              className="min-h-9 rounded-md px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100 whitespace-nowrap shrink-0 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              Lớp mẫu
            </button>
            <button
              type="button"
              onClick={() => setSettingsOpen(true)}
              className="min-h-9 rounded-md px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100 whitespace-nowrap shrink-0 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              Tùy chỉnh
            </button>
            <button
              type="button"
              onClick={toggleSound}
              className="inline-flex min-h-9 items-center gap-1 rounded-md px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100 whitespace-nowrap shrink-0 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              {settings.soundEnabled ? (
                <Volume2 className="h-3.5 w-3.5 text-blue-600 dark:text-blue-400" />
              ) : (
                <VolumeX className="h-3.5 w-3.5 text-slate-400" />
              )}
              <span>{settings.soundEnabled ? 'Có tiếng' : 'Im lặng'}</span>
            </button>
            <button
              type="button"
              onClick={() => setIsDark((d) => !d)}
              className="inline-flex min-h-9 items-center gap-1 rounded-md px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100 whitespace-nowrap shrink-0 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              {isDark ? <Sun className="h-3.5 w-3.5" /> : <Moon className="h-3.5 w-3.5" />}
              <span>{isDark ? 'Sáng' : 'Tối'}</span>
            </button>
          </div>
        </header>
      )}

      {/* Main Two-Zone Workspace */}
      <main
        className={`mx-auto w-full ${
          isTheaterMode
            ? 'flex min-h-screen flex-col justify-between p-4 sm:p-6'
            : 'max-w-[1440px] px-4 py-6 sm:px-6 lg:py-8'
        }`}
      >
        <div
          className={
            isTheaterMode
              ? 'flex flex-1 flex-col items-center justify-center'
              : 'grid grid-cols-1 items-start gap-8 lg:grid-cols-[minmax(0,1fr)_400px] xl:grid-cols-[minmax(0,1fr)_430px]'
          }
        >
          {/* Left Stage: Interactive Wheel */}
          <section
            aria-label="Khu vực vòng quay"
            className={`flex flex-col items-center ${
              isTheaterMode ? 'w-full max-w-4xl' : 'w-full'
            }`}
          >
            {/* Stage Header Bar */}
            <div className="mb-4 flex w-full items-center justify-between gap-4">
              <div className="min-w-0">
                <h1 className="font-display truncate text-xl font-bold text-slate-900 sm:text-2xl dark:text-white">
                  {settings.wheelTitle || 'Vòng quay gọi tên lớp học'}
                </h1>
                <p className="mt-0.5 text-xs text-slate-500 tabular-nums sm:text-sm dark:text-slate-400">
                  <span>{entries.length} học sinh</span>
                  <span aria-hidden="true" className="mx-2">
                    ·
                  </span>
                  <span>Thời gian quay {settings.spinDuration}s</span>
                  <span aria-hidden="true" className="mx-2">
                    ·
                  </span>
                  <span>
                    {settings.soundEnabled ? 'Âm thanh đang bật' : 'Đang tắt tiếng'}
                  </span>
                </p>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                {isTheaterMode && (
                  <>
                    <button
                      type="button"
                      onClick={toggleSound}
                      aria-label={settings.soundEnabled ? 'Tắt âm thanh' : 'Bật âm thanh'}
                      className="inline-flex min-h-10 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100 whitespace-nowrap shrink-0 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
                    >
                      {settings.soundEnabled ? (
                        <Volume2 className="h-4 w-4 text-blue-600 dark:text-blue-400" />
                      ) : (
                        <VolumeX className="h-4 w-4 text-slate-400" />
                      )}
                      <span>{settings.soundEnabled ? 'Âm thanh' : 'Đã tắt'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={requestSpin}
                      disabled={isSpinning || entries.length === 0}
                      className="min-h-10 rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-blue-700 disabled:opacity-50 whitespace-nowrap shrink-0"
                    >
                      {isSpinning ? 'Đang quay...' : 'Quay ngay'}
                    </button>
                  </>
                )}
                <button
                  type="button"
                  onClick={handleToggleFullscreen}
                  className="inline-flex min-h-10 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-100 whitespace-nowrap shrink-0 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
                >
                  {isTheaterMode ? (
                    <>
                      <Minimize2 className="h-4 w-4" />
                      <span>Thu gọn</span>
                    </>
                  ) : (
                    <>
                      <Maximize2 className="h-4 w-4" />
                      <span className="hidden sm:inline">Trình chiếu</span>
                    </>
                  )}
                </button>
              </div>
            </div>

            <WheelCanvas
              entries={entries}
              paletteColors={currentPalette.colors}
              settings={settings}
              isSpinning={isSpinning}
              spinRequestCounter={spinRequestCounter}
              onSpinStart={handleSpinStart}
              onSpinEnd={handleSpinEnd}
            />
          </section>

          {/* Right Deck: Saved Class Switcher, Student List & Result History */}
          {!isTheaterMode && (
            <aside
              aria-label="Bảng quản lý danh sách và kết quả"
              className="flex flex-col rounded-2xl border border-slate-200 bg-white shadow-xs dark:border-slate-800 dark:bg-slate-900"
            >
              {/* Saved Class Management Bar */}
              <div className="border-b border-slate-200 p-3.5 dark:border-slate-800">
                <div className="mb-1.5 flex items-center justify-between">
                  <label
                    htmlFor="active-class-select"
                    className="text-xs font-semibold text-slate-500 dark:text-slate-400"
                  >
                    Lớp đang lưu ({savedLists.length})
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      setClassFormMode(classFormMode === 'create' ? 'none' : 'create');
                      setClassNameInput('');
                      setCopyCurrentOnCreate(activeClass === null);
                    }}
                    disabled={isSpinning}
                    className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-semibold text-blue-600 transition-colors hover:bg-blue-50 disabled:opacity-45 whitespace-nowrap shrink-0 dark:text-blue-400 dark:hover:bg-blue-950/40"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    <span>Thêm lớp</span>
                  </button>
                </div>

                <div className="flex items-center gap-1.5">
                  <select
                    id="active-class-select"
                    value={activeClassId ?? ''}
                    disabled={isSpinning || savedLists.length === 0}
                    onChange={(e) => {
                      if (e.target.value) handleSelectClass(e.target.value);
                    }}
                    className="min-h-10 flex-1 truncate rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-sm font-semibold text-slate-900 focus:border-blue-600 focus:bg-white focus:outline-none disabled:opacity-55 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                  >
                    {savedLists.length === 0 ? (
                      <option value="">Chưa có lớp nào được lưu</option>
                    ) : (
                      savedLists.map((cls) => {
                        const clsCount = cls.rawText
                          .split('\n')
                          .map((s) => s.trim())
                          .filter(Boolean).length;
                        return (
                          <option key={cls.id} value={cls.id}>
                            {cls.name} ({clsCount} HS)
                          </option>
                        );
                      })
                    )}
                  </select>

                  {activeClass && (
                    <>
                      <button
                        type="button"
                        onClick={() => {
                          setClassFormMode(classFormMode === 'rename' ? 'none' : 'rename');
                          setClassNameInput(activeClass.name);
                        }}
                        disabled={isSpinning}
                        title="Đổi tên lớp"
                        aria-label="Đổi tên lớp đang chọn"
                        className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900 disabled:opacity-45 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700 dark:hover:text-white"
                      >
                        <Pencil className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setClassFormMode(classFormMode === 'delete' ? 'none' : 'delete')
                        }
                        disabled={isSpinning}
                        title="Xóa lớp này"
                        aria-label="Xóa lớp đang chọn"
                        className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-500 transition-colors hover:border-red-200 hover:bg-red-50 hover:text-red-600 disabled:opacity-45 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-400 dark:hover:border-red-900/50 dark:hover:bg-red-950/40 dark:hover:text-red-400"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </>
                  )}
                </div>

                {/* Inline Add / Rename / Delete Forms */}
                {classFormMode === 'create' && (
                  <form
                    onSubmit={handleCreateInlineClass}
                    className="mt-3 rounded-xl border border-slate-200 bg-slate-50 p-3 dark:border-slate-700 dark:bg-slate-950/70"
                  >
                    <label
                      htmlFor="inline-new-class-input"
                      className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300"
                    >
                      Tạo lớp mới (lưu cố định cho tới khi xóa)
                    </label>
                    <div className="flex items-center gap-2">
                      <input
                        id="inline-new-class-input"
                        type="text"
                        autoFocus
                        value={classNameInput}
                        onChange={(e) => setClassNameInput(e.target.value)}
                        placeholder="Ví dụ: Lớp 7A2"
                        className="min-h-9 flex-1 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm text-slate-900 focus:border-blue-600 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                      />
                      <button
                        type="submit"
                        disabled={!classNameInput.trim()}
                        className="min-h-9 rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-blue-700 disabled:opacity-50 whitespace-nowrap shrink-0"
                      >
                        Lưu lớp
                      </button>
                      <button
                        type="button"
                        onClick={() => setClassFormMode('none')}
                        aria-label="Hủy tạo lớp"
                        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-200 dark:text-slate-400 dark:hover:bg-slate-800"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    </div>
                    <label className="mt-2.5 flex cursor-pointer items-center gap-2 text-xs text-slate-600 dark:text-slate-400">
                      <input
                        type="checkbox"
                        checked={copyCurrentOnCreate}
                        onChange={(e) => setCopyCurrentOnCreate(e.target.checked)}
                        className="rounded border-slate-300 accent-blue-600"
                      />
                      <span>Sao chép danh sách hiện tại sang lớp mới</span>
                    </label>
                  </form>
                )}

                {classFormMode === 'rename' && activeClass && (
                  <form
                    onSubmit={handleRenameActiveClass}
                    className="mt-3 flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 p-2.5 dark:border-slate-700 dark:bg-slate-950/70"
                  >
                    <input
                      type="text"
                      autoFocus
                      value={classNameInput}
                      onChange={(e) => setClassNameInput(e.target.value)}
                      placeholder="Tên lớp mới"
                      className="min-h-9 flex-1 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm text-slate-900 focus:border-blue-600 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                    />
                    <button
                      type="submit"
                      disabled={!classNameInput.trim()}
                      aria-label="Lưu tên mới"
                      className="inline-flex min-h-9 items-center gap-1 rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-blue-700 disabled:opacity-50 whitespace-nowrap shrink-0"
                    >
                      <Check className="h-3.5 w-3.5" />
                      <span>Lưu</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setClassFormMode('none')}
                      aria-label="Hủy đổi tên"
                      className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-200 dark:text-slate-400 dark:hover:bg-slate-800"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </form>
                )}

                {classFormMode === 'delete' && activeClass && (
                  <div className="mt-3 flex items-center justify-between gap-2 rounded-xl border border-red-200 bg-red-50 px-3 py-2.5 dark:border-red-900/60 dark:bg-red-950/40">
                    <span className="truncate text-xs font-medium text-red-800 dark:text-red-200">
                      Xóa vĩnh viễn “{activeClass.name}”?
                    </span>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => handleDeleteSavedList(activeClass.id)}
                        className="min-h-8 rounded-md bg-red-600 px-2.5 py-1 text-xs font-semibold text-white hover:bg-red-700 whitespace-nowrap shrink-0"
                      >
                        Xóa lớp
                      </button>
                      <button
                        type="button"
                        onClick={() => setClassFormMode('none')}
                        className="min-h-8 rounded-md border border-red-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100 whitespace-nowrap shrink-0 dark:border-red-900 dark:bg-slate-900 dark:text-slate-200"
                      >
                        Hủy
                      </button>
                    </div>
                  </div>
                )}
              </div>

              {/* Deck Segmented Tabs */}
              <div className="flex items-center justify-between gap-2 border-b border-slate-200 p-3 dark:border-slate-800">
                <div className="grid w-full grid-cols-2 gap-1 rounded-xl bg-slate-100 p-1 dark:bg-slate-800">
                  <button
                    type="button"
                    onClick={() => setActiveDeckTab('entries')}
                    className={`min-h-10 rounded-lg px-3 py-1.5 text-sm font-semibold transition-colors whitespace-nowrap shrink-0 tabular-nums ${
                      activeDeckTab === 'entries'
                        ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-900 dark:text-white'
                        : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white'
                    }`}
                  >
                    Danh sách ({entries.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveDeckTab('results')}
                    className={`min-h-10 rounded-lg px-3 py-1.5 text-sm font-semibold transition-colors whitespace-nowrap shrink-0 tabular-nums ${
                      activeDeckTab === 'results'
                        ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-900 dark:text-white'
                        : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white'
                    }`}
                  >
                    Kết quả ({history.length})
                  </button>
                </div>
              </div>

              {activeDeckTab === 'entries' ? (
                <div className="flex flex-col p-4">
                  {/* List Action Toolbar */}
                  <div className="mb-3 flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={handleShuffle}
                      disabled={entries.length < 2 || isSpinning}
                      className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-100 disabled:opacity-45 whitespace-nowrap shrink-0 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
                    >
                      <Shuffle className="h-3.5 w-3.5" />
                      <span>Xáo trộn</span>
                    </button>

                    <button
                      type="button"
                      onClick={handleSortAZ}
                      disabled={entries.length < 2 || isSpinning}
                      className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-100 disabled:opacity-45 whitespace-nowrap shrink-0 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
                    >
                      <ArrowDownAZ className="h-3.5 w-3.5" />
                      <span>Sắp xếp A–Z</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      disabled={isSpinning}
                      className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-100 disabled:opacity-45 whitespace-nowrap shrink-0 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
                    >
                      <Upload className="h-3.5 w-3.5" />
                      <span>Nhập tệp</span>
                    </button>
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept=".txt,.csv"
                      onChange={handleFileImport}
                      className="hidden"
                    />

                    {entries.length > 0 ? (
                      <button
                        type="button"
                        onClick={handleClearAll}
                        disabled={isSpinning}
                        className="ml-auto inline-flex min-h-9 items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium text-red-600 transition-colors hover:bg-red-50 disabled:opacity-45 whitespace-nowrap shrink-0 dark:text-red-400 dark:hover:bg-red-950/40"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        <span>Xóa hết</span>
                      </button>
                    ) : (
                      previousRawText && (
                        <button
                          type="button"
                          onClick={handleUndoClear}
                          className="ml-auto inline-flex min-h-9 items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium text-blue-600 transition-colors hover:bg-blue-50 whitespace-nowrap shrink-0 dark:text-blue-400 dark:hover:bg-blue-950/40"
                        >
                          <RotateCcw className="h-3.5 w-3.5" />
                          <span>Hoàn tác</span>
                        </button>
                      )
                    )}
                  </div>

                  {/* Student Names Textarea */}
                  <label htmlFor="student-names-input" className="sr-only">
                    Danh sách tên học sinh, mỗi dòng một tên
                  </label>
                  <textarea
                    id="student-names-input"
                    value={rawText}
                    onChange={(e) => setRawText(e.target.value)}
                    disabled={isSpinning}
                    rows={15}
                    placeholder={'Nhập hoặc dán danh sách học sinh từ Excel/Word...\nMỗi học sinh một dòng:\nNguyễn Minh Anh\nTrần Quốc Bảo\nLê Ngọc Diệp'}
                    className="h-[380px] w-full resize-y rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-[15px] leading-relaxed text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:bg-white focus:outline-none disabled:opacity-60 lg:h-[430px] dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:bg-slate-950"
                  />

                  <div className="mt-3 flex items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
                    <span className="truncate">
                      {activeClass
                        ? `Tự động lưu vào "${activeClass.name}"`
                        : 'Chưa gắn vào lớp nào · Nhấn Thêm lớp để lưu lâu dài'}
                    </span>
                    {hasDuplicates && (
                      <button
                        type="button"
                        onClick={handleDeduplicate}
                        className="font-medium text-blue-600 hover:underline whitespace-nowrap shrink-0 dark:text-blue-400"
                      >
                        Xóa tên trùng
                      </button>
                    )}
                  </div>
                </div>
              ) : (
                <div className="flex flex-col p-4">
                  {/* Results Toolbar */}
                  <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={handleCopyHistory}
                        disabled={history.length === 0}
                        className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-100 disabled:opacity-45 whitespace-nowrap shrink-0 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
                      >
                        <Copy className="h-3.5 w-3.5" />
                        <span>{copiedNotice ? 'Đã sao chép' : 'Sao chép'}</span>
                      </button>

                      {hasRemovedHistory && (
                        <button
                          type="button"
                          onClick={handleRestoreAllRemoved}
                          className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-100 whitespace-nowrap shrink-0 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
                        >
                          <RotateCcw className="h-3.5 w-3.5" />
                          <span>Khôi phục tất cả</span>
                        </button>
                      )}
                    </div>

                    {history.length > 0 && (
                      <button
                        type="button"
                        onClick={() => setHistory([])}
                        className="inline-flex min-h-9 items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium text-red-600 transition-colors hover:bg-red-50 whitespace-nowrap shrink-0 dark:text-red-400 dark:hover:bg-red-950/40"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        <span>Xóa lịch sử</span>
                      </button>
                    )}
                  </div>

                  {/* Results List */}
                  {history.length === 0 ? (
                    <div className="flex h-[380px] flex-col items-center justify-center rounded-xl border border-dashed border-slate-200 px-6 text-center lg:h-[430px] dark:border-slate-800">
                      <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
                        Chưa có học sinh nào được gọi
                      </p>
                      <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                        Kết quả sau mỗi lượt quay sẽ được ghi lại tại đây theo thứ tự thời gian.
                      </p>
                    </div>
                  ) : (
                    <ul className="h-[380px] divide-y divide-slate-100 overflow-y-auto rounded-xl border border-slate-200 lg:h-[430px] dark:divide-slate-800 dark:border-slate-800">
                      {history.map((item, idx) => {
                        const orderNumber = history.length - idx;
                        const timeStr = new Date(item.timestamp).toLocaleTimeString(
                          'vi-VN',
                          { hour: '2-digit', minute: '2-digit' }
                        );
                        return (
                          <li
                            key={item.id}
                            className="flex items-center justify-between gap-3 px-4 py-3"
                          >
                            <div className="flex min-w-0 items-center gap-3">
                              <span className="font-mono text-xs font-semibold tabular-nums text-slate-400 dark:text-slate-500">
                                #{String(orderNumber).padStart(2, '0')}
                              </span>
                              <div className="min-w-0">
                                <p className="truncate text-sm font-semibold text-slate-900 dark:text-white">
                                  {item.name}
                                </p>
                                <p className="text-xs text-slate-500 tabular-nums dark:text-slate-400">
                                  {timeStr}
                                  {item.removedFromWheel ? ' · Đã ẩn khỏi vòng' : ''}
                                </p>
                              </div>
                            </div>

                            {item.removedFromWheel && (
                              <button
                                type="button"
                                onClick={() => handleRestoreStudent(item.id, item.name)}
                                className="rounded-md px-2.5 py-1 text-xs font-medium text-blue-600 transition-colors hover:bg-blue-50 whitespace-nowrap shrink-0 dark:text-blue-400 dark:hover:bg-blue-950/40"
                              >
                                Thêm lại
                              </button>
                            )}
                          </li>
                        );
                      })}
                    </ul>
                  )}
                </div>
              )}
            </aside>
          )}
        </div>
      </main>

      {/* Celebratory Confetti & Modals */}
      <ConfettiOverlay active={showConfetti} colors={currentPalette.colors} />

      <WinnerModal
        winner={activeWinner}
        autoRemoved={winnerAutoRemoved}
        remainingCount={entries.length}
        onClose={() => {
          setActiveWinner(null);
          setShowConfetti(false);
        }}
        onRemoveWinner={handleManualRemoveWinner}
        onSpinAgain={handleSpinAgain}
      />

      <SettingsModal
        open={settingsOpen}
        settings={settings}
        onUpdate={setSettings}
        onClose={() => setSettingsOpen(false)}
      />

      <ClassTemplatesModal
        open={templatesOpen}
        savedLists={savedLists}
        activeClassId={activeClassId}
        currentCount={entries.length}
        onSaveCurrentList={handleSaveCurrentList}
        onLoadSavedList={handleLoadSavedList}
        onDeleteSavedList={handleDeleteSavedList}
        onApplyPreset={handleApplyPreset}
        onClose={() => setTemplatesOpen(false)}
      />
    </div>
  );
}

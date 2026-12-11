export type TickSoundType = 'wood' | 'marimba' | 'synth' | 'none';
export type WinSoundType = 'applause' | 'chime' | 'fanfare' | 'none';

export interface WheelPalette {
  id: string;
  name: string;
  colors: string[];
}

export interface WheelSettings {
  spinDuration: number; // seconds (2 - 15)
  paletteId: string;
  tickSound: TickSoundType;
  winSound: WinSoundType;
  soundEnabled: boolean;
  volume: number; // 0 - 1
  speakWinner: boolean;
  showConfetti: boolean;
  autoRemoveWinner: boolean;
  idleSpin: boolean;
  wheelTitle: string;
}

export interface WinnerRecord {
  id: string;
  name: string;
  color: string;
  timestamp: number;
  removedFromWheel: boolean;
}

export interface ClassPreset {
  id: string;
  name: string;
  description: string;
  entries: string[];
}

export interface SavedClassList {
  id: string;
  name: string;
  rawText: string;
  updatedAt: number;
}

export const WHEEL_PALETTES: WheelPalette[] = [
  {
    id: 'classic',
    name: 'Cổ điển (Wheel of Names)',
    colors: ['#3369E8', '#D50F25', '#EEB211', '#009925'],
  },
  {
    id: 'classroom',
    name: 'Lớp học tươi sáng',
    colors: ['#2563EB', '#059669', '#D97706', '#DC2626', '#7C3AED', '#0891B2'],
  },
  {
    id: 'pastel',
    name: 'Pastel dịu mắt',
    colors: ['#60A5FA', '#34D399', '#FBBF24', '#F87171', '#A78BFA', '#2DD4BF'],
  },
  {
    id: 'ocean',
    name: 'Đại dương xanh',
    colors: ['#0369A1', '#0284C7', '#0D9488', '#0EA5E9', '#14B8A6', '#1D4ED8'],
  },
  {
    id: 'sunset',
    name: 'Hoàng hôn ấm áp',
    colors: ['#EA580C', '#D97706', '#DC2626', '#E11D48', '#F59E0B', '#B91C1C'],
  },
  {
    id: 'forest',
    name: 'Rừng nhiệt đới',
    colors: ['#15803D', '#0D9488', '#65A30D', '#CA8A04', '#047857', '#16A34A'],
  },
];

export const DEFAULT_STUDENTS: string[] = [
  'Nguyễn Minh Anh',
  'Trần Quốc Bảo',
  'Lê Ngọc Diệp',
  'Phạm Gia Huy',
  'Hoàng Thảo Linh',
  'Vũ Đức Mạnh',
  'Đặng Khánh Ngọc',
  'Bùi Tuấn Kiệt',
  'Đỗ Phương Thảo',
  'Ngô Hải Đăng',
  'Dương Bảo Trâm',
  'Lý Hoàng Nam',
];

export const CLASS_PRESETS: ClassPreset[] = [
  {
    id: 'class-sample',
    name: 'Danh sách lớp mẫu (12 học sinh)',
    description: 'Bộ tên học sinh phổ thông tiêu chuẩn để thử nghiệm ngay',
    entries: DEFAULT_STUDENTS,
  },
  {
    id: 'class-full',
    name: 'Lớp học đầy đủ (24 học sinh)',
    description: 'Danh sách sĩ số lớp vừa phải cho giờ kiểm tra bài cũ',
    entries: [
      'Nguyễn Minh Anh',
      'Trần Quốc Bảo',
      'Lê Ngọc Diệp',
      'Phạm Gia Huy',
      'Hoàng Thảo Linh',
      'Vũ Đức Mạnh',
      'Đặng Khánh Ngọc',
      'Bùi Tuấn Kiệt',
      'Đỗ Phương Thảo',
      'Ngô Hải Đăng',
      'Dương Bảo Trâm',
      'Lý Hoàng Nam',
      'Trịnh Mai Chi',
      'Phan Anh Tuấn',
      'Võ Quỳnh Như',
      'Tạ Minh Khôi',
      'Chu Gia Hân',
      'Hồ Quang Vinh',
      'Lưu Bích Ngọc',
      'Nguyễn Tấn Phát',
      'Trần Thanh Tâm',
      'Lê Nhật Minh',
      'Phạm Yến Nhi',
      'Đinh Trọng Nghĩa',
    ],
  },
  {
    id: 'groups',
    name: 'Chia 8 nhóm thuyết trình',
    description: 'Gọi thứ tự các nhóm lên trình bày bài tập nhóm',
    entries: [
      'Nhóm 1 · Sao Mai',
      'Nhóm 2 · Ánh Dương',
      'Nhóm 3 · Tri Thức',
      'Nhóm 4 · Sáng Tạo',
      'Nhóm 5 · Tiên Phong',
      'Nhóm 6 · Bứt Phá',
      'Nhóm 7 · Đoàn Kết',
      'Nhóm 8 · Vươn Xa',
    ],
  },
  {
    id: 'numbers-30',
    name: 'Số thứ tự 1 đến 30',
    description: 'Quay ngẫu nhiên theo số báo danh hoặc số thứ tự sổ điểm',
    entries: Array.from({ length: 30 }, (_, i) => `Số ${i + 1}`),
  },
  {
    id: 'rewards',
    name: 'Phần thưởng / Điểm cộng',
    description: 'Vòng quay khích lệ tinh thần học tập cuối tiết',
    entries: [
      '+1 điểm miệng',
      '+2 điểm phát biểu',
      'Miễn 1 bài tập về nhà',
      'Chọn bạn trả lời hộ',
      'Tràng pháo tay cả lớp',
      'Một món quà nhỏ',
      '+1 điểm kiểm tra 15p',
      'Quay thêm 1 lượt nữa',
    ],
  },
];

export const DEFAULT_SETTINGS: WheelSettings = {
  spinDuration: 6,
  paletteId: 'classic',
  tickSound: 'wood',
  winSound: 'applause',
  soundEnabled: true,
  volume: 0.75,
  speakWinner: false,
  showConfetti: true,
  autoRemoveWinner: false,
  idleSpin: true,
  wheelTitle: 'Vòng quay gọi tên lớp học',
};

export function getSliceColors(count: number, paletteColors: string[]): string[] {
  if (count <= 0) return [];
  const colors: string[] = [];
  for (let i = 0; i < count; i++) {
    colors.push(paletteColors[i % paletteColors.length]);
  }
  // Avoid adjacent identical colors at wrap-around when count > 1 and palette > 2
  if (count > 2 && paletteColors.length > 2 && colors[count - 1] === colors[0]) {
    const candidate = paletteColors.find(
      (c) => c !== colors[0] && c !== colors[count - 2]
    );
    if (candidate) {
      colors[count - 1] = candidate;
    }
  }
  return colors;
}

export function getContrastTextColor(hexColor: string): string {
  const hex = hexColor.replace('#', '');
  const r = parseInt(hex.substring(0, 2), 16) / 255;
  const g = parseInt(hex.substring(2, 4), 16) / 255;
  const b = parseInt(hex.substring(4, 6), 16) / 255;

  const toLinear = (c: number) =>
    c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);

  const luminance = 0.2126 * toLinear(r) + 0.7152 * toLinear(g) + 0.0722 * toLinear(b);
  return luminance > 0.36 ? '#0F172A' : '#FFFFFF';
}

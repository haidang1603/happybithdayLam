import { isNewYearSkyDate } from '@/utils/newYearEve';

export type CosmicMood = 'auto' | 'galaxy' | 'snow' | 'meteor' | 'dawn' | 'newyear';
export type ResolvedCosmicMood = 'galaxy' | 'snow' | 'meteor' | 'dawn' | 'newyear';

export interface CosmicMoodOption {
  id: CosmicMood;
  label: string;
  shortLabel: string;
  emoji: string;
  description: string;
}

export const COSMIC_MOOD_OPTIONS: CosmicMoodOption[] = [
  {
    id: 'auto',
    label: 'Tự động theo mùa',
    shortLabel: 'Tự động',
    emoji: '✨',
    description: 'Tháng 12 bật Tuyết, dịp Giao Thừa bật Đèn Trời & Pháo Hoa, còn lại Galaxy',
  },
  {
    id: 'galaxy',
    label: 'Galaxy Tím Mộng Mơ',
    shortLabel: 'Galaxy',
    emoji: '🌌',
    description: 'Dải ngân hà tím hồng nguyên bản',
  },
  {
    id: 'snow',
    label: 'Bầu trời Tuyết Giáng Sinh',
    shortLabel: 'Tuyết rơi',
    emoji: '❄️',
    description: 'Hạt tuyết rơi nhẹ trong đêm đông xanh thẳm',
  },
  {
    id: 'meteor',
    label: 'Mưa Sao Băng Đêm Khuya',
    shortLabel: 'Sao băng',
    emoji: '🌠',
    description: 'Những vệt sao băng lướt qua bầu trời đêm',
  },
  {
    id: 'dawn',
    label: 'Bình Minh Vàng Ấm',
    shortLabel: 'Bình minh',
    emoji: '🌅',
    description: 'Ánh sáng vàng hồng ấm áp tràn đầy năng lượng',
  },
  {
    id: 'newyear',
    label: 'Đêm Giao Thừa Rực Rỡ',
    shortLabel: 'Giao Thừa',
    emoji: '🎆',
    description: 'Đèn trời vàng ấm, bầu trời đêm lễ hội & pháo hoa ngân hà',
  },
];

export function resolveCosmicMood(
  mood: CosmicMood,
  now: Date = new Date()
): ResolvedCosmicMood {
  if (mood !== 'auto') {
    return mood;
  }
  if (isNewYearSkyDate(now)) {
    return 'newyear';
  }
  // Automatically switch to Christmas Snow in December
  if (now.getMonth() === 11) {
    return 'snow';
  }
  return 'galaxy';
}

export function getMoodOption(mood: CosmicMood): CosmicMoodOption {
  return COSMIC_MOOD_OPTIONS.find((opt) => opt.id === mood) ?? COSMIC_MOOD_OPTIONS[0];
}

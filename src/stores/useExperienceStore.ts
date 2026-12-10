import { create } from 'zustand';
import type { CosmicMood } from '@/utils/cosmicMood';

const MOOD_STORAGE_KEY = 'galaxy-cosmic-mood';

function loadInitialMood(): CosmicMood {
  try {
    if (typeof window !== 'undefined') {
      const saved = window.localStorage.getItem(MOOD_STORAGE_KEY);
      if (saved === 'auto' || saved === 'galaxy' || saved === 'snow' || saved === 'meteor' || saved === 'dawn') {
        return saved;
      }
    }
  } catch {
    // Ignore storage access errors
  }
  return 'auto';
}

export type SceneId = 'portal' | 'cake' | 'memories' | 'gift' | 'bouquet' | 'letter' | 'finale';
export type TimeMachineMode = 'today' | 'birthday';

export interface SceneMeta {
  id: SceneId;
  label: string;
  shortTitle: string;
  iconName: string;
}

export const SCENE_ORDER: SceneMeta[] = [
  { id: 'portal', label: 'Cổng Vũ Trụ', shortTitle: 'Cổng Khởi Đầu', iconName: 'Compass' },
  { id: 'cake', label: 'Bánh Sinh Nhật', shortTitle: 'Thổi Nến Ước Nguyện', iconName: 'Cake' },
  { id: 'memories', label: 'Album Kỷ Niệm', shortTitle: 'Khoảnh Khắc Đẹp', iconName: 'Images' },
  { id: 'gift', label: 'Hộp Quà Bí Mật', shortTitle: 'Quà Bất Ngờ', iconName: 'Gift' },
  { id: 'bouquet', label: 'Bó Hoa 3D', shortTitle: 'Đóa Hoa Tuổi 20', iconName: 'Flower2' },
  { id: 'letter', label: 'Thư Chúc Mừng', shortTitle: 'Tâm Thư Chân Thành', iconName: 'Mail' },
  { id: 'finale', label: 'Pháo Hoa Rực Rỡ', shortTitle: 'Khép Lại Rạng Rỡ', iconName: 'Sparkles' },
];

interface ExperienceState {
  currentScene: SceneId;
  hasEntered: boolean;
  candleBlown: boolean;
  giftOpened: boolean;
  bouquetBloomed: boolean;
  petalBurstCount: number;
  letterRead: boolean;
  
  // Audio state
  musicPlaying: boolean;
  musicVolume: number;
  musicMuted: boolean;
  audioInitialized: boolean;
  
  // Performance and Accessibility
  isLowPerformance: boolean;
  reducedMotion: boolean;
  webGLSupported: boolean;
  
  // Lightbox
  activeMemoryId: string | null;

  // Time Machine Mode ('today' shows post-birthday stats, 'birthday' replays original 02/12 vibe)
  timeMachineMode: TimeMachineMode;

  // Cosmic Mood ('auto' | 'galaxy' | 'snow' | 'meteor' | 'dawn')
  cosmicMood: CosmicMood;
  
  // Actions
  setScene: (scene: SceneId) => void;
  nextScene: () => void;
  prevScene: () => void;
  enterPortal: () => void;
  setCandleBlown: (blown: boolean) => void;
  setGiftOpened: (opened: boolean) => void;
  setBouquetBloomed: (bloomed: boolean) => void;
  triggerPetalBurst: () => void;
  setLetterRead: (read: boolean) => void;
  toggleMusic: () => void;
  setMusicPlaying: (playing: boolean) => void;
  setMusicVolume: (volume: number) => void;
  toggleMute: () => void;
  setAudioInitialized: (init: boolean) => void;
  setLowPerformance: (low: boolean) => void;
  setReducedMotion: (reduced: boolean) => void;
  setWebGLSupported: (supported: boolean) => void;
  setActiveMemoryId: (id: string | null) => void;
  setTimeMachineMode: (mode: TimeMachineMode) => void;
  setCosmicMood: (mood: CosmicMood) => void;
  resetExperience: () => void;
}

export const useExperienceStore = create<ExperienceState>((set, get) => ({
  currentScene: 'portal',
  hasEntered: false,
  candleBlown: false,
  giftOpened: false,
  bouquetBloomed: false,
  petalBurstCount: 0,
  letterRead: false,
  
  musicPlaying: false,
  musicVolume: 0.6,
  musicMuted: false,
  audioInitialized: false,
  
  isLowPerformance: false,
  reducedMotion: false,
  webGLSupported: true,
  
  activeMemoryId: null,
  timeMachineMode: 'today',
  cosmicMood: loadInitialMood(),
  
  setScene: (scene) => set({ currentScene: scene }),
  
  nextScene: () => {
    const currentIndex = SCENE_ORDER.findIndex((s) => s.id === get().currentScene);
    if (currentIndex < SCENE_ORDER.length - 1) {
      set({ currentScene: SCENE_ORDER[currentIndex + 1].id });
    }
  },
  
  prevScene: () => {
    const currentIndex = SCENE_ORDER.findIndex((s) => s.id === get().currentScene);
    if (currentIndex > 0) {
      set({ currentScene: SCENE_ORDER[currentIndex - 1].id });
    }
  },
  
  enterPortal: () => set({ hasEntered: true, currentScene: 'cake' }),
  
  setCandleBlown: (blown) => set({ candleBlown: blown }),
  
  setGiftOpened: (opened) => set({ giftOpened: opened }),

  setBouquetBloomed: (bloomed) => set({ bouquetBloomed: bloomed }),

  triggerPetalBurst: () => set((state) => ({ petalBurstCount: state.petalBurstCount + 1 })),
  
  setLetterRead: (read) => set({ letterRead: read }),
  
  toggleMusic: () => set((state) => ({ musicPlaying: !state.musicPlaying })),
  
  setMusicPlaying: (playing) => set({ musicPlaying: playing }),
  
  setMusicVolume: (volume) => set({ musicVolume: Math.max(0, Math.min(1, volume)) }),
  
  toggleMute: () => set((state) => ({ musicMuted: !state.musicMuted })),
  
  setAudioInitialized: (init) => set({ audioInitialized: init }),
  
  setLowPerformance: (low) => set({ isLowPerformance: low }),
  
  setReducedMotion: (reduced) => set({ reducedMotion: reduced }),
  
  setWebGLSupported: (supported) => set({ webGLSupported: supported }),
  
  setActiveMemoryId: (id) => set({ activeMemoryId: id }),

  setTimeMachineMode: (mode) => set({ timeMachineMode: mode }),

  setCosmicMood: (mood) => {
    try {
      if (typeof window !== 'undefined') {
        window.localStorage.setItem(MOOD_STORAGE_KEY, mood);
      }
    } catch {
      // Ignore storage access errors
    }
    set({ cosmicMood: mood });
  },
  
  resetExperience: () => set({
    currentScene: 'portal',
    hasEntered: false,
    candleBlown: false,
    giftOpened: false,
    bouquetBloomed: false,
    petalBurstCount: 0,
    letterRead: false,
    activeMemoryId: null,
  timeMachineMode: 'today',
  cosmicMood: loadInitialMood(),
  }),
}));


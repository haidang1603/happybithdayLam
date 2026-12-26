export type PostcardThemeId = 'vintage' | 'cosmic' | 'dawn';
export type PostcardMoodId = 'happy' | 'touched' | 'smiling' | 'milktea';

export const MAX_REPLY_CHARS = 280;
export const MAX_SIGNATURE_CHARS = 32;

const DRAFT_STORAGE_KEY = 'galaxy-lam-reply-draft-v1';

export interface PostcardThemeOption {
  id: PostcardThemeId;
  label: string;
  swatch: string;
  exportBg: string;
}

export interface PostcardMoodOption {
  id: PostcardMoodId;
  emoji: string;
  label: string;
}

export interface ReplyDraft {
  message: string;
  signature: string;
  theme: PostcardThemeId;
  mood: PostcardMoodId;
}

export const POSTCARD_THEMES: PostcardThemeOption[] = [
  { id: 'vintage', label: 'Giấy cổ điển', swatch: '#f3e6cb', exportBg: '#f3e6cb' },
  { id: 'cosmic', label: 'Bầu trời đêm', swatch: '#1b1538', exportBg: '#1b1538' },
  { id: 'dawn', label: 'Bình minh ấm', swatch: '#fce7f3', exportBg: '#fce7f3' },
];

export const POSTCARD_MOODS: PostcardMoodOption[] = [
  { id: 'happy', emoji: '✨', label: 'Hạnh phúc' },
  { id: 'touched', emoji: '🥹', label: 'Cảm động' },
  { id: 'smiling', emoji: '🥰', label: 'Cười tít mắt' },
  { id: 'milktea', emoji: '🧋', label: 'Chốt kèo trà sữa' },
];

export const REPLY_QUICK_PROMPTS: string[] = [
  'Cảm ơn Đăng nhiều lắm vì món quà sinh nhật tuổi 20 siêu dễ thương này nhé! ✨',
  'Mở ra mà bất ngờ xỉu luôn á, cảm động ghê! Cảm ơn cốt nhiều thật nhiều 🥹',
  'Đọc xong cười tít mắt luôn! Chốt kèo lẩu nướng với trà sữa sớm nha Đăng 🧋🍲',
];

function pad2(value: number): string {
  return String(value).padStart(2, '0');
}

export function formatPostcardDate(date: Date = new Date()): string {
  return `${pad2(date.getDate())}/${pad2(date.getMonth() + 1)}/${date.getFullYear()}`;
}

export function buildPostcardFilename(date: Date = new Date()): string {
  return `Buu-Thiep-Hoi-Am-My-Lam-${pad2(date.getDate())}-${pad2(date.getMonth() + 1)}-${date.getFullYear()}.png`;
}

export function normalizeReplyMessage(raw: string): string {
  return raw
    .replace(/\r\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim()
    .slice(0, MAX_REPLY_CHARS);
}

const VALID_THEMES = new Set<PostcardThemeId>(['vintage', 'cosmic', 'dawn']);
const VALID_MOODS = new Set<PostcardMoodId>(['happy', 'touched', 'smiling', 'milktea']);

export function loadReplyDraft(): ReplyDraft | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(DRAFT_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<ReplyDraft>;
    if (typeof parsed !== 'object' || parsed === null) return null;
    const theme = parsed.theme && VALID_THEMES.has(parsed.theme) ? parsed.theme : 'vintage';
    const mood = parsed.mood && VALID_MOODS.has(parsed.mood) ? parsed.mood : 'happy';
    return {
      message: typeof parsed.message === 'string' ? parsed.message.slice(0, MAX_REPLY_CHARS) : '',
      signature:
        typeof parsed.signature === 'string'
          ? parsed.signature.slice(0, MAX_SIGNATURE_CHARS)
          : 'Mỹ Lam 🌸',
      theme,
      mood,
    };
  } catch {
    return null;
  }
}

export function saveReplyDraft(draft: ReplyDraft): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(DRAFT_STORAGE_KEY, JSON.stringify(draft));
  } catch {
    // Ignore storage quota / private-mode errors
  }
}

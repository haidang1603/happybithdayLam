import { describe, it, expect } from 'vitest';
import {
  MAX_REPLY_CHARS,
  buildPostcardFilename,
  formatPostcardDate,
  loadReplyDraft,
  normalizeReplyMessage,
} from '@/utils/replyPostcard';

describe('Reply Postcard helpers', () => {
  it('formats date as DD/MM/YYYY with zero padding', () => {
    expect(formatPostcardDate(new Date(2027, 0, 5))).toBe('05/01/2027');
    expect(formatPostcardDate(new Date(2026, 11, 27))).toBe('27/12/2026');
  });

  it('builds a clean PNG filename containing the date', () => {
    expect(buildPostcardFilename(new Date(2026, 11, 2))).toBe(
      'Buu-Thiep-Hoi-Am-My-Lam-02-12-2026.png'
    );
  });

  it('normalizes CRLF, collapses excessive newlines, trims, and clamps max length', () => {
    const raw = '  Dòng 1\r\n\r\n\r\n\r\nDòng 2   ';
    expect(normalizeReplyMessage(raw)).toBe('Dòng 1\n\nDòng 2');

    const tooLong = 'a'.repeat(MAX_REPLY_CHARS + 50);
    expect(normalizeReplyMessage(tooLong)).toHaveLength(MAX_REPLY_CHARS);
  });

  it('returns null safely when localStorage is unavailable or empty', () => {
    expect(loadReplyDraft()).toBeNull();
  });
});

import { describe, it, expect } from 'vitest';
import {
  CHEER_QUOTES,
  COMPANION_NAME,
  COMPANION_SPRITES,
  WAKE_UP_MESSAGES,
  getNextCheerQuote,
  getPatCompanionResponse,
  getSceneCompanionMessage,
  getWakeUpCompanionMessage,
  type CompanionContext,
  type CompanionExpression,
} from '@/features/companion/companionData';
import type { SceneId } from '@/stores/useExperienceStore';

const BASE_CONTEXT: CompanionContext = {
  scene: 'portal',
  candleBlown: false,
  giftOpened: false,
  bouquetBloomed: false,
  petalBurstCount: 0,
  letterRead: false,
  timeMachineMode: 'today',
  isBirthdayToday: false,
};

describe('Cosmic Companion (Đăng)', () => {
  it('uses Đăng as companion name and maps every expression to a cutout sprite', () => {
    expect(COMPANION_NAME).toBe('Đăng');
    const expressions: CompanionExpression[] = [
      'calm',
      'happy',
      'blush',
      'excited',
      'quiet',
      'pout',
      'sleepy',
      'sulk',
      'plead',
      'approve',
    ];
    expressions.forEach((expr) => {
      expect(COMPANION_SPRITES[expr]).toMatch(/^\/images\/companion\/dang-.*\.png$/);
    });
    expect(new Set(Object.values(COMPANION_SPRITES)).size).toBe(8);
  });

  it('returns distinct contextual messages across all 7 scenes and key milestones', () => {
    const portalToday = getSceneCompanionMessage({ ...BASE_CONTEXT, scene: 'portal', timeMachineMode: 'today' });
    const portalBirthday = getSceneCompanionMessage({ ...BASE_CONTEXT, scene: 'portal', isBirthdayToday: true });
    const portalReplay = getSceneCompanionMessage({ ...BASE_CONTEXT, scene: 'portal', timeMachineMode: 'birthday' });
    expect(portalToday.expression).toBe('calm');
    expect(portalBirthday.expression).toBe('excited');
    expect(portalReplay.expression).toBe('happy');

    const cakeBefore = getSceneCompanionMessage({ ...BASE_CONTEXT, scene: 'cake', candleBlown: false });
    const cakeAfter = getSceneCompanionMessage({ ...BASE_CONTEXT, scene: 'cake', candleBlown: true });
    expect(cakeBefore.text).not.toBe(cakeAfter.text);
    expect(cakeBefore.expression).toBe('plead');
    expect(cakeAfter.expression).toBe('happy');

    const memories = getSceneCompanionMessage({ ...BASE_CONTEXT, scene: 'memories' });
    expect(memories.expression).toBe('happy');

    const giftBefore = getSceneCompanionMessage({ ...BASE_CONTEXT, scene: 'gift', giftOpened: false });
    const giftAfter = getSceneCompanionMessage({ ...BASE_CONTEXT, scene: 'gift', giftOpened: true });
    expect(giftBefore.expression).toBe('excited');
    expect(giftAfter.expression).toBe('approve');

    const bouquetBud = getSceneCompanionMessage({ ...BASE_CONTEXT, scene: 'bouquet', bouquetBloomed: false });
    const bouquetBloomed = getSceneCompanionMessage({ ...BASE_CONTEXT, scene: 'bouquet', bouquetBloomed: true });
    const bouquetBurst = getSceneCompanionMessage({
      ...BASE_CONTEXT,
      scene: 'bouquet',
      bouquetBloomed: true,
      petalBurstCount: 1,
    });
    expect(bouquetBud.expression).toBe('calm');
    expect(bouquetBloomed.expression).toBe('happy');
    expect(bouquetBurst.expression).toBe('excited');

    const letter = getSceneCompanionMessage({ ...BASE_CONTEXT, scene: 'letter' });
    expect(letter.expression).toBe('quiet');
    expect(letter.autoHideMs).toBeLessThan(5000);

    const finale = getSceneCompanionMessage({ ...BASE_CONTEXT, scene: 'finale' });
    expect(finale.expression).toBe('happy');
  });

  it('progresses pat responses from pout to happy to blush and cycles Easter eggs', () => {
    expect(getPatCompanionResponse(1).expression).toBe('pout');
    expect(getPatCompanionResponse(2).expression).toBe('happy');
    expect(getPatCompanionResponse(3).expression).toBe('blush');
    expect(getPatCompanionResponse(4).expression).toBe('blush');

    const egg5 = getPatCompanionResponse(5);
    const egg6 = getPatCompanionResponse(6);
    const egg7 = getPatCompanionResponse(7);
    const egg8 = getPatCompanionResponse(8);
    const egg9 = getPatCompanionResponse(9);
    const egg10 = getPatCompanionResponse(10);
    const egg11 = getPatCompanionResponse(11);
    const egg12 = getPatCompanionResponse(12);
    const egg13 = getPatCompanionResponse(13);
    const egg14 = getPatCompanionResponse(14);
    expect(egg5.expression).toBe('blush');
    expect(egg6.expression).toBe('sulk');
    expect(egg7.expression).toBe('plead');
    expect(egg8.expression).toBe('approve');
    expect(egg9.expression).toBe('pout');
    expect(egg10.expression).toBe('excited');
    expect(egg11.expression).toBe('sulk');
    expect(egg12.expression).toBe('plead');
    expect(egg13.expression).toBe('approve');
    expect(egg14.text).toBe(egg5.text);
  });

  it('cycles through cheer quotes cleanly with wrapping and covers all active expressions', () => {
    let idx = 0;
    const seen = new Set<string>();
    const seenExpressions = new Set<CompanionExpression>();
    let prevExpression: CompanionExpression | null = null;
    for (let i = 0; i < CHEER_QUOTES.length; i++) {
      const res = getNextCheerQuote(idx);
      expect(res.message.expression).not.toBe(prevExpression);
      prevExpression = res.message.expression;
      seen.add(res.message.text);
      seenExpressions.add(res.message.expression);
      idx = res.nextIndex;
    }
    expect(idx).toBe(0);
    expect(seen.size).toBe(CHEER_QUOTES.length);

    const activeExpressions: CompanionExpression[] = [
      'calm',
      'happy',
      'blush',
      'excited',
      'quiet',
      'pout',
      'sulk',
      'plead',
      'approve',
    ];
    activeExpressions.forEach((expr) => {
      expect(seenExpressions.has(expr)).toBe(true);
    });
  });

  it('cycles through wake-up messages cleanly', () => {
    const expressions = WAKE_UP_MESSAGES.map((_, idx) => getWakeUpCompanionMessage(idx).expression);
    expect(expressions).toEqual(['happy', 'sulk', 'plead', 'approve']);
    expect(getWakeUpCompanionMessage(WAKE_UP_MESSAGES.length).text).toBe(WAKE_UP_MESSAGES[0].text);
  });

  it('uses Lam when chú would end a sentence while keeping mid-sentence chú', () => {
    const sentenceEndingChuPattern = /(^|\s)chú(?=\s*[.!?…]|\s*(?:[^\p{L}\p{N},;:-]+\s*)*$)/iu;

    const scenes: SceneId[] = ['portal', 'cake', 'memories', 'gift', 'bouquet', 'letter', 'finale'];
    const allTexts: string[] = [];

    scenes.forEach((scene) => {
      allTexts.push(getSceneCompanionMessage({ ...BASE_CONTEXT, scene }).text);
      allTexts.push(
        getSceneCompanionMessage({
          ...BASE_CONTEXT,
          scene,
          candleBlown: true,
          giftOpened: true,
          bouquetBloomed: true,
          petalBurstCount: 2,
          timeMachineMode: 'birthday',
          isBirthdayToday: true,
        }).text
      );
    });

    for (let pat = 1; pat <= 15; pat++) {
      allTexts.push(getPatCompanionResponse(pat).text);
    }

    CHEER_QUOTES.forEach((q) => {
      allTexts.push(q.text);
    });

    WAKE_UP_MESSAGES.forEach((w) => {
      allTexts.push(w.text);
    });

    allTexts.forEach((text) => {
      expect(sentenceEndingChuPattern.test(text)).toBe(false);
    });

    const portalMsg = getSceneCompanionMessage({ ...BASE_CONTEXT, scene: 'portal' }).text;
    expect(portalMsg).toContain('Chào Lam!');
    expect(portalMsg).toContain('cùng chú');
    expect(getSceneCompanionMessage({ ...BASE_CONTEXT, scene: 'letter' }).text).toContain('cho chú');
  });
});

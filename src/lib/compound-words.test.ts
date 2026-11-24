import { describe, expect, it } from 'vitest';
import { eligibleLessons, hanziCharacters, validCompoundWords } from './compound-words';

describe('compound vocabulary rules', () => {
  it('includes current and earlier lessons of the same list, never later or another book', () => {
    const current = { id: '3', name: 'Tongdao · Lektion 3' };
    const decks = [current, { id: '1', name: 'Tongdao · Lektion 1' }, { id: '4', name: 'Tongdao · Lektion 4' }, { id: 'x', name: 'Andere · Lektion 1' }];
    expect(eligibleLessons(current, decks).map(d => d.id)).toEqual(['1', '3']);
  });
  it('does not guess earlier lessons when no lesson order is identifiable', () => {
    const current = { id: 'a', name: 'Meine Liste' };
    expect(eligibleLessons(current, [current, { id: 'b', name: 'Andere Liste' }])).toEqual([current]);
  });
  it('permits only combinations of characters in the eligible lessons', () => {
    const allowed = hanziCharacters([{ hanzi: '你' }, { hanzi: '好' }, { hanzi: '们' }]);
    const word = (hanzi: string) => ({ hanzi, pinyin: 'nǐ hǎo', german: 'Hallo' });
    expect(validCompoundWords([word('你好'), word('你们'), word('中国'), word('你'), word('你 A')], allowed, new Set()).map(w => w.hanzi)).toEqual(['你好', '你们']);
  });
  it('excludes words already on the list and duplicate generated words', () => {
    const word = { hanzi: '你好', pinyin: 'nǐ hǎo', german: 'Hallo' };
    expect(validCompoundWords([word, word], new Set(['你', '好']), new Set())).toEqual([word]);
    expect(validCompoundWords([word], new Set(['你', '好']), new Set(['你好']))).toEqual([]);
  });
});
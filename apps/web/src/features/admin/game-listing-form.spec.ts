import { describe, expect, it } from 'vitest';
import { draftChanges, toDraft } from './game-listing-form';

const shipped = {
  displayName: 'Caro',
  defaultDisplayName: 'Caro',
  description: { vi: null, en: null },
};
const renamed = {
  displayName: 'Cờ caro',
  defaultDisplayName: 'Caro',
  description: { vi: 'Năm quân liền nhau.', en: null },
};

describe('the game edit form', () => {
  it('leaves empty what still has its own wording', () => {
    expect(toDraft(shipped)).toEqual({ name: '', vi: '', en: '' });
    expect(toDraft(renamed)).toEqual({ name: 'Cờ caro', vi: 'Năm quân liền nhau.', en: '' });
  });

  it('sends nothing when nothing changed, spaces aside', () => {
    expect(draftChanges(renamed, { ...toDraft(renamed), name: ' Cờ caro ' })).toBeNull();
  });

  it('sends only the fields that changed', () => {
    expect(draftChanges(renamed, { ...toDraft(renamed), en: 'Five in a row.' })).toEqual({
      description: { en: 'Five in a row.' },
    });
    expect(draftChanges(shipped, { ...toDraft(shipped), name: 'Cờ caro' })).toEqual({
      displayName: 'Cờ caro',
    });
  });

  it('goes back to the original wording for a field that was emptied', () => {
    expect(draftChanges(renamed, { name: '', vi: '  ', en: '' })).toEqual({
      displayName: null,
      description: { vi: null },
    });
  });
});

import { describe, expect, it } from '@jest/globals';

import { canAddFavorite, categoryFormSchema } from './model';

const valid = { icon: 'cart-outline', color: 'teal' };

describe('categoryFormSchema', () => {
  const schema = categoryFormSchema(['Еда', 'Кафе']);

  it('accepts a new name and trims it', () =>
    expect(schema.parse({ ...valid, name: '  Кофе ' }).name).toBe('Кофе'));

  it('rejects an empty name', () =>
    expect(schema.safeParse({ ...valid, name: '   ' }).error?.issues[0]?.message).toBe(
      'errors.nameRequired',
    ));

  it('rejects a name longer than 24 characters', () =>
    expect(schema.safeParse({ ...valid, name: 'а'.repeat(25) }).success).toBe(false));

  it('rejects a taken name in any case', () =>
    expect(schema.safeParse({ ...valid, name: 'еДА ' }).error?.issues[0]?.message).toBe(
      'errors.categoryNameTaken',
    ));

  it('rejects a color outside the palette', () =>
    expect(schema.safeParse({ ...valid, name: 'Кофе', color: 'red' }).success).toBe(false));
});

describe('canAddFavorite', () => {
  const fav = (n: number) => Array.from({ length: n }, () => ({ isFavorite: true }));

  it('allows up to seven favorites', () => {
    expect(canAddFavorite(fav(6))).toBe(true);
    expect(canAddFavorite(fav(7))).toBe(false);
  });

  it('ignores categories that are not favorites', () =>
    expect(canAddFavorite([...fav(6), { isFavorite: false }])).toBe(true));
});

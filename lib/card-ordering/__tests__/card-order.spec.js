import { describe, expect, it } from 'vitest';
import { sort } from 'fast-sort';
import { Task } from '../../task.js';
import { isNumber } from '../../adapters/parsers/task/CardContentParser.js';
import { compareCardOrder, DEFAULT_CARD_SORT } from '../card-order.js';

describe('shared repository ordering policy', () => {
  it('preserves legacy comparison after Task numeric coercion, including missing and nonfinite orders', () => {
    const cards = ['10', null, -Infinity, undefined, 0, -0, NaN, Infinity, -10, '2']
      .map((order, index) => new Task(undefined, { id: index, order, text: `Card ${index}` }, true));
    const legacy = [
      { asc: card => isNumber(card.order) ? card.order : Infinity },
      { asc: card => card.text },
    ];
    expect(sort(cards).by(DEFAULT_CARD_SORT).map(card => card.id))
      .toEqual(sort(cards).by(legacy).map(card => card.id));
    expect([...cards].sort(compareCardOrder).map(card => card.id))
      .toEqual(sort(cards).by(legacy).map(card => card.id));
  });
});

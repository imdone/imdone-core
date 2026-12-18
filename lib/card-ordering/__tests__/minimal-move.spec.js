import { describe, expect, it } from 'vitest';
import { sort } from 'fast-sort';
import { getTasksToModify } from '../../get-tasks-to-modify.js';
import { planCardMove } from '../plan-card-move.js';

function move(orders, position, options = {}) {
  const { titles = [], title = 'Moving' } = options;
  const order = Object.hasOwn(options, 'order') ? options.order : 99;
  const cards = orders.map((order, index) => ({ id: index, text: titles[index] ?? `Card ${index}`, order }));
  const moving = { id: 'moving', text: title, order };
  const before = new Map([...cards, moving].map(card => [card.id, card.order]));
  const destinationIds = cards.map(card => card.id);
  const expectedIds = [...destinationIds];
  expectedIds.splice(position, 0, moving.id);
  const modified = getTasksToModify(moving, cards, position);
  expect(cards.map(card => card.id)).toEqual(destinationIds);
  const intended = [...cards];
  intended.splice(position, 0, moving);
  const actual = sort(intended).by([
    { asc: card => Number.isFinite(card.order) ? card.order : Infinity },
    { asc: card => card.text },
  ]);
  expect(actual.map(card => card.id)).toEqual(expectedIds);
  expect(modified.map(card => card.id).sort()).toEqual(intended
    .filter(card => !Object.is(before.get(card.id), card.order))
    .map(card => card.id).sort());
  return { cards, moving, modified, intended };
}

describe('minimal persisted order changes (SCRUM-584)', () => {
  it('never reads distant orders on a 10,000-card single-card move', () => {
    const reads = new Map();
    const cards = Array.from({ length: 10000 }, (_, id) => ({
      id, text: `Card ${id}`,
      get order() {
        reads.set(id, (reads.get(id) ?? 0) + 1);
        return (id === 9001 ? 9000 : id) * 10;
      },
    }));
    const moving = { id: 'moving', text: 'Moving', order: -1 };
    expect(getTasksToModify(moving, cards, 5001)).toEqual([moving]);
    expect([...reads.keys()].sort((a, b) => a - b)).toEqual([5000, 5001]);
    expect(moving.order).toBeGreaterThanOrEqual(50000);
    expect(moving.order).toBeLessThan(50010);
  });

  it.each([0, 1])('keeps a numeric order when inserting at boundary %i without a missing-order neighbor', position => {
    const { moving, cards } = move([10], position, { order: position ? 0 : 20 });
    expect(Number.isFinite(moving.order)).toBe(true);
    expect(cards[0].order).toBe(10);
  });

  it('plans the entire fallback without mutating any input card', () => {
    const cards = Object.freeze([
      Object.freeze({ text: 'A', order: 0 }),
      Object.freeze({ text: 'B', order: 0 }),
    ]);
    const moving = Object.freeze({ text: 'Z', order: 10 });
    const assignments = planCardMove(moving, cards, 1);
    expect(assignments.some(assignment => assignment.task === moving)).toBe(true);
    expect(cards.map(card => card.order)).toEqual([0, 0]);
    expect(moving.order).toBe(10);
  });

  it('changes only the moving card when an unrelated pair has equal orders', () => {
    const { cards, moving, modified } = move([0, 10, 20, 20, 30], 1);
    expect(modified).toEqual([moving]);
    expect(cards.map(card => card.order)).toEqual([0, 10, 20, 20, 30]);
  });

  it('uses a compatible title tie without changing its neighbors', () => {
    const { cards, moving, modified } = move([10, 10], 1, { titles: ['Alpha', 'Zulu'], title: 'Middle' });
    expect(moving.order).toBe(10);
    expect(cards.map(card => card.order)).toEqual([10, 10]);
    expect(modified).toEqual([moving]);
  });

  it('retains an already-valid order and returns no unchanged assignments', () => {
    const { modified, moving } = move([0, 10, 20], 2, { order: 14 });
    expect(moving.order).toBe(14);
    expect(modified).toEqual([]);
  });

  it('allocates between opposite finite extremes without overflow or neighbor changes', () => {
    const { cards, moving, modified } = move([-Number.MAX_VALUE, Number.MAX_VALUE], 1, { order: Infinity });
    expect(Number.isFinite(moving.order)).toBe(true);
    expect(cards.map(card => card.order)).toEqual([-Number.MAX_VALUE, Number.MAX_VALUE]);
    expect(modified).toEqual([moving]);
  });

  it('leaves a distant missing-order tail untouched', () => {
    const { cards, moving, modified } = move([0, 10, undefined, undefined], 1);
    expect(cards.map(card => card.order)).toEqual([0, 10, undefined, undefined]);
    expect(modified).toEqual([moving]);
  });

  it('preserves a compatible missing-order title tie', () => {
    const { cards, moving, modified } = move([undefined, undefined], 1, {
      titles: ['Alpha', 'Zulu'], title: 'Middle', order: undefined,
    });
    expect(cards.map(card => card.order)).toEqual([undefined, undefined]);
    expect(moving.order).toBeUndefined();
    expect(modified).toEqual([]);
  });

  it('removes only the moved numeric order when its title fits a missing-order tie', () => {
    const { cards, moving, modified } = move([undefined, undefined], 1, {
      titles: ['Alpha', 'Zulu'], title: 'Middle', order: 10,
    });
    expect(cards.map(card => card.order)).toEqual([undefined, undefined]);
    expect(moving.order).toBeUndefined();
    expect(modified).toEqual([moving]);
  });

  it('rebalances only the missing-order prefix necessary for an incompatible insertion', () => {
    const { cards, moving } = move([0, undefined, undefined, undefined], 2, {
      titles: ['Finite', 'Bravo', 'Charlie', 'Delta'], title: 'Zulu',
    });
    expect(cards[0].order).toBe(0);
    expect(Number.isFinite(cards[1].order)).toBe(true);
    expect(moving.order).toBeGreaterThan(cards[1].order);
    expect(cards.slice(2).map(card => card.order)).toEqual([undefined, undefined]);
  });
});

// In the subnormal range, every integer multiple of MIN_VALUE is exactly one
// representable step. This oracle uses integer slots, not allocator helpers.
function smallestStrictWindow(slots, position) {
  const intended = [...slots];
  intended.splice(position, 0, null);
  for (let width = 2; width <= intended.length; width++) {
    for (let start = Math.max(0, position - width + 1); start <= position && start + width <= intended.length; start++) {
      const end = start + width;
      const capacity = start === 0 || end === intended.length
        ? Infinity
        : intended[end] - intended[start - 1] - 1;
      if (capacity >= width) return { start, end };
    }
  }
  throw new Error('No window found');
}

describe('smallest contiguous strict-numeric fallback', () => {
  it.each([
    { slots: [-5, 0, 0, 5], position: 2 },
    { slots: [-5, 0, 1, 5], position: 2 },
    { slots: [-4, -1, 0, 1, 4], position: 2 },
    { slots: [-5, 0, 0, 0, 5], position: 2 },
    { slots: [-5, 0, 0, 0, 5], position: 3 },
  ])('preserves everything outside the first feasible minimum window: $slots at $position', ({ slots, position }) => {
    const orders = slots.map(value => value * Number.MIN_VALUE);
    // Equal-order groups retain valid title order. For distinct adjacent slots,
    // neither endpoint title can accommodate the moving card as a tie.
    const titles = slots.map((_, index) => `Z${index}`);
    const tied = slots[position - 1] === slots[position];
    if (!tied) titles[position] = 'A';
    const { intended } = move(orders, position, { titles, title: tied ? 'ZZ' : 'M', order: 10 });
    const { start, end } = smallestStrictWindow(slots, position);
    intended.forEach((card, index) => {
      if (index < start || index >= end) expect(card.order).toBe(orders[card.id]);
    });
    for (let index = start; index < end; index++) {
      expect(Number.isFinite(intended[index].order)).toBe(true);
      if (index > start) expect(intended[index].order).toBeGreaterThan(intended[index - 1].order);
    }
  });
});

import { compareCardOrder, numericOrder } from './card-order.js';
import { allocateFiniteOrders, finiteBounds, hasCapacity } from './numeric-order.js';

export function planCardMove(task, destination, position = 0) {
  const before = destination[position - 1];
  const after = destination[position];
  const lower = numericOrder(before);
  const upper = numericOrder(after);
  const candidates = [task.order];
  if (before) candidates.push(before.order);
  if (after) candidates.push(after.order);
  if (Number.isFinite(lower) && Number.isFinite(upper)) candidates.push(lower / 2 + upper / 2);
  if (!before) candidates.push(Number.isFinite(upper) ? upper - 10 : 0);
  if (!after || !Number.isFinite(upper)) candidates.push(Number.isFinite(lower) ? lower + 10 : 0);

  for (const order of candidates) {
    if (order != null && !Number.isFinite(order)) continue;
    const candidate = { order, text: task.text };
    if ((!before || compareCardOrder(before, candidate) < 0)
      && (!after || compareCardOrder(candidate, after) < 0)) {
      return Object.is(task.order, order) ? [] : [{ task, order }];
    }
  }

  // Access the proposed sequence without copying it for each candidate window.
  const at = index => index === position ? task : destination[index < position ? index : index - 1];
  const length = destination.length + 1;
  for (let width = 1; width <= length; width++) {
    for (let start = Math.max(0, position - width + 1); start <= position && start + width <= length; start++) {
      const end = start + width;
      const left = start > 0 ? at(start - 1) : undefined;
      const right = end < length ? at(end) : undefined;
      const bounds = finiteBounds(left, right);
      if (!hasCapacity(bounds, width)) continue;
      return allocateFiniteOrders(left, right, width, bounds)
        .map((order, index) => ({ task: at(start + index), order }))
        .filter(assignment => !Object.is(assignment.task.order, assignment.order));
    }
  }
  throw new RangeError('Cannot allocate finite card order');
}

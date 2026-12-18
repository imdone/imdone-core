export function numericOrder(card) {
  const order = card?.order;
  return order != null && Number.isFinite(Number(order))
    ? Number(order)
    : Infinity;
}

export const DEFAULT_CARD_SORT = [{ asc: numericOrder }, { asc: card => card.text }];

export function compareCardOrder(left, right) {
  const a = numericOrder(left);
  const b = numericOrder(right);
  if (a !== b) return a < b ? -1 : 1;
  return left.text > right.text ? 1 : left.text < right.text ? -1 : 0;
}

const bits = new DataView(new ArrayBuffer(8));
const SIGN = 1n << 63n;
const MAX_RANK = 0x7fefffffffffffffn;

function rank(value) {
  bits.setFloat64(0, value);
  const encoded = bits.getBigUint64(0);
  return encoded & SIGN ? -(encoded & ~SIGN) : encoded;
}

function valueAtRank(value) {
  bits.setBigUint64(0, value < 0n ? (-value | SIGN) : value);
  return bits.getFloat64(0);
}

export function finiteBounds(before, after) {
  if (before && !Number.isFinite(before.order)) return null;
  return {
    lower: before ? rank(before.order) : -MAX_RANK - 1n,
    upper: after && Number.isFinite(after.order) ? rank(after.order) : MAX_RANK + 1n,
  };
}

export function hasCapacity(bounds, count) {
  return bounds && bounds.upper - bounds.lower - 1n >= BigInt(count);
}

export function allocateFiniteOrders(before, after, count, bounds) {
  const lower = before?.order;
  const upper = after?.order;
  const values = Array.from({ length: count }, (_, index) => {
    const t = (index + 1) / (count + 1);
    if (lower == null && !Number.isFinite(upper)) return index * 10;
    if (lower == null) return upper - (count - index) * 10;
    if (!Number.isFinite(upper)) return lower + (index + 1) * 10;
    return lower * (1 - t) + upper * t;
  });
  if (values.every((value, index) => Number.isFinite(value)
    && rank(value) > (index ? rank(values[index - 1]) : bounds.lower)
    && rank(value) < bounds.upper)) return values;

  const step = (bounds.upper - bounds.lower) / BigInt(count + 1);
  return values.map((_, index) => valueAtRank(bounds.lower + step * BigInt(index + 1)));
}

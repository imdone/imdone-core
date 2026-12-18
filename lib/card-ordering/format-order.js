export function formatOrder(order) {
  return order == null ? '' : String(order).replace(/e\+/, 'e');
}

// Keep local sales/reservations when ERP stock is refreshed. A genuine ERP
// replenishment contributes only its observed delta, never the old sold units.
// A downward ERP movement is also deducted conservatively until reconciliation.
export function adultInventoryBalance(local: number, currentErp: number, previousErp?: number, hasLocalOrders = true) {
  if (!Number.isSafeInteger(local) || !Number.isSafeInteger(currentErp) || previousErp!==undefined&&!Number.isSafeInteger(previousErp)) throw new Error('Inventory evidence must be integral');
  if (previousErp!==undefined) return Math.min(currentErp, local + currentErp - previousErp);
  return hasLocalOrders ? Math.min(local,currentErp) : currentErp;
}

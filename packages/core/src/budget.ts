export interface BudgetSnapshot { limitMicros: bigint; consumedMicros: bigint; reservedMicros: bigint }

export function availableBudget(snapshot: BudgetSnapshot): bigint {
  return snapshot.limitMicros - snapshot.consumedMicros - snapshot.reservedMicros;
}

export function canReserveBudget(snapshot: BudgetSnapshot, requestedMicros: bigint): boolean {
  return requestedMicros >= 0n && availableBudget(snapshot) >= requestedMicros;
}

export function assertBudgetReservation(snapshot: BudgetSnapshot, requestedMicros: bigint): void {
  if (!canReserveBudget(snapshot, requestedMicros)) throw new Error("Budget limit would be exceeded");
}

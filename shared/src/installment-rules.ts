export const INTEREST_FREE_MIN_AMOUNT = 150;
export const MAX_INTEREST_FREE_INSTALLMENTS = 3;
export const INSTALLMENT_MINIMUM_MESSAGE = "Parcelamento sem juros disponível a partir de R$ 150,00 no total do pedido. Abaixo desse valor, use cartão à vista.";

export function allowedInstallments(amount: number, offered: readonly number[] = [1, 2, 3]): number[] {
  const eligible = Number.isFinite(amount) && Math.round(amount * 100) >= INTEREST_FREE_MIN_AMOUNT * 100;
  const limit = eligible ? MAX_INTEREST_FREE_INSTALLMENTS : 1;
  return [...new Set([1, ...offered.filter(count => Number.isInteger(count) && count >= 1 && count <= limit)])].sort((a, b) => a - b);
}

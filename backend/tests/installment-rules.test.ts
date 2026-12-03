import { describe, expect, it } from "vitest";
import { allowedInstallments } from "@shared/installment-rules";
import { getInstallmentInfo } from "@/lib/store-rules";

describe("interest-free installments", () => {
  it.each([0, 12, 149, 149.99, -1, NaN, Infinity])("keeps %s payable only in one installment", amount => {
    expect(allowedInstallments(amount)).toEqual([1]);
  });
  it.each([150, 150.01, 300])("allows up to three installments at %s", amount => {
    expect(allowedInstallments(amount)).toEqual([1, 2, 3]);
    expect(getInstallmentInfo(amount).installments).toBe(3);
  });
  it("respects the payment provider limit and rejects invalid counts", () => {
    expect(allowedInstallments(200, [1, 2])).toEqual([1, 2]);
    expect(allowedInstallments(200, [0, 1, 2.5, 3, 4, 3])).toEqual([1, 3]);
  });
  it("uses the final amount after shipping and discount", () => {
    expect(allowedInstallments(140 + 10)).toEqual([1, 2, 3]);
    expect(allowedInstallments(150 + 10 - 10.01)).toEqual([1]);
  });
});

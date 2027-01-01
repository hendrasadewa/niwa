export type Currency = "IDR";

export interface Money {
  readonly amount: number;
  readonly currency: Currency;
}

export function createMoney(amount: number, currency: Currency = "IDR"): Money {
  if (!Number.isInteger(amount) || amount < 0) {
    throw new Error("Money amount must be a non-negative integer");
  }
  return Object.freeze({ amount, currency });
}

export function addMoney(a: Money, b: Money): Money {
  if (a.currency !== b.currency) {
    throw new Error(`Cannot add different currencies: ${a.currency} and ${b.currency}`);
  }
  return createMoney(a.amount + b.amount, a.currency);
}

export function multiplyMoney(money: Money, factor: number): Money {
  if (!Number.isInteger(factor) || factor < 0) {
    throw new Error("Money multiplier must be a non-negative integer");
  }
  return createMoney(money.amount * factor, money.currency);
}

export function isSameMoney(a: Money, b: Money): boolean {
  return a.amount === b.amount && a.currency === b.currency;
}

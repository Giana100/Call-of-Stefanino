import { REWARDS } from './bilanciamento.js';

export class EconomyManager {
  constructor() {
    this.balance = 0;
    this.earned = 0;
    this.spent = 0;
  }
  earn(kind, factor = 1) {
    const amount = Math.round(REWARDS[kind]?.[0] * factor);
    if (!Number.isSafeInteger(amount) || amount < 0) return 0;
    this.earned += amount;
    this.balance += amount;
    return amount;
  }
  pay(cost) {
    if (!Number.isSafeInteger(cost) || cost < 0 || cost > this.balance) return false;
    this.balance -= cost;
    this.spent += cost;
    return true;
  }
}

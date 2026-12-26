import { describe, expect, it } from 'vitest';
import type { AccountType } from '@/types/AccountTypes';
import { BankAccount } from './BankAccountFormula';

const accounts: AccountType[] = [
  {
    account_name: 'Bank A',
    account_key: 1,
    account_code: 'BANK_A',
    account_owner: 'user-1',
    amount: 1000,
    savings: { savings: 100, saving2: 50 },
  },
  {
    account_name: 'Bank B',
    account_key: 2,
    account_code: 'BANK_B',
    account_owner: 'user-1',
    amount: 500,
  },
];

describe('BankAccount wallet totals', () => {
  it('calculates spending, savings, and overall net separately', () => {
    const balances = new BankAccount(accounts);

    expect(balances.getAvailableBalance()).toBe(1500);
    expect(balances.getTotalSavingsBalance()).toBe(150);
    expect(balances.getOverallNet()).toBe(1650);
  });

  it('uses each wallet total balance to calculate progress percentages', () => {
    const balances = new BankAccount(accounts);

    expect(balances.getTotalBalance(accounts[0])).toBe(1150);
    expect(balances.getTotalBalancePercent(accounts[0])).toBe('69.70');
    expect(balances.getTotalBalancePercent(accounts[1])).toBe('30.30');
  });

  it('returns zero progress when overall net is zero', () => {
    const zeroBalance = { ...accounts[1], amount: 0 };
    const balances = new BankAccount([zeroBalance]);

    expect(balances.getTotalBalancePercent(zeroBalance)).toBe('0.00');
  });
});

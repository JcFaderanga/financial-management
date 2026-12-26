import { useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import NumberFlow from '@/components/UI/NumberFlow';
import { useAccountStore, useAmountHidden } from '@/store/useAccountStore';
import { BankAccount } from '@/utils/BankAccountFormula';
import type { AccountType } from '@/types/AccountTypes';
import useFetchAllAccount from '@/hooks/accountHooks/useFetchAllAccount';
import { FaEye, FaEyeSlash } from 'react-icons/fa6';
import { MdOutlineAccountBalanceWallet, MdOutlineAddCard } from 'react-icons/md';
import WalletSkeleton from './WalletSkeleton';

const AvailableBalance = ({ accountCount }: { accountCount: number }) => {
  const { account } = useAccountStore();
  const balances = new BankAccount(account);
  const overallNet = balances.getOverallNet();
  const spendingBalance = balances.getAvailableBalance() ?? 0;
  const totalSavings = balances.getTotalSavingsBalance();
  const { isAmountHidden, setIsAmountHidden } = useAmountHidden();

  useEffect(() => {
    localStorage.setItem('isAmountHidden', String(isAmountHidden));
  }, [isAmountHidden]);

  return (
    <section className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm dark:border-light-dark dark:bg-medium-dark sm:p-6">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-slate-500 dark:text-slate-400">
          Across {accountCount} {accountCount === 1 ? 'wallet' : 'wallets'}
        </p>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setIsAmountHidden(!isAmountHidden)}
            aria-label={isAmountHidden ? 'Show balances' : 'Hide balances'}
            aria-pressed={!isAmountHidden}
            className="rounded-xl p-2 text-slate-500 transition hover:bg-slate-100 hover:text-slate-900 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-green-600 dark:text-slate-300 dark:hover:bg-light-dark dark:hover:text-white"
          >
            {isAmountHidden ? <FaEyeSlash aria-hidden="true" /> : <FaEye aria-hidden="true" />}
          </button>
          <ActionButton />
        </div>
      </div>

      <div className="grid grid-cols-1 divide-y divide-slate-200 sm:grid-cols-3 sm:divide-x sm:divide-y-0 dark:divide-light-dark">
        <BalanceSummary title="Overall Net" balance={overallNet} isAmountHidden={isAmountHidden} />
        <BalanceSummary title="Spending Balance" balance={spendingBalance} isAmountHidden={isAmountHidden} />
        <BalanceSummary title="Total Savings" balance={totalSavings} isAmountHidden={isAmountHidden} isSavings />
      </div>
    </section>
  );
};

const BalanceSummary = ({
  title,
  balance,
  isAmountHidden,
  isSavings = false,
}: {
  title: string;
  balance: number;
  isAmountHidden: boolean;
  isSavings?: boolean;
}) => (
  <div className="min-w-0 py-4 first:pt-0 last:pb-0 sm:px-4 sm:py-2 sm:first:pl-0 sm:last:pr-0">
    <p className={`text-sm font-medium ${isSavings ? 'text-green-600 dark:text-green-400' : 'text-slate-500 dark:text-slate-400'}`}>
      {title}
    </p>
    <p className={`mt-2 text-2xl font-semibold tracking-tight tabular-nums ${isSavings ? 'text-green-600 dark:text-green-400' : 'text-slate-900 dark:text-white'}`}>
      {isAmountHidden ? '••••••••' : <NumberFlow value={Number(balance) || 0} style="currency" currency="php" />}
    </p>
  </div>
);

const ActionButton = () => {
  const location = useLocation();

  return (
    <Link
      to="/wallet/AddNewWallet"
      state={{ backgroundLocation: location }}
      className="inline-flex min-h-11 w-fit items-center justify-center gap-2 rounded-xl bg-green-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-green-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-green-600"
    >
      <MdOutlineAddCard aria-hidden="true" size={20} />
      Add wallet
    </Link>
  );
};

interface AccountProgressProps {
  title: string;
  accountName: string;
  totalBalance: number;
  savingsAmount: number;
  value: string;
}

const AccountProgress = ({ title, accountName, totalBalance, savingsAmount, value }: AccountProgressProps) => {
  const location = useLocation();
  const { isAmountHidden } = useAmountHidden();
  const percentage = Number(value);

  return (
    <Link
      to={`/wallet/${title}`}
      state={{ backgroundLocation: location }}
      className="group rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition duration-200 hover:-translate-y-0.5 hover:border-green-200 hover:shadow-md focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-green-600 dark:border-light-dark dark:bg-medium-dark dark:hover:border-green-800"
    >
      <div className="flex items-start justify-between gap-4">
        <div className="flex min-w-0 items-center gap-3">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-green-50 text-green-700 dark:bg-green-950/50 dark:text-green-300">
            <MdOutlineAccountBalanceWallet aria-hidden="true" size={22} />
          </span>
          <div className="min-w-0">
            <h3 className="truncate font-semibold text-slate-900 dark:text-white">{accountName}</h3>
            <p className="mt-0.5 truncate text-xs text-slate-500 dark:text-slate-400">{title}</p>
          </div>
        </div>
        <span className="shrink-0 rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-600 dark:bg-light-dark dark:text-slate-300">
          {percentage.toFixed(0)}%
        </span>
      </div>

      <div className="mt-6 flex items-end justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Total Balance</p>
          <p className="mt-1 truncate text-xl font-semibold tracking-tight tabular-nums text-slate-900 dark:text-white">
            {isAmountHidden ? '••••••••' : <NumberFlow value={totalBalance} style="currency" currency="php" />}
          </p>
        </div>
        {savingsAmount > 0 && (
          <div className="shrink-0 text-right">
            <p className="text-xs font-medium text-green-600 dark:text-green-400">From savings</p>
            <p className="mt-1 text-sm font-semibold tabular-nums text-green-600 dark:text-green-400">
              {isAmountHidden ? '••••••••' : <NumberFlow value={savingsAmount} style="currency" currency="php" />}
            </p>
          </div>
        )}
      </div>

      <div
        role="progressbar"
        aria-label={`${accountName} share of total balance`}
        aria-valuenow={percentage}
        aria-valuemin={0}
        aria-valuemax={100}
        className="mt-5 h-1.5 overflow-hidden rounded-full bg-slate-100 dark:bg-light-dark"
      >
        <div
          className="h-full rounded-full bg-green-500 transition-[width] duration-500 group-hover:bg-green-600"
          style={{ width: `${percentage}%` }}
        />
      </div>
    </Link>
  );
};

const Accounts = () => {
  const { account: storedAccount } = useAccountStore();
  const { loading } = useFetchAllAccount();
  const current = new BankAccount(storedAccount);

  if (loading) return <WalletSkeleton />;

  const accounts = storedAccount ?? [];

  return (
    <main className="mx-auto flex w-full max-w-6xl flex-col gap-8 px-4 py-6 pb-20 sm:px-6">
      <AvailableBalance accountCount={accounts.length} />

      <section aria-labelledby="wallets-heading">
        <div className="mb-4 flex items-center justify-between gap-3">
          <div>
            <h2 id="wallets-heading" className="text-lg font-semibold text-slate-900 dark:text-white">
              Your wallets
            </h2>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
              View and manage your accounts in one place.
            </p>
          </div>
          <span className="rounded-full bg-slate-100 px-3 py-1 text-sm font-medium text-slate-600 dark:bg-light-dark dark:text-slate-300">
            {accounts.length}
          </span>
        </div>

        {accounts.length > 0 ? (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {accounts.map((account: AccountType) => (
              <AccountProgress
                key={account.id ?? account.account_key}
                title={account.account_code}
                accountName={account.account_name}
                totalBalance={current.getTotalBalance(account)}
                savingsAmount={current.getSavingsAmount(account)}
                value={current.getTotalBalancePercent(account)}
              />
            ))}
          </div>
        ) : (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-10 text-center dark:border-light-dark dark:bg-medium-dark">
            <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-green-50 text-green-700 dark:bg-green-950/50 dark:text-green-300">
              <MdOutlineAccountBalanceWallet aria-hidden="true" size={24} />
            </span>
            <h3 className="mt-4 font-semibold text-slate-900 dark:text-white">No wallets yet</h3>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
              Add a wallet to start keeping track of your money.
            </p>
            <div className="mt-5 flex justify-center">
              <ActionButton />
            </div>
          </div>
        )}
      </section>
    </main>
  );
};

export default Accounts;

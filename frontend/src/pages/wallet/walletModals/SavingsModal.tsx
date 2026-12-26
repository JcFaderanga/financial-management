import { useState } from 'react';
import { IoClose } from 'react-icons/io5';
import { LuPencil, LuPiggyBank, LuPlus, LuTrash2 } from 'react-icons/lu';
import NumberFlow from '@/components/UI/NumberFlow';
import api from '@/lib/api';
import supabase from '@/lib/supabase';
import type { TransactionDetailType, TransactionInfoType, WalletSavingsUpdateResponse } from '@/types/AccountTypes';
import { useTransactionDetails } from '@/hooks/transactionHistory/useTransactionDetails';

type SavingsModalProps = {
  accountName: string;
  accountKey: string | number;
  savings: Record<string, number>;
  onSavingsChange: (savings: Record<string, number>) => void;
  onTransactionRecorded: () => void;
  exit: () => void;
};

type SavingDraft = {
  name: string;
  amount: string;
  originalName: string | null;
};

const SavingsModal = ({
  accountName,
  accountKey,
  savings,
  onSavingsChange,
  onTransactionRecorded,
  exit,
}: SavingsModalProps) => {
  const [savingDraft, setSavingDraft] = useState<SavingDraft | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [deletingName, setDeletingName] = useState<string | null>(null);
  const [error, setError] = useState('');
  const { setTransaction } = useTransactionDetails();
  const totalSavings = Object.values(savings).reduce((total, amount) => total + amount, 0);
  const savingsList = Object.entries(savings);

  const openCreateForm = () => {
    setError('');
    setSavingDraft({ name: '', amount: '', originalName: null });
  };

  const openEditForm = (name: string, amount: number) => {
    setError('');
    setSavingDraft({ name, amount: String(amount), originalName: name });
  };

  const persistSavings = async (
    updatedSavings: Record<string, number>,
    transactionDetail: TransactionDetailType & {
      prev_saving_name: string | null;
      new_saving_name: string | null;
    },
  ) => {
    const transactionInfo: TransactionInfoType = setTransaction({
      transaction_type: 'edit saving',
      transaction_detail: transactionDetail,
      bank_key: accountKey,
    });
    const { data } = await api.patch<WalletSavingsUpdateResponse>('/api/wallets/savings', {
      accountName,
      savings: updatedSavings,
    });
    onSavingsChange(data.savings);

    const { error: historyError } = await supabase
      .from('transaction')
      .insert(transactionInfo);
    if (historyError) {
      console.error('Unable to record savings modification in transaction history:', historyError);
      return 'Savings were updated, but the transaction history could not be recorded.';
    }

    onTransactionRecorded();
    return null;
  };

  const saveSaving = async () => {
    if (!savingDraft) return;

    const name = savingDraft.name.trim();
    const amountText = savingDraft.amount.trim();
    const amount = Number(amountText);

    if (!name) {
      setError('Saving name is required.');
      return;
    }
    if (name.length > 80) {
      setError('Saving name must be 80 characters or fewer.');
      return;
    }
    if (!amountText || !Number.isFinite(amount) || amount < 0) {
      setError('Enter a valid amount greater than or equal to zero.');
      return;
    }
    if (
      name !== savingDraft.originalName
      && Object.prototype.hasOwnProperty.call(savings, name)
    ) {
      setError('A saving with this name already exists.');
      return;
    }

    const previousAmount = savingDraft.originalName ? savings[savingDraft.originalName] : 0;
    if (savingDraft.originalName === name && previousAmount === amount) {
      setSavingDraft(null);
      return;
    }

    const updatedSavings = { ...savings };
    if (savingDraft.originalName && savingDraft.originalName !== name) {
      delete updatedSavings[savingDraft.originalName];
    }
    updatedSavings[name] = amount;

    setIsSaving(true);
    setError('');
    try {
      const historyWarning = await persistSavings(updatedSavings, {
        prev_amount: previousAmount,
        new_amount: amount,
        delta_amount: amount - previousAmount,
        prev_saving_name: savingDraft.originalName,
        new_saving_name: name,
      });
      setSavingDraft(null);
      if (historyWarning) setError(historyWarning);
    } catch (cause) {
      const message = cause instanceof Error ? cause.message : 'Unable to save this saving.';
      setError(message);
      console.error('Error saving wallet savings:', cause);
    } finally {
      setIsSaving(false);
    }
  };

  const deleteSaving = async (name: string) => {
    const updatedSavings = { ...savings };
    delete updatedSavings[name];
    const previousAmount = savings[name];

    setDeletingName(name);
    setError('');
    try {
      const historyWarning = await persistSavings(updatedSavings, {
        prev_amount: previousAmount,
        new_amount: 0,
        delta_amount: -previousAmount,
        prev_saving_name: name,
        new_saving_name: null,
      });
      if (historyWarning) setError(historyWarning);
    } catch (cause) {
      const message = cause instanceof Error ? cause.message : 'Unable to delete this saving.';
      setError(message);
      console.error('Error deleting wallet saving:', cause);
    } finally {
      setDeletingName(null);
    }
  };

  return (
    <section
      role="dialog"
      aria-modal="true"
      aria-labelledby="savings-heading"
      className="max-h-[90dvh] w-full overflow-y-auto rounded-t-3xl bg-white p-5 text-slate-900 shadow-2xl dark:bg-dark dark:text-white sm:rounded-3xl sm:p-6"
    >
      <header className="flex items-start justify-between gap-4">
        <div className="flex items-center gap-3">
          <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-green-50 text-green-700 dark:bg-green-950/50 dark:text-green-300">
            <LuPiggyBank aria-hidden="true" size={22} />
          </span>
          <div>
            <h2 id="savings-heading" className="text-lg font-semibold tracking-tight">
              {savingDraft
                ? savingDraft.originalName ? 'Edit Saving' : 'Add Saving'
                : 'Savings'}
            </h2>
            <p className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">{accountName}</p>
          </div>
        </div>
        <button
          type="button"
          onClick={exit}
          aria-label="Close savings dialog"
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-slate-500 transition hover:bg-slate-100 hover:text-slate-900 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-green-600 dark:text-slate-400 dark:hover:bg-light-dark dark:hover:text-white"
        >
          <IoClose aria-hidden="true" size={22} />
        </button>
      </header>

      {error && (
        <p className="mt-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-900 dark:bg-red-950/30 dark:text-red-300" role="alert">
          {error}
        </p>
      )}

      {savingDraft ? (
        <>
          <button
            type="button"
            onClick={() => setSavingDraft(null)}
            disabled={isSaving}
            className="mt-5 text-sm font-semibold text-green-700 hover:text-green-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-green-600 dark:text-green-300 dark:hover:text-green-200"
          >
            Back to savings
          </button>

          <div className="mt-4 rounded-2xl border border-slate-200 bg-slate-50 p-4 dark:border-light-dark dark:bg-medium-dark">
            <label htmlFor="saving-name" className="text-xs font-medium text-slate-600 dark:text-slate-300">
              Savings name
            </label>
            <input
              id="saving-name"
              type="text"
              maxLength={80}
              value={savingDraft.name}
              onChange={(event) => setSavingDraft((current) => current && { ...current, name: event.target.value })}
              placeholder="e.g. Emergency fund"
              disabled={isSaving}
              className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-green-500 focus:ring-2 focus:ring-green-100 disabled:opacity-60 dark:border-light-dark dark:bg-dark dark:text-white dark:focus:ring-green-950"
            />

            <label htmlFor="saving-amount" className="mt-3 block text-xs font-medium text-slate-600 dark:text-slate-300">
              Amount
            </label>
            <div className="mt-1.5 flex items-center rounded-xl border border-slate-200 bg-white px-3 focus-within:border-green-500 focus-within:ring-2 focus-within:ring-green-100 dark:border-light-dark dark:bg-dark dark:focus-within:ring-green-950">
              <span className="mr-2 text-sm font-semibold text-slate-400">₱</span>
              <input
                id="saving-amount"
                type="number"
                min="0"
                step="any"
                inputMode="decimal"
                value={savingDraft.amount}
                onChange={(event) => setSavingDraft((current) => current && { ...current, amount: event.target.value })}
                placeholder="0.00"
                disabled={isSaving}
                className="w-full bg-transparent py-2.5 text-sm font-semibold tabular-nums text-slate-900 outline-none placeholder:text-slate-400 disabled:opacity-60 dark:text-white"
              />
              <span className="ml-2 text-xs font-semibold uppercase tracking-wide text-slate-400">PHP</span>
            </div>
          </div>

          <button
            type="button"
            onClick={() => void saveSaving()}
            disabled={isSaving}
            className="mt-4 min-h-12 w-full rounded-xl bg-green-600 px-4 text-sm font-semibold text-white transition hover:bg-green-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {isSaving ? 'Saving...' : 'Save saving'}
          </button>
        </>
      ) : (
        <>
          <section className="mt-6 rounded-2xl border border-slate-200 bg-slate-50 p-4 dark:border-light-dark dark:bg-medium-dark" aria-label="Savings overview">
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-sm font-medium text-slate-500 dark:text-slate-400">Total savings</p>
                <p className="mt-1 text-2xl font-semibold tracking-tight tabular-nums text-slate-900 dark:text-white">
                  <NumberFlow value={totalSavings} style="currency" currency="php" />
                </p>
              </div>
            </div>
          </section>

          <div className="mt-5 flex items-center justify-between gap-3">
            <div>
              <h3 className="text-sm font-semibold text-slate-800 dark:text-slate-100">All savings</h3>
              <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">Your savings pots for this account.</p>
            </div>
            <button
              type="button"
              onClick={openCreateForm}
              disabled={isSaving || deletingName !== null}
              className="inline-flex min-h-10 shrink-0 items-center justify-center gap-1.5 rounded-xl bg-green-600 px-3 text-sm font-semibold text-white transition hover:bg-green-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-green-600 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <LuPlus aria-hidden="true" size={17} />
              Add saving
            </button>
          </div>

          {savingsList.length > 0 ? (
            <ul className="mt-3 space-y-2">
              {savingsList.map(([name, amount]) => (
                <li
                  key={name}
                  className="flex items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 dark:border-light-dark dark:bg-medium-dark"
                >
                  <span className="truncate text-sm font-medium text-slate-700 dark:text-slate-200">{name}</span>
                  <div className="flex shrink-0 items-center gap-2">
                    <span className="text-sm font-semibold tabular-nums text-slate-900 dark:text-white">
                      <NumberFlow value={amount} style="currency" currency="php" />
                    </span>
                    <button
                      type="button"
                      onClick={() => openEditForm(name, amount)}
                      disabled={isSaving || deletingName !== null}
                      aria-label={`Edit ${name}`}
                      className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-500 transition hover:bg-green-50 hover:text-green-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-green-600 disabled:cursor-not-allowed disabled:opacity-50 dark:text-slate-400 dark:hover:bg-green-950/30 dark:hover:text-green-300"
                    >
                      <LuPencil aria-hidden="true" size={16} />
                    </button>
                    <button
                      type="button"
                      onClick={() => void deleteSaving(name)}
                      disabled={isSaving || deletingName !== null}
                      aria-label={`Delete ${name}`}
                      className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-400 transition hover:bg-red-50 hover:text-red-600 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-green-600 disabled:cursor-not-allowed disabled:opacity-50 dark:hover:bg-red-950/30"
                    >
                      <LuTrash2 aria-hidden="true" size={16} />
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <div className="mt-3 rounded-2xl border border-dashed border-slate-300 px-4 py-8 text-center dark:border-light-dark">
              <LuPiggyBank aria-hidden="true" className="mx-auto text-slate-400 dark:text-slate-500" size={28} />
              <p className="mt-2 text-sm font-medium text-slate-700 dark:text-slate-200">No savings yet</p>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">Add a saving to get started.</p>
            </div>
          )}

        </>
      )}
    </section>
  );
};

export default SavingsModal;

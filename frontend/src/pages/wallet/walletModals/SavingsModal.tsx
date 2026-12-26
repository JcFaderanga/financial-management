import { useState } from 'react';
import { IoClose } from 'react-icons/io5';
import { LuPiggyBank, LuPlus, LuTrash2 } from 'react-icons/lu';
import NumberFlow from '@/components/UI/NumberFlow';

type SavingsModalProps = {
  accountName: string;
  totalSavings: number;
  exit: () => void;
};

const SavingsModal = ({ accountName, totalSavings, exit }: SavingsModalProps) => {
  const [isAddingSavings, setIsAddingSavings] = useState(false);
  const [savings, setSavings] = useState([{ id: 0, name: '', amount: '' }]);
  const [nextId, setNextId] = useState(1);

  const addSavings = () => {
    setSavings((current) => [...current, { id: nextId, name: '', amount: '' }]);
    setNextId((current) => current + 1);
  };

  const updateSavings = (id: number, field: 'name' | 'amount', value: string) => {
    setSavings((current) =>
      current.map((entry) => (entry.id === id ? { ...entry, [field]: value } : entry)),
    );
  };

  const removeSavings = (id: number) => {
    setSavings((current) => current.length > 1 ? current.filter((entry) => entry.id !== id) : current);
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
              {isAddingSavings ? 'Add Savings' : 'Savings'}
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

      {isAddingSavings ? (
        <>
          <button
            type="button"
            onClick={() => setIsAddingSavings(false)}
            className="mt-5 text-sm font-semibold text-green-700 hover:text-green-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-green-600 dark:text-green-300 dark:hover:text-green-200"
          >
            Back to savings
          </button>

          <div className="mt-4 flex items-center justify-between gap-3">
            <div>
              <h3 className="text-sm font-semibold text-slate-800 dark:text-slate-100">Savings pots</h3>
              <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">Add one or more savings balances.</p>
            </div>
            <span className="rounded-full bg-green-50 px-2.5 py-1 text-xs font-semibold text-green-700 dark:bg-green-950/50 dark:text-green-300">
              {savings.length}
            </span>
          </div>

          <div className="mt-3 space-y-3">
            {savings.map((entry, index) => (
              <div
                key={entry.id}
                className="rounded-2xl border border-slate-200 bg-slate-50 p-4 dark:border-light-dark dark:bg-medium-dark"
              >
                <div className="mb-3 flex items-center justify-between gap-3">
                  <p className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                    Savings {index + 1}
                  </p>
                  <button
                    type="button"
                    onClick={() => removeSavings(entry.id)}
                    disabled={savings.length === 1}
                    aria-label={`Remove savings ${index + 1}`}
                    className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 transition hover:bg-red-50 hover:text-red-600 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-green-600 disabled:cursor-not-allowed disabled:opacity-30 dark:hover:bg-red-950/30"
                  >
                    <LuTrash2 aria-hidden="true" size={16} />
                  </button>
                </div>

                <label htmlFor={`savings-name-${entry.id}`} className="text-xs font-medium text-slate-600 dark:text-slate-300">
                  Savings name
                </label>
                <input
                  id={`savings-name-${entry.id}`}
                  type="text"
                  value={entry.name}
                  onChange={(event) => updateSavings(entry.id, 'name', event.target.value)}
                  placeholder="e.g. Emergency fund"
                  className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-green-500 focus:ring-2 focus:ring-green-100 dark:border-light-dark dark:bg-dark dark:text-white dark:focus:ring-green-950"
                />

                <label htmlFor={`savings-amount-${entry.id}`} className="mt-3 block text-xs font-medium text-slate-600 dark:text-slate-300">
                  Amount
                </label>
                <div className="mt-1.5 flex items-center rounded-xl border border-slate-200 bg-white px-3 focus-within:border-green-500 focus-within:ring-2 focus-within:ring-green-100 dark:border-light-dark dark:bg-dark dark:focus-within:ring-green-950">
                  <span className="mr-2 text-sm font-semibold text-slate-400">₱</span>
                  <input
                    id={`savings-amount-${entry.id}`}
                    type="number"
                    min="0"
                    inputMode="decimal"
                    value={entry.amount}
                    onChange={(event) => updateSavings(entry.id, 'amount', event.target.value)}
                    placeholder="0.00"
                    className="w-full bg-transparent py-2.5 text-sm font-semibold tabular-nums text-slate-900 outline-none placeholder:text-slate-400 dark:text-white"
                  />
                  <span className="ml-2 text-xs font-semibold uppercase tracking-wide text-slate-400">PHP</span>
                </div>
              </div>
            ))}
          </div>

          <button
            type="button"
            onClick={addSavings}
            className="mt-3 inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl border border-dashed border-green-400 text-sm font-semibold text-green-700 transition hover:bg-green-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-green-600 dark:border-green-800 dark:text-green-300 dark:hover:bg-green-950/30"
          >
            <LuPlus aria-hidden="true" size={18} />
            Add another savings
          </button>

          <p className="mt-4 rounded-xl bg-green-50 px-4 py-3 text-sm text-green-800 dark:bg-green-950/30 dark:text-green-300">
            Preview only. Savings will be saved once wallet integration is added.
          </p>

          <button
            type="button"
            disabled
            className="mt-4 min-h-12 w-full cursor-not-allowed rounded-xl bg-green-600 px-4 text-sm font-semibold text-white opacity-50"
          >
            Save savings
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
              <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">Your savings pots will appear here.</p>
            </div>
              <button
                type="button"
                onClick={() => setIsAddingSavings(true)}
                className="inline-flex min-h-10 shrink-0 items-center justify-center gap-1.5 rounded-xl bg-green-600 px-3 text-sm font-semibold text-white transition hover:bg-green-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-green-600"
              >
                <LuPlus aria-hidden="true" size={17} />
                Add saving
              </button>
          </div>

          <div className="mt-3 rounded-2xl border border-dashed border-slate-300 px-4 py-8 text-center dark:border-light-dark">
            <LuPiggyBank aria-hidden="true" className="mx-auto text-slate-400 dark:text-slate-500" size={28} />
            <p className="mt-2 text-sm font-medium text-slate-700 dark:text-slate-200">
              {totalSavings === 0 ? 'No savings yet' : 'Savings details are not available yet'}
            </p>
            {totalSavings === 0 && (
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">Add a saving to get started.</p>
            )}
          </div>
        </>
      )}
    </section>
  );
};

export default SavingsModal;

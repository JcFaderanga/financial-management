import { useState } from 'react';
import SubmitButton from '@/components/button/SubmitButton';
import ModalWrapper from '@/wrapper/ModalWrapper';
import { getCopyDateCreated } from '../copyBills';

type CopyBillsModalProps = {
    months: string[];
    copyDateCreated: string;
    selectedCount: number;
    loading: boolean;
    onClose: () => void;
    onCopy: (targetMonth: string) => Promise<void>;
};

const getMonthLabel = (monthKey: string) => {
    const [year, month] = monthKey.split('-').map(Number);
    return new Date(year, month - 1, 1).toLocaleString('en-US', {
        month: 'long',
        year: 'numeric',
    });
};

const formatDateLabel = (value: string) => {
    const date = new Date(`${value}T00:00:00`);
    if (Number.isNaN(date.getTime())) {
        return value;
    }

    return new Intl.DateTimeFormat('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
    }).format(date);
};

const CopyBillsModal = ({
    months,
    copyDateCreated,
    selectedCount,
    loading,
    onClose,
    onCopy,
}: CopyBillsModalProps) => {
    const [targetMonth, setTargetMonth] = useState(months[0] ?? '');
    const [error, setError] = useState('');
    const targetDateCreated = getCopyDateCreated(copyDateCreated, targetMonth);

    const copy = async () => {
        if (!targetMonth) {
            setError('Choose a target month.');
            return;
        }

        setError('');
        try {
            await onCopy(targetMonth);
        } catch (cause) {
            setError(cause instanceof Error ? cause.message : 'Unable to copy bills.');
        }
    };

    return (
        <ModalWrapper
            close={loading ? undefined : onClose}
            className="overflow-y-auto px-4 py-6"
            classNameChild="my-auto max-h-full w-full max-w-lg overflow-y-auto rounded-2xl bg-white p-5 shadow-xl dark:bg-medium-dark dark:text-white"
        >
            <div role="dialog" aria-modal="true" aria-labelledby="copy-bills-title">
                <div className="flex items-center justify-between gap-4">
                    <h2 id="copy-bills-title" className="text-xl font-bold text-dark dark:text-white">
                        Copy Bills
                    </h2>
                    <button
                        type="button"
                        onClick={onClose}
                        disabled={loading}
                        aria-label="Close copy bills"
                        className="cursor-pointer text-lg text-slate-500 hover:text-slate-800 disabled:cursor-not-allowed dark:hover:text-white"
                    >
                        ✕
                    </button>
                </div>

                <p className="mt-3 text-sm text-slate-600 dark:text-slate-300">
                    Copy {selectedCount} selected {selectedCount === 1 ? 'bill' : 'bills'} to a target month.
                    Due dates will be cleared, status reset to Unpaid, and Paid Dates cleared.
                    Date Created will be {formatDateLabel(targetDateCreated ?? copyDateCreated)} in the target month, using the copy date's day when possible.
                </p>

                <label htmlFor="copy-bills-month" className="mt-4 block text-sm font-medium text-dark dark:text-white">
                    Target month
                </label>
                <select
                    id="copy-bills-month"
                    value={targetMonth}
                    onChange={(event) => {
                        setTargetMonth(event.target.value);
                        setError('');
                    }}
                    disabled={loading || months.length === 0}
                    className="mt-2 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-dark disabled:cursor-not-allowed disabled:opacity-50 dark:border-light-dark dark:bg-medium-dark dark:text-white"
                >
                    {months.length === 0 ? (
                        <option value="">No eligible target month</option>
                    ) : (
                        months.map((month) => (
                            <option key={month} value={month}>{getMonthLabel(month)}</option>
                        ))
                    )}
                </select>

                {error && (
                    <p className="mt-3 text-sm text-red-600 dark:text-red-300" role="alert" aria-live="polite">
                        {error}
                    </p>
                )}

                <div className="mt-5 flex flex-wrap-reverse gap-2 sm:justify-end">
                    <SubmitButton
                        title="Cancel"
                        onClick={onClose}
                        disabled={loading}
                        className="sm:!w-auto !bg-transparent border border-slate-300 text-sm font-semibold hover:bg-gray-100 dark:border-light-dark dark:text-white"
                    />
                    <SubmitButton
                        title={`Copy ${selectedCount} ${selectedCount === 1 ? 'bill' : 'bills'}`}
                        onClick={copy}
                        disabled={loading || months.length === 0 || selectedCount === 0}
                        spinner={loading}
                        className="sm:!w-auto"
                    />
                </div>
            </div>
        </ModalWrapper>
    );
};

export default CopyBillsModal;

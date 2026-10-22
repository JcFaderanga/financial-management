import { useState } from 'react';
import CustomInput from '@/components/inputs/CustomInputs';
import SubmitButton from '@/components/button/SubmitButton';
import ModalWrapper from '@/wrapper/ModalWrapper';

export type BulkBillDateField = 'paid_date' | 'bill_group_date' | 'due_date';

type BulkBillDateModalProps = {
    field: BulkBillDateField;
    selectedCount: number;
    loading: boolean;
    disabledMessage?: string;
    onClose: () => void;
    onSave: (value: string) => Promise<void>;
};

const fieldLabels: Record<BulkBillDateField, string> = {
    paid_date: 'Paid Date',
    bill_group_date: 'Date Created',
    due_date: 'Due Date',
};

const BulkBillDateModal = ({
    field,
    selectedCount,
    loading,
    disabledMessage,
    onClose,
    onSave,
}: BulkBillDateModalProps) => {
    const [value, setValue] = useState('');
    const [error, setError] = useState('');
    const label = fieldLabels[field];

    const save = async () => {
        if (!value) {
            setError(`${label} is required.`);
            return;
        }

        setError('');
        try {
            await onSave(value);
        } catch (cause) {
            setError(cause instanceof Error ? cause.message : `Unable to update ${label.toLowerCase()}.`);
        }
    };

    return (
        <ModalWrapper
            close={loading ? undefined : onClose}
            className="overflow-y-auto px-4 py-6"
            classNameChild="my-auto max-h-full w-full max-w-lg overflow-y-auto rounded-2xl bg-white p-5 shadow-xl dark:bg-medium-dark dark:text-white"
        >
            <div role="dialog" aria-modal="true" aria-labelledby="bulk-bill-date-title">
                <div className="flex items-center justify-between gap-4">
                    <h2 id="bulk-bill-date-title" className="text-xl font-bold text-dark dark:text-white">
                        Update {label}
                    </h2>
                    <button
                        type="button"
                        onClick={onClose}
                        disabled={loading}
                        aria-label="Close date update"
                        className="cursor-pointer text-lg text-slate-500 hover:text-slate-800 disabled:cursor-not-allowed dark:hover:text-white"
                    >
                        ✕
                    </button>
                </div>

                <p className="mt-3 text-sm text-slate-600 dark:text-slate-300">
                    Set the {label.toLowerCase()} for {selectedCount} selected {selectedCount === 1 ? 'bill' : 'bills'}.
                </p>

                <label htmlFor="bulk-bill-date" className="mt-4 block text-sm font-medium text-dark dark:text-white">
                    {label}
                </label>
                <CustomInput
                    id="bulk-bill-date"
                    value={value}
                    type="date"
                    required
                    className="!my-2 rounded-xl border border-slate-300 dark:border-light-dark"
                    onChange={setValue}
                />

                {(disabledMessage || error) && (
                    <p className="mt-2 text-sm text-red-600 dark:text-red-300" role="alert" aria-live="polite">
                        {disabledMessage || error}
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
                        title={`Update ${selectedCount} ${selectedCount === 1 ? 'bill' : 'bills'}`}
                        onClick={save}
                        disabled={loading || Boolean(disabledMessage)}
                        spinner={loading}
                        className="sm:!w-auto"
                    />
                </div>
            </div>
        </ModalWrapper>
    );
};

export default BulkBillDateModal;

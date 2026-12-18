import { useEffect, useMemo, useRef, useState } from 'react';
import { FaPlus, FaUpload } from 'react-icons/fa';
import NumberFlow from '@/components/UI/NumberFlow';
import { useAmountHidden } from '@/store/useAccountStore';
import type { Bill } from './types';
import { formatDateLabel, getBillDisplayStatus, getBillStatusClass, getDueDateClassName, getValidDateValue } from './billDisplay';
import type { BulkBillDateField } from './modals/BulkBillDateModal';

type SortKey = 'name' | 'amount' | 'dueDate' | 'paidDate' | 'dateCreated';
type SortDirection = 'asc' | 'desc';

type BillTableData = {
    bills: Bill[];
    loading: boolean;
    monthLabel: string;
    todayValue: string;
    selectedBillIds: string[];
    visibleBillIds: string[];
    actionsDisabled: boolean;
};

export type BillTableAction =
    | { type: 'selection-change'; billIds: string[] }
    | { type: 'create' }
    | { type: 'bulk-upload' }
    | { type: 'open-bill'; bill: Bill }
    | { type: 'bulk-payment' }
    | { type: 'bulk-date'; field: BulkBillDateField }
    | { type: 'copy-bills' }
    | { type: 'delete-bills' };

type BillTableProps = {
    data: BillTableData;
    onAction: (action: BillTableAction) => void;
};

const BillTable = ({ data, onAction }: BillTableProps) => {
    const {
        bills,
        loading,
        monthLabel,
        todayValue,
        selectedBillIds,
        visibleBillIds,
        actionsDisabled,
    } = data;
    const { isAmountHidden } = useAmountHidden();
    const [sortKey, setSortKey] = useState<SortKey>('name');
    const [sortDirection, setSortDirection] = useState<SortDirection>('asc');
    const selectAllRef = useRef<HTMLInputElement>(null);
    const longPressTimerRef = useRef<number | null>(null);
    const longPressTriggeredBillIdRef = useRef<string | null>(null);
    const allVisibleBillsSelected = bills.length > 0 && selectedBillIds.length === bills.length;
    const someVisibleBillsSelected = selectedBillIds.length > 0;
    const selectionMode = selectedBillIds.length > 0;

    useEffect(() => {
        if (selectAllRef.current) {
            selectAllRef.current.indeterminate = someVisibleBillsSelected && !allVisibleBillsSelected;
        }
    }, [allVisibleBillsSelected, someVisibleBillsSelected]);

    useEffect(() => () => {
        if (longPressTimerRef.current !== null) {
            window.clearTimeout(longPressTimerRef.current);
        }
    }, []);

    const sortedBills = useMemo(() => {
        const getSortableDate = (bill: Bill) => {
            const value = sortKey === 'dueDate' ? bill.dueDate : sortKey === 'paidDate' ? bill.paidDate : bill.dateCreated;
            return getValidDateValue(value ?? '');
        };

        return [...bills].sort((first, second) => {
            let comparison = 0;

            if (sortKey === 'name') {
                comparison = first.name.localeCompare(second.name);
            } else if (sortKey === 'amount') {
                comparison = first.amount - second.amount;
            } else if (sortKey === 'dueDate' || sortKey === 'paidDate') {
                const firstDate = getSortableDate(first);
                const secondDate = getSortableDate(second);
                if (!firstDate || !secondDate) {
                    return firstDate ? -1 : secondDate ? 1 : 0;
                }
                comparison = firstDate.localeCompare(secondDate);
            } else {
                comparison = first.dateCreated.localeCompare(second.dateCreated);
            }

            return sortDirection === 'asc' ? comparison : -comparison;
        });
    }, [bills, sortDirection, sortKey]);

    const updateSort = (key: SortKey) => {
        if (sortKey === key) {
            setSortDirection((current) => current === 'asc' ? 'desc' : 'asc');
        } else {
            setSortKey(key);
            setSortDirection('asc');
        }
    };

    const sortHeader = (label: string, key: SortKey) => (
        <button
            type="button"
            onClick={() => updateSort(key)}
            className="inline-flex cursor-pointer items-center gap-1 whitespace-nowrap"
            aria-label={`Sort by ${label}`}
        >
            {label}
            <span aria-hidden="true">{sortKey === key ? (sortDirection === 'asc' ? '↑' : '↓') : '↕'}</span>
        </button>
    );

    const clearLongPressTimer = () => {
        if (longPressTimerRef.current !== null) {
            window.clearTimeout(longPressTimerRef.current);
            longPressTimerRef.current = null;
        }
    };

    const toggleBillSelection = (billId: string) => {
        onAction({
            type: 'selection-change',
            billIds: selectedBillIds.includes(billId)
                ? selectedBillIds.filter((id) => id !== billId)
                : [...selectedBillIds, billId],
        });
    };

    const handleMobileBillClick = (bill: Bill) => {
        if (longPressTriggeredBillIdRef.current === bill.id) {
            longPressTriggeredBillIdRef.current = null;
            return;
        }

        if (selectionMode) {
            toggleBillSelection(bill.id);
        } else {
            onAction({ type: 'open-bill', bill });
        }
    };

    return (
        <>
            <div className="mb-3 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                <p className="text-sm text-slate-500 dark:text-slate-300">
                    {selectedBillIds.length > 0 ? `${selectedBillIds.length} selected` : ''}
                </p>

                <div className="flex flex-wrap gap-2">
                    <button
                        type="button"
                        onClick={() => onAction({ type: 'create' })}
                        disabled={actionsDisabled}
                        className="flex cursor-pointer items-center justify-center gap-2 rounded-xl bg-blue-500 px-4 py-2 text-sm font-semibold text-white transition hover:bg-blue-600"
                    >
                        <FaPlus size={12} />
                        Add Bill
                    </button>
                    <button
                        type="button"
                        onClick={() => onAction({ type: 'bulk-upload' })}
                        disabled={actionsDisabled}
                        className="flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-blue-500 px-4 py-2 text-sm font-semibold text-blue-600 transition hover:bg-blue-500/10 disabled:cursor-not-allowed disabled:opacity-50 dark:text-blue-400"
                    >
                        <FaUpload size={12} />
                        Bulk Upload
                    </button>
                    {selectionMode && (
                        <select
                            aria-label="Bulk actions"
                            value=""
                            disabled={actionsDisabled}
                            onChange={(event) => {
                                if (event.target.value === 'update') onAction({ type: 'bulk-payment' });
                                if (event.target.value === 'paid-date') onAction({ type: 'bulk-date', field: 'paid_date' });
                                if (event.target.value === 'created-date') onAction({ type: 'bulk-date', field: 'bill_group_date' });
                                if (event.target.value === 'due-date') onAction({ type: 'bulk-date', field: 'due_date' });
                                if (event.target.value === 'copy') onAction({ type: 'copy-bills' });
                                if (event.target.value === 'delete') onAction({ type: 'delete-bills' });
                            }}
                            className="cursor-pointer rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-dark disabled:cursor-not-allowed disabled:opacity-50 dark:border-light-dark dark:bg-medium-dark dark:text-white"
                        >
                            <option value="" disabled>Bulk actions</option>
                            <option value="update">Update Status</option>
                            <option value="paid-date">Update Paid Date</option>
                            <option value="created-date">Update Date Created</option>
                            <option value="due-date">Update Due Date</option>
                            <option value="copy">Copy bills</option>
                            <option value="delete">Delete Bills</option>
                        </select>
                    )}
                </div>
            </div>

            <div className="hidden overflow-x-auto rounded-2xl border border-slate-200 bg-white dark:border-light-dark dark:bg-medium-dark md:block">
                <table className="w-full min-w-[980px] border-collapse text-left text-sm">
                    <thead className="bg-slate-100 dark:bg-light-dark">
                        <tr>
                            <th className="whitespace-nowrap px-4 py-3 font-semibold text-dark dark:text-white">
                                <label className="inline-flex cursor-pointer items-center gap-2">
                                    <input
                                        ref={selectAllRef}
                                        type="checkbox"
                                        checked={allVisibleBillsSelected}
                                        onClick={(event) => event.stopPropagation()}
                                        onChange={(event) => onAction({
                                            type: 'selection-change',
                                            billIds: event.target.checked ? visibleBillIds : [],
                                        })}
                                        aria-label="Select all displayed bills"
                                        className="cursor-pointer accent-blue-500"
                                    />
                                </label>
                            </th>
                            <th className="whitespace-nowrap px-4 py-3 font-semibold text-dark dark:text-white">{sortHeader('Bill Name', 'name')}</th>
                            <th className="whitespace-nowrap px-4 py-3 font-semibold text-dark dark:text-white">{sortHeader('Bill Amount', 'amount')}</th>
                            <th className="whitespace-nowrap px-4 py-3 font-semibold text-dark dark:text-white">Status</th>
                            <th className="whitespace-nowrap px-4 py-3 font-semibold text-dark dark:text-white">{sortHeader('Due Date', 'dueDate')}</th>
                            <th className="whitespace-nowrap px-4 py-3 font-semibold text-dark dark:text-white">{sortHeader('Paid Date', 'paidDate')}</th>
                            <th className="whitespace-nowrap px-4 py-3 font-semibold text-dark dark:text-white">{sortHeader('Date Created', 'dateCreated')}</th>
                        </tr>
                    </thead>
                    <tbody>
                        {loading ? (
                            <tr>
                                <td colSpan={7} className="px-4 py-8 text-center text-slate-500 dark:text-slate-300">
                                    Loading bills for {monthLabel}...
                                </td>
                            </tr>
                        ) : bills.length === 0 ? (
                            <tr>
                                <td colSpan={7} className="px-4 py-8 text-center text-slate-500 dark:text-slate-300">
                                    No bills for {monthLabel}.
                                </td>
                            </tr>
                        ) : (
                            sortedBills.map((bill) => {
                                const displayedPaymentMethod = bill.customPaymentMethod || bill.paymentMethod || '—';
                                const displayStatus = getBillDisplayStatus(bill, todayValue);
                                const dueDateClassName = getDueDateClassName(bill.status, bill.dueDate, todayValue);
                                return (
                                    <tr
                                        key={bill.id}
                                        onClick={() => onAction({ type: 'open-bill', bill })}
                                        onKeyDown={(event) => {
                                            if (event.target === event.currentTarget && (event.key === 'Enter' || event.key === ' ')) {
                                                event.preventDefault();
                                                onAction({ type: 'open-bill', bill });
                                            }
                                        }}
                                        tabIndex={0}
                                        className="cursor-pointer border-t border-slate-200 hover:bg-slate-50 dark:border-light-dark dark:hover:bg-light-dark"
                                    >
                                        <td className="whitespace-nowrap px-4 py-3" onClick={(event) => event.stopPropagation()}>
                                            <input
                                                type="checkbox"
                                                checked={selectedBillIds.includes(bill.id)}
                                                onClick={(event) => event.stopPropagation()}
                                                onChange={(event) => {
                                                    onAction({
                                                        type: 'selection-change',
                                                        billIds: event.target.checked
                                                            ? Array.from(new Set([...selectedBillIds, bill.id]))
                                                            : selectedBillIds.filter((id) => id !== bill.id),
                                                    });
                                                }}
                                                aria-label={`Select ${bill.name}`}
                                                className="cursor-pointer accent-blue-500"
                                            />
                                        </td>
                                        <td className="whitespace-nowrap px-4 py-3 font-medium text-dark dark:text-white">{bill.name}</td>
                                        <td className="whitespace-nowrap px-4 py-3 text-dark dark:text-white">
                                            {isAmountHidden ? '*****' : <NumberFlow value={bill.amount} style="currency" currency="php" />}
                                        </td>
                                        <td className="whitespace-nowrap px-4 py-3">
                                            <span className={`inline-flex min-w-[170px] rounded-lg px-2 py-2 text-xs font-semibold ${getBillStatusClass(displayStatus)}`}>
                                                {displayStatus === 'paid'
                                                    ? `Paid using ${displayedPaymentMethod}`
                                                    : displayStatus === 'past-due' ? 'Past due' : 'Unpaid'}
                                            </span>
                                        </td>
                                        <td className={`whitespace-nowrap px-4 py-3 ${dueDateClassName || 'text-dark dark:text-white'}`}>
                                            {formatDateLabel(bill.dueDate)}
                                        </td>
                                        <td className="whitespace-nowrap px-4 py-3 text-dark dark:text-white">
                                            {bill.status === 'paid' ? formatDateLabel(bill.paidDate) : <span className="text-slate-400">—</span>}
                                        </td>
                                        <td className="whitespace-nowrap px-4 py-3 text-dark dark:text-white">
                                            {formatDateLabel(bill.dateCreated)}
                                        </td>
                                    </tr>
                                );
                            })
                        )}
                    </tbody>
                </table>
            </div>

            <section id="mobile-view" className="space-y-2 py-2 md:hidden" aria-label="Bills">
                {loading ? (
                    <p className="rounded-2xl border border-slate-200 bg-white p-4 text-center text-sm text-slate-500 dark:border-light-dark dark:bg-medium-dark dark:text-slate-300">
                        Loading bills for {monthLabel}...
                    </p>
                ) : bills.length === 0 ? (
                    <p className="rounded-2xl border border-slate-200 bg-white p-4 text-center text-sm text-slate-500 dark:border-light-dark dark:bg-medium-dark dark:text-slate-300">
                        No bills for {monthLabel}.
                    </p>
                ) : (
                    sortedBills.map((bill) => {
                        const selected = selectedBillIds.includes(bill.id);
                        const displayedPaymentMethod = bill.customPaymentMethod || bill.paymentMethod || '—';
                        const displayStatus = getBillDisplayStatus(bill, todayValue);
                        const dueDateClassName = getDueDateClassName(bill.status, bill.dueDate, todayValue);
                        const dueDateColorClassName = dueDateClassName
                            ? `${dueDateClassName} ${dueDateClassName.replace('text-', 'border-')}`
                            : 'border-slate-200 text-slate-500 dark:border-light-dark dark:text-slate-300';

                        return (
                            <article
                                key={bill.id}
                                role="button"
                                tabIndex={0}
                                aria-pressed={selectionMode ? selected : undefined}
                                onClick={() => handleMobileBillClick(bill)}
                                onKeyDown={(event) => {
                                    if (event.target === event.currentTarget && (event.key === 'Enter' || event.key === ' ')) {
                                        event.preventDefault();
                                        handleMobileBillClick(bill);
                                    }
                                }}
                                onPointerDown={(event) => {
                                    clearLongPressTimer();
                                    longPressTriggeredBillIdRef.current = null;
                                    if (event.pointerType !== 'touch' || selectionMode) return;

                                    longPressTimerRef.current = window.setTimeout(() => {
                                        longPressTriggeredBillIdRef.current = bill.id;
                                        longPressTimerRef.current = null;
                                        toggleBillSelection(bill.id);
                                    }, 500);
                                }}
                                onPointerUp={clearLongPressTimer}
                                onPointerCancel={clearLongPressTimer}
                                onPointerLeave={clearLongPressTimer}
                                className={`my-3 cursor-pointer select-none rounded-2xl p-4 text-left transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-blue-500 ${
                                    selected
                                        ? 'bg-blue-100 dark:bg-blue-900/40'
                                        : 'border border-slate-200 bg-white dark:border-light-dark dark:bg-medium-dark'
                                }`}
                            >
                                <div className="flex items-center justify-between gap-2">
                                    <strong className="text-md text-slate-700 dark:text-slate-200">{bill.name}</strong>
                                    <span className={`shrink-0 rounded-md px-2 py-1 text-center text-xs ${getBillStatusClass(displayStatus)}`}>
                                        {displayStatus === 'paid'
                                            ? `Paid using ${displayedPaymentMethod}`
                                            : displayStatus === 'past-due' ? 'Past due' : 'Unpaid'}
                                    </span>
                                </div>
                                            
                                <div className="flex justify-between text-xs tracking-wide py-1">
                                    <p className="text-sm tracking-wide text-slate-600 dark:text-slate-300">
                                    {isAmountHidden ? '*****' : <NumberFlow value={bill.amount} style="currency" currency="php" />}
                                    </p>
                                    {bill.status === 'paid' && (
                                        <span className="rounded px-1 py-0.5 text-green-500">
                                        {formatDateLabel(bill.paidDate)}
                                        </span>
                                    )}
                                </div>
                                
                                {
                                    bill.dueDate && (
                                        <div className="mt-2 flex flex-wrap gap-2 text-xs tracking-wide">
                                    <span className={`rounded border px-1 py-0.5 ${dueDateColorClassName}`}>
                                        Due: {formatDateLabel(bill.dueDate)}
                                    </span>
                                </div>
                                    )
                                }
                            </article>
                        );
                    })
                )}
            </section>
        </>
    );
};

export default BillTable;

import { useEffect, useMemo, useRef, useState } from 'react';
import SubmitButton from '@/components/button/SubmitButton';
import ModalWrapper from '@/wrapper/ModalWrapper';
import type { BulkInsertBillsResult } from '@/hooks/bills/useBulkInsertBills';
import type { BulkBill } from '@/hooks/bills/types';
import {
    downloadTemplate,
    parseBillFile,
    type BillPreviewRow,
} from '../bulkUpload';

type BulkBillUploadModalProps = {
    loading: boolean;
    onClose: () => void;
    onImport: (bills: BulkBill[]) => Promise<BulkInsertBillsResult>;
};

const BulkBillUploadModal = ({ loading, onClose, onImport }: BulkBillUploadModalProps) => {
    const [file, setFile] = useState<File | null>(null);
    const [rows, setRows] = useState<BillPreviewRow[]>([]);
    const [fileError, setFileError] = useState('');
    const [importError, setImportError] = useState('');
    const [dragging, setDragging] = useState(false);
    const fileInputRef = useRef<HTMLInputElement>(null);
    const parseRequestRef = useRef(0);
    const dialogRef = useRef<HTMLDivElement>(null);
    const closeButtonRef = useRef<HTMLButtonElement>(null);
    const validBills = useMemo(
        () => rows.flatMap((row) => row.bill ? [row.bill] : []),
        [rows],
    );
    const invalidCount = rows.length - validBills.length;
    const loadingRef = useRef(loading);
    const onCloseRef = useRef(onClose);
    loadingRef.current = loading;
    onCloseRef.current = onClose;

    useEffect(() => {
        const previousFocus = document.activeElement instanceof HTMLElement
            ? document.activeElement
            : null;
        closeButtonRef.current?.focus();

        const onKeyDown = (event: KeyboardEvent) => {
            if (event.key === 'Escape' && !loadingRef.current) {
                onCloseRef.current();
                return;
            }

            if (event.key !== 'Tab') {
                return;
            }

            const focusable = dialogRef.current?.querySelectorAll<HTMLElement>(
                'button:not(:disabled), input:not(:disabled), [tabindex]:not([tabindex="-1"])',
            );
            if (!focusable?.length) {
                return;
            }

            const first = focusable[0];
            const last = focusable[focusable.length - 1];
            if (event.shiftKey && document.activeElement === first) {
                event.preventDefault();
                last.focus();
            } else if (!event.shiftKey && document.activeElement === last) {
                event.preventDefault();
                first.focus();
            }
        };

        document.addEventListener('keydown', onKeyDown);
        return () => {
            document.removeEventListener('keydown', onKeyDown);
            previousFocus?.focus();
        };
    }, []);

    const clearFile = () => {
        parseRequestRef.current += 1;
        setFile(null);
        setRows([]);
        setFileError('');
        setImportError('');
        if (fileInputRef.current) {
            fileInputRef.current.value = '';
        }
    };

    const handleFiles = async (files: FileList | File[]) => {
        const requestId = ++parseRequestRef.current;
        setImportError('');
        if (files.length !== 1) {
            setFile(null);
            setRows([]);
            setFileError('Choose one file at a time.');
            if (fileInputRef.current) {
                fileInputRef.current.value = '';
            }
            return;
        }

        const selectedFile = files[0];
        setFile(selectedFile);
        setRows([]);
        setFileError('');

        try {
            const parsedRows = await parseBillFile(selectedFile);
            if (requestId === parseRequestRef.current) {
                setRows(parsedRows);
            }
        } catch (cause) {
            if (requestId === parseRequestRef.current) {
                setFileError(cause instanceof Error
                    ? cause.message
                    : 'Unable to read this file. Choose a valid CSV or Excel file.');
            }
        }
    };

    const handleImport = async () => {
        setImportError('');
        try {
            const result = await onImport(validBills);
            if (result.failed.length > 0) {
                const reasons = result.failed
                    .map(({ row, reason }) => `Row ${row}: ${reason}`)
                    .join(' ');
                setImportError(`${result.failed.length} row(s) failed on the server. ${reasons}`);
            }
        } catch (cause) {
            setImportError(cause instanceof Error ? cause.message : 'Unable to import bills.');
        }
    };

    return (
        <ModalWrapper
            close={loading ? undefined : onClose}
            className="overflow-y-auto px-4 py-6"
            classNameChild="my-auto max-h-full w-full max-w-4xl overflow-y-auto rounded-2xl bg-white p-5 shadow-xl dark:bg-medium-dark dark:text-white"
        >
            <div
                ref={dialogRef}
                role="dialog"
                aria-modal="true"
                aria-labelledby="bulk-bill-upload-title"
                className="outline-none"
            >
                <div className="flex items-center justify-between gap-4">
                    <h2 id="bulk-bill-upload-title" className="text-xl font-bold text-dark dark:text-white">
                        Bulk Upload Bills
                    </h2>
                    <button
                        ref={closeButtonRef}
                        type="button"
                        onClick={onClose}
                        disabled={loading}
                        aria-label="Close bulk upload"
                        className="cursor-pointer text-lg text-slate-500 hover:text-slate-800 disabled:cursor-not-allowed dark:hover:text-white"
                    >
                        ✕
                    </button>
                </div>

                <p id="bulk-upload-hint" className="mt-3 text-sm text-slate-600 dark:text-slate-300">
                    Required columns: bill name and bill amount. Date Created and Due Date are optional; when provided, use YYYY-MM-DD.
                </p>

                <button
                    type="button"
                    disabled={loading}
                    aria-describedby={`bulk-upload-hint bulk-upload-allowed${fileError ? ' bulk-upload-error' : ''}`}
                    aria-invalid={Boolean(fileError)}
                    onClick={() => fileInputRef.current?.click()}
                    onDragOver={(event) => {
                        event.preventDefault();
                        setDragging(true);
                    }}
                    onDragLeave={() => setDragging(false)}
                    onDrop={(event) => {
                        event.preventDefault();
                        setDragging(false);
                        void handleFiles(event.dataTransfer.files);
                    }}
                    className={`mt-4 flex min-h-32 w-full cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed px-4 py-6 text-center transition disabled:cursor-not-allowed ${
                        fileError
                            ? 'border-red-500 bg-red-500/10'
                            : dragging
                                ? 'border-blue-500 bg-blue-500/10'
                                : file
                                    ? 'border-green-500 bg-green-500/10'
                                    : 'border-slate-300 hover:border-blue-500 dark:border-light-dark'
                    }`}
                >
                    <span className="font-semibold text-dark dark:text-white">
                        {file ? file.name : 'Drop a file here or click to browse'}
                    </span>
                    <span id="bulk-upload-allowed" className="mt-1 text-sm text-slate-500 dark:text-slate-300">
                        .csv, .xlsx (max 2 MB, max 500 rows)
                    </span>
                </button>
                <input
                    ref={fileInputRef}
                    type="file"
                    accept=".csv,.xlsx,text/csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
                    aria-label="Choose a CSV or Excel file"
                    disabled={loading}
                    className="sr-only"
                    tabIndex={-1}
                    onChange={(event) => {
                        if (event.currentTarget.files) {
                            void handleFiles(event.currentTarget.files);
                        }
                    }}
                />

                {file && (
                    <div className="mt-2 flex items-center justify-between gap-3 text-sm">
                        <span className="truncate text-slate-500 dark:text-slate-300">{file.name}</span>
                        <button
                            type="button"
                            disabled={loading}
                            onClick={clearFile}
                            className="cursor-pointer font-semibold text-blue-600 hover:text-blue-700 disabled:cursor-not-allowed dark:text-blue-400"
                        >
                            Remove file
                        </button>
                    </div>
                )}

                <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
                    <p className="text-sm text-slate-500 dark:text-slate-300">
                        New bills will be marked Unpaid. Missing Date Created defaults to today; missing Due Date stays blank. Duplicate name and due-date rows are flagged as errors.
                    </p>
                    <div className="flex flex-wrap gap-2">
                        <button
                            type="button"
                            onClick={() => void downloadTemplate('csv')}
                            disabled={loading}
                            className="cursor-pointer rounded-xl border border-slate-300 px-4 py-2 text-sm font-semibold text-dark hover:bg-slate-50 disabled:cursor-not-allowed dark:border-light-dark dark:text-white dark:hover:bg-light-dark"
                        >
                            Download CSV Template
                        </button>
                        <button
                            type="button"
                            onClick={() => void downloadTemplate('xlsx')}
                            disabled={loading}
                            className="cursor-pointer rounded-xl border border-slate-300 px-4 py-2 text-sm font-semibold text-dark hover:bg-slate-50 disabled:cursor-not-allowed dark:border-light-dark dark:text-white dark:hover:bg-light-dark"
                        >
                            Download Excel Template
                        </button>
                    </div>
                </div>

                {fileError && (
                    <p id="bulk-upload-error" className="mt-3 text-sm text-red-600 dark:text-red-300" role="alert" aria-live="polite">
                        {fileError}
                    </p>
                )}
                {importError && (
                    <p className="mt-3 whitespace-pre-wrap text-sm text-red-600 dark:text-red-300" role="alert" aria-live="polite">
                        {importError}
                    </p>
                )}

                {rows.length > 0 && (
                    <>
                        <p className="mt-4 text-sm font-semibold text-dark dark:text-white" aria-live="polite">
                            {validBills.length} valid, {invalidCount} with errors
                        </p>
                        <div className="mt-2 max-h-72 overflow-auto rounded-xl border border-slate-200 dark:border-light-dark">
                            <table className="w-full min-w-[840px] border-collapse text-left text-sm">
                                <thead className="sticky top-0 bg-slate-100 dark:bg-light-dark">
                                    <tr>
                                        <th className="px-3 py-2">Row</th>
                                        <th className="px-3 py-2">Bill Name</th>
                                        <th className="px-3 py-2">Bill Amount</th>
                                        <th className="px-3 py-2">Date Created</th>
                                        <th className="px-3 py-2">Due Date</th>
                                        <th className="px-3 py-2">Status</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {rows.map((row) => (
                                        <tr
                                            key={row.row}
                                            className={row.errors.length > 0
                                                ? 'border-t border-red-200 bg-red-500/10 dark:border-red-900'
                                                : 'border-t border-slate-200 dark:border-light-dark'}
                                        >
                                            <td className="px-3 py-2 align-top">{row.row}</td>
                                            <td className="px-3 py-2 align-top">{row.name || '—'}</td>
                                            <td className="px-3 py-2 align-top">{row.amount || '—'}</td>
                                            <td className="px-3 py-2 align-top">{row.dateCreated || '—'}</td>
                                            <td className="px-3 py-2 align-top">{row.dueDate || '—'}</td>
                                            <td className="px-3 py-2 align-top">
                                                {row.errors.length === 0
                                                    ? 'Valid'
                                                    : `Error: ${row.errors.join('; ')}`}
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </>
                )}

                <div className="mt-5 flex flex-wrap-reverse gap-2 sm:justify-end">
                    <SubmitButton
                        title="Cancel"
                        onClick={onClose}
                        disabled={loading}
                        className="sm:!w-auto !bg-transparent border border-slate-300 text-sm font-semibold hover:bg-gray-100 dark:border-light-dark dark:text-white"
                    />
                    <SubmitButton
                        title={`Import ${validBills.length} bills`}
                        onClick={handleImport}
                        disabled={loading || validBills.length === 0}
                        spinner={loading}
                        className="sm:!w-auto"
                    />
                </div>
            </div>
        </ModalWrapper>
    );
};

export default BulkBillUploadModal;

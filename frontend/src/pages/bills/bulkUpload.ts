import Papa from 'papaparse';
import type { BulkBill } from '@/hooks/bills/types';

type RawBillRow = {
    row: number;
    name: unknown;
    amount: unknown;
    dateCreated: unknown;
    dueDate: unknown;
};

export type BillPreviewRow = {
    row: number;
    name: string;
    amount: string;
    dateCreated: string;
    dueDate: string;
    bill: BulkBill | null;
    errors: string[];
};

const MAX_FILE_SIZE = 2 * 1024 * 1024;
const MAX_ROWS = 500;
const REQUIRED_COLUMNS = ['bill name', 'bill amount'] as const;
const OPTIONAL_COLUMNS = ['date created', 'due date'] as const;

const isBlank = (value: unknown) => value === null
    || value === undefined
    || (typeof value === 'string' && value.trim() === '');

const cellLabel = (value: unknown) => value === null || value === undefined ? '' : String(value).trim();

const isCalendarDate = (value: string) => {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
        return false;
    }

    const [year, month, day] = value.split('-').map(Number);
    const date = new Date(0);
    date.setUTCFullYear(year, month - 1, day);
    return date.getUTCFullYear() === year
        && date.getUTCMonth() === month - 1
        && date.getUTCDate() === day;
};

const excelSerialToDate = (value: number, date1904 = false) => {
    const wholeDays = Math.floor(value);
    if (!Number.isSafeInteger(wholeDays) || wholeDays < 0 || (!date1904 && wholeDays === 60)) {
        return null;
    }

    const adjustedDays = wholeDays - (!date1904 && wholeDays > 60 ? 1 : 0);
    const epoch = date1904
        ? Date.UTC(1904, 0, 1)
        : Date.UTC(1899, 11, 31);
    const date = new Date(epoch + adjustedDays * 86_400_000);
    if (!Number.isFinite(date.getTime()) || date.getUTCFullYear() > 9999) {
        return null;
    }

    return `${String(date.getUTCFullYear()).padStart(4, '0')}-${String(date.getUTCMonth() + 1).padStart(2, '0')}-${String(date.getUTCDate()).padStart(2, '0')}`;
};

const normalizeDueDate = (value: unknown, date1904: boolean) => {
    if (typeof value === 'number' && Number.isFinite(value)) {
        return excelSerialToDate(value, date1904);
    }

    if (typeof value !== 'string') {
        return null;
    }

    const date = value.trim();
    return isCalendarDate(date) ? date : null;
};

const normalizeAmount = (value: unknown) => {
    if (typeof value === 'number') {
        if (!Number.isFinite(value) || Math.abs(value * 100 - Math.round(value * 100)) > Number.EPSILON * Math.abs(value * 100) * 4) {
            return null;
        }
        return value;
    }

    if (typeof value !== 'string') {
        return null;
    }

    const normalized = value.trim().replace(/\p{Sc}/gu, '').replace(/,/g, '').replace(/\s/g, '');
    if (!/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)$/.test(normalized)) {
        return null;
    }

    const decimalPart = normalized.split('.')[1] ?? '';
    if (decimalPart.length > 2) {
        return null;
    }

    const amount = Number(normalized);
    return Number.isFinite(amount) ? amount : null;
};

export const validateBillRows = (rows: RawBillRow[], date1904 = false): BillPreviewRow[] => {
    const seen = new Set<string>();

    return rows.map(({ row, name: rawName, amount: rawAmount, dateCreated: rawDateCreated, dueDate: rawDueDate }) => {
        const name = cellLabel(rawName);
        const amountLabel = cellLabel(rawAmount);
        const dateCreatedLabel = cellLabel(rawDateCreated);
        const dueDateLabel = cellLabel(rawDueDate);
        const errors: string[] = [];
        const normalizedName = typeof rawName === 'string' || typeof rawName === 'number'
            ? String(rawName).trim()
            : '';
        const amount = normalizeAmount(rawAmount);
        const dateCreated = normalizeDueDate(rawDateCreated, date1904);
        const dueDate = normalizeDueDate(rawDueDate, date1904);

        if (!normalizedName) {
            errors.push('bill name is required');
        } else if (normalizedName.length > 255) {
            errors.push('bill name must be 255 characters or fewer');
        }

        if (amount === null) {
            errors.push('bill amount must be a number with at most 2 decimals');
        } else if (amount <= 0) {
            errors.push('bill amount must be a positive number');
        }

        if (!dueDate) {
            if (!isBlank(rawDueDate)) {
                errors.push('due date must be a valid YYYY-MM-DD date');
            }
        }

        if (!dateCreated) {
            if (!isBlank(rawDateCreated)) {
                errors.push('date created must be a valid YYYY-MM-DD date');
            }
        }

        if (normalizedName && dueDate !== null) {
            const duplicateKey = `${normalizedName.toLowerCase()}\u0000${dueDate}`;
            if (seen.has(duplicateKey)) {
                errors.push('duplicate bill name and due date');
            } else {
                seen.add(duplicateKey);
            }
        }

        const bill = errors.length === 0 && amount !== null
            ? { name: normalizedName, amount, dateCreated, dueDate }
            : null;

        return {
            row,
            name,
            amount: amountLabel,
            dateCreated: dateCreated ?? (isBlank(rawDateCreated) ? '' : dateCreatedLabel),
            dueDate: dueDate ?? (isBlank(rawDueDate) ? '' : dueDateLabel),
            bill,
            errors,
        };
    });
};

const validateFileType = (file: File, extension: string) => {
    const mimeType = file.type.toLocaleLowerCase();
    const acceptedMimeTypes = extension === '.csv'
        ? ['text/csv', 'application/csv', 'application/vnd.ms-excel', 'text/plain']
        : ['application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'];

    if (!['.csv', '.xlsx'].includes(extension) || (mimeType && !acceptedMimeTypes.includes(mimeType))) {
        throw new Error('Choose a .csv or .xlsx file with a supported file type.');
    }
};

const parseGrid = async (file: File, extension: string): Promise<{ rows: unknown[][]; date1904: boolean }> => {
    try {
        if (extension === '.csv') {
            const content = (await file.text()).replace(/^\uFEFF/, '');
            const result = Papa.parse<string[]>(content, {
                delimiter: '',
                header: false,
                skipEmptyLines: false,
            });

            if (result.errors.length > 0) {
                throw new Error(`Unable to read the CSV file: ${result.errors[0].message}`);
            }

            return { rows: result.data, date1904: false };
        }

        const XLSX = await import('xlsx');
        const workbook = XLSX.read(await file.arrayBuffer(), { type: 'array', cellDates: false });
        const firstSheetName = workbook.SheetNames[0];
        const firstSheet = firstSheetName ? workbook.Sheets[firstSheetName] : undefined;
        if (!firstSheet) {
            return { rows: [], date1904: false };
        }

        return {
            rows: XLSX.utils.sheet_to_json<unknown[]>(firstSheet, {
                header: 1,
                raw: true,
                defval: '',
                blankrows: true,
            }),
            date1904: workbook.Workbook?.WBProps?.date1904 === true,
        };
    } catch (cause) {
        if (cause instanceof Error && cause.message.startsWith('Unable to read')) {
            throw cause;
        }
        throw new Error('Unable to read this file. Check that it is a valid CSV or Excel workbook.');
    }
};

export const parseBillFile = async (file: File): Promise<BillPreviewRow[]> => {
    if (file.size > MAX_FILE_SIZE) {
        throw new Error('The selected file is larger than 2 MB.');
    }

    const extension = file.name.slice(file.name.lastIndexOf('.')).toLocaleLowerCase();
    validateFileType(file, extension);

    if (file.size === 0) {
        throw new Error('The selected file is empty.');
    }

    try {
        const { rows: grid, date1904 } = await parseGrid(file, extension);
        if (grid.length === 0) {
            throw new Error('The file has no data rows.');
        }

        if (!Array.isArray(grid[0])) {
            throw new Error('The file has no readable header row.');
        }
        if (grid.every((cells) => cells.every(isBlank))) {
            throw new Error('The file has no data rows.');
        }

        const headers = grid[0].map((value) => cellLabel(value).replace(/^\uFEFF/, '').toLocaleLowerCase());
        const requiredColumnIndexes = REQUIRED_COLUMNS.map((column) => headers.indexOf(column));
        const missingColumns = REQUIRED_COLUMNS.filter((_column, index) => requiredColumnIndexes[index] === -1);
        if (missingColumns.length > 0) {
            throw new Error(`Missing required column(s): ${missingColumns.join(', ')}.`);
        }
        const dateCreatedIndex = headers.indexOf(OPTIONAL_COLUMNS[0]);
        const dueDateIndex = headers.indexOf(OPTIONAL_COLUMNS[1]);

        const rawRows = grid.slice(1).flatMap((cells, index) => {
            if (cells.every(isBlank)) {
                return [];
            }

            return [{
                row: index + 2,
                name: cells[requiredColumnIndexes[0]],
                amount: cells[requiredColumnIndexes[1]],
                dateCreated: dateCreatedIndex < 0 ? '' : cells[dateCreatedIndex],
                dueDate: dueDateIndex < 0 ? '' : cells[dueDateIndex],
            }];
        });

        if (rawRows.length === 0) {
            throw new Error('The file has no data rows.');
        }

        if (rawRows.length > MAX_ROWS) {
            throw new Error('The file contains more than 500 data rows.');
        }

        return validateBillRows(rawRows, date1904);
    } catch (cause) {
        if (cause instanceof Error) {
            throw cause;
        }
        throw new Error('Unable to read this file. Check that it is a valid CSV or Excel workbook.');
    }
};

const downloadBlob = (blob: Blob, filename: string) => {
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = filename;
    document.body.append(anchor);
    anchor.click();
    anchor.remove();
    URL.revokeObjectURL(url);
};

export const createCsvTemplate = () => Papa.unparse([
    ['bill name', 'bill amount', 'date created', 'due date'],
    ['Electric Bill', '1500.00', '2026-10-22', '2026-11-15'],
], { newline: '\n' });

export const createExcelTemplate = async () => {
    const XLSX = await import('xlsx');
    const workbook = XLSX.utils.book_new();
    const worksheet = XLSX.utils.aoa_to_sheet([
        ['bill name', 'bill amount', 'date created', 'due date'],
        ['Electric Bill', 1500, 46317, 46341],
    ]);
    worksheet.B2 = { ...worksheet.B2, z: '0.00' };
    worksheet.C2 = { ...worksheet.C2, t: 'n', z: 'yyyy-mm-dd' };
    worksheet.D2 = { ...worksheet.D2, t: 'n', z: 'yyyy-mm-dd' };
    XLSX.utils.book_append_sheet(workbook, worksheet, 'Bills');
    return XLSX.write(workbook, { type: 'array', bookType: 'xlsx' });
};

export const downloadTemplate = async (format: 'csv' | 'xlsx') => {
    if (format === 'csv') {
        downloadBlob(new Blob([createCsvTemplate()], { type: 'text/csv;charset=utf-8' }), 'bills_template.csv');
        return;
    }

    const contents = await createExcelTemplate();
    downloadBlob(
        new Blob([contents], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }),
        'bills_template.xlsx',
    );
};

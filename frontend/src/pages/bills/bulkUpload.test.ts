import { describe, expect, it } from 'vitest';
import * as XLSX from 'xlsx';
import {
    createCsvTemplate,
    createExcelTemplate,
    parseBillFile,
    validateBillRows,
} from './bulkUpload';

describe('validateBillRows', () => {
    it('trims values, parses currency amounts, and preserves valid rows', () => {
        const result = validateBillRows([{
            row: 2,
            name: '  Electric Bill  ',
            amount: '₱1,500.00',
            dateCreated: '2026-10-22',
            dueDate: '2026-11-15',
        }]);

        expect(result[0].bill).toEqual({
            name: 'Electric Bill',
            amount: 1500,
            dateCreated: '2026-10-22',
            dueDate: '2026-11-15',
        });
        expect(result[0].errors).toEqual([]);
    });

    it('reports invalid amounts and calendar dates with the source row number', () => {
        const result = validateBillRows([{
            row: 4,
            name: 'Electric Bill',
            amount: '10.001',
            dateCreated: '2026-10-22',
            dueDate: '2026-02-30',
        }]);

        expect(result[0].row).toBe(4);
        expect(result[0].bill).toBeNull();
        expect(result[0].errors).toEqual([
            'bill amount must be a number with at most 2 decimals',
            'due date must be a valid YYYY-MM-DD date',
        ]);
        expect(result[0].dateCreated).toBe('2026-10-22');
    });

    it('accepts missing date values and preserves them as null for import', () => {
        const result = validateBillRows([
            { row: 2, name: 'Internet', amount: 50, dateCreated: '', dueDate: '' },
            { row: 3, name: 'Water', amount: 75, dateCreated: null, dueDate: null },
        ]);

        expect(result.map((row) => row.bill)).toEqual([
            { name: 'Internet', amount: 50, dateCreated: null, dueDate: null },
            { name: 'Water', amount: 75, dateCreated: null, dueDate: null },
        ]);
        expect(result.every((row) => row.errors.length === 0)).toBe(true);
        expect(result.map(({ dateCreated, dueDate }) => [dateCreated, dueDate])).toEqual([
            ['', ''],
            ['', ''],
        ]);
    });

    it('allows duplicate bill names, amounts, and dates', () => {
        const result = validateBillRows([
            { row: 2, name: 'Internet', amount: 50, dateCreated: '2026-10-22', dueDate: '2026-11-15' },
            { row: 3, name: 'Internet', amount: 50, dateCreated: '2026-10-22', dueDate: '2026-11-15' },
            { row: 4, name: 'Internet', amount: 75, dateCreated: '2026-10-22', dueDate: '2026-11-15' },
            { row: 5, name: 'Internet', amount: 50, dateCreated: '2026-10-23', dueDate: '2026-11-15' },
        ]);

        expect(result.every((row) => row.bill !== null)).toBe(true);
        expect(result.every((row) => row.errors.length === 0)).toBe(true);
    });

    it('converts Excel serial dates in both date systems and rejects non-positive amounts', () => {
        const result = validateBillRows([
            { row: 2, name: 'Water', amount: 0, dateCreated: 46317, dueDate: 46341 },
        ]);

        expect(validateBillRows([
            { row: 2, name: 'Water', amount: 1, dateCreated: 46317, dueDate: 46341 },
        ])[0].bill?.dueDate).toBe('2026-11-15');
        expect(validateBillRows([
            { row: 2, name: 'Water', amount: 1, dateCreated: 44855, dueDate: 44879 },
        ], true)[0].bill?.dueDate).toBe('2026-11-15');
        expect(result[0].dueDate).toBe('2026-11-15');
        expect(result[0].dateCreated).toBe('2026-10-22');
        expect(result[0].errors).toContain('bill amount must be a positive number');
        expect(result[0].bill).toBeNull();
    });
});

describe('parseBillFile', () => {
    it('reads a BOM-prefixed semicolon CSV with normalized headers and blank rows', async () => {
        const file = new File([
            '\uFEFFBill Name ; Bill Amount ; Date Created ; Due Date ;\nElectric Bill;₱1,500.00;2026-10-22;2026-11-15;\n;;;;\nWater;50;2026-10-22;2026-12-01;\n;;;;\n',
        ], 'bills.csv', { type: 'text/csv' });

        const rows = await parseBillFile(file);

        expect(rows).toHaveLength(2);
        expect(rows[0].bill).toEqual({
            name: 'Electric Bill',
            amount: 1500,
            dateCreated: '2026-10-22',
            dueDate: '2026-11-15',
        });
        expect(rows[1].row).toBe(4);
    });

    it('reports the missing required header columns', async () => {
        const file = new File(['name,amount\nWater,50'], 'bills.csv', { type: 'text/csv' });

        await expect(parseBillFile(file)).rejects.toThrow('Missing required column(s): bill name, bill amount.');
    });

    it('imports rows when optional date headers or date values are absent', async () => {
        const withoutDateHeaders = new File([
            'bill name,bill amount\nInternet,50',
        ], 'bills.csv', { type: 'text/csv' });
        const withBlankDates = new File([
            'bill name,bill amount,date created,due date\nWater,75,,',
        ], 'blank-dates.csv', { type: 'text/csv' });

        const withoutDateRows = await parseBillFile(withoutDateHeaders);
        const blankDateRows = await parseBillFile(withBlankDates);

        expect(withoutDateRows[0].bill).toEqual({
            name: 'Internet',
            amount: 50,
            dateCreated: null,
            dueDate: null,
        });
        expect(blankDateRows[0].bill).toEqual({
            name: 'Water',
            amount: 75,
            dateCreated: null,
            dueDate: null,
        });
    });

    it('still rejects invalid non-empty optional dates', () => {
        const [row] = validateBillRows([
            { row: 2, name: 'Water', amount: 75, dateCreated: 'not a date', dueDate: '' },
        ]);

        expect(row.errors).toContain('date created must be a valid YYYY-MM-DD date');
        expect(row.errors).not.toContain('due date must be a valid YYYY-MM-DD date');
        expect(row.bill).toBeNull();
    });

    it('rejects unsupported MIME types, oversized files, and empty files', async () => {
        const invalidMime = new File(['content'], 'bills.csv', { type: 'application/pdf' });
        const oversized = new File([new Uint8Array(2 * 1024 * 1024 + 1)], 'bills.csv', { type: 'text/csv' });
        const empty = new File([], 'bills.csv', { type: 'text/csv' });

        await expect(parseBillFile(invalidMime)).rejects.toThrow('supported file type');
        await expect(parseBillFile(oversized)).rejects.toThrow('larger than 2 MB');
        await expect(parseBillFile(empty)).rejects.toThrow('file is empty');
    });

    it('rejects files with more than 500 nonblank data rows', async () => {
        const content = [
            'bill name,bill amount,date created,due date',
            ...Array.from({ length: 501 }, (_value, index) => `Bill ${index},1,2026-10-22,2026-11-15`),
        ].join('\n');
        const file = new File([content], 'bills.csv', { type: 'text/csv' });

        await expect(parseBillFile(file)).rejects.toThrow('more than 500 data rows');
    });

    it('reads the first worksheet and converts both serial date columns', async () => {
        const workbook = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(workbook, XLSX.utils.aoa_to_sheet([
            ['Bill Name', 'Bill Amount', 'Date Created', 'Due Date', ''],
            ['Electric Bill', 1500, 46317, 46341, ''],
        ]), 'Bills');
        XLSX.utils.book_append_sheet(workbook, XLSX.utils.aoa_to_sheet([
            ['invalid worksheet'],
        ]), 'Ignored');
        const contents = XLSX.write(workbook, { type: 'array', bookType: 'xlsx' });
        const file = new File([contents], 'bills.xlsx', {
            type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        });

        const rows = await parseBillFile(file);

        expect(rows).toHaveLength(1);
        expect(rows[0].bill?.dateCreated).toBe('2026-10-22');
        expect(rows[0].bill?.dueDate).toBe('2026-11-15');
    });

    it('creates templates with Date Created and date-formatted Excel cells', async () => {
        expect(createCsvTemplate()).toBe([
            'bill name,bill amount,date created,due date',
            'Electric Bill,1500.00,2026-10-22,2026-11-15',
        ].join('\n'));

        const contents = await createExcelTemplate();
        const workbook = XLSX.read(contents, { type: 'array', cellNF: true });
        const worksheet = workbook.Sheets.Bills;

        expect(worksheet.C2.v).toBe(46317);
        expect(worksheet.C2.z).toBe('yyyy-mm-dd');
        expect(worksheet.D2.v).toBe(46341);
        expect(worksheet.D2.z).toBe('yyyy-mm-dd');

        const excelFile = new File([contents], 'bills_template.xlsx', {
            type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        });
        const parsedTemplate = await parseBillFile(excelFile);
        expect(parsedTemplate[0].dateCreated).toBe('2026-10-22');
        expect(parsedTemplate[0].dueDate).toBe('2026-11-15');
    });

    it('reports malformed workbooks as a friendly file-content error', async () => {
        const file = new File(['not an Excel workbook'], 'bills.xlsx', {
            type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        });

        await expect(parseBillFile(file)).rejects.toThrow('Missing required column(s): bill name, bill amount.');
    });
});

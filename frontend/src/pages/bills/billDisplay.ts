import type { Bill, BillDisplayStatus, BillStatus } from './types';

export const getValidDateValue = (value: string) => {
    const dateValue = value.slice(0, 10);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(dateValue)) return null;

    const date = new Date(`${dateValue}T00:00:00`);
    if (
        Number.isNaN(date.getTime()) ||
        date.getFullYear() !== Number(dateValue.slice(0, 4)) ||
        date.getMonth() + 1 !== Number(dateValue.slice(5, 7)) ||
        date.getDate() !== Number(dateValue.slice(8, 10))
    ) {
        return null;
    }

    return dateValue;
};

export const formatDateLabel = (value: string | null | undefined) => {
    const dateValue = value ? getValidDateValue(value) : null;
    if (!dateValue) return '—';

    const safeDate = new Date(`${dateValue}T00:00:00`);

    return new Intl.DateTimeFormat('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
    }).format(safeDate);
};

export const getBillDisplayStatus = (bill: Bill, today: string): BillDisplayStatus => {
    if (bill.status === 'paid') return 'paid';
    const dueDate = getValidDateValue(bill.dueDate);
    return dueDate && dueDate < today ? 'past-due' : 'pending';
};

export const getDueDateClassName = (status: BillStatus, dueDateValue: string, today: string) => {
    if (status === 'paid') return '';
    const dueDate = getValidDateValue(dueDateValue);
    if (!dueDate) return '';
    if (dueDate < today) return 'text-red-500';

    const dueDateParts = dueDate.split('-').map(Number);
    const todayParts = today.split('-').map(Number);
    const daysUntilDue = (
        Date.UTC(dueDateParts[0], dueDateParts[1] - 1, dueDateParts[2])
        - Date.UTC(todayParts[0], todayParts[1] - 1, todayParts[2])
    ) / 86_400_000;
    return daysUntilDue <= 7 ? 'text-orange-500' : '';
};

export const getBillStatusClass = (status: BillDisplayStatus) => {
    if (status === 'paid') {
        return 'border border-green-500 text-green-500';
    }

    if (status === 'past-due') {
        return 'border border-red-500 text-red-500';
    }

    return 'border border-orange-500 text-orange-500';
};

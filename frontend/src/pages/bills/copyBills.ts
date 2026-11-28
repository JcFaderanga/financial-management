export const getCopyDateCreated = (copyDate: string, targetMonth: string): string | null => {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(copyDate) || !/^\d{4}-(0[1-9]|1[0-2])$/.test(targetMonth)) {
        return null;
    }

    const [copyYear, copyMonth, copyDay] = copyDate.split('-').map(Number);
    const sourceDate = new Date(0);
    sourceDate.setUTCFullYear(copyYear, copyMonth - 1, copyDay);
    if (
        sourceDate.getUTCFullYear() !== copyYear
        || sourceDate.getUTCMonth() + 1 !== copyMonth
        || sourceDate.getUTCDate() !== copyDay
    ) {
        return null;
    }

    const [targetYear, targetMonthValue] = targetMonth.split('-').map(Number);
    const monthEnd = new Date(0);
    monthEnd.setUTCFullYear(targetYear, targetMonthValue, 0);
    const targetDay = Math.min(copyDay, monthEnd.getUTCDate());

    return `${targetMonth}-${String(targetDay).padStart(2, '0')}`;
};

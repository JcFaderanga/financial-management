import { useState } from 'react';
import api from '@/lib/api';
import { useUserStore } from '@/store/useUserStore';
import type { BulkBill } from './types';

export type BulkInsertBillsResult = {
    inserted: number;
    failed: Array<{ row: number; reason: string }>;
};

const useBulkInsertBills = () => {
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const { user } = useUserStore();

    const insertBills = async (bills: BulkBill[]): Promise<BulkInsertBillsResult> => {
        if (loading) {
            throw new Error('A bill import is already in progress.');
        }

        try {
            setLoading(true);
            setError('');

            if (!user?.id) {
                throw new Error('User is not authenticated.');
            }

            const { data } = await api.post<BulkInsertBillsResult>('/api/bills/bulk', { bills });
            return data;
        } catch (cause) {
            const message = cause instanceof Error ? cause.message : 'Failed to import bills.';
            setError(message);
            console.error('Error importing bills:', cause);
            throw cause instanceof Error ? cause : new Error(message);
        } finally {
            setLoading(false);
        }
    };

    return { loading, error, insertBills };
};

export default useBulkInsertBills;

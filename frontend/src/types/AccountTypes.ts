import { itemTypes } from "./itemTypes";

export type AccountType = {
    id?: string | number,
    account_name: string,
    account_key: number | string,
    account_code: string,
    amount: number,
    savings?: Record<string, number> | null,
    account_owner: string,
    created_at?: Date,
}

export type WalletSavingsResponse = {
    savings: Record<string, number>,
    receiving_qr: string | null,
}

export type WalletSavingsUpdateResponse = {
    savings: Record<string, number>,
}

export type WalletReceivingQrResponse = {
    receiving_qr: string | null,
}

export type TransactionDetailType = {
    item_id?: number | string,
    item_details?: itemTypes,
    prev_amount: number | null;
    new_amount: number;
    delta_amount: number;
    prev_available_balance?: number,
    new_available_balance?: number,
    prev_saving_name?: string | null,
    new_saving_name?: string | null,
};


export type TransactionInfoType = {
    id?: string | number,
    owner?: string; 
    transaction_type: string; 
    transaction_detail: TransactionDetailType;
    bank_key: string | number | undefined;
    created_at?: string | Date;
    
};

import { createSupabaseClient } from '../config/supabase.js';
import { AppError } from '../utils/AppError.js';

const validateSavingsRecord = (savings) => {
  if (
    typeof savings !== 'object'
    || savings === null
    || Array.isArray(savings)
    || Object.entries(savings).some(
      ([name, amount]) => !name.trim()
        || typeof amount !== 'number'
        || !Number.isFinite(amount)
        || amount < 0,
    )
  ) {
    throw new AppError('Wallet savings data is invalid', 502, 'WALLET_SAVINGS_INVALID');
  }

  return savings;
};

export const getWalletSavings = async ({ accessToken, userId, accountName }) => {
  const { data, error } = await createSupabaseClient(accessToken)
    .from('accounts')
    .select('savings, receiving_qr')
    .eq('account_owner', userId)
    .eq('account_name', accountName)
    .maybeSingle();

  if (error) {
    console.error('Supabase wallet savings fetch failed:', error);
    throw new AppError('Unable to fetch wallet savings', 502, 'WALLET_SERVICE_ERROR');
  }

  if (!data) {
    throw new AppError('Wallet account not found', 404, 'WALLET_NOT_FOUND');
  }

  const savings = validateSavingsRecord(data.savings ?? {});

  const receivingQr = data.receiving_qr ?? null;
  if (receivingQr !== null && typeof receivingQr !== 'string') {
    throw new AppError('Wallet receiving QR data is invalid', 502, 'WALLET_QR_INVALID');
  }

  return { savings, receiving_qr: receivingQr };
};

export const updateWalletSavings = async ({ accessToken, userId, accountName, savings }) => {
  const { data, error } = await createSupabaseClient(accessToken)
    .from('accounts')
    .update({ savings })
    .eq('account_owner', userId)
    .eq('account_name', accountName)
    .select('savings')
    .maybeSingle();

  if (error) {
    console.error('Supabase wallet savings update failed:', error);
    throw new AppError('Unable to save wallet savings', 502, 'WALLET_SAVINGS_UPDATE_ERROR');
  }

  if (!data) {
    throw new AppError('Wallet account not found', 404, 'WALLET_NOT_FOUND');
  }

  return { savings: validateSavingsRecord(data.savings) };
};

export const updateWalletReceivingQr = async ({ accessToken, userId, accountName, receivingQr }) => {
  const { data, error } = await createSupabaseClient(accessToken)
    .from('accounts')
    .update({ receiving_qr: receivingQr })
    .eq('account_owner', userId)
    .eq('account_name', accountName)
    .select('receiving_qr')
    .maybeSingle();

  if (error) {
    console.error('Supabase wallet receiving QR update failed:', error);
    throw new AppError('Unable to save wallet receiving QR code', 502, 'WALLET_QR_UPDATE_ERROR');
  }

  if (!data) {
    throw new AppError('Wallet account not found', 404, 'WALLET_NOT_FOUND');
  }

  return { receiving_qr: data.receiving_qr };
};
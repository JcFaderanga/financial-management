import { z } from 'zod';

export const walletSavingsQuerySchema = z.object({
  accountName: z.string().trim().min(1).max(255),
}).strict();

export const walletSavingsUpdateSchema = z.object({
  accountName: z.string().trim().min(1).max(255),
  savings: z.record(
    z.string().min(1).max(80).refine((name) => name === name.trim()),
    z.number().finite().nonnegative(),
  ),
}).strict();

export const walletReceivingQrSchema = z.object({
  accountName: z.string().trim().min(1).max(255),
  receivingQr: z.string().min(1).max(8000).nullable(),
}).strict();

import { Router } from 'express';
import {
  getWalletSavings,
  updateWalletReceivingQr,
  updateWalletSavings,
} from '../controllers/wallet.controller.js';
import { requireAuth } from '../middleware/requireAuth.js';
import { validate } from '../middleware/validate.js';
import {
  walletReceivingQrSchema,
  walletSavingsQuerySchema,
  walletSavingsUpdateSchema,
} from '../validators/wallet.validator.js';

const router = Router();

router.use(requireAuth);
router.get('/savings', validate(walletSavingsQuerySchema, 'query'), getWalletSavings);
router.patch('/savings', validate(walletSavingsUpdateSchema), updateWalletSavings);
router.patch('/receiving-qr', validate(walletReceivingQrSchema), updateWalletReceivingQr);

export default router;
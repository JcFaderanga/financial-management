import {
  getWalletSavings as fetchWalletSavings,
  updateWalletReceivingQr as saveWalletReceivingQr,
  updateWalletSavings as saveWalletSavings,
} from '../services/wallet.service.js';

export const getWalletSavings = async (req, res) => {
  const walletSavings = await fetchWalletSavings({
    accessToken: req.accessToken,
    userId: req.user.id,
    accountName: req.validatedQuery.accountName,
  });

  res.status(200).json(walletSavings);
};

export const updateWalletSavings = async (req, res) => {
  const walletSavings = await saveWalletSavings({
    accessToken: req.accessToken,
    userId: req.user.id,
    accountName: req.body.accountName,
    savings: req.body.savings,
  });

  res.status(200).json(walletSavings);
};

export const updateWalletReceivingQr = async (req, res) => {
  const receivingQr = await saveWalletReceivingQr({
    accessToken: req.accessToken,
    userId: req.user.id,
    accountName: req.body.accountName,
    receivingQr: req.body.receivingQr,
  });

  res.status(200).json(receivingQr);
};

import {
  deleteBills,
  getBillMonthOptions,
  getBills,
  getMonthlyBillTotals,
  bulkInsertBills,
  insertBill,
  updateBills,
} from '../services/bills.service.js';
import { bulkInsertBillRowSchema } from '../validators/bills.validator.js';

export const listBills = async (req, res) => {
  const bills = await getBills({
    accessToken: req.accessToken,
    userId: req.user.id,
    ...req.validatedQuery,
  });
  res.status(200).json(bills);
};

export const createBill = async (req, res) => {
  const bill = await insertBill({
    accessToken: req.accessToken,
    userId: req.user.id,
    bill: req.body,
  });
  res.status(201).json(bill);
};

export const createBulkBills = async (req, res) => {
  const bills = [];
  const failed = [];
  const seenBills = new Set();

  req.body.bills.forEach((bill, index) => {
    const result = bulkInsertBillRowSchema.safeParse(bill);
    if (result.success) {
      const duplicateKey = `${result.data.name.toLowerCase()}\u0000${result.data.dueDate}`;
      if (seenBills.has(duplicateKey)) {
        failed.push({
          row: index + 1,
          reason: 'Duplicate bill name and due date',
        });
      } else {
        seenBills.add(duplicateKey);
        bills.push(result.data);
      }
      return;
    }

    const reasons = result.error.issues.map((issue) => issue.message);
    failed.push({
      row: index + 1,
      reason: reasons.join('; '),
    });
  });

  if (failed.length > 0) {
    const rowErrors = failed.map(({ row, reason }) => `Row ${row}: ${reason}`).join(' ');
    return res.status(400).json({
      error: {
        code: 'VALIDATION_ERROR',
        message: `${failed.length} row(s) failed validation; the batch was not imported. ${rowErrors}`,
      },
      inserted: 0,
      failed,
    });
  }

  const inserted = await bulkInsertBills({
    accessToken: req.accessToken,
    bills,
  });
  return res.status(201).json({ inserted, failed: [] });
};

export const patchBills = async (req, res) => {
  const bills = await updateBills({
    accessToken: req.accessToken,
    userId: req.user.id,
    ids: req.body.ids,
    updates: req.body.updates,
  });
  res.status(200).json(bills);
};

export const removeBills = async (req, res) => {
  const ids = await deleteBills({
    accessToken: req.accessToken,
    userId: req.user.id,
    ids: req.body.ids,
  });
  res.status(200).json(ids);
};

export const listBillMonthOptions = async (req, res) => {
  const options = await getBillMonthOptions({ accessToken: req.accessToken });
  res.status(200).json(options);
};

export const listMonthlyBillTotals = async (req, res) => {
  const totals = await getMonthlyBillTotals({ accessToken: req.accessToken });
  res.status(200).json(totals);
};

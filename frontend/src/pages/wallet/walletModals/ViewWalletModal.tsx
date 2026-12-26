import { useEffect, useState } from 'react';
import ModalWrapper from '@/wrapper/ModalWrapper';
import { useNavigate, useParams } from 'react-router-dom';
import { IoCheckmark, IoClose, IoWallet } from 'react-icons/io5';
import { useAccountStore } from '@/store/useAccountStore';
import type { TransactionInfoType, WalletSavingsResponse } from '@/types/AccountTypes';
import NumberFlow from '@/components/UI/NumberFlow';
import CustomInputV2 from '@/components/inputs/CustomInputV2';
import { LuArrowLeftRight, LuCalendarDays, LuPencil, LuPlus } from 'react-icons/lu';
import DepositModal from './DepositModal';
import { UpdateAmount } from '@/hooks/accountHooks/accountControls';
import { useTransactionDetails } from '@/hooks/transactionHistory/useTransactionDetails';
import BankTransactionHistory from '@/components/histories/bankTransactionHistory';
import { BsQrCodeScan } from 'react-icons/bs';
import ReceivingQR from './ReceivingQRModal';
import SavingsModal from './SavingsModal';
import api from '@/lib/api';

type InnerModalType = 'deposit' | 'transaction' | 'date' | 'QR' | 'savings';

type WalletSavingsState =
  | { status: 'loading'; accountName: string }
  | { status: 'loaded'; accountName: string; data: WalletSavingsResponse }
  | { status: 'error'; accountName: string; message: string };

const ViewAccount = () => {
  const navigate = useNavigate();
  const { code } = useParams();
  const { account } = useAccountStore();
  const currentAccount = account?.find((item) => item?.account_code === code);
  const accountName = currentAccount?.account_name;
  const [amount, setAmount] = useState<string | number>(currentAccount?.amount ?? 0);
  const [isAmountEdit, setIsAmountEdit] = useState(false);
  const [isInnerModal, setIsInnerModal] = useState(false);
  const [modalType, setModalType] = useState<InnerModalType>('date');
  const [historyRefreshKey, setHistoryRefreshKey] = useState(0);
  const [updateAmtErr, setUpdateAmtErr] = useState<string | null>(null);
  const { setTransaction } = useTransactionDetails();
  const [walletSavingsState, setWalletSavingsState] = useState<WalletSavingsState | null>(null);
  const [savingsRequestVersion, setSavingsRequestVersion] = useState(0);
  const accountSavingsState = walletSavingsState?.accountName === accountName ? walletSavingsState : null;
  const walletSavings = accountSavingsState?.status === 'loaded' ? accountSavingsState.data.savings : {};
  const receivingQr = accountSavingsState?.status === 'loaded'
    ? accountSavingsState.data.receiving_qr
    : null;
  const savingsReady = accountSavingsState?.status === 'loaded';
  const totalSavings = Object.values(walletSavings).reduce((total, saving) => total + saving, 0);
  const hasSavings = savingsReady && totalSavings > 0;

  useEffect(() => {
    if (!accountName) return;

    const controller = new AbortController();
    setWalletSavingsState({ status: 'loading', accountName });

    api.get<WalletSavingsResponse>('/api/wallets/savings', {
      params: { accountName },
      signal: controller.signal,
    }).then(({ data }) => {
      if (!controller.signal.aborted) {
        setWalletSavingsState({ status: 'loaded', accountName, data });
      }
    }).catch((cause: unknown) => {
      if (controller.signal.aborted) return;

      const message = cause instanceof Error ? cause.message : 'Failed to fetch wallet savings.';
      console.error('Error fetching wallet savings:', cause);
      setWalletSavingsState({ status: 'error', accountName, message });
    });

    return () => controller.abort();
  }, [accountName, savingsRequestVersion]);

  useEffect(() => {
    setAmount(currentAccount?.amount ?? 0);
  }, [currentAccount?.amount, isAmountEdit]);

  async function handleUpdateAmount() {
    if (!currentAccount) {
      setUpdateAmtErr('This wallet is no longer available.');
      return;
    }

    setUpdateAmtErr(null);

    try {
      const newAmount = Number(amount);
      const details: TransactionInfoType = {
        transaction_type: 'edit',
        transaction_detail: {
          prev_amount: currentAccount?.amount ?? null,
          new_amount: newAmount,
          delta_amount: newAmount - Number(currentAccount?.amount),
        },
        bank_key: currentAccount.account_key,
      };

      const transactionInfo = setTransaction(details);

      if (Number(currentAccount.amount) !== newAmount) {
        currentAccount.amount = newAmount;
        const result = await UpdateAmount(transactionInfo, currentAccount, amount);

        if (result?.error) {
          setUpdateAmtErr(result.error.message);
          console.error(result.error.message);
          return;
        }
      }

      setIsAmountEdit(false);
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to update the wallet balance.';
      setUpdateAmtErr(message);
      console.error(error);
    }
  }

  const showModal = (type: InnerModalType) => {
    setModalType(type);
    setIsInnerModal(true);
  };

  const handleSavingsChange = (updatedSavings: Record<string, number>) => {
    const accountStore = useAccountStore.getState();
    accountStore.setAccount(accountStore.account.map((storedAccount) =>
      storedAccount.account_code === currentAccount?.account_code
        ? { ...storedAccount, savings: updatedSavings }
        : storedAccount,
    ));

    if (accountSavingsState?.status === 'loaded') {
      setWalletSavingsState({
        ...accountSavingsState,
        data: { ...accountSavingsState.data, savings: updatedSavings },
      });
    } else {
      setSavingsRequestVersion((version) => version + 1);
    }
  };

  if (!currentAccount) {
    return (
      <ModalWrapper close={() => navigate(-1)} className="p-4" classNameChild="w-full max-w-md">
        <div className="rounded-2xl bg-white p-6 text-center shadow-2xl dark:bg-dark dark:text-white">
          <h2 className="text-lg font-semibold">Wallet not found</h2>
          <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
            This wallet may have been removed or is no longer available.
          </p>
          <button
            type="button"
            onClick={() => navigate(-1)}
            className="mt-5 rounded-xl bg-green-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-green-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-green-600"
          >
            Close
          </button>
        </div>
      </ModalWrapper>
    );
  }

  return (
    <ModalWrapper
      close={() => navigate(-1)}
      className="!items-end p-0 sm:!items-center sm:p-4"
      classNameChild="h-[94dvh] sm:h-[min(90dvh,820px)] slide-up sm:fade-in"
    >
      <div className="flex h-full flex-col overflow-hidden rounded-t-3xl bg-white text-slate-900 shadow-2xl dark:bg-dark dark:text-white sm:rounded-3xl">
        <header className="flex shrink-0 items-center justify-between gap-4 border-b border-slate-100 px-5 py-4 dark:border-light-dark sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-green-50 text-green-700 dark:bg-green-950/50 dark:text-green-300">
              <IoWallet size={22} aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <h2 className="truncate text-lg font-semibold tracking-tight">{currentAccount?.account_code}</h2>
              <p className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">Wallet overview and activity</p>
            </div>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              onClick={() => showModal('QR')}
              className="inline-flex min-h-10 items-center gap-2 rounded-xl border border-slate-200 px-3 text-sm font-semibold text-slate-700 transition hover:border-green-300 hover:bg-green-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-green-600 dark:border-light-dark dark:text-slate-200 dark:hover:border-green-800 dark:hover:bg-green-950/30"
            >
              <BsQrCodeScan aria-hidden="true" />
              <span className="hidden sm:inline">Receiving QR</span>
            </button>
            {savingsReady && totalSavings === 0 && (
              <button
                type="button"
                onClick={() => showModal('savings')}
                className="inline-flex min-h-10 items-center gap-1.5 rounded-xl bg-green-600 px-3 text-sm font-semibold text-white transition hover:bg-green-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-green-600"
              >
                <LuPlus aria-hidden="true" size={17} />
                <span className="hidden sm:inline">Savings</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => navigate(-1)}
              aria-label="Close wallet details"
              className="flex h-10 w-10 items-center justify-center rounded-xl text-slate-500 transition hover:bg-slate-100 hover:text-slate-900 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-green-600 dark:text-slate-400 dark:hover:bg-light-dark dark:hover:text-white"
            >
              <IoClose size={23} aria-hidden="true" />
            </button>
          </div>
        </header>

        <div className="min-h-0 flex-1 overflow-y-auto px-5 py-5 sm:px-6">
          <section aria-label="Wallet balances" className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm dark:border-light-dark dark:bg-medium-dark sm:p-6">
            {hasSavings && (
              <div className="border-b border-slate-200 pb-5 dark:border-light-dark">
                <div className="min-w-0">
                  <p className="text-sm font-medium text-slate-500 dark:text-slate-400">Total Wallet Balance</p>
                  <p className="mt-2 text-2xl font-semibold tracking-tight tabular-nums text-slate-900 dark:text-white sm:text-3xl">
                    <NumberFlow
                      value={Number(currentAccount.amount) + totalSavings}
                      style="currency"
                      currency="php"
                    />
                  </p>
                </div>
              </div>
            )}

            <div className={hasSavings
              ? 'grid grid-cols-1 divide-y divide-slate-200 sm:grid-cols-2 sm:divide-x sm:divide-y-0 dark:divide-light-dark'
              : 'grid grid-cols-1'
            }>
              <div className="min-w-0 py-4 sm:pr-5 sm:py-2">
                <p className="text-sm font-medium text-slate-500 dark:text-slate-400">Spending Balance</p>
                <div className="mt-2 flex min-w-0 items-center gap-2">
                  {isAmountEdit ? (
                    <>
                      <CustomInputV2
                        value={amount}
                        onChange={(value) => setAmount(Number(value))}
                        type="number"
                        disabled={false}
                        className="!my-0 !min-w-0 !rounded-lg !border !border-slate-200 !py-2 text-base font-semibold dark:!border-light-dark"
                      />
                      <button
                        type="button"
                        aria-label="Save spending balance"
                        onClick={handleUpdateAmount}
                        className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-green-600 text-white transition hover:bg-green-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-green-600"
                      >
                        <IoCheckmark aria-hidden="true" size={20} />
                      </button>
                      <button
                        type="button"
                        aria-label="Cancel editing spending balance"
                        onClick={() => {
                          setAmount(currentAccount.amount);
                          setUpdateAmtErr(null);
                          setIsAmountEdit(false);
                        }}
                        className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-slate-600 transition hover:bg-slate-200 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-green-600 dark:bg-light-dark dark:text-slate-300 dark:hover:bg-slate-700"
                      >
                        <IoClose aria-hidden="true" size={20} />
                      </button>
                    </>
                  ) : (
                    <>
                      <p className="min-w-0 truncate text-xl font-semibold tracking-tight tabular-nums text-slate-900 dark:text-white">
                        <NumberFlow value={Number(currentAccount?.amount) || 0} style="currency" currency="php" />
                      </p>
                      <button
                        type="button"
                        aria-label="Edit spending balance"
                        onClick={() => setIsAmountEdit(true)}
                        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-slate-500 transition hover:bg-green-50 hover:text-green-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-green-600 dark:text-slate-400 dark:hover:bg-green-950/40 dark:hover:text-green-300"
                      >
                        <LuPencil aria-hidden="true" size={17} />
                      </button>
                    </>
                  )}
                </div>
              </div>

              {hasSavings && (
                <button
                  type="button"
                  onClick={() => showModal('savings')}
                  aria-label="Open savings overview"
                  className="min-w-0 py-4 text-left focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-green-600 sm:py-2 sm:pl-5"
                >
                  <p className="text-sm font-medium text-green-600 dark:text-green-400">Total Savings</p>
                  <p className="mt-2 flex items-center gap-2 text-xl font-semibold tracking-tight tabular-nums text-green-600 dark:text-green-400">
                    <NumberFlow value={totalSavings} style="currency" currency="php" />
                    <span aria-hidden="true" className="text-sm">›</span>
                  </p>
                </button>
              )}
            </div>
          </section>

          {accountSavingsState?.status === 'loading' && (
            <p className="mt-3 text-sm text-slate-500 dark:text-slate-400" role="status">
              Loading savings overview...
            </p>
          )}

          {accountSavingsState?.status === 'error' && (
            <div className="mt-3 flex items-center justify-between gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-900 dark:bg-red-950/30 dark:text-red-300" role="alert">
              <span>Unable to load savings: {accountSavingsState.message}</span>
              <button
                type="button"
                onClick={() => setSavingsRequestVersion((version) => version + 1)}
                className="shrink-0 font-semibold underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-600"
              >
                Retry
              </button>
            </div>
          )}

          {updateAmtErr && (
            <p className="mt-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-900 dark:bg-red-950/30 dark:text-red-300" role="alert">
              {updateAmtErr}
            </p>
          )}

          <section className="mt-7" aria-labelledby="wallet-activity-heading">
            <div className="flex items-center justify-between gap-3">
              <div>
                <h3 id="wallet-activity-heading" className="text-lg font-semibold text-slate-900 dark:text-white">Activity</h3>
                <p className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">Review this wallet&apos;s transactions.</p>
              </div>
            </div>

            <div className="mt-4 grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => showModal('date')}
                className="flex min-h-11 items-center justify-center gap-2 rounded-xl bg-slate-100 px-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-200 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-green-600 dark:bg-light-dark dark:text-slate-200 dark:hover:bg-slate-700 sm:text-sm"
              >
                <LuCalendarDays aria-hidden="true" size={17} />
                Date
              </button>
              <button
                type="button"
                onClick={() => showModal('transaction')}
                className="flex min-h-11 items-center justify-center gap-2 rounded-xl bg-slate-100 px-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-200 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-green-600 dark:bg-light-dark dark:text-slate-200 dark:hover:bg-slate-700 sm:text-sm"
              >
                <LuArrowLeftRight aria-hidden="true" size={17} />
                Transaction
              </button>
              <button
                type="button"
                onClick={() => showModal('deposit')}
                className="flex min-h-11 items-center justify-center gap-2 rounded-xl bg-green-600 px-2 text-xs font-semibold text-white transition hover:bg-green-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-green-600 sm:text-sm"
              >
                <LuPlus aria-hidden="true" size={17} />
                Deposit
              </button>
            </div>

            <div className="mt-5">
              <BankTransactionHistory key={historyRefreshKey} bank_code={code || ''} />
            </div>
          </section>
        </div>
      </div>

      {isInnerModal && (
        <ModalWrapper
          close={() => setIsInnerModal(false)}
          className="!items-end p-0 sm:!items-center sm:p-4"
          classNameChild="slide-up"
        >
          <div className="sm:px-4">
            {(modalType === 'date' || modalType === 'transaction') && (
              <div className="rounded-t-3xl bg-white p-6 text-center shadow-xl dark:bg-dark dark:text-white sm:rounded-2xl">
                <h3 className="text-lg font-semibold">
                  {modalType === 'date' ? 'Date filters' : 'Transaction filters'}
                </h3>
                <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">This feature is not available yet.</p>
                <button
                  type="button"
                  onClick={() => setIsInnerModal(false)}
                  className="mt-5 rounded-xl bg-green-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-green-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-green-600"
                >
                  Got it
                </button>
              </div>
            )}
            {modalType === 'deposit' && (
              <DepositModal currentAccount={currentAccount} exit={() => setIsInnerModal(false)} />
            )}
            {modalType === 'QR' && (
              <ReceivingQR
                accountName={currentAccount.account_name}
                receivingQr={receivingQr}
                onSaved={(updatedQr) => {
                  if (accountSavingsState?.status === 'loaded') {
                    setWalletSavingsState({
                      ...accountSavingsState,
                      data: { ...accountSavingsState.data, receiving_qr: updatedQr },
                    });
                  } else {
                    setSavingsRequestVersion((version) => version + 1);
                  }
                }}
              />
            )}
            {modalType === 'savings' && (
              <SavingsModal
                accountName={currentAccount.account_name}
                accountKey={currentAccount.account_key}
                savings={walletSavings}
                onSavingsChange={handleSavingsChange}
                onTransactionRecorded={() => setHistoryRefreshKey((key) => key + 1)}
                exit={() => setIsInnerModal(false)}
              />
            )}
          </div>
        </ModalWrapper>
      )}
    </ModalWrapper>
  );
};

export default ViewAccount;

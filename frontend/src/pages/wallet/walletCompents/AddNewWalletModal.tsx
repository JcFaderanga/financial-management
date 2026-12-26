import { useState } from 'react'
import ModalWrapper from '@/wrapper/ModalWrapper'
import { useNavigate } from 'react-router-dom'
import { IoCheckmarkCircleOutline, IoChevronForward, IoClose, IoWallet } from "react-icons/io5";
import { useAccountStore } from '@/store/useAccountStore';
import { BankList, BankType } from '@/utils/BankList';
import { useUserStore } from '@/store/useUserStore';
import CustomInputs from '@/components/inputs/CustomInputs';
import { RiSearch2Fill } from "react-icons/ri";
import Deposit, { type DepositAccountType } from '../walletModals/DepositModal';

const AddNewAccount = () => {
  const navigate = useNavigate()
  const [selectedAccount, setSelectedAccount] = useState<DepositAccountType | null>(null);
  const { account } = useAccountStore();
  const { user } = useUserStore();
  const [isInnerModal, setIsInnerModal] = useState<boolean>(false);
  const [modalType, setModalType] = useState<string>('')
  const [search, setSearch] = useState<string>('')

  const showModal = (modalType: "deposit", account: BankType) => {

    const deposit = {
        account_name: account.name,
        account_key: account.key,
        account_code: account.code,
        account_owner: user?.id,
    }

    setSelectedAccount(deposit)
    setModalType(modalType);
    setIsInnerModal(true);
  }

  // 🔎 Filter banks by search input (case-insensitive)
  const filteredBanks = BankList.filter(acc =>
    acc.name.toLowerCase().includes(search.toLowerCase()) ||
    acc.code.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <ModalWrapper
      close={() => navigate(-1)}
      className='!items-end sm:!items-center p-0 sm:p-4'
      classNameChild='h-[92dvh] sm:h-[min(82dvh,720px)] slide-up sm:fade-in'
    >
      <div className='flex h-full flex-col overflow-hidden rounded-t-3xl bg-white text-slate-900 shadow-2xl dark:bg-dark dark:text-white sm:rounded-3xl'>
        <header className='flex shrink-0 items-center justify-between border-b border-slate-100 px-5 py-4 dark:border-light-dark sm:px-6'>
          <div className='flex min-w-0 items-center gap-3'>
            <span className='flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-green-50 text-green-700 dark:bg-green-950/50 dark:text-green-300'>
              <IoWallet size={22} aria-hidden='true' />
            </span>
            <div className='min-w-0'>
              <h2 className='truncate text-lg font-semibold tracking-tight'>Add New Wallet</h2>
              <p className='mt-0.5 text-sm text-slate-500 dark:text-slate-400'>Choose an account to add</p>
            </div>
          </div>
          <button
            type='button'
            onClick={() => navigate(-1)}
            aria-label='Close add wallet dialog'
            className='ml-3 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-slate-500 transition hover:bg-slate-100 hover:text-slate-900 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-green-600 dark:text-slate-400 dark:hover:bg-light-dark dark:hover:text-white'
          >
            <IoClose size={23} aria-hidden='true' />
          </button>
        </header>

        <div className='shrink-0 border-b border-slate-100 px-5 py-4 dark:border-light-dark sm:px-6'>
          <label htmlFor='wallet-search' className='sr-only'>Search banks and wallets</label>
          <div className='relative'>
            <RiSearch2Fill size={19} aria-hidden='true' className='pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-slate-400' />
            <CustomInputs
              id='wallet-search'
              value={search}
              placeholder='Search banks and wallets'
              onChange={(e) => setSearch(e)}
              type='text'
              disabled={false}
              focus={false}
              className='!my-0 !rounded-xl !border !border-slate-200 !bg-slate-50 !py-3 !pl-11 !pr-4 placeholder:text-slate-400 focus:!border-green-500 dark:!border-light-dark dark:!bg-light-dark'
            />
          </div>
        </div>

        <div className='min-h-0 flex-1 overflow-y-auto px-5 py-4 sm:px-6'>
          <p className='mb-3 text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400'>
            Available accounts <span className='ml-1 font-medium normal-case tracking-normal'>({filteredBanks.length})</span>
          </p>

          {filteredBanks.length > 0 ? (
            <div className='grid gap-2'>
              {filteredBanks.map((acc: BankType) => {
                const isAccountUsed = account.some((current) => current.account_code === acc.code);

                return (
                  <button
                    type='button'
                    key={acc.code}
                    disabled={isAccountUsed}
                    onClick={() => showModal('deposit', acc)}
                    className='group flex w-full items-center gap-3 rounded-2xl border border-slate-200 bg-white p-3 text-left transition hover:border-green-300 hover:bg-green-50/50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-green-600 disabled:cursor-not-allowed disabled:opacity-60 dark:border-light-dark dark:bg-medium-dark dark:hover:border-green-800 dark:hover:bg-green-950/20'
                  >
                    <span className='flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-slate-500 transition group-hover:bg-green-100 group-hover:text-green-700 dark:bg-light-dark dark:text-slate-300 dark:group-hover:bg-green-950/60 dark:group-hover:text-green-300'>
                      <IoWallet size={20} aria-hidden='true' />
                    </span>
                    <span className='min-w-0 flex-1'>
                      <span className='block truncate text-sm font-semibold text-slate-800 dark:text-slate-100'>{acc.name}</span>
                      <span className='mt-0.5 block text-xs text-slate-500 dark:text-slate-400'>{acc.code}</span>
                    </span>
                    {isAccountUsed ? (
                      <span className='inline-flex shrink-0 items-center gap-1 rounded-full bg-green-50 px-2.5 py-1 text-xs font-medium text-green-700 dark:bg-green-950/50 dark:text-green-300'>
                        <IoCheckmarkCircleOutline aria-hidden='true' />
                        Added
                      </span>
                    ) : (
                      <IoChevronForward aria-hidden='true' className='shrink-0 text-slate-400 transition group-hover:translate-x-0.5 group-hover:text-green-700 dark:group-hover:text-green-300' />
                    )}
                  </button>
                );
              })}
            </div>
          ) : (
            <div className='rounded-2xl border border-dashed border-slate-300 px-5 py-10 text-center dark:border-light-dark'>
              <RiSearch2Fill size={24} aria-hidden='true' className='mx-auto text-slate-400' />
              <p className='mt-3 font-medium text-slate-700 dark:text-slate-200'>No matching accounts</p>
              <p className='mt-1 text-sm text-slate-500 dark:text-slate-400'>Try a different bank or wallet name.</p>
            </div>
          )}
        </div>
      </div>

      {/* Inner modal */}
      {isInnerModal && (
        <ModalWrapper
          close={() => setIsInnerModal(false)}
          className='!items-end lg:!items-center'
          classNameChild='slide-up'
        >
          <div className='lg:px-4 dark:text-white'>
            {modalType === "deposit" && selectedAccount && (
              <Deposit
                currentAccount={selectedAccount}
                exit={() => setIsInnerModal(false)}
              />
            )}
          </div>
        </ModalWrapper>
      )}
    </ModalWrapper>
  )
}

export default AddNewAccount

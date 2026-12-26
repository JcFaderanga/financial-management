import SkeletonAnimationWrapper from '@/wrapper/SkeletonAnimationWrapper';

const WalletSkeleton = () => (
  <SkeletonAnimationWrapper>
    <main className="mx-auto flex w-full max-w-6xl flex-col gap-8 px-4 py-6 pb-20 sm:px-6">
      <section className="rounded-3xl border border-slate-200 bg-white p-5 dark:border-light-dark dark:bg-medium-dark sm:p-6">
        <div className="mb-5 flex items-center justify-between gap-3">
          <div className="h-3 w-32 rounded-full bg-slate-200 dark:bg-light-dark" />
          <div className="h-11 w-28 rounded-xl bg-slate-200 dark:bg-light-dark" />
        </div>
        <div className="grid grid-cols-1 divide-y divide-slate-200 sm:grid-cols-3 sm:divide-x sm:divide-y-0 dark:divide-light-dark">
          {Array.from({ length: 3 }, (_, index) => (
            <div key={index} className="py-4 first:pt-0 last:pb-0 sm:px-4 sm:py-2 sm:first:pl-0 sm:last:pr-0">
              <div className="h-3 w-28 rounded-full bg-slate-200 dark:bg-light-dark" />
              <div className="mt-3 h-6 w-40 rounded-lg bg-slate-200 dark:bg-light-dark" />
            </div>
          ))}
        </div>
      </section>

      <section>
        <div className="mb-4 flex items-center justify-between">
          <div className="flex flex-col gap-2">
            <div className="h-5 w-28 rounded-full bg-slate-200 dark:bg-medium-dark" />
            <div className="h-3 w-56 max-w-full rounded-full bg-slate-200 dark:bg-medium-dark" />
          </div>
          <div className="h-7 w-9 rounded-full bg-slate-200 dark:bg-medium-dark" />
        </div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {Array.from({ length: 3 }, (_, index) => (
            <div
              key={index}
              className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-light-dark dark:bg-medium-dark"
            >
              <div className="flex items-center gap-3">
                <div className="h-11 w-11 rounded-xl bg-slate-200 dark:bg-light-dark" />
                <div className="flex flex-1 flex-col gap-2">
                  <div className="h-4 w-2/3 rounded-full bg-slate-200 dark:bg-light-dark" />
                  <div className="h-3 w-1/3 rounded-full bg-slate-200 dark:bg-light-dark" />
                </div>
              </div>
              <div className="mt-6 flex items-end justify-between gap-3">
                <div>
                  <div className="h-3 w-24 rounded-full bg-slate-200 dark:bg-light-dark" />
                  <div className="mt-2 h-6 w-40 rounded-lg bg-slate-200 dark:bg-light-dark" />
                </div>
                <div>
                  <div className="h-3 w-20 rounded-full bg-slate-200 dark:bg-light-dark" />
                  <div className="mt-2 h-5 w-24 rounded-lg bg-slate-200 dark:bg-light-dark" />
                </div>
              </div>
              <div className="mt-5 h-1.5 rounded-full bg-slate-200 dark:bg-light-dark" />
            </div>
          ))}
        </div>
      </section>
    </main>
  </SkeletonAnimationWrapper>
);

export default WalletSkeleton;

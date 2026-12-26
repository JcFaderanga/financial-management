import { AccountType } from "@/types/AccountTypes";

export class BankAccount{
    private data: AccountType[] | null | undefined;

    constructor(data: AccountType[] | null | undefined){
        this.data = data;
    }

    getAvailableBalance(){
        const total = this.data?.reduce((sum, acc)=>{
           return sum += acc?.amount;
        },0)

        return total;
    }

    getSavingsAmount(account: AccountType | null | undefined): number {
        return Object.values(account?.savings ?? {}).reduce((sum, amount) => sum + amount, 0);
    }

    getTotalSavingsBalance(): number {
        return this.data?.reduce((sum, account) => sum + this.getSavingsAmount(account), 0) ?? 0;
    }

    getTotalBalance(account: AccountType): number {
        return Number(account.amount) + this.getSavingsAmount(account);
    }

    getOverallNet(): number {
        return (this.getAvailableBalance() ?? 0) + this.getTotalSavingsBalance();
    }

    getTotalBalancePercent(account: AccountType): string {
        const overallNet = this.getOverallNet();
        const percent = overallNet > 0 ? (this.getTotalBalance(account) / overallNet) * 100 : 0;
        return percent.toFixed(2);
    }

    getPercent(accountAmount: number):string{
       const balance = this.getAvailableBalance();

        let percent = 0 ;
        if(balance){
            percent = (Number(accountAmount) / balance ) * 100;
        }
   
       return percent.toFixed(2);
    }
}


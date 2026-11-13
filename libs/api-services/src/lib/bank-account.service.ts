import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiService } from './api.service';

/** What the member types on the bank details form. */
export interface SaveBankAccountPayload {
  accountNo: string;
  nameOnAccount: string;
  bankName: string;
  ifscCode: string;
  branchName: string;
  accountType: string;
}

/**
 * What comes back from the API. Carries branchCode, which is on the member row but is not captured
 * by the form, so it is read-only.
 */
export interface BankAccount extends SaveBankAccountPayload {
  branchCode: string | null;
}

@Injectable({ providedIn: 'root' })
export class BankAccountService {
  private readonly api = inject(ApiService);

  /** The member's own account, or null if they have never saved one. */
  get(): Observable<BankAccount | null> {
    return this.api.get<BankAccount | null>('/memberAccount');
  }

  save(payload: SaveBankAccountPayload): Observable<BankAccount> {
    return this.api.post<BankAccount>('/memberAccount', payload);
  }
}

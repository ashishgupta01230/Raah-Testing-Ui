import { ChangeDetectionStrategy, Component, DestroyRef, inject, input, OnInit, output, signal } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { RaahConnectPreflight, RaahConnectResult } from '@org/shared-models';
import { RaahLeadService } from '@org/api-services';
import { RaahBannerComponent, RaahSheetComponent } from '@org/member-feature-profile';

interface ConnectErrorBody {
  code?: string;
  message?: string;
  details?: { daysLeft?: number; incomingConnectionId?: number } | null;
}

@Component({
  selector: 'app-raah-connect-sheet',
  standalone: true,
  imports: [RaahSheetComponent, RaahBannerComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-raah-sheet [open]="true" [title]="title()" (closed)="close()">
      @if (loading()) {
        <div class="space-y-3" aria-hidden="true">
          <div class="h-16 animate-pulse rounded-lg bg-slate-100"></div>
          <div class="h-10 animate-pulse rounded-lg bg-slate-100"></div>
        </div>
      } @else if (error()) {
        <app-raah-banner tone="error" [message]="error() ?? ''">
          <button
            type="button"
            class="mt-2 inline-flex min-h-9 items-center rounded-lg bg-red-700 px-3 text-xs font-semibold text-white transition hover:bg-red-800"
            (click)="load()"
          >
            Try again
          </button>
        </app-raah-banner>
      } @else if (preflight(); as data) {
        @if (offline()) {
          <div class="mb-3">
            <app-raah-banner tone="warning" message="No connection. Changes will not be saved." />
          </div>
        }

        @if (received()) {
          <p class="text-sm text-slate-700">
            {{ name() }} has already sent you a request. Accept it?
          </p>
          <div class="mt-4 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <button
              type="button"
              class="inline-flex min-h-11 items-center justify-center rounded-lg border border-slate-300 bg-white px-4 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
              (click)="close()"
            >
              Cancel
            </button>
            <button
              type="button"
              class="inline-flex min-h-11 items-center justify-center rounded-lg bg-indigo-600 px-4 text-sm font-semibold text-white transition hover:bg-indigo-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 disabled:opacity-60"
              disabled
              title="Requests are not available yet."
            >
              Accept
            </button>
          </div>
          <p class="mt-2 text-xs text-slate-500">
            Requests are not available yet. You can accept this request once Requests opens.
          </p>
        } @else {
          @if (!data.canConnect) {
            <div class="mb-3">
              <app-raah-banner
                tone="warning"
                [message]="data.disabledReasonMessage ?? 'Connecting is not available yet.'"
              />
            </div>
          }

          <p class="text-sm text-slate-700">This message will be sent with it:</p>
          <div
            class="mt-2 flex items-start gap-2 rounded-lg border border-slate-200 bg-slate-50 p-3 text-sm text-slate-700"
            aria-label="Request message"
          >
            <svg class="mt-0.5 h-4 w-4 shrink-0 text-slate-500" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
              <path
                fill-rule="evenodd"
                d="M10 1a4.5 4.5 0 0 0-4.5 4.5V9H5a2 2 0 0 0-2 2v6a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-6a2 2 0 0 0-2-2h-.5V5.5A4.5 4.5 0 0 0 10 1Zm3 8V5.5a3 3 0 1 0-6 0V9h6Z"
                clip-rule="evenodd"
              />
            </svg>
            <p class="min-w-0 flex-1 whitespace-pre-line">
              {{ data.requestMessage ?? 'Hello, I want to connect with you' }}
            </p>
          </div>
          <p class="mt-3 text-sm text-slate-600">
            They decide whether to accept. You can chat once they do.
          </p>

          @if (inlineError()) {
            <p class="mt-3 text-sm font-medium text-red-700" role="alert">{{ inlineError() }}</p>
          }

          <div class="mt-4 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <button
              type="button"
              class="inline-flex min-h-11 items-center justify-center rounded-lg border border-slate-300 bg-white px-4 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 disabled:opacity-60"
              [disabled]="sending()"
              (click)="close()"
            >
              Cancel
            </button>
            <button
              type="button"
              class="inline-flex min-h-11 items-center justify-center rounded-lg bg-indigo-600 px-4 text-sm font-semibold text-white transition hover:bg-indigo-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 disabled:opacity-60"
              [disabled]="!data.canConnect || sending() || offline()"
              (click)="send()"
            >
              {{ sending() ? 'Sending…' : 'Send request' }}
            </button>
          </div>
        }
      }
    </app-raah-sheet>
  `,
})
export class RaahConnectSheetComponent implements OnInit {
  private readonly leadService = inject(RaahLeadService);
  private readonly destroyRef = inject(DestroyRef);

  readonly leadId = input.required<number>();
  readonly leadName = input('');
  readonly offline = input(false);

  readonly closed = output<void>();
  readonly sent = output<RaahConnectResult>();
  readonly withdrawn = output<void>();

  protected readonly preflight = signal<RaahConnectPreflight | null>(null);
  protected readonly loading = signal(true);
  protected readonly sending = signal(false);
  protected readonly error = signal<string | null>(null);
  protected readonly inlineError = signal<string | null>(null);
  protected readonly received = signal(false);

  protected readonly name = signal('This member');

  ngOnInit(): void {
    this.name.set(this.leadName()?.trim() || 'This member');
    this.load();
  }

  protected title(): string {
    return `Send request to ${this.name()}?`;
  }

  protected load(): void {
    this.loading.set(true);
    this.error.set(null);
    this.inlineError.set(null);
    this.leadService
      .getConnectPreflight(this.leadId())
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (data) => {
          this.preflight.set(data);
          this.name.set(data.matchedMemberName?.trim() || this.name());
          this.received.set(
            data.state === 'RequestReceivedPending' || data.incomingConnectionId !== null,
          );
          this.loading.set(false);
        },
        error: (error: HttpErrorResponse) => {
          this.manageWithdrawal(error);
          this.error.set(this.readError(error) ?? 'We could not check this request right now.');
          this.loading.set(false);
        },
      });
  }

  protected send(): void {
    if (this.sending() || this.offline() || !this.preflight()?.canConnect) return;

    this.sending.set(true);
    this.inlineError.set(null);
    this.leadService
      .connect(this.leadId())
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (result) => {
          this.sending.set(false);
          this.sent.emit(result);
          this.closed.emit();
        },
        error: (error: HttpErrorResponse) => {
          this.sending.set(false);
          if (this.manageWithdrawal(error)) return;

          const code = this.readCode(error);
          if (code === 'CONNECT_ALREADY_OPEN') {
            this.received.set(true);
            return;
          }

          this.inlineError.set(
            this.readError(error) ?? 'We could not send your request right now. Please try again.',
          );
        },
      });
  }

  protected close(): void {
    if (this.sending()) return;
    this.closed.emit();
  }

  private manageWithdrawal(error: HttpErrorResponse): boolean {
    const code = this.readCode(error);
    if (code === 'LEAD_WITHDRAWN' || code === 'LEAD_NOT_FOUND') {
      this.withdrawn.emit();
      this.closed.emit();
      return true;
    }
    return false;
  }

  private readCode(error: HttpErrorResponse): string | null {
    const body = error.error as { data?: ConnectErrorBody } | ConnectErrorBody | null;
    if (!body || typeof body !== 'object') return null;
    const data = (body as { data?: ConnectErrorBody }).data ?? (body as ConnectErrorBody);
    return data?.code ?? null;
  }

  private readError(error: HttpErrorResponse): string | null {
    const body = error.error as { data?: ConnectErrorBody } | ConnectErrorBody | null;
    if (!body || typeof body !== 'object') return null;
    const data = (body as { data?: ConnectErrorBody }).data ?? (body as ConnectErrorBody);
    return data?.message ?? null;
  }
}

import { ChangeDetectionStrategy, Component, computed, DestroyRef, inject, OnInit, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { Subscription, switchMap, takeWhile, timer } from 'rxjs';
import {
  RaahConfigScreen,
  RaahConfigSetting,
  RaahConfigValue,
  RaahMatchingRun,
  RaahSaveConfigChange,
} from '@org/shared-models';
import { RaahMatchingAdminService } from '@org/api-services';
import { ToastService } from '@org/ui';

@Component({
  selector: 'app-matching-config',
  standalone: true,
  imports: [RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="mx-auto w-full max-w-5xl px-4 py-6 sm:px-6">
      <div class="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 class="text-2xl font-semibold text-slate-900">Matching configuration</h1>
          <p class="mt-1 text-sm text-slate-600">
            Changes apply to new and recalculated leads. Existing leads are not updated until you recalculate.
          </p>
        </div>
        <a
          routerLink="/config/test-match"
          class="inline-flex min-h-10 items-center rounded-lg border border-slate-300 bg-white px-4 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
        >
          Test matching rules
        </a>
      </div>

      @if (screen(); as data) {
        @if (data.pendingDraftLegalCount > 0) {
          <div class="mt-4 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800" role="status">
            {{ data.pendingDraftLegalCount }} legal {{ data.pendingDraftLegalCount === 1 ? 'document is' : 'documents are' }}
            still pending. Changes that depend on them may be rejected.
          </div>
        }
        @if (data.sampleLegalAlert) {
          <div class="mt-4 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800" role="status">
            A sample legal acknowledgement is missing for the current terms version.
          </div>
        }
      }

      @if (error()) {
        <div class="mt-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800" role="alert">
          <p>{{ error() }}</p>
          <button
            type="button"
            class="mt-2 inline-flex min-h-9 items-center rounded-lg bg-red-700 px-3 text-xs font-semibold text-white transition hover:bg-red-800"
            (click)="load()"
          >
            Try again
          </button>
        </div>
      }

      @if (loading()) {
        <div class="mt-6 space-y-3" aria-hidden="true">
          <div class="h-48 animate-pulse rounded-xl bg-slate-100"></div>
          <div class="h-48 animate-pulse rounded-xl bg-slate-100"></div>
        </div>
      } @else if (screen(); as data) {
        <div class="mt-6 space-y-5">
          @for (group of data.groups; track group.group) {
            <section class="rounded-xl border border-slate-200 bg-white shadow-sm">
              <div class="border-b border-slate-100 px-4 py-3 sm:px-6">
                <h2 class="text-base font-semibold text-slate-900">{{ group.groupLabel || group.group }}</h2>
                @if (group.description) {
                  <p class="mt-0.5 text-sm text-slate-500">{{ group.description }}</p>
                }
              </div>

              <ul class="divide-y divide-slate-100">
                @for (setting of group.settings; track setting.key) {
                  <li class="px-4 py-4 sm:px-6">
                    <div class="flex flex-wrap items-start justify-between gap-3">
                      <div class="min-w-0 flex-1">
                        <div class="flex flex-wrap items-center gap-2">
                          <label class="text-sm font-semibold text-slate-800" [attr.for]="'cfg-' + setting.key">
                            {{ setting.label }}
                          </label>
                          <span class="text-[11px] font-medium text-slate-400">{{ setting.key }}</span>
                          @if (isChanged(setting)) {
                            <span class="rounded-full bg-indigo-50 px-2 py-0.5 text-[11px] font-semibold text-indigo-700">
                              Changed
                            </span>
                          }
                          @if (setting.requiresExtraConfirmation) {
                            <span class="rounded-full bg-amber-50 px-2 py-0.5 text-[11px] font-semibold text-amber-700">
                              Security confirmation
                            </span>
                          }
                          @if (!setting.isEditable) {
                            <span class="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-600">
                              Fixed
                            </span>
                          }
                        </div>
                        @if (setting.description) {
                          <p class="mt-1 text-sm text-slate-500">{{ setting.description }}</p>
                        }
                        @if (setting.note) {
                          <p class="mt-1 text-xs text-slate-400">{{ setting.note }}</p>
                        }
                        @if (rangeHint(setting); as hint) {
                          <p class="mt-1 text-xs text-slate-400">{{ hint }}</p>
                        }
                      </div>

                      <div class="w-full sm:w-64">
                        @switch (setting.valueType) {
                          @case ('Boolean') {
                            <label class="inline-flex items-center gap-2">
                              <input
                                type="checkbox"
                                class="h-5 w-5 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 disabled:opacity-60"
                                [id]="'cfg-' + setting.key"
                                [checked]="asBoolean(setting)"
                                [disabled]="!setting.isEditable"
                                (change)="onBooleanChange(setting, $event)"
                              />
                              <span class="text-sm text-slate-700">{{ asBoolean(setting) ? 'On' : 'Off' }}</span>
                            </label>
                          }
                          @case ('Number') {
                            <input
                              type="number"
                              class="w-full min-h-10 rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 disabled:bg-slate-50"
                              [id]="'cfg-' + setting.key"
                              [value]="asNumber(setting)"
                              [attr.min]="setting.allowedRange?.min"
                              [attr.max]="setting.allowedRange?.max"
                              [disabled]="!setting.isEditable"
                              (change)="onNumberChange(setting, $event)"
                            />
                          }
                          @case ('MultiSelect') {
                            <input
                              type="text"
                              class="w-full min-h-10 rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 disabled:bg-slate-50"
                              [id]="'cfg-' + setting.key"
                              [value]="asListText(setting)"
                              [disabled]="!setting.isEditable"
                              (change)="onListChange(setting, $event)"
                            />
                            <p class="mt-1 text-[11px] text-slate-400">Separate values with commas.</p>
                          }
                          @case ('Time') {
                            <input
                              type="time"
                              class="w-full min-h-10 rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 disabled:bg-slate-50"
                              [id]="'cfg-' + setting.key"
                              [value]="asText(setting)"
                              [disabled]="!setting.isEditable"
                              (change)="onTextChange(setting, $event)"
                            />
                          }
                          @default {
                            <input
                              type="text"
                              class="w-full min-h-10 rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 disabled:bg-slate-50"
                              [id]="'cfg-' + setting.key"
                              [value]="asText(setting)"
                              [disabled]="!setting.isEditable"
                              (change)="onTextChange(setting, $event)"
                            />
                          }
                        }
                        @if (setting.displayDefault) {
                          <p class="mt-1 text-right text-[11px] text-slate-400">Default: {{ setting.displayDefault }}</p>
                        }
                      </div>
                    </div>
                  </li>
                }
              </ul>
            </section>
          }
        </div>

        <section class="mt-5 rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6">
          <h2 class="text-base font-semibold text-slate-900">Save changes</h2>
          <p class="mt-1 text-sm text-slate-500">
            {{ changeCount() }} {{ changeCount() === 1 ? 'setting changed' : 'settings changed' }}.
          </p>

          <label class="mt-3 block text-sm font-medium text-slate-700" for="config-remark">Remark (optional)</label>
          <textarea
            id="config-remark"
            rows="2"
            maxlength="500"
            class="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
            [value]="remark()"
            (input)="onRemarkInput($event)"
          ></textarea>

          @if (requiresConfirmation()) {
            <label class="mt-3 flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-900">
              <input
                type="checkbox"
                class="mt-0.5 h-4 w-4 rounded border-amber-300 text-amber-600 focus:ring-amber-500"
                [checked]="acknowledged()"
                (change)="onAcknowledge($event)"
              />
              I understand these settings affect matching security and quality.
            </label>
          }

          @if (saveError()) {
            <p class="mt-3 text-sm text-red-700" role="alert">{{ saveError() }}</p>
          }

          <div class="mt-3 flex flex-wrap items-center gap-2">
            <button
              type="button"
              class="inline-flex min-h-11 items-center justify-center rounded-lg bg-indigo-600 px-5 text-sm font-semibold text-white transition hover:bg-indigo-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 disabled:opacity-60"
              [disabled]="!canSave()"
              (click)="save()"
            >
              {{ saving() ? 'Saving…' : 'Save changes' }}
            </button>
            <button
              type="button"
              class="inline-flex min-h-11 items-center justify-center rounded-lg border border-slate-300 bg-white px-5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-60"
              [disabled]="changeCount() === 0 || saving()"
              (click)="resetDraft()"
            >
              Discard changes
            </button>
            @if (data.lastSavedOnUtc) {
              <span class="text-xs text-slate-500">
                Last saved {{ data.lastSavedOnUtc }}{{ data.lastSavedBy ? ' by ' + data.lastSavedBy : '' }}
              </span>
            }
          </div>
        </section>
      }

      <section class="mt-5 rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6">
        <div class="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 class="text-base font-semibold text-slate-900">Recalculate leads</h2>
            <p class="mt-1 text-sm text-slate-500">
              Re-runs matching for all routes using the current saved settings.
            </p>
          </div>
          <button
            type="button"
            class="inline-flex min-h-11 items-center justify-center rounded-lg bg-green-700 px-5 text-sm font-semibold text-white transition hover:bg-green-800 focus:outline-none focus-visible:ring-2 focus-visible:ring-green-600 disabled:opacity-60"
            [disabled]="recalculating() || (screen()?.canRecalculate === false)"
            (click)="recalculate()"
          >
            {{ recalculating() ? 'Recalculating…' : 'Recalculate now' }}
          </button>
        </div>

        @if (recalcError()) {
          <p class="mt-3 text-sm text-red-700" role="alert">{{ recalcError() }}</p>
        }
        @if (changeCount() > 0) {
          <p class="mt-3 text-sm text-amber-800">
            You have unsaved changes. Save them first to include them in the recalculation.
          </p>
        }

        @if (run(); as current) {
          <div class="mt-4 rounded-lg border border-slate-200 bg-slate-50 p-4">
            <div class="flex flex-wrap items-center justify-between gap-2">
              <h3 class="text-sm font-semibold text-slate-800">Run #{{ current.runId }}</h3>
              <span
                class="rounded-full px-2.5 py-0.5 text-xs font-semibold"
                [class]="statusClass(current.status)"
              >
                {{ current.status }}
              </span>
            </div>
            <dl class="mt-3 grid grid-cols-2 gap-3 text-sm sm:grid-cols-4">
              <div>
                <dt class="text-xs uppercase tracking-wide text-slate-500">Routes</dt>
                <dd class="text-slate-800">{{ current.routesEvaluated }}</dd>
              </div>
              <div>
                <dt class="text-xs uppercase tracking-wide text-slate-500">Created</dt>
                <dd class="text-slate-800">{{ current.leadsCreated }}</dd>
              </div>
              <div>
                <dt class="text-xs uppercase tracking-wide text-slate-500">Updated</dt>
                <dd class="text-slate-800">{{ current.leadsUpdated }}</dd>
              </div>
              <div>
                <dt class="text-xs uppercase tracking-wide text-slate-500">Withdrawn</dt>
                <dd class="text-slate-800">{{ current.leadsWithdrawn }}</dd>
              </div>
            </dl>
            @if (current.errorSummary) {
              <p class="mt-3 text-sm text-red-700">{{ current.errorSummary }}</p>
            }
          </div>
        }
      </section>
    </div>
  `,
})
export class MatchingConfigPage implements OnInit {
  private readonly service = inject(RaahMatchingAdminService);
  private readonly toast = inject(ToastService);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly screen = signal<RaahConfigScreen | null>(null);
  protected readonly draft = signal<Record<string, RaahConfigValue>>({});
  protected readonly loading = signal(true);
  protected readonly saving = signal(false);
  protected readonly error = signal<string | null>(null);
  protected readonly saveError = signal<string | null>(null);
  protected readonly remark = signal('');
  protected readonly acknowledged = signal(false);
  protected readonly recalculating = signal(false);
  protected readonly recalcError = signal<string | null>(null);
  protected readonly run = signal<RaahMatchingRun | null>(null);

  private runPoll?: Subscription;

  protected readonly changeCount = computed(() => this.pendingChanges().length);

  protected readonly requiresConfirmation = computed(() =>
    this.changedSettings().some((setting) => setting.requiresExtraConfirmation),
  );

  protected readonly canSave = computed(
    () =>
      this.changeCount() > 0 &&
      !this.saving() &&
      (!this.requiresConfirmation() || this.acknowledged()),
  );

  ngOnInit(): void {
    this.load();
  }

  protected load(): void {
    this.loading.set(true);
    this.error.set(null);

    this.service
      .getConfig()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (data) => {
          this.screen.set(data);
          this.resetDraft();
          this.loading.set(false);
        },
        error: () => {
          this.error.set('We could not load matching configuration. The endpoint may not be deployed yet.');
          this.loading.set(false);
        },
      });
  }

  protected resetDraft(): void {
    const next: Record<string, RaahConfigValue> = {};
    for (const group of this.screen()?.groups ?? []) {
      for (const setting of group.settings) {
        next[setting.key] = this.cloneValue(setting.value);
      }
    }
    this.draft.set(next);
    this.remark.set('');
    this.acknowledged.set(false);
    this.saveError.set(null);
  }

  protected isChanged(setting: RaahConfigSetting): boolean {
    return !this.valuesEqual(this.draft()[setting.key], setting.value);
  }

  protected asBoolean(setting: RaahConfigSetting): boolean {
    return this.draft()[setting.key] === true;
  }

  protected asNumber(setting: RaahConfigSetting): number | null {
    const value = this.draft()[setting.key];
    return typeof value === 'number' ? value : null;
  }

  protected asText(setting: RaahConfigSetting): string {
    const value = this.draft()[setting.key];
    return typeof value === 'string' ? value : '';
  }

  protected asListText(setting: RaahConfigSetting): string {
    const value = this.draft()[setting.key];
    return Array.isArray(value) ? value.join(', ') : '';
  }

  protected rangeHint(setting: RaahConfigSetting): string {
    const range = setting.allowedRange;
    if (!range) return '';
    if (range.options?.length) {
      return `Allowed: ${range.options.join(', ')}`;
    }
    if (range.min !== null && range.max !== null) {
      return `Allowed: ${range.min}–${range.max}${range.unit ? ' ' + range.unit : ''}`;
    }
    if (range.min !== null) {
      return `Minimum: ${range.min}${range.unit ? ' ' + range.unit : ''}`;
    }
    if (range.max !== null) {
      return `Maximum: ${range.max}${range.unit ? ' ' + range.unit : ''}`;
    }
    return '';
  }

  protected onBooleanChange(setting: RaahConfigSetting, event: Event): void {
    this.setDraftValue(setting.key, (event.target as HTMLInputElement).checked);
  }

  protected onNumberChange(setting: RaahConfigSetting, event: Event): void {
    const raw = (event.target as HTMLInputElement).value;
    this.setDraftValue(setting.key, raw === '' ? null : Number(raw));
  }

  protected onTextChange(setting: RaahConfigSetting, event: Event): void {
    this.setDraftValue(setting.key, (event.target as HTMLInputElement).value);
  }

  protected onListChange(setting: RaahConfigSetting, event: Event): void {
    const raw = (event.target as HTMLInputElement).value;
    const list = raw
      .split(',')
      .map((item) => item.trim())
      .filter(Boolean);
    this.setDraftValue(setting.key, list);
  }

  protected onRemarkInput(event: Event): void {
    this.remark.set((event.target as HTMLTextAreaElement).value);
  }

  protected onAcknowledge(event: Event): void {
    this.acknowledged.set((event.target as HTMLInputElement).checked);
  }

  protected save(): void {
    if (!this.canSave()) return;

    this.saving.set(true);
    this.saveError.set(null);

    this.service
      .saveConfig({
        changes: this.pendingChanges(),
        remark: this.remark().trim() || null,
        acknowledgedSecurity: this.acknowledged(),
      })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (result) => {
          this.screen.set(result.screen);
          this.resetDraft();
          this.saving.set(false);
          this.toast.show(result.message || 'Configuration saved.', 'success');
        },
        error: () => {
          this.saveError.set('We could not save these settings. Check the ranges and try again.');
          this.saving.set(false);
        },
      });
  }

  protected recalculate(): void {
    if (this.recalculating()) return;
    if (this.changeCount() > 0) {
      const proceed = window.confirm(
        'You have unsaved changes. Recalculate using the saved settings only?',
      );
      if (!proceed) return;
    } else if (!window.confirm('Recalculate matching for all routes now?')) {
      return;
    }

    this.recalculating.set(true);
    this.recalcError.set(null);
    this.run.set(null);
    this.runPoll?.unsubscribe();

    this.service
      .recalculate()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (result) => {
          this.toast.show(result.message || `Recalculation started (run ${result.runId}).`, 'info');
          this.pollRun(result.runId);
        },
        error: () => {
          this.recalcError.set('We could not start a recalculation right now.');
          this.recalculating.set(false);
        },
      });
  }

  protected statusClass(status: string): string {
    switch (status) {
      case 'Completed':
        return 'bg-green-50 text-green-700';
      case 'Failed':
      case 'FailedValidation':
        return 'bg-red-50 text-red-700';
      default:
        return 'bg-amber-50 text-amber-700';
    }
  }

  private pollRun(runId: number): void {
    this.runPoll = timer(0, 1500)
      .pipe(
        switchMap(() => this.service.getRun(runId)),
        takeWhile((run) => !this.isTerminal(run.status), true),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: (run) => {
          this.run.set(run);
          if (this.isTerminal(run.status)) {
            this.recalculating.set(false);
            this.toast.show(
              run.status === 'Completed'
                ? `Recalculation finished: ${run.leadsCreated} created, ${run.leadsUpdated} updated.`
                : `Recalculation ended with status ${run.status}.`,
              run.status === 'Completed' ? 'success' : 'error',
            );
          }
        },
        error: () => {
          this.recalcError.set('Recalculation started, but we could not read its status.');
          this.recalculating.set(false);
        },
      });
  }

  private isTerminal(status: string): boolean {
    return status === 'Completed' || status === 'Failed' || status === 'FailedValidation';
  }

  private pendingChanges(): RaahSaveConfigChange[] {
    const changes: RaahSaveConfigChange[] = [];
    for (const setting of this.changedSettings()) {
      changes.push({ key: setting.key, value: this.draft()[setting.key] });
    }
    return changes;
  }

  private changedSettings(): RaahConfigSetting[] {
    const result: RaahConfigSetting[] = [];
    for (const group of this.screen()?.groups ?? []) {
      for (const setting of group.settings) {
        if (this.isChanged(setting)) result.push(setting);
      }
    }
    return result;
  }

  private setDraftValue(key: string, value: RaahConfigValue): void {
    this.draft.update((current) => ({ ...current, [key]: value }));
  }

  private valuesEqual(a: RaahConfigValue | undefined, b: RaahConfigValue | undefined): boolean {
    return JSON.stringify(a ?? null) === JSON.stringify(b ?? null);
  }

  private cloneValue(value: RaahConfigValue): RaahConfigValue {
    return Array.isArray(value) ? [...value] : value;
  }
}

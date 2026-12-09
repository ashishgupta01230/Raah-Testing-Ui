import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-admin-dashboard',
  standalone: true,
  imports: [RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="mx-auto w-full max-w-5xl px-4 py-6 sm:px-6">
      <h1 class="text-2xl font-semibold text-slate-900">Matching admin</h1>
      <p class="mt-1 text-sm text-slate-600">
        Monitor matching health, tune settings and test matching rules.
      </p>

      <div class="mt-6 grid gap-4 sm:grid-cols-3">
        <a
          routerLink="/matching-health"
          class="rounded-xl border border-slate-200 bg-white p-5 shadow-sm transition hover:border-indigo-300 hover:shadow"
        >
          <h2 class="text-base font-semibold text-slate-900">Matching health</h2>
          <p class="mt-1 text-sm text-slate-600">
            Lead volume, match mix, city coverage and unmatched stops.
          </p>
        </a>
        <a
          routerLink="/config"
          class="rounded-xl border border-slate-200 bg-white p-5 shadow-sm transition hover:border-indigo-300 hover:shadow"
        >
          <h2 class="text-base font-semibold text-slate-900">Configuration</h2>
          <p class="mt-1 text-sm text-slate-600">
            Tune matching settings and recalculate leads.
          </p>
        </a>
        <a
          routerLink="/config/test-match"
          class="rounded-xl border border-slate-200 bg-white p-5 shadow-sm transition hover:border-indigo-300 hover:shadow"
        >
          <h2 class="text-base font-semibold text-slate-900">Test match</h2>
          <p class="mt-1 text-sm text-slate-600">
            Try two sample routes against the current rules.
          </p>
        </a>
      </div>
    </div>
  `,
})
export class AdminDashboardPage {}

import { ChangeDetectionStrategy, Component, OnInit, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { RaahRouteService } from '@org/api-services';
import { RaahRouteHistoryItem } from '@org/shared-models';
import {
  RaahBannerComponent,
  RaahConnectivityService,
  RaahPageHeaderComponent,
  raahErrorMessage,
} from '@org/member-feature-profile';
import {
  raahRouteChangeReasonLabel,
  raahRouteDate,
  raahRouteStatusClass,
  raahRouteStatusLabel,
  raahRouteTypeClass,
} from '../utils/raah-route.utils';

@Component({
  selector: 'app-route-history',
  standalone: true,
  imports: [RouterLink, RaahBannerComponent, RaahPageHeaderComponent],
  templateUrl: './route-history.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class RouteHistoryComponent implements OnInit {
  private readonly api = inject(RaahRouteService);
  protected readonly connectivity = inject(RaahConnectivityService);
  protected readonly isOnline = this.connectivity.isOnline;

  protected readonly loading = signal(true);
  protected readonly loadingMore = signal(false);
  protected readonly error = signal<string | null>(null);
  protected readonly items = signal<RaahRouteHistoryItem[]>([]);
  protected readonly nextCursor = signal<string | null>(null);
  protected readonly isEmpty = computed(() => !this.loading() && this.items().length === 0);

  ngOnInit(): void {
    this.load(null);
  }

  protected retry(): void {
    this.loading.set(true);
    this.error.set(null);
    this.items.set([]);
    this.load(null);
  }

  protected showMore(): void {
    const cursor = this.nextCursor();
    if (!cursor || this.loadingMore() || !this.isOnline()) return;
    this.loadingMore.set(true);
    this.load(cursor);
  }

  protected statusLabel(status: string): string {
    return raahRouteStatusLabel(status);
  }

  protected statusClass(status: string): string {
    return raahRouteStatusClass(status);
  }

  protected typeClass(type: string): string {
    return raahRouteTypeClass(type);
  }

  protected date(value: string | null): string {
    return raahRouteDate(value);
  }

  protected changeReason(value: string | null): string {
    return raahRouteChangeReasonLabel(value);
  }

  private load(cursor: string | null): void {
    this.api.getHistory(cursor, 20).subscribe({
      next: (result) => {
        const nextItems = cursor ? [...this.items(), ...result.routes] : result.routes;
        this.items.set(nextItems);
        this.nextCursor.set(result.nextCursor);
        this.loading.set(false);
        this.loadingMore.set(false);
        this.error.set(null);
      },
      error: (error: unknown) => {
        this.loading.set(false);
        this.loadingMore.set(false);
        this.error.set(
          raahErrorMessage(error, 'Your route history could not be loaded. Try again.'),
        );
      },
    });
  }
}

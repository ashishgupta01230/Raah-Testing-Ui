import { ChangeDetectionStrategy, Component, computed, input, signal } from '@angular/core';
import { raahInitials } from '../utils/raah-profile.utils';

@Component({
  selector: 'app-raah-avatar',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class:
      'inline-flex shrink-0 overflow-hidden rounded-full bg-indigo-50 ring-1 ring-indigo-100',
    '[style.width.px]': 'sizePx()',
    '[style.height.px]': 'sizePx()',
  },
  template: `
    @if (src() && !imageFailed()) {
      <img
        [src]="src()"
        [alt]="name()"
        class="h-full w-full object-cover"
        (error)="imageFailed.set(true)"
      />
    } @else {
      <span
        class="inline-flex h-full w-full items-center justify-center font-semibold text-indigo-700"
        [style.font-size.px]="fontPx()"
        aria-hidden="true"
      >
        {{ initials() }}
      </span>
    }
  `,
})
export class RaahAvatarComponent {
  readonly name = input('');
  readonly src = input<string | null>(null);
  readonly size = input<'sm' | 'md' | 'lg'>('md');

  protected readonly imageFailed = signal(false);
  protected readonly initials = computed(() => raahInitials(this.name()));
  protected readonly sizePx = computed(() => {
    switch (this.size()) {
      case 'lg':
        return 96;
      case 'sm':
        return 40;
      default:
        return 72;
    }
  });
  protected readonly fontPx = computed(() => {
    switch (this.size()) {
      case 'lg':
        return 24;
      case 'sm':
        return 14;
      default:
        return 20;
    }
  });
}

import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';

@Component({
  selector: 'app-error-banner',
  templateUrl: './error-banner.component.html',
  styleUrl: './error-banner.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ErrorBannerComponent {
  readonly message = input<string | null>(null);
  readonly title = input<string>('Something went wrong');
  readonly detail = input<string | null>(null);
  readonly variant = input<'inline' | 'card'>('inline');
  readonly retryable = input<boolean>(false);
  readonly dismissible = input<boolean>(false);

  readonly retry = output<void>();
  readonly dismiss = output<void>();
}

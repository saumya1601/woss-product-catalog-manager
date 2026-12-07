import { AsyncPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { map } from 'rxjs';
import { CatalogStoreService } from './core/services/catalog-store.service';

@Component({
  selector: 'app-root',
  imports: [AsyncPipe, RouterOutlet, RouterLink, RouterLinkActive],
  templateUrl: './app.html',
  styleUrl: './app.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class App {
  private readonly store = inject(CatalogStoreService);

  readonly simulateFailure$ = this.store.simulateFailure$;
  readonly wishlistCount$ = this.store.wishlist$.pipe(map((items) => items.length));

  onSimulateFailureToggle(event: Event): void {
    const input = event.target as HTMLInputElement;
    this.store.setSimulateFailure(input.checked);
  }
}

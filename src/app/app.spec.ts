import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { App } from './app';
import { CatalogStoreService } from './core/services/catalog-store.service';

describe('App', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [App],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();
  });

  it('should create the app and render navigation shell', async () => {
    const fixture = TestBed.createComponent(App);
    await fixture.whenStable();
    const compiled = fixture.nativeElement as HTMLElement;

    expect(fixture.componentInstance).toBeTruthy();
    expect(compiled.querySelector('.brand')?.textContent).toContain('Shelf');
    expect(compiled.querySelectorAll('.nav__link').length).toBe(4);
  });

  it('should toggle simulateFailure state in CatalogStoreService', async () => {
    const fixture = TestBed.createComponent(App);
    const store = TestBed.inject(CatalogStoreService);
    await fixture.whenStable();

    const checkbox = fixture.nativeElement.querySelector(
      '.failure-toggle input[type="checkbox"]',
    ) as HTMLInputElement;
    expect(store.simulateFailure).toBe(false);

    checkbox.checked = true;
    checkbox.dispatchEvent(new Event('change'));

    expect(store.simulateFailure).toBe(true);
  });
});

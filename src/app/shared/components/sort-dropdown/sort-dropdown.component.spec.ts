import { TestBed } from '@angular/core/testing';
import { SortField, SortOrder } from '../../../core/models/catalog.models';
import { SortDropdownComponent } from './sort-dropdown.component';

describe('SortDropdownComponent', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [SortDropdownComponent],
    }).compileComponents();
  });

  it('selects the option matching sortBy and order on initial render', async () => {
    const fixture = TestBed.createComponent(SortDropdownComponent);
    fixture.componentRef.setInput('sortBy', 'rating');
    fixture.componentRef.setInput('order', 'desc');
    await fixture.whenStable();

    const select = fixture.nativeElement.querySelector('select') as HTMLSelectElement;
    expect(select.value).toBe('rating:desc');
    expect(select.selectedOptions[0]?.textContent?.trim()).toBe('Sort by: Rating: High to Low');
  });

  it('updates selected option when sortBy or order inputs change and emits on user change', async () => {
    const fixture = TestBed.createComponent(SortDropdownComponent);
    fixture.componentRef.setInput('sortBy', 'rating');
    fixture.componentRef.setInput('order', 'desc');
    await fixture.whenStable();

    const emitted: Array<{ sortBy: SortField; order: SortOrder }> = [];
    fixture.componentInstance.sortChange.subscribe((val) => emitted.push(val));

    const select = fixture.nativeElement.querySelector('select') as HTMLSelectElement;
    select.value = 'price:asc';
    select.dispatchEvent(new Event('change'));
    expect(emitted).toEqual([{ sortBy: 'price', order: 'asc' }]);

    fixture.componentRef.setInput('sortBy', 'price');
    fixture.componentRef.setInput('order', 'desc');
    await fixture.whenStable();

    expect(select.value).toBe('price:desc');
    expect(select.selectedOptions[0]?.textContent?.trim()).toBe('Sort by: Price: High to Low');
  });
});

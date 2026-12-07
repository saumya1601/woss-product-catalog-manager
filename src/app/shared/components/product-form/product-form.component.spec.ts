import { TestBed } from '@angular/core/testing';
import { NewProductPayload } from '../../../core/models/catalog.models';
import { ProductFormComponent } from './product-form.component';

describe('ProductFormComponent', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ProductFormComponent],
    }).compileComponents();
  });

  it('pre-fills category from defaultCategory input and enforces validation rules', async () => {
    const fixture = TestBed.createComponent(ProductFormComponent);
    fixture.componentRef.setInput('defaultCategory', 'smartphones');
    await fixture.whenStable();

    const component = fixture.componentInstance;
    expect(component.form.controls.category.value).toBe('smartphones');
    expect(component.form.invalid).toBe(true);

    component.form.controls.title.setValue('AB');
    component.form.controls.price.setValue(-10);
    component.form.controls.stock.setValue(2.5);
    expect(component.form.controls.title.hasError('minlength')).toBe(true);
    expect(component.form.controls.price.hasError('positiveNumber')).toBe(true);
    expect(component.form.controls.stock.hasError('nonNegativeInteger')).toBe(true);

    let emitted: NewProductPayload | undefined;
    component.submitted.subscribe((payload) => {
      emitted = payload;
    });

    component.form.setValue({
      title: 'Flagship Phone',
      price: 799,
      stock: 10,
      category: 'tablets',
    });
    expect(component.form.valid).toBe(true);

    component.onSubmit();
    expect(emitted).toEqual({
      title: 'Flagship Phone',
      price: 799,
      stock: 10,
      category: 'tablets',
    });
  });
});

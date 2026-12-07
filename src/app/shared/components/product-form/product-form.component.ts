import {
  ChangeDetectionStrategy,
  Component,
  HostListener,
  computed,
  effect,
  inject,
  input,
  output,
} from '@angular/core';
import {
  AbstractControl,
  FormBuilder,
  ReactiveFormsModule,
  ValidationErrors,
  Validators,
} from '@angular/forms';
import { CategoryItem, NewProductPayload } from '../../../core/models/catalog.models';

export function positiveNumberValidator(control: AbstractControl): ValidationErrors | null {
  const raw = control.value;
  if (raw === null || raw === undefined || raw === '') {
    return null;
  }
  const num = Number(raw);
  if (!Number.isFinite(num) || num <= 0) {
    return { positiveNumber: true };
  }
  return null;
}

export function nonNegativeIntegerValidator(control: AbstractControl): ValidationErrors | null {
  const raw = control.value;
  if (raw === null || raw === undefined || raw === '') {
    return null;
  }
  const num = Number(raw);
  if (!Number.isInteger(num) || num < 0) {
    return { nonNegativeInteger: true };
  }
  return null;
}

@Component({
  selector: 'app-product-form',
  imports: [ReactiveFormsModule],
  templateUrl: './product-form.component.html',
  styleUrl: './product-form.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ProductFormComponent {
  private readonly fb = inject(FormBuilder);

  readonly open = input<boolean>(true);
  readonly modal = input<boolean>(true);
  readonly defaultCategory = input<string>('');
  readonly categories = input<CategoryItem[]>([]);
  readonly submitting = input<boolean>(false);

  readonly submitted = output<NewProductPayload>();
  readonly cancelled = output<void>();

  readonly form = this.fb.group({
    title: ['', [Validators.required, Validators.minLength(3)]],
    price: [null as number | null, [Validators.required, positiveNumberValidator]],
    stock: [0 as number | null, [Validators.required, nonNegativeIntegerValidator]],
    category: ['', [Validators.required]],
  });

  readonly categoryOptions = computed(() => {
    const list = this.categories();
    const fallbackSlug = this.defaultCategory();
    if (!fallbackSlug || list.some((c) => c.slug === fallbackSlug)) {
      return list;
    }
    return [{ slug: fallbackSlug, name: fallbackSlug }, ...list];
  });

  constructor() {
    effect(() => {
      const slug = this.defaultCategory() || this.categories()[0]?.slug || '';
      if (slug && !this.form.controls.category.dirty) {
        this.form.controls.category.setValue(slug);
      }
    });
  }

  @HostListener('document:keydown.escape')
  onEscapeKey(): void {
    if (this.open() && this.modal()) {
      this.cancelled.emit();
    }
  }

  hasError(controlName: keyof typeof this.form.controls, errorKey?: string): boolean {
    const control = this.form.controls[controlName];
    if (!control.invalid || (!control.touched && !control.dirty)) {
      return false;
    }
    return errorKey ? control.hasError(errorKey) : true;
  }

  onSubmit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    const raw = this.form.getRawValue();
    this.submitted.emit({
      title: String(raw.title ?? '').trim(),
      price: Number(raw.price),
      stock: Number(raw.stock),
      category: String(raw.category ?? '').trim(),
    });
  }

  resetForm(): void {
    this.form.reset({
      title: '',
      price: null,
      stock: 0,
      category: this.defaultCategory() || this.categories()[0]?.slug || '',
    });
  }
}

import { Component, Input, Output, EventEmitter, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatProgressSpinner } from '@angular/material/progress-spinner';
import { TranslatePipe } from '../../pipes/translate.pipe';

@Component({
  selector: 'app-review-form',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    MatButtonModule,
    MatIconModule,
    MatFormFieldModule,
    MatInputModule,
    MatProgressSpinner,
    TranslatePipe
  ],
  templateUrl: './review-form.component.html',
  styleUrls: ['./review-form.component.scss']
})
export class ReviewFormComponent implements OnInit {
  @Input() initialRating: number = 0;
  @Input() initialComment: string = '';
  @Input() submitLabel: string = 'reviews.submit';
  @Input() hideCancel: boolean = false;
  @Output() submit = new EventEmitter<{ rating: number; comment: string }>();
  @Output() cancel = new EventEmitter<void>();

  private fb = inject(FormBuilder);

  form!: FormGroup;
  rating: number = 0;
  formSubmitted: boolean = false;
  isSubmitting: boolean = false;

  ngOnInit(): void {
    this.rating = this.initialRating;
    this.form = this.fb.group({
      comment: [this.initialComment, [
        Validators.required,
        Validators.minLength(20),
        Validators.maxLength(1000)
      ]]
    });
  }

  setRating(rating: number): void {
    this.rating = rating;
    if (this.formSubmitted) {
      this.formSubmitted = false;
    }
  }

  onSubmit(): void {
    this.formSubmitted = true;

    if (this.form.invalid || this.rating === 0) {
      console.log('Form invalid:', {
        formInvalid: this.form.invalid,
        rating: this.rating,
        formErrors: this.form.errors,
        commentErrors: this.form.get('comment')?.errors
      });
      return;
    }

    this.isSubmitting = true;

    this.submit.emit({
      rating: this.rating,
      comment: this.form.value.comment
    });
  }

  onCancel(): void {
    this.cancel.emit();
  }
}

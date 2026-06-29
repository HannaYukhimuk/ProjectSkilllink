import { Component, inject, ChangeDetectorRef, AfterViewInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { TicketService } from '../../../../core/services/ticket.service';
import {TranslatePipe} from '../../../../shared/pipes/translate.pipe';

@Component({
  selector: 'app-create-ticket',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    RouterLink,
    MatCardModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatButtonModule,
    MatIconModule,
    MatSnackBarModule,
    MatProgressSpinnerModule,
    TranslatePipe
  ],
  templateUrl: './create-ticket.component.html',
  styleUrls: ['./create-ticket.component.scss']
})
export class CreateTicketComponent implements AfterViewInit {
  private fb = inject(FormBuilder);
  private ticketService = inject(TicketService);
  private router = inject(Router);
  private snackBar = inject(MatSnackBar);
  private cdr = inject(ChangeDetectorRef);

  ticketForm: FormGroup;
  isSubmitting = false;

  constructor() {
    this.ticketForm = this.fb.group({
      type: ['Question', Validators.required],
      priority: ['Medium', Validators.required],
      title: ['', [Validators.required, Validators.minLength(10)]],
      message: ['', [Validators.required, Validators.minLength(20)]]
    });
  }

  ngAfterViewInit(): void {
    setTimeout(() => {
      this.cdr.detectChanges();
    });
  }

  onSubmit(): void {
    if (this.ticketForm.invalid) {
      Object.keys(this.ticketForm.controls).forEach(key => {
        const control = this.ticketForm.get(key);
        control?.markAsTouched();
      });
      return;
    }

    this.isSubmitting = true;
    this.cdr.detectChanges();

    this.ticketService.createTicket(this.ticketForm.value).subscribe({
      next: (response) => {
        this.isSubmitting = false;
        this.cdr.detectChanges();

        if (response.success) {
          this.snackBar.open('Обращение отправлено! Администратор ответит в ближайшее время.', 'Закрыть', { duration: 5000 });
          this.router.navigate(['/my-tickets']);
        } else {
          this.snackBar.open(response.error || 'Ошибка отправки', 'Закрыть', { duration: 3000 });
        }
      },
      error: (error) => {
        this.isSubmitting = false;
        this.cdr.detectChanges();

        console.error('Error creating ticket:', error);
        const errorMessage = error.error?.error || error.message || 'Ошибка отправки';
        this.snackBar.open(errorMessage, 'Закрыть', { duration: 3000 });
      }
    });
  }
}

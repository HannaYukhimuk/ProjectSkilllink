import { Component, inject, OnInit, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { MatCardModule } from '@angular/material/card';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatChipsModule } from '@angular/material/chips';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSnackBar } from '@angular/material/snack-bar';
import { Router } from '@angular/router';
import {TranslatePipe} from '../../../shared/pipes/translate.pipe';
import {environment} from '../../../../environments/environment';

interface OfferedAssignment {
  id: string;
  title: string;
  description: string;
  offererInfo: {
    id: string;
    login: string;
    rating: number;
  };
  budget: number;
  deadline: Date;
  offeredAt: Date;
  requiredSkills: string[];
  offerMessage: string;
}

@Component({
  selector: 'app-offered-assignments',
  standalone: true,
  imports: [
    CommonModule,
    MatCardModule,
    MatButtonModule,
    MatIconModule,
    MatChipsModule,
    MatProgressSpinnerModule,
    TranslatePipe
  ],
  templateUrl: './offered-assignments.component.html',
  styleUrls: ['./offered-assignments.component.scss']
})
export class OfferedAssignmentsComponent implements OnInit {
  private http = inject(HttpClient);
  private snackBar = inject(MatSnackBar);
  private router = inject(Router);
  private cdr = inject(ChangeDetectorRef);

  assignments: OfferedAssignment[] = [];
  isLoading = true;

  ngOnInit(): void {
    this.loadAssignments();
  }

  loadAssignments(): void {
    this.isLoading = true;
    this.cdr.detectChanges();

    console.log('🔍 Loading offered assignments for executor...');

    this.http.get<any>(`${environment.apiUrl}/user/assignments/offered`)
      .subscribe({
        next: (response) => {
          console.log('Offered assignments response:', response);
          if (response.success) {
            this.assignments = response.data;
            console.log(`Loaded ${this.assignments.length} offered assignments`);
          }
          this.isLoading = false;
          this.cdr.detectChanges();
        },
        error: (error) => {
          console.error('Error loading assignments:', error);
          this.isLoading = false;
          this.cdr.detectChanges();
        }
      });
  }

  acceptAssignment(assignmentId: string): void {
    console.log('Accepting assignment:', assignmentId);

    this.http.post<any>(`${environment.apiUrl}/user/assignments/accept`, {
      assignmentId: assignmentId
    }).subscribe({
      next: (response) => {
        console.log('Accept response:', response);
        if (response.success) {
          this.snackBar.open(
            'Вы приняли задание! Ожидайте, когда заказчик выберет вас исполнителем и подтвердит начало работы.',
            'Закрыть',
            { duration: 6000 }
          );
          // Удаляем принятое задание из списка
          this.assignments = this.assignments.filter(a => a.id !== assignmentId);
          this.cdr.detectChanges();
        } else {
          this.snackBar.open(response.error || 'Ошибка', 'Закрыть', { duration: 3000 });
        }
      },
      error: (error) => {
        console.error('Error accepting assignment:', error);
        this.snackBar.open(error.error?.error || 'Ошибка', 'Закрыть', { duration: 3000 });
      }
    });
  }

  declineAssignment(assignmentId: string): void {
    const reason = prompt('Укажите причину отказа (необязательно):');
    this.http.post<any>(`${environment.apiUrl}/user/assignments/decline`, {
      assignmentId: assignmentId,
      reason: reason || undefined
    }).subscribe({
      next: (response) => {
        if (response.success) {
          this.snackBar.open('Задание отклонено', 'Закрыть', { duration: 3000 });
          this.assignments = this.assignments.filter(a => a.id !== assignmentId);
          this.cdr.detectChanges();
        }
      },
      error: (error) => {
        this.snackBar.open(error.error?.error || 'Ошибка', 'Закрыть', { duration: 3000 });
      }
    });
  }
}

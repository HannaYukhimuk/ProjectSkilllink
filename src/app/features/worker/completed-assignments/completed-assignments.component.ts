import { Component, inject, OnInit, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { MatCardModule } from '@angular/material/card';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatChipsModule } from '@angular/material/chips';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSnackBar } from '@angular/material/snack-bar';
import { AssignmentService, Assignment, AssignmentFilterRequest } from '../../../core/services/assignment.service';
import { AuthService } from '../../../core/services/auth.service';
import { TranslatePipe } from '../../../shared/pipes/translate.pipe';

@Component({
  selector: 'app-customer-completed-assignments',
  standalone: true,
  imports: [
    CommonModule,
    RouterLink,
    MatCardModule,
    MatButtonModule,
    MatIconModule,
    MatChipsModule,
    MatProgressSpinnerModule,
    TranslatePipe
  ],
  templateUrl: './completed-assignments.component.html',
  styleUrls: ['./completed-assignments.component.scss']
})
export class CustomerCompletedAssignmentsComponent implements OnInit {
  private assignmentService = inject(AssignmentService);
  private authService = inject(AuthService);
  private snackBar = inject(MatSnackBar);
  private cdr = inject(ChangeDetectorRef);

  assignments: Assignment[] = [];
  isLoading = true;

  ngOnInit(): void {
    this.loadAssignments();
  }

  loadAssignments(): void {
    const userId = this.authService.getUserIdFromToken();
    if (!userId || !this.isValidGuid(userId)) {
      this.snackBar.open('Не удалось определить пользователя. Войдите заново.', 'Закрыть', { duration: 3000 });
      this.isLoading = false;
      this.cdr.detectChanges();
      return;
    }

    const filter: AssignmentFilterRequest = {
      customerId: userId,
      status: 'Completed',
      page: 1,
      pageSize: 100,
      sortBy: 'completedAt',
      sortDescending: true,
      requiredVerifiedSkillIds: [],
      requiredCertificateIds: []
    };

    this.assignmentService.getAssignments(filter).subscribe({
      next: (res) => {
        if (res.success && res.data) {
          this.assignments = res.data.items;
        }
        this.isLoading = false;
        this.cdr.detectChanges();
      },
      error: (err) => {
        console.error(err);
        this.snackBar.open('Ошибка загрузки заданий', 'Закрыть', { duration: 3000 });
        this.isLoading = false;
        this.cdr.detectChanges();
      }
    });
  }

  private isValidGuid(id: string): boolean {
    const guidRegex = /^[0-9a-f]{8}-([0-9a-f]{4}-){3}[0-9a-f]{12}$/i;
    return guidRegex.test(id);
  }
}

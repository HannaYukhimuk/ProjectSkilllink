import { Component, inject, OnInit, ViewChild, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterLink } from '@angular/router';
import { MatCardModule } from '@angular/material/card';
import { MatTableModule, MatTableDataSource } from '@angular/material/table';
import { MatPaginatorModule, MatPaginator } from '@angular/material/paginator';
import { MatSortModule, MatSort } from '@angular/material/sort';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatChipsModule } from '@angular/material/chips';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import {MatDialog, MatDialogModule} from '@angular/material/dialog';
import { MatSnackBarModule, MatSnackBar } from '@angular/material/snack-bar';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MatNativeDateModule } from '@angular/material/core';
import { AssignmentService, Assignment, AssignmentFilterRequest } from '../../../../../core/services/assignment.service';
import {EditAssignmentDialogComponent} from '../edit-assignment-dialog/edit-assignment-dialog.component';
import {ConfirmDialogComponent} from '../confirm-dialog/confirm-dialog.component';

@Component({
  selector: 'app-admin-assignments',
  standalone: true,
  imports: [
    CommonModule,
    RouterLink,
    MatCardModule,
    MatTableModule,
    MatPaginatorModule,
    MatSortModule,
    MatButtonModule,
    MatIconModule,
    MatChipsModule,
    MatProgressSpinnerModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatDialogModule,
    MatSnackBarModule,
    MatTooltipModule,
    MatDatepickerModule,
    MatNativeDateModule
  ],
  templateUrl: './admin-assignments.component.html',
  styleUrls: ['./admin-assignments.component.scss']
})
export class AdminAssignmentsComponent implements OnInit {
  private assignmentService = inject(AssignmentService);
  private dialog = inject(MatDialog);
  private snackBar = inject(MatSnackBar);
  private router = inject(Router);
  private cdr = inject(ChangeDetectorRef);

  displayedColumns: string[] = ['title', 'customer', 'executor', 'budget', 'deadline', 'status', 'createdAt', 'responsesCount', 'actions'];
  dataSource = new MatTableDataSource<Assignment>([]);

  totalAssignments = 0;
  openCount = 0;
  inProgressCount = 0;
  completedCount = 0;
  isLoading = true;

  pageSize = 10;
  currentPage = 0;
  sortBy = 'createdAt';
  sortDescending = true;
  statusFilter = '';
  searchTerm = '';

  @ViewChild(MatPaginator) paginator!: MatPaginator;
  @ViewChild(MatSort) sort!: MatSort;

  ngOnInit(): void {
    this.loadAssignments();
  }

  loadAssignments(): void {
    this.isLoading = true;
    this.cdr.detectChanges();

    const filter: AssignmentFilterRequest = {
      status: this.statusFilter || undefined,
      searchTerm: this.searchTerm || undefined,
      page: this.currentPage + 1,
      pageSize: this.pageSize,
      sortBy: this.sortBy,
      sortDescending: this.sortDescending,
      requiredVerifiedSkillIds: [],
      requiredCertificateIds: []
    };

    this.assignmentService.getAssignments(filter).subscribe({
      next: (response) => {
        if (response.success && response.data) {
          this.dataSource.data = response.data.items;
          this.totalAssignments = response.data.totalCount;
          this.calculateStats(response.data.items);
        }
        this.isLoading = false;
        this.cdr.detectChanges();
      },
      error: (error) => {
        console.error('Error loading assignments:', error);
        this.snackBar.open('Ошибка загрузки заданий', 'Закрыть', { duration: 3000 });
        this.isLoading = false;
        this.cdr.detectChanges();
      }
    });
  }

  calculateStats(assignments: Assignment[]): void {
    this.openCount = assignments.filter(a => a.status === 'Open').length;
    this.inProgressCount = assignments.filter(a => a.status === 'InProgress').length;
    this.completedCount = assignments.filter(a => a.status === 'Completed').length;
    this.cdr.detectChanges();
  }

  applyFilter(event: Event): void {
    this.searchTerm = (event.target as HTMLInputElement).value;
    this.currentPage = 0;
    this.loadAssignments();
  }

  filterByStatus(status: string): void {
    this.statusFilter = status;
    this.currentPage = 0;
    this.loadAssignments();
  }

  sortData(sort: any): void {
    this.sortBy = sort.active;
    this.sortDescending = sort.direction === 'desc';
    this.loadAssignments();
  }

  onPageChange(event: any): void {
    this.pageSize = event.pageSize;
    this.currentPage = event.pageIndex;
    this.loadAssignments();
  }

  refresh(): void {
    this.loadAssignments();
  }

  editAssignment(assignment: Assignment): void {
    const dialogRef = this.dialog.open(EditAssignmentDialogComponent, {
      width: '700px',
      data: {
        id: assignment.id,
        title: assignment.title,
        description: assignment.description,
        budget: assignment.budget,
        deadline: assignment.deadline,
        status: assignment.status,
        executorId: assignment.executorId,
        skillIds: [],
        hashtagIds: assignment.hashtagIds || []
      }
    });

    dialogRef.afterClosed().subscribe(result => {
      if (result) {
        const updateRequest = {
          title: result.title,
          description: result.description,
          budget: result.budget,
          deadline: result.deadline,
          skillIds: result.skillIds || [],
          hashtagIds: result.hashtagIds || []
        };

        this.assignmentService.updateAssignment(assignment.id, updateRequest).subscribe({
          next: (response) => {
            if (response.success) {
              this.snackBar.open('Задание обновлено', 'Закрыть', { duration: 3000 });
              this.loadAssignments();
            } else {
              this.snackBar.open(response.error || 'Ошибка обновления', 'Закрыть', { duration: 3000 });
            }
          },
          error: (error) => {
            this.snackBar.open(error.error?.error || 'Ошибка обновления', 'Закрыть', { duration: 3000 });
          }
        });
      }
    });
  }

  viewDetails(assignment: Assignment): void {
    this.router.navigate(['/assignments', assignment.id]);
  }

  deleteAssignment(assignment: Assignment): void {
    const confirmDialog = this.dialog.open(ConfirmDialogComponent, {
      width: '450px',
      data: {
        title: 'Удаление задания',
        message: `Вы уверены, что хотите удалить задание "${assignment.title}"?`,
        warning: assignment.status !== 'Open' ? 'Внимание: задание не в статусе "Открыто". Удаление может быть нежелательно.' : '',
        confirmText: 'Удалить',
        isDanger: true
      }
    });

    confirmDialog.afterClosed().subscribe(result => {
      if (result) {
        this.assignmentService.deleteAssignment(assignment.id).subscribe({
          next: (response) => {
            if (response.success) {
              this.snackBar.open('Задание удалено', 'Закрыть', { duration: 3000 });
              this.loadAssignments();
            } else {
              this.snackBar.open(response.error || 'Ошибка удаления', 'Закрыть', { duration: 3000 });
            }
          },
          error: (error) => {
            this.snackBar.open(error.error?.error || 'Ошибка удаления', 'Закрыть', { duration: 3000 });
          }
        });
      }
    });
  }

  isExpired(deadline: Date): boolean {
    return new Date(deadline) < new Date();
  }

  getStatusColor(status: string): string {
    switch (status) {
      case 'Open': return 'primary';
      case 'InProgress': return 'accent';
      case 'Completed': return 'primary';
      case 'Cancelled': return 'warn';
      case 'Dispute': return 'warn';
      default: return 'default';
    }
  }

  getStatusText(status: string): string {
    switch (status) {
      case 'Open': return 'Открыто';
      case 'InProgress': return 'В работе';
      case 'Completed': return 'Завершено';
      case 'Cancelled': return 'Отменено';
      case 'Dispute': return 'Спор';
      default: return status;
    }
  }
}

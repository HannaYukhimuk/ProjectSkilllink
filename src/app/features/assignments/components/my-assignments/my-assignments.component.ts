import { Component, inject, OnInit, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { MatCardModule } from '@angular/material/card';
import { MatTableModule, MatTableDataSource } from '@angular/material/table';
import { MatPaginatorModule, MatPaginator, PageEvent } from '@angular/material/paginator';
import { MatSortModule, MatSort } from '@angular/material/sort';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatChipsModule } from '@angular/material/chips';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatTabsModule } from '@angular/material/tabs';
import { MatTooltipModule } from '@angular/material/tooltip';
import { AssignmentService, Assignment } from '../../../../core/services/assignment.service';

@Component({
  selector: 'app-my-assignments',
  standalone: true,
  imports: [
    CommonModule, RouterLink, MatCardModule, MatTableModule, MatPaginatorModule,
    MatSortModule, MatButtonModule, MatIconModule, MatChipsModule, MatProgressSpinnerModule,
    MatTabsModule, MatTooltipModule
  ],
  templateUrl: './my-assignments.component.html',
  styleUrls: ['./my-assignments.component.scss']
})
export class MyAssignmentsComponent implements OnInit {
  private assignmentService = inject(AssignmentService);
  private cdr = inject(ChangeDetectorRef);

  createdColumns: string[] = ['title', 'budget', 'deadline', 'status', 'responsesCount', 'actions'];
  executingColumns: string[] = ['title', 'customer', 'budget', 'deadline', 'status', 'actions'];

  createdDataSource = new MatTableDataSource<Assignment>([]);
  executingDataSource = new MatTableDataSource<Assignment>([]);

  createdTotal = 0;
  executingTotal = 0;
  isLoadingCreated = true;
  isLoadingExecuting = true;

  createdPage = 0;
  executingPage = 0;
  pageSize = 10;

  ngOnInit(): void {
    this.loadCreatedAssignments();
    this.loadExecutingAssignments();
  }

  loadCreatedAssignments(): void {
    this.isLoadingCreated = true;
    this.cdr.detectChanges();

    this.assignmentService.getMyCreatedAssignments(undefined, this.createdPage + 1, this.pageSize).subscribe({
      next: (response) => {
        if (response.success && response.data) {
          this.createdDataSource.data = response.data.items;
          this.createdTotal = response.data.totalCount;
          console.log('Created assignments loaded:', this.createdDataSource.data.length);
        }
        this.isLoadingCreated = false;
        this.cdr.detectChanges();
      },
      error: (error) => {
        console.error('Error loading created assignments:', error);
        this.isLoadingCreated = false;
        this.cdr.detectChanges();
      }
    });
  }

  loadExecutingAssignments(): void {
    this.isLoadingExecuting = true;
    this.cdr.detectChanges();

    this.assignmentService.getMyExecutingAssignments(undefined, this.executingPage + 1, this.pageSize).subscribe({
      next: (response) => {
        if (response.success && response.data) {
          this.executingDataSource.data = response.data.items;
          this.executingTotal = response.data.totalCount;
          console.log('Executing assignments loaded:', this.executingDataSource.data.length);
        }
        this.isLoadingExecuting = false;
        this.cdr.detectChanges();
      },
      error: (error) => {
        console.error('Error loading executing assignments:', error);
        this.isLoadingExecuting = false;
        this.cdr.detectChanges();
      }
    });
  }

  onTabChange(event: any): void {
    if (event.index === 0) {
      this.loadCreatedAssignments();
    } else {
      this.loadExecutingAssignments();
    }
  }

  onCreatedPageChange(event: PageEvent): void {
    this.createdPage = event.pageIndex;
    this.pageSize = event.pageSize;
    this.loadCreatedAssignments();
  }

  onExecutingPageChange(event: PageEvent): void {
    this.executingPage = event.pageIndex;
    this.pageSize = event.pageSize;
    this.loadExecutingAssignments();
  }

  getStatusColor(status: string): string {
    switch (status) {
      case 'Open': return 'primary';
      case 'InProgress': return 'accent';
      case 'Completed': return 'primary';
      case 'Cancelled': return 'warn';
      default: return 'default';
    }
  }

  getStatusText(status: string): string {
    switch (status) {
      case 'Open': return 'Открыто';
      case 'InProgress': return 'В работе';
      case 'Completed': return 'Завершено';
      case 'Cancelled': return 'Отменено';
      default: return status;
    }
  }
}

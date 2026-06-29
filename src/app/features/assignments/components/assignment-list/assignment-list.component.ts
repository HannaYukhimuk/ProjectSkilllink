import { Component, inject, OnInit, ViewChild, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { MatCardModule } from '@angular/material/card';
import { MatTableModule, MatTableDataSource } from '@angular/material/table';
import { MatPaginatorModule, MatPaginator, PageEvent } from '@angular/material/paginator';
import { MatSortModule, MatSort, Sort } from '@angular/material/sort';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatChipsModule } from '@angular/material/chips';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatTooltipModule } from '@angular/material/tooltip';
import { AssignmentService, Assignment, AssignmentFilterRequest } from '../../../../core/services/assignment.service';
import { AuthService } from '../../../../core/services/auth.service';

@Component({
  selector: 'app-assignment-list',
  standalone: true,
  imports: [
    CommonModule, RouterLink, MatCardModule, MatTableModule, MatPaginatorModule,
    MatSortModule, MatButtonModule, MatIconModule, MatChipsModule, MatProgressSpinnerModule,
    MatFormFieldModule, MatInputModule, MatSelectModule, MatTooltipModule
  ],
  templateUrl: './assignment-list.component.html',
  styleUrls: ['./assignment-list.component.scss']
})
export class AssignmentListComponent implements OnInit {
  private assignmentService = inject(AssignmentService);
  private authService = inject(AuthService);
  private cdr = inject(ChangeDetectorRef);

  displayedColumns: string[] = ['title', 'budget', 'deadline', 'status', 'skills', 'responsesCount', 'actions'];
  dataSource = new MatTableDataSource<Assignment>([]);

  totalItems = 0;
  isLoading = true;
  pageSize = 10;
  currentPage = 0;
  sortBy = 'createdAt';
  sortDescending = true;
  statusFilter = '';
  searchTerm = '';
  isAuthenticated = false;

  @ViewChild(MatPaginator) paginator!: MatPaginator;
  @ViewChild(MatSort) sort!: MatSort;

  ngOnInit(): void {
    this.isAuthenticated = !!this.authService.getToken();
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
          this.totalItems = response.data.totalCount;
          console.log('Assignments loaded:', this.dataSource.data.length);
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

  sortData(sort: Sort): void {
    this.sortBy = sort.active;
    this.sortDescending = sort.direction === 'desc';
    this.currentPage = 0;
    this.loadAssignments();
  }

  onPageChange(event: PageEvent): void {
    this.pageSize = event.pageSize;
    this.currentPage = event.pageIndex;
    this.loadAssignments();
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

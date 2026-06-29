import { Component, inject, OnInit, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MatCardModule } from '@angular/material/card';
import { MatTableModule, MatTableDataSource } from '@angular/material/table';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatChipsModule } from '@angular/material/chips';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatTabsModule } from '@angular/material/tabs';
import { MatDialog, MatDialogModule } from '@angular/material/dialog';
import { StatisticsPermissionService } from '../../../../core/services/statistics-permission.service';
import { User } from '../../../../core/services/user.service';

@Component({
  selector: 'app-statistics-access',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    MatCardModule,
    MatTableModule,
    MatButtonModule,
    MatIconModule,
    MatChipsModule,
    MatProgressSpinnerModule,
    MatSnackBarModule,
    MatTooltipModule,
    MatCheckboxModule,
    MatFormFieldModule,
    MatInputModule,
    MatTabsModule,
    MatDialogModule
  ],
  templateUrl: './statistics-access.component.html',
  styleUrls: ['./statistics-access.component.scss']
})
export class StatisticsAccessComponent implements OnInit {
  private statisticsPermissionService = inject(StatisticsPermissionService);
  private snackBar = inject(MatSnackBar);
  private cdr = inject(ChangeDetectorRef);

  // С доступом
  customersWithAccess: User[] = [];
  withAccessDataSource = new MatTableDataSource<User>([]);
  displayedColumnsWithAccess: string[] = ['select', 'user', 'rating', 'tasks', 'registered', 'actions'];
  isLoadingWithAccess = true;
  selectedWithAccessIds = new Set<string>();

  // Без доступа
  customersWithoutAccess: User[] = [];
  withoutAccessDataSource = new MatTableDataSource<User>([]);
  displayedColumnsWithoutAccess: string[] = ['select', 'user', 'rating', 'tasks', 'registered', 'actions'];
  isLoadingWithoutAccess = true;
  selectedWithoutAccessIds = new Set<string>();

  get isAllWithAccessSelected(): boolean {
    return this.customersWithAccess.length > 0 &&
      this.selectedWithAccessIds.size === this.customersWithAccess.length;
  }

  get isSomeWithAccessSelected(): boolean {
    return this.selectedWithAccessIds.size > 0 &&
      this.selectedWithAccessIds.size < this.customersWithAccess.length;
  }

  get isAllWithoutAccessSelected(): boolean {
    return this.customersWithoutAccess.length > 0 &&
      this.selectedWithoutAccessIds.size === this.customersWithoutAccess.length;
  }

  get isSomeWithoutAccessSelected(): boolean {
    return this.selectedWithoutAccessIds.size > 0 &&
      this.selectedWithoutAccessIds.size < this.customersWithoutAccess.length;
  }

  ngOnInit(): void {
    this.loadCustomersWithAccess();
    this.loadCustomersWithoutAccess();
  }

  onTabChange(event: any): void {
    if (event.index === 0) {
      this.loadCustomersWithAccess();
    } else {
      this.loadCustomersWithoutAccess();
    }
  }

  loadCustomersWithAccess(): void {
    this.isLoadingWithAccess = true;
    this.cdr.detectChanges();

    this.statisticsPermissionService.getCustomersWithAccess().subscribe({
      next: (response) => {
        if (response.success && response.data) {
          this.customersWithAccess = response.data;
          this.withAccessDataSource.data = this.customersWithAccess;
        }
        this.isLoadingWithAccess = false;
        this.cdr.detectChanges();
      },
      error: (error) => {
        console.error('Error loading customers with access:', error);
        this.snackBar.open('Ошибка загрузки списка', 'Закрыть', { duration: 3000 });
        this.isLoadingWithAccess = false;
        this.cdr.detectChanges();
      }
    });
  }

  loadCustomersWithoutAccess(): void {
    this.isLoadingWithoutAccess = true;
    this.cdr.detectChanges();

    this.statisticsPermissionService.getCustomersWithoutAccess().subscribe({
      next: (response) => {
        if (response.success && response.data) {
          this.customersWithoutAccess = response.data;
          this.withoutAccessDataSource.data = this.customersWithoutAccess;
        }
        this.isLoadingWithoutAccess = false;
        this.cdr.detectChanges();
      },
      error: (error) => {
        console.error('Error loading customers without access:', error);
        this.snackBar.open('Ошибка загрузки списка', 'Закрыть', { duration: 3000 });
        this.isLoadingWithoutAccess = false;
        this.cdr.detectChanges();
      }
    });
  }

  refreshWithAccess(): void {
    this.selectedWithAccessIds.clear();
    this.loadCustomersWithAccess();
  }

  refreshWithoutAccess(): void {
    this.selectedWithoutAccessIds.clear();
    this.loadCustomersWithoutAccess();
  }

  toggleSelectAllWithAccess(checked: boolean): void {
    if (checked) {
      this.customersWithAccess.forEach(c => this.selectedWithAccessIds.add(c.id));
    } else {
      this.selectedWithAccessIds.clear();
    }
    this.updateWithAccessDataSource();
  }

  toggleSelectWithAccess(userId: string, checked: boolean): void {
    if (checked) {
      this.selectedWithAccessIds.add(userId);
    } else {
      this.selectedWithAccessIds.delete(userId);
    }
    this.updateWithAccessDataSource();
  }

  toggleSelectAllWithoutAccess(checked: boolean): void {
    if (checked) {
      this.customersWithoutAccess.forEach(c => this.selectedWithoutAccessIds.add(c.id));
    } else {
      this.selectedWithoutAccessIds.clear();
    }
    this.updateWithoutAccessDataSource();
  }

  toggleSelectWithoutAccess(userId: string, checked: boolean): void {
    if (checked) {
      this.selectedWithoutAccessIds.add(userId);
    } else {
      this.selectedWithoutAccessIds.delete(userId);
    }
    this.updateWithoutAccessDataSource();
  }

  updateWithAccessDataSource(): void {
    this.withAccessDataSource.data = [...this.customersWithAccess];
  }

  updateWithoutAccessDataSource(): void {
    this.withoutAccessDataSource.data = [...this.customersWithoutAccess];
  }

  clearSelection(tab: 'with' | 'without'): void {
    if (tab === 'with') {
      this.selectedWithAccessIds.clear();
      this.updateWithAccessDataSource();
    } else {
      this.selectedWithoutAccessIds.clear();
      this.updateWithoutAccessDataSource();
    }
  }

  grantSingle(userId: string): void {
    this.statisticsPermissionService.grantPermission({ userId }).subscribe({
      next: (response) => {
        if (response.success) {
          this.snackBar.open('Доступ предоставлен', 'Закрыть', { duration: 2000 });
          this.loadCustomersWithAccess();
          this.loadCustomersWithoutAccess();
        } else {
          this.snackBar.open(response.error || 'Ошибка', 'Закрыть', { duration: 3000 });
        }
      },
      error: (error) => {
        this.snackBar.open(error.error?.error || 'Ошибка', 'Закрыть', { duration: 3000 });
      }
    });
  }

  revokeSingle(userId: string): void {
    this.statisticsPermissionService.revokePermission({ userId }).subscribe({
      next: (response) => {
        if (response.success) {
          this.snackBar.open('Доступ отозван', 'Закрыть', { duration: 2000 });
          this.loadCustomersWithAccess();
          this.loadCustomersWithoutAccess();
        } else {
          this.snackBar.open(response.error || 'Ошибка', 'Закрыть', { duration: 3000 });
        }
      },
      error: (error) => {
        this.snackBar.open(error.error?.error || 'Ошибка', 'Закрыть', { duration: 3000 });
      }
    });
  }

  grantSelected(): void {
    const userIds = Array.from(this.selectedWithoutAccessIds);
    if (userIds.length === 0) return;

    this.statisticsPermissionService.bulkGrantPermission({ userIds }).subscribe({
      next: (response) => {
        if (response.success) {
          this.snackBar.open(`Доступ предоставлен ${response.data?.totalSuccess} пользователям`, 'Закрыть', { duration: 3000 });
          this.selectedWithoutAccessIds.clear();
          this.loadCustomersWithAccess();
          this.loadCustomersWithoutAccess();
        } else {
          this.snackBar.open(response.error || 'Ошибка', 'Закрыть', { duration: 3000 });
        }
      },
      error: (error) => {
        this.snackBar.open(error.error?.error || 'Ошибка', 'Закрыть', { duration: 3000 });
      }
    });
  }

  revokeSelected(): void {
    const userIds = Array.from(this.selectedWithAccessIds);
    if (userIds.length === 0) return;

    this.statisticsPermissionService.bulkRevokePermission({ userIds }).subscribe({
      next: (response) => {
        if (response.success) {
          this.snackBar.open(`Доступ отозван у ${response.data?.totalSuccess} пользователей`, 'Закрыть', { duration: 3000 });
          this.selectedWithAccessIds.clear();
          this.loadCustomersWithAccess();
          this.loadCustomersWithoutAccess();
        } else {
          this.snackBar.open(response.error || 'Ошибка', 'Закрыть', { duration: 3000 });
        }
      },
      error: (error) => {
        this.snackBar.open(error.error?.error || 'Ошибка', 'Закрыть', { duration: 3000 });
      }
    });
  }
}

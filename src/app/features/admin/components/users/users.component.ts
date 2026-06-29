import {
  Component,
  inject,
  OnInit,
  ViewChild,
  AfterViewInit,
  ChangeDetectorRef
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormsModule } from '@angular/forms';
import { MatCardModule } from '@angular/material/card';
import { MatTableModule, MatTableDataSource } from '@angular/material/table';
import { MatPaginatorModule, MatPaginator, PageEvent } from '@angular/material/paginator';
import { MatSortModule, MatSort, Sort } from '@angular/material/sort';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatDialog, MatDialogModule } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatChipsModule } from '@angular/material/chips';
import { UserService, User, UserFilterRequest } from '../../../../core/services/user.service';
import { finalize } from 'rxjs/operators';
import { UserDialogComponent } from './user-dialog/user-dialog.component';
import { BlockDialogComponent } from './block-dialog/block-dialog.component';
import { ConfirmDialogComponent } from './confirm-dialog/confirm-dialog.component';

@Component({
  selector: 'app-users',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    FormsModule,
    MatCardModule,
    MatTableModule,
    MatPaginatorModule,
    MatSortModule,
    MatButtonModule,
    MatIconModule,
    MatDialogModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatSnackBarModule,
    MatProgressSpinnerModule,
    MatTooltipModule,
    MatChipsModule,
    UserDialogComponent,
    BlockDialogComponent,
    ConfirmDialogComponent
  ],
  templateUrl: './users.component.html',
  styleUrls: ['./users.component.scss']
})
export class UsersComponent implements OnInit, AfterViewInit {
  private userService = inject(UserService);
  private dialog = inject(MatDialog);
  private snackBar = inject(MatSnackBar);
  private cdr = inject(ChangeDetectorRef);

  displayedColumns: string[] = ['login', 'email', 'role', 'status', 'tasks', 'rating', 'createdAt', 'lastLogin', 'actions'];
  dataSource = new MatTableDataSource<User>([]);

  allUsers: User[] = [];

  totalUsers = 0;
  isLoading = true;
  isLoadingStats = false;
  pageSize = 10;
  currentPage = 0;

  // Статистика
  statistics = { total: 0, active: 0, blocked: 0, admins: 0 };

  private currentFilter: UserFilterRequest = {
    page: 1,
    pageSize: 10,
    sortBy: 'createdAt',
    sortDescending: true
  };

  @ViewChild(MatPaginator) paginator!: MatPaginator;
  @ViewChild(MatSort) sort!: MatSort;

  ngOnInit(): void {
    this.loadUsers();
    this.loadAllUsersForStatistics();
  }

  ngAfterViewInit() {
    if (this.sort) {
      this.sort.active = 'createdAt';
      this.sort.direction = 'desc';
      this.sort.sortChange.subscribe((sort: Sort) => {
        this.currentFilter.sortBy = sort.active;
        this.currentFilter.sortDescending = sort.direction === 'desc';
        this.currentFilter.page = 1;
        this.currentPage = 0;
        this.loadUsers();
      });
    }
  }

  loadAllUsersForStatistics(): void {
    this.isLoadingStats = true;

    const allUsersFilter: UserFilterRequest = {
      page: 1,
      pageSize: 10000,
      sortBy: 'createdAt',
      sortDescending: true
    };

    this.userService.getUsers(allUsersFilter).subscribe({
      next: (response: any) => {
        if (response.success && response.data) {
          this.allUsers = response.data.items;
          this.updateStatisticsFromAllUsers();
        } else {
          console.warn('Could not load all users, using current page data');
          this.updateStatisticsFromCurrentData();
        }
        this.isLoadingStats = false;
        this.cdr.detectChanges();
      },
      error: (error: any) => {
        console.error('Error loading all users:', error);
        this.updateStatisticsFromCurrentData();
        this.isLoadingStats = false;
        this.cdr.detectChanges();
      }
    });
  }

  updateStatisticsFromAllUsers(): void {
    const activeUsers = this.allUsers.filter(u => u.isActive === true).length;
    const blockedUsers = this.allUsers.filter(u => u.isActive === false).length;
    const admins = this.allUsers.filter(u => u.role === 'Admin').length;

    this.statistics = {
      total: this.allUsers.length,
      active: activeUsers,
      blocked: blockedUsers,
      admins: admins
    };

    console.log('=== ОБНОВЛЕННАЯ СТАТИСТИКА ===');
    console.log('Total:', this.statistics.total);
    console.log('Active (isActive=true):', this.statistics.active);
    console.log('Blocked (isActive=false):', this.statistics.blocked);
    console.log('Admins:', this.statistics.admins);

    this.cdr.detectChanges();
  }

  updateStatisticsFromCurrentData(): void {
    const currentData = this.dataSource.data;
    if (currentData && currentData.length > 0) {
      const activeUsers = currentData.filter(u => u.isActive === true).length;
      const blockedUsers = currentData.filter(u => u.isActive === false).length;
      const admins = currentData.filter(u => u.role === 'Admin').length;

      this.statistics = {
        total: this.totalUsers,
        active: activeUsers,
        blocked: blockedUsers,
        admins: admins
      };
    } else {
      this.userService.getStatistics().subscribe({
        next: (response: any) => {
          if (response.success && response.data) {
            this.statistics = {
              total: response.data.total || 0,
              active: response.data.active || 0,
              blocked: response.data.blocked || 0,
              admins: response.data.admins || 0
            };
          }
        },
        error: (err) => {
          console.error('Error getting statistics:', err);
        }
      });
    }
    this.cdr.detectChanges();
  }

  refreshStatistics(): void {
    this.loadAllUsersForStatistics();
    this.snackBar.open('Статистика обновлена', 'Закрыть', { duration: 2000 });
  }

  loadUsers(): void {
    this.isLoading = true;
    this.cdr.detectChanges();

    this.userService.getUsers(this.currentFilter)
      .pipe(finalize(() => {
        this.isLoading = false;
        this.cdr.detectChanges();
      }))
      .subscribe({
        next: (response: any) => {
          if (response.success && response.data) {
            this.dataSource.data = response.data.items;
            this.totalUsers = response.data.totalCount;

            if (this.allUsers.length === 0) {
              this.updateStatisticsFromCurrentData();
            }

            this.cdr.detectChanges();
          } else {
            console.error('API returned error:', response.error);
            this.snackBar.open(response.error || 'Ошибка загрузки пользователей', 'Закрыть', { duration: 3000 });
          }
        },
        error: (error: any) => {
          console.error('Error loading users:', error);
          this.snackBar.open('Ошибка при загрузке пользователей', 'Закрыть', { duration: 3000 });
        }
      });
  }

  applyFilter(event: Event): void {
    const filterValue = (event.target as HTMLInputElement).value;
    this.currentFilter.searchTerm = filterValue || undefined;
    this.currentFilter.page = 1;
    this.currentPage = 0;
    this.loadUsers();
  }

  filterByRole(role: string): void {
    this.currentFilter.role = role || undefined;
    this.currentFilter.page = 1;
    this.currentPage = 0;
    this.loadUsers();
  }

  filterByStatus(status: string): void {
    if (status === 'true') {
      this.currentFilter.isActive = true;
    } else if (status === 'false') {
      this.currentFilter.isActive = false;
    } else {
      this.currentFilter.isActive = undefined;
    }
    this.currentFilter.page = 1;
    this.currentPage = 0;
    this.loadUsers();
  }

  onPageChange(event: PageEvent): void {
    this.currentFilter.page = event.pageIndex + 1;
    this.currentFilter.pageSize = event.pageSize;
    this.currentPage = event.pageIndex;
    this.loadUsers();
  }

  createUser(): void {
    this.dialog.open(UserDialogComponent, { width: '500px', data: {} })
      .afterClosed().subscribe((result: any) => {
      if (result) {
        this.userService.createUser({
          login: result.login,
          email: result.email,
          password: result.password,
          role: result.role
        }).subscribe({
          next: (response: any) => {
            if (response.success) {
              this.snackBar.open('Пользователь создан', 'Закрыть', { duration: 3000 });
              this.loadUsers();
              this.refreshStatistics();
            } else {
              this.snackBar.open(response.error || 'Ошибка при создании', 'Закрыть', { duration: 3000 });
            }
          },
          error: (error: any) => {
            this.snackBar.open(error.error?.error || 'Ошибка при создании пользователя', 'Закрыть', { duration: 3000 });
          }
        });
      }
    });
  }

  editUser(user: User): void {
    this.dialog.open(UserDialogComponent, {
      width: '500px',
      data: { id: user.id, login: user.login, email: user.email, role: user.role }
    }).afterClosed().subscribe((result: any) => {
      if (result) {
        const updateData: any = {};
        if (result.login !== user.login) updateData.login = result.login;
        if (result.email !== user.email) updateData.email = result.email;
        if (result.role !== user.role) updateData.role = result.role;
        if (result.password) updateData.password = result.password;

        if (Object.keys(updateData).length > 0) {
          this.userService.updateUser(user.id, updateData).subscribe({
            next: (response: any) => {
              if (response.success) {
                this.snackBar.open('Пользователь обновлен', 'Закрыть', { duration: 3000 });
                this.loadUsers();
                this.refreshStatistics();
              } else {
                this.snackBar.open(response.error || 'Ошибка при обновлении', 'Закрыть', { duration: 3000 });
              }
            },
            error: (error: any) => {
              this.snackBar.open(error.error?.error || 'Ошибка при обновлении пользователя', 'Закрыть', { duration: 3000 });
            }
          });
        }
      }
    });
  }

  toggleBlockUser(user: User): void {
    const isBlocking = user.isActive;
    const actionText = isBlocking ? 'заблокировать' : 'разблокировать';

    this.dialog.open(BlockDialogComponent, {
      width: '450px',
      data: {
        isActive: user.isActive,
        message: isBlocking
          ? `Вы уверены, что хотите заблокировать пользователя "${user.login}"?`
          : `Вы уверены, что хотите разблокировать пользователя "${user.login}"?`
      }
    }).afterClosed().subscribe((result: any) => {
      if (result?.confirmed) {
        const action = user.isActive
          ? this.userService.blockUser(user.id, result.reason)
          : this.userService.unblockUser(user.id);

        action.subscribe({
          next: (response: any) => {
            if (response.success) {
              this.snackBar.open(
                user.isActive ? 'Пользователь заблокирован' : 'Пользователь разблокирован',
                'Закрыть',
                { duration: 3000 }
              );
              this.loadUsers();
              this.refreshStatistics();
            } else {
              this.snackBar.open(response.error || 'Ошибка', 'Закрыть', { duration: 3000 });
            }
          },
          error: (error: any) => {
            this.snackBar.open(error.error?.error || 'Ошибка при изменении статуса', 'Закрыть', { duration: 3000 });
          }
        });
      }
    });
  }

  deleteUser(user: User): void {
    this.dialog.open(ConfirmDialogComponent, {
      width: '400px',
      data: { title: 'Удаление пользователя', message: `Удалить "${user.login}"? Действие необратимо.` }
    }).afterClosed().subscribe((result: boolean) => {
      if (result) {
        this.userService.deleteUser(user.id).subscribe({
          next: (response: any) => {
            if (response.success) {
              this.snackBar.open('Пользователь удален', 'Закрыть', { duration: 3000 });
              this.loadUsers();
              this.refreshStatistics();
            } else {
              this.snackBar.open(response.error || 'Ошибка при удалении', 'Закрыть', { duration: 3000 });
            }
          },
          error: (error: any) => {
            this.snackBar.open(error.error?.error || 'Ошибка при удалении пользователя', 'Закрыть', { duration: 3000 });
          }
        });
      }
    });
  }

  getRoleColor(role: string): string {
    switch (role) {
      case 'Admin': return 'warn';
      case 'Customer': return 'primary';
      default: return 'accent';
    }
  }

  getRoleName(role: string): string {
    switch (role) {
      case 'Admin': return 'Администратор';
      case 'Customer': return 'Заказчик';
      default: return 'Исполнитель';
    }
  }

  getLastLoginDate(date?: string): string {
    if (!date) return '—';
    return new Date(date).toLocaleString('ru-RU', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  }
}

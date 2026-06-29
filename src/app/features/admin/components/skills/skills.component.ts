import { Component, inject, OnInit, ViewChild, AfterViewInit, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule } from '@angular/forms';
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
import { MatSlideToggleModule } from '@angular/material/slide-toggle';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatTabsModule } from '@angular/material/tabs';
import { SkillService, Skill, CreateSkillRequest, UpdateSkillRequest, SkillFilterRequest } from '../../../../core/services/skill.service';
import { SkillDialogComponent } from './skill-dialog/skill-dialog.component';
import { ConfirmDialogComponent } from './confirm-dialog/confirm-dialog.component';

@Component({
  selector: 'app-skills',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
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
    MatSlideToggleModule,
    MatProgressBarModule,
    MatTabsModule
  ],
  templateUrl: './skills.component.html',
  styleUrls: ['./skills.component.scss']
})
export class SkillsComponent implements OnInit, AfterViewInit {
  private skillService = inject(SkillService);
  private dialog = inject(MatDialog);
  private snackBar = inject(MatSnackBar);
  private cdr = inject(ChangeDetectorRef);

  displayedColumns: string[] = ['name', 'category', 'usersCount', 'assignmentsCount', 'status', 'createdAt', 'actions'];
  dataSource = new MatTableDataSource<Skill>([]);

  totalSkills = 0;
  activeSkills = 0;
  categoriesCount = 0;
  totalUsersWithSkills = 0;
  isLoading = true;
  isTableLoading = false;

  categories: string[] = [];
  selectedCategory = '';
  selectedStatus = '';
  searchTerm = '';

  pageSize = 10;
  currentPage = 0;
  sortBy = 'name';
  sortDescending = false;

  @ViewChild(MatPaginator) paginator!: MatPaginator;
  @ViewChild(MatSort) sort!: MatSort;

  ngOnInit(): void {
    this.loadSkills();
    this.loadCategories();
    this.loadStatistics();
  }

  ngAfterViewInit() {
    if (this.sort) {
      this.sort.sortChange.subscribe(() => {
        this.sortBy = this.sort.active;
        this.sortDescending = this.sort.direction === 'desc';
        this.currentPage = 0;
        this.loadSkills();
      });
    }
  }

  loadSkills(): void {
    this.isTableLoading = true;
    this.cdr.detectChanges();

    const filter: SkillFilterRequest = {
      searchTerm: this.searchTerm,
      category: this.selectedCategory || undefined,
      isActive: this.selectedStatus ? this.selectedStatus === 'true' : undefined,
      page: this.currentPage + 1,
      pageSize: this.pageSize,
      sortBy: this.sortBy,
      sortDescending: this.sortDescending
    };

    this.skillService.getSkills(filter).subscribe({
      next: (response) => {
        if (response.success && response.data) {
          this.dataSource.data = response.data.items;
          this.totalSkills = response.data.totalCount;
          this.activeSkills = response.data.items.filter(s => s.isActive).length;
          console.log('Skills loaded:', this.dataSource.data.length);
        } else {
          console.error('API error:', response.error);
          this.snackBar.open(response.error || 'Ошибка загрузки навыков', 'Закрыть', { duration: 3000 });
        }
        this.isTableLoading = false;
        this.isLoading = false;
        this.cdr.detectChanges();
      },
      error: (error) => {
        console.error('Error loading skills:', error);
        this.snackBar.open('Ошибка при загрузке навыков', 'Закрыть', { duration: 3000 });
        this.isTableLoading = false;
        this.isLoading = false;
        this.cdr.detectChanges();
      }
    });
  }

  loadCategories(): void {
    this.skillService.getAllCategories().subscribe({
      next: (response) => {
        if (response.success && response.data) {
          this.categories = response.data;
          this.categoriesCount = response.data.length;
          this.cdr.detectChanges();
        }
      },
      error: (error) => {
        console.error('Error loading categories:', error);
      }
    });
  }

  loadStatistics(): void {
    this.skillService.getPopularSkills(1).subscribe({
      next: (response) => {
        if (response.success && response.data) {
          this.cdr.detectChanges();
        }
      },
      error: (error) => {
        console.error('Error loading statistics:', error);
      }
    });
  }

  applyFilter(event: Event): void {
    this.searchTerm = (event.target as HTMLInputElement).value;
    this.currentPage = 0;
    this.loadSkills();
  }

  filterByCategory(category: string): void {
    this.selectedCategory = category;
    this.currentPage = 0;
    this.loadSkills();
  }

  filterByStatus(status: string): void {
    this.selectedStatus = status;
    this.currentPage = 0;
    this.loadSkills();
  }

  sortData(sort: Sort): void {
    this.sortBy = sort.active;
    this.sortDescending = sort.direction === 'desc';
    this.currentPage = 0;
    this.loadSkills();
  }

  onPageChange(event: PageEvent): void {
    this.pageSize = event.pageSize;
    this.currentPage = event.pageIndex;
    this.loadSkills();
  }

  refresh(): void {
    this.loadSkills();
    this.loadCategories();
  }

  createSkill(): void {
    const dialogRef = this.dialog.open(SkillDialogComponent, {
      width: '600px',
      data: {}
    });

    dialogRef.afterClosed().subscribe(result => {
      if (result) {
        const request: CreateSkillRequest = {
          name: result.name,
          category: result.category,
          description: result.description || undefined,
          icon: result.icon || undefined
        };

        this.skillService.createSkill(request).subscribe({
          next: (response) => {
            if (response.success) {
              this.snackBar.open('Навык успешно создан', 'Закрыть', { duration: 3000 });
              this.loadSkills();
              this.loadCategories();
            } else {
              this.snackBar.open(response.error || 'Ошибка при создании навыка', 'Закрыть', { duration: 3000 });
            }
          },
          error: (error) => {
            this.snackBar.open(error.error?.error || 'Ошибка при создании навыка', 'Закрыть', { duration: 3000 });
          }
        });
      }
    });
  }

  editSkill(skill: Skill): void {
    const dialogRef = this.dialog.open(SkillDialogComponent, {
      width: '600px',
      data: {
        id: skill.id,
        name: skill.name,
        category: skill.category,
        description: skill.description,
        icon: skill.icon,
        isActive: skill.isActive
      }
    });

    dialogRef.afterClosed().subscribe(result => {
      if (result) {
        const request: UpdateSkillRequest = {
          name: result.name,
          category: result.category,
          description: result.description || undefined,
          icon: result.icon || undefined,
          isActive: result.isActive
        };

        this.skillService.updateSkill(skill.id, request).subscribe({
          next: (response) => {
            if (response.success) {
              this.snackBar.open('Навык успешно обновлен', 'Закрыть', { duration: 3000 });
              this.loadSkills();
              this.loadCategories();
            } else {
              this.snackBar.open(response.error || 'Ошибка при обновлении навыка', 'Закрыть', { duration: 3000 });
            }
          },
          error: (error) => {
            this.snackBar.open(error.error?.error || 'Ошибка при обновлении навыка', 'Закрыть', { duration: 3000 });
          }
        });
      }
    });
  }

  toggleSkillStatus(skill: Skill): void {
    const action = skill.isActive ? 'деактивировать' : 'активировать';
    const newStatus = !skill.isActive;

    const confirmDialog = this.dialog.open(ConfirmDialogComponent, {
      width: '400px',
      data: {
        title: `${skill.isActive ? 'Деактивация' : 'Активация'} навыка`,
        message: `Вы уверены, что хотите ${action} навык "${skill.name}"?`,
        confirmText: skill.isActive ? 'Деактивировать' : 'Активировать',
        isDanger: skill.isActive
      }
    });

    confirmDialog.afterClosed().subscribe(result => {
      if (result) {
        const request: UpdateSkillRequest = {
          name: skill.name,
          category: skill.category,
          description: skill.description,
          icon: skill.icon,
          isActive: newStatus
        };

        this.skillService.updateSkill(skill.id, request).subscribe({
          next: (response) => {
            if (response.success) {
              this.snackBar.open(`Навык ${skill.isActive ? 'деактивирован' : 'активирован'}`, 'Закрыть', { duration: 3000 });
              this.loadSkills();
            } else {
              this.snackBar.open(response.error || 'Ошибка при изменении статуса', 'Закрыть', { duration: 3000 });
            }
          },
          error: (error) => {
            this.snackBar.open(error.error?.error || 'Ошибка при изменении статуса', 'Закрыть', { duration: 3000 });
          }
        });
      }
    });
  }

  deleteSkill(skill: Skill): void {
    const confirmDialog = this.dialog.open(ConfirmDialogComponent, {
      width: '400px',
      data: {
        title: 'Удаление навыка',
        message: `Вы уверены, что хотите удалить навык "${skill.name}"? Это действие нельзя отменить.`,
        confirmText: 'Удалить',
        isDanger: true
      }
    });

    confirmDialog.afterClosed().subscribe(result => {
      if (result) {
        this.skillService.deleteSkill(skill.id).subscribe({
          next: (response) => {
            if (response.success) {
              this.snackBar.open('Навык успешно удален', 'Закрыть', { duration: 3000 });
              this.loadSkills();
              this.loadCategories();
            } else {
              this.snackBar.open(response.error || 'Ошибка при удалении навыка', 'Закрыть', { duration: 3000 });
            }
          },
          error: (error) => {
            this.snackBar.open(error.error?.error || 'Ошибка при удалении навыка', 'Закрыть', { duration: 3000 });
          }
        });
      }
    });
  }

  getIconColor(category: string): string {
    const colors: Record<string, string> = {
      'Программирование': 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
      'Дизайн': 'linear-gradient(135deg, #f093fb 0%, #f5576c 100%)',
      'Маркетинг': 'linear-gradient(135deg, #4facfe 0%, #00f2fe 100%)',
      'Контент': 'linear-gradient(135deg, #43e97b 0%, #38f9d7 100%)'
    };
    return colors[category] || 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)';
  }

  getDefaultIcon(category: string): string {
    const icons: Record<string, string> = {
      'Программирование': 'code',
      'Дизайн': 'design_services',
      'Маркетинг': 'campaign',
      'Контент': 'article'
    };
    return icons[category] || 'psychology';
  }

  getCategoryColor(category: string): string {
    const colors: Record<string, string> = {
      'Программирование': 'primary',
      'Дизайн': 'accent',
      'Маркетинг': 'warn'
    };
    return colors[category] || 'primary';
  }
}

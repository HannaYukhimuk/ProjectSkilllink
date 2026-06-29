import { Component, inject, OnInit, ChangeDetectorRef, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatButtonModule } from '@angular/material/button';
import { MatChipsModule } from '@angular/material/chips';
import { MatDividerModule } from '@angular/material/divider';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatTabsModule } from '@angular/material/tabs';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { Subscription } from 'rxjs';
import { StatisticsPermissionService, CustomerStatistics } from '../../../../core/services/statistics-permission.service';
import { AuthService } from '../../../../core/services/auth.service';
import { AssignmentService } from '../../../../core/services/assignment.service';
import {TranslatePipe} from '../../../../shared/pipes/translate.pipe';

@Component({
  selector: 'app-customer-statistics',
  standalone: true,
  imports: [
    CommonModule,
    MatCardModule,
    MatIconModule,
    MatProgressSpinnerModule,
    MatButtonModule,
    MatChipsModule,
    MatDividerModule,
    MatTooltipModule,
    MatTabsModule,
    MatProgressBarModule,
    TranslatePipe
  ],
  templateUrl: './customer-statistics.component.html',
  styleUrls: ['./customer-statistics.component.scss']
})
export class CustomerStatisticsComponent implements OnInit, OnDestroy {
  private statisticsPermissionService = inject(StatisticsPermissionService);
  private cdr = inject(ChangeDetectorRef);

  statistics: CustomerStatistics | null = null;
  hasAccess = false;
  accessMessage = '';
  isLoading = true;
  debugMode = false;

  private subscriptions: Subscription[] = [];

  ngOnInit(): void {
    this.loadStatistics();
  }

  ngOnDestroy(): void {
    this.subscriptions.forEach(sub => sub.unsubscribe());
  }

  loadStatistics(): void {
    this.isLoading = true;
    this.cdr.detectChanges();

    this.subscriptions.push(
      this.statisticsPermissionService.getMyStatistics().subscribe({
        next: (response) => {
          console.log('Statistics API Response:', response);

          if (response.success && response.data) {
            this.hasAccess = response.data.hasAccess;
            if (this.hasAccess && response.data.statistics) {
              this.statistics = response.data.statistics;
              console.log('Statistics data:', this.statistics);
            } else if (!this.hasAccess) {
              this.accessMessage = response.data.message || '';
            }
          } else {
            console.warn('Statistics API returned:', response);
          }
          this.isLoading = false;
          this.cdr.detectChanges();
        },
        error: (error) => {
          console.error('Error loading statistics:', error);
          this.isLoading = false;
          this.cdr.detectChanges();
        }
      })
    );
  }

  getSafeNumber(value: any): number {
    if (value === null || value === undefined) return 0;
    const num = Number(value);
    return isNaN(num) ? 0 : num;
  }

  formatCurrency(value: number): string {
    if (value === 0) return '0 ₽';
    return value.toLocaleString('ru-RU') + ' ₽';
  }

  requestAccess(): void {
    alert('Для получения доступа к расширенной статистике обратитесь к администратору.\nEmail: admin@skilllink.com');
  }

  getCompletionRate(): number {
    const total = this.getSafeNumber(this.statistics?.completedAssignments) +
      this.getSafeNumber(this.statistics?.inProgressAssignments) +
      this.getSafeNumber(this.statistics?.openAssignments);
    if (total === 0) return 0;
    return Math.round((this.getSafeNumber(this.statistics?.completedAssignments) / total) * 100);
  }

  getTotalCompleted(): number {
    return this.getSafeNumber(this.statistics?.completedOnTimeCount) +
      this.getSafeNumber(this.statistics?.completedLateCount);
  }

  getOnTimePercentage(): number {
    const total = this.getTotalCompleted();
    if (total === 0) return 0;
    return (this.getSafeNumber(this.statistics?.completedOnTimeCount) / total) * 100;
  }

  getLatePercentage(): number {
    const total = this.getTotalCompleted();
    if (total === 0) return 0;
    return (this.getSafeNumber(this.statistics?.completedLateCount) / total) * 100;
  }

  getMonthlyCompletionRate(created: number, completed: number): number {
    const createdSafe = this.getSafeNumber(created);
    const completedSafe = this.getSafeNumber(completed);
    if (createdSafe === 0) return 0;
    return (completedSafe / createdSafe) * 100;
  }

  getMaxSkillUsage(): number {
    if (!this.statistics?.topSkills || this.statistics.topSkills.length === 0) return 0;
    return Math.max(...this.statistics.topSkills.map(s => this.getSafeNumber(s.usageCount)));
  }

  getSkillPercentage(usageCount: number): number {
    const maxUsage = this.getMaxSkillUsage();
    if (maxUsage === 0) return 0;
    return (this.getSafeNumber(usageCount) / maxUsage) * 100;
  }

  get totalBudget(): number {
    if (!this.statistics?.monthlyStats) return 0;

    return this.statistics.monthlyStats.reduce((sum, month) => {
      return sum + this.getSafeNumber(month.budgetSpent);
    }, 0);
  }
}

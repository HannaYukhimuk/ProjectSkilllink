import { Component, inject, OnInit, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { MatCardModule } from '@angular/material/card';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatDividerModule } from '@angular/material/divider';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { NotificationService, Notification } from '../../core/services/notification.service';
import {TranslatePipe} from '../../shared/pipes/translate.pipe';

@Component({
  selector: 'app-notifications-page',
  standalone: true,
  imports: [
    CommonModule,
    RouterLink,
    MatCardModule,
    MatButtonModule,
    MatIconModule,
    MatDividerModule,
    MatProgressSpinnerModule,
    MatSnackBarModule,
    TranslatePipe
  ],
  templateUrl: './notifications-page.component.html',
  styleUrls: ['./notifications-page.component.scss']
})
export class NotificationsPageComponent implements OnInit {
  private notificationService = inject(NotificationService);
  private snackBar = inject(MatSnackBar);
  private cdr = inject(ChangeDetectorRef);

  notifications: Notification[] = [];
  unreadCount = 0;
  isLoading = true;
  errorMessage = '';

  ngOnInit(): void {
    this.loadNotifications();
  }

  loadNotifications(): void {
    this.isLoading = true;
    this.errorMessage = '';
    this.cdr.detectChanges();

    this.notificationService.getMyNotifications().subscribe({
      next: (response) => {
        if (response.success && response.data) {
          this.notifications = response.data;
          this.unreadCount = response.data.filter(n => !n.isRead).length;
          console.log('Notifications loaded:', this.notifications.length);
        } else if (!response.success) {
          this.errorMessage = response.error || 'Ошибка загрузки уведомлений';
          console.error('API error:', response.error);
        }
        this.isLoading = false;
        this.cdr.detectChanges();
      },
      error: (error) => {
        console.error('Error loading notifications:', error);
        this.errorMessage = 'Не удалось загрузить уведомления. Проверьте подключение к интернету.';
        this.isLoading = false;
        this.cdr.detectChanges();
      }
    });
  }

  markAsRead(notification: Notification): void {
    if (!notification.isRead) {
      this.notificationService.markAsRead(notification.id).subscribe({
        next: () => {
          notification.isRead = true;
          this.unreadCount--;
          this.cdr.detectChanges();
          this.snackBar.open('Уведомление отмечено как прочитанное', 'Закрыть', { duration: 2000 });
        },
        error: (error) => {
          console.error('Error marking notification as read:', error);
          this.snackBar.open('Ошибка при отметке уведомления', 'Закрыть', { duration: 3000 });
        }
      });
    }
  }

  markAllAsRead(): void {
    this.notificationService.markAllAsRead().subscribe({
      next: () => {
        this.notifications.forEach(n => n.isRead = true);
        this.unreadCount = 0;
        this.cdr.detectChanges();
        this.snackBar.open('Все уведомления отмечены как прочитанные', 'Закрыть', { duration: 2000 });
      },
      error: (error) => {
        console.error('Error marking all notifications as read:', error);
        this.snackBar.open('Ошибка при отметке уведомлений', 'Закрыть', { duration: 3000 });
      }
    });
  }

  getIcon(type: string): string {
    switch (type) {
      case 'invitation': return 'person_add';
      case 'response': return 'chat';
      case 'assignment_started': return 'play_circle';
      case 'assignment_completed': return 'check_circle';
      case 'review': return 'star';
      case 'system': return 'settings';
      default: return 'notifications';
    }
  }

  getIconColor(type: string): string {
    switch (type) {
      case 'invitation': return '#4caf50';
      case 'response': return '#2196f3';
      case 'assignment_started': return '#ff9800';
      case 'assignment_completed': return '#4caf50';
      case 'review': return '#ffc107';
      case 'system': return '#9c27b0';
      default: return '#667eea';
    }
  }
}

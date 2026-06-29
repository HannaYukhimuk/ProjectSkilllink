import { Component, inject, OnInit, OnDestroy, ChangeDetectorRef, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatBadgeModule } from '@angular/material/badge';
import { MatMenuModule } from '@angular/material/menu';
import { MatDividerModule } from '@angular/material/divider';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { NotificationService, Notification } from '../../../core/services/notification.service';
import { AuthService } from '../../../core/services/auth.service';
import { ChatSignalRService, AssignmentNotification } from '../../../core/services/chat-signalr.service';
import {TranslatePipe} from '../../../shared/pipes/translate.pipe';

interface ExtendedNotification extends Notification {
  formattedTime?: string;
}

@Component({
  selector: 'app-notifications',
  standalone: true,
  imports: [
    CommonModule,
    RouterLink,
    MatButtonModule,
    MatIconModule,
    MatBadgeModule,
    MatMenuModule,
    MatDividerModule,
    MatProgressSpinnerModule,
    MatSnackBarModule,
    TranslatePipe
  ],
  templateUrl: './notifications.component.html',
  styleUrls: ['./notifications.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush
})

export class NotificationsComponent implements OnInit, OnDestroy {
  private notificationService = inject(NotificationService);
  private authService = inject(AuthService);
  private chatSignalR = inject(ChatSignalRService);
  private snackBar = inject(MatSnackBar);
  private router = inject(Router);
  private cdr = inject(ChangeDetectorRef);

  notifications: ExtendedNotification[] = [];
  newAssignments: AssignmentNotification[] = [];
  unreadCount = 0;
  newAssignmentsCount = 0;
  isLoading = false;
  private refreshInterval: any;
  private timeUpdateInterval: any;

  ngOnInit(): void {
    this.loadNotifications();
    this.listenForNewAssignments();
    this.listenForInvitations();

    this.refreshInterval = setInterval(() => {
      if (this.authService.getToken()) {
        this.loadNotifications(false);
      }
    }, 30000);

    this.timeUpdateInterval = setInterval(() => {
      if (this.notifications.length > 0) {
        this.updateFormattedTimes();
        this.cdr.detectChanges();
      }
    }, 60000);

    // Слушаем событие обновления заданий
    window.addEventListener('assignments-updated', () => {
      this.loadNotifications(false);
    });
  }

  ngOnDestroy(): void {
    if (this.refreshInterval) {
      clearInterval(this.refreshInterval);
    }
    if (this.timeUpdateInterval) {
      clearInterval(this.timeUpdateInterval);
    }
    window.removeEventListener('assignments-updated', () => {});
  }

  loadNotifications(showLoading = true): void {
    if (showLoading) {
      this.isLoading = true;
    }

    this.notificationService.getMyNotifications().subscribe({
      next: (response) => {
        if (response.success && response.data) {
          this.notifications = response.data.slice(0, 10).map(n => ({ ...n }));
          this.unreadCount = response.data.filter(n => !n.isRead).length;
          this.updateFormattedTimes();
          this.cdr.detectChanges();
        }
        this.isLoading = false;
      },
      error: (error) => {
        console.error('Error loading notifications:', error);
        this.isLoading = false;
        this.cdr.detectChanges();
      }
    });
  }

  private updateFormattedTimes(): void {
    const now = new Date();
    for (const notification of this.notifications) {
      notification.formattedTime = this.formatDate(notification.createdAt, now);
    }
  }

  private formatDate(date: any, now: Date): string {
    if (!date) return '';
    const d = new Date(date);
    const diff = now.getTime() - d.getTime();

    if (diff < 3600000) {
      const minutes = Math.floor(diff / 60000);
      return `${minutes} мин. назад`;
    }

    if (diff < 86400000) {
      const hours = Math.floor(diff / 3600000);
      return `${hours} ч. назад`;
    }

    return d.toLocaleDateString('ru-RU', {
      day: '2-digit',
      month: '2-digit',
      hour: '2-digit',
      minute: '2-digit'
    });
  }

  listenForNewAssignments(): void {
    this.chatSignalR.newAssignment$.subscribe((notification) => {
      if (notification) {
        console.log('New assignment notification:', notification);

        this.newAssignments.unshift(notification);
        this.newAssignmentsCount = this.newAssignments.length;

        this.showAssignmentToast(notification);

        this.cdr.detectChanges();

        setTimeout(() => {
          this.newAssignments = this.newAssignments.filter(a => a.assignmentId !== notification.assignmentId);
          this.newAssignmentsCount = this.newAssignments.length;
          this.cdr.detectChanges();
        }, 30000);
      }
    });
  }

  listenForInvitations(): void {
    this.chatSignalR.invitation$.subscribe((invitation) => {
      if (invitation) {
        console.log('New invitation:', invitation);
        this.showInvitationToast(invitation);
        this.loadNotifications(false);
      }
    });
  }

  showAssignmentToast(notification: AssignmentNotification): void {
    const toastRef = this.snackBar.open(
      `НОВОЕ ЗАДАНИЕ: ${notification.title}${notification.budget ? ` (${notification.budget}$)` : ''}`,
      'Посмотреть',
      {
        duration: 10000,
        horizontalPosition: 'right',
        verticalPosition: 'top',
        panelClass: ['new-assignment-toast']
      }
    );

    toastRef.onAction().subscribe(() => {
      this.router.navigate(['/assignments', notification.assignmentId]);
    });
  }

  showInvitationToast(invitation: AssignmentNotification): void {
    const toastRef = this.snackBar.open(
      `ПРИГЛАШЕНИЕ: ${invitation.title}`,
      'Ответить',
      {
        duration: 10000,
        horizontalPosition: 'right',
        verticalPosition: 'top',
        panelClass: ['invitation-toast']
      }
    );

    toastRef.onAction().subscribe(() => {
      this.router.navigate(['/user/offered']);
    });
  }

  handleNewAssignmentClick(assignment: AssignmentNotification): void {
    this.router.navigate(['/assignments', assignment.assignmentId]);

    this.newAssignments = this.newAssignments.filter(a => a.assignmentId !== assignment.assignmentId);
    this.newAssignmentsCount = this.newAssignments.length;
    this.cdr.detectChanges();
  }

  handleNotificationClick(notification: Notification): void {
    if (!notification.isRead) {
      this.notificationService.markAsRead(notification.id).subscribe({
        next: () => {
          notification.isRead = true;
          this.unreadCount--;
          this.updateFormattedTimes();
          this.cdr.detectChanges();
        }
      });
    }

    if (notification.link) {
      this.router.navigate([notification.link]);
    }
  }

  markAllAsRead(): void {
    this.notificationService.markAllAsRead().subscribe({
      next: () => {
        this.notifications.forEach(n => n.isRead = true);
        this.unreadCount = 0;
        this.cdr.detectChanges();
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

  getIconClass(type: string): string {
    return type;
  }
}

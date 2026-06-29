import { Component, inject, OnInit, ChangeDetectorRef, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { FormBuilder, FormGroup, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatCardModule } from '@angular/material/card';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatChipsModule } from '@angular/material/chips';
import { MatDividerModule } from '@angular/material/divider';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { MatDialog, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatListModule } from '@angular/material/list';
import { MatTooltipModule } from '@angular/material/tooltip';
import { AssignmentService, Assignment, AssignmentResponse, AssignmentWithRounds } from '../../../../core/services/assignment.service';
import { InvitationService } from '../../../../core/services/invitation.service';
import { AuthService } from '../../../../core/services/auth.service';
import { ReviewService } from '../../../../core/services/review.service';
import { ReviewFormComponent } from '../../../../shared/components/review-form/review-form.component';
import { ReviewsListComponent } from '../../../../shared/components/reviews-list/reviews-list.component';
import { ChatSignalRService } from '../../../../core/services/chat-signalr.service';
import { RespondDialogComponent } from './respond-dialog/respond-dialog.component';
import { StatusHistory, WorkerStatus } from '../../../../core/models/assignment-detail.models';

@Component({
  selector: 'app-assignment-detail',
  standalone: true,
  imports: [
    CommonModule, RouterLink, ReactiveFormsModule, MatCardModule, MatButtonModule,
    MatIconModule, MatChipsModule, MatDividerModule, MatProgressSpinnerModule,
    MatSnackBarModule, MatDialogModule, MatFormFieldModule, MatInputModule, MatListModule,
    ReviewFormComponent, ReviewsListComponent, FormsModule, MatTooltipModule
  ],
  templateUrl: './assignment-detail.component.html',
  styleUrls: ['./assignment-detail.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class AssignmentDetailComponent implements OnInit {
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private assignmentService = inject(AssignmentService);
  private invitationService = inject(InvitationService);
  private authService = inject(AuthService);
  private reviewService = inject(ReviewService);
  private dialog = inject(MatDialog);
  private snackBar = inject(MatSnackBar);
  private cdr = inject(ChangeDetectorRef);
  private chatSignalR = inject(ChatSignalRService);

  assignment: Assignment | null = null;
  recruitmentData: AssignmentWithRounds | null = null;
  responses: AssignmentResponse[] = [];
  isLoading = true;
  isNotifying = false;
  isConfirming = false;
  currentUserId = '';
  assignmentReview: any = null;

  WorkerStatus = WorkerStatus;
  statusOptions = [
    { value: WorkerStatus.InProgress, label: 'В работе', icon: 'play_circle', color: 'primary', description: 'Работа над заданием в процессе' },
    { value: WorkerStatus.OnReview, label: 'На проверке', icon: 'rate_review', color: 'accent', description: 'Работа выполнена, ожидает проверки заказчика' },
    { value: WorkerStatus.Completed, label: 'Завершено', icon: 'check_circle', color: 'primary', description: 'Задание полностью выполнено' },
    { value: WorkerStatus.ChangesRequested, label: 'Требуются доработки', icon: 'build', color: 'warn', description: 'Нужно внести исправления' }
  ];
  showStatusDialog = false;
  selectedStatus: number | null = null;
  statusComment = '';
  isUpdatingStatus = false;
  statusHistory: StatusHistory[] = [];

  ngOnInit(): void {
    const token = this.authService.getToken();
    if (!token) {
      console.warn('User not authenticated');
      this.snackBar.open('Пожалуйста, войдите в систему', 'Закрыть', { duration: 3000 });
      this.router.navigate(['/login']);
      return;
    }

    const currentUser = this.authService.getCurrentUser();
    if (currentUser) {
      this.currentUserId = currentUser.id;
      const id = this.route.snapshot.paramMap.get('id');
      if (id) {
        this.loadAssignment(id);
      }
    } else {
      this.authService.currentUser$.subscribe(user => {
        if (user) {
          this.currentUserId = user.id;
          const id = this.route.snapshot.paramMap.get('id');
          if (id) {
            this.loadAssignment(id);
          }
        }
      });
    }
  }

  getShortTitle(title: string, maxLength: number = 50): string {
    if (!title) return '';
    if (title.length <= maxLength) return title;
    return title.substring(0, maxLength) + '...';
  }

  loadAssignment(id: string): void {
    this.assignmentService.getAssignmentById(id).subscribe({
      next: (response) => {
        if (response.success && response.data) {
          this.assignment = response.data;

          if (typeof this.assignment.status === 'number') {
            const statusMap: { [key: number]: string } = {
              0: 'Open', 1: 'InProgress', 2: 'Completed', 3: 'Cancelled', 4: 'Dispute'
            };
            this.assignment.status = statusMap[this.assignment.status as number] as any;
          }

          this.initStatusHistory();

          if (this.assignment?.status === 'Completed') {
            this.loadAssignmentReviewStatus();
          }

          const currentUser = this.authService.getCurrentUser();
          const isAdmin = currentUser?.role === 'Admin';
          const isCustomer = this.assignment.customerId === this.currentUserId;

          if (isCustomer || isAdmin) {
            this.loadRecruitmentData(id);
            this.loadResponses(id);
          }
        } else {
          this.snackBar.open(response.error || 'Ошибка загрузки задания', 'Закрыть', { duration: 3000 });
        }
        this.isLoading = false;
        this.cdr.detectChanges();
      },
      error: (error) => {
        console.error('Error loading assignment:', error);
        this.snackBar.open('Ошибка загрузки задания', 'Закрыть', { duration: 3000 });
        this.isLoading = false;
        this.cdr.detectChanges();
      }
    });
  }

  initStatusHistory(): void {
    if (!this.assignment) return;

    const savedHistory = localStorage.getItem(`status_history_${this.assignment.id}`);
    if (savedHistory) {
      try {
        this.statusHistory = JSON.parse(savedHistory);
      } catch(e) {
        console.error('Error parsing status history', e);
      }
    }

    if (this.statusHistory.length === 0) {
      this.statusHistory = [{
        id: crypto.randomUUID(),
        oldStatus: 'Начало работы',
        newStatus: 'В работе',
        changedBy: this.currentUserId,
        changedAt: new Date(this.assignment.createdAt)
      }];
      this.saveStatusHistory();
    }
  }

  saveStatusHistory(): void {
    if (!this.assignment) return;
    localStorage.setItem(`status_history_${this.assignment.id}`, JSON.stringify(this.statusHistory));
  }

  saveWorkerStatus(assignmentId: string, status: number): void {
    localStorage.setItem(`worker_status_${assignmentId}`, status.toString());
  }

  loadWorkerStatus(assignmentId: string): number {
    const saved = localStorage.getItem(`worker_status_${assignmentId}`);
    return saved ? parseInt(saved, 10) : WorkerStatus.InProgress;
  }

  getDisplayStatus(): string {
    if (!this.assignment) return '';

    if (this.assignment.status === 'InProgress' && this.assignment.executorId === this.currentUserId) {
      const workerStatus = this.getCurrentWorkerStatus();
      switch(workerStatus) {
        case WorkerStatus.InProgress: return 'В работе';
        case WorkerStatus.OnReview: return 'На проверке';
        case WorkerStatus.Completed: return 'Завершено';
        case WorkerStatus.ChangesRequested: return 'Требуются доработки';
        default: return 'В работе';
      }
    }

    switch (this.assignment.status) {
      case 'Open': return 'Открыто';
      case 'InProgress': return 'В работе';
      case 'Completed': return 'Завершено';
      case 'Cancelled': return 'Отменено';
      case 'Dispute': return 'Спор';
      default: return this.assignment.status || '';
    }
  }

  getDisplayStatusColor(): string {
    if (!this.assignment) return 'default';

    if (this.assignment.status === 'InProgress' && this.assignment.executorId === this.currentUserId) {
      const workerStatus = this.getCurrentWorkerStatus();
      switch(workerStatus) {
        case WorkerStatus.InProgress: return 'primary';
        case WorkerStatus.OnReview: return 'accent';
        case WorkerStatus.Completed: return 'primary';
        case WorkerStatus.ChangesRequested: return 'warn';
        default: return 'primary';
      }
    }

    switch (this.assignment.status) {
      case 'Open': return 'primary';
      case 'InProgress': return 'accent';
      case 'Completed': return 'primary';
      case 'Cancelled': return 'warn';
      case 'Dispute': return 'warn';
      default: return 'default';
    }
  }

  getDisplayStatusIcon(): string {
    if (!this.assignment) return 'help';

    if (this.assignment.status === 'InProgress' && this.assignment.executorId === this.currentUserId) {
      const workerStatus = this.getCurrentWorkerStatus();
      switch(workerStatus) {
        case WorkerStatus.InProgress: return 'play_circle';
        case WorkerStatus.OnReview: return 'rate_review';
        case WorkerStatus.Completed: return 'check_circle';
        case WorkerStatus.ChangesRequested: return 'build';
        default: return 'play_circle';
      }
    }

    switch (this.assignment.status) {
      case 'Open': return 'lock_open';
      case 'InProgress': return 'play_circle';
      case 'Completed': return 'check_circle';
      case 'Cancelled': return 'cancel';
      case 'Dispute': return 'gavel';
      default: return 'help';
    }
  }

  shouldShowResponses(): boolean {
    return this.isCustomer() && this.assignment?.status === 'Open' && !this.assignment?.executorId;
  }

  isExecutorAssigned(): boolean {
    return !!this.assignment?.executorId;
  }

  getCurrentExecutorInfo(): string {
    if (!this.assignment?.executorId) return 'Не назначен';
    if (this.assignment.executorId === this.currentUserId) return 'Вы';
    return this.assignment.executorLogin || 'Назначен';
  }

  loadRecruitmentData(id: string): void {
    this.invitationService.getAssignmentRecruitmentStatus(id).subscribe({
      next: (response) => {
        if (response.success && response.data) {
          this.recruitmentData = response.data;
          this.cdr.detectChanges();
        }
      },
      error: (error) => console.error('Error loading recruitment data:', error)
    });
  }

  loadResponses(id: string): void {
    this.assignmentService.getResponsesForAssignment(id).subscribe({
      next: (response) => {
        if (response.success && response.data) {
          this.responses = response.data;
          this.cdr.detectChanges();
        }
      },
      error: (error) => console.error('Error loading responses:', error)
    });
  }

  loadAssignmentReviewStatus(): void {
    if (!this.assignment) return;
    this.reviewService.getAssignmentReviewStatus(this.assignment.id).subscribe({
      next: (response) => {
        if (response.success && response.data) {
          this.assignmentReview = response.data;
          this.cdr.detectChanges();
        }
      },
      error: (error) => console.error('Error loading assignment review status:', error)
    });
  }

  hasUserReviewed(): boolean {
    const currentUserId = this.authService.getCurrentUser()?.id;
    if (!currentUserId) return false;
    if (this.assignmentReview?.authorReview?.authorId === currentUserId) return true;
    if (this.assignmentReview?.executorReview?.authorId === currentUserId) return true;
    return false;
  }

  submitReview(review: { rating: number; comment: string }): void {
    const targetUserId = this.assignment!.customerId === this.currentUserId
      ? this.assignment!.executorId!
      : this.assignment!.customerId;

    this.reviewService.createReview({
      assignmentId: this.assignment!.id,
      targetUserId: targetUserId,
      grade: review.rating,
      comment: review.comment
    }).subscribe({
      next: (response) => {
        if (response.success) {
          this.snackBar.open('Отзыв отправлен!', 'Закрыть', { duration: 3000 });
          this.loadAssignmentReviewStatus();
        } else {
          this.snackBar.open(response.error || 'Ошибка отправки отзыва', 'Закрыть', { duration: 3000 });
        }
      },
      error: (error) => {
        this.snackBar.open(error.error?.error || 'Ошибка отправки отзыва', 'Закрыть', { duration: 3000 });
      }
    });
  }

  notifyExecutors(): void {
    if (!this.assignment) return;
    this.isNotifying = true;

    this.assignmentService.notifyExecutors(this.assignment.id).subscribe({
      next: (response) => {
        if (response.success) {
          this.snackBar.open('Уведомления отправлены исполнителям!', 'Закрыть', { duration: 5000 });
        } else {
          this.snackBar.open(response.error || 'Ошибка отправки уведомлений', 'Закрыть', { duration: 3000 });
        }
        this.isNotifying = false;
      },
      error: (error) => {
        console.error('Error notifying executors:', error);
        this.snackBar.open(error.error?.error || 'Ошибка отправки уведомлений', 'Закрыть', { duration: 3000 });
        this.isNotifying = false;
      }
    });
  }

  canRespond(): boolean {
    return !!this.assignment &&
      this.assignment.status === 'Open' &&
      this.assignment.customerId !== this.currentUserId &&
      !this.assignment.hasActiveResponse;
  }

  canManageAssignment(): boolean {
    return !!this.assignment &&
      (this.assignment.customerId === this.currentUserId ||
        this.assignment.executorId === this.currentUserId);
  }

  isCustomer(): boolean {
    return !!this.assignment && this.assignment.customerId === this.currentUserId;
  }

  respondToAssignment(): void {
    const dialogRef = this.dialog.open(RespondDialogComponent, { width: '500px' });
    dialogRef.afterClosed().subscribe(message => {
      if (message && this.assignment) {
        this.assignmentService.createResponse({
          assignmentId: this.assignment.id,
          message: message
        }).subscribe({
          next: (response) => {
            if (response.success) {
              this.snackBar.open('Отклик отправлен!', 'Закрыть', { duration: 3000 });
              this.loadAssignment(this.assignment!.id);
            } else {
              this.snackBar.open(response.error || 'Ошибка отправки отклика', 'Закрыть', { duration: 3000 });
            }
          },
          error: (error) => {
            this.snackBar.open(error.error?.error || 'Ошибка отправки отклика', 'Закрыть', { duration: 3000 });
          }
        });
      }
    });
  }

  completeAssignment(): void {
    if (confirm('Вы уверены, что хотите завершить это задание?')) {
      this.assignmentService.completeAssignment(this.assignment!.id).subscribe({
        next: (response) => {
          if (response.success) {
            this.snackBar.open('Задание завершено!', 'Закрыть', { duration: 3000 });
            this.loadAssignment(this.assignment!.id);
          }
        },
        error: (error) => {
          this.snackBar.open(error.error?.error || 'Ошибка завершения задания', 'Закрыть', { duration: 3000 });
        }
      });
    }
  }

  cancelAssignment(): void {
    if (confirm('Вы уверены, что хотите отменить это задание?')) {
      this.assignmentService.cancelAssignment(this.assignment!.id).subscribe({
        next: (response) => {
          if (response.success) {
            this.snackBar.open('Задание отменено', 'Закрыть', { duration: 3000 });
            this.loadAssignment(this.assignment!.id);
          }
        },
        error: (error) => {
          this.snackBar.open(error.error?.error || 'Ошибка отмены задания', 'Закрыть', { duration: 3000 });
        }
      });
    }
  }

  stopRecruitment(): void {
    if (confirm('Остановить набор исполнителей? Вы сможете выбрать из уже одобривших участие.')) {
      this.invitationService.stopRecruitment(this.assignment!.id).subscribe({
        next: (response) => {
          if (response.success) {
            this.snackBar.open('Набор остановлен', 'Закрыть', { duration: 3000 });
            this.loadRecruitmentData(this.assignment!.id);
          }
        },
        error: (error) => {
          this.snackBar.open(error.error?.error || 'Ошибка остановки набора', 'Закрыть', { duration: 3000 });
        }
      });
    }
  }

  selectExecutor(executorId: string): void {
    if (this.recruitmentData?.selectedExecutorId !== null && this.recruitmentData?.selectedExecutorId !== undefined) {
      this.snackBar.open('Исполнитель уже выбран. Вы можете отменить выбор кнопкой ниже.', 'Закрыть', { duration: 3000 });
      return;
    }

    this.invitationService.selectExecutor(this.assignment!.id, { executorId }).subscribe({
      next: (response) => {
        if (response.success) {
          this.snackBar.open('Исполнитель выбран. Нажмите "Подтвердить и начать задание", чтобы запустить работу.', 'Закрыть', { duration: 5000 });
          this.loadRecruitmentData(this.assignment!.id);
          setTimeout(() => this.cdr.detectChanges(), 0);
        } else {
          this.snackBar.open(response.error || 'Ошибка выбора исполнителя', 'Закрыть', { duration: 3000 });
        }
      },
      error: (error) => {
        this.snackBar.open(error.error?.error || 'Ошибка выбора исполнителя', 'Закрыть', { duration: 3000 });
      }
    });
  }

  confirmExecutor(): void {
    if (!this.assignment) return;
    this.isConfirming = true;

    this.invitationService.confirmExecutor(this.assignment.id).subscribe({
      next: (response) => {
        if (response.success) {
          const selectedExecutor = this.recruitmentData?.availableExecutors?.find(
            e => e.id === this.recruitmentData?.selectedExecutorId
          );
          const executorName = selectedExecutor?.login || 'Исполнитель';

          this.snackBar.open(`Исполнитель ${executorName} подтверждён! Задание начато.`, 'Закрыть', { duration: 5000 });
          window.dispatchEvent(new CustomEvent('assignments-updated'));

          setTimeout(() => {
            this.loadAssignment(this.assignment!.id);
          }, 500);
        } else {
          this.snackBar.open(response.error || 'Ошибка подтверждения', 'Закрыть', { duration: 3000 });
        }
        this.isConfirming = false;
      },
      error: (error) => {
        console.error('Error confirming executor:', error);
        this.snackBar.open(error.error?.error || 'Ошибка подтверждения', 'Закрыть', { duration: 3000 });
        this.isConfirming = false;
      }
    });
  }

  cancelExecutorSelection(): void {
    if (!this.assignment) return;
    this.invitationService.cancelSelection(this.assignment.id).subscribe({
      next: (response) => {
        if (response.success) {
          this.snackBar.open('Выбор исполнителя отменён. Вы можете выбрать другого исполнителя.', 'Закрыть', { duration: 3000 });
          this.loadRecruitmentData(this.assignment!.id);
        } else {
          this.snackBar.open(response.error || 'Ошибка отмены выбора', 'Закрыть', { duration: 3000 });
        }
      },
      error: (error) => {
        this.snackBar.open(error.error?.error || 'Ошибка отмены выбора', 'Закрыть', { duration: 3000 });
      }
    });
  }

  getSelectedExecutorName(): string {
    if (!this.recruitmentData?.selectedExecutorId) return '';
    const executor = this.recruitmentData.availableExecutors?.find(e => e.id === this.recruitmentData!.selectedExecutorId);
    return executor?.login || 'Неизвестный исполнитель';
  }

  canChangeStatus(): boolean {
    if (!this.assignment) return false;

    const currentUser = this.authService.getCurrentUser();

    return !!currentUser &&
      currentUser.role === 'User' &&
      this.assignment.executorId === this.currentUserId &&
      this.assignment.status === 'InProgress';
  }

  getCurrentWorkerStatus(): number {
    return this.loadWorkerStatus(this.assignment!.id);
  }

  getWorkerStatusText(status: number): string {
    const option = this.statusOptions.find(opt => opt.value === status);
    return option?.label || 'Неизвестно';
  }

  getWorkerStatusColor(status: number): string {
    const option = this.statusOptions.find(opt => opt.value === status);
    return option?.color || 'default';
  }

  getWorkerStatusIcon(status: number): string {
    const option = this.statusOptions.find(opt => opt.value === status);
    return option?.icon || 'info';
  }

  openStatusDialogWithPreset(status: number): void {
    this.selectedStatus = status;
    this.statusComment = '';
    this.showStatusDialog = true;
  }

  closeStatusDialog(): void {
    this.showStatusDialog = false;
    this.selectedStatus = null;
    this.statusComment = '';
  }

  updateStatus(): void {
    if (this.selectedStatus === null || !this.assignment) return;

    this.isUpdatingStatus = true;

    const oldStatus = this.getCurrentWorkerStatus();
    const newStatus = this.selectedStatus;

    const newHistory: StatusHistory = {
      id: crypto.randomUUID(),
      oldStatus: this.getWorkerStatusText(oldStatus),
      newStatus: this.getWorkerStatusText(newStatus),
      changedBy: this.currentUserId,
      comment: this.statusComment,
      changedAt: new Date()
    };
    this.statusHistory = [newHistory, ...this.statusHistory];
    this.saveStatusHistory();

    this.saveWorkerStatus(this.assignment.id, newStatus);

    this.snackBar.open(`Статус изменён: ${newHistory.oldStatus} → ${newHistory.newStatus}`, 'Закрыть', { duration: 3000 });
    this.closeStatusDialog();
    this.isUpdatingStatus = false;
    this.cdr.detectChanges();
  }

  isExpired(): boolean {
    return this.assignment ? new Date(this.assignment.deadline) < new Date() : false;
  }
}

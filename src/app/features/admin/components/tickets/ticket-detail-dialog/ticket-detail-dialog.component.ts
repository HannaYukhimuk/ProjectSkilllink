import { Component, inject, OnInit, AfterViewInit, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MAT_DIALOG_DATA, MatDialogRef, MatDialogModule } from '@angular/material/dialog';
import { MatCardModule } from '@angular/material/card';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatChipsModule } from '@angular/material/chips';
import { MatDividerModule } from '@angular/material/divider';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { MatTooltipModule } from '@angular/material/tooltip';
import { Router } from '@angular/router';
import { TicketService } from '../../../../../core/services/ticket.service';
import { Ticket } from '../../../../../core/models/ticket.model';
import { ApiResponse } from '../../../../../core/models/topic.model';

@Component({
  selector: 'app-ticket-detail-dialog',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    MatDialogModule,
    MatCardModule,
    MatButtonModule,
    MatIconModule,
    MatChipsModule,
    MatDividerModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatProgressSpinnerModule,
    MatSnackBarModule,
    MatTooltipModule
  ],
  templateUrl: './ticket-detail-dialog.component.html',
  styleUrls: ['./ticket-detail-dialog.component.scss']
})
export class TicketDetailDialogComponent implements OnInit, AfterViewInit {
  private dialogRef = inject(MatDialogRef<TicketDetailDialogComponent>);
  private ticketService = inject(TicketService);
  private fb = inject(FormBuilder);
  private snackBar = inject(MatSnackBar);
  private router = inject(Router);
  private cdr = inject(ChangeDetectorRef);

  public data: { ticket: Ticket } = inject(MAT_DIALOG_DATA);

  ticket: Ticket | null = null;
  responseForm: FormGroup;
  isSubmitting = false;
  isProcessing = false;
  showParticipantDialog = false;
  selectedUserId = '';
  availableUsers: { id: string; login: string; role: string }[] = [];

  constructor() {
    this.responseForm = this.fb.group({
      response: ['', Validators.required]
    });
  }

  ngOnInit(): void {
    this.ticket = this.data.ticket;
    this.loadAvailableUsers();
  }

  ngAfterViewInit(): void {
    setTimeout(() => {
      this.cdr.detectChanges();
    });
  }

  loadAvailableUsers(): void {
    this.ticketService.getAvailableUsers().subscribe({
      next: (response: ApiResponse<{ id: string; login: string; role: string }[]>) => {
        if (response.success && response.data) {
          this.availableUsers = response.data;
          setTimeout(() => this.cdr.detectChanges());
        }
      },
      error: (error: any) => console.error('Error loading users:', error)
    });
  }

  sendResponse(): void {
    if (this.responseForm.invalid || !this.ticket) return;

    this.isSubmitting = true;
    this.cdr.detectChanges();

    this.ticketService.resolveTicket(this.ticket.id, this.responseForm.value.response).subscribe({
      next: (response: ApiResponse<Ticket>) => {
        if (response.success) {
          this.snackBar.open('Ответ отправлен! Обращение решено.', 'Закрыть', { duration: 3000 });
          this.dialogRef.close(true);
        }
        this.isSubmitting = false;
        this.cdr.detectChanges();
      },
      error: (error: any) => {
        this.snackBar.open(error.error?.error || 'Ошибка отправки', 'Закрыть', { duration: 3000 });
        this.isSubmitting = false;
        this.cdr.detectChanges();
      }
    });
  }

  assignToMe(): void {
    if (!this.ticket) return;
    this.isProcessing = true;
    this.cdr.detectChanges();

    this.ticketService.assignToMe(this.ticket.id).subscribe({
      next: (response: ApiResponse<Ticket>) => {
        if (response.success && response.data) {
          this.snackBar.open('Обращение взято в работу', 'Закрыть', { duration: 3000 });
          this.ticket = response.data;
        }
        this.isProcessing = false;
        this.cdr.detectChanges();
      },
      error: (error: any) => {
        this.snackBar.open(error.error?.error || 'Ошибка', 'Закрыть', { duration: 3000 });
        this.isProcessing = false;
        this.cdr.detectChanges();
      }
    });
  }

  createChat(): void {
    if (!this.ticket) return;
    this.isProcessing = true;
    this.cdr.detectChanges();

    this.ticketService.createChatFromTicket(this.ticket.id).subscribe({
      next: (response: ApiResponse<{ chatRoomId: string }>) => {
        if (response.success && response.data) {
          const chatRoomId = response.data.chatRoomId;
          this.snackBar.open('Чат создан!', 'Перейти', { duration: 3000 })
            .onAction()
            .subscribe(() => {
              this.dialogRef.close();
              this.router.navigate(['/chat', chatRoomId]);
            });

          if (this.ticket) {
            this.ticket.isChatCreated = true;
            this.ticket.chatRoomId = chatRoomId;
          }
        }
        this.isProcessing = false;
        this.cdr.detectChanges();
      },
      error: (error: any) => {
        this.snackBar.open(error.error?.error || 'Ошибка создания чата', 'Закрыть', { duration: 3000 });
        this.isProcessing = false;
        this.cdr.detectChanges();
      }
    });
  }

  addParticipant(): void {
    this.showParticipantDialog = true;
    this.cdr.detectChanges();
  }

  confirmAddParticipant(): void {
    if (!this.ticket || !this.selectedUserId) return;
    this.isProcessing = true;
    this.cdr.detectChanges();

    this.ticketService.addParticipant(this.ticket.id, { userId: this.selectedUserId }).subscribe({
      next: (response: ApiResponse<any>) => {
        if (response.success) {
          this.snackBar.open('Участник добавлен в чат', 'Закрыть', { duration: 3000 });
          this.showParticipantDialog = false;
          this.selectedUserId = '';
        }
        this.isProcessing = false;
        this.cdr.detectChanges();
      },
      error: (error: any) => {
        this.snackBar.open(error.error?.error || 'Ошибка', 'Закрыть', { duration: 3000 });
        this.isProcessing = false;
        this.cdr.detectChanges();
      }
    });
  }

  resolveTicket(): void {
    if (!this.ticket) return;
    this.isProcessing = true;
    this.cdr.detectChanges();

    this.ticketService.resolveTicket(this.ticket.id).subscribe({
      next: (response: ApiResponse<Ticket>) => {
        if (response.success) {
          this.snackBar.open('Обращение решено', 'Закрыть', { duration: 3000 });
          this.dialogRef.close(true);
        }
        this.isProcessing = false;
        this.cdr.detectChanges();
      },
      error: (error: any) => {
        this.snackBar.open(error.error?.error || 'Ошибка', 'Закрыть', { duration: 3000 });
        this.isProcessing = false;
        this.cdr.detectChanges();
      }
    });
  }

  closeTicket(): void {
    if (!this.ticket) return;
    this.isProcessing = true;
    this.cdr.detectChanges();

    this.ticketService.closeTicket(this.ticket.id).subscribe({
      next: (response: ApiResponse<Ticket>) => {
        if (response.success) {
          this.snackBar.open('Обращение закрыто', 'Закрыть', { duration: 3000 });
          this.dialogRef.close(true);
        }
        this.isProcessing = false;
        this.cdr.detectChanges();
      },
      error: (error: any) => {
        this.snackBar.open(error.error?.error || 'Ошибка', 'Закрыть', { duration: 3000 });
        this.isProcessing = false;
        this.cdr.detectChanges();
      }
    });
  }

  goToChat(): void {
    if (this.ticket?.chatRoomId) {
      this.dialogRef.close();
      this.router.navigate(['/chat', this.ticket.chatRoomId]);
    }
  }

  close(): void {
    this.dialogRef.close();
  }

  getTypeColor(type: string): string {
    switch(type) {
      case 'Complaint': return 'warn';
      case 'Question': return 'primary';
      case 'Suggestion': return 'primary';
      default: return 'default';
    }
  }

  getTypeIcon(type: string): string {
    switch(type) {
      case 'Complaint': return 'report_problem';
      case 'Question': return 'help';
      case 'Suggestion': return 'lightbulb';
      default: return 'more_horiz';
    }
  }

  getTypeText(type: string): string {
    switch(type) {
      case 'Complaint': return 'Жалоба';
      case 'Question': return 'Вопрос';
      case 'Suggestion': return 'Предложение';
      case 'Technical': return 'Тех. проблема';
      default: return 'Другое';
    }
  }

  getPriorityColor(priority: string): string {
    switch(priority) {
      case 'Urgent': return 'warn';
      case 'High': return 'warn';
      case 'Medium': return 'accent';
      default: return 'primary';
    }
  }

  getPriorityText(priority: string): string {
    switch(priority) {
      case 'Urgent': return 'Срочно';
      case 'High': return 'Высокий';
      case 'Medium': return 'Средний';
      default: return 'Низкий';
    }
  }

  getStatusColor(status: string): string {
    switch(status) {
      case 'Resolved': return 'primary';
      case 'Closed': return 'default';
      case 'InProgress': return 'accent';
      default: return 'warn';
    }
  }

  getStatusText(status: string): string {
    switch(status) {
      case 'Resolved': return 'Решено';
      case 'Closed': return 'Закрыто';
      case 'InProgress': return 'В работе';
      default: return 'Открыто';
    }
  }
}

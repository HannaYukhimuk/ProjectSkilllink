import { Component, inject, OnInit, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatCardModule } from '@angular/material/card';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatChipsModule } from '@angular/material/chips';
import { MatDividerModule } from '@angular/material/divider';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatDialog, MatDialogModule } from '@angular/material/dialog';
import { MatSelectModule } from '@angular/material/select';
import { MatTooltipModule } from '@angular/material/tooltip';
import { TicketService } from '../../../../core/services/ticket.service';
import { Ticket, TicketComment } from '../../../../core/models/ticket.model';
import { AuthService } from '../../../../core/services/auth.service';
import {TranslatePipe} from '../../../../shared/pipes/translate.pipe';

@Component({
  selector: 'app-ticket-detail',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    RouterLink,
    MatCardModule,
    MatButtonModule,
    MatIconModule,
    MatChipsModule,
    MatDividerModule,
    MatProgressSpinnerModule,
    MatSnackBarModule,
    MatFormFieldModule,
    MatInputModule,
    MatDialogModule,
    MatSelectModule,
    MatTooltipModule,
    TranslatePipe
  ],
  templateUrl: './ticket-detail.component.html',
  styleUrls: ['./ticket-detail.component.scss']
})
export class TicketDetailComponent implements OnInit {
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private ticketService = inject(TicketService);
  private authService = inject(AuthService);
  private fb = inject(FormBuilder);
  private snackBar = inject(MatSnackBar);
  private cdr = inject(ChangeDetectorRef);

  ticket: Ticket | null = null;
  isLoading = true;
  isProcessing = false;
  isAdmin = false;
  availableUsers: { id: string; login: string; role: string }[] = [];
  selectedUserId: string = '';

  commentForm: FormGroup;
  adminResponseForm: FormGroup;

  constructor() {
    this.commentForm = this.fb.group({
      message: ['', Validators.required]
    });

    this.adminResponseForm = this.fb.group({
      adminResponse: ['', Validators.required]
    });
  }

  ngOnInit(): void {
    const user = this.authService.getCurrentUser();
    this.isAdmin = user?.role === 'Admin';

    const id = this.route.snapshot.paramMap.get('id');
    if (id) {
      this.loadTicket(id);
      if (this.isAdmin) {
        this.loadAvailableUsers();
      }
    }
  }

  loadTicket(id: string): void {
    this.isLoading = true;
    this.ticketService.getTicketById(id).subscribe({
      next: (response) => {
        if (response.success && response.data) {
          this.ticket = response.data;
          console.log('Ticket loaded:', this.ticket);
        }
        this.isLoading = false;
        this.cdr.detectChanges();
      },
      error: (error) => {
        console.error('Error loading ticket:', error);
        this.snackBar.open('Ошибка загрузки обращения', 'Закрыть', { duration: 3000 });
        this.isLoading = false;
        this.cdr.detectChanges();
      }
    });
  }

  loadAvailableUsers(): void {
    this.ticketService.getAvailableUsers().subscribe({
      next: (response) => {
        if (response.success && response.data) {
          this.availableUsers = response.data;
        }
      },
      error: (error) => console.error('Error loading users:', error)
    });
  }

  assignToMe(): void {
    if (!this.ticket) return;
    this.isProcessing = true;

    this.ticketService.assignToMe(this.ticket.id).subscribe({
      next: (response) => {
        if (response.success) {
          this.snackBar.open('Обращение взято в работу', 'Закрыть', { duration: 3000 });
          this.loadTicket(this.ticket!.id);
        }
        this.isProcessing = false;
      },
      error: (error) => {
        this.snackBar.open(error.error?.error || 'Ошибка', 'Закрыть', { duration: 3000 });
        this.isProcessing = false;
      }
    });
  }

  sendResponse(): void {
    if (!this.ticket || this.adminResponseForm.invalid) return;
    this.isProcessing = true;

    this.ticketService.resolveTicket(this.ticket.id, this.adminResponseForm.value.adminResponse).subscribe({
      next: (response) => {
        if (response.success) {
          this.snackBar.open('Ответ отправлен! Обращение решено.', 'Закрыть', { duration: 3000 });
          this.adminResponseForm.reset();
          this.loadTicket(this.ticket!.id);
        }
        this.isProcessing = false;
      },
      error: (error) => {
        this.snackBar.open(error.error?.error || 'Ошибка', 'Закрыть', { duration: 3000 });
        this.isProcessing = false;
      }
    });
  }

  resolveTicket(): void {
    if (!this.ticket) return;
    this.isProcessing = true;

    this.ticketService.resolveTicket(this.ticket.id).subscribe({
      next: (response) => {
        if (response.success) {
          this.snackBar.open('Обращение отмечено как решённое', 'Закрыть', { duration: 3000 });
          this.loadTicket(this.ticket!.id);
        }
        this.isProcessing = false;
      },
      error: (error) => {
        this.snackBar.open(error.error?.error || 'Ошибка', 'Закрыть', { duration: 3000 });
        this.isProcessing = false;
      }
    });
  }

  closeTicket(): void {
    if (!this.ticket) return;
    this.isProcessing = true;

    this.ticketService.closeTicket(this.ticket.id).subscribe({
      next: (response) => {
        if (response.success) {
          this.snackBar.open('Обращение закрыто', 'Закрыть', { duration: 3000 });
          this.loadTicket(this.ticket!.id);
        }
        this.isProcessing = false;
      },
      error: (error) => {
        this.snackBar.open(error.error?.error || 'Ошибка', 'Закрыть', { duration: 3000 });
        this.isProcessing = false;
      }
    });
  }

  createChat(): void {
    if (!this.ticket) return;
    this.isProcessing = true;

    this.ticketService.createChatFromTicket(this.ticket.id).subscribe({
      next: (response) => {
        if (response.success && response.data) {
          this.snackBar.open('Чат создан!', 'Закрыть', { duration: 3000 });
          this.loadTicket(this.ticket!.id);
          this.router.navigate(['/chat', response.data.chatRoomId]);
        }
        this.isProcessing = false;
      },
      error: (error) => {
        this.snackBar.open(error.error?.error || 'Ошибка создания чата', 'Закрыть', { duration: 3000 });
        this.isProcessing = false;
      }
    });
  }

  addParticipant(): void {
    if (!this.ticket || !this.selectedUserId) return;
    this.isProcessing = true;

    this.ticketService.addParticipant(this.ticket.id, { userId: this.selectedUserId }).subscribe({
      next: (response) => {
        if (response.success) {
          this.snackBar.open('Участник добавлен', 'Закрыть', { duration: 3000 });
          this.selectedUserId = '';
          this.loadTicket(this.ticket!.id);
        }
        this.isProcessing = false;
      },
      error: (error) => {
        this.snackBar.open(error.error?.error || 'Ошибка', 'Закрыть', { duration: 3000 });
        this.isProcessing = false;
      }
    });
  }

  addComment(): void {
    if (!this.ticket || this.commentForm.invalid) return;
    this.isProcessing = true;

    this.ticketService.addComment(this.ticket.id, { message: this.commentForm.value.message }).subscribe({
      next: (response) => {
        if (response.success) {
          this.snackBar.open('Комментарий добавлен', 'Закрыть', { duration: 3000 });
          this.commentForm.reset();
          this.loadTicket(this.ticket!.id);
        }
        this.isProcessing = false;
      },
      error: (error) => {
        this.snackBar.open(error.error?.error || 'Ошибка', 'Закрыть', { duration: 3000 });
        this.isProcessing = false;
      }
    });
  }

  getTypeIcon(type?: string): string {
    switch(type) {
      case 'Complaint': return 'report_problem';
      case 'Question': return 'help';
      case 'Suggestion': return 'lightbulb';
      case 'Technical': return 'bug_report';
      default: return 'more_horiz';
    }
  }

  getPriorityColor(priority?: string): string {
    switch(priority) {
      case 'Urgent': return 'warn';
      case 'High': return 'warn';
      case 'Medium': return 'accent';
      default: return 'primary';
    }
  }

  getPriorityIcon(priority?: string): string {
    switch(priority) {
      case 'Urgent': return 'error';
      case 'High': return 'warning';
      case 'Medium': return 'priority_high';
      default: return 'low_priority';
    }
  }

  getPriorityText(priority?: string): string {
    switch(priority) {
      case 'Urgent': return 'Срочно';
      case 'High': return 'Высокий';
      case 'Medium': return 'Средний';
      default: return 'Низкий';
    }
  }

  getStatusColor(status?: string): string {
    switch(status) {
      case 'Resolved': return 'primary';
      case 'Closed': return 'default';
      case 'InProgress': return 'accent';
      default: return 'warn';
    }
  }

  getStatusIcon(status?: string): string {
    switch(status) {
      case 'Resolved': return 'check_circle';
      case 'Closed': return 'lock';
      case 'InProgress': return 'pending';
      default: return 'schedule';
    }
  }

  getStatusText(status?: string): string {
    switch(status) {
      case 'Resolved': return 'Решено';
      case 'Closed': return 'Закрыто';
      case 'InProgress': return 'В работе';
      default: return 'Открыто';
    }
  }
}

import { Component, inject, OnInit, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { MatCardModule } from '@angular/material/card';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatChipsModule } from '@angular/material/chips';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { TicketService } from '../../../../core/services/ticket.service';
import { Ticket } from '../../../../core/models/ticket.model';
import {TranslatePipe} from '../../../../shared/pipes/translate.pipe';

@Component({
  selector: 'app-my-tickets',
  standalone: true,
  imports: [
    CommonModule,
    RouterLink,
    MatCardModule,
    MatButtonModule,
    MatIconModule,
    MatChipsModule,
    MatProgressSpinnerModule,
    MatSnackBarModule,
    TranslatePipe
  ],
  templateUrl: './my-tickets.component.html',
  styleUrls: ['./my-tickets.component.scss']
})
export class MyTicketsComponent implements OnInit {
  private ticketService = inject(TicketService);
  private snackBar = inject(MatSnackBar);
  private cdr = inject(ChangeDetectorRef);

  tickets: Ticket[] = [];
  isLoading = true;

  ngOnInit(): void {
    this.loadTickets();
  }

  loadTickets(): void {
    this.isLoading = true;
    this.cdr.detectChanges();

    this.ticketService.getMyTickets().subscribe({
      next: (response) => {
        if (response.success && response.data) {
          this.tickets = response.data;
          console.log('Tickets loaded:', this.tickets.length);
        } else {
          console.error('API error:', response.error);
          this.snackBar.open(response.error || 'Ошибка загрузки обращений', 'Закрыть', { duration: 3000 });
        }
        this.isLoading = false;
        this.cdr.detectChanges();
      },
      error: (error) => {
        console.error('Error loading tickets:', error);
        this.isLoading = false;
        this.cdr.detectChanges();

        this.snackBar.open('Ошибка загрузки обращений', 'Закрыть', { duration: 3000 });
      }
    });
  }

  getTypeIcon(type: string): string {
    switch(type) {
      case 'Complaint': return 'report_problem';
      case 'Question': return 'help';
      case 'Suggestion': return 'lightbulb';
      case 'Technical': return 'bug_report';
      default: return 'more_horiz';
    }
  }

  getTypeClass(type: string): string {
    return type;
  }

  getPriorityColor(priority: string): string {
    switch(priority) {
      case 'Urgent': return 'warn';
      case 'High': return 'warn';
      case 'Medium': return 'accent';
      default: return 'primary';
    }
  }

  getPriorityIcon(priority: string): string {
    switch(priority) {
      case 'Urgent': return 'error';
      case 'High': return 'warning';
      case 'Medium': return 'priority_high';
      default: return 'low_priority';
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

  getStatusIcon(status: string): string {
    switch(status) {
      case 'Resolved': return 'check_circle';
      case 'Closed': return 'lock';
      case 'InProgress': return 'pending';
      default: return 'schedule';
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

import { Component, inject, OnInit, ChangeDetectorRef, AfterViewInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatCardModule } from '@angular/material/card';
import { MatTabsModule } from '@angular/material/tabs';
import { MatTableModule, MatTableDataSource } from '@angular/material/table';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatChipsModule } from '@angular/material/chips';
import { MatDialog, MatDialogModule } from '@angular/material/dialog';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSidenavModule } from '@angular/material/sidenav';
import { MatListModule } from '@angular/material/list';
import { MatToolbarModule } from '@angular/material/toolbar';
import { MatTooltipModule } from '@angular/material/tooltip';
import { TicketService } from '../../../../../core/services/ticket.service';
import { Ticket } from '../../../../../core/models/ticket.model';
import { TranslatePipe } from '../../../../../shared/pipes/translate.pipe';
import {TicketDetailDialogComponent} from '../ticket-detail-dialog/ticket-detail-dialog.component';

@Component({
  selector: 'app-admin-tickets',
  standalone: true,
  imports: [
    CommonModule,
    RouterLink,
    ReactiveFormsModule,
    MatCardModule,
    MatTabsModule,
    MatTableModule,
    MatButtonModule,
    MatIconModule,
    MatChipsModule,
    MatDialogModule,
    MatSnackBarModule,
    MatProgressSpinnerModule,
    MatSidenavModule,
    MatListModule,
    MatToolbarModule,
    MatTooltipModule,
    TranslatePipe
  ],
  templateUrl: './admin-tickets.component.html',
  styleUrls: ['./admin-tickets.component.scss']
})
export class AdminTicketsComponent implements OnInit, AfterViewInit {
  private ticketService = inject(TicketService);
  private dialog = inject(MatDialog);
  private snackBar = inject(MatSnackBar);
  private cdr = inject(ChangeDetectorRef);

  displayedColumns: string[] = ['createdAt', 'user', 'type', 'priority', 'title', 'actions'];
  progressColumns: string[] = ['createdAt', 'user', 'type', 'assignedTo', 'actions'];
  resolvedColumns: string[] = ['createdAt', 'user', 'resolvedAt', 'actions'];

  openDataSource = new MatTableDataSource<Ticket>([]);
  progressDataSource = new MatTableDataSource<Ticket>([]);
  resolvedDataSource = new MatTableDataSource<Ticket>([]);

  isLoadingOpen = true;
  isLoadingProgress = true;
  isLoadingResolved = true;

  ngOnInit(): void {
    this.loadOpenTickets();
  }

  ngAfterViewInit(): void {
    setTimeout(() => {
      this.cdr.detectChanges();
    });
  }

  onTabChange(event: any): void {
    if (event.index === 0 && this.openDataSource.data.length === 0) {
      this.loadOpenTickets();
    } else if (event.index === 1 && this.progressDataSource.data.length === 0) {
      this.loadProgressTickets();
    } else if (event.index === 2 && this.resolvedDataSource.data.length === 0) {
      this.loadResolvedTickets();
    }
  }

  loadOpenTickets(): void {
    this.isLoadingOpen = true;
    this.cdr.detectChanges();

    this.ticketService.getAllTickets('Open').subscribe({
      next: (response) => {
        if (response.success && response.data) {
          this.openDataSource.data = response.data;
        }

        this.isLoadingOpen = false;
        this.cdr.detectChanges();
      },
      error: (error) => {
        console.error('Error loading open tickets:', error);
        this.isLoadingOpen = false;
        this.cdr.detectChanges();
        this.snackBar.open('Ошибка загрузки открытых обращений', 'Закрыть', { duration: 3000 });
      }
    });
  }

  loadProgressTickets(): void {
    this.isLoadingProgress = true;
    this.cdr.detectChanges();

    this.ticketService.getAllTickets('InProgress').subscribe({
      next: (response) => {
        if (response.success && response.data) {
          this.progressDataSource.data = response.data;
        }
        this.isLoadingProgress = false;
        this.cdr.detectChanges();
      },
      error: (error) => {
        console.error('Error loading in-progress tickets:', error);
        this.isLoadingProgress = false;
        this.cdr.detectChanges();
        this.snackBar.open('Ошибка загрузки обращений в работе', 'Закрыть', { duration: 3000 });
      }
    });
  }

  loadResolvedTickets(): void {
    this.isLoadingResolved = true;
    this.cdr.detectChanges();

    this.ticketService.getAllTickets('Resolved').subscribe({
      next: (response) => {
        if (response.success && response.data) {
          this.resolvedDataSource.data = response.data;
        }
        this.isLoadingResolved = false;
        this.cdr.detectChanges();
      },
      error: (error) => {
        console.error('Error loading resolved tickets:', error);
        this.isLoadingResolved = false;
        this.cdr.detectChanges();
        this.snackBar.open('Ошибка загрузки решённых обращений', 'Закрыть', { duration: 3000 });
      }
    });
  }

  openTicket(ticket: Ticket): void {
    const dialogRef = this.dialog.open(TicketDetailDialogComponent, {
      width: '800px',
      maxWidth: '90vw',
      maxHeight: '90vh',
      data: { ticket: ticket },
      disableClose: true
    });

    dialogRef.afterClosed().subscribe(result => {
      if (result) {
        this.loadOpenTickets();
        this.loadProgressTickets();
        this.loadResolvedTickets();
      }
    });
  }

  getTypeColor(type: string): string {
    switch(type) {
      case 'Complaint': return 'warn';
      case 'Question': return 'primary';
      case 'Suggestion': return 'primary';
      default: return 'default';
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
}

import { Component, inject, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { Router, RouterLink } from '@angular/router';
import { MatCardModule } from '@angular/material/card';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatChipsModule } from '@angular/material/chips';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSnackBar } from '@angular/material/snack-bar';
import { ChatSignalRService } from '../../../core/services/chat-signalr.service';
import {TranslatePipe} from '../../../shared/pipes/translate.pipe';
import {environment} from '../../../../environments/environment';

interface CurrentAssignment {
  id: string;
  title: string;
  description: string;
  customerLogin: string;
  customerId: string;
  budget: number;
  deadline: Date;
  status: string;
  startedAt: Date;
}

@Component({
  selector: 'app-current-assignments',
  standalone: true,
  imports: [
    CommonModule,
    RouterLink,
    MatCardModule,
    MatButtonModule,
    MatIconModule,
    MatChipsModule,
    MatProgressSpinnerModule,
    TranslatePipe
  ],
  templateUrl: './current-assignments.component.html',
  styleUrls: ['./current-assignments.component.scss']
})
export class CurrentAssignmentsComponent implements OnInit, OnDestroy {
  private http = inject(HttpClient);
  private router = inject(Router);
  private snackBar = inject(MatSnackBar);
  private chatSignalR = inject(ChatSignalRService);

  assignments: CurrentAssignment[] = [];
  isLoading = true;

  ngOnInit(): void {
    this.loadAssignments();
    this.listenForNewAssignments();
  }

  ngOnDestroy(): void {
    // Clean up if needed
  }

  listenForNewAssignments(): void {
    this.chatSignalR.newAssignment$.subscribe((notification) => {
      if (notification) {
        console.log('New assignment notification for executor:', notification);
        this.loadAssignments(); // Обновляем список
        this.snackBar.open(
          `Новое задание: ${notification.title}`,
          'Посмотреть',
          { duration: 5000, horizontalPosition: 'right', verticalPosition: 'top' }
        ).onAction().subscribe(() => {
          this.router.navigate(['/assignments', notification.assignmentId]);
        });
      }
    });

    // Слушаем подтверждение задания
    this.chatSignalR.invitation$.subscribe((invitation) => {
      if (invitation) {
        console.log('Assignment confirmed:', invitation);
        this.loadAssignments();
      }
    });
  }

  loadAssignments(): void {
    this.isLoading = true;

    const token = localStorage.getItem('access_token');

    this.http.get<any>(`${environment.apiUrl}/assignments/me/executing?status=InProgress`)
      .subscribe({
        next: (response) => {
          console.log('Response from /api/assignments/me/executing:', response);
          if (response.success && response.data) {
            const items = response.data.items || [];
            console.log(`Found ${items.length} assignments via /me/executing`);
            if (items.length > 0) {
              this.assignments = items;
              this.isLoading = false;
              return;
            }
          }

          this.http.get<any>(`${environment.apiUrl}/user/assignments/current`)
            .subscribe({
              next: (response2) => {
                console.log('Response from /user/assignments/current:', response2);
                if (response2.success && response2.data) {
                  this.assignments = response2.data;
                  console.log(`Loaded ${this.assignments.length} assignments`);
                } else {
                  console.log('No assignments found');
                }
                this.isLoading = false;
              },
              error: (err) => {
                console.error('Error:', err);
                this.isLoading = false;
              }
            });
        },
        error: (err) => {
          console.error('Error with /me/executing:', err);
          this.isLoading = false;
        }
      });
  }

  private getUserFromToken(): any {
    const token = localStorage.getItem('access_token');
    if (!token) return null;
    try {
      return JSON.parse(atob(token.split('.')[1]));
    } catch(e) {
      return null;
    }
  }
}

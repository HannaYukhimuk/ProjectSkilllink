import { Component, inject, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { RouterLink } from '@angular/router';
import { MatCardModule } from '@angular/material/card';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatChipsModule } from '@angular/material/chips';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import {TranslatePipe} from '../../../shared/pipes/translate.pipe';
import {environment} from '../../../../environments/environment';

interface CompletedAssignment {
  id: string;
  title: string;
  description: string;
  executorLogin: string;
  budget: number;
  completedAt: Date;
  reviewLeft: boolean;
}

@Component({
  selector: 'app-completed-assignments',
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
  templateUrl: './completed-assignments.component.html',
  styleUrls: ['./completed-assignments.component.scss']
})
export class CompletedAssignmentsComponent implements OnInit {
  private http = inject(HttpClient);

  assignments: CompletedAssignment[] = [];
  isLoading = true;

  ngOnInit(): void {
    this.loadAssignments();
  }

  loadAssignments(): void {
    this.http.get<any>(`${environment.apiUrl}/user/assignments/completed`)
      .subscribe({
        next: (response) => {
          if (response.success) {
            this.assignments = response.data;
          }
          this.isLoading = false;
        },
        error: (error) => {
          console.error('Error loading assignments:', error);
          this.isLoading = false;
        }
      });
  }
}

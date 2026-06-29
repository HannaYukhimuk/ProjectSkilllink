import { Component, inject, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router } from '@angular/router';
import { MatCardModule } from '@angular/material/card';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';

@Component({
  selector: 'app-current-assignment-detail',
  standalone: true,
  imports: [
    CommonModule,
    MatCardModule,
    MatButtonModule,
    MatIconModule,
    MatProgressSpinnerModule
  ],
  templateUrl: './current-assignment-detail.component.html',
  styleUrls: ['./current-assignment-detail.component.scss']
})
export class CurrentAssignmentDetailComponent implements OnInit {
  private route = inject(ActivatedRoute);
  private router = inject(Router);

  assignmentId: string = '';
  isLoading = false;

  ngOnInit(): void {
    this.assignmentId = this.route.snapshot.paramMap.get('id') || '';
  }

  goBack(): void {
    this.router.navigate(['/dashboard']);
  }
}

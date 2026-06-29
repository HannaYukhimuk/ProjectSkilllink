import { Component, inject, OnInit, ChangeDetectorRef, AfterViewInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MatNativeDateModule } from '@angular/material/core';
import { MatChipsModule } from '@angular/material/chips';
import { MatSelectModule } from '@angular/material/select';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { MatTabsModule } from '@angular/material/tabs';
import { MatExpansionModule } from '@angular/material/expansion';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatDividerModule } from '@angular/material/divider';
import { AssignmentService, CreateAssignmentRequest } from '../../../../core/services/assignment.service';
import { SkillService, Skill } from '../../../../core/services/skill.service';
import { TopicService, Topic } from '../../../../core/services/topic.service';
import { AuthService } from '../../../../core/services/auth.service';
import { HttpClient } from '@angular/common/http';
import { ApiResponse } from '../../../../core/models/topic.model';
import {environment} from '../../../../../environments/environment';

interface SystemCertificate {
  id: string;
  title: string;
  issuer?: string;
  issueDate?: Date;
  credentialUrl?: string;
  fileUrl: string;
  status: string;
  rejectionReason?: string;
  createdAt: Date;
  reviewedAt?: Date;
}

@Component({
  selector: 'app-create-assignment',
  standalone: true,
  imports: [
    CommonModule, ReactiveFormsModule, RouterLink, MatCardModule, MatFormFieldModule,
    MatInputModule, MatButtonModule, MatIconModule, MatDatepickerModule, MatNativeDateModule,
    MatChipsModule, MatSelectModule, MatProgressSpinnerModule, MatSnackBarModule,
    MatTabsModule, MatExpansionModule, MatTooltipModule, MatDividerModule
  ],
  templateUrl: './create-assignment.component.html',
  styleUrls: ['./create-assignment.component.scss']
})
export class CreateAssignmentComponent implements OnInit, AfterViewInit {
  private fb = inject(FormBuilder);
  private assignmentService = inject(AssignmentService);
  private skillService = inject(SkillService);
  private topicService = inject(TopicService);
  private authService = inject(AuthService);
  private http = inject(HttpClient);
  private router = inject(Router);
  private snackBar = inject(MatSnackBar);
  private cdr = inject(ChangeDetectorRef);

  assignmentForm!: FormGroup;
  skills: Skill[] = [];
  topics: Topic[] = [];
  systemCertificates: SystemCertificate[] = [];
  isLoadingCertificates = false;
  isSubmitting = false;
  minDate = new Date();

  isCustomer = false;
  userRole = '';

  get selectedCertificates(): SystemCertificate[] {
    const selectedIds = this.assignmentForm?.value?.requiredCertificateIds || [];
    return this.systemCertificates.filter(c => selectedIds.includes(c.id));
  }

  ngOnInit(): void {
    const user = this.authService.getCurrentUser();
    this.userRole = user?.role || 'Unknown';
    this.isCustomer = this.userRole === 'Customer';

    console.log('User role:', this.userRole, 'Can create assignments:', this.isCustomer);

    this.assignmentForm = this.fb.group({
      title: ['', [Validators.required, Validators.maxLength(200)]],
      description: ['', Validators.required],
      budget: ['', [Validators.required, Validators.min(1)]],
      deadline: ['', Validators.required],
      skillIds: [[]],
      hashtagIds: [[]],
      requiredCertificateIds: [[]]
    });

    this.loadSkills();
    this.loadTopics();
    this.loadSystemCertificates();
  }

  ngAfterViewInit(): void {
    this.cdr.detectChanges();
  }

  loadSkills(): void {
    this.skillService.getSkills({ page: 1, pageSize: 100, sortBy: 'name', sortDescending: false }).subscribe({
      next: (response) => {
        if (response.success && response.data) {
          this.skills = response.data.items;
          this.cdr.detectChanges();
        }
      },
      error: (error) => console.error('Error loading skills:', error)
    });
  }

  loadTopics(): void {
    this.topicService.getAllTopics().subscribe({
      next: (response) => {
        if (response.success && response.data) {
          this.topics = response.data;
          this.cdr.detectChanges();
        }
      },
      error: (error) => console.error('Error loading topics:', error)
    });
  }

  loadSystemCertificates(): void {
    this.isLoadingCertificates = true;
    this.cdr.detectChanges();

    this.http.get<ApiResponse<SystemCertificate[]>>(`${environment.apiUrl}/Certificates/all-approved`)
      .subscribe({
        next: (response) => {
          if (response.success && response.data) {
            this.systemCertificates = response.data;
            console.log('Loaded system certificates:', this.systemCertificates.length);
          } else {
            console.error('Failed to load certificates:', response.error);
            this.systemCertificates = [];
          }
          this.isLoadingCertificates = false;
          this.cdr.detectChanges();
        },
        error: (error) => {
          console.error('Error loading system certificates:', error);
          this.systemCertificates = [];
          this.isLoadingCertificates = false;
          this.cdr.detectChanges();

          this.snackBar.open('Не удалось загрузить список сертификатов', 'Закрыть', { duration: 3000 });
        }
      });
  }

  removeCertificate(certificateId: string): void {
    const currentIds = this.assignmentForm.value.requiredCertificateIds;
    this.assignmentForm.patchValue({
      requiredCertificateIds: currentIds.filter((id: string) => id !== certificateId)
    });
  }

  getSkillNames(skillIds: number[]): string {
    return this.skills.filter(s => skillIds.includes(s.id)).map(s => s.name).join(', ');
  }

  getCertificateNames(): string {
    return this.selectedCertificates.map(c => c.title).join(', ');
  }

  hasRequirements(): boolean {
    const form = this.assignmentForm.value;
    return (form.skillIds?.length > 0) || (form.requiredCertificateIds?.length > 0);
  }

  getRequirementsCount(): number {
    const form = this.assignmentForm.value;
    return (form.skillIds?.length || 0) + (form.requiredCertificateIds?.length || 0);
  }

  onSubmit(): void {
    if (!this.isCustomer) {
      this.snackBar.open('Только заказчики могут создавать задания', 'Закрыть', { duration: 3000 });
      return;
    }

    if (this.assignmentForm.invalid) {
      this.snackBar.open('Пожалуйста, заполните все обязательные поля', 'Закрыть', { duration: 3000 });
      return;
    }

    this.isSubmitting = true;
    this.cdr.detectChanges();

    const request: CreateAssignmentRequest = {
      title: this.assignmentForm.value.title,
      description: this.assignmentForm.value.description,
      budget: this.assignmentForm.value.budget,
      deadline: new Date(this.assignmentForm.value.deadline),
      skillIds: this.assignmentForm.value.skillIds || [],
      hashtagIds: this.assignmentForm.value.hashtagIds || [],
      requiredVerifiedSkillIds: [],
      requiredCertificateIds: this.assignmentForm.value.requiredCertificateIds || []
    };

    console.log('Sending assignment request:', {
      title: request.title,
      budget: request.budget,
      skillCount: request.skillIds.length,
      certificateCount: request.requiredCertificateIds.length
    });

    this.assignmentService.createAssignment(request).subscribe({
      next: (response) => {
        if (response.success && response.data) {
          const assignmentId = response.data.id;
          const certMessage = request.requiredCertificateIds.length > 0
            ? ` Требуются сертификаты: ${request.requiredCertificateIds.length} шт.`
            : '';

          this.snackBar.open(`Задание успешно создано!${certMessage}`, 'Закрыть', { duration: 5000 });

          this.router.navigate(['/assignments', assignmentId]);
        } else {
          this.snackBar.open(response.error || 'Ошибка создания задания', 'Закрыть', { duration: 3000 });
          this.isSubmitting = false;
          this.cdr.detectChanges();
        }
      },
      error: (error) => {
        console.error('Error creating assignment:', error);
        const errorMsg = error.error?.error || error.message || 'Ошибка создания задания';
        this.snackBar.open(errorMsg, 'Закрыть', { duration: 3000 });
        this.isSubmitting = false;
        this.cdr.detectChanges();
      }
    });
  }
}

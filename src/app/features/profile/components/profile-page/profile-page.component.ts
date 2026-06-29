import {Component, inject, OnInit, ChangeDetectorRef, OnDestroy} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatCardModule } from '@angular/material/card';
import { MatTabsModule } from '@angular/material/tabs';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatChip, MatChipsModule } from '@angular/material/chips';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { MatDialog, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MatNativeDateModule } from '@angular/material/core';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatDividerModule } from '@angular/material/divider';
import { MatSelectModule } from '@angular/material/select';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { FormsModule } from '@angular/forms';
import { ProfileService, UserProfileExtended, Certificate, CreateCertificateRequest } from '../../../../core/services/profile.service';
import { UploadService } from '../../../../core/services/upload.service';
import { AuthService } from '../../../../core/services/auth.service';
import { SkillService, Skill } from '../../../../core/services/skill.service';
import { RatingDisplayComponent } from '../../../../shared/components/rating-display/rating-display.component';
import { ReviewsListComponent } from '../../../../shared/components/reviews-list/reviews-list.component';
import { ReviewService } from '../../../../core/services/review.service';
import { UserRating } from '../../../../core/models/review.model';
import {Router} from '@angular/router';

@Component({
  selector: 'app-add-certificate-dialog',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    MatDialogModule,
    MatFormFieldModule,
    MatInputModule,
    MatDatepickerModule,
    MatNativeDateModule,
    MatButtonModule,
    MatIconModule,
    MatProgressSpinnerModule,
    MatProgressBarModule
  ],
  templateUrl: './profile-page.component.html',
  styleUrls: ['./profile-page.component.scss']
})
export class AddCertificateDialogComponent implements OnInit, OnDestroy {
  private fb = inject(FormBuilder);
  private dialogRef = inject(MatDialogRef<AddCertificateDialogComponent>);
  private uploadService = inject(UploadService);
  private cdr = inject(ChangeDetectorRef);

  form!: FormGroup;
  selectedFile: File | null = null;
  uploadedUrl: string | null = null;
  uploadProgress = 0;
  uploadError = '';
  isSubmitting = false;
  isDragOver = false;

  private uploadSubscription: any = null;

  ngOnInit(): void {
    this.form = this.fb.group({
      title: ['', [Validators.required, Validators.maxLength(200)]],
      issuer: ['', Validators.maxLength(200)],
      issueDate: [null],
      credentialUrl: ['', Validators.maxLength(500)]
    });
  }

  ngOnDestroy(): void {
    if (this.uploadSubscription) {
      this.uploadSubscription.unsubscribe();
    }
  }

  onFileSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    if (input.files && input.files[0]) {
      this.processFile(input.files[0]);
    }
  }

  onDragOver(event: DragEvent): void {
    event.preventDefault();
    event.stopPropagation();
    this.isDragOver = true;
  }

  onDragLeave(event: DragEvent): void {
    event.preventDefault();
    event.stopPropagation();
    this.isDragOver = false;
  }

  onDrop(event: DragEvent): void {
    event.preventDefault();
    event.stopPropagation();
    this.isDragOver = false;

    const files = event.dataTransfer?.files;
    if (files && files[0]) {
      this.processFile(files[0]);
    }
  }

  processFile(file: File): void {
    // Проверка типа файла
    const allowedTypes = ['image/jpeg', 'image/png', 'image/jpg', 'application/pdf'];
    const allowedExtensions = ['.jpg', '.jpeg', '.png', '.pdf'];
    const extension = '.' + file.name.split('.').pop()?.toLowerCase();

    if (!allowedTypes.includes(file.type) && !allowedExtensions.includes(extension)) {
      this.uploadError = 'Разрешены только JPG, PNG, PDF файлы';
      return;
    }

    // Проверка размера
    if (file.size > 10 * 1024 * 1024) {
      this.uploadError = 'Файл не должен превышать 10 MB';
      return;
    }

    this.selectedFile = file;
    this.uploadError = '';
    this.startUpload();
  }

  startUpload(): void {
    if (!this.selectedFile) return;

    this.uploadProgress = 0;
    this.uploadError = '';

    // Загрузка с прогрессом
    this.uploadSubscription = this.uploadService.uploadFileWithProgress(this.selectedFile).subscribe({
      next: (progress) => {
        this.uploadProgress = progress;
        this.cdr.detectChanges();
      },
      error: (error) => {
        console.error('Upload error:', error);
        this.uploadError = error.error?.error || 'Ошибка загрузки файла. Попробуйте еще раз.';
        this.uploadProgress = 0;
        this.selectedFile = null;
        this.cdr.detectChanges();
      },
      complete: () => {
        // После завершения загрузки получаем URL через обычный запрос
        this.finishUpload();
      }
    });
  }

  finishUpload(): void {
    if (!this.selectedFile) return;

    const formData = new FormData();
    formData.append('file', this.selectedFile);

    this.uploadService.uploadFile(this.selectedFile).subscribe({
      next: (response) => {
        if (response.success && response.data) {
          this.uploadedUrl = response.data.url;
          this.uploadProgress = 100;
          this.selectedFile = null;
          this.cdr.detectChanges();
        } else {
          this.uploadError = response.error || 'Ошибка загрузки файла';
          this.uploadProgress = 0;
        }
      },
      error: (error) => {
        this.uploadError = error.error?.error || 'Ошибка загрузки файла';
        this.uploadProgress = 0;
        this.cdr.detectChanges();
      }
    });
  }

  clearSelectedFile(): void {
    this.selectedFile = null;
    this.uploadProgress = 0;
    this.uploadError = '';
    if (this.uploadSubscription) {
      this.uploadSubscription.unsubscribe();
      this.uploadSubscription = null;
    }
  }

  clearUploadedFile(): void {
    this.uploadedUrl = null;
  }

  getFileSize(bytes: number): string {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  }

  onSubmit(): void {
    if (this.form.valid && this.uploadedUrl) {
      this.isSubmitting = true;

      const request: CreateCertificateRequest = {
        title: this.form.value.title,
        issuer: this.form.value.issuer || undefined,
        issueDate: this.form.value.issueDate,
        credentialUrl: this.form.value.credentialUrl || undefined,
        fileUrl: this.uploadedUrl
      };

      this.dialogRef.close(request);
    }
  }

  onCancel(): void {
    this.dialogRef.close();
  }
}

// Диалог добавления навыка
@Component({
  selector: 'app-add-skill-dialog',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    MatDialogModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatButtonModule,
    MatIconModule,
    MatChip
  ],
  template: `
    <h2 mat-dialog-title>Добавить навык</h2>
    <form [formGroup]="form" (ngSubmit)="onSubmit()">
      <mat-dialog-content>
        <mat-form-field appearance="outline" class="full-width">
          <mat-label>Выберите навык</mat-label>
          <mat-select formControlName="skillId" (selectionChange)="onSkillSelect($event.value)">
            <mat-option *ngFor="let skill of availableSkills" [value]="skill.id">
              {{ skill.name }} ({{ skill.category }})
            </mat-option>
          </mat-select>
          <mat-error *ngIf="form.get('skillId')?.hasError('required')">
            Выберите навык
          </mat-error>
        </mat-form-field>

        <div *ngIf="selectedSkill" class="skill-preview">
          <h4>{{ selectedSkill.name }}</h4>
          <p *ngIf="selectedSkill.description">{{ selectedSkill.description }}</p>
          <mat-chip [color]="getCategoryColor(selectedSkill.category)" selected>
            {{ selectedSkill.category }}
          </mat-chip>
        </div>

        <mat-form-field appearance="outline" class="full-width">
          <mat-label>Уровень владения</mat-label>
          <mat-select formControlName="proficiencyLevel">
            <mat-option [value]="0">Junior (Начальный)</mat-option>
            <mat-option [value]="1">Middle (Средний)</mat-option>
            <mat-option [value]="2">Senior (Продвинутый)</mat-option>
          </mat-select>
        </mat-form-field>
      </mat-dialog-content>

      <mat-dialog-actions align="end">
        <button mat-button type="button" (click)="onCancel()">Отмена</button>
        <button mat-raised-button color="primary" type="submit" [disabled]="form.invalid">
          Добавить
        </button>
      </mat-dialog-actions>
    </form>
  `,
  styles: [`
    .full-width {
      width: 100%;
      margin-bottom: 16px;
    }
    .skill-preview {
      padding: 16px;
      background: #f5f5f5;
      border-radius: 8px;
      margin-bottom: 16px;

      h4 {
        margin: 0 0 8px;
        color: #333;
      }

      p {
        margin: 0 0 8px;
        color: #666;
        font-size: 14px;
      }
    }
  `]
})
export class AddSkillDialogComponent implements OnInit {
  private fb = inject(FormBuilder);
  private dialogRef = inject(MatDialogRef<AddSkillDialogComponent>);
  private skillService = inject(SkillService);

  form!: FormGroup;
  availableSkills: Skill[] = [];
  selectedSkill: Skill | null = null;

  ngOnInit(): void {
    this.form = this.fb.group({
      skillId: ['', Validators.required],
      proficiencyLevel: [0, Validators.required]
    });
    this.loadAvailableSkills();
  }

  loadAvailableSkills(): void {
    this.skillService.getSkills({ page: 1, pageSize: 100, sortBy: 'name', sortDescending: false }).subscribe({
      next: (response) => {
        if (response.success && response.data) {
          this.availableSkills = response.data.items;
        }
      }
    });
  }

  onSkillSelect(skillId: number): void {
    this.selectedSkill = this.availableSkills.find(s => s.id === skillId) || null;
  }

  getCategoryColor(category: string): string {
    const colors: Record<string, string> = {
      'Программирование': 'primary',
      'Дизайн': 'accent',
      'Маркетинг': 'warn',
      'Контент': 'primary'
    };
    return colors[category] || 'primary';
  }

  onSubmit(): void {
    if (this.form.valid) {
      this.dialogRef.close({
        skillId: this.form.value.skillId,
        proficiencyLevel: this.form.value.proficiencyLevel
      });
    }
  }

  onCancel(): void {
    this.dialogRef.close();
  }
}

// Диалог редактирования уровня навыка
@Component({
  selector: 'app-edit-skill-dialog',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    MatDialogModule,
    MatFormFieldModule,
    MatSelectModule,
    MatButtonModule
  ],
  template: `
    <h2 mat-dialog-title>Редактировать навык</h2>
    <form [formGroup]="form" (ngSubmit)="onSubmit()">
      <mat-dialog-content>
        <p><strong>{{ skillName }}</strong></p>
        <mat-form-field appearance="outline" class="full-width">
          <mat-label>Уровень владения</mat-label>
          <mat-select formControlName="proficiencyLevel">
            <mat-option [value]="0">Junior (Начальный)</mat-option>
            <mat-option [value]="1">Middle (Средний)</mat-option>
            <mat-option [value]="2">Senior (Продвинутый)</mat-option>
          </mat-select>
        </mat-form-field>
      </mat-dialog-content>

      <mat-dialog-actions align="end">
        <button mat-button type="button" (click)="onCancel()">Отмена</button>
        <button mat-raised-button color="primary" type="submit">Сохранить</button>
      </mat-dialog-actions>
    </form>
  `,
  styles: [`.full-width { width: 100%; }`]
})
export class EditSkillDialogComponent {
  private fb = inject(FormBuilder);
  private dialogRef = inject(MatDialogRef<EditSkillDialogComponent>);

  form: FormGroup;
  skillName: string = '';
  currentLevel: number = 0;

  constructor() {
    this.form = this.fb.group({
      proficiencyLevel: [0, Validators.required]
    });
  }

  onSubmit(): void {
    if (this.form.valid) {
      this.dialogRef.close(this.form.value.proficiencyLevel);
    }
  }

  onCancel(): void {
    this.dialogRef.close();
  }
}

// Интерфейс для навыка пользователя
export interface UserSkill {
  userId: string;
  userLogin: string;
  skillId: number;
  skillName: string;
  skillCategory: string;
  proficiencyLevel: number;
  isVerified: boolean;
}

// Основной компонент
@Component({
  selector: 'app-profile-page',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    FormsModule,
    MatCardModule,
    MatTabsModule,
    MatFormFieldModule,
    MatInputModule,
    MatButtonModule,
    MatIconModule,
    MatChipsModule,
    MatProgressSpinnerModule,
    MatSnackBarModule,
    MatDialogModule,
    MatDatepickerModule,
    MatNativeDateModule,
    MatTooltipModule,
    MatDividerModule,
    MatSelectModule,
    MatProgressBarModule,
    RatingDisplayComponent,
    ReviewsListComponent
  ],
  template: `
    <div class="profile-container" *ngIf="!isLoading; else loading">
      <!-- Заголовок профиля -->
      <div class="profile-header">
        <div class="profile-avatar">
          <img [src]="avatarUrl || 'assets/default-avatar.svg'" [alt]="profile?.fullName">
          <button class="change-avatar-btn" mat-mini-fab (click)="changeAvatar()" matTooltip="Сменить аватар">
            <mat-icon>camera_alt</mat-icon>
          </button>
        </div>
        <div class="profile-info">
          <h1>{{ profile?.fullName || 'Пользователь' }}</h1>
          <p class="role">{{ getRoleDisplay() }}</p>
          <div class="stats">
            <div class="stat">
              <span class="stat-value">{{ profile?.completedTasksCount || 0 }}</span>
              <span class="stat-label">Выполнено</span>
            </div>
            <div class="stat">
              <span class="stat-value">{{ profile?.rating || 0 }}</span>
              <span class="stat-label">Рейтинг</span>
            </div>
            <div class="stat">
              <span class="stat-value">{{ userSkills.length }}</span>
              <span class="stat-label">Навыков</span>
            </div>
          </div>
          <div class="profile-rating">
            <app-rating-display [rating]="userRating?.averageRating || 0"
                                [totalReviews]="userRating?.totalReviews || 0"
                                size="large">
            </app-rating-display>
          </div>
          <button mat-stroked-button color="primary" (click)="editProfile = !editProfile">
            <mat-icon>edit</mat-icon>
            {{ editProfile ? 'Отмена' : 'Редактировать профиль' }}
          </button>
        </div>
      </div>

      <mat-tab-group>
        <!-- Вкладка "О себе" -->
        <mat-tab label="О себе">
          <div class="tab-content">
            <mat-card>
              <mat-card-content>
                <div *ngIf="!editProfile; else editForm">
                  <div class="info-row">
                    <strong><mat-icon>person</mat-icon> Полное имя:</strong>
                    <span>{{ profile?.fullName || 'Не указано' }}</span>
                  </div>
                  <div class="info-row">
                    <strong><mat-icon>email</mat-icon> Email:</strong>
                    <span>{{ userEmail }}</span>
                  </div>
                  <div class="info-row">
                    <strong><mat-icon>info</mat-icon> О себе:</strong>
                    <p>{{ profile?.bio || 'Не указано' }}</p>
                  </div>
                  <div class="info-row">
                    <strong><mat-icon>work</mat-icon> Профессия:</strong>
                    <span>{{ profile?.profession || 'Не указано' }}</span>
                  </div>
                  <div class="info-row">
                    <strong><mat-icon>business</mat-icon> Компания:</strong>
                    <span>{{ profile?.company || 'Не указано' }}</span>
                  </div>
                  <div class="info-row">
                    <strong><mat-icon>location_on</mat-icon> Местоположение:</strong>
                    <span>{{ profile?.location || 'Не указано' }}</span>
                  </div>
                  <div class="info-row">
                    <strong><mat-icon>phone</mat-icon> Телефон:</strong>
                    <span>{{ profile?.phoneNumber || 'Не указано' }}</span>
                  </div>
                  <div class="info-row">
                    <strong><mat-icon>link</mat-icon> Сайт:</strong>
                    <a *ngIf="profile?.website" [href]="profile?.website" target="_blank">{{ profile?.website }}</a>
                    <span *ngIf="!profile?.website">Не указано</span>
                  </div>
                  <div class="info-row">
                    <strong><mat-icon>cake</mat-icon> Дата рождения:</strong>
                    <span>{{ profile?.birthDate ? (profile?.birthDate | date:'dd.MM.yyyy') : 'Не указано' }}</span>
                  </div>
                  <div class="info-row">
                    <strong><mat-icon>contact_mail</mat-icon> Контакты:</strong>
                    <p>{{ profile?.contactInfo || 'Не указано' }}</p>
                  </div>
                </div>

                <ng-template #editForm>
                  <form [formGroup]="profileForm" (ngSubmit)="saveProfile()">
                    <mat-form-field appearance="outline" class="full-width">
                      <mat-label>Полное имя</mat-label>
                      <input matInput formControlName="fullName">
                    </mat-form-field>

                    <mat-form-field appearance="outline" class="full-width">
                      <mat-label>Профессия</mat-label>
                      <input matInput formControlName="profession">
                    </mat-form-field>

                    <mat-form-field appearance="outline" class="full-width">
                      <mat-label>Компания</mat-label>
                      <input matInput formControlName="company">
                    </mat-form-field>

                    <mat-form-field appearance="outline" class="full-width">
                      <mat-label>Местоположение</mat-label>
                      <input matInput formControlName="location">
                    </mat-form-field>

                    <mat-form-field appearance="outline" class="full-width">
                      <mat-label>Телефон</mat-label>
                      <input matInput formControlName="phoneNumber">
                    </mat-form-field>

                    <mat-form-field appearance="outline" class="full-width">
                      <mat-label>Сайт</mat-label>
                      <input matInput formControlName="website">
                    </mat-form-field>

                    <mat-form-field appearance="outline" class="full-width">
                      <mat-label>Дата рождения</mat-label>
                      <input matInput [matDatepicker]="birthPicker" formControlName="birthDate">
                      <mat-datepicker-toggle matSuffix [for]="birthPicker"></mat-datepicker-toggle>
                      <mat-datepicker #birthPicker></mat-datepicker>
                    </mat-form-field>

                    <mat-form-field appearance="outline" class="full-width">
                      <mat-label>О себе</mat-label>
                      <textarea matInput formControlName="bio" rows="4"></textarea>
                    </mat-form-field>

                    <mat-form-field appearance="outline" class="full-width">
                      <mat-label>Контакты</mat-label>
                      <input matInput formControlName="contactInfo" placeholder="Telegram, WhatsApp и т.д.">
                    </mat-form-field>

                    <div class="form-actions">
                      <button mat-button type="button" (click)="cancelEdit()">Отмена</button>
                      <button mat-raised-button color="primary" type="submit" [disabled]="profileForm.invalid">
                        Сохранить
                      </button>
                    </div>
                  </form>
                </ng-template>
              </mat-card-content>
            </mat-card>
          </div>
        </mat-tab>

        <!-- Вкладка "Мои навыки" -->
        <mat-tab label="Мои навыки">
          <div class="tab-content">
            <mat-card>
              <mat-card-header>
                <mat-card-title>
                  <mat-icon>psychology</mat-icon>
                  Мои навыки
                </mat-card-title>
                <button mat-raised-button color="primary" (click)="addSkill()">
                  <mat-icon>add</mat-icon>
                  Добавить навык
                </button>
              </mat-card-header>
              <mat-card-content>
                <div *ngIf="isLoadingSkills" class="loading-spinner-small">
                  <mat-spinner diameter="30"></mat-spinner>
                </div>

                <div *ngIf="!isLoadingSkills && userSkills.length === 0" class="empty-state">
                  <mat-icon>psychology</mat-icon>
                  <p>У вас пока нет навыков</p>
                  <button mat-stroked-button color="primary" (click)="addSkill()">
                    Добавить первый навык
                  </button>
                </div>

                <div *ngIf="userSkills.length > 0" class="skills-container">
                  <div *ngFor="let skill of userSkills" class="skill-card">
                    <div class="skill-header">
                      <div class="skill-info">
                        <h3>{{ skill.skillName }}</h3>
                        <mat-chip [color]="getCategoryColor(skill.skillCategory)" size="small">
                          {{ skill.skillCategory }}
                        </mat-chip>
                      </div>
                      <div class="skill-actions">
                        <button mat-icon-button color="primary" (click)="editSkill(skill)" matTooltip="Редактировать уровень">
                          <mat-icon>edit</mat-icon>
                        </button>
                        <button mat-icon-button color="warn" (click)="removeSkill(skill)" matTooltip="Удалить">
                          <mat-icon>delete</mat-icon>
                        </button>
                      </div>
                    </div>
                    <div class="skill-level">
                      <span class="level-label">Уровень:</span>
                      <mat-chip [color]="getLevelColor(skill.proficiencyLevel)" selected>
                        {{ getLevelText(skill.proficiencyLevel) }}
                      </mat-chip>
                      <span *ngIf="skill.isVerified" class="verified-badge">
                        <mat-icon>verified</mat-icon> Верифицирован
                      </span>
                    </div>
                  </div>
                </div>
              </mat-card-content>
            </mat-card>
          </div>
        </mat-tab>

        <!-- Вкладка "Сертификаты" -->
        <mat-tab label="Сертификаты">
          <div class="tab-content">
            <mat-card>
              <mat-card-header>
                <mat-card-title>Мои сертификаты</mat-card-title>
                <button mat-raised-button color="primary" (click)="addCertificate()">
                  <mat-icon>add</mat-icon>
                  Добавить сертификат
                </button>
              </mat-card-header>
              <mat-card-content>
                <div class="certificates-list" *ngIf="certificates.length; else noCertificates">
                  <div *ngFor="let cert of certificates" class="certificate-card" (click)="viewCertificate(cert.id)">
                    <div class="certificate-icon">
                      <mat-icon>verified</mat-icon>
                    </div>
                    <div class="certificate-info">
                      <h3>{{ cert.title }}</h3>
                      <p *ngIf="cert.issuer">Выдан: {{ cert.issuer }}</p>
                      <div class="certificate-status">
                        <mat-chip [color]="getStatusColor(cert.status)" selected size="small">
                          {{ getStatusText(cert.status) }}
                        </mat-chip>
                      </div>
                    </div>
                    <div class="certificate-actions" (click)="$event.stopPropagation()">
                      <button mat-icon-button (click)="viewCertificate(cert.id)" matTooltip="Подробнее">
                        <mat-icon>visibility</mat-icon>
                      </button>
                      <button mat-icon-button color="warn" (click)="deleteCertificate(cert)" matTooltip="Удалить">
                        <mat-icon>delete</mat-icon>
                      </button>
                    </div>
                  </div>
                </div>
                <ng-template #noCertificates>
                  <div class="empty-state">
                    <mat-icon>verified</mat-icon>
                    <p>У вас пока нет сертификатов</p>
                    <button mat-stroked-button color="primary" (click)="addCertificate()">
                      Добавить первый сертификат
                    </button>
                  </div>
                </ng-template>
              </mat-card-content>
            </mat-card>
          </div>
        </mat-tab>

        <!-- Вкладка "Отзывы" -->
        <mat-tab label="Отзывы">
          <div class="tab-content">
            <app-reviews-list [userId]="userId"></app-reviews-list>
          </div>
        </mat-tab>
      </mat-tab-group>
    </div>

    <ng-template #loading>
      <div class="loading-spinner">
        <mat-spinner diameter="50"></mat-spinner>
        <p>Загрузка профиля...</p>
      </div>
    </ng-template>
  `,
  styles: [`
    .profile-container {
      max-width: 1200px;
      margin: 80px auto 40px;
      padding: 20px;
    }

    .profile-header {
      display: flex;
      gap: 32px;
      align-items: center;
      margin-bottom: 32px;
      padding: 32px;
      background: white;
      border-radius: 24px;
      box-shadow: 0 2px 12px rgba(0,0,0,0.08);
    }

    .profile-avatar {
      position: relative;

      img {
        width: 120px;
        height: 120px;
        border-radius: 50%;
        object-fit: cover;
      }

      .change-avatar-btn {
        position: absolute;
        bottom: 0;
        right: 0;
        width: 36px;
        height: 36px;

        mat-icon {
          font-size: 18px;
        }
      }
    }

    .profile-info {
      flex: 1;

      h1 {
        margin: 0 0 4px;
        font-size: 32px;
        color: #333;
      }

      .role {
        color: #667eea;
        font-weight: 500;
        margin-bottom: 16px;
      }
    }

    .stats {
      display: flex;
      gap: 32px;
      margin-bottom: 20px;

      .stat {
        text-align: center;

        .stat-value {
          display: block;
          font-size: 24px;
          font-weight: 700;
          color: #333;
        }

        .stat-label {
          font-size: 12px;
          color: #666;
        }
      }
    }

    .profile-rating {
      margin-bottom: 20px;
    }

    .tab-content {
      margin-top: 20px;
    }

    .info-row {
      display: flex;
      margin-bottom: 16px;
      padding: 8px 0;
      border-bottom: 1px solid #f0f0f0;

      strong {
        width: 140px;
        display: flex;
        align-items: center;
        gap: 8px;
        color: #666;

        mat-icon {
          font-size: 18px;
          width: 18px;
          height: 18px;
        }
      }

      span, p, a {
        flex: 1;
        color: #333;
        margin: 0;
      }
    }

    .full-width {
      width: 100%;
      margin-bottom: 16px;
    }

    .form-actions {
      display: flex;
      gap: 12px;
      justify-content: flex-end;
      margin-top: 16px;
    }

    /* Стили для навыков */
    .skills-container {
      display: flex;
      flex-direction: column;
      gap: 16px;
      margin-top: 20px;
    }

    .skill-card {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding: 16px 20px;
      border: 1px solid #e0e0e0;
      border-radius: 12px;
      transition: all 0.3s;

      &:hover {
        box-shadow: 0 4px 12px rgba(0,0,0,0.1);
      }

      .skill-header {
        flex: 1;

        h3 {
          margin: 0 0 8px;
          font-size: 18px;
          color: #333;
        }

        .skill-info {
          display: flex;
          align-items: center;
          gap: 12px;
          flex-wrap: wrap;
        }
      }

      .skill-level {
        display: flex;
        align-items: center;
        gap: 12px;

        .level-label {
          color: #666;
          font-size: 14px;
        }

        .verified-badge {
          display: flex;
          align-items: center;
          gap: 4px;
          color: #4caf50;
          font-size: 12px;

          mat-icon {
            font-size: 16px;
            width: 16px;
            height: 16px;
          }
        }
      }

      .skill-actions {
        display: flex;
        gap: 8px;
        margin-left: 16px;
      }
    }

    .loading-spinner-small {
      text-align: center;
      padding: 40px;
    }

    /* Сертификаты */
    .certificates-list {
      display: flex;
      flex-direction: column;
      gap: 16px;
      margin-top: 20px;
    }

    .certificate-card {
      display: flex;
      align-items: center;
      gap: 20px;
      padding: 20px;
      border: 1px solid #e0e0e0;
      border-radius: 12px;
      transition: box-shadow 0.3s;

      &:hover {
        box-shadow: 0 4px 12px rgba(0,0,0,0.1);
      }

      .certificate-icon {
        width: 50px;
        height: 50px;
        background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
        border-radius: 12px;
        display: flex;
        align-items: center;
        justify-content: center;

        mat-icon {
          color: white;
          font-size: 28px;
          width: 28px;
          height: 28px;
        }
      }

      .certificate-info {
        flex: 1;

        h3 {
          margin: 0 0 8px;
          font-size: 18px;
          color: #333;
        }

        p {
          margin: 4px 0;
          color: #666;
          font-size: 14px;
        }
      }

      .certificate-actions {
        display: flex;
        gap: 8px;
      }
    }

    .certificate-status {
      display: flex;
      align-items: center;
      gap: 12px;
      margin-top: 8px;

      .rejection-reason {
        font-size: 12px;
        color: #f44336;
      }
    }

    .empty-state {
      text-align: center;
      padding: 60px 20px;

      mat-icon {
        font-size: 64px;
        width: 64px;
        height: 64px;
        color: #ccc;
        margin-bottom: 16px;
      }

      p {
        color: #999;
        margin-bottom: 24px;
      }
    }

    .loading-spinner {
      text-align: center;
      padding: 100px 20px;

      p {
        margin-top: 20px;
        color: #999;
      }
    }

    mat-card-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 20px;

      button {
        margin-left: auto;
      }
    }

    @media (max-width: 768px) {
      .profile-header {
        flex-direction: column;
        text-align: center;
      }

      .stats {
        justify-content: center;
      }

      .info-row {
        flex-direction: column;

        strong {
          margin-bottom: 4px;
        }
      }

      .skill-card {
        flex-direction: column;
        text-align: center;
        gap: 12px;

        .skill-actions {
          margin-left: 0;
        }
      }

      .certificate-card {
        flex-direction: column;
        text-align: center;
      }

      .certificate-actions {
        justify-content: center;
      }
    }
  `]
})
export class ProfilePageComponent implements OnInit {
  private profileService = inject(ProfileService);
  private uploadService = inject(UploadService);
  private authService = inject(AuthService);
  private skillService = inject(SkillService);
  private reviewService = inject(ReviewService);
  private fb = inject(FormBuilder);
  private dialog = inject(MatDialog);
  private snackBar = inject(MatSnackBar);
  private cdr = inject(ChangeDetectorRef);
  private router = inject(Router);

  profile: UserProfileExtended | null = null;
  certificates: Certificate[] = [];
  userSkills: UserSkill[] = [];
  isLoading = true;
  isLoadingSkills = true;
  editProfile = false;

  userEmail = '';
  userRole = '';
  avatarUrl = '';
  userId = '';

  userRating: UserRating | null = null;

  profileForm: FormGroup;

  constructor() {
    this.profileForm = this.fb.group({
      fullName: [''],
      bio: [''],
      contactInfo: [''],
      location: [''],
      phoneNumber: [''],
      website: [''],
      birthDate: [null],
      profession: [''],
      company: ['']
    });
  }

  ngOnInit(): void {
    this.loadProfile();
    this.loadCertificates();
    this.loadUserSkills();

    const user = this.authService.getCurrentUser();
    if (user) {
      this.userEmail = user.email;
      this.userRole = user.role;
      this.userId = user.id;
      this.loadUserRating();
    }
  }

  loadProfile(): void {
    this.isLoading = true;
    this.profileService.getMyProfile().subscribe({
      next: (response) => {
        if (response.success && response.data) {
          this.profile = response.data;
          const avatarPhoto = response.data.photos?.find(p => p.isAvatar);
          this.avatarUrl = avatarPhoto?.url || '';
          this.profileForm.patchValue({
            fullName: response.data.fullName,
            bio: response.data.bio,
            contactInfo: response.data.contactInfo,
            location: response.data.location,
            phoneNumber: response.data.phoneNumber,
            website: response.data.website,
            birthDate: response.data.birthDate,
            profession: response.data.profession,
            company: response.data.company
          });
        }
        this.isLoading = false;
        this.cdr.detectChanges();
      },
      error: (error) => {
        console.error('Error loading profile:', error);
        this.snackBar.open('Ошибка загрузки профиля', 'Закрыть', { duration: 3000 });
        this.isLoading = false;
        this.cdr.detectChanges();
      }
    });
  }

  loadUserSkills(): void {
    this.isLoadingSkills = true;
    this.skillService.getMySkills().subscribe({
      next: (response) => {
        if (response.success && response.data) {
          this.userSkills = response.data;
          console.log('Skills loaded:', this.userSkills);
        }
        this.isLoadingSkills = false;
        this.cdr.detectChanges();
      },
      error: (error) => {
        console.error('Error loading skills:', error);
        this.isLoadingSkills = false;
        this.cdr.detectChanges();
      }
    });
  }

  loadCertificates(): void {
    this.profileService.getMyCertificates().subscribe({
      next: (response) => {
        if (response.success && response.data) {
          this.certificates = response.data;
          // Сортируем: сначала на проверке, потом одобренные, потом отклоненные
          this.certificates.sort((a, b) => {
            const order = { 'Pending': 0, 'Approved': 1, 'Rejected': 2 };
            return order[a.status] - order[b.status];
          });
          this.cdr.detectChanges();
        }
      },
      error: (error) => {
        console.error('Error loading certificates:', error);
      }
    });
  }

  loadUserRating(): void {
    this.reviewService.getUserRating(this.userId).subscribe({
      next: (response) => {
        if (response.success && response.data) {
          this.userRating = response.data;
          this.cdr.detectChanges();
        }
      },
      error: (error) => {
        console.error('Error loading user rating:', error);
      }
    });
  }

  addSkill(): void {
    const dialogRef = this.dialog.open(AddSkillDialogComponent, {
      width: '500px'
    });

    dialogRef.afterClosed().subscribe(result => {
      if (result) {
        this.skillService.addSkillToMe({
          skillId: result.skillId,
          proficiencyLevel: result.proficiencyLevel
        }).subscribe({
          next: (response) => {
            if (response.success) {
              this.snackBar.open('Навык добавлен!', 'Закрыть', { duration: 3000 });
              this.loadUserSkills();
            } else {
              this.snackBar.open(response.error || 'Ошибка добавления навыка', 'Закрыть', { duration: 3000 });
            }
          },
          error: (error) => {
            this.snackBar.open(error.error?.error || 'Ошибка добавления навыка', 'Закрыть', { duration: 3000 });
          }
        });
      }
    });
  }

  editSkill(skill: UserSkill): void {
    const dialogRef = this.dialog.open(EditSkillDialogComponent, {
      width: '400px'
    });

    // Устанавливаем значения
    const component = dialogRef.componentInstance;
    component.skillName = skill.skillName;
    component.currentLevel = skill.proficiencyLevel;
    component.form.patchValue({ proficiencyLevel: skill.proficiencyLevel });

    dialogRef.afterClosed().subscribe(result => {
      if (result !== undefined) {
        this.skillService.updateMySkill(skill.skillId, { proficiencyLevel: result }).subscribe({
          next: (response) => {
            if (response.success) {
              this.snackBar.open('Уровень навыка обновлен', 'Закрыть', { duration: 3000 });
              this.loadUserSkills();
            } else {
              this.snackBar.open(response.error || 'Ошибка обновления', 'Закрыть', { duration: 3000 });
            }
          },
          error: (error) => {
            this.snackBar.open(error.error?.error || 'Ошибка обновления', 'Закрыть', { duration: 3000 });
          }
        });
      }
    });
  }

  removeSkill(skill: UserSkill): void {
    if (confirm(`Удалить навык "${skill.skillName}"?`)) {
      this.skillService.removeMySkill(skill.skillId).subscribe({
        next: (response) => {
          if (response.success) {
            this.snackBar.open('Навык удален', 'Закрыть', { duration: 3000 });
            this.loadUserSkills();
          } else {
            this.snackBar.open(response.error || 'Ошибка удаления', 'Закрыть', { duration: 3000 });
          }
        },
        error: (error) => {
          this.snackBar.open(error.error?.error || 'Ошибка удаления', 'Закрыть', { duration: 3000 });
        }
      });
    }
  }

  saveProfile(): void {
    if (this.profileForm.valid) {
      this.profileService.updateMyProfile(this.profileForm.value).subscribe({
        next: (response) => {
          if (response.success && response.data) {
            this.profile = response.data;
            this.snackBar.open('Профиль обновлен', 'Закрыть', { duration: 3000 });
            this.editProfile = false;
            this.cdr.detectChanges();
          }
        },
        error: (error) => {
          this.snackBar.open('Ошибка обновления профиля', 'Закрыть', { duration: 3000 });
        }
      });
    }
  }

  cancelEdit(): void {
    this.editProfile = false;
    if (this.profile) {
      this.profileForm.patchValue({
        fullName: this.profile.fullName,
        bio: this.profile.bio,
        contactInfo: this.profile.contactInfo,
        location: this.profile.location,
        phoneNumber: this.profile.phoneNumber,
        website: this.profile.website,
        birthDate: this.profile.birthDate,
        profession: this.profile.profession,
        company: this.profile.company
      });
    }
  }

  changeAvatar(): void {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = 'image/jpeg,image/png,image/jpg';

    input.onchange = (event: any) => {
      const file = event.target.files[0];
      if (file) {
        // Проверка размера файла (макс. 5MB)
        if (file.size > 5 * 1024 * 1024) {
          this.snackBar.open('Файл не должен превышать 5MB', 'Закрыть', { duration: 3000 });
          return;
        }

        // Проверка типа файла
        if (!file.type.startsWith('image/')) {
          this.snackBar.open('Пожалуйста, выберите изображение', 'Закрыть', { duration: 3000 });
          return;
        }

        // Показываем индикатор загрузки
        this.isLoading = true;
        this.cdr.detectChanges();

        this.uploadService.uploadFile(file).subscribe({
          next: (response) => {
            if (response.success && response.data) {
              this.profileService.addPhoto({
                url: response.data.url,
                isAvatar: true
              }).subscribe({
                next: () => {
                  this.snackBar.open('Аватар обновлен', 'Закрыть', { duration: 3000 });
                  // Используем setTimeout для избежания ExpressionChangedAfterItHasBeenCheckedError
                  setTimeout(() => {
                    this.loadProfile();
                  }, 0);
                },
                error: (error) => {
                  this.snackBar.open('Ошибка сохранения аватара', 'Закрыть', { duration: 3000 });
                  this.isLoading = false;
                  this.cdr.detectChanges();
                }
              });
            } else {
              this.snackBar.open(response.error || 'Ошибка загрузки аватара', 'Закрыть', { duration: 3000 });
              this.isLoading = false;
              this.cdr.detectChanges();
            }
          },
          error: (error) => {
            console.error('Upload error:', error);
            this.snackBar.open('Ошибка загрузки файла', 'Закрыть', { duration: 3000 });
            this.isLoading = false;
            this.cdr.detectChanges();
          }
        });
      }
    };

    input.click();
  }

  addCertificate(): void {
    const dialogRef = this.dialog.open(AddCertificateDialogComponent, {
      width: '550px'
    });

    dialogRef.afterClosed().subscribe(result => {
      if (result) {
        this.isLoading = true;

        this.profileService.addCertificate(result).subscribe({
          next: (response) => {
            if (response.success) {
              this.snackBar.open(
                'Сертификат отправлен на проверку! Администратор рассмотрит его в ближайшее время.',
                'Закрыть',
                { duration: 5000 }
              );
              this.loadCertificates();
            } else {
              this.snackBar.open(response.error || 'Ошибка добавления сертификата', 'Закрыть', { duration: 3000 });
            }
            this.isLoading = false;
          },
          error: (error) => {
            console.error('Error adding certificate:', error);
            this.snackBar.open(
              error.error?.error || 'Ошибка добавления сертификата. Пожалуйста, попробуйте снова.',
              'Закрыть',
              { duration: 3000 }
            );
            this.isLoading = false;
          }
        });
      }
    });
  }

  deleteCertificate(certificate: Certificate): void {
    if (confirm(`Вы уверены, что хотите удалить сертификат "${certificate.title}"?`)) {
      this.profileService.deleteCertificate(certificate.id).subscribe({
        next: (response) => {
          if (response.success) {
            this.snackBar.open('Сертификат удален', 'Закрыть', { duration: 3000 });
            this.loadCertificates();
          } else {
            this.snackBar.open(response.error || 'Ошибка удаления сертификата', 'Закрыть', { duration: 3000 });
          }
        },
        error: (error) => {
          this.snackBar.open('Ошибка удаления сертификата', 'Закрыть', { duration: 3000 });
        }
      });
    }
  }

  getRoleDisplay(): string {
    switch(this.userRole) {
      case 'Worker': return 'Заказчик';
      case 'Admin': return 'Администратор';
      default: return 'Исполнитель';
    }
  }

  getLevelText(level: number): string {
    switch(level) {
      case 0: return 'Junior (Начальный)';
      case 1: return 'Middle (Средний)';
      case 2: return 'Senior (Продвинутый)';
      default: return 'Не указан';
    }
  }

  getLevelColor(level: number): string {
    switch(level) {
      case 0: return 'accent';
      case 1: return 'primary';
      case 2: return 'warn';
      default: return 'default';
    }
  }

  getCategoryColor(category: string): string {
    const colors: Record<string, string> = {
      'Программирование': 'primary',
      'Дизайн': 'accent',
      'Маркетинг': 'warn',
      'Контент': 'primary'
    };
    return colors[category] || 'primary';
  }

  getStatusColor(status: string): string {
    switch (status) {
      case 'Approved': return 'primary';
      case 'Rejected': return 'warn';
      default: return 'accent';
    }
  }

  getStatusText(status: string): string {
    switch (status) {
      case 'Approved': return 'Одобрен';
      case 'Rejected': return 'Отклонен';
      default: return 'На проверке';
    }
  }

  viewCertificate(certificateId: string): void {
    this.router.navigate(['/certificate', certificateId]);
  }
}

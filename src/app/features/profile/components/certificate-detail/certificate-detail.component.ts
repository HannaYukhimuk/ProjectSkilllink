import { Component, inject, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { MatCardModule } from '@angular/material/card';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatChipsModule } from '@angular/material/chips';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatDividerModule } from '@angular/material/divider';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { ProfileService, Certificate } from '../../../../core/services/profile.service';
import { AuthService } from '../../../../core/services/auth.service';

@Component({
  selector: 'app-certificate-detail',
  standalone: true,
  imports: [
    CommonModule,
    RouterLink,
    MatCardModule,
    MatButtonModule,
    MatIconModule,
    MatChipsModule,
    MatProgressSpinnerModule,
    MatDividerModule,
    MatSnackBarModule
  ],
  templateUrl: './certificate-detail.component.html',
  styleUrls: ['./certificate-detail.component.scss']
})
export class CertificateDetailComponent implements OnInit {
  private route = inject(ActivatedRoute);
  private profileService = inject(ProfileService);
  private authService = inject(AuthService);
  private snackBar = inject(MatSnackBar);

  certificate: Certificate | null = null;
  isLoading = true;

  ngOnInit(): void {
    const certificateId = this.route.snapshot.paramMap.get('id');
    if (certificateId) {
      this.loadCertificate(certificateId);
    }
  }

  loadCertificate(certificateId: string): void {
    // Загружаем все сертификаты и находим нужный
    this.profileService.getMyCertificates().subscribe({
      next: (response) => {
        if (response.success && response.data) {
          this.certificate = response.data.find(c => c.id === certificateId) || null;
          if (!this.certificate) {
            this.snackBar.open('Сертификат не найден', 'Закрыть', { duration: 3000 });
          }
        }
        this.isLoading = false;
      },
      error: (error) => {
        console.error('Error loading certificate:', error);
        this.snackBar.open('Ошибка загрузки сертификата', 'Закрыть', { duration: 3000 });
        this.isLoading = false;
      }
    });
  }

  getStatusColor(): string {
    switch (this.certificate?.status) {
      case 'Approved': return 'primary';
      case 'Rejected': return 'warn';
      default: return 'accent';
    }
  }

  getStatusText(): string {
    switch (this.certificate?.status) {
      case 'Approved': return 'Одобрен';
      case 'Rejected': return 'Отклонен';
      default: return 'На проверке';
    }
  }

  isImageFile(url: string): boolean {
    const imageExtensions = ['.jpg', '.jpeg', '.png', '.gif', '.webp'];
    const extension = url.toLowerCase().substring(url.lastIndexOf('.'));
    return imageExtensions.includes(extension);
  }
}

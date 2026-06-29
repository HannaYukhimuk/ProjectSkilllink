import { Component, inject, OnInit, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule } from '@angular/forms';
import { MatCardModule } from '@angular/material/card';
import { MatTableModule, MatTableDataSource } from '@angular/material/table';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatDialog, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatChipsModule } from '@angular/material/chips';
import { AdminCertificateService } from '../../../../core/services/admin-certificate.service';
import { Certificate } from '../../../../core/services/profile.service';
import { CertificateReviewDialogComponent, CertificateReviewData } from './certificate-review-dialog/certificate-review-dialog.component';

@Component({
  selector: 'app-admin-certificates',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    MatCardModule,
    MatTableModule,
    MatButtonModule,
    MatIconModule,
    MatDialogModule,
    MatFormFieldModule,
    MatInputModule,
    MatSnackBarModule,
    MatProgressSpinnerModule,
    MatTooltipModule,
    MatChipsModule
  ],
  templateUrl: './certificates.component.html',
  styleUrls: ['./certificates.component.scss'],
  host: { 'class': 'fade-in' }
})
export class AdminCertificatesComponent implements OnInit {
  private adminCertificateService = inject(AdminCertificateService);
  private dialog = inject(MatDialog);
  private snackBar = inject(MatSnackBar);
  private cdr = inject(ChangeDetectorRef);

  displayedColumns: string[] = ['user', 'title', 'issuer', 'status', 'createdAt', 'actions'];
  dataSource = new MatTableDataSource<Certificate & { userLogin?: string }>([]);

  isLoading = true;
  pendingCount = 0;
  approvedCount = 0;
  rejectedCount = 0;

  ngOnInit(): void {
    this.loadCertificates();
  }

  loadCertificates(): void {
    this.isLoading = true;
    this.cdr.detectChanges();

    this.adminCertificateService.getPendingCertificates().subscribe({
      next: (response) => {
        if (response.success && response.data) {
          this.dataSource.data = response.data;
          this.pendingCount = response.data.filter(c => c.status === 'Pending').length;
          this.approvedCount = response.data.filter(c => c.status === 'Approved').length;
          this.rejectedCount = response.data.filter(c => c.status === 'Rejected').length;
          console.log('Certificates loaded:', this.dataSource.data.length);
        } else {
          console.error('API error:', response.error);
          this.snackBar.open(response.error || 'Ошибка загрузки сертификатов', 'Закрыть', { duration: 3000 });
        }
        this.isLoading = false;
        this.cdr.detectChanges();
      },
      error: (error) => {
        console.error('Error loading certificates:', error);
        this.snackBar.open('Ошибка загрузки сертификатов', 'Закрыть', { duration: 3000 });
        this.isLoading = false;
        this.cdr.detectChanges();
      }
    });
  }

  openReviewDialog(certificate: Certificate, userLogin: string): void {
    const dialogRef = this.dialog.open(CertificateReviewDialogComponent, {
      width: '700px',
      data: { certificate, userLogin } as CertificateReviewData,
      disableClose: true
    });

    dialogRef.afterClosed().subscribe(result => {
      if (result) {
        if (result.approved) {
          this.approveCertificate(certificate);
        } else if (result.reason) {
          this.rejectCertificateWithReason(certificate, result.reason);
        }
      }
    });
  }

  approveCertificate(certificate: Certificate): void {
    this.isLoading = true;

    this.adminCertificateService.reviewCertificate(certificate.id, { isApproved: true }).subscribe({
      next: (response) => {
        if (response.success) {
          this.snackBar.open('Сертификат одобрен', 'Закрыть', { duration: 3000 });
          this.loadCertificates();
        } else {
          this.snackBar.open(response.error || 'Ошибка при одобрении', 'Закрыть', { duration: 3000 });
        }
        this.isLoading = false;
      },
      error: (error) => {
        console.error('Error approving certificate:', error);
        this.snackBar.open('Ошибка при одобрении', 'Закрыть', { duration: 3000 });
        this.isLoading = false;
      }
    });
  }

  rejectCertificateWithReason(certificate: Certificate, reason: string): void {
    this.isLoading = true;

    this.adminCertificateService.reviewCertificate(certificate.id, {
      isApproved: false,
      rejectionReason: reason
    }).subscribe({
      next: (response) => {
        if (response.success) {
          this.snackBar.open(
            `Сертификат отклонен. Причина: "${reason}"`,
            'Закрыть',
            { duration: 5000 }
          );
          this.loadCertificates();
        } else {
          this.snackBar.open(response.error || 'Ошибка при отклонении', 'Закрыть', { duration: 3000 });
        }
        this.isLoading = false;
      },
      error: (error) => {
        console.error('Error rejecting certificate:', error);
        this.snackBar.open(error.error?.error || 'Ошибка при отклонении', 'Закрыть', { duration: 3000 });
        this.isLoading = false;
      }
    });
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
}

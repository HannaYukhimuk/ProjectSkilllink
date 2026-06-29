import { Component, inject, Inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatDialogModule, MatDialogRef, MAT_DIALOG_DATA } from '@angular/material/dialog';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatChipsModule } from '@angular/material/chips';
import { MatDividerModule } from '@angular/material/divider';
import { Certificate } from '../../../../../core/services/profile.service';

export interface CertificateReviewData {
  certificate: Certificate;
  userLogin: string;
}

@Component({
  selector: 'app-certificate-review-dialog',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    MatDialogModule,
    MatButtonModule,
    MatIconModule,
    MatFormFieldModule,
    MatInputModule,
    MatChipsModule,
    MatDividerModule
  ],
  templateUrl: './certificate-review-dialog.component.html',
  styleUrls: ['./certificate-review-dialog.component.scss']
})
export class CertificateReviewDialogComponent {
  private fb = inject(FormBuilder);
  private dialogRef = inject(MatDialogRef<CertificateReviewDialogComponent>);

  form: FormGroup;
  showRejectForm = false;

  constructor(@Inject(MAT_DIALOG_DATA) public data: CertificateReviewData) {
    this.form = this.fb.group({
      rejectionReason: ['', Validators.required]
    });
  }

  approve(): void {
    this.dialogRef.close({ approved: true });
  }

  reject(): void {
    if (this.form.valid) {
      this.dialogRef.close({ approved: false, reason: this.form.value.rejectionReason });
    }
  }

  cancelReject(): void {
    this.showRejectForm = false;
    this.form.reset();
  }

  isImageFile(url: string): boolean {
    const imageExtensions = ['.jpg', '.jpeg', '.png', '.gif', '.webp'];
    const extension = url.toLowerCase().substring(url.lastIndexOf('.'));
    return imageExtensions.includes(extension);
  }
}

import { Component, inject, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatDialogModule, MatDialogRef, MAT_DIALOG_DATA } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatButtonModule } from '@angular/material/button';
import { MatSlideToggleModule } from '@angular/material/slide-toggle';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { SkillService } from '../../../../../core/services/skill.service';

@Component({
  selector: 'app-skill-dialog',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    MatDialogModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatButtonModule,
    MatSlideToggleModule,
    MatProgressSpinnerModule
  ],
  templateUrl: './skill-dialog.component.html',
  styleUrls: ['./skill-dialog.component.scss']
})
export class SkillDialogComponent implements OnInit {
  private fb = inject(FormBuilder);
  private dialogRef = inject(MatDialogRef<SkillDialogComponent>);
  private skillService = inject(SkillService);
  public data: { id?: number; name?: string; category?: string; description?: string; icon?: string; isActive?: boolean } = inject(MAT_DIALOG_DATA);

  form!: FormGroup;
  isLoading = false;
  categories: string[] = [];

  ngOnInit(): void {
    this.form = this.fb.group({
      name: [this.data.name || '', [Validators.required, Validators.maxLength(100)]],
      category: [this.data.category || '', [Validators.required, Validators.maxLength(50)]],
      icon: [this.data.icon || ''],
      description: [this.data.description || '', Validators.maxLength(500)],
      isActive: [this.data.isActive !== undefined ? this.data.isActive : true]
    });

    this.loadCategories();
  }

  loadCategories(): void {
    this.skillService.getAllCategories().subscribe({
      next: (response) => {
        if (response.success && response.data) {
          this.categories = response.data;
        }
      }
    });
  }

  onSubmit(): void {
    if (this.form.valid) {
      this.isLoading = true;
      const result = { ...this.form.value };
      this.dialogRef.close(result);
    }
  }

  onCancel(): void {
    this.dialogRef.close();
  }
}

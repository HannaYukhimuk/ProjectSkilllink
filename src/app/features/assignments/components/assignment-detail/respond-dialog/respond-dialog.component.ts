import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';

@Component({
  selector: 'app-respond-dialog',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, MatDialogModule, MatFormFieldModule, MatInputModule, MatButtonModule],
  templateUrl: './respond-dialog.component.html',
  styleUrls: ['./respond-dialog.component.scss']
})
export class RespondDialogComponent {
  private fb = inject(FormBuilder);
  private dialogRef = inject(MatDialogRef<RespondDialogComponent>);

  form: FormGroup;

  constructor() {
    this.form = this.fb.group({
      message: ['', Validators.required]
    });
  }

  onSubmit(): void {
    if (this.form.valid) {
      this.dialogRef.close(this.form.value.message);
    }
  }

  onCancel(): void {
    this.dialogRef.close();
  }
}

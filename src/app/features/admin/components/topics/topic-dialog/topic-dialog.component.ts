import { Component, inject, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatDialogModule, MatDialogRef, MAT_DIALOG_DATA } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatButtonModule } from '@angular/material/button';
import {Topic} from '../../../../../core/models/topic.model';
import {TopicService} from '../../../../../core/services/topic.service';

@Component({
  selector: 'app-topic-dialog',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    MatDialogModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatButtonModule
  ],
  templateUrl: './topic-dialog.component.html',
  styleUrls: ['./topic-dialog.component.scss']
})
export class TopicDialogComponent implements OnInit {
  private fb = inject(FormBuilder);
  private dialogRef = inject(MatDialogRef<TopicDialogComponent>);
  private topicService = inject(TopicService);
  public data: {
    id?: number;
    name?: string;
    description?: string;
    parentTopicId?: number
  } = inject(MAT_DIALOG_DATA);

  form!: FormGroup;
  parentTopics: Topic[] = [];

  ngOnInit(): void {
    this.form = this.fb.group({
      name: [this.data.name || '', [
        Validators.required,
        Validators.maxLength(100)
      ]],
      description: [this.data.description || '', [
        Validators.maxLength(500)
      ]],
      parentTopicId: [this.data.parentTopicId || null]
    });

    this.loadParentTopics();
  }

  loadParentTopics(): void {
    this.topicService.getAllTopics().subscribe({
      next: (response) => {
        if (response.success && response.data) {
          this.parentTopics = response.data.filter(t => t.id !== this.data.id);
        }
      }
    });
  }

  onSubmit(): void {
    if (this.form.valid) {
      this.dialogRef.close(this.form.value);
    }
  }

  onCancel(): void {
    this.dialogRef.close();
  }
}

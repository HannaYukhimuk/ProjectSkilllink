import { Component, inject, OnInit, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatDialogModule, MatDialogRef, MAT_DIALOG_DATA } from '@angular/material/dialog';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MatNativeDateModule } from '@angular/material/core';
import { SkillService, Skill } from '../../../../../core/services/skill.service';
import { TopicService, Topic } from '../../../../../core/services/topic.service';

@Component({
  selector: 'app-edit-assignment-dialog',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    MatDialogModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatButtonModule,
    MatDatepickerModule,
    MatNativeDateModule
  ],
  templateUrl: './edit-assignment-dialog.component.html',
  styleUrls: ['./edit-assignment-dialog.component.scss']
})
export class EditAssignmentDialogComponent implements OnInit {
  private fb = inject(FormBuilder);
  private dialogRef = inject(MatDialogRef<EditAssignmentDialogComponent>);
  private skillService = inject(SkillService);
  private topicService = inject(TopicService);
  private cdr = inject(ChangeDetectorRef);
  public data: any = inject(MAT_DIALOG_DATA);

  form!: FormGroup;
  skills: Skill[] = [];
  topics: Topic[] = [];

  ngOnInit(): void {
    this.form = this.fb.group({
      title: [this.data.title || '', Validators.required],
      description: [this.data.description || '', Validators.required],
      budget: [this.data.budget || 0, [Validators.required, Validators.min(1)]],
      deadline: [this.data.deadline ? new Date(this.data.deadline) : null, Validators.required],
      status: [this.data.status || 'Open', Validators.required],
      executorId: [this.data.executorId || ''],
      skillIds: [this.data.skillIds || []],
      hashtagIds: [this.data.hashtagIds || []]
    });

    this.loadSkills();
    this.loadTopics();
  }

  loadSkills(): void {
    this.skillService.getSkills({ page: 1, pageSize: 100, sortBy: 'name', sortDescending: false }).subscribe({
      next: (response) => {
        if (response.success && response.data) {
          this.skills = response.data.items;
        }
      }
    });
  }

  loadTopics(): void {
    this.topicService.getAllTopics().subscribe({
      next: (response) => {
        if (response.success && response.data) {
          this.topics = response.data;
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

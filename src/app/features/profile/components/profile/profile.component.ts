import { Component, inject, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { AuthService } from '../../../../core/services/auth.service';
import { User, UserProfile } from '../../../../core/models/user.model';
import { MatCardModule } from '@angular/material/card';
import { MatTabsModule } from '@angular/material/tabs';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatChipsModule } from '@angular/material/chips';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { FormsModule } from '@angular/forms';

@Component({
  selector: 'app-profile',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    MatCardModule,
    MatTabsModule,
    MatFormFieldModule,
    MatInputModule,
    MatButtonModule,
    MatIconModule,
    MatChipsModule,
    MatProgressSpinnerModule,
    MatSnackBarModule,
    FormsModule
  ],
  templateUrl: './profile.component.html',
  styleUrls: ['./profile.component.scss']
})
export class ProfileComponent implements OnInit {
  private fb = inject(FormBuilder);
  private authService = inject(AuthService);
  private snackBar = inject(MatSnackBar);

  user: User | null = null;
  profile: UserProfile | null = null;
  editProfile = false;
  showAddSkill = false;
  newSkill = '';

  profileForm: FormGroup;

  constructor() {
    this.profileForm = this.fb.group({
      fullName: [''],
      bio: [''],
      contactInfo: ['']
    });
  }

  ngOnInit(): void {
    this.user = this.authService.getCurrentUser();
    this.loadProfile();
  }

  loadProfile(): void {
    // Здесь будет API запрос для получения профиля
    this.profile = {
      fullName: '',
      bio: '',
      contactInfo: '',
      rating: 0,
      completedTasksCount: 0
    };

    this.profileForm.patchValue({
      fullName: this.profile.fullName,
      bio: this.profile.bio,
      contactInfo: this.profile.contactInfo
    });
  }

  updateProfile(): void {
    if (this.profileForm.valid) {
      // Здесь будет API запрос для обновления профиля
      this.snackBar.open('Профиль обновлен', 'Закрыть', { duration: 3000 });
      this.editProfile = false;
    }
  }

  cancelEdit(): void {
    this.editProfile = false;
    this.loadProfile();
  }

  addSkill(): void {
    if (this.newSkill.trim()) {
      // Здесь будет API запрос для добавления навыка
      this.user?.skills.push(this.newSkill);
      this.newSkill = '';
      this.showAddSkill = false;
      this.snackBar.open('Навык добавлен', 'Закрыть', { duration: 3000 });
    }
  }

  removeSkill(skill: string): void {
    const index = this.user?.skills.indexOf(skill);
    if (index !== undefined && index > -1) {
      this.user?.skills.splice(index, 1);
      this.snackBar.open('Навык удален', 'Закрыть', { duration: 3000 });
    }
  }
}

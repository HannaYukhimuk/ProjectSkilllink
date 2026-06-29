import { Component, inject, OnInit, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { TopicService } from '../../../../core/services/topic.service';
import { Topic, CreateTopicRequest, UpdateTopicRequest } from '../../../../core/models/topic.model';
import { MatCardModule } from '@angular/material/card';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatDialog, MatDialogModule } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatDividerModule } from '@angular/material/divider';
import { TopicDialogComponent } from './topic-dialog/topic-dialog.component';
import { ConfirmDialogComponent } from './confirm-dialog/confirm-dialog.component';
import { debounceTime, distinctUntilChanged, Subject } from 'rxjs';

export interface TopicUsageStat {
  topicId: number;
  topicName: string;
  usageCount: number;
  percentage: number;
}

@Component({
  selector: 'app-topics',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    FormsModule,
    MatCardModule,
    MatButtonModule,
    MatIconModule,
    MatDialogModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatSnackBarModule,
    MatProgressSpinnerModule,
    MatTooltipModule,
    MatProgressBarModule,
    MatDividerModule
  ],
  templateUrl: './topics.component.html',
  styleUrls: ['./topics.component.scss']
})
export class TopicsComponent implements OnInit {
  private topicService = inject(TopicService);
  private dialog = inject(MatDialog);
  private snackBar = inject(MatSnackBar);
  private cdr = inject(ChangeDetectorRef);

  topics: Topic[] = [];
  filteredTopics: Topic[] = [];
  displayedTopics: Topic[] = [];

  isLoading = true;
  isSearching = false;
  searchTerm = '';
  private searchSubject = new Subject<string>();

  popularTopics: TopicUsageStat[] = [];
  unpopularTopics: TopicUsageStat[] = [];
  totalTopics = 0;
  totalUsage = 0;
  averagePopularity = 0;

  ngOnInit(): void {
    this.loadTopics();
    this.setupSearch();
  }

  setupSearch(): void {
    this.searchSubject.pipe(
      debounceTime(300),
      distinctUntilChanged()
    ).subscribe(term => {
      if (term.trim()) {
        this.performSearch(term);
      } else {
        this.resetSearch();
      }
    });
  }

  onSearchChange(): void {
    this.searchSubject.next(this.searchTerm);
  }

  performSearch(term: string): void {
    this.isSearching = true;
    this.topicService.searchTopics(term).subscribe({
      next: (response) => {
        if (response.success && response.data) {
          this.filteredTopics = response.data;
          this.displayedTopics = this.filteredTopics;
          this.cdr.detectChanges();
        } else {
          this.displayedTopics = [];
        }
      },
      error: (error) => {
        console.error('Search error:', error);
        this.displayedTopics = [];
      }
    });
  }

  resetSearch(): void {
    this.searchTerm = '';
    this.isSearching = false;
    this.displayedTopics = this.topics;
    this.cdr.detectChanges();
  }

  clearSearch(): void {
    this.searchTerm = '';
    this.resetSearch();
  }

  highlightSearchTerm(text: string): string {
    if (!this.searchTerm || !text) return text;

    const regex = new RegExp(`(${this.escapeRegex(this.searchTerm)})`, 'gi');
    return text.replace(regex, `<span class="highlight">$1</span>`);
  }

  escapeRegex(str: string): string {
    return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  }

  loadTopics(): void {
    this.isLoading = true;
    this.cdr.detectChanges();

    this.topicService.getAllTopics().subscribe({
      next: (response) => {
        if (response.success && response.data) {
          this.topics = response.data;
          this.displayedTopics = this.topics;
          this.loadStatistics();
        } else {
          console.error('API returned error:', response.error);
          this.snackBar.open(response.error || 'Ошибка при загрузке тем', 'Закрыть', { duration: 3000 });
        }
        this.isLoading = false;
        this.cdr.detectChanges();
      },
      error: (error) => {
        console.error('Error loading topics:', error);
        this.snackBar.open('Ошибка при загрузке тем', 'Закрыть', { duration: 3000 });
        this.isLoading = false;
        this.cdr.detectChanges();
      }
    });
  }

  loadStatistics(): void {
    this.topicService.getTopicsStatistics().subscribe({
      next: (response) => {
        if (response.success && response.data) {
          this.popularTopics = response.data.popularTopics;
          this.unpopularTopics = response.data.unpopularTopics;
          this.totalTopics = response.data.totalTopics;
          this.totalUsage = response.data.totalUsage;
          this.averagePopularity = response.data.averagePopularity;
          this.cdr.detectChanges();
        }
      },
      error: (error) => {
        console.error('Error loading statistics:', error);
        this.cdr.detectChanges();
      }
    });
  }

  createTopic(): void {
    const dialogRef = this.dialog.open(TopicDialogComponent, {
      width: '500px',
      data: { id: null, name: '', parentTopicId: null }
    });

    dialogRef.afterClosed().subscribe(result => {
      if (result) {
        const request: CreateTopicRequest = {
          name: result.name,
          description: result.description || undefined,
          parentTopicId: result.parentTopicId || undefined
        };

        this.topicService.createTopic(request).subscribe({
          next: (response) => {
            if (response.success) {
              this.snackBar.open('Тема успешно создана', 'Закрыть', { duration: 3000 });
              this.loadTopics();
            } else {
              this.snackBar.open(response.error || 'Ошибка при создании темы', 'Закрыть', { duration: 3000 });
            }
          },
          error: (error) => {
            console.error('Error creating topic:', error);
            this.snackBar.open(error.error?.error || 'Ошибка при создании темы', 'Закрыть', { duration: 3000 });
          }
        });
      }
    });
  }

  editTopic(topic: Topic): void {
    const dialogRef = this.dialog.open(TopicDialogComponent, {
      width: '500px',
      data: {
        id: topic.id,
        name: topic.name,
        description: topic.description,
        parentTopicId: topic.parentTopicId
      }
    });

    dialogRef.afterClosed().subscribe(result => {
      if (result) {
        const request: UpdateTopicRequest = {
          name: result.name,
          description: result.description || undefined,
          parentTopicId: result.parentTopicId || undefined
        };

        this.topicService.updateTopic(topic.id, request).subscribe({
          next: (response) => {
            if (response.success) {
              this.snackBar.open('Тема успешно обновлена', 'Закрыть', { duration: 3000 });
              this.loadTopics();
            } else {
              this.snackBar.open(response.error || 'Ошибка при обновлении темы', 'Закрыть', { duration: 3000 });
            }
          },
          error: (error) => {
            console.error('Error updating topic:', error);
            this.snackBar.open(error.error?.error || 'Ошибка при обновлении темы', 'Закрыть', { duration: 3000 });
          }
        });
      }
    });
  }

  deleteTopic(topic: Topic): void {
    const confirmDialog = this.dialog.open(ConfirmDialogComponent, {
      width: '400px',
      data: {
        title: 'Удаление темы',
        message: `Вы уверены, что хотите удалить тему "${topic.name}"?`,
        warning: topic.subTopics && topic.subTopics.length > 0 ? 'Внимание: у этой темы есть подтемы. Удалите их сначала.' : ''
      }
    });

    confirmDialog.afterClosed().subscribe(result => {
      if (result && (!topic.subTopics || topic.subTopics.length === 0)) {
        this.topicService.deleteTopic(topic.id).subscribe({
          next: (response) => {
            if (response.success) {
              this.snackBar.open('Тема успешно удалена', 'Закрыть', { duration: 3000 });
              this.loadTopics();
            } else {
              this.snackBar.open(response.error || 'Ошибка при удалении темы', 'Закрыть', { duration: 3000 });
            }
          },
          error: (error) => {
            console.error('Error deleting topic:', error);
            this.snackBar.open(error.error?.error || 'Ошибка при удалении темы', 'Закрыть', { duration: 3000 });
          }
        });
      } else if (result && topic.subTopics && topic.subTopics.length > 0) {
        this.snackBar.open('Сначала удалите все подтемы', 'Закрыть', { duration: 3000 });
      }
    });
  }

  declensionAssignments(count: number): string {
    if (count === 0) return 'заданий';
    const lastDigit = count % 10;
    const lastTwoDigits = count % 100;

    if (lastTwoDigits >= 11 && lastTwoDigits <= 14) return 'заданий';
    if (lastDigit === 1) return 'задание';
    if (lastDigit >= 2 && lastDigit <= 4) return 'задания';
    return 'заданий';
  }
}

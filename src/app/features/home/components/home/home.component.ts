import { Component, OnInit, Inject, PLATFORM_ID, inject, ChangeDetectorRef, OnDestroy } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatCardModule } from '@angular/material/card';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { HttpClient } from '@angular/common/http';
import { Subscription } from 'rxjs';
import {TranslatePipe} from '../../../../shared/pipes/translate.pipe';
import {environment} from '../../../../../environments/environment';

interface RealReview {
  id: string;
  authorLogin: string;
  grade: number;
  comment: string;
  pros?: string;
  createdAt: Date;
}

interface RealCategory {
  id: number;
  name: string;
  icon: string;
  description: string;
  color: string;
  assignmentsCount: number;
}

@Component({
  selector: 'app-home',
  standalone: true,
  imports: [
    CommonModule,
    RouterLink,
    MatButtonModule,
    MatIconModule,
    MatCardModule,
    MatProgressSpinnerModule,
    TranslatePipe
  ],
  templateUrl: './home.component.html',
  styleUrls: ['./home.component.scss']
})
export class HomeComponent implements OnInit, OnDestroy {
  private http = inject(HttpClient);
  private cdr = inject(ChangeDetectorRef);
  private isBrowser: boolean;

  private readonly API_URL = environment.apiUrl;

  // Реальные данные с бэкенда
  stats = {
    totalUsers: 0,
    activeAssignments: 0,
    completedAssignments: 0,
    isLoading: true
  };

  reviews: RealReview[] = [];
  reviewsLoading = true;

  categories: RealCategory[] = [];
  categoriesLoading = true;

  steps = [
    {
      icon: 'assignment',
      title: 'Создайте задание',
      description: 'Опишите свою задачу, укажите бюджет, сроки и требуемые навыки'
    },
    {
      icon: 'people',
      title: 'Получите отклики',
      description: 'Система автоматически найдёт подходящих исполнителей'
    },
    {
      icon: 'verified',
      title: 'Выберите лучшего',
      description: 'Изучите профили, рейтинг и историю выполненных работ'
    },
    {
      icon: 'paid',
      title: 'Получите результат',
      description: 'Оплатите работу только после успешного выполнения'
    }
  ];

  advantages = [
    {
      icon: 'psychology',
      title: 'Приоритет навыков',
      description: 'Начинающие специалисты получают задания на основе компетенций, а не накопленного рейтинга'
    },
    {
      icon: 'search',
      title: 'Задача ищет исполнителя',
      description: 'Интеллектуальный подбор: вы получаете только релевантные предложения'
    },
    {
      icon: 'verified',
      title: 'Подтверждённые сертификаты',
      description: 'Заказчики могут требовать наличие верифицированных сертификатов'
    },
    {
      icon: 'paid',
      title: 'Прозрачная комиссия',
      description: 'Фиксированная комиссия 15%, без скрытых платежей'
    }
  ];

  private subscriptions: Subscription[] = [];

  constructor(@Inject(PLATFORM_ID) private platformId: Object) {
    this.isBrowser = isPlatformBrowser(this.platformId);
  }

  ngOnInit(): void {
    if (this.isBrowser) {
      this.loadRealStats();
      this.loadRealReviews();
      this.loadRealCategories();
    } else {
      this.stats.isLoading = false;
      this.reviewsLoading = false;
      this.categoriesLoading = false;
    }
  }

  ngOnDestroy(): void {
    this.subscriptions.forEach(sub => sub.unsubscribe());
  }

  private loadRealStats(): void {
    this.subscriptions.push(
      this.http.get<any>(`${this.API_URL}/Users/statistics`).subscribe({
        next: (response) => {
          if (response?.success && response.data) {
            this.stats.totalUsers = response.data.total || 0;
          }
        },
        error: (err) => console.error('Error loading user stats:', err)
      }),

      this.http.get<any>(`${this.API_URL}/Assignments?page=1&pageSize=1`).subscribe({
        next: (response) => {
          if (response?.success && response.data) {
            // Количество активных заданий (статус Open)
            this.stats.activeAssignments = response.data.totalCount || 0;
          }
        },
        error: (err) => console.error('Error loading assignments stats:', err)
      }),

      this.http.get<any>(`${this.API_URL}/Assignments?status=Completed&page=1&pageSize=1`).subscribe({
        next: (response) => {
          if (response?.success && response.data) {
            this.stats.completedAssignments = response.data.totalCount || 0;
          }
          this.stats.isLoading = false;
          this.cdr.detectChanges();
        },
        error: (err) => {
          console.error('Error loading completed assignments:', err);
          this.stats.isLoading = false;
          this.cdr.detectChanges();
        }
      })
    );
  }

  private loadRealReviews(): void {
    // Загружаем одобренные отзывы о платформе
    this.subscriptions.push(
      this.http.get<any>(`${this.API_URL}/AppReviews`).subscribe({
        next: (response) => {
          if (response?.success && response.data?.approved) {
            // Берём последние 3 одобренных отзыва
            this.reviews = response.data.approved.slice(0, 3).map((review: any) => ({
              id: review.id,
              authorLogin: review.authorLogin,
              grade: review.grade,
              comment: review.comment,
              pros: review.pros,
              createdAt: new Date(review.createdAt)
            }));
          }
          this.reviewsLoading = false;
          this.cdr.detectChanges();
        },
        error: (err) => {
          console.error('Error loading reviews:', err);
          this.reviewsLoading = false;
          this.cdr.detectChanges();
        }
      })
    );
  }

  private loadRealCategories(): void {
    // Загружаем реальные темы (категории) из бэкенда
    this.subscriptions.push(
      this.http.get<any>(`${this.API_URL}/Topics`).subscribe({
        next: (response) => {
          if (response?.success && response.data) {
            // Берём первые 6 корневых тем
            const rootTopics = response.data.filter((t: any) => !t.parentTopicId).slice(0, 6);

            const colorPalette = [
              '#667eea', '#764ba2', '#f093fb', '#4facfe', '#43e97b', '#fa709a'
            ];

            const iconMap: Record<string, string> = {
              'Программирование': 'code',
              'Разработка': 'computer',
              'Дизайн': 'design_services',
              'Маркетинг': 'campaign',
              'Бизнес': 'business_center',
              'Образование': 'school'
            };

            const descriptionMap: Record<string, string> = {
              'Программирование': 'Веб-разработка, мобильные приложения, десктоп решения',
              'Разработка': 'Веб-разработка, мобильные приложения, десктоп решения',
              'Дизайн': 'Графический дизайн, UI/UX, анимация и 3D моделирование',
              'Маркетинг': 'SMM, SEO, контекстная реклама, email маркетинг',
              'Бизнес': 'Консалтинг, бухгалтерия, юридические услуги',
              'Образование': 'Репетиторство, онлайн курсы, тренинги'
            };

            this.categories = rootTopics.map((topic: any, index: number) => ({
              id: topic.id,
              name: topic.name,
              icon: iconMap[topic.name] || 'category',
              description: descriptionMap[topic.name] || topic.description || 'Профессиональные услуги в этой области',
              color: colorPalette[index % colorPalette.length],
              assignmentsCount: 0
            }));
          }
          this.categoriesLoading = false;
          this.cdr.detectChanges();
        },
        error: (err) => {
          console.error('Error loading categories:', err);
          // Фолбэк: показываем базовые категории из системы навыков
          this.loadFallbackCategories();
          this.categoriesLoading = false;
          this.cdr.detectChanges();
        }
      })
    );
  }

  private loadFallbackCategories(): void {
    // Загружаем категории навыков как запасной вариант
    this.subscriptions.push(
      this.http.get<any>(`${this.API_URL}/Skills/categories`).subscribe({
        next: (response) => {
          if (response?.success && response.data) {
            const colorPalette = ['#667eea', '#764ba2', '#f093fb', '#4facfe', '#43e97b', '#fa709a'];
            this.categories = response.data.slice(0, 6).map((cat: string, idx: number) => ({
              id: idx,
              name: cat,
              icon: this.getIconForCategory(cat),
              description: this.getDescriptionForCategory(cat),
              color: colorPalette[idx % colorPalette.length],
              assignmentsCount: 0
            }));
          }
        },
        error: () => {
          // Последний фолбэк - добавляем assignmentsCount ко всем объектам
          this.categories = [
            { id: 1, name: 'Программирование', icon: 'code', description: 'Веб-разработка, мобильные приложения, десктоп решения', color: '#667eea', assignmentsCount: 0 },
            { id: 2, name: 'Дизайн', icon: 'design_services', description: 'Графический дизайн, UI/UX, анимация', color: '#764ba2', assignmentsCount: 0 },
            { id: 3, name: 'Маркетинг', icon: 'campaign', description: 'SMM, SEO, контекстная реклама', color: '#f093fb', assignmentsCount: 0 },
            { id: 4, name: 'Контент', icon: 'article', description: 'Копирайтинг, переводы, видеомонтаж', color: '#4facfe', assignmentsCount: 0 },
            { id: 5, name: 'Бизнес', icon: 'business_center', description: 'Консалтинг, бухгалтерия, юридические услуги', color: '#43e97b', assignmentsCount: 0 },
            { id: 6, name: 'Образование', icon: 'school', description: 'Репетиторство, онлайн курсы, тренинги', color: '#fa709a', assignmentsCount: 0 }
          ];
        }
      })
    );
  }

  private getIconForCategory(category: string): string {
    const icons: Record<string, string> = {
      'Программирование': 'code',
      'Разработка': 'computer',
      'Дизайн': 'design_services',
      'Маркетинг': 'campaign',
      'Контент': 'article',
      'Бизнес': 'business_center',
      'Образование': 'school'
    };
    return icons[category] || 'category';
  }

  private getDescriptionForCategory(category: string): string {
    const descriptions: Record<string, string> = {
      'Программирование': 'Веб-разработка, мобильные приложения, десктоп решения',
      'Разработка': 'Веб-разработка, мобильные приложения, десктоп решения',
      'Дизайн': 'Графический дизайн, UI/UX, анимация и 3D моделирование',
      'Маркетинг': 'SMM, SEO, контекстная реклама, email маркетинг',
      'Контент': 'Копирайтинг, переводы, видеомонтаж, озвучка',
      'Бизнес': 'Консалтинг, бухгалтерия, юридические услуги',
      'Образование': 'Репетиторство, онлайн курсы, тренинги'
    };
    return descriptions[category] || 'Профессиональные услуги в этой области';
  }

  scrollToSection(sectionId: string): void {
    if (!this.isBrowser) return;
    const element = document.getElementById(sectionId);
    if (element) {
      element.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }

  formatNumber(num: number): string {
    if (num >= 1000) {
      return (num / 1000).toFixed(1) + 'K';
    }
    return num.toString();
  }

  getRatingStars(rating: number): string[] {
    const stars: string[] = [];
    const fullStars = Math.floor(rating);
    const hasHalfStar = rating % 1 >= 0.5;

    for (let i = 0; i < fullStars; i++) stars.push('star');
    if (hasHalfStar) stars.push('star_half');
    while (stars.length < 5) stars.push('star_border');

    return stars;
  }
}

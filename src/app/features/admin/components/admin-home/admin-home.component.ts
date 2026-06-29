import { Component, inject, OnInit, OnDestroy, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { Subscription } from 'rxjs';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { MatGridListModule } from '@angular/material/grid-list';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { TranslatePipe } from '../../../../shared/pipes/translate.pipe';
import { TopicService } from '../../../../core/services/topic.service';
import { UserService } from '../../../../core/services/user.service';
import { SkillService } from '../../../../core/services/skill.service';
import { AssignmentService, AssignmentFilterRequest } from '../../../../core/services/assignment.service';

@Component({
  selector: 'app-admin-home',
  standalone: true,
  imports: [
    CommonModule,
    RouterLink,
    MatCardModule,
    MatIconModule,
    MatGridListModule,
    MatProgressSpinnerModule,
    TranslatePipe
  ],
  templateUrl: './admin-home.component.html',
  styleUrls: ['./admin-home.component.scss']
})
export class AdminHomeComponent implements OnInit, OnDestroy {
  private topicService = inject(TopicService);
  private userService = inject(UserService);
  private skillService = inject(SkillService);
  private assignmentService = inject(AssignmentService);
  private cdr = inject(ChangeDetectorRef);

  isLoading = true;

  stats = [
    { icon: 'category', value: '0', label: 'admin.total_topics', color: '#667eea', link: '/admin/topics', apiValue: 0 },
    { icon: 'people', value: '0', label: 'admin.total_users', color: '#4caf50', link: '/admin/users', apiValue: 0 },
    { icon: 'psychology', value: '0', label: 'admin.total_skills', color: '#ff9800', link: '/admin/skills', apiValue: 0 },
    { icon: 'work', value: '0', label: 'admin.total_assignments', color: '#f44336', link: '/admin/assignments', apiValue: 0 }
  ];

  private subscriptions: Subscription[] = [];

  ngOnInit(): void {
    this.loadRealStats();
  }

  ngOnDestroy(): void {
    this.subscriptions.forEach(sub => sub.unsubscribe());
  }

  private loadRealStats(): void {
    let completedRequests = 0;
    const totalRequests = 4;

    const checkComplete = () => {
      completedRequests++;
      if (completedRequests === totalRequests) {
        this.isLoading = false;
        this.cdr.detectChanges();
      }
    };

    this.subscriptions.push(
      this.topicService.getAllTopics().subscribe({
        next: (response) => {
          if (response.success && response.data) {
            const topicsCount = this.countAllTopics(response.data);
            this.stats[0].value = this.formatNumber(topicsCount);
            this.stats[0].apiValue = topicsCount;
          } else {
            this.topicService.getRootTopics().subscribe({
              next: (rootResp) => {
                if (rootResp.success && rootResp.data) {
                  this.stats[0].value = this.formatNumber(rootResp.data.length);
                }
                checkComplete();
              },
              error: () => {
                checkComplete();
              }
            });
            return;
          }
          checkComplete();
        },
        error: () => {
          this.topicService.getRootTopics().subscribe({
            next: (rootResp) => {
              if (rootResp.success && rootResp.data) {
                this.stats[0].value = this.formatNumber(rootResp.data.length);
              }
              checkComplete();
            },
            error: () => {
              checkComplete();
            }
          });
        }
      })
    );

    this.subscriptions.push(
      this.userService.getUsers({
        page: 1,
        pageSize: 1,
        sortBy: 'createdAt',
        sortDescending: true
      }).subscribe({
        next: (response) => {
          if (response.success && response.data) {
            const total = response.data.totalCount || 0;
            this.stats[1].value = this.formatNumber(total);
            this.stats[1].apiValue = total;
          } else {
            this.userService.getStatistics().subscribe({
              next: (statsResp) => {
                if (statsResp.success && statsResp.data) {
                  const total = (statsResp.data as any).total ||
                    (statsResp.data as any).totalUsers ||
                    (statsResp.data as any).usersCount || 0;
                  this.stats[1].value = this.formatNumber(total);
                }
                checkComplete();
              },
              error: () => {
                checkComplete();
              }
            });
            return;
          }
          checkComplete();
        },
        error: () => {
          this.userService.getStatistics().subscribe({
            next: (statsResp) => {
              if (statsResp.success && statsResp.data) {
                const total = (statsResp.data as any).total ||
                  (statsResp.data as any).totalUsers ||
                  (statsResp.data as any).usersCount || 0;
                this.stats[1].value = this.formatNumber(total);
              }
              checkComplete();
            },
            error: () => {
              checkComplete();
            }
          });
        }
      })
    );

    this.subscriptions.push(
      this.skillService.getSkills({ page: 1, pageSize: 1, sortBy: 'name', sortDescending: false }).subscribe({
        next: (response) => {
          if (response.success && response.data) {
            const total = response.data.totalCount || 0;
            this.stats[2].value = this.formatNumber(total);
            this.stats[2].apiValue = total;
          }
          checkComplete();
        },
        error: () => {
          checkComplete();
        }
      })
    );

    this.subscriptions.push(
      this.assignmentService.getAssignments({
        page: 1,
        pageSize: 1,
        sortBy: 'createdAt',
        sortDescending: true,
        requiredVerifiedSkillIds: [],
        requiredCertificateIds: []
      }).subscribe({
        next: (response) => {
          if (response.success && response.data) {
            const total = response.data.totalCount || 0;
            this.stats[3].value = this.formatNumber(total);
            this.stats[3].apiValue = total;
          }
          checkComplete();
        },
        error: () => {
          checkComplete();
        }
      })
    );
  }

  private countAllTopics(topics: any[]): number {
    let count = topics.length;
    for (const topic of topics) {
      if (topic.subTopics && topic.subTopics.length > 0) {
        count += this.countAllTopics(topic.subTopics);
      }
    }
    return count;
  }

  private formatNumber(num: number): string {
    if (num >= 1000000) {
      return (num / 1000000).toFixed(1) + 'M';
    }
    if (num >= 1000) {
      return (num / 1000).toFixed(1) + 'K';
    }
    return num.toString();
  }
}

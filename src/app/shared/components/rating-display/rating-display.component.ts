import { Component, Input } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MatIconModule } from '@angular/material/icon';
import { MatTooltipModule } from '@angular/material/tooltip';
import { TranslatePipe } from '../../pipes/translate.pipe';

@Component({
  selector: 'app-rating-display',
  standalone: true,
  imports: [CommonModule, MatIconModule, MatTooltipModule, TranslatePipe],
  templateUrl: './rating-display.component.html',
  styleUrls: ['./rating-display.component.scss']
})
export class RatingDisplayComponent {
  @Input() rating: number = 0;
  @Input() totalReviews: number = 0;
  @Input() showValue: boolean = true;
  @Input() showCount: boolean = true;
  @Input() size: 'small' | 'medium' | 'large' = 'medium';

  get fullStars(): number[] {
    return Array(Math.floor(this.rating));
  }

  get hasHalfStar(): boolean {
    return this.rating % 1 >= 0.5;
  }

  get emptyStars(): number[] {
    return Array(5 - Math.ceil(this.rating));
  }

  getReviewsDeclension(): string {
    const count = this.totalReviews;
    if (count === 1) return 'rating.one_review';
    if (count >= 2 && count <= 4) return 'rating.few_reviews';
    return 'rating.many_reviews';
  }
}

import { Pipe, PipeTransform, inject, OnDestroy } from '@angular/core';
import { LanguageService } from '../../core/services/language.service';
import { Subscription } from 'rxjs';

@Pipe({
  name: 'translate',
  pure: false
})
export class TranslatePipe implements PipeTransform, OnDestroy {
  private languageService = inject(LanguageService);
  private subscription: Subscription;
  private lastKey: string = '';
  private lastParams: (string | number)[] = [];
  private lastResult: string = '';

  constructor() {
    this.subscription = this.languageService.currentLanguage$.subscribe(() => {
      this.lastResult = this.languageService.translate(this.lastKey, ...this.lastParams);
    });
  }

  transform(key: string, ...params: (string | number)[]): string {
    this.lastKey = key;
    this.lastParams = params;
    this.lastResult = this.languageService.translate(key, ...params);
    return this.lastResult;
  }

  ngOnDestroy(): void {
    this.subscription.unsubscribe();
  }
}

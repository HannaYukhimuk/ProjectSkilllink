import { Component, inject, OnInit, ChangeDetectorRef, OnDestroy, HostListener } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink, RouterLinkActive, Router } from '@angular/router';
import { Subscription } from 'rxjs';
import { AuthService } from '../../../core/services/auth.service';
import { LanguageService } from '../../../core/services/language.service';
import { User } from '../../../core/models/user.model';
import { MatToolbarModule } from '@angular/material/toolbar';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatMenuModule } from '@angular/material/menu';
import { MatBadgeModule } from '@angular/material/badge';
import { MatDividerModule } from '@angular/material/divider';
import { NotificationsComponent } from '../notifications/notifications.component';
import { LanguageSwitcherComponent } from '../../../shared/components/language-switcher/language-switcher.component';
import { TranslatePipe } from '../../../shared/pipes/translate.pipe';

@Component({
  selector: 'app-header',
  standalone: true,
  imports: [
    CommonModule,
    RouterLink,
    RouterLinkActive,
    MatToolbarModule,
    MatButtonModule,
    MatIconModule,
    MatMenuModule,
    MatBadgeModule,
    MatDividerModule,
    NotificationsComponent,
    LanguageSwitcherComponent,
    TranslatePipe
  ],
  templateUrl: './header.component.html',
  styleUrls: ['./header.component.scss']
})
export class HeaderComponent implements OnInit, OnDestroy {
  private authService = inject(AuthService);
  private router = inject(Router);
  private languageService = inject(LanguageService);
  private cdr = inject(ChangeDetectorRef);

  isAuthenticated = false;
  currentUser: User | null = null;
  isAdmin = false;
  isCustomer = false;
  isUser = false;
  isMobile = false;
  isMobileMenuOpen = false;
  isLongLogin = false;

  private authSubscription?: Subscription;
  private userSubscription?: Subscription;

  ngOnInit(): void {
    this.checkScreenSize();

    this.authSubscription = this.authService.isAuthenticated$.subscribe(auth => {
      this.isAuthenticated = auth;
      this.cdr.detectChanges();
    });

    this.userSubscription = this.authService.currentUser$.subscribe(user => {
      this.currentUser = user;
      this.isAdmin = user?.role === 'Admin';
      this.isCustomer = user?.role === 'Customer';
      this.isUser = user?.role === 'User';
      this.isLongLogin = (user?.login?.length || 0) > 12;
      this.cdr.detectChanges();
    });
  }

  ngOnDestroy(): void {
    this.authSubscription?.unsubscribe();
    this.userSubscription?.unsubscribe();
  }

  @HostListener('window:resize')
  checkScreenSize(): void {
    this.isMobile = window.innerWidth <= 768;
    if (!this.isMobile) {
      this.isMobileMenuOpen = false;
      document.body.style.overflow = '';
    }
  }

  toggleMobileMenu(): void {
    this.isMobileMenuOpen = !this.isMobileMenuOpen;
    if (this.isMobileMenuOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
  }

  closeMobileMenu(): void {
    this.isMobileMenuOpen = false;
    document.body.style.overflow = '';
  }

  getShortLogin(): string {
    if (!this.currentUser?.login) return '';
    const login = this.currentUser.login;
    if (login.length <= 12) return login;
    return login.substring(0, 10) + '...';
  }

  getUserRoleText(): string {
    if (this.isAdmin) return 'Администратор';
    if (this.isCustomer) return 'Заказчик';
    if (this.isUser) return 'Исполнитель';
    return 'Пользователь';
  }

  logout(): void {
    this.closeMobileMenu();
    this.authService.logout();
  }
}

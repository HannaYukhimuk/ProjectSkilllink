// 📁 src/app/features/chat/components/chat-list/chat-list.component.ts

import { Component, inject, OnInit, ChangeDetectionStrategy, ChangeDetectorRef, Output, EventEmitter } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink, RouterLinkActive, ActivatedRoute } from '@angular/router';
import { MatListModule } from '@angular/material/list';
import { MatIconModule } from '@angular/material/icon';
import { MatBadgeModule } from '@angular/material/badge';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { ChatService } from '../../../../core/services/chat.service';
import { ChatRoom } from '../../../../core/models/chat.model';
import { AuthService } from '../../../../core/services/auth.service';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { FormsModule } from '@angular/forms';
import {TranslatePipe} from '../../../../shared/pipes/translate.pipe';

@Component({
  selector: 'app-chat-list',
  standalone: true,
  imports: [
    CommonModule,
    RouterLink,
    RouterLinkActive,
    MatListModule,
    MatIconModule,
    MatBadgeModule,
    MatProgressSpinnerModule,
    MatFormFieldModule,
    MatInputModule,
    FormsModule,
    TranslatePipe
  ],
  templateUrl: './chat-list.component.html',
  styleUrls: ['./chat-list.component.scss']
})
export class ChatListComponent implements OnInit {
  private chatService = inject(ChatService);
  private cdr = inject(ChangeDetectorRef);

  @Output() chatSelected = new EventEmitter<void>();

  chatRooms: ChatRoom[] = [];
  filteredChatRooms: ChatRoom[] = [];
  searchTerm: string = '';
  isLoading = true;

  ngOnInit(): void {
    this.loadChatRooms();
  }

  loadChatRooms(): void {
    this.isLoading = true;
    this.cdr.detectChanges();

    this.chatService.getMyChatRooms().subscribe({
      next: (response) => {
        console.log('Chat rooms response:', response);
        if (response.success && response.data) {
          this.chatRooms = response.data;
          this.filteredChatRooms = [...this.chatRooms];
          console.log(`Loaded ${this.chatRooms.length} chat rooms`);

          // Выводим детали для отладки
          this.chatRooms.forEach(room => {
            console.log(`  - Задание: ${room.assignmentTitle}, Собеседник: ${room.otherUserLogin}, Непрочитанных: ${room.unreadCount}`);
          });
        } else {
          this.chatRooms = [];
          this.filteredChatRooms = [];
          console.log('No chat rooms found or API error:', response.error);
        }
        this.isLoading = false;
        this.cdr.detectChanges();
      },
      error: (error) => {
        console.error('Error loading chat rooms:', error);
        this.chatRooms = [];
        this.filteredChatRooms = [];
        this.isLoading = false;
        this.cdr.detectChanges();
      }
    });
  }

  filterChats(): void {
    if (!this.searchTerm.trim()) {
      this.filteredChatRooms = [...this.chatRooms];
      return;
    }

    const term = this.searchTerm.toLowerCase();
    this.filteredChatRooms = this.chatRooms.filter(room =>
      (room.assignmentTitle && room.assignmentTitle.toLowerCase().includes(term)) ||
      (room.otherUserLogin && room.otherUserLogin.toLowerCase().includes(term)) ||
      (room.lastMessage && room.lastMessage.toLowerCase().includes(term))
    );
  }

  clearSearch(): void {
    this.searchTerm = '';
    this.filterChats();
  }

  highlightSearchTerm(text: string): string {
    if (!this.searchTerm.trim() || !text) return text;

    const regex = new RegExp(`(${this.escapeRegex(this.searchTerm)})`, 'gi');
    return text.replace(regex, `<span class="highlight">$1</span>`);
  }

  escapeRegex(str: string): string {
    return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  }

  formatDate(date: Date): string {
    const now = new Date();
    const msgDate = new Date(date);
    const diff = now.getTime() - msgDate.getTime();

    if (diff < 3600000) {
      const minutes = Math.floor(diff / 60000);
      return `${minutes} мин назад`;
    }

    if (diff < 86400000) {
      const hours = Math.floor(diff / 3600000);
      return `${hours} ч назад`;
    }

    if (diff < 604800000) {
      return msgDate.toLocaleDateString('ru-RU', { weekday: 'short' });
    }

    return msgDate.toLocaleDateString('ru-RU', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric'
    });
  }

  onChatClick(): void {
    this.chatSelected.emit();
  }
}

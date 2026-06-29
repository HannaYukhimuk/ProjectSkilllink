import { Component, inject, OnInit, OnDestroy, ViewChild, ElementRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router } from '@angular/router';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { HttpClient } from '@angular/common/http';
import { MatCardModule } from '@angular/material/card';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSnackBar } from '@angular/material/snack-bar';
import { ChatSignalRService } from '../../core/services/chat-signalr.service';
import { AuthService } from '../../core/services/auth.service';
import { TranslatePipe } from '../pipes/translate.pipe';
import {environment} from '../../../environments/environment';

interface ChatMessage {
  id: string;
  content: string;
  sentAt: Date;
  senderId: string;
  senderName: string;
}

@Component({
  selector: 'app-assignment-chat',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    MatCardModule,
    MatButtonModule,
    MatIconModule,
    MatFormFieldModule,
    MatInputModule,
    MatProgressSpinnerModule,
    TranslatePipe
  ],
  templateUrl: './assignment-chat.component.html',
  styleUrls: ['./assignment-chat.component.scss']
})
export class AssignmentChatComponent implements OnInit, OnDestroy {
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private http = inject(HttpClient);
  private fb = inject(FormBuilder);
  private snackBar = inject(MatSnackBar);
  private chatSignalR = inject(ChatSignalRService);
  private authService = inject(AuthService);

  @ViewChild('messagesContainer') private messagesContainer!: ElementRef;

  assignmentId: string = '';
  assignmentTitle: string = '';
  currentUserId: string = '';
  messages: ChatMessage[] = [];
  isLoading = true;
  messageControl = this.fb.control('', Validators.required);

  ngOnInit(): void {
    const user = this.authService.getCurrentUser();
    this.currentUserId = user?.id || '';

    this.assignmentId = this.route.snapshot.paramMap.get('id') || '';
    if (this.assignmentId) {
      this.loadAssignment();
      this.loadMessages();
      this.setupSignalR();
    }
  }

  ngOnDestroy(): void {
    if (this.assignmentId) {
      this.chatSignalR.leaveAssignmentChat(this.assignmentId);
    }
  }

  loadAssignment(): void {
    this.http.get<any>(`${environment.apiUrl}/assignments/${this.assignmentId}`)
      .subscribe({
        next: (response) => {
          if (response.success) {
            this.assignmentTitle = response.data.title;
          }
        }
      });
  }

  loadMessages(): void {
    this.isLoading = true;
    this.http.get<any>(`${environment.apiUrl}/chat/assignment/${this.assignmentId}/messages?page=1&pageSize=100`)
      .subscribe({
        next: (response) => {
          if (response.success && response.data) {
            this.messages = response.data.items;
            this.chatSignalR.joinAssignmentChat(this.assignmentId);
            setTimeout(() => this.scrollToBottom(), 100);
          }
          this.isLoading = false;
        },
        error: (error) => {
          console.error('Error loading messages:', error);
          this.isLoading = false;
        }
      });
  }

  setupSignalR(): void {
    this.chatSignalR.newMessage$.subscribe((message: any) => {
      if (message && message.assignmentId === this.assignmentId) {
        this.messages.push(message);
        setTimeout(() => this.scrollToBottom(), 100);
      }
    });
  }

  sendMessage(): void {
    if (!this.messageControl.value) return;

    this.chatSignalR.sendMessage(this.assignmentId, '', this.messageControl.value)
      .then(() => {
        this.messageControl.reset();
      })
      .catch((error: any) => {
        this.snackBar.open('Ошибка отправки сообщения', 'Закрыть', { duration: 3000 });
      });
  }

  goBack(): void {
    const user = this.authService.getCurrentUser();
    if (user?.role === 'Admin') {
      this.router.navigate(['/admin/assignments']);
    } else if (user?.role === 'User') {
      this.router.navigate(['/user/current']);
    } else {
      this.router.navigate(['/worker/current']);
    }
  }

  scrollToBottom(): void {
    if (this.messagesContainer) {
      this.messagesContainer.nativeElement.scrollTop = this.messagesContainer.nativeElement.scrollHeight;
    }
  }
}

import { Component, inject, OnInit, OnDestroy, ViewChild, ElementRef, AfterViewChecked, ChangeDetectorRef, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router } from '@angular/router';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { Subscription } from 'rxjs';
import { MatCardModule } from '@angular/material/card';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatToolbarModule } from '@angular/material/toolbar';
import { MatDividerModule } from '@angular/material/divider';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { ChatService } from '../../../../core/services/chat.service';
import { ChatSignalRService } from '../../../../core/services/chat-signalr.service';
import { ChatMessage } from '../../../../core/models/chat.model';
import { AuthService } from '../../../../core/services/auth.service';
import { AssignmentService, Assignment } from '../../../../core/services/assignment.service';
import { ApiResponse } from '../../../../core/models/topic.model';
import {TranslatePipe} from '../../../../shared/pipes/translate.pipe';

@Component({
  selector: 'app-chat-window',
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
    MatToolbarModule,
    MatDividerModule,
    MatSnackBarModule,
    TranslatePipe
  ],
  templateUrl: './chat-window.component.html',
  styleUrls: ['./chat-window.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class ChatWindowComponent implements OnInit, OnDestroy, AfterViewChecked {
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private chatService = inject(ChatService);
  private chatSignalR = inject(ChatSignalRService);
  private authService = inject(AuthService);
  private assignmentService = inject(AssignmentService);
  private fb = inject(FormBuilder);
  private snackBar = inject(MatSnackBar);
  private cdr = inject(ChangeDetectorRef);

  @ViewChild('messagesContainer') private messagesContainer!: ElementRef;

  assignmentId: string = '';
  otherUserId: string = '';
  otherUserName: string = '';
  assignmentTitle: string = '';

  messages: ChatMessage[] = [];
  currentUserId: string = '';
  isLoadingMessages = true;
  isSending = false;
  isTyping = false;
  typingTimeout: any;

  messageForm: FormGroup;

  private messageSubscription: Subscription | null = null;
  private readSubscription: Subscription | null = null;
  private typingSubscription: Subscription | null = null;

  constructor() {
    this.messageForm = this.fb.group({
      content: ['', Validators.required]
    });
  }

  ngOnInit(): void {
    const user = this.authService.getCurrentUser();
    this.currentUserId = user?.id || '';

    this.route.paramMap.subscribe(params => {
      const newAssignmentId = params.get('id');
      if (newAssignmentId && newAssignmentId !== this.assignmentId) {
        if (this.assignmentId) {
          this.chatSignalR.leaveAssignmentChat(this.assignmentId);
        }

        this.assignmentId = newAssignmentId;
        console.log('ChatWindow opened for assignment:', this.assignmentId);

        this.loadAssignmentInfo();
        this.loadMessages();
        this.joinChat();
        this.listenForNewMessages();
      }
    });
  }

  ngOnDestroy(): void {
    if (this.messageSubscription) {
      this.messageSubscription.unsubscribe();
    }
    if (this.readSubscription) {
      this.readSubscription.unsubscribe();
    }
    if (this.typingSubscription) {
      this.typingSubscription.unsubscribe();
    }
    if (this.assignmentId) {
      this.chatSignalR.leaveAssignmentChat(this.assignmentId);
    }
  }

  ngAfterViewChecked(): void {
    this.scrollToBottom();
  }

  loadAssignmentInfo(): void {
    if (!this.assignmentId) return;

    this.assignmentService.getAssignmentById(this.assignmentId).subscribe({
      next: (response: ApiResponse<Assignment>) => {
        if (response.success && response.data) {
          this.assignmentTitle = response.data.title;
          if (response.data.customerId === this.currentUserId) {
            this.otherUserId = response.data.executorId || '';
            this.otherUserName = response.data.executorLogin || '';
          } else {
            this.otherUserId = response.data.customerId;
            this.otherUserName = response.data.customerLogin;
          }
          console.log('Chat partner:', this.otherUserName);
          this.cdr.detectChanges();
        }
      },
      error: (error: any) => {
        console.error('Error loading assignment info:', error);
      }
    });
  }

  loadMessages(): void {
    if (!this.assignmentId) return;

    this.isLoadingMessages = true;
    this.cdr.detectChanges();

    console.log('Loading messages for assignment:', this.assignmentId);

    this.chatService.getMessages(this.assignmentId, 1, 100).subscribe({
      next: (response: any) => {
        console.log('Messages response:', response);

        if (response.success && response.data) {
          const items = response.data.items || response.data.messages || [];

          this.messages = items.map((msg: any) => ({
            id: msg.id,
            assignmentId: msg.assignmentId,
            senderId: msg.senderId,
            senderName: msg.senderName || msg.senderLogin,
            content: msg.content || msg.message,
            isRead: msg.status === 'Read' || msg.isRead === true,
            status: msg.status || 'Sent',
            sentAt: new Date(msg.sentAt || msg.sentTime),
            deliveredAt: msg.deliveredAt ? new Date(msg.deliveredAt) : undefined,
            readAt: msg.readAt ? new Date(msg.readAt) : undefined,
            isEdited: msg.isEdited || false,
            isDeleted: msg.isDeleted || false
          }));

          console.log(`Loaded ${this.messages.length} messages`);

          if (this.messages.length > 0) {
            this.markMessagesAsRead();
          }
        } else {
          this.messages = [];
          console.log('No messages found');
        }

        this.isLoadingMessages = false;
        this.cdr.detectChanges();
        setTimeout(() => this.scrollToBottom(), 100);
      },
      error: (error: any) => {
        console.error('Error loading messages:', error);
        this.messages = [];
        this.isLoadingMessages = false;
        this.cdr.detectChanges();
      }
    });
  }

  markMessagesAsRead(): void {
    this.chatService.markAllAsRead(this.assignmentId).subscribe({
      next: () => {
        console.log('Messages marked as read');
        this.messages = this.messages.map(msg => ({
          ...msg,
          isRead: true,
          status: msg.senderId !== this.currentUserId ? 'Read' : msg.status
        }));
        this.cdr.detectChanges();
      },
      error: (error) => {
        console.error('Error marking messages as read:', error);
      }
    });
  }

  joinChat(): void {
    if (this.assignmentId) {
      this.chatSignalR.joinAssignmentChat(this.assignmentId);
    }
  }

  listenForNewMessages(): void {
    if (this.messageSubscription) {
      this.messageSubscription.unsubscribe();
    }

    this.messageSubscription = this.chatSignalR.newMessage$.subscribe((message: ChatMessage | null) => {
      if (!message) return;

      if (message.assignmentId === this.assignmentId) {
        const exists = this.messages.some(m => m.id === message.id);
        if (!exists) {
          const formattedMessage: ChatMessage = {
            ...message,
            isRead: message.status === 'Read' || message.isRead === true,
            content: message.content || message.message || ''
          };
          this.messages = [...this.messages, formattedMessage];
          this.cdr.detectChanges();
          setTimeout(() => this.scrollToBottom(), 100);
        }
      }
    });
  }

  sendMessage(): void {
    if (this.messageForm.invalid || !this.assignmentId) return;

    this.isSending = true;
    const content = this.messageForm.value.content;

    const tempId = crypto.randomUUID ? crypto.randomUUID() : Date.now().toString();
    const currentUser = this.authService.getCurrentUser();

    const tempMessage: ChatMessage = {
      id: tempId,
      assignmentId: this.assignmentId,
      senderId: this.currentUserId,
      senderName: currentUser?.login || 'Вы',
      content: content,
      isRead: false,
      status: 'Sending',
      sentAt: new Date()
    };

    this.messages = [...this.messages, tempMessage];
    this.messageForm.reset();
    this.cdr.detectChanges();
    setTimeout(() => this.scrollToBottom(), 100);

    this.chatService.sendMessage({
      assignmentId: this.assignmentId,
      content: content
    }).subscribe({
      next: (response: any) => {
        if (response.success && response.data) {
          const realMessage: ChatMessage = {
            id: response.data.id,
            assignmentId: this.assignmentId,
            senderId: this.currentUserId,
            senderName: currentUser?.login || 'Вы',
            content: content,
            isRead: false,
            status: response.data.status || 'Sent',
            sentAt: new Date(response.data.sentAt || Date.now())
          };

          const index = this.messages.findIndex(m => m.id === tempId);
          if (index !== -1) {
            this.messages[index] = realMessage;
            this.messages = [...this.messages];
            this.cdr.detectChanges();
          }
        }
        this.isSending = false;
      },
      error: (error: any) => {
        console.error('Error sending message:', error);

        this.messages = this.messages.filter(m => m.id !== tempId);
        this.snackBar.open('Ошибка отправки сообщения', 'Закрыть', { duration: 3000 });
        this.isSending = false;
        this.cdr.detectChanges();
      }
    });
  }

  onEnterPress(event: KeyboardEvent): void {
    if (!event.shiftKey) {
      event.preventDefault();
      this.sendMessage();
    }
  }

  onTypingStart(): void {
    this.chatSignalR.sendTyping(this.assignmentId, true);
    clearTimeout(this.typingTimeout);
    this.typingTimeout = setTimeout(() => {
      this.onTypingStop();
    }, 2000);
  }

  onTypingStop(): void {
    this.chatSignalR.sendTyping(this.assignmentId, false);
  }

  goBack(): void {
    this.router.navigate(['/chat']);
  }

  scrollToBottom(): void {
    if (this.messagesContainer && this.messagesContainer.nativeElement) {
      this.messagesContainer.nativeElement.scrollTop = this.messagesContainer.nativeElement.scrollHeight;
    }
  }
}

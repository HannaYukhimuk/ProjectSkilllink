import { Injectable, inject } from '@angular/core';
import * as signalR from '@microsoft/signalr';
import { BehaviorSubject } from 'rxjs';
import { AuthService } from './auth.service';
import { ChatMessage } from '../models/chat.model';
import { environment } from '../../../environments/environment';

export interface AssignmentNotification {
  type: 'new_assignment' | 'invitation' | 'assignment_started' | 'assignment_completed';
  assignmentId: string;
  title: string;
  budget?: number;
  message?: string;
}

@Injectable({
  providedIn: 'root'
})
export class ChatSignalRService {
  private hubConnection!: signalR.HubConnection;
  private authService = inject(AuthService);
  private connectionPromise: Promise<void> | null = null;

  private newMessageSubject = new BehaviorSubject<ChatMessage | null>(null);
  public newMessage$ = this.newMessageSubject.asObservable();

  private messageReadSubject = new BehaviorSubject<{ messageId: string; assignmentId: string } | null>(null);

  private typingSubject = new BehaviorSubject<{ assignmentId: string; userId: string; isTyping: boolean } | null>(null);

  private newAssignmentSubject = new BehaviorSubject<AssignmentNotification | null>(null);
  public newAssignment$ = this.newAssignmentSubject.asObservable();

  private invitationSubject = new BehaviorSubject<AssignmentNotification | null>(null);
  public invitation$ = this.invitationSubject.asObservable();

  private startConnection(): void {
    const token = this.authService.getToken();
    if (!token) {
      setTimeout(() => this.startConnection(), 2000);
      return;
    }

    const baseUrl = environment.apiUrl.replace('/api', '');
    this.hubConnection = new signalR.HubConnectionBuilder()
      .withUrl(`${baseUrl}/chathub`, {
        accessTokenFactory: () => this.authService.getToken() || ''
      })
      .withAutomaticReconnect([0, 2000, 5000, 10000, 30000])
      .build();

    this.hubConnection.start()
      .then(() => {
        console.log('SignalR Connected to:', `${baseUrl}/chathub`);
        this.registerListeners();
      })
      .catch(err => {
        console.error('Error starting SignalR:', err);
        setTimeout(() => this.startConnection(), 5000);
      });
  }

  private registerListeners(): void {
    this.hubConnection.on('ReceiveMessage', (...args: any[]) => {
      console.log('SignalR RAW args:', args);
      console.log('SignalR args length:', args.length);
      console.log('SignalR first arg:', args[0]);
      console.log('SignalR first arg type:', typeof args[0]);

      const message = args[0];

      if (!message) {
        console.error('Received null or undefined message from SignalR');
        return;
      }

      console.log('Message fields:', Object.keys(message));
      console.log('Full message:', JSON.stringify(message, null, 2));

      let chatMessage: ChatMessage;

      if (message.content !== undefined) {
        chatMessage = message as ChatMessage;
      } else if (message.message !== undefined) {
        chatMessage = {
          id: message.id,
          assignmentId: message.assignmentId,
          senderId: message.senderId,
          senderName: message.senderName || message.senderLogin,
          content: message.message,
          isRead: false,
          sentAt: new Date(message.sentAt || message.sentTime),
          status: message.status
        };
      } else {
        console.error('Unknown message format:', message);
        return;
      }

      console.log('Transformed chat message:', chatMessage);
      this.newMessageSubject.next(chatMessage);
    });

    this.hubConnection.on('MessageRead', (messageId: string, assignmentId: string) => {
      this.messageReadSubject.next({ messageId, assignmentId });
    });

    this.hubConnection.on('UserTyping', (assignmentId: string, userId: string, isTyping: boolean) => {
      this.typingSubject.next({ assignmentId, userId, isTyping });
    });

    this.hubConnection.on('ReceiveNotification', (notification: any) => {
      console.log('Notification received:', notification);
      if (notification.type === 'new_assignment') {
        this.newAssignmentSubject.next({
          type: 'new_assignment',
          assignmentId: notification.assignmentId,
          title: notification.title,
          budget: notification.budget,
          message: notification.message
        });
      } else if (notification.type === 'invitation') {
        this.invitationSubject.next({
          type: 'invitation',
          assignmentId: notification.assignmentId,
          title: notification.title,
          message: notification.message
        });
      }
    });

    this.hubConnection.on('AssignmentsUpdated', () => {
      console.log('Assignments list should be refreshed');
      window.dispatchEvent(new CustomEvent('assignments-updated'));
    });
  }

  private async ensureConnected(): Promise<void> {
    if (this.hubConnection?.state === signalR.HubConnectionState.Connected) return;
    if (this.connectionPromise) return this.connectionPromise;
    this.connectionPromise = (async () => {
      while (this.hubConnection?.state !== signalR.HubConnectionState.Connected) {
        await this.delay(200);
      }
    })();
    await this.connectionPromise;
    this.connectionPromise = null;
  }

  private delay(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  public async joinAssignmentChat(assignmentId: string): Promise<void> {
    await this.ensureConnected();
    try {
      await this.hubConnection.invoke('JoinChat', assignmentId);
      console.log(`Joined chat for assignment ${assignmentId}`);
    } catch (err) {
      console.error(`Error joining chat ${assignmentId}:`, err);
    }
  }

  public async leaveAssignmentChat(assignmentId: string): Promise<void> {
    await this.ensureConnected();
    try {
      await this.hubConnection.invoke('LeaveChat', assignmentId);
      console.log(`Left chat for assignment ${assignmentId}`);
    } catch (err) {
      console.error(`Error leaving chat ${assignmentId}:`, err);
    }
  }

  public async sendMessage(assignmentId: string, receiverId: string, message: string): Promise<void> {
    await this.ensureConnected();
    try {
      await this.hubConnection.invoke('SendMessage', assignmentId, receiverId, message);
      console.log(`Message sent to assignment ${assignmentId}`);
    } catch (err) {
      console.error('Error sending message:', err);
      throw err;
    }
  }

  public async sendTyping(assignmentId: string, isTyping: boolean): Promise<void> {
    await this.ensureConnected();
    try {
      await this.hubConnection.invoke('UserTyping', assignmentId, isTyping);
    } catch (err) {
      console.error('Error sending typing indicator:', err);
    }
  }
}

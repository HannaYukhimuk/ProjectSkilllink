import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { RouterLink } from '@angular/router';
import {TranslatePipe} from '../../../../shared/pipes/translate.pipe';

@Component({
  selector: 'app-chat-empty',
  standalone: true,
  imports: [CommonModule, MatIconModule, MatButtonModule, RouterLink, TranslatePipe],
  templateUrl: './chat-empty.component.html',
  styleUrls: ['./chat-empty.component.scss']
})
export class ChatEmptyComponent {}

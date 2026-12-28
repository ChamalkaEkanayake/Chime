export type MessageStatus = 'sending' | 'sent' | 'delivered' | 'read';

export interface User {
  id: string;
  email: string;
  displayName: string;
  username: string; // without leading @
  avatarColor: string;
  bio?: string;
  isOnline?: boolean;
  lastSeen?: string;
}

export interface SignInInput {
  email: string;
  password: string;
}

export interface SignUpInput {
  email: string;
  password: string;
  displayName: string;
  username: string;
}

export interface Message {
  id: string;
  conversationId: string;
  senderId: string;
  text: string;
  createdAt: string; // ISO timestamp
  status: MessageStatus;
}

export interface Conversation {
  id: string;
  participantIds: string[];
  lastMessageText?: string;
  lastMessageAt?: string;
  lastMessageSenderId?: string;
  unreadCount: number;
}

export interface ConversationPreview {
  conversation: Conversation;
  peer: User;
}

export type MessageStatus = 'sending' | 'sent' | 'delivered' | 'read';

export interface PrivacySettings {
  showLastSeen: boolean;
  showOnlineStatus: boolean;
  readReceipts: boolean;
}

export interface ProfileUpdateInput {
  displayName: string;
  username: string;
  bio: string;
  avatarColor?: string;
}

export interface BackupInfo {
  lastBackupAt: string | null;
  conversationCount: number;
  messageCount: number;
  sizeLabel: string;
}

export interface User {
  id: string;
  email: string;
  displayName: string;
  username: string; // without leading @
  avatarColor: string;
  bio?: string;
  isOnline?: boolean;
  lastSeen?: string;
  privacy?: PrivacySettings;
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

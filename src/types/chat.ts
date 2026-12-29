export type MessageStatus = 'sending' | 'sent' | 'delivered' | 'read';

export type MessageKind = 'text' | 'image' | 'voice';

export type DeleteMessageMode = 'for_me' | 'for_everyone';

export type BackupFrequency = 'off' | 'daily' | 'weekly' | 'monthly';

export interface VoiceNoteData {
  durationSeconds: number;
  waveform: number[];
}

export interface MessageReplyRef {
  messageId: string;
  senderId: string;
  senderName: string;
  text: string;
}

export interface MessageReaction {
  emoji: string;
  userId: string;
}

export interface SendMessageOptions {
  text?: string;
  imageUri?: string;
  voiceNote?: VoiceNoteData;
  replyTo?: MessageReplyRef;
}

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
  googleAccountEmail: string | null;
  lastBackupAt: string | null;
  conversationCount: number;
  messageCount: number;
  sizeLabel: string;
  frequency: BackupFrequency;
  wifiOnly: boolean;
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
  kind?: MessageKind;
  text: string;
  imageUri?: string;
  voiceNote?: VoiceNoteData;
  createdAt: string; // ISO timestamp
  status: MessageStatus;
  replyTo?: MessageReplyRef;
  reactions?: MessageReaction[];
  isDeletedForEveryone?: boolean;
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

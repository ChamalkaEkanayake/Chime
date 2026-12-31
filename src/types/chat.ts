export type MessageStatus = 'sending' | 'sent' | 'delivered' | 'read';

export type MessageKind =
  | 'text'
  | 'image'
  | 'voice'
  | 'location'
  | 'contact'
  | 'document';

export interface LocationData {
  name: string;
  address: string;
  latitude: number;
  longitude: number;
}

export interface SharedContactData {
  displayName: string;
  username: string;
  email?: string;
  avatarColor: string;
}

export interface DocumentAttachmentData {
  name: string;
  sizeBytes?: number;
  mimeType?: string;
  uri: string;
}

export type DeleteMessageMode = 'for_me' | 'for_everyone';

export type BackupFrequency = 'off' | 'daily' | 'weekly' | 'monthly';

export interface VoiceNoteData {
  durationSeconds: number;
  waveform: number[];
}

export interface ImageStroke {
  points: { x: number; y: number }[];
  color: string;
  width: number;
}

export interface ImageTextSticker {
  id: string;
  text: string;
  color: string;
  x: number;
  y: number;
  hasBackdrop: boolean;
}

export interface ImageEdits {
  strokes: ImageStroke[];
  texts: ImageTextSticker[];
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
  imageEdits?: ImageEdits;
  isHD?: boolean;
  isViewOnce?: boolean;
  voiceNote?: VoiceNoteData;
  location?: LocationData;
  contact?: SharedContactData;
  document?: DocumentAttachmentData;
  replyTo?: MessageReplyRef;
  isForwarded?: boolean;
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
  avatarUri?: string | null;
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
  avatarUri?: string;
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
  senderName?: string;
  kind?: MessageKind;
  text: string;
  imageUri?: string;
  imageEdits?: ImageEdits;
  isHD?: boolean;
  isViewOnce?: boolean;
  viewOnceOpened?: boolean;
  voiceNote?: VoiceNoteData;
  location?: LocationData;
  contact?: SharedContactData;
  document?: DocumentAttachmentData;
  createdAt: string; // ISO timestamp
  status: MessageStatus;
  replyTo?: MessageReplyRef;
  reactions?: MessageReaction[];
  isDeletedForEveryone?: boolean;
  isStarred?: boolean;
  starredAt?: string;
  isEdited?: boolean;
  editedAt?: string;
  isForwarded?: boolean;
}

export interface StarredMessageItem {
  message: Message;
  peer: User;
  conversationId: string;
}

export interface Conversation {
  id: string;
  participantIds: string[];
  isGroup?: boolean;
  isBroadcast?: boolean;
  groupName?: string;
  groupColor?: string;
  lastMessageText?: string;
  lastMessageAt?: string;
  lastMessageSenderId?: string;
  unreadCount: number;
  isPinned?: boolean;
  pinnedAt?: string;
  isMuted?: boolean;
  isArchived?: boolean;
  isLocked?: boolean;
  lockedAt?: string;
}

export interface ConversationPreview {
  conversation: Conversation;
  peer: User;
}

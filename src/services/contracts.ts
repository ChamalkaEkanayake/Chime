import type {
  BackupFrequency,
  BackupInfo,
  ConversationPreview,
  DeleteMessageMode,
  Message,
  PrivacySettings,
  ProfileUpdateInput,
  SendMessageOptions,
  SignInInput,
  SignUpInput,
  StarredMessageItem,
  User,
} from '@/types/chat';

/**
 * Auth contract designed so Phase 2 (Supabase Auth) can replace
 * MockAuthService without modifying UI components or screens.
 */
export interface IAuthService {
  getCurrentUser(): Promise<User | null>;
  signIn(input: SignInInput): Promise<User>;
  signUp(input: SignUpInput): Promise<User>;
  updateProfile(userId: string, input: ProfileUpdateInput): Promise<User>;
  updatePrivacy(userId: string, privacy: PrivacySettings): Promise<User>;
  signOut(): Promise<void>;
}

/**
 * Chat contract designed so Phase 2 (Supabase Postgres + Realtime + Google Drive)
 * can replace MockChatService without modifying UI components or screens.
 */
export interface IChatService {
  listUsers(currentUserId: string): Promise<User[]>;
  getUserById(userId: string): Promise<User | null>;
  listConversations(currentUserId: string): Promise<ConversationPreview[]>;
  getOrCreateConversation(
    currentUserId: string,
    peerId: string
  ): Promise<ConversationPreview>;
  createGroupConversation(
    currentUserId: string,
    name: string,
    memberIds: string[]
  ): Promise<ConversationPreview>;
  createBroadcastList(
    currentUserId: string,
    name: string,
    recipientIds: string[]
  ): Promise<ConversationPreview>;
  listMessages(conversationId: string): Promise<Message[]>;
  sendMessage(
    conversationId: string,
    senderId: string,
    options: SendMessageOptions
  ): Promise<Message>;
  editMessage(
    conversationId: string,
    messageId: string,
    newText: string
  ): Promise<Message[]>;
  toggleReaction(
    conversationId: string,
    messageId: string,
    userId: string,
    emoji: string
  ): Promise<Message[]>;
  toggleStarMessage(
    conversationId: string,
    messageId: string
  ): Promise<Message[]>;
  listStarredMessages(currentUserId: string): Promise<StarredMessageItem[]>;
  deleteMessage(
    conversationId: string,
    messageId: string,
    mode: DeleteMessageMode
  ): Promise<Message[]>;
  markViewOnceOpened(
    conversationId: string,
    messageId: string
  ): Promise<Message[]>;
  markConversationRead(conversationId: string): Promise<void>;
  markAllConversationsRead(
    currentUserId: string
  ): Promise<ConversationPreview[]>;
  togglePinConversation(
    currentUserId: string,
    conversationId: string
  ): Promise<ConversationPreview[]>;
  toggleMuteConversation(
    currentUserId: string,
    conversationId: string
  ): Promise<ConversationPreview[]>;
  toggleArchiveConversation(
    currentUserId: string,
    conversationId: string
  ): Promise<ConversationPreview[]>;
  deleteConversation(
    currentUserId: string,
    conversationId: string
  ): Promise<ConversationPreview[]>;
  hasChatLockPin(currentUserId: string): Promise<boolean>;
  verifyChatLockPin(currentUserId: string, pin: string): Promise<boolean>;
  lockConversation(
    currentUserId: string,
    conversationId: string,
    pin: string
  ): Promise<ConversationPreview[]>;
  unlockConversation(
    currentUserId: string,
    conversationId: string
  ): Promise<ConversationPreview[]>;
  listBlockedUserIds(currentUserId: string): Promise<string[]>;
  blockUser(currentUserId: string, peerId: string): Promise<string[]>;
  unblockUser(currentUserId: string, peerId: string): Promise<string[]>;
  generateMockReply(
    conversationId: string,
    peerId: string,
    userPrompt: string
  ): Promise<Message | null>;
  getBackupInfo(currentUserId: string): Promise<BackupInfo>;
  connectGoogleAccount(
    currentUserId: string,
    googleEmail: string
  ): Promise<BackupInfo>;
  disconnectGoogleAccount(currentUserId: string): Promise<BackupInfo>;
  updateBackupSettings(
    currentUserId: string,
    settings: { frequency?: BackupFrequency; wifiOnly?: boolean }
  ): Promise<BackupInfo>;
  createBackup(currentUserId: string): Promise<BackupInfo>;
}

import AsyncStorage from '@react-native-async-storage/async-storage';

import type { IChatService } from '@/services/contracts';
import {
  AVATAR_PALETTE,
  MOCK_REPLY_POOL,
  SEED_DIRECTORY_USERS,
  buildSeedConversations,
  buildSeedMessages,
} from '@/services/mockData';
import { formatDurationSeconds } from '@/utils/formatTime';
import type {
  BackupFrequency,
  BackupInfo,
  Conversation,
  ConversationPreview,
  DeleteMessageMode,
  Message,
  SendMessageOptions,
  StarredMessageItem,
  User,
} from '@/types/chat';

export function matchesUserQuery(
  user: Pick<User, 'displayName' | 'username' | 'email'>,
  rawQuery: string
): boolean {
  const q = rawQuery.trim().toLowerCase();
  if (!q) return true;
  const handleQuery = q.replace(/^@+/, '');
  return (
    user.email.toLowerCase().includes(q) ||
    user.username.toLowerCase().includes(handleQuery) ||
    user.displayName.toLowerCase().includes(q)
  );
}

export function getMessagePreviewText(message?: Message): string | undefined {
  if (!message) return undefined;
  if (message.isDeletedForEveryone) {
    return '🚫 This message was deleted';
  }
  if (message.isViewOnce) {
    return message.viewOnceOpened ? '📷 Photo opened' : '📷 View once photo';
  }
  if (message.kind === 'image' || message.imageUri) {
    const prefix = message.isHD ? '📷 HD' : '📷';
    return message.text ? `${prefix} ${message.text}` : `${prefix} Photo`;
  }
  if (message.kind === 'voice' || message.voiceNote) {
    const dur = formatDurationSeconds(message.voiceNote?.durationSeconds ?? 1);
    return `🎤 Voice message (${dur})`;
  }
  if (message.kind === 'location' || message.location) {
    return `📍 ${message.location?.name ?? 'Shared location'}`;
  }
  if (message.kind === 'contact' || message.contact) {
    return `👤 ${message.contact?.displayName ?? 'Shared contact'}`;
  }
  if (message.kind === 'document' || message.document) {
    return `📄 ${message.document?.name ?? 'Document'}`;
  }
  return message.text;
}

const conversationsKey = (userId: string) => `chime.mock.conversations.${userId}.v1`;
const messagesKey = (userId: string) => `chime.mock.messages.${userId}.v1`;
const googleBackupKey = (userId: string) =>
  `chime.mock.google_backup.${userId}.v1`;
const blockedUsersKey = (userId: string) => `chime.mock.blocked.${userId}.v1`;
const chatLockPinKey = (userId: string) =>
  `chime.mock.chat_lock_pin.${userId}.v1`;

interface ChatStore {
  conversations: Conversation[];
  messagesByConv: Record<string, Message[]>;
}

interface StoredGoogleBackup {
  googleAccountEmail: string | null;
  lastBackupAt: string | null;
  frequency: BackupFrequency;
  wifiOnly: boolean;
  snapshot?: ChatStore;
}

const DEFAULT_BACKUP_STATE: StoredGoogleBackup = {
  googleAccountEmail: null,
  lastBackupAt: null,
  frequency: 'weekly',
  wifiOnly: true,
};

function formatByteSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${kb.toFixed(1)} KB`;
  return `${(kb / 1024).toFixed(2)} MB`;
}

async function loadStore(userId: string): Promise<ChatStore> {
  try {
    const [convRaw, msgRaw] = await Promise.all([
      AsyncStorage.getItem(conversationsKey(userId)),
      AsyncStorage.getItem(messagesKey(userId)),
    ]);

    if (!convRaw || !msgRaw) {
      const conversations = buildSeedConversations(userId);
      const messagesByConv = buildSeedMessages(userId);
      await saveStore(userId, { conversations, messagesByConv });
      return { conversations, messagesByConv };
    }

    return {
      conversations: JSON.parse(convRaw) as Conversation[],
      messagesByConv: JSON.parse(msgRaw) as Record<string, Message[]>,
    };
  } catch {
    return {
      conversations: buildSeedConversations(userId),
      messagesByConv: buildSeedMessages(userId),
    };
  }
}

async function saveStore(userId: string, store: ChatStore): Promise<void> {
  await Promise.all([
    AsyncStorage.setItem(conversationsKey(userId), JSON.stringify(store.conversations)),
    AsyncStorage.setItem(messagesKey(userId), JSON.stringify(store.messagesByConv)),
  ]);
}

async function loadBackupState(userId: string): Promise<StoredGoogleBackup> {
  try {
    const raw = await AsyncStorage.getItem(googleBackupKey(userId));
    if (!raw) return { ...DEFAULT_BACKUP_STATE };
    const parsed = JSON.parse(raw) as Partial<StoredGoogleBackup>;
    return {
      googleAccountEmail: parsed.googleAccountEmail ?? null,
      lastBackupAt: parsed.lastBackupAt ?? null,
      frequency: parsed.frequency ?? 'weekly',
      wifiOnly: parsed.wifiOnly ?? true,
      snapshot: parsed.snapshot,
    };
  } catch {
    return { ...DEFAULT_BACKUP_STATE };
  }
}

async function saveBackupState(
  userId: string,
  state: StoredGoogleBackup
): Promise<void> {
  await AsyncStorage.setItem(googleBackupKey(userId), JSON.stringify(state));
}

function getPeerId(conversation: Conversation, currentUserId: string): string {
  return (
    conversation.participantIds.find((id) => id !== currentUserId) ??
    conversation.participantIds[0]
  );
}

function sortPreviews(previews: ConversationPreview[]): ConversationPreview[] {
  return [...previews].sort((a, b) => {
    const pinA = a.conversation.isPinned ? 1 : 0;
    const pinB = b.conversation.isPinned ? 1 : 0;
    if (pinA !== pinB) return pinB - pinA;

    const timeA = a.conversation.lastMessageAt
      ? new Date(a.conversation.lastMessageAt).getTime()
      : 0;
    const timeB = b.conversation.lastMessageAt
      ? new Date(b.conversation.lastMessageAt).getTime()
      : 0;
    return timeB - timeA;
  });
}

function resolveConversationPeer(
  conversation: Conversation,
  currentUserId: string
): User | undefined {
  if (conversation.isGroup || conversation.isBroadcast) {
    const memberIds = conversation.participantIds.filter(
      (id) => id !== currentUserId
    );
    const memberNames = memberIds
      .map(
        (id) =>
          SEED_DIRECTORY_USERS.find((u) => u.id === id)?.displayName.split(
            ' '
          )[0]
      )
      .filter((name): name is string => Boolean(name));

    const kindLabel = conversation.isBroadcast ? 'Broadcast list' : 'Group';
    const bioSummary =
      memberNames.length > 0
        ? `${memberIds.length} ${conversation.isBroadcast ? 'recipients' : 'members'} • ${memberNames.join(', ')}`
        : kindLabel;

    return {
      id: conversation.id,
      email: conversation.isBroadcast ? 'broadcast@chime.lk' : 'group@chime.lk',
      displayName:
        conversation.groupName?.trim() ||
        (memberNames.length > 0 ? memberNames.join(', ') : kindLabel),
      username: conversation.isBroadcast
        ? `${memberIds.length} recipients`
        : `${memberIds.length + 1} members`,
      avatarColor: conversation.groupColor ?? '#FA7A58',
      bio: bioSummary,
      isOnline: !conversation.isBroadcast,
    };
  }

  const peerId = getPeerId(conversation, currentUserId);
  return SEED_DIRECTORY_USERS.find((u) => u.id === peerId);
}

function buildPreviews(
  store: ChatStore,
  currentUserId: string
): ConversationPreview[] {
  const previews: ConversationPreview[] = [];
  for (const conversation of store.conversations) {
    const peer = resolveConversationPeer(conversation, currentUserId);
    if (peer) {
      previews.push({ conversation, peer });
    }
  }
  return sortPreviews(previews);
}

function summarizeBackup(
  store: ChatStore,
  backupState: StoredGoogleBackup
): BackupInfo {
  const sourceStore = backupState.snapshot ?? store;
  const messageCount = Object.values(sourceStore.messagesByConv).reduce(
    (sum, msgs) => sum + msgs.length,
    0
  );
  const serialized = JSON.stringify(sourceStore);
  return {
    googleAccountEmail: backupState.googleAccountEmail,
    lastBackupAt: backupState.lastBackupAt,
    conversationCount: sourceStore.conversations.length,
    messageCount,
    sizeLabel: formatByteSize(serialized.length),
    frequency: backupState.frequency,
    wifiOnly: backupState.wifiOnly,
  };
}

export class MockChatService implements IChatService {
  private activeOwnerId: string | null = null;

  private resolveOwner(conversationId: string): string {
    if (this.activeOwnerId) return this.activeOwnerId;
    const match = conversationId.match(/^conv-(.+?)-user-/);
    return match ? match[1] : 'user-kavindu';
  }

  async listUsers(currentUserId: string): Promise<User[]> {
    this.activeOwnerId = currentUserId;
    return SEED_DIRECTORY_USERS.filter((u) => u.id !== currentUserId);
  }

  async getUserById(userId: string): Promise<User | null> {
    return SEED_DIRECTORY_USERS.find((u) => u.id === userId) ?? null;
  }

  async listConversations(currentUserId: string): Promise<ConversationPreview[]> {
    this.activeOwnerId = currentUserId;
    const store = await loadStore(currentUserId);
    return buildPreviews(store, currentUserId);
  }

  async getOrCreateConversation(
    currentUserId: string,
    peerId: string
  ): Promise<ConversationPreview> {
    this.activeOwnerId = currentUserId;
    const peer = SEED_DIRECTORY_USERS.find((u) => u.id === peerId);
    if (!peer) {
      throw new Error('Selected user was not found.');
    }

    const store = await loadStore(currentUserId);
    const existing = store.conversations.find((c) =>
      c.participantIds.includes(peerId)
    );

    if (existing) {
      return { conversation: existing, peer };
    }

    const newConversation: Conversation = {
      id: `conv-${currentUserId}-${peerId}`,
      participantIds: [currentUserId, peerId],
      unreadCount: 0,
    };

    const nextStore: ChatStore = {
      conversations: [newConversation, ...store.conversations],
      messagesByConv: {
        ...store.messagesByConv,
        [newConversation.id]: [],
      },
    };
    await saveStore(currentUserId, nextStore);

    return { conversation: newConversation, peer };
  }

  async createGroupConversation(
    currentUserId: string,
    name: string,
    memberIds: string[]
  ): Promise<ConversationPreview> {
    this.activeOwnerId = currentUserId;
    const uniqueMembers = Array.from(
      new Set(memberIds.filter((id) => id !== currentUserId))
    );
    if (uniqueMembers.length === 0) {
      throw new Error('Select at least 1 contact for the group.');
    }
    const cleanName = name.trim() || 'Chime Group';
    const store = await loadStore(currentUserId);
    const now = new Date().toISOString();
    const convId = `group-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    const color =
      AVATAR_PALETTE[store.conversations.length % AVATAR_PALETTE.length];

    const newConversation: Conversation = {
      id: convId,
      participantIds: [currentUserId, ...uniqueMembers],
      isGroup: true,
      groupName: cleanName,
      groupColor: color,
      lastMessageText: `Group "${cleanName}" created`,
      lastMessageAt: now,
      lastMessageSenderId: currentUserId,
      unreadCount: 0,
    };

    const peer = resolveConversationPeer(newConversation, currentUserId)!;
    const nextStore: ChatStore = {
      conversations: [newConversation, ...store.conversations],
      messagesByConv: {
        ...store.messagesByConv,
        [convId]: [],
      },
    };
    await saveStore(currentUserId, nextStore);
    return { conversation: newConversation, peer };
  }

  async createBroadcastList(
    currentUserId: string,
    name: string,
    recipientIds: string[]
  ): Promise<ConversationPreview> {
    this.activeOwnerId = currentUserId;
    const uniqueRecipients = Array.from(
      new Set(recipientIds.filter((id) => id !== currentUserId))
    );
    if (uniqueRecipients.length === 0) {
      throw new Error('Select at least 1 recipient for the broadcast list.');
    }

    const recipientNames = uniqueRecipients
      .map(
        (id) =>
          SEED_DIRECTORY_USERS.find((u) => u.id === id)?.displayName.split(
            ' '
          )[0]
      )
      .filter((n): n is string => Boolean(n));

    const cleanName =
      name.trim() ||
      (recipientNames.length > 0
        ? recipientNames.join(', ')
        : `Broadcast (${uniqueRecipients.length})`);

    const store = await loadStore(currentUserId);
    const now = new Date().toISOString();
    const convId = `broadcast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    const color = '#E67E5A';

    const newConversation: Conversation = {
      id: convId,
      participantIds: [currentUserId, ...uniqueRecipients],
      isBroadcast: true,
      groupName: cleanName,
      groupColor: color,
      lastMessageText: `Broadcast to ${uniqueRecipients.length} contacts`,
      lastMessageAt: now,
      lastMessageSenderId: currentUserId,
      unreadCount: 0,
    };

    const peer = resolveConversationPeer(newConversation, currentUserId)!;
    const nextStore: ChatStore = {
      conversations: [newConversation, ...store.conversations],
      messagesByConv: {
        ...store.messagesByConv,
        [convId]: [],
      },
    };
    await saveStore(currentUserId, nextStore);
    return { conversation: newConversation, peer };
  }

  async listMessages(conversationId: string): Promise<Message[]> {
    const ownerId = this.resolveOwner(conversationId);
    const store = await loadStore(ownerId);
    return store.messagesByConv[conversationId] ?? [];
  }

  async sendMessage(
    conversationId: string,
    senderId: string,
    options: SendMessageOptions
  ): Promise<Message> {
    const trimmed = (options.text ?? '').trim();
    const hasImage = Boolean(options.imageUri);
    const hasVoice = Boolean(options.voiceNote);
    const hasLocation = Boolean(options.location);
    const hasContact = Boolean(options.contact);
    const hasDocument = Boolean(options.document);

    if (
      !trimmed &&
      !hasImage &&
      !hasVoice &&
      !hasLocation &&
      !hasContact &&
      !hasDocument
    ) {
      throw new Error('Cannot send an empty message.');
    }

    this.activeOwnerId = senderId;
    const store = await loadStore(senderId);

    const kind = hasVoice
      ? 'voice'
      : hasImage
        ? 'image'
        : hasLocation
          ? 'location'
          : hasContact
            ? 'contact'
            : hasDocument
              ? 'document'
              : 'text';
    const newMessage: Message = {
      id: `msg-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      conversationId,
      senderId,
      kind,
      text: trimmed,
      ...(options.imageUri ? { imageUri: options.imageUri } : {}),
      ...(options.imageEdits ? { imageEdits: options.imageEdits } : {}),
      ...(options.isHD ? { isHD: true } : {}),
      ...(options.isViewOnce ? { isViewOnce: true, viewOnceOpened: false } : {}),
      ...(options.voiceNote ? { voiceNote: options.voiceNote } : {}),
      ...(options.location ? { location: options.location } : {}),
      ...(options.contact ? { contact: options.contact } : {}),
      ...(options.document ? { document: options.document } : {}),
      createdAt: new Date().toISOString(),
      status: 'delivered',
      ...(options.replyTo ? { replyTo: options.replyTo } : {}),
      ...(options.isForwarded ? { isForwarded: true } : {}),
    };

    const previewText = getMessagePreviewText(newMessage);
    const targetConv = store.conversations.find((c) => c.id === conversationId);
    const existingMessages = store.messagesByConv[conversationId] ?? [];

    let nextConversations = store.conversations.map((conv) =>
      conv.id === conversationId
        ? {
            ...conv,
            lastMessageText: previewText,
            lastMessageAt: newMessage.createdAt,
            lastMessageSenderId: senderId,
            unreadCount: 0,
          }
        : conv
    );
    const nextMessagesByConv: Record<string, Message[]> = {
      ...store.messagesByConv,
      [conversationId]: [...existingMessages, newMessage],
    };

    // Broadcast announcements also deliver a copy to each recipient's 1-on-1 chat
    if (targetConv?.isBroadcast) {
      const recipientIds = targetConv.participantIds.filter(
        (id) => id !== senderId
      );
      for (const peerId of recipientIds) {
        let directConv = nextConversations.find(
          (c) =>
            !c.isGroup &&
            !c.isBroadcast &&
            c.participantIds.includes(senderId) &&
            c.participantIds.includes(peerId)
        );
        if (!directConv) {
          directConv = {
            id: `conv-${senderId}-${peerId}`,
            participantIds: [senderId, peerId],
            unreadCount: 0,
          };
          nextConversations = [directConv, ...nextConversations];
        }
        const directCopy: Message = {
          ...newMessage,
          id: `${newMessage.id}-${peerId}`,
          conversationId: directConv.id,
        };
        const directMsgs = nextMessagesByConv[directConv.id] ?? [];
        nextMessagesByConv[directConv.id] = [...directMsgs, directCopy];
        nextConversations = nextConversations.map((c) =>
          c.id === directConv.id
            ? {
                ...c,
                lastMessageText: previewText,
                lastMessageAt: newMessage.createdAt,
                lastMessageSenderId: senderId,
                unreadCount: 0,
              }
            : c
        );
      }
    }

    await saveStore(senderId, {
      conversations: nextConversations,
      messagesByConv: nextMessagesByConv,
    });

    return newMessage;
  }

  async editMessage(
    conversationId: string,
    messageId: string,
    newText: string
  ): Promise<Message[]> {
    const trimmed = newText.trim();
    if (!trimmed) {
      throw new Error('Edited message cannot be empty.');
    }

    const ownerId = this.resolveOwner(conversationId);
    const store = await loadStore(ownerId);
    const existingMessages = store.messagesByConv[conversationId] ?? [];
    const now = new Date().toISOString();

    const nextMessages = existingMessages.map((msg) => {
      if (msg.id !== messageId || msg.isDeletedForEveryone) return msg;
      return {
        ...msg,
        text: trimmed,
        isEdited: true,
        editedAt: now,
      };
    });

    const newest = nextMessages[nextMessages.length - 1];
    const updatedConversations =
      newest?.id === messageId
        ? store.conversations.map((conv) =>
            conv.id === conversationId
              ? { ...conv, lastMessageText: getMessagePreviewText(newest) }
              : conv
          )
        : store.conversations;

    await saveStore(ownerId, {
      conversations: updatedConversations,
      messagesByConv: {
        ...store.messagesByConv,
        [conversationId]: nextMessages,
      },
    });

    return nextMessages;
  }

  async toggleReaction(
    conversationId: string,
    messageId: string,
    userId: string,
    emoji: string
  ): Promise<Message[]> {
    const ownerId = this.resolveOwner(conversationId);
    const store = await loadStore(ownerId);
    const existingMessages = store.messagesByConv[conversationId] ?? [];

    const nextMessages = existingMessages.map((msg) => {
      if (msg.id !== messageId) return msg;
      const currentReactions = msg.reactions ?? [];
      const alreadyReacted = currentReactions.some(
        (r) => r.userId === userId && r.emoji === emoji
      );
      const nextReactions = alreadyReacted
        ? currentReactions.filter(
            (r) => !(r.userId === userId && r.emoji === emoji)
          )
        : [...currentReactions, { emoji, userId }];
      return { ...msg, reactions: nextReactions };
    });

    await saveStore(ownerId, {
      ...store,
      messagesByConv: {
        ...store.messagesByConv,
        [conversationId]: nextMessages,
      },
    });

    return nextMessages;
  }

  async toggleStarMessage(
    conversationId: string,
    messageId: string
  ): Promise<Message[]> {
    const ownerId = this.resolveOwner(conversationId);
    const store = await loadStore(ownerId);
    const existingMessages = store.messagesByConv[conversationId] ?? [];

    const nextMessages = existingMessages.map((msg) => {
      if (msg.id !== messageId || msg.isDeletedForEveryone) return msg;
      const nextStarred = !msg.isStarred;
      return {
        ...msg,
        isStarred: nextStarred,
        starredAt: nextStarred ? new Date().toISOString() : undefined,
      };
    });

    await saveStore(ownerId, {
      ...store,
      messagesByConv: {
        ...store.messagesByConv,
        [conversationId]: nextMessages,
      },
    });

    return nextMessages;
  }

  async listStarredMessages(
    currentUserId: string
  ): Promise<StarredMessageItem[]> {
    this.activeOwnerId = currentUserId;
    const store = await loadStore(currentUserId);
    const results: StarredMessageItem[] = [];

    for (const conversation of store.conversations) {
      const peer = resolveConversationPeer(conversation, currentUserId);
      if (!peer) continue;

      const msgs = store.messagesByConv[conversation.id] ?? [];
      for (const message of msgs) {
        if (message.isStarred && !message.isDeletedForEveryone) {
          results.push({
            message,
            peer,
            conversationId: conversation.id,
          });
        }
      }
    }

    return results.sort((a, b) => {
      const tA = new Date(
        a.message.starredAt ?? a.message.createdAt
      ).getTime();
      const tB = new Date(
        b.message.starredAt ?? b.message.createdAt
      ).getTime();
      return tB - tA;
    });
  }

  async deleteMessage(
    conversationId: string,
    messageId: string,
    mode: DeleteMessageMode
  ): Promise<Message[]> {
    const ownerId = this.resolveOwner(conversationId);
    const store = await loadStore(ownerId);
    const existingMessages = store.messagesByConv[conversationId] ?? [];

    let nextMessages: Message[];
    if (mode === 'for_everyone') {
      nextMessages = existingMessages.map((msg) => {
        if (msg.id === messageId) {
          return {
            id: msg.id,
            conversationId: msg.conversationId,
            senderId: msg.senderId,
            kind: 'text',
            text: '',
            createdAt: msg.createdAt,
            status: msg.status,
            isDeletedForEveryone: true,
          };
        }
        if (msg.replyTo?.messageId === messageId) {
          return {
            ...msg,
            replyTo: {
              ...msg.replyTo,
              text: 'This message was deleted',
            },
          };
        }
        return msg;
      });
    } else {
      nextMessages = existingMessages.filter((msg) => msg.id !== messageId);
    }

    const newest = nextMessages[nextMessages.length - 1];
    const newestPreview =
      newest?.isDeletedForEveryone && newest.senderId === ownerId
        ? '🚫 You deleted this message'
        : getMessagePreviewText(newest);

    const updatedConversations = store.conversations.map((conv) =>
      conv.id === conversationId
        ? {
            ...conv,
            lastMessageText: newestPreview,
            lastMessageAt: newest?.createdAt,
            lastMessageSenderId: newest?.senderId,
          }
        : conv
    );

    await saveStore(ownerId, {
      conversations: updatedConversations,
      messagesByConv: {
        ...store.messagesByConv,
        [conversationId]: nextMessages,
      },
    });

    return nextMessages;
  }

  async markViewOnceOpened(
    conversationId: string,
    messageId: string
  ): Promise<Message[]> {
    const ownerId = this.resolveOwner(conversationId);
    const store = await loadStore(ownerId);
    const existingMessages = store.messagesByConv[conversationId] ?? [];

    const nextMessages = existingMessages.map((msg) =>
      msg.id === messageId && msg.isViewOnce
        ? {
            ...msg,
            viewOnceOpened: true,
            imageUri: undefined,
            imageEdits: undefined,
          }
        : msg
    );

    const newest = nextMessages[nextMessages.length - 1];
    const updatedConversations = store.conversations.map((conv) =>
      conv.id === conversationId
        ? {
            ...conv,
            lastMessageText: getMessagePreviewText(newest),
          }
        : conv
    );

    await saveStore(ownerId, {
      conversations: updatedConversations,
      messagesByConv: {
        ...store.messagesByConv,
        [conversationId]: nextMessages,
      },
    });

    return nextMessages;
  }

  async markConversationRead(conversationId: string): Promise<void> {
    const ownerId = this.resolveOwner(conversationId);
    const store = await loadStore(ownerId);

    let changed = false;
    const updatedConversations = store.conversations.map((conv) => {
      if (conv.id === conversationId && conv.unreadCount > 0) {
        changed = true;
        return { ...conv, unreadCount: 0 };
      }
      return conv;
    });

    if (changed) {
      await saveStore(ownerId, {
        ...store,
        conversations: updatedConversations,
      });
    }
  }

  async markAllConversationsRead(
    currentUserId: string
  ): Promise<ConversationPreview[]> {
    this.activeOwnerId = currentUserId;
    const store = await loadStore(currentUserId);
    const nextStore: ChatStore = {
      ...store,
      conversations: store.conversations.map((conv) =>
        conv.unreadCount > 0 ? { ...conv, unreadCount: 0 } : conv
      ),
    };
    await saveStore(currentUserId, nextStore);
    return buildPreviews(nextStore, currentUserId);
  }

  private async updateConversationFlag(
    currentUserId: string,
    conversationId: string,
    updater: (conv: Conversation) => Conversation
  ): Promise<ConversationPreview[]> {
    this.activeOwnerId = currentUserId;
    const store = await loadStore(currentUserId);
    const nextStore: ChatStore = {
      ...store,
      conversations: store.conversations.map((conv) =>
        conv.id === conversationId ? updater(conv) : conv
      ),
    };
    await saveStore(currentUserId, nextStore);
    return buildPreviews(nextStore, currentUserId);
  }

  async togglePinConversation(
    currentUserId: string,
    conversationId: string
  ): Promise<ConversationPreview[]> {
    return this.updateConversationFlag(
      currentUserId,
      conversationId,
      (conv) => {
        const nextPinned = !conv.isPinned;
        return {
          ...conv,
          isPinned: nextPinned,
          pinnedAt: nextPinned ? new Date().toISOString() : undefined,
        };
      }
    );
  }

  async toggleMuteConversation(
    currentUserId: string,
    conversationId: string
  ): Promise<ConversationPreview[]> {
    return this.updateConversationFlag(
      currentUserId,
      conversationId,
      (conv) => ({
        ...conv,
        isMuted: !conv.isMuted,
      })
    );
  }

  async toggleArchiveConversation(
    currentUserId: string,
    conversationId: string
  ): Promise<ConversationPreview[]> {
    return this.updateConversationFlag(
      currentUserId,
      conversationId,
      (conv) => ({
        ...conv,
        isArchived: !conv.isArchived,
        isPinned: !conv.isArchived ? false : conv.isPinned,
      })
    );
  }

  async deleteConversation(
    currentUserId: string,
    conversationId: string
  ): Promise<ConversationPreview[]> {
    this.activeOwnerId = currentUserId;
    const store = await loadStore(currentUserId);
    const remainingMessages = { ...store.messagesByConv };
    delete remainingMessages[conversationId];
    const nextStore: ChatStore = {
      conversations: store.conversations.filter((c) => c.id !== conversationId),
      messagesByConv: remainingMessages,
    };
    await saveStore(currentUserId, nextStore);
    return buildPreviews(nextStore, currentUserId);
  }

  async hasChatLockPin(currentUserId: string): Promise<boolean> {
    try {
      const pin = await AsyncStorage.getItem(chatLockPinKey(currentUserId));
      return Boolean(pin && /^\d{4}$/.test(pin));
    } catch {
      return false;
    }
  }

  async verifyChatLockPin(
    currentUserId: string,
    pin: string
  ): Promise<boolean> {
    const cleanPin = pin.trim();
    if (!/^\d{4}$/.test(cleanPin)) return false;
    const savedPin = await AsyncStorage.getItem(chatLockPinKey(currentUserId));
    return Boolean(savedPin && savedPin === cleanPin);
  }

  async lockConversation(
    currentUserId: string,
    conversationId: string,
    pin: string
  ): Promise<ConversationPreview[]> {
    const cleanPin = pin.trim();
    if (!/^\d{4}$/.test(cleanPin)) {
      throw new Error('Please enter a valid 4-digit PIN.');
    }
    const savedPin = await AsyncStorage.getItem(chatLockPinKey(currentUserId));
    if (savedPin && savedPin !== cleanPin) {
      throw new Error('Incorrect 4-digit PIN. Use your saved Chat Lock PIN.');
    }
    if (!savedPin) {
      await AsyncStorage.setItem(chatLockPinKey(currentUserId), cleanPin);
    }
    return this.updateConversationFlag(
      currentUserId,
      conversationId,
      (conv) => ({
        ...conv,
        isLocked: true,
        isPinned: false,
        lockedAt: new Date().toISOString(),
      })
    );
  }

  async unlockConversation(
    currentUserId: string,
    conversationId: string
  ): Promise<ConversationPreview[]> {
    return this.updateConversationFlag(
      currentUserId,
      conversationId,
      (conv) => ({
        ...conv,
        isLocked: false,
        lockedAt: undefined,
      })
    );
  }

  async listBlockedUserIds(currentUserId: string): Promise<string[]> {
    try {
      const raw = await AsyncStorage.getItem(blockedUsersKey(currentUserId));
      if (!raw) return [];
      const parsed = JSON.parse(raw) as string[];
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }

  async blockUser(currentUserId: string, peerId: string): Promise<string[]> {
    const current = await this.listBlockedUserIds(currentUserId);
    if (current.includes(peerId)) return current;
    const next = [...current, peerId];
    await AsyncStorage.setItem(
      blockedUsersKey(currentUserId),
      JSON.stringify(next)
    );
    return next;
  }

  async unblockUser(currentUserId: string, peerId: string): Promise<string[]> {
    const current = await this.listBlockedUserIds(currentUserId);
    const next = current.filter((id) => id !== peerId);
    await AsyncStorage.setItem(
      blockedUsersKey(currentUserId),
      JSON.stringify(next)
    );
    return next;
  }

  async generateMockReply(
    conversationId: string,
    peerId: string,
    userPrompt: string
  ): Promise<Message | null> {
    const ownerId = this.resolveOwner(conversationId);
    const store = await loadStore(ownerId);
    const targetConv = store.conversations.find((c) => c.id === conversationId);
    if (targetConv?.isBroadcast) {
      return null;
    }

    const existingMessages = store.messagesByConv[conversationId] ?? [];
    let responderId = peerId;
    let responderFirstName: string | undefined;

    if (targetConv?.isGroup) {
      const members = targetConv.participantIds.filter((id) => id !== ownerId);
      if (members.length === 0) return null;
      responderId = members[existingMessages.length % members.length];
      responderFirstName = SEED_DIRECTORY_USERS.find(
        (u) => u.id === responderId
      )?.displayName.split(' ')[0];
    } else {
      const blocked = await this.listBlockedUserIds(ownerId);
      if (blocked.includes(peerId)) {
        return null;
      }
    }

    const lower = userPrompt.toLowerCase();
    let replyText =
      MOCK_REPLY_POOL[existingMessages.length % MOCK_REPLY_POOL.length];

    if (lower === '__view_once__') {
      replyText = 'Haha nice one-time snap! 👀';
    } else if (lower === '__image_hd__') {
      replyText = 'Wah HD photo eka patta crisp ne! 🔥';
    } else if (lower === '__image__') {
      replyText = 'Patta photo ekak ne! 😍';
    } else if (lower === '__voice__') {
      replyText = 'Voice note eka ahuwa machan, ela! 🎧';
    } else if (lower === '__location__') {
      replyText = 'Got the pin! Mama map eken balagannam 📍';
    } else if (lower === '__contact__') {
      replyText = 'Thanks! Contact eka save kara gaththa 👍';
    } else if (lower === '__document__') {
      replyText = 'Document eka hambuna, check karala kiyannam 📄';
    } else if (
      lower.includes('hi') ||
      lower.includes('hello') ||
      lower.includes('hey')
    ) {
      replyText = 'Hey! Kohomada machan? 😊';
    } else if (lower.includes('kohomada')) {
      replyText = 'Hodai machan! Oya mokada karanne me dawas wala?';
    } else if (lower.includes('chime')) {
      replyText = 'Chime peach UI eka nam supiri! Phase 2 ekath maru wei.';
    }

    const reply: Message = {
      id: `msg-${Date.now()}-reply`,
      conversationId,
      senderId: responderId,
      ...(responderFirstName ? { senderName: responderFirstName } : {}),
      text: replyText,
      createdAt: new Date().toISOString(),
      status: 'delivered',
    };

    const updatedThread = existingMessages.map((msg) =>
      msg.senderId === ownerId ? { ...msg, status: 'read' as const } : msg
    );

    const updatedConversations = store.conversations.map((conv) =>
      conv.id === conversationId
        ? {
            ...conv,
            lastMessageText: responderFirstName
              ? `${responderFirstName}: ${replyText}`
              : replyText,
            lastMessageAt: reply.createdAt,
            lastMessageSenderId: responderId,
          }
        : conv
    );

    await saveStore(ownerId, {
      conversations: updatedConversations,
      messagesByConv: {
        ...store.messagesByConv,
        [conversationId]: [...updatedThread, reply],
      },
    });

    return reply;
  }

  async getBackupInfo(currentUserId: string): Promise<BackupInfo> {
    const [store, backupState] = await Promise.all([
      loadStore(currentUserId),
      loadBackupState(currentUserId),
    ]);
    return summarizeBackup(store, backupState);
  }

  async connectGoogleAccount(
    currentUserId: string,
    googleEmail: string
  ): Promise<BackupInfo> {
    const normalized = googleEmail.trim().toLowerCase();
    if (!normalized || !normalized.includes('@')) {
      throw new Error('Please enter a valid Google email address.');
    }

    const [store, current] = await Promise.all([
      loadStore(currentUserId),
      loadBackupState(currentUserId),
    ]);

    const next: StoredGoogleBackup = {
      ...current,
      googleAccountEmail: normalized,
    };
    await saveBackupState(currentUserId, next);
    return summarizeBackup(store, next);
  }

  async disconnectGoogleAccount(currentUserId: string): Promise<BackupInfo> {
    const [store, current] = await Promise.all([
      loadStore(currentUserId),
      loadBackupState(currentUserId),
    ]);

    const next: StoredGoogleBackup = {
      ...current,
      googleAccountEmail: null,
    };
    await saveBackupState(currentUserId, next);
    return summarizeBackup(store, next);
  }

  async updateBackupSettings(
    currentUserId: string,
    settings: { frequency?: BackupFrequency; wifiOnly?: boolean }
  ): Promise<BackupInfo> {
    const [store, current] = await Promise.all([
      loadStore(currentUserId),
      loadBackupState(currentUserId),
    ]);

    const next: StoredGoogleBackup = {
      ...current,
      frequency: settings.frequency ?? current.frequency,
      wifiOnly: settings.wifiOnly ?? current.wifiOnly,
    };
    await saveBackupState(currentUserId, next);
    return summarizeBackup(store, next);
  }

  async createBackup(currentUserId: string): Promise<BackupInfo> {
    const [store, current] = await Promise.all([
      loadStore(currentUserId),
      loadBackupState(currentUserId),
    ]);

    if (!current.googleAccountEmail) {
      throw new Error('Please connect a Google account first.');
    }

    const next: StoredGoogleBackup = {
      ...current,
      lastBackupAt: new Date().toISOString(),
      snapshot: store,
    };
    await saveBackupState(currentUserId, next);
    return summarizeBackup(store, next);
  }
}

export const chatService: IChatService = new MockChatService();

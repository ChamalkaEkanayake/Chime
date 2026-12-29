import AsyncStorage from '@react-native-async-storage/async-storage';

import type { IChatService } from '@/services/contracts';
import {
  MOCK_REPLY_POOL,
  SEED_DIRECTORY_USERS,
  buildSeedConversations,
  buildSeedMessages,
} from '@/services/mockData';
import type {
  BackupInfo,
  Conversation,
  ConversationPreview,
  Message,
  User,
} from '@/types/chat';

const conversationsKey = (userId: string) => `chime.mock.conversations.${userId}.v1`;
const messagesKey = (userId: string) => `chime.mock.messages.${userId}.v1`;
const backupKey = (userId: string) => `chime.mock.backup.${userId}.v1`;

interface ChatStore {
  conversations: Conversation[];
  messagesByConv: Record<string, Message[]>;
}

interface StoredBackup {
  createdAt: string;
  store: ChatStore;
}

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

function getPeerId(conversation: Conversation, currentUserId: string): string {
  return (
    conversation.participantIds.find((id) => id !== currentUserId) ??
    conversation.participantIds[0]
  );
}

function sortPreviews(previews: ConversationPreview[]): ConversationPreview[] {
  return [...previews].sort((a, b) => {
    const timeA = a.conversation.lastMessageAt
      ? new Date(a.conversation.lastMessageAt).getTime()
      : 0;
    const timeB = b.conversation.lastMessageAt
      ? new Date(b.conversation.lastMessageAt).getTime()
      : 0;
    return timeB - timeA;
  });
}

function summarizeStore(store: ChatStore, lastBackupAt: string | null): BackupInfo {
  const messageCount = Object.values(store.messagesByConv).reduce(
    (sum, msgs) => sum + msgs.length,
    0
  );
  const serialized = JSON.stringify(store);
  return {
    lastBackupAt,
    conversationCount: store.conversations.length,
    messageCount,
    sizeLabel: formatByteSize(serialized.length),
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
    const previews: ConversationPreview[] = [];

    for (const conversation of store.conversations) {
      const peerId = getPeerId(conversation, currentUserId);
      const peer = SEED_DIRECTORY_USERS.find((u) => u.id === peerId);
      if (peer) {
        previews.push({ conversation, peer });
      }
    }

    return sortPreviews(previews);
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

  async listMessages(conversationId: string): Promise<Message[]> {
    const ownerId = this.resolveOwner(conversationId);
    const store = await loadStore(ownerId);
    return store.messagesByConv[conversationId] ?? [];
  }

  async sendMessage(
    conversationId: string,
    senderId: string,
    text: string
  ): Promise<Message> {
    const trimmed = text.trim();
    if (!trimmed) {
      throw new Error('Cannot send an empty message.');
    }

    this.activeOwnerId = senderId;
    const store = await loadStore(senderId);

    const newMessage: Message = {
      id: `msg-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      conversationId,
      senderId,
      text: trimmed,
      createdAt: new Date().toISOString(),
      status: 'delivered',
    };

    const existingMessages = store.messagesByConv[conversationId] ?? [];
    const updatedConversations = store.conversations.map((conv) =>
      conv.id === conversationId
        ? {
            ...conv,
            lastMessageText: trimmed,
            lastMessageAt: newMessage.createdAt,
            lastMessageSenderId: senderId,
            unreadCount: 0,
          }
        : conv
    );

    await saveStore(senderId, {
      conversations: updatedConversations,
      messagesByConv: {
        ...store.messagesByConv,
        [conversationId]: [...existingMessages, newMessage],
      },
    });

    return newMessage;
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

  async generateMockReply(
    conversationId: string,
    peerId: string,
    userText: string
  ): Promise<Message | null> {
    const ownerId = this.resolveOwner(conversationId);
    const store = await loadStore(ownerId);
    const existingMessages = store.messagesByConv[conversationId] ?? [];

    const lower = userText.toLowerCase();
    let replyText =
      MOCK_REPLY_POOL[existingMessages.length % MOCK_REPLY_POOL.length];

    if (lower.includes('hi') || lower.includes('hello') || lower.includes('hey')) {
      replyText = 'Hey! Kohomada machan? 😊';
    } else if (lower.includes('kohomada')) {
      replyText = 'Hodai machan! Oya mokada karanne me dawas wala?';
    } else if (lower.includes('chime')) {
      replyText = 'Chime peach UI eka nam supiri! Phase 2 ekath maru wei.';
    }

    const reply: Message = {
      id: `msg-${Date.now()}-reply`,
      conversationId,
      senderId: peerId,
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
            lastMessageText: replyText,
            lastMessageAt: reply.createdAt,
            lastMessageSenderId: peerId,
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
    const store = await loadStore(currentUserId);
    try {
      const raw = await AsyncStorage.getItem(backupKey(currentUserId));
      if (!raw) {
        return summarizeStore(store, null);
      }
      const parsed = JSON.parse(raw) as StoredBackup;
      return summarizeStore(parsed.store ?? store, parsed.createdAt ?? null);
    } catch {
      return summarizeStore(store, null);
    }
  }

  async createBackup(currentUserId: string): Promise<BackupInfo> {
    const store = await loadStore(currentUserId);
    const createdAt = new Date().toISOString();
    const payload: StoredBackup = { createdAt, store };
    await AsyncStorage.setItem(backupKey(currentUserId), JSON.stringify(payload));
    return summarizeStore(store, createdAt);
  }

  async exportBackupJson(currentUserId: string): Promise<string> {
    const store = await loadStore(currentUserId);
    return JSON.stringify(
      {
        app: 'Chime',
        exportedAt: new Date().toISOString(),
        userId: currentUserId,
        ...store,
      },
      null,
      2
    );
  }
}

export const chatService: IChatService = new MockChatService();

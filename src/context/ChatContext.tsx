import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';

import { useAuth } from '@/context/AuthContext';
import { chatService, getMessagePreviewText } from '@/services/mockChatService';
import type {
  BackupFrequency,
  BackupInfo,
  ConversationPreview,
  DeleteMessageMode,
  Message,
  SendMessageOptions,
  StarredMessageItem,
  User,
} from '@/types/chat';

interface ChatContextValue {
  conversations: ConversationPreview[];
  directoryUsers: User[];
  messagesByConversation: Record<string, Message[]>;
  typingConversationIds: Record<string, boolean>;
  backupInfo: BackupInfo | null;
  isLoadingChats: boolean;
  isBackingUp: boolean;
  refreshConversations: () => Promise<void>;
  loadMessages: (conversationId: string) => Promise<void>;
  startChatWithUser: (peerId: string) => Promise<ConversationPreview>;
  createGroup: (
    name: string,
    memberIds: string[]
  ) => Promise<ConversationPreview>;
  createBroadcastList: (
    name: string,
    recipientIds: string[]
  ) => Promise<ConversationPreview>;
  sendMessage: (
    conversationId: string,
    options: SendMessageOptions
  ) => Promise<void>;
  editMessage: (
    conversationId: string,
    messageId: string,
    newText: string
  ) => Promise<void>;
  forwardMessage: (
    message: Message,
    targetConversationIds: string[],
    targetUserIds?: string[]
  ) => Promise<number>;
  toggleReaction: (
    conversationId: string,
    messageId: string,
    emoji: string
  ) => Promise<void>;
  deleteMessage: (
    conversationId: string,
    messageId: string,
    mode: DeleteMessageMode
  ) => Promise<void>;
  markViewOnceOpened: (
    conversationId: string,
    messageId: string
  ) => Promise<void>;
  markConversationRead: (conversationId: string) => Promise<void>;
  markAllConversationsRead: () => Promise<void>;
  blockedUserIds: string[];
  starredMessages: StarredMessageItem[];
  toggleStarMessage: (
    conversationId: string,
    messageId: string
  ) => Promise<void>;
  togglePinConversation: (conversationId: string) => Promise<void>;
  toggleMuteConversation: (conversationId: string) => Promise<void>;
  toggleArchiveConversation: (conversationId: string) => Promise<void>;
  deleteConversation: (conversationId: string) => Promise<void>;
  hasChatLockPin: boolean;
  verifyChatLockPin: (pin: string) => Promise<boolean>;
  lockConversation: (conversationId: string, pin: string) => Promise<void>;
  unlockConversation: (conversationId: string) => Promise<void>;
  blockUser: (peerId: string) => Promise<void>;
  unblockUser: (peerId: string) => Promise<void>;
  refreshBackupInfo: () => Promise<void>;
  connectGoogleAccount: (googleEmail: string) => Promise<BackupInfo>;
  disconnectGoogleAccount: () => Promise<BackupInfo>;
  updateBackupSettings: (settings: {
    frequency?: BackupFrequency;
    wifiOnly?: boolean;
  }) => Promise<BackupInfo>;
  runChatBackup: () => Promise<BackupInfo>;
}

const ChatContext = createContext<ChatContextValue | null>(null);

export function ChatProvider({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  const [conversations, setConversations] = useState<ConversationPreview[]>([]);
  const [directoryUsers, setDirectoryUsers] = useState<User[]>([]);
  const [blockedUserIds, setBlockedUserIds] = useState<string[]>([]);
  const [hasChatLockPin, setHasChatLockPin] = useState(false);
  const [starredMessages, setStarredMessages] = useState<StarredMessageItem[]>(
    []
  );
  const [messagesByConversation, setMessagesByConversation] = useState<
    Record<string, Message[]>
  >({});
  const [typingConversationIds, setTypingConversationIds] = useState<
    Record<string, boolean>
  >({});
  const [backupInfo, setBackupInfo] = useState<BackupInfo | null>(null);
  const [isLoadingChats, setIsLoadingChats] = useState(false);
  const [isBackingUp, setIsBackingUp] = useState(false);

  const timersRef = useRef<ReturnType<typeof setTimeout>[]>([]);

  const clearTimers = useCallback(() => {
    for (const timer of timersRef.current) {
      clearTimeout(timer);
    }
    timersRef.current = [];
  }, []);

  const refreshConversations = useCallback(async () => {
    if (!user) {
      setConversations([]);
      setDirectoryUsers([]);
      setBlockedUserIds([]);
      setHasChatLockPin(false);
      setStarredMessages([]);
      setMessagesByConversation({});
      setTypingConversationIds({});
      setBackupInfo(null);
      return;
    }

    setIsLoadingChats(true);
    try {
      const [convList, usersList, blockedIds, starredList, backup, hasPin] =
        await Promise.all([
          chatService.listConversations(user.id),
          chatService.listUsers(user.id),
          chatService.listBlockedUserIds(user.id),
          chatService.listStarredMessages(user.id),
          chatService.getBackupInfo(user.id),
          chatService.hasChatLockPin(user.id),
        ]);
      setConversations(convList);
      setDirectoryUsers(usersList);
      setBlockedUserIds(blockedIds);
      setHasChatLockPin(hasPin);
      setStarredMessages(starredList);
      setTypingConversationIds({});
      setBackupInfo(backup);
    } finally {
      setIsLoadingChats(false);
    }
  }, [user]);

  useEffect(() => {
    let active = true;
    clearTimers();

    const syncUserChats = async () => {
      if (!user) {
        await Promise.resolve();
        if (!active) return;
        setConversations([]);
        setDirectoryUsers([]);
        setBlockedUserIds([]);
        setHasChatLockPin(false);
        setStarredMessages([]);
        setMessagesByConversation({});
        setTypingConversationIds({});
        setBackupInfo(null);
        return;
      }

      const [convList, usersList, blockedIds, starredList, backup, hasPin] =
        await Promise.all([
          chatService.listConversations(user.id),
          chatService.listUsers(user.id),
          chatService.listBlockedUserIds(user.id),
          chatService.listStarredMessages(user.id),
          chatService.getBackupInfo(user.id),
          chatService.hasChatLockPin(user.id),
        ]);
      if (!active) return;
      setConversations(convList);
      setDirectoryUsers(usersList);
      setBlockedUserIds(blockedIds);
      setHasChatLockPin(hasPin);
      setStarredMessages(starredList);
      setTypingConversationIds({});
      setBackupInfo(backup);
    };

    void syncUserChats();
    return () => {
      active = false;
      clearTimers();
    };
  }, [user, clearTimers]);

  const loadMessages = useCallback(async (conversationId: string) => {
    const msgs = await chatService.listMessages(conversationId);
    setMessagesByConversation((prev) => ({
      ...prev,
      [conversationId]: msgs,
    }));
  }, []);

  const markConversationRead = useCallback(async (conversationId: string) => {
    await chatService.markConversationRead(conversationId);
    setConversations((prev) =>
      prev.map((item) =>
        item.conversation.id === conversationId
          ? { ...item, conversation: { ...item.conversation, unreadCount: 0 } }
          : item
      )
    );
  }, []);

  const startChatWithUser = useCallback(
    async (peerId: string) => {
      if (!user) {
        throw new Error('You must be signed in to start a chat.');
      }
      const preview = await chatService.getOrCreateConversation(user.id, peerId);
      const msgs = await chatService.listMessages(preview.conversation.id);

      setMessagesByConversation((prev) => ({
        ...prev,
        [preview.conversation.id]: msgs,
      }));

      setConversations((prev) => {
        const exists = prev.some(
          (item) => item.conversation.id === preview.conversation.id
        );
        if (exists) return prev;
        return [preview, ...prev];
      });

      return preview;
    },
    [user]
  );

  const createGroup = useCallback(
    async (name: string, memberIds: string[]) => {
      if (!user) {
        throw new Error('You must be signed in to create a group.');
      }
      const preview = await chatService.createGroupConversation(
        user.id,
        name,
        memberIds
      );
      setMessagesByConversation((prev) => ({
        ...prev,
        [preview.conversation.id]: [],
      }));
      setConversations((prev) => [preview, ...prev]);
      return preview;
    },
    [user]
  );

  const createBroadcastList = useCallback(
    async (name: string, recipientIds: string[]) => {
      if (!user) {
        throw new Error('You must be signed in to create a broadcast list.');
      }
      const preview = await chatService.createBroadcastList(
        user.id,
        name,
        recipientIds
      );
      setMessagesByConversation((prev) => ({
        ...prev,
        [preview.conversation.id]: [],
      }));
      setConversations((prev) => [preview, ...prev]);
      return preview;
    },
    [user]
  );

  const sendMessage = useCallback(
    async (conversationId: string, options: SendMessageOptions) => {
      if (!user) return;
      const trimmed = (options.text ?? '').trim();
      if (
        !trimmed &&
        !options.imageUri &&
        !options.voiceNote &&
        !options.location &&
        !options.contact &&
        !options.document
      ) {
        return;
      }

      const sent = await chatService.sendMessage(conversationId, user.id, {
        ...options,
        text: trimmed,
      });

      const previewText = getMessagePreviewText(sent);

      setMessagesByConversation((prev) => ({
        ...prev,
        [conversationId]: [...(prev[conversationId] ?? []), sent],
      }));

      setConversations((prev) => {
        const updated = prev.map((item) =>
          item.conversation.id === conversationId
            ? {
                ...item,
                conversation: {
                  ...item.conversation,
                  lastMessageText: previewText,
                  lastMessageAt: sent.createdAt,
                  lastMessageSenderId: user.id,
                  unreadCount: 0,
                },
              }
            : item
        );
        return updated.sort((a, b) => {
          const tA = a.conversation.lastMessageAt
            ? new Date(a.conversation.lastMessageAt).getTime()
            : 0;
          const tB = b.conversation.lastMessageAt
            ? new Date(b.conversation.lastMessageAt).getTime()
            : 0;
          return tB - tA;
        });
      });

      const targetPreview = conversations.find(
        (c) => c.conversation.id === conversationId
      );
      if (!targetPreview) return;

      if (targetPreview.conversation.isBroadcast) {
        const refreshedConvs = await chatService.listConversations(user.id);
        setConversations(refreshedConvs);
        return;
      }

      const replyPrompt = options.voiceNote
        ? '__voice__'
        : options.location
          ? '__location__'
          : options.contact
            ? '__contact__'
            : options.document
              ? '__document__'
              : options.isViewOnce
                ? '__view_once__'
                : options.imageUri && options.isHD && !trimmed
                  ? '__image_hd__'
                  : options.imageUri && !trimmed
                    ? '__image__'
                    : trimmed;

      const typingTimer = setTimeout(() => {
        setTypingConversationIds((prev) => ({ ...prev, [conversationId]: true }));
      }, 450);

      const replyTimer = setTimeout(async () => {
        const reply = await chatService.generateMockReply(
          conversationId,
          targetPreview.peer.id,
          replyPrompt
        );
        setTypingConversationIds((prev) => ({ ...prev, [conversationId]: false }));
        if (!reply) return;

        const refreshedMsgs = await chatService.listMessages(conversationId);
        setMessagesByConversation((prev) => ({
          ...prev,
          [conversationId]: refreshedMsgs,
        }));

        const [refreshedConvs, backup] = await Promise.all([
          chatService.listConversations(user.id),
          chatService.getBackupInfo(user.id),
        ]);
        setConversations(refreshedConvs);
        setBackupInfo(backup);
      }, 1500);

      timersRef.current.push(typingTimer, replyTimer);
    },
    [user, conversations]
  );

  const editMessage = useCallback(
    async (conversationId: string, messageId: string, newText: string) => {
      if (!user) return;
      const updatedMessages = await chatService.editMessage(
        conversationId,
        messageId,
        newText
      );
      setMessagesByConversation((prev) => ({
        ...prev,
        [conversationId]: updatedMessages,
      }));
      const [refreshedConvs, starredList, backup] = await Promise.all([
        chatService.listConversations(user.id),
        chatService.listStarredMessages(user.id),
        chatService.getBackupInfo(user.id),
      ]);
      setConversations(refreshedConvs);
      setStarredMessages(starredList);
      setBackupInfo(backup);
    },
    [user]
  );

  const forwardMessage = useCallback(
    async (
      message: Message,
      targetConversationIds: string[],
      targetUserIds: string[] = []
    ): Promise<number> => {
      if (!user || message.isDeletedForEveryone || message.isViewOnce) {
        return 0;
      }

      const resolvedConvIds = new Set<string>(targetConversationIds);
      for (const peerId of targetUserIds) {
        const preview = await chatService.getOrCreateConversation(
          user.id,
          peerId
        );
        if (!preview.conversation.isLocked) {
          resolvedConvIds.add(preview.conversation.id);
        }
      }

      const options: SendMessageOptions = {
        text: message.text,
        imageUri: message.imageUri,
        imageEdits: message.imageEdits,
        isHD: message.isHD,
        voiceNote: message.voiceNote,
        location: message.location,
        contact: message.contact,
        document: message.document,
        isForwarded: true,
      };

      const targetIds = Array.from(resolvedConvIds);
      const sentEntries: { convId: string; sent: Message }[] = [];

      for (const convId of targetIds) {
        const sent = await chatService.sendMessage(convId, user.id, options);
        sentEntries.push({ convId, sent });
      }

      if (sentEntries.length > 0) {
        setMessagesByConversation((prev) => {
          const next = { ...prev };
          for (const { convId, sent } of sentEntries) {
            if (next[convId]) {
              next[convId] = [...next[convId], sent];
            }
          }
          return next;
        });

        const [refreshedConvs, backup] = await Promise.all([
          chatService.listConversations(user.id),
          chatService.getBackupInfo(user.id),
        ]);
        setConversations(refreshedConvs);
        setBackupInfo(backup);
      }

      return sentEntries.length;
    },
    [user]
  );

  const toggleReaction = useCallback(
    async (conversationId: string, messageId: string, emoji: string) => {
      if (!user) return;
      const updatedMessages = await chatService.toggleReaction(
        conversationId,
        messageId,
        user.id,
        emoji
      );
      setMessagesByConversation((prev) => ({
        ...prev,
        [conversationId]: updatedMessages,
      }));
    },
    [user]
  );

  const deleteMessage = useCallback(
    async (
      conversationId: string,
      messageId: string,
      mode: DeleteMessageMode
    ) => {
      if (!user) return;
      const updatedMessages = await chatService.deleteMessage(
        conversationId,
        messageId,
        mode
      );
      setMessagesByConversation((prev) => ({
        ...prev,
        [conversationId]: updatedMessages,
      }));

      const [refreshedConvs, starredList, backup] = await Promise.all([
        chatService.listConversations(user.id),
        chatService.listStarredMessages(user.id),
        chatService.getBackupInfo(user.id),
      ]);
      setConversations(refreshedConvs);
      setStarredMessages(starredList);
      setBackupInfo(backup);
    },
    [user]
  );

  const toggleStarMessage = useCallback(
    async (conversationId: string, messageId: string) => {
      if (!user) return;
      const updatedMessages = await chatService.toggleStarMessage(
        conversationId,
        messageId
      );
      setMessagesByConversation((prev) => ({
        ...prev,
        [conversationId]: updatedMessages,
      }));
      const starredList = await chatService.listStarredMessages(user.id);
      setStarredMessages(starredList);
    },
    [user]
  );

  const markViewOnceOpened = useCallback(
    async (conversationId: string, messageId: string) => {
      if (!user) return;
      const updatedMessages = await chatService.markViewOnceOpened(
        conversationId,
        messageId
      );
      setMessagesByConversation((prev) => ({
        ...prev,
        [conversationId]: updatedMessages,
      }));
      const refreshedConvs = await chatService.listConversations(user.id);
      setConversations(refreshedConvs);
    },
    [user]
  );

  const markAllConversationsRead = useCallback(async () => {
    if (!user) return;
    const next = await chatService.markAllConversationsRead(user.id);
    setConversations(next);
  }, [user]);

  const togglePinConversation = useCallback(
    async (conversationId: string) => {
      if (!user) return;
      const next = await chatService.togglePinConversation(
        user.id,
        conversationId
      );
      setConversations(next);
    },
    [user]
  );

  const toggleMuteConversation = useCallback(
    async (conversationId: string) => {
      if (!user) return;
      const next = await chatService.toggleMuteConversation(
        user.id,
        conversationId
      );
      setConversations(next);
    },
    [user]
  );

  const toggleArchiveConversation = useCallback(
    async (conversationId: string) => {
      if (!user) return;
      const next = await chatService.toggleArchiveConversation(
        user.id,
        conversationId
      );
      setConversations(next);
    },
    [user]
  );

  const deleteConversation = useCallback(
    async (conversationId: string) => {
      if (!user) return;
      const next = await chatService.deleteConversation(
        user.id,
        conversationId
      );
      setConversations(next);
      setMessagesByConversation((prev) => {
        const copy = { ...prev };
        delete copy[conversationId];
        return copy;
      });
      const [starredList, backup] = await Promise.all([
        chatService.listStarredMessages(user.id),
        chatService.getBackupInfo(user.id),
      ]);
      setStarredMessages(starredList);
      setBackupInfo(backup);
    },
    [user]
  );

  const verifyChatLockPin = useCallback(
    async (pin: string) => {
      if (!user) return false;
      return chatService.verifyChatLockPin(user.id, pin);
    },
    [user]
  );

  const lockConversation = useCallback(
    async (conversationId: string, pin: string) => {
      if (!user) return;
      const next = await chatService.lockConversation(
        user.id,
        conversationId,
        pin
      );
      setConversations(next);
      setHasChatLockPin(true);
    },
    [user]
  );

  const unlockConversation = useCallback(
    async (conversationId: string) => {
      if (!user) return;
      const next = await chatService.unlockConversation(
        user.id,
        conversationId
      );
      setConversations(next);
    },
    [user]
  );

  const blockUser = useCallback(
    async (peerId: string) => {
      if (!user) return;
      const next = await chatService.blockUser(user.id, peerId);
      setBlockedUserIds(next);
    },
    [user]
  );

  const unblockUser = useCallback(
    async (peerId: string) => {
      if (!user) return;
      const next = await chatService.unblockUser(user.id, peerId);
      setBlockedUserIds(next);
    },
    [user]
  );

  const refreshBackupInfo = useCallback(async () => {
    if (!user) return;
    const backup = await chatService.getBackupInfo(user.id);
    setBackupInfo(backup);
  }, [user]);

  const connectGoogleAccount = useCallback(
    async (googleEmail: string) => {
      if (!user) {
        throw new Error('You must be signed in to link a Google account.');
      }
      const info = await chatService.connectGoogleAccount(user.id, googleEmail);
      setBackupInfo(info);
      return info;
    },
    [user]
  );

  const disconnectGoogleAccount = useCallback(async () => {
    if (!user) {
      throw new Error('You must be signed in.');
    }
    const info = await chatService.disconnectGoogleAccount(user.id);
    setBackupInfo(info);
    return info;
  }, [user]);

  const updateBackupSettings = useCallback(
    async (settings: { frequency?: BackupFrequency; wifiOnly?: boolean }) => {
      if (!user) {
        throw new Error('You must be signed in.');
      }
      const info = await chatService.updateBackupSettings(user.id, settings);
      setBackupInfo(info);
      return info;
    },
    [user]
  );

  const runChatBackup = useCallback(async () => {
    if (!user) {
      throw new Error('You must be signed in to back up chats.');
    }
    setIsBackingUp(true);
    try {
      const info = await chatService.createBackup(user.id);
      setBackupInfo(info);
      return info;
    } finally {
      setIsBackingUp(false);
    }
  }, [user]);

  const value = useMemo<ChatContextValue>(
    () => ({
      conversations,
      directoryUsers,
      messagesByConversation,
      typingConversationIds,
      backupInfo,
      isLoadingChats,
      isBackingUp,
      refreshConversations,
      loadMessages,
      startChatWithUser,
      createGroup,
      createBroadcastList,
      sendMessage,
      editMessage,
      forwardMessage,
      toggleReaction,
      deleteMessage,
      markViewOnceOpened,
      markConversationRead,
      markAllConversationsRead,
      blockedUserIds,
      starredMessages,
      toggleStarMessage,
      togglePinConversation,
      toggleMuteConversation,
      toggleArchiveConversation,
      deleteConversation,
      hasChatLockPin,
      verifyChatLockPin,
      lockConversation,
      unlockConversation,
      blockUser,
      unblockUser,
      refreshBackupInfo,
      connectGoogleAccount,
      disconnectGoogleAccount,
      updateBackupSettings,
      runChatBackup,
    }),
    [
      conversations,
      directoryUsers,
      messagesByConversation,
      typingConversationIds,
      backupInfo,
      isLoadingChats,
      isBackingUp,
      refreshConversations,
      loadMessages,
      startChatWithUser,
      createGroup,
      createBroadcastList,
      sendMessage,
      editMessage,
      forwardMessage,
      toggleReaction,
      deleteMessage,
      markViewOnceOpened,
      markConversationRead,
      markAllConversationsRead,
      blockedUserIds,
      starredMessages,
      toggleStarMessage,
      togglePinConversation,
      toggleMuteConversation,
      toggleArchiveConversation,
      deleteConversation,
      hasChatLockPin,
      verifyChatLockPin,
      lockConversation,
      unlockConversation,
      blockUser,
      unblockUser,
      refreshBackupInfo,
      connectGoogleAccount,
      disconnectGoogleAccount,
      updateBackupSettings,
      runChatBackup,
    ]
  );

  return <ChatContext.Provider value={value}>{children}</ChatContext.Provider>;
}

export function useChat(): ChatContextValue {
  const ctx = useContext(ChatContext);
  if (!ctx) {
    throw new Error('useChat must be used within a ChatProvider');
  }
  return ctx;
}

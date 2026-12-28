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
import { chatService } from '@/services/mockChatService';
import type { ConversationPreview, Message, User } from '@/types/chat';

interface ChatContextValue {
  conversations: ConversationPreview[];
  directoryUsers: User[];
  messagesByConversation: Record<string, Message[]>;
  typingConversationIds: Record<string, boolean>;
  isLoadingChats: boolean;
  refreshConversations: () => Promise<void>;
  loadMessages: (conversationId: string) => Promise<void>;
  startChatWithUser: (peerId: string) => Promise<ConversationPreview>;
  sendMessage: (conversationId: string, text: string) => Promise<void>;
  markConversationRead: (conversationId: string) => Promise<void>;
}

const ChatContext = createContext<ChatContextValue | null>(null);

export function ChatProvider({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  const [conversations, setConversations] = useState<ConversationPreview[]>([]);
  const [directoryUsers, setDirectoryUsers] = useState<User[]>([]);
  const [messagesByConversation, setMessagesByConversation] = useState<
    Record<string, Message[]>
  >({});
  const [typingConversationIds, setTypingConversationIds] = useState<
    Record<string, boolean>
  >({});
  const [isLoadingChats, setIsLoadingChats] = useState(false);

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
      setMessagesByConversation({});
      setTypingConversationIds({});
      return;
    }

    setIsLoadingChats(true);
    try {
      const [convList, usersList] = await Promise.all([
        chatService.listConversations(user.id),
        chatService.listUsers(user.id),
      ]);
      setConversations(convList);
      setDirectoryUsers(usersList);
      setTypingConversationIds({});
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
        setMessagesByConversation({});
        setTypingConversationIds({});
        return;
      }

      const [convList, usersList] = await Promise.all([
        chatService.listConversations(user.id),
        chatService.listUsers(user.id),
      ]);
      if (!active) return;
      setConversations(convList);
      setDirectoryUsers(usersList);
      setTypingConversationIds({});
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

  const markConversationRead = useCallback(
    async (conversationId: string) => {
      await chatService.markConversationRead(conversationId);
      setConversations((prev) =>
        prev.map((item) =>
          item.conversation.id === conversationId
            ? { ...item, conversation: { ...item.conversation, unreadCount: 0 } }
            : item
        )
      );
    },
    []
  );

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

  const sendMessage = useCallback(
    async (conversationId: string, text: string) => {
      if (!user) return;
      const trimmed = text.trim();
      if (!trimmed) return;

      const sent = await chatService.sendMessage(conversationId, user.id, trimmed);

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
                  lastMessageText: sent.text,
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

      // Simulated friend reply for interactive Phase 1 testing
      const targetPreview = conversations.find(
        (c) => c.conversation.id === conversationId
      );
      if (!targetPreview) return;

      const typingTimer = setTimeout(() => {
        setTypingConversationIds((prev) => ({ ...prev, [conversationId]: true }));
      }, 450);

      const replyTimer = setTimeout(async () => {
        const reply = await chatService.generateMockReply(
          conversationId,
          targetPreview.peer.id,
          trimmed
        );
        setTypingConversationIds((prev) => ({ ...prev, [conversationId]: false }));
        if (!reply) return;

        const refreshedMsgs = await chatService.listMessages(conversationId);
        setMessagesByConversation((prev) => ({
          ...prev,
          [conversationId]: refreshedMsgs,
        }));

        const refreshedConvs = await chatService.listConversations(user.id);
        setConversations(refreshedConvs);
      }, 1500);

      timersRef.current.push(typingTimer, replyTimer);
    },
    [user, conversations]
  );

  const value = useMemo<ChatContextValue>(
    () => ({
      conversations,
      directoryUsers,
      messagesByConversation,
      typingConversationIds,
      isLoadingChats,
      refreshConversations,
      loadMessages,
      startChatWithUser,
      sendMessage,
      markConversationRead,
    }),
    [
      conversations,
      directoryUsers,
      messagesByConversation,
      typingConversationIds,
      isLoadingChats,
      refreshConversations,
      loadMessages,
      startChatWithUser,
      sendMessage,
      markConversationRead,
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

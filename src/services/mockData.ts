import type { Conversation, Message, User } from '@/types/chat';

export const DEMO_ACCOUNT_CREDENTIALS = {
  email: 'kavindu@chime.lk',
  password: 'chime123',
} as const;

export const AVATAR_PALETTE = [
  '#F67D5C',
  '#E07A5F',
  '#F2A65A',
  '#D46A4E',
  '#8C5E58',
  '#E5989B',
] as const;

export interface StoredMockAccount {
  user: User;
  password: string;
}

const minutesAgo = (mins: number) =>
  new Date(Date.now() - mins * 60 * 1000).toISOString();

export const SEED_DEMO_ACCOUNT: StoredMockAccount = {
  password: DEMO_ACCOUNT_CREDENTIALS.password,
  user: {
    id: 'user-kavindu',
    email: DEMO_ACCOUNT_CREDENTIALS.email,
    displayName: 'Kavindu Perera',
    username: 'kavindu',
    avatarColor: '#F67D5C',
    bio: 'Colombo • Building Chime',
    isOnline: true,
  },
};

export const SEED_DIRECTORY_USERS: User[] = [
  {
    id: 'user-nethmi',
    email: 'nethmi@chime.lk',
    displayName: 'Nethmi Silva',
    username: 'nethmi_s',
    avatarColor: '#E07A5F',
    bio: 'Coffee & code in Colombo 03',
    isOnline: true,
  },
  {
    id: 'user-tharindu',
    email: 'tharindu@chime.lk',
    displayName: 'Tharindu Jayasinghe',
    username: 'tharindu_j',
    avatarColor: '#F2A65A',
    bio: 'Kandy -> Colombo weekends',
    isOnline: true,
  },
  {
    id: 'user-amaya',
    email: 'amaya@chime.lk',
    displayName: 'Amaya Fernando',
    username: 'amaya_f',
    avatarColor: '#D46A4E',
    bio: 'UI/UX Designer',
    isOnline: false,
    lastSeen: 'today at 7:40 PM',
  },
  {
    id: 'user-dinesh',
    email: 'dinesh@chime.lk',
    displayName: 'Dinesh Bandara',
    username: 'dinesh_b',
    avatarColor: '#8C5E58',
    bio: 'Cricket & Galle Fort sunsets',
    isOnline: false,
    lastSeen: 'yesterday',
  },
  {
    id: 'user-shenali',
    email: 'shenali@chime.lk',
    displayName: 'Shenali De Mel',
    username: 'shenali',
    avatarColor: '#E5989B',
    bio: 'Always up for koththu',
    isOnline: true,
  },
  {
    id: 'user-raveen',
    email: 'raveen@chime.lk',
    displayName: 'Raveen Wickramasinghe',
    username: 'raveen_w',
    avatarColor: '#F67D5C',
    bio: 'Moratuwa • Photography',
    isOnline: false,
    lastSeen: '2 hours ago',
  },
];

export const buildSeedConversations = (currentUserId: string): Conversation[] => [
  {
    id: `conv-${currentUserId}-user-nethmi`,
    participantIds: [currentUserId, 'user-nethmi'],
    lastMessageText: 'Kohomada machan? Heta Galle Face eke set wemu da?',
    lastMessageAt: minutesAgo(4),
    lastMessageSenderId: 'user-nethmi',
    unreadCount: 2,
  },
  {
    id: `conv-${currentUserId}-user-amaya`,
    participantIds: [currentUserId, 'user-amaya'],
    lastMessageText: 'Peach theme eka nam patta clean wela thiyenawa!',
    lastMessageAt: minutesAgo(38),
    lastMessageSenderId: 'user-amaya',
    unreadCount: 1,
  },
  {
    id: `conv-${currentUserId}-user-tharindu`,
    participantIds: [currentUserId, 'user-tharindu'],
    lastMessageText: 'Hari machan, Kandy train eka 5.55 PM ta!',
    lastMessageAt: minutesAgo(140),
    lastMessageSenderId: currentUserId,
    unreadCount: 0,
  },
  {
    id: `conv-${currentUserId}-user-dinesh`,
    participantIds: [currentUserId, 'user-dinesh'],
    lastMessageText: 'Match eka baluwada? Last over eka maru ne!',
    lastMessageAt: minutesAgo(60 * 22),
    lastMessageSenderId: 'user-dinesh',
    unreadCount: 0,
  },
];

export const buildSeedMessages = (
  currentUserId: string
): Record<string, Message[]> => ({
  [`conv-${currentUserId}-user-nethmi`]: [
    {
      id: 'msg-nethmi-0a',
      conversationId: `conv-${currentUserId}-user-nethmi`,
      senderId: 'user-nethmi',
      text: 'Machan, lecture notes tika drive eke upload kala.',
      createdAt: minutesAgo(60 * 52),
      status: 'read',
    },
    {
      id: 'msg-nethmi-0b',
      conversationId: `conv-${currentUserId}-user-nethmi`,
      senderId: currentUserId,
      text: 'Thanks Nethmi! Mama download karagatta.',
      createdAt: minutesAgo(60 * 26),
      status: 'read',
    },
    {
      id: 'msg-nethmi-1',
      conversationId: `conv-${currentUserId}-user-nethmi`,
      senderId: 'user-nethmi',
      text: 'Ado machan! Chime aluth build eka wada karanawada?',
      createdAt: minutesAgo(18),
      status: 'read',
    },
    {
      id: 'msg-nethmi-2',
      conversationId: `conv-${currentUserId}-user-nethmi`,
      senderId: currentUserId,
      text: 'Ow ow! Dan PC browser eken test karana gaman inne.',
      createdAt: minutesAgo(12),
      status: 'read',
      reactions: [{ emoji: '❤️', userId: 'user-nethmi' }],
    },
    {
      id: 'msg-nethmi-3',
      conversationId: `conv-${currentUserId}-user-nethmi`,
      senderId: 'user-nethmi',
      text: 'Niyamai! Light & dark mode dekama maru athi.',
      createdAt: minutesAgo(6),
      status: 'delivered',
    },
    {
      id: 'msg-nethmi-4',
      conversationId: `conv-${currentUserId}-user-nethmi`,
      senderId: 'user-nethmi',
      text: 'Kohomada machan? Heta Galle Face eke set wemu da?',
      createdAt: minutesAgo(4),
      status: 'delivered',
    },
  ],
  [`conv-${currentUserId}-user-amaya`]: [
    {
      id: 'msg-amaya-1',
      conversationId: `conv-${currentUserId}-user-amaya`,
      senderId: currentUserId,
      text: 'Amaya, aluth Chime logo ekai peach palette ekai kohomada?',
      createdAt: minutesAgo(45),
      status: 'read',
    },
    {
      id: 'msg-amaya-2',
      conversationId: `conv-${currentUserId}-user-amaya`,
      senderId: 'user-amaya',
      text: 'Peach theme eka nam patta clean wela thiyenawa!',
      createdAt: minutesAgo(38),
      status: 'delivered',
    },
  ],
  [`conv-${currentUserId}-user-tharindu`]: [
    {
      id: 'msg-tharindu-1',
      conversationId: `conv-${currentUserId}-user-tharindu`,
      senderId: 'user-tharindu',
      text: 'Weekend eke Kandy enawada?',
      createdAt: minutesAgo(160),
      status: 'read',
    },
    {
      id: 'msg-tharindu-2',
      conversationId: `conv-${currentUserId}-user-tharindu`,
      senderId: currentUserId,
      text: 'Hari machan, Kandy train eka 5.55 PM ta!',
      createdAt: minutesAgo(140),
      status: 'read',
      isStarred: true,
      starredAt: minutesAgo(120),
    },
  ],
  [`conv-${currentUserId}-user-dinesh`]: [
    {
      id: 'msg-dinesh-1',
      conversationId: `conv-${currentUserId}-user-dinesh`,
      senderId: 'user-dinesh',
      text: 'Match eka baluwada? Last over eka maru ne!',
      createdAt: minutesAgo(60 * 22),
      status: 'read',
    },
  ],
});

export const MOCK_REPLY_POOL = [
  'Hari machan, ela!',
  'Patta! Mama poddak balala kiyannam.',
  'Ow eka aththa 😄',
  'Chime UI eka harima smooth ne!',
  'Sure, hawasa 6ta wage katha karamu.',
  'Ado maru ne, keep it up!',
];

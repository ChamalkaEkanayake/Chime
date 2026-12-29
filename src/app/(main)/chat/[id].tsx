import { useLocalSearchParams, useRouter } from 'expo-router';
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ChatThread } from '@/components/ChatThread';
import { radii, spacing } from '@/constants/theme';
import { useChat } from '@/context/ChatContext';
import { useTheme } from '@/context/ThemeContext';

export default function MobileChatScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { colors } = useTheme();
  const { conversations } = useChat();

  const preview = conversations.find((c) => c.conversation.id === id);

  const handleBack = () => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/');
    }
  };

  if (!preview) {
    return (
      <SafeAreaView
        style={[styles.fallback, { backgroundColor: colors.background }]}
      >
        <View style={styles.fallbackCard}>
          <Text style={[styles.fallbackTitle, { color: colors.text }]}>
            Conversation not found
          </Text>
          <Pressable
            onPress={() => router.replace('/')}
            style={[
              styles.backPill,
              { backgroundColor: colors.primary },
            ]}
          >
            <Text style={styles.backPillText}>Back to Chats</Text>
          </Pressable>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView
      style={[styles.safe, { backgroundColor: colors.surface }]}
    >
      <ChatThread
        key={preview.conversation.id}
        preview={preview}
        showBackButton
        onBack={handleBack}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
  },
  fallback: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.xl,
  },
  fallbackCard: {
    alignItems: 'center',
    gap: spacing.md,
  },
  fallbackTitle: {
    fontSize: 17,
    fontWeight: '700',
  },
  backPill: {
    paddingHorizontal: spacing.lg,
    paddingVertical: 10,
    borderRadius: radii.full,
  },
  backPillText: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
});

import Ionicons from '@expo/vector-icons/Ionicons';
import { LinearGradient } from 'expo-linear-gradient';
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { radii, spacing } from '@/constants/theme';
import { useTheme } from '@/context/ThemeContext';
import type { Message } from '@/types/chat';
import { formatMessageTime } from '@/utils/formatTime';

interface MessageBubbleProps {
  message: Message;
  isMine: boolean;
  readReceiptsEnabled?: boolean;
}

export function MessageBubble({
  message,
  isMine,
  readReceiptsEnabled = true,
}: MessageBubbleProps) {
  const { colors } = useTheme();
  const timeText = formatMessageTime(message.createdAt);

  if (isMine) {
    return (
      <View style={[styles.row, styles.rowMine]}>
        <LinearGradient
          colors={[colors.bubbleSentStart, colors.bubbleSentEnd]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={[styles.bubble, styles.bubbleMine]}
        >
          <Text style={[styles.text, { color: colors.bubbleSentText }]}>
            {message.text}
          </Text>
          <View style={styles.metaRow}>
            <Text style={[styles.time, { color: colors.bubbleSentMeta }]}>
              {timeText}
            </Text>
            <Ionicons
              name={message.status === 'sent' ? 'checkmark' : 'checkmark-done'}
              size={14}
              color={
                readReceiptsEnabled && message.status === 'read'
                  ? '#FFF6D6'
                  : colors.bubbleSentMeta
              }
            />
          </View>
        </LinearGradient>
      </View>
    );
  }

  return (
    <View style={[styles.row, styles.rowPeer]}>
      <View
        style={[
          styles.bubble,
          styles.bubblePeer,
          {
            backgroundColor: colors.bubbleReceived,
            borderColor: colors.bubbleReceivedBorder,
          },
        ]}
      >
        <Text style={[styles.text, { color: colors.bubbleReceivedText }]}>
          {message.text}
        </Text>
        <View style={styles.metaRow}>
          <Text style={[styles.time, { color: colors.bubbleReceivedMeta }]}>
            {timeText}
          </Text>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    paddingHorizontal: spacing.lg,
    marginVertical: 3,
  },
  rowMine: {
    justifyContent: 'flex-end',
  },
  rowPeer: {
    justifyContent: 'flex-start',
  },
  bubble: {
    maxWidth: '78%',
    paddingHorizontal: 14,
    paddingTop: 9,
    paddingBottom: 7,
    borderRadius: radii.lg,
  },
  bubbleMine: {
    borderBottomRightRadius: 5,
  },
  bubblePeer: {
    borderBottomLeftRadius: 5,
    borderWidth: 1,
  },
  text: {
    fontSize: 15,
    lineHeight: 21,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: 4,
    marginTop: 4,
  },
  time: {
    fontSize: 11,
    fontWeight: '500',
  },
});

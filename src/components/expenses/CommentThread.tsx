import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  TextInput,
  Pressable,
  FlatList,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { formatDistanceToNow } from 'date-fns';
import { theme } from '@/config/theme';
import type { ThemeColors } from '@/config/theme';
import { useColors } from '@/hooks/useColors';
import { Avatar } from '@/components/ui/Avatar';
import type { ExpenseComment } from '@/types/models';

interface CommentThreadProps {
  comments: ExpenseComment[];
  onSendComment: (text: string) => void;
  isLoading?: boolean;
}

export function CommentThread({ comments, onSendComment, isLoading }: CommentThreadProps) {
  const colors = useColors();
  const styles = createStyles(colors);
  const [text, setText] = useState('');

  const handleSend = useCallback(() => {
    const trimmed = text.trim();
    if (!trimmed) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    onSendComment(trimmed);
    setText('');
  }, [text, onSendComment]);

  const renderComment = useCallback(({ item }: { item: ExpenseComment }) => {
    const timeAgo = formatDistanceToNow(new Date(item.createdAt), { addSuffix: true });

    return (
      <View style={styles.commentRow}>
        <Avatar uri={item.avatarUrl} name={item.displayName} size="xs" />
        <View style={styles.commentContent}>
          <View style={styles.commentHeader}>
            <Text style={styles.commentName}>{item.displayName}</Text>
            <Text style={styles.commentTime}>{timeAgo}</Text>
          </View>
          <Text style={styles.commentText}>{item.text}</Text>
        </View>
      </View>
    );
  }, [styles]);

  return (
    <View style={styles.container}>
      {/* Section header */}
      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>Comments</Text>
        {comments.length > 0 && (
          <View style={styles.countBadge}>
            <Text style={styles.countText}>{comments.length}</Text>
          </View>
        )}
      </View>

      {/* Comments list */}
      {comments.length > 0 ? (
        <View style={styles.commentsList}>
          {comments.map((comment) => (
            <View key={comment.id}>
              {renderComment({ item: comment })}
            </View>
          ))}
        </View>
      ) : (
        <Text style={styles.emptyText}>No comments yet. Be the first!</Text>
      )}

      {/* Input row */}
      <View style={styles.inputRow}>
        <TextInput
          style={styles.textInput}
          placeholder="Add a comment..."
          placeholderTextColor={colors.text.tertiary}
          value={text}
          onChangeText={setText}
          multiline
          maxLength={500}
          editable={!isLoading}
        />
        <Pressable
          onPress={handleSend}
          disabled={!text.trim() || isLoading}
          style={[
            styles.sendButton,
            (!text.trim() || isLoading) && styles.sendButtonDisabled,
          ]}
          hitSlop={8}
        >
          <Ionicons
            name="send"
            size={18}
            color={!text.trim() || isLoading ? colors.text.tertiary : theme.colors.white}
          />
        </Pressable>
      </View>
    </View>
  );
}

const createStyles = (colors: ThemeColors) =>
  StyleSheet.create({
    container: {
      marginTop: theme.spacing.xl,
    },
    sectionHeader: {
      flexDirection: 'row',
      alignItems: 'center',
      marginBottom: theme.spacing.md,
    },
    sectionTitle: {
      ...theme.text.h3,
      color: colors.text.primary,
    },
    countBadge: {
      marginLeft: theme.spacing.sm,
      backgroundColor: theme.colors.brand.primary,
      borderRadius: theme.radius.full,
      paddingHorizontal: 8,
      paddingVertical: 2,
      minWidth: 22,
      alignItems: 'center',
    },
    countText: {
      ...theme.text.caption,
      fontFamily: theme.fonts.bodySemiBold,
      color: theme.colors.white,
    },
    commentsList: {
      gap: theme.spacing.md,
    },
    commentRow: {
      flexDirection: 'row',
      alignItems: 'flex-start',
      gap: theme.spacing.sm,
    },
    commentContent: {
      flex: 1,
    },
    commentHeader: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: theme.spacing.sm,
      marginBottom: 2,
    },
    commentName: {
      ...theme.text.caption,
      fontFamily: theme.fonts.bodySemiBold,
      color: colors.text.primary,
    },
    commentTime: {
      ...theme.text.caption,
      color: colors.text.tertiary,
    },
    commentText: {
      ...theme.text.bodySmall,
      color: colors.text.secondary,
    },
    emptyText: {
      ...theme.text.bodySmall,
      color: colors.text.tertiary,
      textAlign: 'center',
      paddingVertical: theme.spacing.lg,
    },
    inputRow: {
      flexDirection: 'row',
      alignItems: 'flex-end',
      gap: theme.spacing.sm,
      marginTop: theme.spacing.lg,
      paddingTop: theme.spacing.md,
      borderTopWidth: 1,
      borderTopColor: colors.borderLight,
    },
    textInput: {
      flex: 1,
      ...theme.text.bodySmall,
      color: colors.text.primary,
      backgroundColor: colors.surfaceHover,
      borderRadius: theme.radius.md,
      paddingHorizontal: theme.spacing.md,
      paddingVertical: theme.spacing.sm,
      maxHeight: 80,
      borderWidth: 1,
      borderColor: colors.border,
    },
    sendButton: {
      width: 36,
      height: 36,
      borderRadius: 18,
      backgroundColor: theme.colors.brand.primary,
      alignItems: 'center',
      justifyContent: 'center',
    },
    sendButtonDisabled: {
      backgroundColor: colors.surfaceHover,
    },
  });

export default CommentThread;

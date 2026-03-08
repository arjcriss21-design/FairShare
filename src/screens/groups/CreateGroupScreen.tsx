import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  ScrollView,
  Pressable,
  StyleSheet,
  Alert,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import * as Haptics from 'expo-haptics';
import { theme } from '@/config/theme';
import type { ThemeColors } from '@/config/theme';
import { useColors } from '@/hooks/useColors';
import { GROUP_EMOJIS } from '@/config/constants';
import { CURRENCIES } from '@/config/constants';
import { Button } from '@/components/ui/Button';
import { useGroupStore } from '@/stores/groupStore';
import { generateGroupInviteMessage, copyToClipboard, shareToWhatsApp, shareViaSMS } from '@/utils/sharing';
import type { RootStackScreenProps } from '@/navigation/types';
import type { CurrencyCode } from '@/types/models';

const currencyList = Object.entries(CURRENCIES) as [CurrencyCode, typeof CURRENCIES[CurrencyCode]][];

export function CreateGroupScreen({ navigation }: RootStackScreenProps<'CreateGroup'>) {
  const colors = useColors();
  const styles = createStyles(colors);
  const [name, setName] = useState('');
  const [emoji, setEmoji] = useState('👥');
  const [currency, setCurrency] = useState<CurrencyCode>('USD');
  const [isCreating, setIsCreating] = useState(false);
  const [showShareSheet, setShowShareSheet] = useState(false);
  const [createdShareCode, setCreatedShareCode] = useState('');

  const createGroup = useGroupStore((s) => s.createGroup);

  const handleCreate = async () => {
    if (!name.trim()) {
      Alert.alert('Name required', 'Please enter a group name.');
      return;
    }

    setIsCreating(true);
    try {
      const group = await createGroup(name.trim(), emoji, currency);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      setCreatedShareCode(group.shareCode);
      setShowShareSheet(true);
    } catch (error) {
      Alert.alert('Error', 'Failed to create group. Please try again.');
      console.error(error);
    } finally {
      setIsCreating(false);
    }
  };

  const handleShare = async (method: 'copy' | 'whatsapp' | 'sms') => {
    const message = generateGroupInviteMessage(name, emoji, createdShareCode);

    if (method === 'copy') {
      await copyToClipboard(message);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      Alert.alert('Copied!', 'Invite link copied to clipboard.');
    } else if (method === 'whatsapp') {
      await shareToWhatsApp(message);
    } else if (method === 'sms') {
      await shareViaSMS(message);
    }
  };

  const handleDone = () => {
    navigation.goBack();
  };

  if (showShareSheet) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.shareSheet}>
          <Text style={styles.shareEmoji}>{emoji}</Text>
          <Text style={styles.shareTitle}>{name} created!</Text>
          <Text style={styles.shareSubtitle}>Invite friends to start splitting expenses</Text>

          <View style={styles.shareButtons}>
            <Button title="Copy Invite Link" onPress={() => handleShare('copy')} variant="primary" size="lg" style={styles.shareButton} />
            <Button title="Share via WhatsApp" onPress={() => handleShare('whatsapp')} variant="secondary" size="lg" style={styles.shareButton} />
            <Button title="Share via SMS" onPress={() => handleShare('sms')} variant="secondary" size="lg" style={styles.shareButton} />
          </View>

          <Button title="Done" onPress={handleDone} variant="ghost" size="md" style={styles.doneButton} />
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
          {/* Header */}
          <View style={styles.header}>
            <Pressable onPress={() => navigation.goBack()}>
              <Text style={styles.cancelText}>Cancel</Text>
            </Pressable>
            <Text style={styles.headerTitle}>New Group</Text>
            <View style={{ width: 60 }} />
          </View>

          {/* Group Name */}
          <Text style={styles.sectionLabel}>GROUP NAME</Text>
          <TextInput
            style={styles.nameInput}
            placeholder="e.g. Weekend Trip, Roommates"
            placeholderTextColor={colors.text.tertiary}
            value={name}
            onChangeText={setName}
            maxLength={50}
            autoFocus
          />

          {/* Emoji Picker */}
          <Text style={styles.sectionLabel}>ICON</Text>
          <View style={styles.emojiGrid}>
            {GROUP_EMOJIS.map((e) => (
              <Pressable
                key={e}
                onPress={() => {
                  setEmoji(e);
                  Haptics.selectionAsync();
                }}
                style={[styles.emojiItem, emoji === e && styles.emojiItemSelected]}
              >
                <Text style={styles.emojiText}>{e}</Text>
              </Pressable>
            ))}
          </View>

          {/* Currency */}
          <Text style={styles.sectionLabel}>CURRENCY</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.currencyRow}>
            {currencyList.map(([code, config]) => (
              <Pressable
                key={code}
                onPress={() => {
                  setCurrency(code);
                  Haptics.selectionAsync();
                }}
                style={[styles.currencyChip, currency === code && styles.currencyChipSelected]}
              >
                <Text style={[styles.currencySymbol, currency === code && styles.currencySymbolSelected]}>
                  {config.symbol}
                </Text>
                <Text style={[styles.currencyCode, currency === code && styles.currencyCodeSelected]}>
                  {code}
                </Text>
              </Pressable>
            ))}
          </ScrollView>

          {/* Create Button */}
          <View style={styles.createButtonContainer}>
            <Button
              title="Create Group"
              onPress={handleCreate}
              loading={isCreating}
              disabled={!name.trim()}
              size="lg"
              style={{ width: '100%' }}
            />
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const createStyles = (colors: ThemeColors) => StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.bg,
  },
  scroll: {
    padding: theme.screen.paddingHorizontal,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: theme.spacing.lg,
  },
  cancelText: {
    ...theme.text.body,
    color: theme.colors.brand.primary,
  },
  headerTitle: {
    ...theme.text.h3,
    color: colors.text.primary,
  },
  sectionLabel: {
    ...theme.text.label,
    color: colors.text.tertiary,
    marginTop: theme.spacing.xl,
    marginBottom: theme.spacing.sm,
  },
  nameInput: {
    ...theme.text.h2,
    color: colors.text.primary,
    backgroundColor: colors.surface,
    borderRadius: theme.radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: theme.spacing.lg,
  },
  emojiGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: theme.spacing.sm,
  },
  emojiItem: {
    width: 48,
    height: 48,
    borderRadius: theme.radius.md,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: 'transparent',
  },
  emojiItemSelected: {
    borderColor: theme.colors.brand.primary,
    backgroundColor: colors.surfaceHover,
  },
  emojiText: {
    fontSize: 24,
  },
  currencyRow: {
    flexDirection: 'row',
    marginBottom: theme.spacing.lg,
  },
  currencyChip: {
    paddingHorizontal: theme.spacing.lg,
    paddingVertical: theme.spacing.md,
    borderRadius: theme.radius.full,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    marginRight: theme.spacing.sm,
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.xs,
  },
  currencyChipSelected: {
    backgroundColor: theme.colors.brand.primary + '20',
    borderColor: theme.colors.brand.primary,
  },
  currencySymbol: {
    ...theme.text.bodyMedium,
    color: colors.text.secondary,
  },
  currencySymbolSelected: {
    color: theme.colors.brand.primary,
  },
  currencyCode: {
    ...theme.text.caption,
    color: colors.text.tertiary,
  },
  currencyCodeSelected: {
    color: theme.colors.brand.primary,
  },
  createButtonContainer: {
    marginTop: theme.spacing.xxxl,
    marginBottom: theme.spacing.xxl,
  },
  // Share sheet styles
  shareSheet: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: theme.screen.paddingHorizontal,
  },
  shareEmoji: {
    fontSize: 64,
    marginBottom: theme.spacing.lg,
  },
  shareTitle: {
    ...theme.text.h1,
    color: colors.text.primary,
    textAlign: 'center',
  },
  shareSubtitle: {
    ...theme.text.body,
    color: colors.text.secondary,
    textAlign: 'center',
    marginTop: theme.spacing.sm,
    marginBottom: theme.spacing.xxxl,
  },
  shareButtons: {
    width: '100%',
    gap: theme.spacing.md,
  },
  shareButton: {
    width: '100%',
  },
  doneButton: {
    marginTop: theme.spacing.xl,
  },
});

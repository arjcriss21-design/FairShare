import React, { useState } from 'react';
import {
  View,
  Text,
  Pressable,
  StyleSheet,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { theme } from '@/config/theme';
import type { ThemeColors } from '@/config/theme';
import { useColors } from '@/hooks/useColors';
import { Button } from '@/components/ui/Button';
import { useAuthStore } from '@/stores/authStore';
import { DEV_SKIP_AUTH } from '@/config/constants';
import { supabase } from '@/config/supabase';
import type { RootStackScreenProps } from '@/navigation/types';

export function DeleteAccountScreen({ navigation }: RootStackScreenProps<'DeleteAccount'>) {
  const colors = useColors();
  const styles = createStyles(colors);
  const [confirmed, setConfirmed] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const signOut = useAuthStore((s) => s.signOut);

  const handleDelete = () => {
    Alert.alert(
      'Final Confirmation',
      'This is your last chance. Are you absolutely sure you want to delete your account?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete Forever',
          style: 'destructive',
          onPress: async () => {
            setIsDeleting(true);
            try {
              if (DEV_SKIP_AUTH) {
                await signOut();
                return;
              }
              const { error } = await supabase.rpc('delete_user_account');
              if (error) throw error;
              await signOut();
            } catch (error) {
              console.error('Error deleting account:', error);
              Alert.alert('Error', 'Failed to delete account. Please try again.');
            } finally {
              setIsDeleting(false);
            }
          },
        },
      ],
    );
  };

  return (
    <SafeAreaView style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <Pressable onPress={() => navigation.goBack()} style={styles.backButton}>
          <Ionicons name="chevron-back" size={24} color={colors.text.primary} />
        </Pressable>
        <Text style={styles.headerTitle}>Delete Account</Text>
        <View style={{ width: 40 }} />
      </View>

      <View style={styles.content}>
        {/* Warning Icon */}
        <View style={styles.warningIcon}>
          <Ionicons name="warning" size={64} color={theme.colors.error} />
        </View>

        {/* Warning Text */}
        <Text style={styles.warningTitle}>Delete Your Account?</Text>
        <Text style={styles.warningText}>
          This will permanently delete your account, remove you from all groups,
          and delete all your expenses. This action cannot be undone.
        </Text>

        <View style={styles.bulletList}>
          <Text style={styles.bulletItem}>
            <Ionicons name="close-circle" size={14} color={theme.colors.error} />
            {'  '}Your profile will be deleted
          </Text>
          <Text style={styles.bulletItem}>
            <Ionicons name="close-circle" size={14} color={theme.colors.error} />
            {'  '}You will be removed from all groups
          </Text>
          <Text style={styles.bulletItem}>
            <Ionicons name="close-circle" size={14} color={theme.colors.error} />
            {'  '}All your expenses will be deleted
          </Text>
          <Text style={styles.bulletItem}>
            <Ionicons name="close-circle" size={14} color={theme.colors.error} />
            {'  '}All settlements will be removed
          </Text>
        </View>

        {/* Confirmation Checkbox */}
        <Pressable
          style={styles.checkboxRow}
          onPress={() => setConfirmed(!confirmed)}
        >
          <View style={[styles.checkbox, confirmed && styles.checkboxChecked]}>
            {confirmed && <Ionicons name="checkmark" size={16} color={theme.colors.white} />}
          </View>
          <Text style={styles.checkboxLabel}>
            I understand this action is permanent and cannot be undone
          </Text>
        </Pressable>

        {/* Delete Button */}
        <Button
          title="Delete My Account"
          onPress={handleDelete}
          variant="danger"
          size="lg"
          disabled={!confirmed}
          loading={isDeleting}
          style={{ width: '100%', marginTop: theme.spacing.xl }}
        />

        {/* Cancel */}
        <Pressable onPress={() => navigation.goBack()} style={styles.cancelButton}>
          <Text style={styles.cancelText}>Cancel — keep my account</Text>
        </Pressable>
      </View>
    </SafeAreaView>
  );
}

const createStyles = (colors: ThemeColors) => StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.bg,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: theme.screen.paddingHorizontal,
    paddingVertical: theme.spacing.md,
  },
  backButton: {
    padding: theme.spacing.xs,
  },
  headerTitle: {
    ...theme.text.h3,
    color: colors.text.primary,
  },
  content: {
    flex: 1,
    paddingHorizontal: theme.screen.paddingHorizontal,
    paddingTop: theme.spacing.xxl,
    alignItems: 'center',
  },
  warningIcon: {
    marginBottom: theme.spacing.xl,
  },
  warningTitle: {
    ...theme.text.h1,
    color: theme.colors.error,
    textAlign: 'center',
    marginBottom: theme.spacing.lg,
  },
  warningText: {
    ...theme.text.body,
    color: colors.text.secondary,
    textAlign: 'center',
    lineHeight: 24,
    marginBottom: theme.spacing.xl,
  },
  bulletList: {
    alignSelf: 'stretch',
    gap: theme.spacing.md,
    marginBottom: theme.spacing.xxl,
    paddingHorizontal: theme.spacing.lg,
  },
  bulletItem: {
    ...theme.text.bodySmall,
    color: colors.text.secondary,
  },
  checkboxRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.md,
    alignSelf: 'stretch',
    paddingVertical: theme.spacing.lg,
    paddingHorizontal: theme.spacing.md,
    backgroundColor: colors.surface,
    borderRadius: theme.radius.md,
    borderWidth: 1,
    borderColor: colors.border,
  },
  checkbox: {
    width: 24,
    height: 24,
    borderRadius: 6,
    borderWidth: 2,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkboxChecked: {
    backgroundColor: theme.colors.error,
    borderColor: theme.colors.error,
  },
  checkboxLabel: {
    ...theme.text.bodySmall,
    color: colors.text.primary,
    flex: 1,
  },
  cancelButton: {
    marginTop: theme.spacing.xl,
    paddingVertical: theme.spacing.md,
  },
  cancelText: {
    ...theme.text.bodyMedium,
    color: theme.colors.brand.primary,
  },
});

import React, { useCallback } from 'react';
import {
  View,
  Text,
  Image,
  Pressable,
  Alert,
  ActionSheetIOS,
  Platform,
  StyleSheet,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import * as Haptics from 'expo-haptics';
import { theme } from '@/config/theme';
import type { ThemeColors } from '@/config/theme';
import { useColors } from '@/hooks/useColors';

interface ReceiptPhotoProps {
  receiptUrl?: string | null;
  onPhotoSelected: (uri: string) => void;
  onPhotoRemoved?: () => void;
  editable?: boolean;
}

const IMAGE_OPTIONS: ImagePicker.ImagePickerOptions = {
  mediaTypes: ['images'],
  quality: 0.7,
  allowsEditing: true,
  aspect: [3, 4],
  exif: false,
};

const MAX_DIMENSION = 1024;

export function ReceiptPhoto({
  receiptUrl,
  onPhotoSelected,
  onPhotoRemoved,
  editable = true,
}: ReceiptPhotoProps) {
  const colors = useColors();
  const styles = createStyles(colors);

  const launchCamera = useCallback(async () => {
    const permission = await ImagePicker.requestCameraPermissionsAsync();
    if (!permission.granted) {
      Alert.alert(
        'Camera Permission',
        'Please allow camera access in Settings to take receipt photos.',
      );
      return;
    }

    const result = await ImagePicker.launchCameraAsync({
      ...IMAGE_OPTIONS,
      allowsEditing: true,
    });

    if (!result.canceled && result.assets[0]) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      onPhotoSelected(result.assets[0].uri);
    }
  }, [onPhotoSelected]);

  const launchGallery = useCallback(async () => {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      Alert.alert(
        'Photo Library Permission',
        'Please allow photo library access in Settings to pick receipt photos.',
      );
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      ...IMAGE_OPTIONS,
      allowsEditing: true,
    });

    if (!result.canceled && result.assets[0]) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      onPhotoSelected(result.assets[0].uri);
    }
  }, [onPhotoSelected]);

  const showActionSheet = useCallback(() => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);

    if (Platform.OS === 'ios') {
      ActionSheetIOS.showActionSheetWithOptions(
        {
          options: ['Cancel', 'Take Photo', 'Pick from Gallery'],
          cancelButtonIndex: 0,
        },
        (buttonIndex) => {
          if (buttonIndex === 1) launchCamera();
          if (buttonIndex === 2) launchGallery();
        },
      );
    } else {
      Alert.alert('Add Receipt', 'Choose a source', [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Take Photo', onPress: launchCamera },
        { text: 'Pick from Gallery', onPress: launchGallery },
      ]);
    }
  }, [launchCamera, launchGallery]);

  const handleRemove = useCallback(() => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    Alert.alert('Remove Receipt', 'Are you sure you want to remove this photo?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Remove',
        style: 'destructive',
        onPress: () => onPhotoRemoved?.(),
      },
    ]);
  }, [onPhotoRemoved]);

  // No photo state — show add button
  if (!receiptUrl) {
    if (!editable) return null;

    return (
      <Pressable onPress={showActionSheet} style={styles.addButton}>
        <Text style={styles.cameraEmoji}>📷</Text>
        <Text style={styles.addLabel}>Add Receipt</Text>
      </Pressable>
    );
  }

  // Photo exists — show thumbnail
  return (
    <View style={styles.thumbnailContainer}>
      <Pressable
        onPress={editable ? showActionSheet : undefined}
        style={styles.thumbnail}
      >
        <Image source={{ uri: receiptUrl }} style={styles.thumbnailImage} />
      </Pressable>

      {editable && onPhotoRemoved && (
        <Pressable onPress={handleRemove} style={styles.removeButton} hitSlop={6}>
          <Ionicons name="close" size={12} color={theme.colors.white} />
        </Pressable>
      )}
    </View>
  );
}

const createStyles = (colors: ThemeColors) =>
  StyleSheet.create({
    addButton: {
      flexDirection: 'row',
      alignItems: 'center',
      paddingVertical: theme.spacing.md,
      paddingHorizontal: theme.spacing.lg,
      backgroundColor: colors.surfaceHover,
      borderRadius: theme.radius.md,
      borderWidth: 1,
      borderColor: colors.border,
      borderStyle: 'dashed',
      alignSelf: 'flex-start',
    },
    cameraEmoji: {
      fontSize: 18,
      marginRight: theme.spacing.sm,
    },
    addLabel: {
      ...theme.text.bodySmall,
      color: colors.text.secondary,
    },
    thumbnailContainer: {
      width: 80,
      height: 80,
      alignSelf: 'flex-start',
    },
    thumbnail: {
      width: 80,
      height: 80,
      borderRadius: theme.radius.md,
      overflow: 'hidden',
      borderWidth: 1,
      borderColor: colors.border,
    },
    thumbnailImage: {
      width: '100%',
      height: '100%',
      resizeMode: 'cover',
    },
    removeButton: {
      position: 'absolute',
      top: -6,
      right: -6,
      width: 22,
      height: 22,
      borderRadius: 11,
      backgroundColor: theme.colors.error,
      alignItems: 'center',
      justifyContent: 'center',
      borderWidth: 2,
      borderColor: colors.surface,
    },
  });

export default ReceiptPhoto;

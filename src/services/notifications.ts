import * as Notifications from 'expo-notifications';
import * as Device from 'expo-device';
import { Platform } from 'react-native';
import { supabase } from '@/config/supabase';
import { DEV_SKIP_AUTH } from '@/config/constants';

// Configure notification behavior
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: true,
  }),
});

export async function registerForPushNotifications(): Promise<string | null> {
  if (DEV_SKIP_AUTH) return 'dev-push-token';

  if (!Device.isDevice) {
    console.log('Push notifications require a physical device');
    return null;
  }

  const { status: existingStatus } = await Notifications.getPermissionsAsync();
  let finalStatus = existingStatus;

  if (existingStatus !== 'granted') {
    const { status } = await Notifications.requestPermissionsAsync();
    finalStatus = status;
  }

  if (finalStatus !== 'granted') {
    return null;
  }

  // Get Expo push token
  const tokenData = await Notifications.getExpoPushTokenAsync({
    projectId: undefined, // Uses default from app.json
  });
  const token = tokenData.data;

  // Save token to user's profile
  const { data: { user } } = await supabase.auth.getUser();
  if (user) {
    await supabase
      .from('profiles')
      .update({ push_token: token })
      .eq('id', user.id);
  }

  // Android requires a notification channel
  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync('default', {
      name: 'Default',
      importance: Notifications.AndroidImportance.HIGH,
      vibrationPattern: [0, 250, 250, 250],
    });
  }

  return token;
}

export function addNotificationListener(
  handler: (notification: Notifications.Notification) => void,
) {
  return Notifications.addNotificationReceivedListener(handler);
}

export function addNotificationResponseListener(
  handler: (response: Notifications.NotificationResponse) => void,
) {
  return Notifications.addNotificationResponseReceivedListener(handler);
}

// Schedule a local notification (for testing / immediate feedback)
export async function sendLocalNotification(
  title: string,
  body: string,
  data?: Record<string, unknown>,
) {
  await Notifications.scheduleNotificationAsync({
    content: {
      title,
      body,
      data,
      sound: true,
    },
    trigger: null, // Immediate
  });
}

// Notification content generators
export function expenseAddedNotification(
  actorName: string,
  amount: string,
  description: string,
  groupName: string,
  userShare: string,
) {
  return {
    title: `${groupName}`,
    body: `${actorName} added ${amount} for "${description}". Your share: ${userShare}`,
  };
}

export function settlementRequestNotification(
  actorName: string,
  amount: string,
  groupName: string,
) {
  return {
    title: `${groupName}`,
    body: `${actorName} is requesting ${amount} from you. Tap to settle up.`,
  };
}

export function memberJoinedNotification(
  memberName: string,
  groupName: string,
) {
  return {
    title: `${groupName}`,
    body: `${memberName} joined the group!`,
  };
}

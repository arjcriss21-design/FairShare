import * as Clipboard from 'expo-clipboard';
import * as Linking from 'expo-linking';
import * as Sharing from 'expo-sharing';
import { INVITE_BASE_URL } from '@/config/constants';
import { formatCents } from './currency';
import type { CurrencyCode } from '@/types/models';

export function generateGroupInviteLink(shareCode: string): string {
  return `${INVITE_BASE_URL}/${shareCode}`;
}

export function generateExpenseShareMessage(
  expense: { description: string; amount: number; currency: CurrencyCode },
  group: { name: string; shareCode: string },
  recipientName: string,
  owedAmount: number,
): string {
  const formattedAmount = formatCents(owedAmount, expense.currency);
  const link = generateGroupInviteLink(group.shareCode);

  return (
    `${recipientName}, you owe ${formattedAmount} for "${expense.description}" ` +
    `in ${group.name}.\n\n` +
    `View details & settle up: ${link}`
  );
}

export function generateGroupInviteMessage(groupName: string, groupEmoji: string, shareCode: string): string {
  const link = generateGroupInviteLink(shareCode);
  return (
    `Join ${groupEmoji} ${groupName} on FairShare!\n\n` +
    `Split expenses easily — no limits, no ads.\n\n` +
    `${link}`
  );
}

export async function copyToClipboard(text: string): Promise<void> {
  await Clipboard.setStringAsync(text);
}

export async function shareToWhatsApp(message: string): Promise<boolean> {
  const url = `whatsapp://send?text=${encodeURIComponent(message)}`;
  const canOpen = await Linking.canOpenURL(url);
  if (canOpen) {
    await Linking.openURL(url);
    return true;
  }
  return false;
}

export async function shareViaSMS(message: string, phone?: string): Promise<boolean> {
  const url = phone
    ? `sms:${phone}?body=${encodeURIComponent(message)}`
    : `sms:?body=${encodeURIComponent(message)}`;
  const canOpen = await Linking.canOpenURL(url);
  if (canOpen) {
    await Linking.openURL(url);
    return true;
  }
  return false;
}

export async function shareGeneric(message: string): Promise<void> {
  const available = await Sharing.isAvailableAsync();
  if (available) {
    // Sharing.shareAsync requires a file URI, so use Linking for text
    await Linking.openURL(`mailto:?body=${encodeURIComponent(message)}`);
  }
}

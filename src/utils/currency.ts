import { CURRENCIES } from '@/config/constants';
import type { CurrencyCode } from '@/types/models';

export function formatCents(cents: number, currency: CurrencyCode = 'USD'): string {
  const config = CURRENCIES[currency];
  const decimals = config.decimals;
  const amount = cents / Math.pow(10, decimals);

  return `${config.symbol}${amount.toFixed(decimals)}`;
}

export function formatAmount(cents: number, currency: CurrencyCode = 'USD'): string {
  const config = CURRENCIES[currency];
  const decimals = config.decimals;
  const amount = Math.abs(cents) / Math.pow(10, decimals);

  return amount.toFixed(decimals);
}

export function getCurrencySymbol(currency: CurrencyCode = 'USD'): string {
  return CURRENCIES[currency].symbol;
}

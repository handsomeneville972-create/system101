export type UserPreferences = {
  textSize: number;
  reduceMotion: boolean;
  hoverSpin: boolean;
  highContrast: boolean;
};

export const DEFAULT_PREFERENCES: UserPreferences = {
  textSize: 100,
  reduceMotion: false,
  hoverSpin: true,
  highContrast: false,
};

export type PaymentMethodItem = {
  id: string;
  brand: string;
  last4: string | null;
  expMonth: number | null;
  expYear: number | null;
  isDefault: boolean;
  createdAt: string;
};

export type PaymentHistoryItem = {
  id: string;
  reference: string;
  kind: string;
  label: string;
  amountCents: number;
  currency: string;
  status: string;
  channel: string | null;
  receiptNumber: string | null;
  invoiceNumber: string | null;
  paidAt: string | null;
  createdAt: string;
  failureReason: string | null;
};

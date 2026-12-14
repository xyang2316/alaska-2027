export interface Bill {
  date: string;
  item: string;
  payer: string;
  amount: number;
  note: string;
}
export interface PrivateSource {
  read(): Promise<{ bookings: string[]; bills: Bill[] }>;
}
// Future OAuth-backed, read-only adapter. Never embed credentials here.
export const privateSource: PrivateSource | null = null;

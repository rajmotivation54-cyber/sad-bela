import { Language, OrderStatus, PaymentMethod } from '../types';

export function t(lang: Language, bn: string, en: string): string {
  return lang === 'bn' ? bn : en;
}

export function formatINR(amount: number): string {
  return `₹${Math.round(amount).toLocaleString('en-IN')}`;
}

export function getStatusLabel(status: OrderStatus, lang: Language): string {
  const map: Record<OrderStatus, { bn: string; en: string }> = {
    placed: { bn: 'অর্ডার গৃহীত', en: 'Order Placed' },
    accepted: { bn: 'রেস্টুরেন্ট গ্রহণ করেছে', en: 'Restaurant Accepted' },
    preparing: { bn: 'খাবার তৈরি হচ্ছে', en: 'Food Preparation' },
    ready: { bn: 'খাবার প্রস্তুত', en: 'Food Ready' },
    assigned: { bn: 'ডেলিভারি পার্টনার যুক্ত', en: 'Delivery Partner Assigned' },
    picked_up: { bn: 'খাবার সংগ্রহ করা হয়েছে', en: 'Picked Up' },
    on_the_way: { bn: 'ডেলিভারির পথে', en: 'On The Way' },
    delivered: { bn: 'ডেলিভারি সম্পন্ন', en: 'Delivered' },
    cancelled: { bn: 'বাতিল', en: 'Cancelled' },
  };
  return lang === 'bn' ? map[status].bn : map[status].en;
}

export function getPaymentLabel(method: PaymentMethod, lang: Language): string {
  const map: Record<PaymentMethod, { bn: string; en: string }> = {
    cod: { bn: 'ক্যাশ অন ডেলিভারি', en: 'Cash on Delivery' },
    upi: { bn: 'UPI পেমেন্ট', en: 'UPI Payment' },
    gpay: { bn: 'Google Pay', en: 'Google Pay' },
    phonepe: { bn: 'PhonePe', en: 'PhonePe' },
    paytm: { bn: 'Paytm', en: 'Paytm' },
    card: { bn: 'ডেবিট / ক্রেডিট কার্ড', en: 'Debit / Credit Card' },
    wallet: { bn: 'স্বাদবেলা ওয়ালেট', en: 'SwadBela Wallet' },
  };
  return lang === 'bn' ? map[method].bn : map[method].en;
}

export function getStatusTone(status: OrderStatus): string {
  switch (status) {
    case 'delivered':
      return 'text-[#16a34a]';
    case 'cancelled':
      return 'text-[#dc2626]';
    case 'ready':
    case 'assigned':
    case 'picked_up':
    case 'on_the_way':
      return 'text-[#ea580c]';
    default:
      return 'text-[#111827]';
  }
}

export function formatShortTime(iso: string): string {
  try {
    const date = new Date(iso);
    return date.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' });
  } catch {
    return '';
  }
}

export function formatShortDate(iso: string): string {
  try {
    const date = new Date(iso);
    return date.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
  } catch {
    return iso;
  }
}

import { useState } from 'react';
import { Minus, Plus, Trash2, Users, X } from 'lucide-react';
import { Coupon, CustomerProfile, FoodItem, Language, PaymentMethod, Restaurant } from '../types';
import { formatINR, getPaymentLabel, t } from '../utils/i18n';
import { PlaceOrderInput } from '../store/useAppStore';

interface CartLine {
  foodId: string;
  quantity: number;
  addedBy?: string;
  food: FoodItem;
  unitPrice: number;
  lineTotal: number;
}

interface CartDrawerProps {
  open: boolean;
  lang: Language;
  customer: CustomerProfile;
  coupons: Coupon[];
  breakdown: {
    detailed: CartLine[];
    restaurant?: Restaurant;
    subtotal: number;
    discount: number;
    appliedCoupon?: Coupon;
    deliveryCharge: number;
    platformFee: number;
    walletUsed: number;
    total: number;
    itemCount: number;
  };
  couponCode: string;
  useWallet: boolean;
  onCouponChange: (code: string) => void;
  onToggleWallet: (use: boolean) => void;
  onClose: () => void;
  onUpdateQty: (foodId: string, delta: number) => void;
  onRemoveItem: (foodId: string) => void;
  onPlaceOrder: (input: PlaceOrderInput) => void;
}

const PAYMENT_OPTIONS: PaymentMethod[] = ['cod', 'upi', 'gpay', 'phonepe', 'paytm', 'card'];

export function CartDrawer({
  open,
  lang,
  customer,
  coupons,
  breakdown,
  couponCode,
  useWallet,
  onCouponChange,
  onToggleWallet,
  onClose,
  onUpdateQty,
  onRemoveItem,
  onPlaceOrder,
}: CartDrawerProps) {
  const defaultAddr = customer.addresses.find((a) => a.isDefault) || customer.addresses[0];
  const [selectedAddress, setSelectedAddress] = useState(
    defaultAddr ? defaultAddr.line : 'পার্ক স্ট্রিট, কলকাতা'
  );
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('upi');
  const [isGroupOrder, setIsGroupOrder] = useState(false);
  const [groupFriends, setGroupFriends] = useState('');
  const [scheduledSlot, setScheduledSlot] = useState(t(lang, 'এখনই ডেলিভারি', 'Deliver Now'));
  const [couponInput, setCouponInput] = useState(couponCode);

  if (!open) return null;

  const handleCheckout = (e: React.FormEvent) => {
    e.preventDefault();
    if (breakdown.detailed.length === 0) return;
    onPlaceOrder({
      address: selectedAddress || defaultAddr?.line || 'পার্ক স্ট্রিট, কলকাতা',
      phone: customer.phone,
      paymentMethod,
      couponCode,
      useWallet,
      isGroupOrder,
      scheduledSlot,
    });
    onClose();
  };

  const friendCount = isGroupOrder
    ? Math.max(2, groupFriends.split(',').filter((x) => x.trim()).length + 1)
    : 1;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/45 backdrop-blur-xs flex justify-end"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md bg-white h-full flex flex-col shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 py-4 border-b border-stone-200 flex items-center justify-between">
          <div>
            <h2 className="text-lg font-bold text-[#111827]">
              {t(lang, 'আপনার কার্ট', 'Your Cart')}
            </h2>
            {breakdown.restaurant && (
              <p className="text-xs text-stone-500">
                {lang === 'bn' ? breakdown.restaurant.nameBn : breakdown.restaurant.nameEn}
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t(lang, 'বন্ধ করুন', 'Close')}
            className="w-10 h-10 rounded-full hover:bg-stone-100 flex items-center justify-center text-stone-700 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {breakdown.detailed.length === 0 ? (
          <div className="flex-1 flex flex-col items-center justify-center p-8 text-center space-y-3">
            <p className="text-base font-semibold text-[#111827]">
              {t(lang, 'আপনার কার্ট খালি', 'Your cart is empty')}
            </p>
            <p className="text-sm text-stone-500 max-w-xs">
              {t(
                lang,
                'পছন্দের খাবার বেছে কার্টে যোগ করুন এবং মিনিটের মধ্যে ঘরে পৌঁছে নিন।',
                'Pick your favorite dishes and get them delivered hot to your doorstep.'
              )}
            </p>
            <button
              type="button"
              onClick={onClose}
              className="mt-2 px-5 py-2.5 rounded-lg bg-[#ea580c] text-white text-sm font-medium cursor-pointer"
            >
              {t(lang, 'মেনু দেখুন', 'Browse Menu')}
            </button>
          </div>
        ) : (
          <form onSubmit={handleCheckout} className="flex-1 flex flex-col min-h-0">
            <div className="flex-1 overflow-y-auto px-5 py-4 space-y-5">
              {/* Items */}
              <div className="divide-y divide-stone-100">
                {breakdown.detailed.map((item) => (
                  <div key={item.foodId} className="py-3 flex items-center justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-semibold text-[#111827] truncate">
                        {lang === 'bn' ? item.food.nameBn : item.food.nameEn}
                      </p>
                      <p className="text-xs text-stone-500 tabular-nums">
                        {formatINR(item.unitPrice)} × {item.quantity}
                      </p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <div className="flex items-center border border-stone-200 rounded-lg">
                        <button
                          type="button"
                          onClick={() => onUpdateQty(item.foodId, -1)}
                          className="w-8 h-8 flex items-center justify-center hover:bg-stone-100 cursor-pointer"
                          aria-label="Decrease"
                        >
                          <Minus className="w-3.5 h-3.5" />
                        </button>
                        <span className="w-6 text-center text-xs font-semibold tabular-nums">
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() => onUpdateQty(item.foodId, 1)}
                          className="w-8 h-8 flex items-center justify-center hover:bg-stone-100 cursor-pointer"
                          aria-label="Increase"
                        >
                          <Plus className="w-3.5 h-3.5" />
                        </button>
                      </div>
                      <span className="text-sm font-semibold tabular-nums w-14 text-right">
                        {formatINR(item.lineTotal)}
                      </span>
                      <button
                        type="button"
                        onClick={() => onRemoveItem(item.foodId)}
                        className="p-1.5 text-stone-400 hover:text-[#dc2626] cursor-pointer"
                        aria-label="Remove"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              {/* Coupon */}
              <div className="space-y-2 pt-3 border-t border-stone-200">
                <label className="text-xs font-semibold text-[#111827]">
                  {t(lang, 'ডিসকাউন্ট কুপন', 'Discount Coupon')}
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={couponInput}
                    onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
                    placeholder="FIRST50 / SWAD30"
                    className="flex-1 px-3 py-2 text-sm border border-stone-300 rounded-lg font-mono uppercase"
                  />
                  <button
                    type="button"
                    onClick={() => onCouponChange(couponInput)}
                    className="px-4 py-2 rounded-lg bg-[#111827] text-white text-sm font-medium whitespace-nowrap cursor-pointer"
                  >
                    {t(lang, 'প্রয়োগ', 'Apply')}
                  </button>
                </div>
                <div className="flex flex-wrap gap-2">
                  {coupons
                    .filter((c) => c.active)
                    .map((cp) => (
                      <button
                        key={cp.id}
                        type="button"
                        onClick={() => {
                          setCouponInput(cp.code);
                          onCouponChange(cp.code);
                        }}
                        className={`text-xs font-mono px-2.5 py-1 rounded border cursor-pointer ${
                          breakdown.appliedCoupon?.code === cp.code
                            ? 'border-[#16a34a] bg-green-50 text-[#16a34a] font-semibold'
                            : 'border-stone-200 text-stone-600 hover:border-stone-400'
                        }`}
                      >
                        {cp.code}
                      </button>
                    ))}
                </div>
              </div>

              {/* Special features: Group order & Scheduled slot */}
              <div className="space-y-3 pt-3 border-t border-stone-200">
                <label className="flex items-center justify-between gap-3 cursor-pointer">
                  <span className="inline-flex items-center gap-2 text-sm font-medium text-[#111827]">
                    <Users className="w-4 h-4 text-[#ea580c]" />
                    {t(lang, 'গ্রুপ অর্ডার (বিল ভাগ করুন)', 'Group Order (split bill)')}
                  </span>
                  <input
                    type="checkbox"
                    checked={isGroupOrder}
                    onChange={(e) => setIsGroupOrder(e.target.checked)}
                    className="w-4 h-4 accent-[#ea580c]"
                  />
                </label>
                {isGroupOrder && (
                  <div className="space-y-1.5">
                    <input
                      type="text"
                      value={groupFriends}
                      onChange={(e) => setGroupFriends(e.target.value)}
                      placeholder={t(lang, 'বন্ধুদের নাম (কমা দিয়ে লিখুন)', 'Friends names (comma separated)')}
                      className="w-full px-3 py-2 text-xs border border-stone-300 rounded-lg"
                    />
                    <p className="text-xs text-[#16a34a] tabular-nums">
                      {t(
                        lang,
                        `জনপ্রতি আনুমানিক খরচ: ${formatINR(Math.ceil(breakdown.total / friendCount))} (${friendCount} জন)`,
                        `Estimated per person: ${formatINR(Math.ceil(breakdown.total / friendCount))} (${friendCount} people)`
                      )}
                    </p>
                  </div>
                )}

                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-[#111827]">
                    {t(lang, 'ডেলিভারি সময়', 'Delivery Slot')}
                  </label>
                  <select
                    value={scheduledSlot}
                    onChange={(e) => setScheduledSlot(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-stone-300 rounded-lg bg-white"
                  >
                    <option value={t(lang, 'এখনই ডেলিভারি', 'Deliver Now')}>
                      {t(lang, 'এখনই ডেলিভারি (২৫–৩৫ মিনিট)', 'Deliver Now (25–35 min)')}
                    </option>
                    <option value={t(lang, 'আজ দুপুর ১:৩০ – ২:০০', 'Today 1:30 – 2:00 PM')}>
                      {t(lang, 'আজ দুপুর ১:৩০ – ২:০০', 'Today 1:30 – 2:00 PM')}
                    </option>
                    <option value={t(lang, 'আজ রাত ৮:০০ – ৮:৩০', 'Today 8:00 – 8:30 PM')}>
                      {t(lang, 'আজ রাত ৮:০০ – ৮:৩০', 'Today 8:00 – 8:30 PM')}
                    </option>
                    <option value={t(lang, 'আগামীকাল সকাল ৮:৩০ – ৯:০০', 'Tomorrow 8:30 – 9:00 AM')}>
                      {t(lang, 'আগামীকাল সকাল ৮:৩০ – ৯:০০', 'Tomorrow 8:30 – 9:00 AM')}
                    </option>
                  </select>
                </div>
              </div>

              {/* Address */}
              <div className="space-y-1.5 pt-3 border-t border-stone-200">
                <label className="text-xs font-semibold text-[#111827]">
                  {t(lang, 'ডেলিভারি ঠিকানা', 'Delivery Address')}
                </label>
                {customer.addresses.length > 0 ? (
                  <select
                    value={selectedAddress}
                    onChange={(e) => setSelectedAddress(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-stone-300 rounded-lg bg-white"
                  >
                    {customer.addresses.map((a) => (
                      <option key={a.id} value={a.line}>
                        {a.label} — {a.line}
                      </option>
                    ))}
                  </select>
                ) : (
                  <input
                    type="text"
                    value={selectedAddress}
                    onChange={(e) => setSelectedAddress(e.target.value)}
                    required
                    className="w-full px-3 py-2 text-sm border border-stone-300 rounded-lg"
                  />
                )}
              </div>

              {/* Payment method */}
              <div className="space-y-2 pt-3 border-t border-stone-200">
                <span className="text-xs font-semibold text-[#111827] block">
                  {t(lang, 'পেমেন্ট পদ্ধতি', 'Payment Method')}
                </span>
                <div className="grid grid-cols-2 gap-2">
                  {PAYMENT_OPTIONS.map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => setPaymentMethod(m)}
                      className={`px-3 py-2 rounded-lg text-xs font-medium border text-left transition-colors cursor-pointer ${
                        paymentMethod === m
                          ? 'border-[#ea580c] bg-orange-50 text-[#ea580c]'
                          : 'border-stone-200 text-stone-700 hover:border-stone-300'
                      }`}
                    >
                      {getPaymentLabel(m, lang)}
                    </button>
                  ))}
                </div>

                {customer.walletBalance > 0 && (
                  <label className="flex items-center justify-between pt-2 text-xs text-stone-700 cursor-pointer">
                    <span>
                      {t(
                        lang,
                        `স্বাদবেলা ওয়ালেট ব্যবহার করুন (${formatINR(customer.walletBalance)} আছে)`,
                        `Use SwadBela Wallet (${formatINR(customer.walletBalance)} available)`
                      )}
                    </span>
                    <input
                      type="checkbox"
                      checked={useWallet}
                      onChange={(e) => onToggleWallet(e.target.checked)}
                      className="w-4 h-4 accent-[#16a34a]"
                    />
                  </label>
                )}
              </div>

              {/* Bill breakdown */}
              <div className="space-y-2 pt-3 border-t border-stone-200 text-sm tabular-nums">
                <div className="flex justify-between text-stone-600">
                  <span>{t(lang, 'সাবটোটাল', 'Subtotal')}</span>
                  <span>{formatINR(breakdown.subtotal)}</span>
                </div>
                <div className="flex justify-between text-stone-600">
                  <span>{t(lang, 'ডেলিভারি চার্জ', 'Delivery Charge')}</span>
                  <span className={breakdown.deliveryCharge === 0 ? 'text-[#16a34a] font-medium' : ''}>
                    {breakdown.deliveryCharge === 0
                      ? t(lang, 'ফ্রি', 'Free')
                      : formatINR(breakdown.deliveryCharge)}
                  </span>
                </div>
                <div className="flex justify-between text-stone-600">
                  <span>{t(lang, 'প্ল্যাটফর্ম ফি', 'Platform Fee')}</span>
                  <span>{formatINR(breakdown.platformFee)}</span>
                </div>
                {breakdown.discount > 0 && (
                  <div className="flex justify-between text-[#16a34a] font-medium">
                    <span>
                      {t(lang, 'ডিসকাউন্ট', 'Discount')} ({breakdown.appliedCoupon?.code})
                    </span>
                    <span>-{formatINR(breakdown.discount)}</span>
                  </div>
                )}
                {breakdown.walletUsed > 0 && (
                  <div className="flex justify-between text-[#16a34a] font-medium">
                    <span>{t(lang, 'ওয়ালেট থেকে বাদ', 'Wallet Applied')}</span>
                    <span>-{formatINR(breakdown.walletUsed)}</span>
                  </div>
                )}
                <div className="flex justify-between text-base font-bold text-[#111827] pt-2 border-t border-stone-200">
                  <span>{t(lang, 'সর্বমোট বিল', 'Total Payable')}</span>
                  <span>{formatINR(breakdown.total)}</span>
                </div>
              </div>
            </div>

            <div className="p-4 border-t border-stone-200 bg-white">
              <button
                type="submit"
                className="w-full py-3 rounded-lg bg-[#16a34a] hover:bg-[#15803d] text-white text-sm font-semibold transition-colors tabular-nums cursor-pointer"
              >
                {t(lang, 'অর্ডার কনফার্ম করুন', 'Place Order')} · {formatINR(breakdown.total)}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}

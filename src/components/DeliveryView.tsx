import { useMemo, useState } from 'react';
import { Bike, Phone } from 'lucide-react';
import { AppState, DeliveryPartner, OrderStatus } from '../types';
import { formatINR, getStatusLabel, getStatusTone, t } from '../utils/i18n';
import { LiveTrackingMap } from './LiveTrackingMap';

interface DeliveryViewProps {
  state: AppState;
  onSelectPartner: (id: string) => void;
  onToggleOnline: (id: string) => void;
  onUpdateOrderStatus: (orderId: string, status: OrderStatus, deliveryPartnerId?: string) => void;
  onRequestWithdrawal: (partnerId: string, amount: number) => void;
  onRegisterPartner: (
    data: Pick<DeliveryPartner, 'name' | 'phone' | 'address' | 'vehicle' | 'license' | 'bankAccount'>
  ) => void;
}

export function DeliveryView({
  state,
  onSelectPartner,
  onToggleOnline,
  onUpdateOrderStatus,
  onRequestWithdrawal,
  onRegisterPartner,
}: DeliveryViewProps) {
  const { language: lang } = state;
  const [tab, setTab] = useState<'tasks' | 'income' | 'register'>('tasks');
  const [otpInputs, setOtpInputs] = useState<Record<string, string>>({});
  const [otpError, setOtpError] = useState<Record<string, string>>({});
  const [withdrawAmount, setWithdrawAmount] = useState('');

  // Partner registration state
  const [rName, setRName] = useState('');
  const [rPhone, setRPhone] = useState('');
  const [rAddress, setRAddress] = useState('');
  const [rVehicle, setRVehicle] = useState('');
  const [rLicense, setRLicense] = useState('');
  const [rBank, setRBank] = useState('');

  const partner =
    state.deliveryPartners.find((d) => d.id === state.activeDeliveryPartnerId) ||
    state.deliveryPartners[0];

  const availableRequests = useMemo(
    () =>
      state.orders.filter(
        (o) => !o.deliveryPartnerId && (o.status === 'ready' || o.status === 'preparing')
      ),
    [state.orders]
  );

  const activeDeliveries = useMemo(
    () =>
      state.orders.filter(
        (o) =>
          o.deliveryPartnerId === partner?.id &&
          o.status !== 'delivered' &&
          o.status !== 'cancelled'
      ),
    [partner?.id, state.orders]
  );

  const myWithdrawals = useMemo(
    () => state.withdrawals.filter((w) => w.partnerId === partner?.id),
    [partner?.id, state.withdrawals]
  );

  if (!partner) return null;

  const handleVerifyOtp = (orderId: string, expectedOtp: string) => {
    const typed = (otpInputs[orderId] || '').trim();
    if (typed !== expectedOtp) {
      setOtpError((prev) => ({
        ...prev,
        [orderId]: t(
          lang,
          `OTP মেলেনি! কাস্টমারের অর্ডার পেজ থেকে সঠিক কোড (${expectedOtp}) লিখুন।`,
          `Invalid OTP. Enter the customer's code (${expectedOtp}).`
        ),
      }));
      return;
    }
    setOtpError((prev) => ({ ...prev, [orderId]: '' }));
    onUpdateOrderStatus(orderId, 'delivered', partner.id);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6">
      {/* Header toolbar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-stone-200 pb-4">
        <div>
          <p className="text-xs font-medium text-[#ea580c]">
            {t(lang, 'ডেলিভারি পার্টনার অ্যাপ', 'Delivery Partner App')}
          </p>
          <h1 className="text-2xl font-bold text-[#111827] mt-0.5">{partner.name}</h1>
          <p className="text-xs text-stone-500 mt-0.5">
            {partner.vehicle} · {t(lang, 'রেটিং', 'Rating')} {partner.rating || '—'} ★
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <select
            value={partner.id}
            onChange={(e) => onSelectPartner(e.target.value)}
            aria-label="Switch delivery partner"
            className="px-3 py-2 text-sm border border-stone-300 rounded-lg bg-white"
          >
            {state.deliveryPartners.map((d) => (
              <option key={d.id} value={d.id}>
                {d.name}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={() => onToggleOnline(partner.id)}
            disabled={partner.status !== 'approved'}
            className={`px-5 py-2 rounded-lg text-sm font-semibold text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:bg-stone-300 ${
              partner.isOnline
                ? 'bg-[#16a34a] hover:bg-[#15803d]'
                : 'bg-stone-600 hover:bg-stone-700'
            }`}
          >
            {partner.isOnline ? t(lang, 'অনলাইন (চালু)', 'Online') : t(lang, 'অফলাইন', 'Offline')}
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar">
        {[
          { id: 'tasks', bn: 'ডেলিভারি টাস্ক', en: 'Deliveries' },
          { id: 'income', bn: 'আয়ের হিসাব', en: 'Earnings' },
          { id: 'register', bn: 'নতুন পার্টনার রেজিস্ট্রেশন', en: 'Partner Sign Up' },
        ].map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setTab(item.id as typeof tab)}
            className={`px-4 py-2 rounded-lg text-sm font-medium whitespace-nowrap shrink-0 cursor-pointer ${
              tab === item.id
                ? 'bg-[#111827] text-white'
                : 'bg-[#f8f7f5] text-stone-700 hover:bg-stone-200/70'
            }`}
          >
            {lang === 'bn' ? item.bn : item.en}
          </button>
        ))}
      </div>

      {tab === 'tasks' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Active deliveries */}
          <div className="lg:col-span-7 space-y-4">
            <h2 className="text-base font-semibold text-[#111827]">
              {t(lang, `চলমান ডেলিভারি (${activeDeliveries.length})`, `Active Deliveries (${activeDeliveries.length})`)}
            </h2>

            {activeDeliveries.length === 0 ? (
              <div className="p-10 text-center border border-dashed border-stone-300 rounded-xl space-y-2">
                <Bike className="w-7 h-7 text-stone-400 mx-auto" />
                <p className="text-sm font-semibold text-[#111827]">
                  {t(lang, 'কোনো সক্রিয় ডেলিভারি নেই', 'No active delivery right now')}
                </p>
                <p className="text-xs text-stone-500">
                  {t(
                    lang,
                    'ডানপাশের তালিকা থেকে নতুন ডেলিভারি রিকোয়েস্ট গ্রহণ করুন।',
                    'Accept a new delivery request from the feed.'
                  )}
                </p>
              </div>
            ) : (
              activeDeliveries.map((order) => (
                <div
                  key={order.id}
                  className="bg-white border border-stone-200 rounded-xl p-5 space-y-4"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <p className="font-mono text-xs text-stone-500">#{order.id}</p>
                      <h3 className="text-lg font-bold text-[#111827]">
                        {lang === 'bn' ? order.restaurantNameBn : order.restaurantNameEn}
                      </h3>
                    </div>
                    <span className={`text-sm font-semibold ${getStatusTone(order.status)}`}>
                      {getStatusLabel(order.status, lang)}
                    </span>
                  </div>

                  <LiveTrackingMap
                    restaurantName={lang === 'bn' ? order.restaurantNameBn : order.restaurantNameEn}
                    customerAddress={order.deliveryAddress}
                    status={order.status}
                    lang={lang}
                    endX={order.customerMapX}
                    endY={order.customerMapY}
                  />

                  <div className="flex flex-wrap items-center justify-between gap-3 text-sm border-t border-stone-100 pt-3">
                    <div>
                      <p className="font-semibold text-[#111827]">{order.customerName}</p>
                      <p className="text-xs text-stone-600">{order.deliveryAddress}</p>
                    </div>
                    <a
                      href={`tel:${order.customerPhone}`}
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-stone-300 text-xs font-medium text-[#111827] hover:bg-stone-50"
                    >
                      <Phone className="w-3.5 h-3.5" />
                      {order.customerPhone}
                    </a>
                  </div>

                  {/* Step action buttons */}
                  <div className="flex flex-wrap items-center gap-2">
                    {order.status === 'assigned' && (
                      <button
                        type="button"
                        onClick={() => onUpdateOrderStatus(order.id, 'picked_up', partner.id)}
                        className="px-4 py-2 rounded-lg bg-[#ea580c] text-white text-xs font-semibold cursor-pointer"
                      >
                        {t(lang, 'খাবার সংগ্রহ করেছি (Picked Up)', 'Mark Picked Up')}
                      </button>
                    )}
                    {order.status === 'picked_up' && (
                      <button
                        type="button"
                        onClick={() => onUpdateOrderStatus(order.id, 'on_the_way', partner.id)}
                        className="px-4 py-2 rounded-lg bg-[#ea580c] text-white text-xs font-semibold cursor-pointer"
                      >
                        {t(lang, 'ডেলিভারির পথে আছি', 'Start Delivery (On The Way)')}
                      </button>
                    )}
                    {order.status === 'on_the_way' && (
                      <div className="w-full space-y-2 pt-2 border-t border-stone-100">
                        <label className="text-xs font-semibold text-[#111827] block">
                          {t(lang, 'ডেলিভারি OTP ভেরিফিকেশন', 'Delivery OTP Verification')}
                        </label>
                        <div className="flex gap-2">
                          <input
                            type="text"
                            maxLength={4}
                            value={otpInputs[order.id] || ''}
                            onChange={(e) =>
                              setOtpInputs((prev) => ({ ...prev, [order.id]: e.target.value }))
                            }
                            placeholder={t(lang, '৪ সংখ্যার OTP লিখুন', 'Enter 4-digit OTP')}
                            className="flex-1 px-3 py-2 text-sm border border-stone-300 rounded-lg font-mono tracking-widest"
                          />
                          <button
                            type="button"
                            onClick={() => handleVerifyOtp(order.id, order.otp)}
                            className="px-5 py-2 rounded-lg bg-[#16a34a] hover:bg-[#15803d] text-white text-xs font-semibold whitespace-nowrap cursor-pointer"
                          >
                            {t(lang, 'ডেলিভারি সম্পন্ন', 'Complete Delivery')}
                          </button>
                        </div>
                        {otpError[order.id] && (
                          <p className="text-xs text-[#dc2626]">{otpError[order.id]}</p>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>

          {/* Incoming requests */}
          <div className="lg:col-span-5 space-y-4">
            <h2 className="text-base font-semibold text-[#111827]">
              {t(
                lang,
                `নতুন ডেলিভারি অনুরোধ (${availableRequests.length})`,
                `New Delivery Requests (${availableRequests.length})`
              )}
            </h2>

            {!partner.isOnline ? (
              <div className="p-6 text-center bg-[#f8f7f5] rounded-xl text-sm text-stone-600">
                {t(
                  lang,
                  'নতুন অর্ডার পেতে অনুগ্রহ করে "অনলাইন" চালু করুন।',
                  'Go Online to view and accept new delivery requests.'
                )}
              </div>
            ) : availableRequests.length === 0 ? (
              <div className="p-6 text-center border border-dashed border-stone-300 rounded-xl text-sm text-stone-500">
                {t(lang, 'বর্তমানে কোনো নতুন ডেলিভারি অনুরোধ নেই।', 'No pending pickup requests.')}
              </div>
            ) : (
              availableRequests.map((order) => (
                <article
                  key={order.id}
                  className="bg-white border border-stone-200 rounded-xl p-4 space-y-3"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-xs font-semibold text-[#111827]">
                      #{order.id}
                    </span>
                    <span className="text-sm font-bold text-[#16a34a] tabular-nums">
                      +{formatINR(order.deliveryPayout)}
                    </span>
                  </div>
                  <div className="text-xs space-y-1">
                    <p className="font-semibold text-[#111827]">
                      {t(lang, 'পিকআপ:', 'Pickup:')}{' '}
                      {lang === 'bn' ? order.restaurantNameBn : order.restaurantNameEn}
                    </p>
                    <p className="text-stone-600">
                      {t(lang, 'ড্রপ:', 'Drop:')} {order.deliveryAddress}
                    </p>
                    <p className="text-stone-500">{getStatusLabel(order.status, lang)}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onUpdateOrderStatus(order.id, 'assigned', partner.id)}
                    className="w-full py-2 rounded-lg bg-[#16a34a] hover:bg-[#15803d] text-white text-xs font-semibold cursor-pointer"
                  >
                    {t(lang, 'ডেলিভারি গ্রহণ করুন', 'Accept Delivery')}
                  </button>
                </article>
              ))
            )}
          </div>
        </div>
      )}

      {tab === 'income' && (
        <div className="space-y-6">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="p-5 rounded-xl border border-stone-200 bg-white">
              <p className="text-xs text-stone-500">{t(lang, 'আজকের আয়', "Today's Earnings")}</p>
              <p className="text-2xl font-bold text-[#111827] mt-1 tabular-nums">
                {formatINR(partner.todayEarnings)}
              </p>
            </div>
            <div className="p-5 rounded-xl border border-stone-200 bg-white">
              <p className="text-xs text-stone-500">{t(lang, 'সাপ্তাহিক আয়', 'Weekly Earnings')}</p>
              <p className="text-2xl font-bold text-[#111827] mt-1 tabular-nums">
                {formatINR(partner.weeklyEarnings)}
              </p>
            </div>
            <div className="p-5 rounded-xl border border-stone-200 bg-white">
              <p className="text-xs text-stone-500">{t(lang, 'মাসিক আয়', 'Monthly Earnings')}</p>
              <p className="text-2xl font-bold text-[#111827] mt-1 tabular-nums">
                {formatINR(partner.monthlyEarnings)}
              </p>
            </div>
            <div className="p-5 rounded-xl border border-stone-200 bg-white">
              <p className="text-xs text-stone-500">{t(lang, 'মোট সম্পন্ন ডেলিভারি', 'Completed Deliveries')}</p>
              <p className="text-2xl font-bold text-[#16a34a] mt-1 tabular-nums">
                {partner.completedDeliveries}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                onRequestWithdrawal(partner.id, Number(withdrawAmount));
                setWithdrawAmount('');
              }}
              className="bg-white border border-stone-200 rounded-xl p-5 space-y-4"
            >
              <div>
                <h3 className="text-base font-semibold text-[#111827]">
                  {t(lang, 'টাকা উত্তোলনের অনুরোধ', 'Request Payout Withdrawal')}
                </h3>
                <p className="text-xs text-stone-500 mt-0.5 tabular-nums">
                  {t(lang, 'প্রাপ্য ব্যালেন্স', 'Pending payout')}:{' '}
                  <strong className="text-[#16a34a]">{formatINR(partner.pendingPayout)}</strong> ·{' '}
                  {partner.bankAccount}
                </p>
              </div>
              <div className="flex gap-2">
                <input
                  type="number"
                  required
                  value={withdrawAmount}
                  onChange={(e) => setWithdrawAmount(e.target.value)}
                  placeholder={t(lang, 'টাকার পরিমাণ (₹)', 'Amount (₹)')}
                  className="flex-1 px-3 py-2 text-sm border border-stone-300 rounded-lg tabular-nums"
                />
                <button
                  type="submit"
                  className="px-5 py-2 rounded-lg bg-[#ea580c] text-white text-sm font-semibold cursor-pointer"
                >
                  {t(lang, 'উত্তোলন', 'Withdraw')}
                </button>
              </div>
            </form>

            <div className="bg-white border border-stone-200 rounded-xl p-5 space-y-3">
              <h3 className="text-base font-semibold text-[#111827]">
                {t(lang, 'উত্তোলনের ইতিহাস', 'Withdrawal History')}
              </h3>
              {myWithdrawals.length === 0 ? (
                <p className="text-xs text-stone-500">
                  {t(lang, 'কোনো উত্তোলনের অনুরোধ নেই।', 'No withdrawal requests yet.')}
                </p>
              ) : (
                <div className="divide-y divide-stone-100">
                  {myWithdrawals.map((w) => (
                    <div key={w.id} className="py-2.5 flex items-center justify-between text-sm">
                      <span className="text-stone-600 tabular-nums">{w.requestedAt}</span>
                      <span className="font-semibold tabular-nums">{formatINR(w.amount)}</span>
                      <span
                        className={`text-xs font-semibold ${
                          w.status === 'paid'
                            ? 'text-[#16a34a]'
                            : w.status === 'rejected'
                            ? 'text-[#dc2626]'
                            : 'text-[#ea580c]'
                        }`}
                      >
                        {w.status === 'paid'
                          ? t(lang, 'পরিশোধিত', 'Paid')
                          : w.status === 'rejected'
                          ? t(lang, 'বাতিল', 'Rejected')
                          : t(lang, 'অপেক্ষমাণ', 'Pending')}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {tab === 'register' && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!rName.trim()) return;
            onRegisterPartner({
              name: rName.trim(),
              phone: rPhone.trim() || '+91 98300 00000',
              address: rAddress.trim() || 'কলকাতা',
              vehicle: rVehicle.trim() || 'Bike · WB 02 XX 0000',
              license: rLicense.trim() || 'WB02 2024001122',
              bankAccount: rBank.trim() || 'SBI •••• 9900',
            });
            setRName('');
            setRPhone('');
            setRAddress('');
            setRVehicle('');
            setRLicense('');
            setRBank('');
            setTab('tasks');
          }}
          className="max-w-xl bg-white border border-stone-200 rounded-xl p-6 space-y-4"
        >
          <h2 className="text-lg font-bold text-[#111827]">
            {t(lang, 'ডেলিভারি পার্টনার হিসেবে যুক্ত হন', 'Join as a Delivery Partner')}
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <input
              required
              value={rName}
              onChange={(e) => setRName(e.target.value)}
              placeholder={t(lang, 'পূর্ণ নাম', 'Full Name')}
              className="px-3 py-2 text-sm border border-stone-300 rounded-lg"
            />
            <input
              value={rPhone}
              onChange={(e) => setRPhone(e.target.value)}
              placeholder={t(lang, 'মোবাইল নম্বর', 'Mobile Number')}
              className="px-3 py-2 text-sm border border-stone-300 rounded-lg"
            />
            <input
              value={rVehicle}
              onChange={(e) => setRVehicle(e.target.value)}
              placeholder={t(lang, 'গাড়ির বিবরণ ও নম্বর', 'Vehicle Details')}
              className="px-3 py-2 text-sm border border-stone-300 rounded-lg"
            />
            <input
              value={rLicense}
              onChange={(e) => setRLicense(e.target.value)}
              placeholder={t(lang, 'ড্রাইভিং লাইসেন্স নম্বর', 'Driving License')}
              className="px-3 py-2 text-sm border border-stone-300 rounded-lg font-mono"
            />
            <input
              value={rBank}
              onChange={(e) => setRBank(e.target.value)}
              placeholder={t(lang, 'ব্যাংক অ্যাকাউন্ট', 'Bank Account')}
              className="px-3 py-2 text-sm border border-stone-300 rounded-lg sm:col-span-2"
            />
            <input
              value={rAddress}
              onChange={(e) => setRAddress(e.target.value)}
              placeholder={t(lang, 'ঠিকানা', 'Address')}
              className="px-3 py-2 text-sm border border-stone-300 rounded-lg sm:col-span-2"
            />
          </div>
          <button
            type="submit"
            className="px-5 py-2.5 rounded-lg bg-[#16a34a] text-white text-sm font-semibold cursor-pointer"
          >
            {t(lang, 'আবেদন জমা দিন', 'Submit Application')}
          </button>
        </form>
      )}
    </div>
  );
}

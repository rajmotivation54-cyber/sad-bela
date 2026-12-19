import { useMemo, useState } from 'react';
import { RotateCcw } from 'lucide-react';
import { AppState, Coupon, DeliveryPartner, OrderStatus, Restaurant } from '../types';
import { formatINR, getStatusLabel, getStatusTone, t } from '../utils/i18n';

interface AdminViewProps {
  state: AppState;
  onSetRestaurantStatus: (id: string, status: Restaurant['status']) => void;
  onSetRestaurantCommission: (id: string, rate: number) => void;
  onToggleRestaurantFeatured: (id: string) => void;
  onSetPartnerStatus: (id: string, status: DeliveryPartner['status']) => void;
  onAssignPartner: (orderId: string, status: OrderStatus, partnerId: string) => void;
  onApproveRefund: (orderId: string) => void;
  onToggleCustomerBlock: (id: string) => void;
  onResolveComplaint: (id: string) => void;
  onProcessWithdrawal: (id: string, status: 'paid' | 'rejected') => void;
  onAddCoupon: (coupon: Omit<Coupon, 'id'>) => void;
  onToggleCoupon: (id: string) => void;
  onToggleBanner: (id: string) => void;
  onResetDemoData: () => void;
}

type AdminTab = 'overview' | 'orders' | 'restaurants' | 'delivery' | 'users' | 'promotions';

export function AdminView({
  state,
  onSetRestaurantStatus,
  onSetRestaurantCommission,
  onToggleRestaurantFeatured,
  onSetPartnerStatus,
  onAssignPartner,
  onApproveRefund,
  onToggleCustomerBlock,
  onResolveComplaint,
  onProcessWithdrawal,
  onAddCoupon,
  onToggleCoupon,
  onToggleBanner,
  onResetDemoData,
}: AdminViewProps) {
  const { language: lang } = state;
  const [tab, setTab] = useState<AdminTab>('overview');
  const [orderFilter, setOrderFilter] = useState<'all' | 'active' | 'delivered' | 'cancelled'>('all');

  // Add coupon state
  const [cpCode, setCpCode] = useState('');
  const [cpTitle, setCpTitle] = useState('');
  const [cpType, setCpType] = useState<'flat' | 'percent'>('flat');
  const [cpValue, setCpValue] = useState('50');
  const [cpMin, setCpMin] = useState('200');

  const financials = useMemo(() => {
    const valid = state.orders.filter((o) => o.status !== 'cancelled');
    const gmv = valid.reduce((s, o) => s + o.subtotal, 0);
    const commission = valid.reduce((s, o) => s + o.commissionAmount, 0);
    const deliveryCharges = valid.reduce((s, o) => s + o.deliveryCharge, 0);
    const platformFees = valid.reduce((s, o) => s + o.platformFee, 0);
    const riderCost = valid.reduce((s, o) => s + o.deliveryPayout, 0);
    const totalPlatformRevenue = commission + deliveryCharges + platformFees;
    const netProfit = totalPlatformRevenue - riderCost;
    return { gmv, commission, deliveryCharges, platformFees, riderCost, totalPlatformRevenue, netProfit };
  }, [state.orders]);

  const filteredOrders = useMemo(() => {
    if (orderFilter === 'all') return state.orders;
    if (orderFilter === 'delivered') return state.orders.filter((o) => o.status === 'delivered');
    if (orderFilter === 'cancelled') return state.orders.filter((o) => o.status === 'cancelled');
    return state.orders.filter((o) => o.status !== 'delivered' && o.status !== 'cancelled');
  }, [orderFilter, state.orders]);

  const pendingRestCount = state.restaurants.filter((r) => r.status === 'pending').length;
  const pendingPartnerCount = state.deliveryPartners.filter((d) => d.status === 'pending').length;
  const pendingWithdrawCount = state.withdrawals.filter((w) => w.status === 'pending').length;

  const onlinePartners = state.deliveryPartners.filter((d) => d.status === 'approved' && d.isOnline);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-stone-200 pb-4">
        <div>
          <p className="text-xs font-medium text-[#ea580c]">
            {t(lang, 'অ্যাডমিন কন্ট্রোল প্যানেল', 'Admin Control Panel')}
          </p>
          <h1 className="text-2xl font-bold text-[#111827] mt-0.5">
            {t(lang, 'সম্পূর্ণ প্ল্যাটফর্ম ব্যবস্থাপনা', 'Platform Operations & Financials')}
          </h1>
        </div>

        <button
          type="button"
          onClick={onResetDemoData}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-stone-300 text-xs font-medium text-stone-700 hover:bg-stone-50 whitespace-nowrap shrink-0 cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          {t(lang, 'ডেমো ডেটা রিসেট', 'Reset Demo Data')}
        </button>
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar">
        {[
          { id: 'overview', bn: 'আর্থিক ওভারভিউ', en: 'Financials' },
          { id: 'orders', bn: `অর্ডার (${state.orders.length})`, en: `Orders (${state.orders.length})` },
          {
            id: 'restaurants',
            bn: `রেস্টুরেন্ট (${pendingRestCount} নতুন)`,
            en: `Restaurants (${pendingRestCount})`,
          },
          {
            id: 'delivery',
            bn: `ডেলিভারি (${pendingPartnerCount + pendingWithdrawCount})`,
            en: `Delivery (${pendingPartnerCount + pendingWithdrawCount})`,
          },
          { id: 'users', bn: 'গ্রাহক ও অভিযোগ', en: 'Users & Support' },
          { id: 'promotions', bn: 'প্রমোশন ও কুপন', en: 'Promotions' },
        ].map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setTab(item.id as AdminTab)}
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

      {/* OVERVIEW / FINANCIALS */}
      {tab === 'overview' && (
        <div className="space-y-6">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="p-5 rounded-xl border border-stone-200 bg-white">
              <p className="text-xs text-stone-500">{t(lang, 'মোট খাবার বিক্রি (GMV)', 'Total Food GMV')}</p>
              <p className="text-2xl font-bold text-[#111827] mt-1 tabular-nums">
                {formatINR(financials.gmv)}
              </p>
            </div>
            <div className="p-5 rounded-xl border border-stone-200 bg-white">
              <p className="text-xs text-stone-500">{t(lang, 'রেস্টুরেন্ট কমিশন (১০%)', 'Restaurant Commission')}</p>
              <p className="text-2xl font-bold text-[#ea580c] mt-1 tabular-nums">
                {formatINR(financials.commission)}
              </p>
            </div>
            <div className="p-5 rounded-xl border border-stone-200 bg-white">
              <p className="text-xs text-stone-500">{t(lang, 'প্ল্যাটফর্মের মোট আয়', 'Gross Platform Revenue')}</p>
              <p className="text-2xl font-bold text-[#111827] mt-1 tabular-nums">
                {formatINR(financials.totalPlatformRevenue)}
              </p>
            </div>
            <div className="p-5 rounded-xl border border-stone-200 bg-white">
              <p className="text-xs text-stone-500">{t(lang, 'প্রকৃত লাভ (রাইডার খরচ বাদে)', 'Net Earnings')}</p>
              <p
                className={`text-2xl font-bold mt-1 tabular-nums ${
                  financials.netProfit >= 0 ? 'text-[#16a34a]' : 'text-[#dc2626]'
                }`}
              >
                {formatINR(financials.netProfit)}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-white border border-stone-200 rounded-xl p-5 space-y-4">
              <h2 className="text-base font-semibold text-[#111827]">
                {t(lang, 'আয়ের উৎস বিভাজন', 'Revenue Breakdown')}
              </h2>
              {[
                {
                  label: t(lang, 'রেস্টুরেন্ট কমিশন', 'Restaurant Commission'),
                  amount: financials.commission,
                  color: 'bg-[#ea580c]',
                },
                {
                  label: t(lang, 'ডেলিভারি চার্জ', 'Delivery Charges'),
                  amount: financials.deliveryCharges,
                  color: 'bg-[#111827]',
                },
                {
                  label: t(lang, 'প্ল্যাটফর্ম ফি (₹৫/অর্ডার)', 'Platform Fees (₹5/order)'),
                  amount: financials.platformFees,
                  color: 'bg-[#16a34a]',
                },
                {
                  label: t(lang, 'ডেলিভারি পার্টনার পেআউট', 'Delivery Partner Cost'),
                  amount: financials.riderCost,
                  color: 'bg-[#dc2626]',
                },
              ].map((row) => {
                const maxVal = Math.max(financials.totalPlatformRevenue, financials.riderCost, 1);
                const pct = Math.min(100, Math.round((row.amount / maxVal) * 100));
                return (
                  <div key={row.label} className="space-y-1.5">
                    <div className="flex justify-between text-sm tabular-nums">
                      <span className="text-stone-700">{row.label}</span>
                      <span className="font-semibold text-[#111827]">{formatINR(row.amount)}</span>
                    </div>
                    <div className="h-2 w-full bg-stone-100 rounded-full overflow-hidden">
                      <div className={`h-full ${row.color} rounded-full`} style={{ width: `${pct}%` }} />
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="bg-[#f8f7f5] border border-stone-200 rounded-xl p-5 space-y-3">
              <h2 className="text-base font-semibold text-[#111827]">
                {t(lang, 'কমিশন মডেল উদাহরণ (₹৫০০ অর্ডার)', 'Commission Model (₹500 Order Example)')}
              </h2>
              <div className="divide-y divide-stone-200 text-sm tabular-nums">
                <div className="py-2 flex justify-between">
                  <span className="text-stone-600">{t(lang, 'খাবারের দাম', 'Food Subtotal')}</span>
                  <span className="font-semibold">₹500</span>
                </div>
                <div className="py-2 flex justify-between">
                  <span className="text-stone-600">{t(lang, 'রেস্টুরেন্ট কমিশন (১০%)', 'Restaurant Commission (10%)')}</span>
                  <span className="font-semibold text-[#ea580c]">₹50</span>
                </div>
                <div className="py-2 flex justify-between">
                  <span className="text-stone-600">{t(lang, 'ডেলিভারি চার্জ', 'Delivery Charge')}</span>
                  <span className="font-semibold">₹30</span>
                </div>
                <div className="py-2 flex justify-between">
                  <span className="text-stone-600">{t(lang, 'প্ল্যাটফর্ম ফি', 'Platform Fee')}</span>
                  <span className="font-semibold">₹5</span>
                </div>
                <div className="py-2.5 flex justify-between font-bold text-[#111827]">
                  <span>{t(lang, 'প্ল্যাটফর্মের মোট আয়', 'Total Platform Gross')}</span>
                  <span className="text-[#16a34a]">₹85</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ORDERS */}
      {tab === 'orders' && (
        <div className="space-y-4">
          <div className="flex items-center gap-2">
            {(['all', 'active', 'delivered', 'cancelled'] as const).map((f) => (
              <button
                key={f}
                type="button"
                onClick={() => setOrderFilter(f)}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-medium cursor-pointer ${
                  orderFilter === f ? 'bg-[#ea580c] text-white' : 'bg-[#f8f7f5] text-stone-700'
                }`}
              >
                {f === 'all'
                  ? t(lang, 'সব', 'All')
                  : f === 'active'
                  ? t(lang, 'চলমান', 'Active')
                  : f === 'delivered'
                  ? t(lang, 'সম্পন্ন', 'Delivered')
                  : t(lang, 'বাতিল', 'Cancelled')}
              </button>
            ))}
          </div>

          <div className="bg-white border border-stone-200 rounded-xl overflow-x-auto">
            <table className="w-full text-sm text-left min-w-[780px]">
              <thead className="border-b border-stone-200 bg-[#f8f7f5] text-xs text-stone-600">
                <tr>
                  <th className="px-4 py-3 font-semibold">Order</th>
                  <th className="px-4 py-3 font-semibold">{t(lang, 'রেস্টুরেন্ট', 'Restaurant')}</th>
                  <th className="px-4 py-3 font-semibold">{t(lang, 'গ্রাহক', 'Customer')}</th>
                  <th className="px-4 py-3 font-semibold text-right">{t(lang, 'বিল', 'Total')}</th>
                  <th className="px-4 py-3 font-semibold text-right">{t(lang, 'কমিশন', 'Commission')}</th>
                  <th className="px-4 py-3 font-semibold">{t(lang, 'স্ট্যাটাস', 'Status')}</th>
                  <th className="px-4 py-3 font-semibold text-right">{t(lang, 'অ্যাকশন', 'Action')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {filteredOrders.map((o) => (
                  <tr key={o.id} className="hover:bg-stone-50">
                    <td className="px-4 py-3 font-mono text-xs font-semibold tabular-nums">#{o.id}</td>
                    <td className="px-4 py-3">{lang === 'bn' ? o.restaurantNameBn : o.restaurantNameEn}</td>
                    <td className="px-4 py-3 text-stone-600">{o.customerName}</td>
                    <td className="px-4 py-3 text-right font-semibold tabular-nums">{formatINR(o.total)}</td>
                    <td className="px-4 py-3 text-right text-[#ea580c] font-semibold tabular-nums">
                      {formatINR(o.commissionAmount)}
                    </td>
                    <td className={`px-4 py-3 text-xs font-semibold ${getStatusTone(o.status)}`}>
                      {getStatusLabel(o.status, lang)}
                    </td>
                    <td className="px-4 py-3 text-right">
                      {o.refundRequested && !o.refundApproved ? (
                        <button
                          type="button"
                          onClick={() => onApproveRefund(o.id)}
                          className="px-3 py-1 rounded bg-[#16a34a] text-white text-xs font-semibold cursor-pointer"
                        >
                          {t(lang, 'রিফান্ড অনুমোদন', 'Approve Refund')}
                        </button>
                      ) : !o.deliveryPartnerId &&
                        (o.status === 'ready' || o.status === 'preparing') &&
                        onlinePartners.length > 0 ? (
                        <select
                          defaultValue=""
                          onChange={(e) => {
                            if (e.target.value) onAssignPartner(o.id, 'assigned', e.target.value);
                          }}
                          className="px-2 py-1 text-xs border border-stone-300 rounded bg-white"
                        >
                          <option value="">{t(lang, 'রাইডার যুক্ত করুন', 'Assign Rider')}</option>
                          {onlinePartners.map((d) => (
                            <option key={d.id} value={d.id}>
                              {d.name}
                            </option>
                          ))}
                        </select>
                      ) : (
                        <span className="text-xs text-stone-400">
                          {o.deliveryPartnerName || '—'}
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* RESTAURANTS */}
      {tab === 'restaurants' && (
        <div className="bg-white border border-stone-200 rounded-xl overflow-x-auto">
          <table className="w-full text-sm text-left min-w-[780px]">
            <thead className="border-b border-stone-200 bg-[#f8f7f5] text-xs text-stone-600">
              <tr>
                <th className="px-4 py-3 font-semibold">{t(lang, 'রেস্টুরেন্ট', 'Restaurant')}</th>
                <th className="px-4 py-3 font-semibold">{t(lang, 'মালিক ও FSSAI', 'Owner & FSSAI')}</th>
                <th className="px-4 py-3 font-semibold text-right">{t(lang, 'কমিশন %', 'Commission %')}</th>
                <th className="px-4 py-3 font-semibold text-center">{t(lang, 'ফিচার্ড', 'Featured')}</th>
                <th className="px-4 py-3 font-semibold">{t(lang, 'স্ট্যাটাস', 'Status')}</th>
                <th className="px-4 py-3 font-semibold text-right">{t(lang, 'অ্যাকশন', 'Action')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {state.restaurants.map((r) => (
                <tr key={r.id} className="hover:bg-stone-50">
                  <td className="px-4 py-3 font-semibold text-[#111827]">
                    {lang === 'bn' ? r.nameBn : r.nameEn}
                  </td>
                  <td className="px-4 py-3 text-xs text-stone-600">
                    <p>{r.ownerName}</p>
                    <p className="font-mono text-stone-400">{r.fssai}</p>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <input
                      type="number"
                      min={0}
                      max={35}
                      value={r.commissionRate}
                      onChange={(e) => onSetRestaurantCommission(r.id, Number(e.target.value))}
                      className="w-16 px-2 py-1 text-right text-xs border border-stone-300 rounded tabular-nums"
                    />
                  </td>
                  <td className="px-4 py-3 text-center">
                    <button
                      type="button"
                      onClick={() => onToggleRestaurantFeatured(r.id)}
                      className={`text-xs font-semibold cursor-pointer ${
                        r.featured ? 'text-[#ea580c]' : 'text-stone-400'
                      }`}
                    >
                      {r.featured ? t(lang, 'হ্যাঁ', 'Yes') : t(lang, 'না', 'No')}
                    </button>
                  </td>
                  <td className="px-4 py-3 text-xs font-semibold">
                    <span
                      className={
                        r.status === 'approved'
                          ? 'text-[#16a34a]'
                          : r.status === 'pending'
                          ? 'text-[#ea580c]'
                          : 'text-[#dc2626]'
                      }
                    >
                      {r.status === 'approved'
                        ? t(lang, 'অনুমোদিত', 'Approved')
                        : r.status === 'pending'
                        ? t(lang, 'নতুন আবেদন', 'Pending')
                        : t(lang, 'ব্লকড', 'Blocked')}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right space-x-2">
                    {r.status !== 'approved' && (
                      <button
                        type="button"
                        onClick={() => onSetRestaurantStatus(r.id, 'approved')}
                        className="px-3 py-1 rounded bg-[#16a34a] text-white text-xs font-semibold cursor-pointer"
                      >
                        {t(lang, 'অনুমোদন', 'Approve')}
                      </button>
                    )}
                    {r.status !== 'blocked' && (
                      <button
                        type="button"
                        onClick={() => onSetRestaurantStatus(r.id, 'blocked')}
                        className="px-3 py-1 rounded border border-[#dc2626] text-[#dc2626] text-xs font-semibold cursor-pointer"
                      >
                        {t(lang, 'ব্লক', 'Block')}
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* DELIVERY & PAYOUTS */}
      {tab === 'delivery' && (
        <div className="space-y-6">
          <div className="bg-white border border-stone-200 rounded-xl overflow-x-auto">
            <table className="w-full text-sm text-left min-w-[680px]">
              <thead className="border-b border-stone-200 bg-[#f8f7f5] text-xs text-stone-600">
                <tr>
                  <th className="px-4 py-3 font-semibold">{t(lang, 'পার্টনার', 'Partner')}</th>
                  <th className="px-4 py-3 font-semibold">{t(lang, 'গাড়ি', 'Vehicle')}</th>
                  <th className="px-4 py-3 font-semibold text-right">{t(lang, 'সম্পন্ন', 'Trips')}</th>
                  <th className="px-4 py-3 font-semibold">{t(lang, 'অবস্থা', 'Status')}</th>
                  <th className="px-4 py-3 font-semibold text-right">{t(lang, 'অ্যাকশন', 'Action')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {state.deliveryPartners.map((d) => (
                  <tr key={d.id} className="hover:bg-stone-50">
                    <td className="px-4 py-3">
                      <p className="font-semibold text-[#111827]">{d.name}</p>
                      <p className="text-xs text-stone-500">{d.phone}</p>
                    </td>
                    <td className="px-4 py-3 text-xs text-stone-600">{d.vehicle}</td>
                    <td className="px-4 py-3 text-right tabular-nums">{d.completedDeliveries}</td>
                    <td className="px-4 py-3 text-xs font-semibold">
                      <span
                        className={
                          d.status === 'approved'
                            ? d.isOnline
                              ? 'text-[#16a34a]'
                              : 'text-stone-500'
                            : 'text-[#ea580c]'
                        }
                      >
                        {d.status === 'pending'
                          ? t(lang, 'অনুমোদন বাকি', 'Pending')
                          : d.status === 'blocked'
                          ? t(lang, 'ব্লকড', 'Blocked')
                          : d.isOnline
                          ? t(lang, 'অনলাইন', 'Online')
                          : t(lang, 'অফলাইন', 'Offline')}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right space-x-2">
                      {d.status !== 'approved' && (
                        <button
                          type="button"
                          onClick={() => onSetPartnerStatus(d.id, 'approved')}
                          className="px-3 py-1 rounded bg-[#16a34a] text-white text-xs font-semibold cursor-pointer"
                        >
                          {t(lang, 'অনুমোদন', 'Approve')}
                        </button>
                      )}
                      {d.status !== 'blocked' && (
                        <button
                          type="button"
                          onClick={() => onSetPartnerStatus(d.id, 'blocked')}
                          className="px-3 py-1 rounded border border-[#dc2626] text-[#dc2626] text-xs font-semibold cursor-pointer"
                        >
                          {t(lang, 'ব্লক', 'Block')}
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="bg-white border border-stone-200 rounded-xl p-5 space-y-3">
            <h2 className="text-base font-semibold text-[#111827]">
              {t(lang, 'ডেলিভারি পার্টনার পেআউট অনুরোধ', 'Partner Withdrawal Requests')}
            </h2>
            {state.withdrawals.length === 0 ? (
              <p className="text-xs text-stone-500">{t(lang, 'কোনো অনুরোধ নেই।', 'No pending withdrawals.')}</p>
            ) : (
              <div className="divide-y divide-stone-100">
                {state.withdrawals.map((w) => (
                  <div key={w.id} className="py-3 flex flex-wrap items-center justify-between gap-3 text-sm">
                    <div>
                      <p className="font-semibold text-[#111827]">{w.partnerName}</p>
                      <p className="text-xs text-stone-500 tabular-nums">{w.requestedAt}</p>
                    </div>
                    <span className="font-bold tabular-nums">{formatINR(w.amount)}</span>
                    {w.status === 'pending' ? (
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() => onProcessWithdrawal(w.id, 'paid')}
                          className="px-3 py-1 rounded bg-[#16a34a] text-white text-xs font-semibold cursor-pointer"
                        >
                          {t(lang, 'পরিশোধ করুন', 'Mark Paid')}
                        </button>
                        <button
                          type="button"
                          onClick={() => onProcessWithdrawal(w.id, 'rejected')}
                          className="px-3 py-1 rounded border border-[#dc2626] text-[#dc2626] text-xs font-semibold cursor-pointer"
                        >
                          {t(lang, 'বাতিল', 'Reject')}
                        </button>
                      </div>
                    ) : (
                      <span
                        className={`text-xs font-semibold ${
                          w.status === 'paid' ? 'text-[#16a34a]' : 'text-[#dc2626]'
                        }`}
                      >
                        {w.status === 'paid' ? t(lang, 'পরিশোধিত', 'Paid') : t(lang, 'বাতিল', 'Rejected')}
                      </span>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* USERS & COMPLAINTS */}
      {tab === 'users' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-white border border-stone-200 rounded-xl p-5 space-y-3">
            <h2 className="text-base font-semibold text-[#111827]">
              {t(lang, 'গ্রাহক তালিকা', 'Customers')}
            </h2>
            <div className="divide-y divide-stone-100">
              {state.customersList.map((c) => (
                <div key={c.id} className="py-3 flex items-center justify-between gap-3">
                  <div>
                    <p className="text-sm font-semibold text-[#111827]">{c.name}</p>
                    <p className="text-xs text-stone-500">{c.phone}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onToggleCustomerBlock(c.id)}
                    className={`px-3 py-1 rounded text-xs font-semibold cursor-pointer ${
                      c.isBlocked
                        ? 'bg-[#16a34a] text-white'
                        : 'border border-[#dc2626] text-[#dc2626]'
                    }`}
                  >
                    {c.isBlocked ? t(lang, 'আনব্লক', 'Unblock') : t(lang, 'ব্লক', 'Block')}
                  </button>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-white border border-stone-200 rounded-xl p-5 space-y-3">
            <h2 className="text-base font-semibold text-[#111827]">
              {t(lang, 'গ্রাহকদের অভিযোগ', 'Support Tickets & Complaints')}
            </h2>
            <div className="divide-y divide-stone-100">
              {state.complaints.map((cmp) => (
                <div key={cmp.id} className="py-3 space-y-1.5">
                  <div className="flex items-center justify-between text-xs text-stone-500">
                    <span className="font-mono font-semibold text-[#111827]">#{cmp.orderId}</span>
                    <span className={cmp.status === 'resolved' ? 'text-[#16a34a]' : 'text-[#ea580c]'}>
                      {cmp.status === 'resolved' ? t(lang, 'সমাধান হয়েছে', 'Resolved') : t(lang, 'খোলা', 'Open')}
                    </span>
                  </div>
                  <p className="text-sm font-semibold text-[#111827]">{cmp.subject}</p>
                  <p className="text-xs text-stone-600">{cmp.message}</p>
                  {cmp.status === 'open' && (
                    <button
                      type="button"
                      onClick={() => onResolveComplaint(cmp.id)}
                      className="text-xs font-semibold text-[#16a34a] hover:underline cursor-pointer"
                    >
                      {t(lang, 'সমাধান হিসেবে চিহ্নিত করুন', 'Mark as resolved')}
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* PROMOTIONS */}
      {tab === 'promotions' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="space-y-4">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!cpCode.trim()) return;
                onAddCoupon({
                  code: cpCode.trim().toUpperCase(),
                  titleBn: cpTitle.trim() || `${cpCode.toUpperCase()} অফার`,
                  titleEn: cpTitle.trim() || `${cpCode.toUpperCase()} offer`,
                  discountType: cpType,
                  value: Number(cpValue) || 20,
                  maxDiscount: cpType === 'flat' ? Number(cpValue) || 20 : 120,
                  minOrder: Number(cpMin) || 150,
                  active: true,
                });
                setCpCode('');
                setCpTitle('');
              }}
              className="bg-white border border-stone-200 rounded-xl p-5 space-y-3"
            >
              <h2 className="text-base font-semibold text-[#111827]">
                {t(lang, 'নতুন ডিসকাউন্ট কুপন তৈরি করুন', 'Create Discount Coupon')}
              </h2>
              <div className="grid grid-cols-2 gap-2">
                <input
                  required
                  value={cpCode}
                  onChange={(e) => setCpCode(e.target.value.toUpperCase())}
                  placeholder="CODE (e.g. FEST50)"
                  className="px-3 py-2 text-sm border border-stone-300 rounded-lg font-mono uppercase"
                />
                <select
                  value={cpType}
                  onChange={(e) => setCpType(e.target.value as 'flat' | 'percent')}
                  className="px-3 py-2 text-sm border border-stone-300 rounded-lg bg-white"
                >
                  <option value="flat">Flat ₹</option>
                  <option value="percent">Percent %</option>
                </select>
                <input
                  type="number"
                  value={cpValue}
                  onChange={(e) => setCpValue(e.target.value)}
                  placeholder={t(lang, 'ছাড়ের পরিমাণ', 'Value')}
                  className="px-3 py-2 text-sm border border-stone-300 rounded-lg tabular-nums"
                />
                <input
                  type="number"
                  value={cpMin}
                  onChange={(e) => setCpMin(e.target.value)}
                  placeholder={t(lang, 'ন্যূনতম অর্ডার (₹)', 'Min Order (₹)')}
                  className="px-3 py-2 text-sm border border-stone-300 rounded-lg tabular-nums"
                />
              </div>
              <input
                value={cpTitle}
                onChange={(e) => setCpTitle(e.target.value)}
                placeholder={t(lang, 'অফারের বিবরণ', 'Offer description')}
                className="w-full px-3 py-2 text-sm border border-stone-300 rounded-lg"
              />
              <button
                type="submit"
                className="px-4 py-2 rounded-lg bg-[#ea580c] text-white text-sm font-semibold cursor-pointer"
              >
                {t(lang, 'কুপন চালু করুন', 'Publish Coupon')}
              </button>
            </form>

            <div className="bg-white border border-stone-200 rounded-xl p-5 space-y-3">
              <h2 className="text-base font-semibold text-[#111827]">
                {t(lang, 'হোমপেজ ব্যানার', 'Promotional Banner')}
              </h2>
              {state.banners.map((b) => (
                <div key={b.id} className="flex items-center justify-between gap-3 text-sm">
                  <p className="text-stone-700 truncate">{lang === 'bn' ? b.titleBn : b.titleEn}</p>
                  <button
                    type="button"
                    onClick={() => onToggleBanner(b.id)}
                    className={`px-3 py-1 rounded text-xs font-semibold shrink-0 cursor-pointer ${
                      b.active ? 'bg-green-50 text-[#16a34a]' : 'bg-stone-100 text-stone-600'
                    }`}
                  >
                    {b.active ? t(lang, 'চালু', 'Active') : t(lang, 'বন্ধ', 'Paused')}
                  </button>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-white border border-stone-200 rounded-xl p-5 space-y-3 h-fit">
            <h2 className="text-base font-semibold text-[#111827]">
              {t(lang, 'সকল কুপন', 'All Coupons')}
            </h2>
            <div className="divide-y divide-stone-100">
              {state.coupons.map((cp) => (
                <div key={cp.id} className="py-3 flex items-center justify-between gap-3">
                  <div>
                    <p className="font-mono text-sm font-bold text-[#111827]">{cp.code}</p>
                    <p className="text-xs text-stone-500">{lang === 'bn' ? cp.titleBn : cp.titleEn}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onToggleCoupon(cp.id)}
                    className={`px-3 py-1 rounded text-xs font-semibold cursor-pointer ${
                      cp.active ? 'bg-green-50 text-[#16a34a]' : 'bg-stone-100 text-stone-600'
                    }`}
                  >
                    {cp.active ? t(lang, 'চালু', 'Active') : t(lang, 'বন্ধ', 'Off')}
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

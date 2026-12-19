import { useMemo, useState } from 'react';
import { Check, Plus, Trash2, X } from 'lucide-react';
import { CATEGORY_LIST, IMAGES } from '../data/seedData';
import { AppState, FoodCategory, FoodItem, OrderStatus, Restaurant } from '../types';
import { formatINR, formatShortTime, getPaymentLabel, getStatusLabel, getStatusTone, t } from '../utils/i18n';
import { FoodImage } from './FoodImage';

interface RestaurantViewProps {
  state: AppState;
  onSelectRestaurant: (id: string) => void;
  onUpdateOrderStatus: (orderId: string, status: OrderStatus) => void;
  onAddFood: (item: Omit<FoodItem, 'id' | 'rating' | 'reviewCount'>) => void;
  onUpdateFood: (foodId: string, patch: Partial<FoodItem>) => void;
  onDeleteFood: (foodId: string) => void;
  onRegisterRestaurant: (
    data: Omit<Restaurant, 'id' | 'rating' | 'status' | 'featured' | 'availableBalance' | 'mapX' | 'mapY'>
  ) => void;
}

type RestTab = 'dashboard' | 'orders' | 'menu' | 'register';

const IMAGE_PRESETS = [
  { label: 'Biryani', url: IMAGES.biryani },
  { label: 'Bengali Thali', url: IMAGES.thali },
  { label: 'Pizza & Burger', url: IMAGES.pizzaBurger },
  { label: 'Chinese', url: IMAGES.chinese },
  { label: 'Sweets', url: IMAGES.mishti },
];

export function RestaurantView({
  state,
  onSelectRestaurant,
  onUpdateOrderStatus,
  onAddFood,
  onUpdateFood,
  onDeleteFood,
  onRegisterRestaurant,
}: RestaurantViewProps) {
  const { language: lang } = state;
  const [tab, setTab] = useState<RestTab>('dashboard');
  const [showAddFood, setShowAddFood] = useState(false);

  // Add food form
  const [nameBn, setNameBn] = useState('');
  const [nameEn, setNameEn] = useState('');
  const [desc, setDesc] = useState('');
  const [category, setCategory] = useState<Exclude<FoodCategory, 'all'>>('biryani');
  const [price, setPrice] = useState('220');
  const [discountPrice, setDiscountPrice] = useState('');
  const [prepTime, setPrepTime] = useState('15');
  const [portion, setPortion] = useState('১ প্লেট');
  const [isVeg, setIsVeg] = useState(false);
  const [imageUrl, setImageUrl] = useState(IMAGES.biryani);

  // New restaurant registration form
  const [regName, setRegName] = useState('');
  const [regOwner, setRegOwner] = useState('');
  const [regPhone, setRegPhone] = useState('');
  const [regAddress, setRegAddress] = useState('');
  const [regCuisine, setRegCuisine] = useState('');
  const [regFssai, setRegFssai] = useState('');
  const [regPan, setRegPan] = useState('');
  const [regBank, setRegBank] = useState('');

  const restaurant =
    state.restaurants.find((r) => r.id === state.activeRestaurantId) || state.restaurants[0];

  const restOrders = useMemo(
    () => state.orders.filter((o) => o.restaurantId === restaurant?.id),
    [restaurant?.id, state.orders]
  );

  const restFoods = useMemo(
    () => state.foods.filter((f) => f.restaurantId === restaurant?.id),
    [restaurant?.id, state.foods]
  );

  const stats = useMemo(() => {
    const valid = restOrders.filter((o) => o.status !== 'cancelled');
    const pending = restOrders.filter((o) =>
      ['placed', 'accepted', 'preparing'].includes(o.status)
    ).length;
    const completed = restOrders.filter((o) => o.status === 'delivered').length;
    const cancelled = restOrders.filter((o) => o.status === 'cancelled').length;
    const totalSales = valid.reduce((s, o) => s + o.subtotal, 0);
    const totalCommission = valid.reduce((s, o) => s + o.commissionAmount, 0);
    return {
      totalOrders: restOrders.length,
      pending,
      completed,
      cancelled,
      totalSales,
      totalCommission,
    };
  }, [restOrders]);

  const handleAddFoodSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!restaurant || !nameBn.trim()) return;
    onAddFood({
      restaurantId: restaurant.id,
      nameBn: nameBn.trim(),
      nameEn: nameEn.trim() || nameBn.trim(),
      descriptionBn: desc.trim() || 'টাটকা ও সুস্বাদু খাবার।',
      descriptionEn: desc.trim() || 'Freshly prepared kitchen specialty.',
      category,
      price: Number(price) || 150,
      discountPrice: discountPrice ? Number(discountPrice) : undefined,
      isVeg,
      portion: portion || '১ প্লেট',
      prepTimeMins: Number(prepTime) || 15,
      available: true,
      imageUrl,
    });
    setNameBn('');
    setNameEn('');
    setDesc('');
    setDiscountPrice('');
    setShowAddFood(false);
  };

  const handleRegisterSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!regName.trim() || !regOwner.trim()) return;
    onRegisterRestaurant({
      nameBn: regName.trim(),
      nameEn: regName.trim(),
      ownerName: regOwner.trim(),
      phone: regPhone.trim() || '+91 98300 00000',
      address: regAddress.trim() || 'কলকাতা',
      cuisineLabelBn: regCuisine.trim() || 'বাঙালি খাবার',
      cuisineLabelEn: regCuisine.trim() || 'Local Cuisine',
      deliveryTimeMins: 28,
      distanceKm: 2.2,
      commissionRate: 10,
      fssai: regFssai.trim() || '12824019009900',
      pan: regPan.trim() || 'ABCDE9988K',
      bankAccount: regBank.trim() || 'SBI •••• 1002',
      imageUrl: IMAGES.thali,
    });
    setRegName('');
    setRegOwner('');
    setRegPhone('');
    setRegAddress('');
    setRegCuisine('');
    setRegFssai('');
    setRegPan('');
    setRegBank('');
    setTab('dashboard');
  };

  if (!restaurant) return null;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6">
      {/* Header toolbar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-stone-200 pb-4">
        <div>
          <p className="text-xs font-medium text-[#ea580c]">
            {t(lang, 'রেস্টুরেন্ট পার্টনার প্যানেল', 'Restaurant Partner Panel')}
          </p>
          <h1 className="text-2xl font-bold text-[#111827] mt-0.5">
            {lang === 'bn' ? restaurant.nameBn : restaurant.nameEn}
          </h1>
          <p className="text-xs text-stone-500 mt-0.5 tabular-nums">
            {t(lang, 'কমিশন হার', 'Commission')}: {restaurant.commissionRate}% · FSSAI:{' '}
            <span className="font-mono">{restaurant.fssai}</span> ·{' '}
            <span
              className={
                restaurant.status === 'approved'
                  ? 'text-[#16a34a] font-medium'
                  : restaurant.status === 'pending'
                  ? 'text-[#ea580c] font-medium'
                  : 'text-[#dc2626] font-medium'
              }
            >
              {restaurant.status === 'approved'
                ? t(lang, 'অনুমোদিত', 'Approved')
                : restaurant.status === 'pending'
                ? t(lang, 'অনুমোদনের অপেক্ষায়', 'Pending Approval')
                : t(lang, 'ব্লকড', 'Blocked')}
            </span>
          </p>
        </div>

        <div className="flex items-center gap-3">
          <select
            value={restaurant.id}
            onChange={(e) => onSelectRestaurant(e.target.value)}
            aria-label="Switch restaurant"
            className="px-3 py-2 text-sm border border-stone-300 rounded-lg bg-white"
          >
            {state.restaurants.map((r) => (
              <option key={r.id} value={r.id}>
                {lang === 'bn' ? r.nameBn : r.nameEn}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={() => setShowAddFood(true)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#ea580c] hover:bg-[#c2410c] text-white text-sm font-semibold whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            {t(lang, 'খাবার যোগ করুন', 'Add Dish')}
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar">
        {[
          { id: 'dashboard', bn: 'ড্যাশবোর্ড', en: 'Dashboard' },
          { id: 'orders', bn: `অর্ডার (${stats.pending})`, en: `Orders (${stats.pending})` },
          { id: 'menu', bn: `মেনু (${restFoods.length})`, en: `Menu (${restFoods.length})` },
          { id: 'register', bn: 'নতুন রেস্টুরেন্ট রেজিস্ট্রেশন', en: 'Register Restaurant' },
        ].map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setTab(item.id as RestTab)}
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

      {/* Dashboard Tab */}
      {tab === 'dashboard' && (
        <div className="space-y-6">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="p-5 rounded-xl border border-stone-200 bg-white space-y-1">
              <p className="text-xs text-stone-500">{t(lang, 'মোট অর্ডার', 'Total Orders')}</p>
              <p className="text-2xl font-bold text-[#111827] tabular-nums">{stats.totalOrders}</p>
              <p className="text-xs text-stone-500 tabular-nums">
                {stats.pending} {t(lang, 'চলমান', 'pending')} · {stats.completed}{' '}
                {t(lang, 'সম্পন্ন', 'done')}
              </p>
            </div>
            <div className="p-5 rounded-xl border border-stone-200 bg-white space-y-1">
              <p className="text-xs text-stone-500">{t(lang, 'মোট বিক্রি', 'Total Sales')}</p>
              <p className="text-2xl font-bold text-[#111827] tabular-nums">
                {formatINR(stats.totalSales)}
              </p>
              <p className="text-xs text-stone-500 tabular-nums">
                {stats.cancelled} {t(lang, 'বাতিল', 'cancelled')}
              </p>
            </div>
            <div className="p-5 rounded-xl border border-stone-200 bg-white space-y-1">
              <p className="text-xs text-stone-500">
                {t(lang, `মোট কমিশন (${restaurant.commissionRate}%)`, `Commission (${restaurant.commissionRate}%)`)}
              </p>
              <p className="text-2xl font-bold text-[#dc2626] tabular-nums">
                {formatINR(stats.totalCommission)}
              </p>
              <p className="text-xs text-stone-500">
                {t(lang, 'স্বাদবেলা প্ল্যাটফর্ম ফি', 'Platform deduction')}
              </p>
            </div>
            <div className="p-5 rounded-xl border border-stone-200 bg-white space-y-1">
              <p className="text-xs text-stone-500">{t(lang, 'উপলব্ধ ব্যালেন্স', 'Available Balance')}</p>
              <p className="text-2xl font-bold text-[#16a34a] tabular-nums">
                {formatINR(restaurant.availableBalance)}
              </p>
              <p className="text-xs text-stone-500">{restaurant.bankAccount}</p>
            </div>
          </div>

          <div className="bg-white border border-stone-200 rounded-xl p-5 space-y-3">
            <h2 className="text-base font-semibold text-[#111827]">
              {t(lang, 'চলমান অর্ডারসমূহ', 'Incoming Orders')}
            </h2>
            {restOrders.length === 0 ? (
              <p className="text-sm text-stone-500 py-6 text-center">
                {t(lang, 'এই রেস্টুরেন্টে এখনও কোনো অর্ডার আসেনি।', 'No orders for this restaurant yet.')}
              </p>
            ) : (
              <div className="divide-y divide-stone-100">
                {restOrders.slice(0, 5).map((order) => (
                  <div
                    key={order.id}
                    className="py-3 flex flex-wrap items-center justify-between gap-3"
                  >
                    <div>
                      <p className="text-sm font-semibold text-[#111827] tabular-nums">
                        <span className="font-mono">#{order.id}</span> · {order.customerName}
                      </p>
                      <p className="text-xs text-stone-500">
                        {order.items
                          .map((i) => `${lang === 'bn' ? i.nameBn : i.nameEn} × ${i.quantity}`)
                          .join(', ')}
                      </p>
                    </div>
                    <div className="flex items-center gap-3 tabular-nums">
                      <span className="text-sm font-semibold text-[#111827]">
                        {formatINR(order.restaurantNet)}
                      </span>
                      <span className={`text-xs font-semibold ${getStatusTone(order.status)}`}>
                        {getStatusLabel(order.status, lang)}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Orders Tab */}
      {tab === 'orders' && (
        <div className="space-y-4">
          {restOrders.length === 0 ? (
            <div className="py-12 text-center border border-dashed border-stone-300 rounded-xl text-sm text-stone-500">
              {t(lang, 'কোনো অর্ডার পাওয়া যায়নি।', 'No orders found.')}
            </div>
          ) : (
            restOrders.map((order) => (
              <article
                key={order.id}
                className="bg-white border border-stone-200 rounded-xl p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
              >
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-stone-500 tabular-nums">
                    <span className="font-mono font-bold text-[#111827]">#{order.id}</span>
                    <span>·</span>
                    <span>{formatShortTime(order.createdAt)}</span>
                    <span>·</span>
                    <span>{getPaymentLabel(order.paymentMethod, lang)}</span>
                    <span>·</span>
                    <span className={`font-semibold ${getStatusTone(order.status)}`}>
                      {getStatusLabel(order.status, lang)}
                    </span>
                  </div>
                  <p className="text-sm font-semibold text-[#111827]">
                    {order.customerName} ({order.customerPhone})
                  </p>
                  <p className="text-sm text-stone-700">
                    {order.items
                      .map((i) => `${lang === 'bn' ? i.nameBn : i.nameEn} × ${i.quantity}`)
                      .join(', ')}
                  </p>
                  <p className="text-xs text-stone-500 tabular-nums">
                    {t(lang, 'মোট', 'Subtotal')}: {formatINR(order.subtotal)} ·{' '}
                    {t(lang, 'কমিশন', 'Commission')}: -{formatINR(order.commissionAmount)} ·{' '}
                    <span className="font-semibold text-[#16a34a]">
                      {t(lang, 'আপনার আয়', 'Net payout')}: {formatINR(order.restaurantNet)}
                    </span>
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  {order.status === 'placed' && (
                    <>
                      <button
                        type="button"
                        onClick={() => onUpdateOrderStatus(order.id, 'accepted')}
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#16a34a] hover:bg-[#15803d] text-white text-xs font-semibold cursor-pointer"
                      >
                        <Check className="w-3.5 h-3.5" />
                        {t(lang, 'গ্রহণ করুন', 'Accept')}
                      </button>
                      <button
                        type="button"
                        onClick={() => onUpdateOrderStatus(order.id, 'cancelled')}
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-[#dc2626] text-[#dc2626] text-xs font-semibold hover:bg-red-50 cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" />
                        {t(lang, 'প্রত্যাখ্যান', 'Reject')}
                      </button>
                    </>
                  )}
                  {order.status === 'accepted' && (
                    <button
                      type="button"
                      onClick={() => onUpdateOrderStatus(order.id, 'preparing')}
                      className="px-4 py-2 rounded-lg bg-[#ea580c] hover:bg-[#c2410c] text-white text-xs font-semibold cursor-pointer"
                    >
                      {t(lang, 'রান্না শুরু করুন', 'Start Preparing')}
                    </button>
                  )}
                  {order.status === 'preparing' && (
                    <button
                      type="button"
                      onClick={() => onUpdateOrderStatus(order.id, 'ready')}
                      className="px-4 py-2 rounded-lg bg-[#16a34a] hover:bg-[#15803d] text-white text-xs font-semibold cursor-pointer"
                    >
                      {t(lang, 'খাবার প্রস্তুত ঘোষণা করুন', 'Mark Food Ready')}
                    </button>
                  )}
                  {order.status === 'ready' && (
                    <span className="text-xs font-medium text-[#ea580c]">
                      {t(lang, 'ডেলিভারি পার্টনারের অপেক্ষায়...', 'Waiting for delivery partner...')}
                    </span>
                  )}
                </div>
              </article>
            ))
          )}
        </div>
      )}

      {/* Menu Management Tab */}
      {tab === 'menu' && (
        <div className="bg-white border border-stone-200 rounded-xl overflow-x-auto">
          <table className="w-full text-sm text-left min-w-[680px]">
            <thead className="border-b border-stone-200 bg-[#f8f7f5] text-xs text-stone-600">
              <tr>
                <th className="px-4 py-3 font-semibold">{t(lang, 'খাবার', 'Dish')}</th>
                <th className="px-4 py-3 font-semibold">{t(lang, 'ক্যাটাগরি', 'Category')}</th>
                <th className="px-4 py-3 font-semibold text-right">{t(lang, 'দাম', 'Price')}</th>
                <th className="px-4 py-3 font-semibold text-right">{t(lang, 'সময়', 'Prep')}</th>
                <th className="px-4 py-3 font-semibold text-center">{t(lang, 'উপলব্ধতা', 'Status')}</th>
                <th className="px-4 py-3 font-semibold text-right">{t(lang, 'অ্যাকশন', 'Action')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {restFoods.map((food) => (
                <tr key={food.id} className="hover:bg-stone-50">
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3">
                      <div className="w-12 h-9 rounded overflow-hidden bg-stone-100 shrink-0">
                        <FoodImage src={food.imageUrl} alt={food.nameBn} accentTone={food.accentTone} />
                      </div>
                      <div className="min-w-0">
                        <p className="font-semibold text-[#111827] truncate">
                          {lang === 'bn' ? food.nameBn : food.nameEn}
                        </p>
                        <p className="text-xs text-stone-500">
                          {food.isVeg ? t(lang, 'নিরামিষ', 'Veg') : t(lang, 'আমিষ', 'Non-Veg')} · {food.portion}
                        </p>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-xs text-stone-600">
                    {CATEGORY_LIST.find((c) => c.id === food.category)?.[lang === 'bn' ? 'labelBn' : 'labelEn']}
                  </td>
                  <td className="px-4 py-3 text-right font-semibold tabular-nums">
                    {formatINR(food.discountPrice ?? food.price)}
                    {food.discountPrice && (
                      <span className="ml-1.5 text-xs text-stone-400 line-through font-normal">
                        {formatINR(food.price)}
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-3 text-right text-xs text-stone-600 tabular-nums">
                    {food.prepTimeMins} {t(lang, 'মিনিট', 'min')}
                  </td>
                  <td className="px-4 py-3 text-center">
                    <button
                      type="button"
                      onClick={() => onUpdateFood(food.id, { available: !food.available })}
                      className={`px-3 py-1 rounded text-xs font-semibold cursor-pointer ${
                        food.available
                          ? 'bg-green-50 text-[#16a34a] border border-green-200'
                          : 'bg-red-50 text-[#dc2626] border border-red-200'
                      }`}
                    >
                      {food.available ? t(lang, 'চালু', 'Available') : t(lang, 'বন্ধ', 'Paused')}
                    </button>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <button
                      type="button"
                      onClick={() => onDeleteFood(food.id)}
                      aria-label="Delete dish"
                      className="p-2 text-stone-400 hover:text-[#dc2626] cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Restaurant Registration Tab */}
      {tab === 'register' && (
        <form
          onSubmit={handleRegisterSubmit}
          className="max-w-2xl bg-white border border-stone-200 rounded-xl p-6 space-y-4"
        >
          <div>
            <h2 className="text-lg font-bold text-[#111827]">
              {t(lang, 'নতুন রেস্টুরেন্ট রেজিস্ট্রেশন', 'Register a New Restaurant')}
            </h2>
            <p className="text-xs text-stone-500 mt-0.5">
              {t(
                lang,
                'আবেদন জমা হলে অ্যাডমিন প্যানেলে অনুমোদনের জন্য সরাসরি চলে যাবে।',
                'Submitted applications appear immediately in the Admin Panel approval queue.'
              )}
            </p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <input
              required
              value={regName}
              onChange={(e) => setRegName(e.target.value)}
              placeholder={t(lang, 'রেস্টুরেন্টের নাম', 'Restaurant Name')}
              className="px-3 py-2.5 text-sm border border-stone-300 rounded-lg"
            />
            <input
              required
              value={regOwner}
              onChange={(e) => setRegOwner(e.target.value)}
              placeholder={t(lang, 'মালিকের নাম', 'Owner Name')}
              className="px-3 py-2.5 text-sm border border-stone-300 rounded-lg"
            />
            <input
              value={regPhone}
              onChange={(e) => setRegPhone(e.target.value)}
              placeholder={t(lang, 'মোবাইল নম্বর', 'Mobile Number')}
              className="px-3 py-2.5 text-sm border border-stone-300 rounded-lg"
            />
            <input
              value={regCuisine}
              onChange={(e) => setRegCuisine(e.target.value)}
              placeholder={t(lang, 'খাবারের ধরন (যেমন: বিরিয়ানি)', 'Cuisine Type')}
              className="px-3 py-2.5 text-sm border border-stone-300 rounded-lg"
            />
            <input
              value={regFssai}
              onChange={(e) => setRegFssai(e.target.value)}
              placeholder={t(lang, 'FSSAI লাইসেন্স নম্বর', 'FSSAI License Number')}
              className="px-3 py-2.5 text-sm border border-stone-300 rounded-lg font-mono"
            />
            <input
              value={regPan}
              onChange={(e) => setRegPan(e.target.value)}
              placeholder={t(lang, 'PAN নম্বর', 'PAN Number')}
              className="px-3 py-2.5 text-sm border border-stone-300 rounded-lg font-mono"
            />
            <input
              value={regBank}
              onChange={(e) => setRegBank(e.target.value)}
              placeholder={t(lang, 'ব্যাংক অ্যাকাউন্ট তথ্য', 'Bank Account Details')}
              className="px-3 py-2.5 text-sm border border-stone-300 rounded-lg sm:col-span-2"
            />
            <input
              value={regAddress}
              onChange={(e) => setRegAddress(e.target.value)}
              placeholder={t(lang, 'সম্পূর্ণ ঠিকানা', 'Full Address')}
              className="px-3 py-2.5 text-sm border border-stone-300 rounded-lg sm:col-span-2"
            />
          </div>
          <button
            type="submit"
            className="px-5 py-2.5 rounded-lg bg-[#16a34a] hover:bg-[#15803d] text-white text-sm font-semibold cursor-pointer"
          >
            {t(lang, 'আবেদন জমা দিন', 'Submit Application')}
          </button>
        </form>
      )}

      {/* Add Dish Modal */}
      {showAddFood && (
        <div
          className="fixed inset-0 z-50 bg-black/45 flex items-center justify-center p-4"
          onClick={() => setShowAddFood(false)}
        >
          <form
            onSubmit={handleAddFoodSubmit}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg bg-white rounded-2xl p-6 space-y-4 shadow-xl max-h-[90vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-[#111827]">
                {t(lang, 'নতুন খাবার যোগ করুন', 'Add New Dish')}
              </h3>
              <button
                type="button"
                onClick={() => setShowAddFood(false)}
                className="p-1 text-stone-500 hover:text-[#111827] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input
                required
                value={nameBn}
                onChange={(e) => setNameBn(e.target.value)}
                placeholder={t(lang, 'খাবারের নাম (বাংলা)', 'Dish Name (Bengali)')}
                className="px-3 py-2 text-sm border border-stone-300 rounded-lg"
              />
              <input
                value={nameEn}
                onChange={(e) => setNameEn(e.target.value)}
                placeholder={t(lang, 'খাবারের নাম (English)', 'Dish Name (English)')}
                className="px-3 py-2 text-sm border border-stone-300 rounded-lg"
              />
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as Exclude<FoodCategory, 'all'>)}
                className="px-3 py-2 text-sm border border-stone-300 rounded-lg bg-white"
              >
                {CATEGORY_LIST.filter((c) => c.id !== 'all').map((c) => (
                  <option key={c.id} value={c.id}>
                    {lang === 'bn' ? c.labelBn : c.labelEn}
                  </option>
                ))}
              </select>
              <select
                value={imageUrl}
                onChange={(e) => setImageUrl(e.target.value)}
                className="px-3 py-2 text-sm border border-stone-300 rounded-lg bg-white"
              >
                {IMAGE_PRESETS.map((p) => (
                  <option key={p.label} value={p.url}>
                    Photo: {p.label}
                  </option>
                ))}
              </select>
              <input
                required
                type="number"
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                placeholder={t(lang, 'মূল দাম (₹)', 'Price (₹)')}
                className="px-3 py-2 text-sm border border-stone-300 rounded-lg tabular-nums"
              />
              <input
                type="number"
                value={discountPrice}
                onChange={(e) => setDiscountPrice(e.target.value)}
                placeholder={t(lang, 'ছাড়ের দাম (ঐচ্ছিক)', 'Discount Price (optional)')}
                className="px-3 py-2 text-sm border border-stone-300 rounded-lg tabular-nums"
              />
              <input
                type="number"
                value={prepTime}
                onChange={(e) => setPrepTime(e.target.value)}
                placeholder={t(lang, 'প্রস্তুতির সময় (মিনিট)', 'Prep Time (mins)')}
                className="px-3 py-2 text-sm border border-stone-300 rounded-lg tabular-nums"
              />
              <input
                value={portion}
                onChange={(e) => setPortion(e.target.value)}
                placeholder={t(lang, 'পরিমাণ (যেমন: ১ প্লেট)', 'Portion')}
                className="px-3 py-2 text-sm border border-stone-300 rounded-lg"
              />
            </div>
            <textarea
              value={desc}
              onChange={(e) => setDesc(e.target.value)}
              rows={2}
              placeholder={t(lang, 'খাবারের বিবরণ...', 'Description...')}
              className="w-full px-3 py-2 text-sm border border-stone-300 rounded-lg"
            />
            <label className="inline-flex items-center gap-2 text-sm text-stone-700 cursor-pointer">
              <input
                type="checkbox"
                checked={isVeg}
                onChange={(e) => setIsVeg(e.target.checked)}
                className="w-4 h-4 accent-[#16a34a]"
              />
              <span>{t(lang, 'নিরামিষ (Veg) খাবার', 'Vegetarian Dish')}</span>
            </label>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowAddFood(false)}
                className="px-4 py-2 rounded-lg border border-stone-300 text-sm font-medium cursor-pointer"
              >
                {t(lang, 'বাতিল', 'Cancel')}
              </button>
              <button
                type="submit"
                className="px-5 py-2 rounded-lg bg-[#ea580c] text-white text-sm font-semibold cursor-pointer"
              >
                {t(lang, 'মেনুতে যোগ করুন', 'Save Dish')}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

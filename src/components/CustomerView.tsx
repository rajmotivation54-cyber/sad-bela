import { useMemo, useState } from 'react';
import {
  Check,
  Copy,
  Gift,
  Heart,
  Home,
  LayoutGrid,
  MapPin,
  Minus,
  Plus,
  ReceiptText,
  RotateCcw,
  Search,
  Star,
  Tag,
  Trash2,
  User,
  Wallet,
  X,
} from 'lucide-react';
import { CATEGORY_LIST, IMAGES, LOCATIONS } from '../data/seedData';
import {
  AppState,
  CustomerTab,
  FoodCategory,
  FoodItem,
  ORDER_STATUS_SEQUENCE,
  Order,
  OrderStatus,
  SavedAddress,
} from '../types';
import { formatINR, formatShortDate, formatShortTime, getPaymentLabel, getStatusLabel, getStatusTone, t } from '../utils/i18n';
import { FoodImage } from './FoodImage';
import { LiveTrackingMap } from './LiveTrackingMap';
import { FoodDetailModal } from './FoodDetailModal';

interface CustomerViewProps {
  state: AppState;
  activeTab: CustomerTab;
  onTabChange: (tab: CustomerTab) => void;
  onLocationChange: (loc: string) => void;
  onAddToCart: (foodId: string, qty?: number) => void;
  onUpdateCartQty: (foodId: string, delta: number) => void;
  onApplyCoupon: (code: string) => void;
  onOpenCart: () => void;
  onToggleFavoriteRestaurant: (id: string) => void;
  onToggleFavoriteFood: (id: string) => void;
  onAddReview: (foodId: string, rating: number, comment: string, orderId?: string) => void;
  onCancelOrder: (orderId: string) => void;
  onReorder: (order: Order) => void;
  onRequestRefund: (orderId: string) => void;
  onSubmitComplaint: (orderId: string, subject: string, message: string) => void;
  onUpdateProfile: (patch: Partial<Pick<AppState['customer'], 'name' | 'phone' | 'email' | 'isLoggedIn'>>) => void;
  onAddAddress: (addr: Omit<SavedAddress, 'id'>) => void;
  onSetDefaultAddress: (id: string) => void;
  onDeleteAddress: (id: string) => void;
  onTopUpWallet: (amount: number) => void;
  onToggleLanguage: () => void;
  onSwitchToRole: (role: AppState['role']) => void;
}

export function CustomerView({
  state,
  activeTab,
  onTabChange,
  onLocationChange,
  onAddToCart,
  onUpdateCartQty,
  onApplyCoupon,
  onOpenCart,
  onToggleFavoriteRestaurant,
  onToggleFavoriteFood,
  onAddReview,
  onCancelOrder,
  onReorder,
  onRequestRefund,
  onSubmitComplaint,
  onUpdateProfile,
  onAddAddress,
  onSetDefaultAddress,
  onDeleteAddress,
  onTopUpWallet,
  onToggleLanguage,
  onSwitchToRole,
}: CustomerViewProps) {
  const { language: lang } = state;
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<FoodCategory>('all');
  const [vegOnly, setVegOnly] = useState(false);
  const [sortBy, setSortBy] = useState<'popular' | 'price_asc' | 'price_desc' | 'rating'>('popular');
  const [selectedRestaurantFilter, setSelectedRestaurantFilter] = useState<string | null>(null);
  const [detailFood, setDetailFood] = useState<FoodItem | null>(null);
  const [bannerDismissed, setBannerDismissed] = useState(false);
  const [copiedCode, setCopiedCode] = useState<string | null>(null);
  const [selectedOrderId, setSelectedOrderId] = useState<string | null>(null);

  // Address form state
  const [newAddrLabel, setNewAddrLabel] = useState('');
  const [newAddrLine, setNewAddrLine] = useState('');
  const [newAddrLandmark, setNewAddrLandmark] = useState('');

  // OTP Login simulation modal
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [otpPhone, setOtpPhone] = useState(state.customer.phone);
  const [otpSent, setOtpSent] = useState(false);
  const [otpCode, setOtpCode] = useState('');

  // Complaint state
  const [cmpOrderId, setCmpOrderId] = useState(state.orders[0]?.id || 'SWD-1042');
  const [cmpSubject, setCmpSubject] = useState('');
  const [cmpMsg, setCmpMsg] = useState('');

  // Profile edit state
  const [editName, setEditName] = useState(state.customer.name);
  const [editEmail, setEditEmail] = useState(state.customer.email);
  const [editPhone, setEditPhone] = useState(state.customer.phone);

  const approvedRestaurants = useMemo(
    () => state.restaurants.filter((r) => r.status === 'approved'),
    [state.restaurants]
  );

  const activeBanner = state.banners.find((b) => b.active);

  const filteredFoods = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const approvedIds = new Set(approvedRestaurants.map((r) => r.id));

    const list = state.foods.filter((food) => {
      if (!approvedIds.has(food.restaurantId)) return false;
      if (selectedRestaurantFilter && food.restaurantId !== selectedRestaurantFilter) return false;
      if (selectedCategory !== 'all' && food.category !== selectedCategory) return false;
      if (vegOnly && !food.isVeg) return false;
      if (q) {
        const rest = state.restaurants.find((r) => r.id === food.restaurantId);
        const hay = `${food.nameBn} ${food.nameEn} ${food.descriptionBn} ${food.descriptionEn} ${
          rest?.nameBn || ''
        } ${rest?.nameEn || ''}`.toLowerCase();
        return hay.includes(q);
      }
      return true;
    });

    if (sortBy === 'price_asc') {
      return [...list].sort((a, b) => (a.discountPrice ?? a.price) - (b.discountPrice ?? b.price));
    }
    if (sortBy === 'price_desc') {
      return [...list].sort((a, b) => (b.discountPrice ?? b.price) - (a.discountPrice ?? a.price));
    }
    if (sortBy === 'rating') {
      return [...list].sort((a, b) => b.rating - a.rating);
    }
    return list;
  }, [approvedRestaurants, searchQuery, selectedCategory, selectedRestaurantFilter, sortBy, state.foods, state.restaurants, vegOnly]);

  const getCartQty = (foodId: string) =>
    state.cart.find((c) => c.foodId === foodId)?.quantity || 0;

  const customerOrders = useMemo(
    () => state.orders.filter((o) => o.customerId === state.customer.id),
    [state.customer.id, state.orders]
  );

  const trackedOrder =
    customerOrders.find((o) => o.id === selectedOrderId) ||
    customerOrders.find((o) => o.status !== 'delivered' && o.status !== 'cancelled') ||
    customerOrders[0];

  const handleCopyCode = (code: string) => {
    try {
      navigator.clipboard.writeText(code);
    } catch {
      // ignore clipboard errors inside restricted iframes
    }
    setCopiedCode(code);
    onApplyCoupon(code);
    window.setTimeout(() => setCopiedCode(null), 2000);
  };

  const renderFoodCard = (food: FoodItem) => {
    const rest = state.restaurants.find((r) => r.id === food.restaurantId);
    const effectivePrice = food.discountPrice ?? food.price;
    const qtyInCart = getCartQty(food.id);
    const isFav = state.customer.favoriteFoodIds.includes(food.id);

    return (
      <article
        key={food.id}
        className="group bg-white rounded-xl border border-stone-200 overflow-hidden flex flex-col transition-transform duration-200 hover:-translate-y-0.5 hover:shadow-sm"
      >
        <div
          className="relative aspect-[4/3] w-full bg-stone-100 cursor-pointer overflow-hidden"
          onClick={() => setDetailFood(food)}
        >
          <FoodImage
            src={food.imageUrl}
            alt={lang === 'bn' ? food.nameBn : food.nameEn}
            accentTone={food.accentTone}
            className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
          />
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onToggleFavoriteFood(food.id);
            }}
            aria-label={t(lang, 'পছন্দ', 'Favorite')}
            className="absolute top-2.5 right-2.5 w-8 h-8 rounded-full bg-white/95 flex items-center justify-center shadow-xs hover:bg-white cursor-pointer"
          >
            <Heart
              className={`w-4 h-4 ${isFav ? 'fill-[#dc2626] text-[#dc2626]' : 'text-stone-600'}`}
            />
          </button>
        </div>

        <div className="p-4 flex-1 flex flex-col">
          <div className="flex items-center gap-2 text-xs text-stone-500">
            <span
              className={`inline-block w-2.5 h-2.5 border ${
                food.isVeg ? 'border-[#16a34a]' : 'border-[#dc2626]'
              } p-[1.5px] shrink-0`}
            >
              <span
                className={`block w-full h-full rounded-full ${
                  food.isVeg ? 'bg-[#16a34a]' : 'bg-[#dc2626]'
                }`}
              />
            </span>
            <span className="truncate">{rest ? (lang === 'bn' ? rest.nameBn : rest.nameEn) : ''}</span>
            <span aria-hidden="true">·</span>
            <span className="inline-flex items-center gap-0.5 tabular-nums shrink-0 text-[#111827] font-medium">
              <Star className="w-3 h-3 fill-[#ea580c] text-[#ea580c]" />
              {food.rating}
            </span>
          </div>

          <h3
            onClick={() => setDetailFood(food)}
            className="mt-1.5 text-base font-semibold text-[#111827] line-clamp-1 cursor-pointer hover:text-[#ea580c] transition-colors"
          >
            {lang === 'bn' ? food.nameBn : food.nameEn}
          </h3>

          <p className="mt-1 text-xs text-stone-500 line-clamp-1">
            {food.portion} · {food.prepTimeMins} {t(lang, 'মিনিট', 'min')}
          </p>

          <div className="mt-auto pt-4 flex items-center justify-between gap-2">
            <div className="flex items-baseline gap-1.5 tabular-nums">
              <span className="text-base font-bold text-[#111827]">{formatINR(effectivePrice)}</span>
              {food.discountPrice && (
                <span className="text-xs text-stone-400 line-through">{formatINR(food.price)}</span>
              )}
            </div>

            {!food.available ? (
              <span className="text-xs font-medium text-[#dc2626]">
                {t(lang, 'স্টক শেষ', 'Sold out')}
              </span>
            ) : qtyInCart > 0 ? (
              <div className="flex items-center border border-[#16a34a] rounded-lg overflow-hidden bg-green-50/40">
                <button
                  type="button"
                  onClick={() => onUpdateCartQty(food.id, -1)}
                  className="w-8 h-8 flex items-center justify-center text-[#16a34a] hover:bg-green-100 cursor-pointer"
                  aria-label="Decrease"
                >
                  <Minus className="w-3.5 h-3.5" />
                </button>
                <span className="w-7 text-center text-xs font-bold text-[#111827] tabular-nums">
                  {qtyInCart}
                </span>
                <button
                  type="button"
                  onClick={() => onUpdateCartQty(food.id, 1)}
                  className="w-8 h-8 flex items-center justify-center text-[#16a34a] hover:bg-green-100 cursor-pointer"
                  aria-label="Increase"
                >
                  <Plus className="w-3.5 h-3.5" />
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => onAddToCart(food.id, 1)}
                className="px-4 py-1.5 rounded-lg bg-[#ea580c] hover:bg-[#c2410c] text-white text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                {t(lang, 'যোগ করুন', 'Add')}
              </button>
            )}
          </div>
        </div>
      </article>
    );
  };

  const navItems: { id: CustomerTab; labelBn: string; labelEn: string; icon: typeof Home }[] = [
    { id: 'home', labelBn: 'হোম', labelEn: 'Home', icon: Home },
    { id: 'categories', labelBn: 'ক্যাটাগরি', labelEn: 'Categories', icon: LayoutGrid },
    { id: 'orders', labelBn: 'অর্ডার', labelEn: 'Orders', icon: ReceiptText },
    { id: 'offers', labelBn: 'অফার', labelEn: 'Offers', icon: Tag },
    { id: 'profile', labelBn: 'প্রোফাইল', labelEn: 'Profile', icon: User },
  ];

  return (
    <div className="min-h-[calc(100vh-4rem)] pb-20 md:pb-12">
      {/* Slim dismissible promo bar */}
      {activeBanner && !bannerDismissed && (
        <div className="bg-[#fff7ed] border-b border-orange-200/80 text-xs text-[#111827]">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-9 flex items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => {
                onApplyCoupon(activeBanner.couponCode);
                onOpenCart();
              }}
              className="truncate font-medium hover:text-[#ea580c] transition-colors cursor-pointer"
            >
              {lang === 'bn' ? activeBanner.titleBn : activeBanner.titleEn}
            </button>
            <button
              type="button"
              onClick={() => setBannerDismissed(true)}
              className="p-1 text-stone-500 hover:text-[#111827] shrink-0 cursor-pointer"
              aria-label="Dismiss banner"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* Desktop Customer Sub-nav Toolbar */}
      <div className="border-b border-stone-200 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4 py-2">
          <div className="hidden md:flex items-center gap-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onTabChange(item.id)}
                  className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'bg-[#fff7ed] text-[#ea580c]'
                      : 'text-stone-600 hover:text-[#111827] hover:bg-stone-50'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  <span>{lang === 'bn' ? item.labelBn : item.labelEn}</span>
                </button>
              );
            })}
          </div>

          <div className="flex items-center justify-between md:justify-end gap-3 w-full md:w-auto">
            <div className="inline-flex items-center gap-1.5 text-xs text-stone-700 min-w-0">
              <MapPin className="w-3.5 h-3.5 text-[#ea580c] shrink-0" />
              <select
                value={state.selectedLocation}
                onChange={(e) => onLocationChange(e.target.value)}
                aria-label={t(lang, 'লোকেশন নির্বাচন', 'Select location')}
                className="bg-transparent font-medium text-[#111827] focus:outline-none truncate max-w-[190px] cursor-pointer"
              >
                {LOCATIONS.map((loc) => (
                  <option key={loc} value={loc}>
                    {loc}
                  </option>
                ))}
              </select>
            </div>

            <button
              type="button"
              onClick={onToggleLanguage}
              className="px-2.5 py-1 rounded border border-stone-200 text-xs font-medium text-stone-700 hover:border-stone-400 whitespace-nowrap shrink-0 cursor-pointer"
            >
              {lang === 'bn' ? 'EN' : 'বাংলা'}
            </button>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 sm:pt-8 space-y-10 sm:space-y-12">
        {/* HOME TAB */}
        {activeTab === 'home' && (
          <>
            {/* Editorial Split Hero */}
            <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-stretch">
              <div className="lg:col-span-6 flex flex-col justify-center space-y-5 py-2 lg:py-4">
                <p className="text-xs font-medium text-[#ea580c] tracking-wide">
                  {t(lang, `আজকের স্পেশাল · ${state.selectedLocation}`, `Today's Special · ${state.selectedLocation}`)}
                </p>

                <h1 className="text-3xl sm:text-4xl lg:text-[2.75rem] font-bold tracking-tight text-[#111827] leading-[1.15] text-balance">
                  {t(
                    lang,
                    'আপনার শহরের সেরা গরম খাবার, এখন মিনিটের মধ্যে ঘরে।',
                    'Fresh local dishes from your favorite kitchens, delivered fast.'
                  )}
                </h1>

                <p className="text-sm sm:text-base text-stone-600 max-w-xl leading-relaxed">
                  {t(
                    lang,
                    'বিরিয়ানি, বাঙালি থালি, পিৎজা, চাইনিজ ও মিষ্টি—পছন্দের রেস্টুরেন্ট থেকে অর্ডার করুন এবং লাইভ ট্র্যাকিংয়ে দেখুন।',
                    'Order biryani, Bengali thalis, pizza, Chinese, and fresh sweets with real-time delivery tracking.'
                  )}
                </p>

                <div className="flex flex-col sm:flex-row gap-3 pt-1">
                  <div className="relative flex-1">
                    <Search className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder={t(lang, 'খাবার বা রেস্টুরেন্ট খুঁজুন...', 'Search food or restaurant...')}
                      className="w-full pl-10 pr-4 py-3 text-sm bg-[#f8f7f5] border border-stone-200 rounded-xl focus:bg-white focus:border-[#ea580c]"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => onTabChange('categories')}
                    className="px-6 py-3 rounded-xl bg-[#ea580c] hover:bg-[#c2410c] text-white text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    {t(lang, 'খাবার দেখুন', 'Explore Menu')}
                  </button>
                </div>
              </div>

              <div className="lg:col-span-6">
                <div className="relative aspect-[16/10] lg:aspect-auto lg:h-full min-h-[260px] rounded-2xl overflow-hidden bg-stone-100">
                  <FoodImage
                    src={IMAGES.hero}
                    alt={t(lang, 'স্বাদবেলা বিশেষ খাবার', 'SwadBela dining spread')}
                    className="w-full h-full object-cover"
                  />
                </div>
              </div>
            </section>

            {/* Category filter strip */}
            <section className="space-y-4">
              <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
                {CATEGORY_LIST.map((cat) => {
                  const active = selectedCategory === cat.id && !selectedRestaurantFilter;
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => {
                        setSelectedRestaurantFilter(null);
                        setSelectedCategory(cat.id);
                      }}
                      className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        active
                          ? 'bg-[#111827] text-white'
                          : 'bg-[#f8f7f5] text-stone-700 hover:bg-stone-200/70'
                      }`}
                    >
                      {lang === 'bn' ? cat.labelBn : cat.labelEn}
                    </button>
                  );
                })}
              </div>
            </section>

            {/* Popular & Nearby Restaurants */}
            <section className="space-y-5">
              <div className="flex items-end justify-between gap-4 border-b border-stone-200 pb-3">
                <div>
                  <h2 className="text-xl sm:text-2xl font-bold text-[#111827]">
                    {t(lang, 'জনপ্রিয় ও আশেপাশের রেস্টুরেন্ট', 'Popular & Nearby Restaurants')}
                  </h2>
                  <p className="text-xs sm:text-sm text-stone-500 mt-0.5">
                    {t(lang, 'দ্রুত ডেলিভারি ও যাচাইকৃত মানসম্মত রান্নাঘর', 'Verified local kitchens delivering near you')}
                  </p>
                </div>
                {selectedRestaurantFilter && (
                  <button
                    type="button"
                    onClick={() => setSelectedRestaurantFilter(null)}
                    className="text-xs font-medium text-[#ea580c] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    {t(lang, 'সব দেখান', 'Show all')}
                  </button>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
                {approvedRestaurants.map((rest) => {
                  const isFav = state.customer.favoriteRestaurantIds.includes(rest.id);
                  const isSelected = selectedRestaurantFilter === rest.id;
                  return (
                    <article
                      key={rest.id}
                      onClick={() => {
                        setSelectedRestaurantFilter(isSelected ? null : rest.id);
                        setSelectedCategory('all');
                      }}
                      className={`group rounded-xl overflow-hidden border transition-all cursor-pointer bg-white ${
                        isSelected
                          ? 'border-[#ea580c] ring-1 ring-[#ea580c]'
                          : 'border-stone-200 hover:-translate-y-0.5 hover:shadow-sm'
                      }`}
                    >
                      <div className="relative aspect-[4/3] w-full bg-stone-100 overflow-hidden">
                        <FoodImage
                          src={rest.imageUrl}
                          alt={lang === 'bn' ? rest.nameBn : rest.nameEn}
                          className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                        />
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onToggleFavoriteRestaurant(rest.id);
                          }}
                          aria-label={t(lang, 'পছন্দের রেস্টুরেন্ট', 'Favorite restaurant')}
                          className="absolute top-2.5 right-2.5 w-8 h-8 rounded-full bg-white/95 flex items-center justify-center shadow-xs hover:bg-white cursor-pointer"
                        >
                          <Heart
                            className={`w-4 h-4 ${isFav ? 'fill-[#dc2626] text-[#dc2626]' : 'text-stone-600'}`}
                          />
                        </button>
                      </div>

                      <div className="p-4 space-y-1">
                        <div className="flex items-center justify-between gap-2">
                          <h3 className="text-base font-semibold text-[#111827] truncate">
                            {lang === 'bn' ? rest.nameBn : rest.nameEn}
                          </h3>
                          <span className="inline-flex items-center gap-0.5 text-xs font-semibold text-[#111827] tabular-nums shrink-0">
                            <Star className="w-3.5 h-3.5 fill-[#16a34a] text-[#16a34a]" />
                            {rest.rating}
                          </span>
                        </div>
                        <p className="text-xs text-stone-500 truncate">
                          {lang === 'bn' ? rest.cuisineLabelBn : rest.cuisineLabelEn}
                        </p>
                        <p className="text-xs text-stone-600 tabular-nums pt-0.5">
                          {rest.deliveryTimeMins} {t(lang, 'মিনিট', 'min')} · {rest.distanceKm} km
                          {rest.featured ? ` · ${t(lang, 'জনপ্রিয়', 'Featured')}` : ''}
                        </p>
                      </div>
                    </article>
                  );
                })}
              </div>
            </section>

            {/* Best Selling & Filtered Dishes */}
            <section className="space-y-5">
              <div className="flex flex-wrap items-end justify-between gap-4 border-b border-stone-200 pb-3">
                <div>
                  <h2 className="text-xl sm:text-2xl font-bold text-[#111827]">
                    {selectedRestaurantFilter
                      ? lang === 'bn'
                        ? state.restaurants.find((r) => r.id === selectedRestaurantFilter)?.nameBn
                        : state.restaurants.find((r) => r.id === selectedRestaurantFilter)?.nameEn
                      : t(lang, 'সেরা বিক্রিত খাবার', 'Best Selling Dishes')}
                  </h2>
                  <p className="text-xs sm:text-sm text-stone-500 mt-0.5 tabular-nums">
                    {filteredFoods.length} {t(lang, 'টি খাবার পাওয়া গেছে', 'items available')}
                  </p>
                </div>

                <label className="inline-flex items-center gap-2 text-xs font-medium text-stone-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={vegOnly}
                    onChange={(e) => setVegOnly(e.target.checked)}
                    className="w-4 h-4 accent-[#16a34a]"
                  />
                  <span>{t(lang, 'শুধুমাত্র নিরামিষ (Veg)', 'Veg Only')}</span>
                </label>
              </div>

              {filteredFoods.length === 0 ? (
                <div className="py-12 text-center border border-dashed border-stone-300 rounded-xl space-y-2">
                  <p className="text-sm font-semibold text-[#111827]">
                    {t(lang, 'কোনো খাবার পাওয়া যায়নি', 'No matching dishes found')}
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setSearchQuery('');
                      setSelectedCategory('all');
                      setSelectedRestaurantFilter(null);
                      setVegOnly(false);
                    }}
                    className="text-xs font-medium text-[#ea580c] hover:underline cursor-pointer"
                  >
                    {t(lang, 'ফিল্টার রিসেট করুন', 'Reset filters')}
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                  {filteredFoods.map(renderFoodCard)}
                </div>
              )}
            </section>
          </>
        )}

        {/* CATEGORIES TAB */}
        {activeTab === 'categories' && (
          <section className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-stone-200 pb-4">
              <div>
                <h1 className="text-2xl font-bold text-[#111827]">
                  {t(lang, 'সকল ক্যাটাগরি', 'Browse Categories')}
                </h1>
                <p className="text-sm text-stone-500 mt-0.5">
                  {t(lang, 'ব্রেকফাস্ট, লাঞ্চ, ডিনার ও পছন্দের সব খাবার একসাথে', 'Breakfast, lunch, dinner, Bengali specials & fast food')}
                </p>
              </div>

              <div className="flex items-center gap-3">
                <label className="inline-flex items-center gap-2 text-xs font-medium text-stone-700 whitespace-nowrap cursor-pointer">
                  <input
                    type="checkbox"
                    checked={vegOnly}
                    onChange={(e) => setVegOnly(e.target.checked)}
                    className="w-4 h-4 accent-[#16a34a]"
                  />
                  <span>{t(lang, 'নিরামিষ', 'Veg Only')}</span>
                </label>

                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
                  className="px-3 py-2 text-xs border border-stone-300 rounded-lg bg-white"
                >
                  <option value="popular">{t(lang, 'জনপ্রিয়তা', 'Popular')}</option>
                  <option value="rating">{t(lang, 'সেরা রেটিং', 'Top Rated')}</option>
                  <option value="price_asc">{t(lang, 'কম দাম আগে', 'Price: Low–High')}</option>
                  <option value="price_desc">{t(lang, 'বেশি দাম আগে', 'Price: High–Low')}</option>
                </select>
              </div>
            </div>

            <div className="relative max-w-md">
              <Search className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={t(lang, 'খাবার খুঁজুন...', 'Search dishes...')}
                className="w-full pl-10 pr-4 py-2.5 text-sm border border-stone-300 rounded-lg focus:border-[#ea580c]"
              />
            </div>

            <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
              {CATEGORY_LIST.map((cat) => {
                const active = selectedCategory === cat.id;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => {
                      setSelectedRestaurantFilter(null);
                      setSelectedCategory(cat.id);
                    }}
                    className={`px-4 py-2 rounded-lg text-sm font-medium whitespace-nowrap shrink-0 cursor-pointer ${
                      active
                        ? 'bg-[#ea580c] text-white'
                        : 'bg-[#f8f7f5] text-stone-700 hover:bg-stone-200/70'
                    }`}
                  >
                    {lang === 'bn' ? cat.labelBn : cat.labelEn}
                  </button>
                );
              })}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredFoods.map(renderFoodCard)}
            </div>
          </section>
        )}

        {/* ORDERS TAB (8-Stage Live Tracking + Order History) */}
        {activeTab === 'orders' && (
          <section className="space-y-8">
            <div className="border-b border-stone-200 pb-4 flex flex-wrap items-end justify-between gap-4">
              <div>
                <h1 className="text-2xl font-bold text-[#111827]">
                  {t(lang, 'লাইভ অর্ডার ট্র্যাকিং ও ইতিহাস', 'Live Order Tracking & History')}
                </h1>
                <p className="text-sm text-stone-500 mt-0.5">
                  {t(
                    lang,
                    'রেস্টুরেন্ট ও ডেলিভারি পার্টনারের স্ট্যাটাস আপডেট এখানে রিয়েল-টাইমে দেখা যাবে।',
                    'Updates from Restaurant and Delivery panels appear here instantly.'
                  )}
                </p>
              </div>
              <button
                type="button"
                onClick={() => onSwitchToRole('restaurant')}
                className="text-xs font-medium text-[#ea580c] hover:underline cursor-pointer"
              >
                {t(lang, 'রেস্টুরেন্ট প্যানেল থেকে আপডেট করুন →', 'Update from Restaurant Panel →')}
              </button>
            </div>

            {trackedOrder ? (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                {/* Active order tracker */}
                <div className="lg:col-span-7 space-y-5 bg-white border border-stone-200 rounded-xl p-5 sm:p-6">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <p className="text-xs text-stone-500 font-mono tabular-nums">
                        #{trackedOrder.id} · {formatShortDate(trackedOrder.createdAt)},{' '}
                        {formatShortTime(trackedOrder.createdAt)}
                      </p>
                      <h2 className="text-lg font-bold text-[#111827] mt-0.5">
                        {lang === 'bn' ? trackedOrder.restaurantNameBn : trackedOrder.restaurantNameEn}
                      </h2>
                    </div>
                    <span className={`text-sm font-semibold ${getStatusTone(trackedOrder.status)}`}>
                      {getStatusLabel(trackedOrder.status, lang)}
                    </span>
                  </div>

                  {/* Interactive live route map */}
                  <LiveTrackingMap
                    restaurantName={
                      lang === 'bn' ? trackedOrder.restaurantNameBn : trackedOrder.restaurantNameEn
                    }
                    customerAddress={trackedOrder.deliveryAddress}
                    status={trackedOrder.status}
                    lang={lang}
                    endX={trackedOrder.customerMapX}
                    endY={trackedOrder.customerMapY}
                  />

                  {/* Delivery OTP highlight */}
                  {trackedOrder.status !== 'delivered' && trackedOrder.status !== 'cancelled' && (
                    <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 rounded-lg bg-[#fff7ed] border border-orange-200/80">
                      <div>
                        <p className="text-xs font-medium text-stone-600">
                          {t(lang, 'ডেলিভারি ভেরিফিকেশন OTP', 'Delivery Verification OTP')}
                        </p>
                        <p className="text-xs text-stone-500">
                          {t(
                            lang,
                            'খাবার গ্রহণের সময় ডেলিভারি পার্টনারকে এই কোডটি দিন',
                            'Share this code with your delivery partner upon arrival'
                          )}
                        </p>
                      </div>
                      <span className="font-mono text-2xl font-bold tracking-[0.2em] text-[#ea580c] tabular-nums">
                        {trackedOrder.otp}
                      </span>
                    </div>
                  )}

                  {/* 8-Stage progress stepper */}
                  {trackedOrder.status !== 'cancelled' && (
                    <div className="space-y-2.5 pt-2">
                      <h3 className="text-xs font-semibold text-stone-600">
                        {t(lang, 'অর্ডারের ৮টি ধাপ', '8-Stage Live Status')}
                      </h3>
                      <ol className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-2.5">
                        {ORDER_STATUS_SEQUENCE.map((step: OrderStatus, idx) => {
                          const currentIdx = ORDER_STATUS_SEQUENCE.indexOf(trackedOrder.status);
                          const done = idx <= currentIdx;
                          const isCurrent = idx === currentIdx;
                          return (
                            <li key={step} className="flex items-center gap-2.5 text-sm">
                              <span
                                className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-semibold shrink-0 tabular-nums ${
                                  done
                                    ? isCurrent
                                      ? 'bg-[#ea580c] text-white'
                                      : 'bg-[#16a34a] text-white'
                                    : 'bg-stone-100 text-stone-400'
                                }`}
                              >
                                {done && !isCurrent ? <Check className="w-3.5 h-3.5" /> : idx + 1}
                              </span>
                              <span
                                className={`${
                                  isCurrent
                                    ? 'font-semibold text-[#111827]'
                                    : done
                                    ? 'text-stone-700'
                                    : 'text-stone-400'
                                }`}
                              >
                                {getStatusLabel(step, lang)}
                              </span>
                            </li>
                          );
                        })}
                      </ol>
                    </div>
                  )}

                  {/* Bill summary & actions */}
                  <div className="pt-4 border-t border-stone-200 flex flex-wrap items-center justify-between gap-4">
                    <div className="text-xs text-stone-600 space-y-0.5 tabular-nums">
                      <p>
                        {trackedOrder.items
                          .map((i) => `${lang === 'bn' ? i.nameBn : i.nameEn} × ${i.quantity}`)
                          .join(', ')}
                      </p>
                      <p className="font-semibold text-sm text-[#111827]">
                        {formatINR(trackedOrder.total)} · {getPaymentLabel(trackedOrder.paymentMethod, lang)}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      {['placed', 'accepted', 'preparing'].includes(trackedOrder.status) && (
                        <button
                          type="button"
                          onClick={() => onCancelOrder(trackedOrder.id)}
                          className="px-3.5 py-2 rounded-lg border border-[#dc2626] text-[#dc2626] text-xs font-semibold hover:bg-red-50 cursor-pointer"
                        >
                          {t(lang, 'অর্ডার বাতিল', 'Cancel Order')}
                        </button>
                      )}
                      {trackedOrder.status === 'delivered' && !trackedOrder.refundRequested && (
                        <button
                          type="button"
                          onClick={() => onRequestRefund(trackedOrder.id)}
                          className="px-3.5 py-2 rounded-lg border border-stone-300 text-stone-700 text-xs font-medium hover:bg-stone-50 cursor-pointer"
                        >
                          {t(lang, 'রিফান্ড অনুরোধ', 'Request Refund')}
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => {
                          onReorder(trackedOrder);
                          onOpenCart();
                        }}
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#ea580c] text-white text-xs font-semibold hover:bg-[#c2410c] cursor-pointer"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                        {t(lang, 'পুনরায় অর্ডার', 'Reorder')}
                      </button>
                    </div>
                  </div>
                </div>

                {/* Order history list */}
                <div className="lg:col-span-5 space-y-3">
                  <h2 className="text-base font-semibold text-[#111827]">
                    {t(lang, `সমস্ত অর্ডার (${customerOrders.length})`, `All Orders (${customerOrders.length})`)}
                  </h2>
                  <div className="divide-y divide-stone-200 border border-stone-200 rounded-xl bg-white overflow-hidden">
                    {customerOrders.map((order) => {
                      const active = trackedOrder.id === order.id;
                      return (
                        <button
                          key={order.id}
                          type="button"
                          onClick={() => setSelectedOrderId(order.id)}
                          className={`w-full p-4 text-left transition-colors cursor-pointer ${
                            active ? 'bg-[#fff7ed]' : 'hover:bg-stone-50'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-mono text-xs font-semibold text-[#111827] tabular-nums">
                              #{order.id}
                            </span>
                            <span className={`text-xs font-semibold ${getStatusTone(order.status)}`}>
                              {getStatusLabel(order.status, lang)}
                            </span>
                          </div>
                          <p className="text-sm font-semibold text-[#111827] mt-1">
                            {lang === 'bn' ? order.restaurantNameBn : order.restaurantNameEn}
                          </p>
                          <div className="flex items-center justify-between text-xs text-stone-500 mt-1 tabular-nums">
                            <span>{formatShortDate(order.createdAt)} · {order.items.length} items</span>
                            <span className="font-semibold text-[#111827]">{formatINR(order.total)}</span>
                          </div>
                          {order.refundRequested && (
                            <p className="mt-1 text-xs text-[#dc2626] font-medium">
                              {order.refundApproved
                                ? t(lang, 'রিফান্ড সম্পন্ন', 'Refund credited')
                                : t(lang, 'রিফান্ড পর্যালোচনায় আছে', 'Refund under review')}
                            </p>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            ) : (
              <div className="py-16 text-center border border-dashed border-stone-300 rounded-xl space-y-3">
                <p className="text-base font-semibold text-[#111827]">
                  {t(lang, 'এখনও কোনো অর্ডার নেই', 'No orders yet')}
                </p>
                <button
                  type="button"
                  onClick={() => onTabChange('home')}
                  className="px-5 py-2.5 rounded-lg bg-[#ea580c] text-white text-sm font-semibold cursor-pointer"
                >
                  {t(lang, 'প্রথম অর্ডার করুন', 'Order Now')}
                </button>
              </div>
            )}
          </section>
        )}

        {/* OFFERS TAB */}
        {activeTab === 'offers' && (
          <section className="space-y-8">
            <div className="border-b border-stone-200 pb-4">
              <h1 className="text-2xl font-bold text-[#111827]">
                {t(lang, 'বিশেষ অফার ও ডিসকাউন্ট কুপন', 'Special Offers & Coupons')}
              </h1>
              <p className="text-sm text-stone-500 mt-0.5">
                {t(lang, 'কুপন কপি করে সরাসরি আপনার কার্টে ব্যবহার করুন।', 'Copy and apply coupons straight to your cart.')}
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              {state.coupons
                .filter((c) => c.active)
                .map((cp) => (
                  <div
                    key={cp.id}
                    className="bg-white border border-stone-200 rounded-xl p-5 flex flex-col justify-between gap-4"
                  >
                    <div className="space-y-2">
                      <div className="flex items-center justify-between text-xs text-stone-500">
                        <span className="font-semibold text-[#ea580c]">
                          {cp.firstOrderOnly
                            ? t(lang, 'প্রথম অর্ডার অফার', 'First Order')
                            : t(lang, 'দৈনিক অফার', 'Daily Deal')}
                        </span>
                        <span className="tabular-nums">
                          {t(lang, `ন্যূনতম ${formatINR(cp.minOrder)}`, `Min ${formatINR(cp.minOrder)}`)}
                        </span>
                      </div>
                      <h2 className="text-lg font-bold text-[#111827]">
                        {lang === 'bn' ? cp.titleBn : cp.titleEn}
                      </h2>
                    </div>

                    <div className="flex items-center justify-between pt-3 border-t border-stone-100 gap-2">
                      <span className="font-mono text-sm font-bold text-[#111827] tracking-wider">
                        {cp.code}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleCopyCode(cp.code)}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#16a34a] hover:bg-[#15803d] text-white text-xs font-semibold cursor-pointer"
                      >
                        {copiedCode === cp.code ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                        {copiedCode === cp.code
                          ? t(lang, 'প্রয়োগ হয়েছে', 'Applied')
                          : t(lang, 'কপি ও প্রয়োগ', 'Apply')}
                      </button>
                    </div>
                  </div>
                ))}
            </div>

            {/* Referral System */}
            <div className="bg-[#f8f7f5] border border-stone-200 rounded-xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-6">
              <div className="space-y-1.5 max-w-xl">
                <div className="inline-flex items-center gap-2 text-sm font-semibold text-[#ea580c]">
                  <Gift className="w-4 h-4" />
                  <span>{t(lang, 'রেফারেল রিওয়ার্ড প্রোগ্রাম', 'Referral Rewards')}</span>
                </div>
                <h3 className="text-xl font-bold text-[#111827]">
                  {t(
                    lang,
                    'বন্ধুদের যুক্ত করুন এবং দুজনেই পান ₹১০০ ওয়ালেট বোনাস',
                    'Invite friends and both earn ₹100 wallet credit'
                  )}
                </h3>
                <p className="text-sm text-stone-600">
                  {t(
                    lang,
                    'আপনার রেফারেল কোড শেয়ার করলে প্রথম অর্ডার সম্পন্ন হলেই রিওয়ার্ড স্বয়ংক্রিয়ভাবে যুক্ত হবে।',
                    'Share your referral code and receive credit after their first completed order.'
                  )}
                </p>
              </div>
              <div className="flex items-center gap-3 shrink-0">
                <span className="font-mono text-base font-bold px-4 py-2.5 bg-white border border-stone-300 rounded-lg text-[#111827]">
                  {state.customer.referralCode}
                </span>
                <button
                  type="button"
                  onClick={() => handleCopyCode(state.customer.referralCode)}
                  className="px-4 py-2.5 rounded-lg bg-[#ea580c] text-white text-sm font-semibold hover:bg-[#c2410c] cursor-pointer"
                >
                  {t(lang, 'কপি করুন', 'Copy')}
                </button>
              </div>
            </div>
          </section>
        )}

        {/* PROFILE TAB */}
        {activeTab === 'profile' && (
          <section className="space-y-8">
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-stone-200 pb-4">
              <div>
                <h1 className="text-2xl font-bold text-[#111827]">
                  {state.customer.name}
                </h1>
                <p className="text-sm text-stone-500">
                  {state.customer.phone} · {state.customer.email}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setShowAuthModal(true)}
                  className="px-4 py-2 rounded-lg border border-stone-300 text-xs font-semibold text-[#111827] hover:bg-stone-50 cursor-pointer"
                >
                  {t(lang, 'OTP / Google লগইন', 'OTP / Google Login')}
                </button>
                <button
                  type="button"
                  onClick={onToggleLanguage}
                  className="px-4 py-2 rounded-lg bg-[#111827] text-white text-xs font-semibold cursor-pointer"
                >
                  {lang === 'bn' ? 'Switch to English' : 'বাংলায় দেখুন'}
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
              {/* Wallet & Profile Form */}
              <div className="lg:col-span-5 space-y-6">
                <div className="bg-[#f8f7f5] border border-stone-200 rounded-xl p-5 space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="inline-flex items-center gap-2 text-sm font-semibold text-[#111827]">
                      <Wallet className="w-4 h-4 text-[#16a34a]" />
                      {t(lang, 'স্বাদবেলা ওয়ালেট', 'SwadBela Wallet')}
                    </span>
                    <span className="text-2xl font-bold text-[#111827] tabular-nums">
                      {formatINR(state.customer.walletBalance)}
                    </span>
                  </div>
                  <div className="flex gap-2">
                    {[100, 200, 500].map((amt) => (
                      <button
                        key={amt}
                        type="button"
                        onClick={() => onTopUpWallet(amt)}
                        className="flex-1 py-2 rounded-lg bg-white border border-stone-200 hover:border-[#16a34a] text-xs font-semibold text-[#16a34a] tabular-nums cursor-pointer"
                      >
                        +₹{amt}
                      </button>
                    ))}
                  </div>
                </div>

                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    onUpdateProfile({ name: editName, email: editEmail, phone: editPhone });
                  }}
                  className="bg-white border border-stone-200 rounded-xl p-5 space-y-3"
                >
                  <h2 className="text-base font-semibold text-[#111827]">
                    {t(lang, 'ব্যক্তিগত তথ্য', 'Personal Details')}
                  </h2>
                  <input
                    value={editName}
                    onChange={(e) => setEditName(e.target.value)}
                    placeholder={t(lang, 'নাম', 'Full Name')}
                    className="w-full px-3 py-2 text-sm border border-stone-300 rounded-lg"
                  />
                  <input
                    value={editPhone}
                    onChange={(e) => setEditPhone(e.target.value)}
                    placeholder={t(lang, 'মোবাইল নম্বর', 'Mobile Number')}
                    className="w-full px-3 py-2 text-sm border border-stone-300 rounded-lg"
                  />
                  <input
                    value={editEmail}
                    onChange={(e) => setEditEmail(e.target.value)}
                    placeholder={t(lang, 'ইমেইল', 'Email')}
                    className="w-full px-3 py-2 text-sm border border-stone-300 rounded-lg"
                  />
                  <button
                    type="submit"
                    className="px-4 py-2 rounded-lg bg-[#ea580c] text-white text-sm font-semibold hover:bg-[#c2410c] cursor-pointer"
                  >
                    {t(lang, 'সংরক্ষণ করুন', 'Save Changes')}
                  </button>
                </form>
              </div>

              {/* Saved Addresses & Complaint Support */}
              <div className="lg:col-span-7 space-y-6">
                <div className="bg-white border border-stone-200 rounded-xl p-5 space-y-4">
                  <h2 className="text-base font-semibold text-[#111827]">
                    {t(lang, 'সংরক্ষিত ডেলিভারি ঠিকানা', 'Saved Addresses')}
                  </h2>
                  <div className="divide-y divide-stone-100">
                    {state.customer.addresses.map((addr) => (
                      <div key={addr.id} className="py-3 flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <div className="flex items-center gap-2 text-sm font-semibold text-[#111827]">
                            <span>{addr.label}</span>
                            {addr.isDefault && (
                              <span className="text-xs font-medium text-[#16a34a]">
                                · {t(lang, 'ডিফল্ট', 'Default')}
                              </span>
                            )}
                          </div>
                          <p className="text-xs text-stone-600 mt-0.5">{addr.line}</p>
                          {addr.landmark && (
                            <p className="text-xs text-stone-400">{addr.landmark}</p>
                          )}
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          {!addr.isDefault && (
                            <button
                              type="button"
                              onClick={() => onSetDefaultAddress(addr.id)}
                              className="text-xs text-[#ea580c] hover:underline cursor-pointer"
                            >
                              {t(lang, 'ডিফল্ট করুন', 'Set default')}
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => onDeleteAddress(addr.id)}
                            aria-label="Delete address"
                            className="p-1.5 text-stone-400 hover:text-[#dc2626] cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>

                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      if (!newAddrLabel.trim() || !newAddrLine.trim()) return;
                      onAddAddress({
                        label: newAddrLabel,
                        line: newAddrLine,
                        landmark: newAddrLandmark,
                        phone: state.customer.phone,
                        isDefault: state.customer.addresses.length === 0,
                      });
                      setNewAddrLabel('');
                      setNewAddrLine('');
                      setNewAddrLandmark('');
                    }}
                    className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-3 border-t border-stone-100"
                  >
                    <input
                      value={newAddrLabel}
                      onChange={(e) => setNewAddrLabel(e.target.value)}
                      placeholder={t(lang, 'লেবেল (বাড়ি/অফিস)', 'Label (Home/Office)')}
                      className="px-3 py-2 text-xs border border-stone-300 rounded-lg"
                    />
                    <input
                      value={newAddrLine}
                      onChange={(e) => setNewAddrLine(e.target.value)}
                      placeholder={t(lang, 'সম্পূর্ণ ঠিকানা', 'Full Address')}
                      className="px-3 py-2 text-xs border border-stone-300 rounded-lg"
                    />
                    <button
                      type="submit"
                      className="px-4 py-2 rounded-lg bg-[#16a34a] text-white text-xs font-semibold cursor-pointer"
                    >
                      {t(lang, '+ ঠিকানা যোগ করুন', '+ Add Address')}
                    </button>
                  </form>
                </div>

                {/* Support & Complaint */}
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (!cmpSubject.trim() || !cmpMsg.trim()) return;
                    onSubmitComplaint(cmpOrderId, cmpSubject, cmpMsg);
                    setCmpSubject('');
                    setCmpMsg('');
                  }}
                  className="bg-white border border-stone-200 rounded-xl p-5 space-y-3"
                >
                  <h2 className="text-base font-semibold text-[#111827]">
                    {t(lang, 'অভিযোগ ও কাস্টমার সাপোর্ট', 'Complaints & Support')}
                  </h2>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <select
                      value={cmpOrderId}
                      onChange={(e) => setCmpOrderId(e.target.value)}
                      className="px-3 py-2 text-sm border border-stone-300 rounded-lg bg-white"
                    >
                      {state.orders.map((o) => (
                        <option key={o.id} value={o.id}>
                          #{o.id} — {lang === 'bn' ? o.restaurantNameBn : o.restaurantNameEn}
                        </option>
                      ))}
                    </select>
                    <input
                      value={cmpSubject}
                      onChange={(e) => setCmpSubject(e.target.value)}
                      placeholder={t(lang, 'বিষয়', 'Subject')}
                      className="px-3 py-2 text-sm border border-stone-300 rounded-lg"
                    />
                  </div>
                  <textarea
                    value={cmpMsg}
                    onChange={(e) => setCmpMsg(e.target.value)}
                    rows={2}
                    placeholder={t(lang, 'আপনার সমস্যার বিবরণ লিখুন...', 'Describe your issue...')}
                    className="w-full px-3 py-2 text-sm border border-stone-300 rounded-lg"
                  />
                  <button
                    type="submit"
                    className="px-4 py-2 rounded-lg bg-[#111827] text-white text-xs font-semibold cursor-pointer"
                  >
                    {t(lang, 'অভিযোগ পাঠান', 'Submit Complaint')}
                  </button>
                </form>
              </div>
            </div>
          </section>
        )}
      </div>

      {/* Mobile Bottom Navigation (Home, Categories, Orders, Offers, Profile) */}
      <nav
        aria-label="Mobile customer navigation"
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-stone-200 pb-safe"
      >
        <div className="grid grid-cols-5 h-15 items-center">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onTabChange(item.id)}
                className={`flex flex-col items-center justify-center gap-0.5 h-full cursor-pointer ${
                  active ? 'text-[#ea580c]' : 'text-stone-500'
                }`}
              >
                <Icon className="w-5 h-5" strokeWidth={active ? 2.25 : 1.75} />
                <span className="text-[10px] font-medium truncate max-w-full px-1">
                  {lang === 'bn' ? item.labelBn : item.labelEn}
                </span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Food Details Modal */}
      {detailFood && (
        <FoodDetailModal
          food={detailFood}
          restaurant={state.restaurants.find((r) => r.id === detailFood.restaurantId)}
          reviews={state.reviews}
          isFavorite={state.customer.favoriteFoodIds.includes(detailFood.id)}
          lang={lang}
          onClose={() => setDetailFood(null)}
          onAddToCart={(foodId, qty) => onAddToCart(foodId, qty)}
          onToggleFavorite={onToggleFavoriteFood}
          onSubmitReview={(foodId, rating, comment) => onAddReview(foodId, rating, comment)}
        />
      )}

      {/* OTP / Google Login Modal (Local interactive demo flow) */}
      {showAuthModal && (
        <div
          className="fixed inset-0 z-50 bg-black/45 flex items-center justify-center p-4"
          onClick={() => setShowAuthModal(false)}
        >
          <div
            className="w-full max-w-sm bg-white rounded-2xl p-6 space-y-4 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-[#111827]">
                {t(lang, 'সাইন ইন / রেজিস্ট্রেশন', 'Sign In / Register')}
              </h3>
              <button
                type="button"
                onClick={() => setShowAuthModal(false)}
                className="p-1 text-stone-500 hover:text-[#111827] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="space-y-3">
              <input
                type="tel"
                value={otpPhone}
                onChange={(e) => setOtpPhone(e.target.value)}
                placeholder="+91 98300 00000"
                className="w-full px-3 py-2.5 text-sm border border-stone-300 rounded-lg"
              />
              {otpSent && (
                <input
                  type="text"
                  value={otpCode}
                  onChange={(e) => setOtpCode(e.target.value)}
                  placeholder={t(lang, '৪ সংখ্যার OTP লিখুন (যেকোনো)', 'Enter 4-digit OTP')}
                  className="w-full px-3 py-2.5 text-sm border border-stone-300 rounded-lg font-mono"
                />
              )}
              <button
                type="button"
                onClick={() => {
                  if (!otpSent) {
                    setOtpSent(true);
                  } else {
                    onUpdateProfile({ phone: otpPhone, isLoggedIn: true });
                    setOtpSent(false);
                    setShowAuthModal(false);
                  }
                }}
                className="w-full py-2.5 rounded-lg bg-[#ea580c] text-white text-sm font-semibold cursor-pointer"
              >
                {otpSent ? t(lang, 'OTP যাচাই করুন', 'Verify OTP') : t(lang, 'OTP পাঠান', 'Send OTP')}
              </button>
              <button
                type="button"
                onClick={() => {
                  onUpdateProfile({ isLoggedIn: true });
                  setShowAuthModal(false);
                }}
                className="w-full py-2.5 rounded-lg border border-stone-300 text-sm font-medium text-[#111827] hover:bg-stone-50 cursor-pointer"
              >
                {t(lang, 'Google দিয়ে চালিয়ে যান (ডেমো)', 'Continue with Google (Demo)')}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

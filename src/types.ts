export type Role = 'customer' | 'restaurant' | 'delivery' | 'admin';
export type Language = 'bn' | 'en';

export type CustomerTab = 'home' | 'categories' | 'orders' | 'offers' | 'profile';

export type FoodCategory =
  | 'all'
  | 'breakfast'
  | 'lunch'
  | 'dinner'
  | 'bengali'
  | 'biryani'
  | 'fastfood'
  | 'pizza_burger'
  | 'chinese'
  | 'sweets'
  | 'drinks';

export type OrderStatus =
  | 'placed'
  | 'accepted'
  | 'preparing'
  | 'ready'
  | 'assigned'
  | 'picked_up'
  | 'on_the_way'
  | 'delivered'
  | 'cancelled';

export const ORDER_STATUS_SEQUENCE: OrderStatus[] = [
  'placed',
  'accepted',
  'preparing',
  'ready',
  'assigned',
  'picked_up',
  'on_the_way',
  'delivered',
];

export type PaymentMethod = 'cod' | 'upi' | 'gpay' | 'phonepe' | 'paytm' | 'card' | 'wallet';

export interface SavedAddress {
  id: string;
  label: string;
  line: string;
  landmark: string;
  phone: string;
  isDefault: boolean;
}

export interface CustomerProfile {
  id: string;
  name: string;
  phone: string;
  email: string;
  walletBalance: number;
  referralCode: string;
  isLoggedIn: boolean;
  isBlocked: boolean;
  joinedAt: string;
  addresses: SavedAddress[];
  favoriteRestaurantIds: string[];
  favoriteFoodIds: string[];
}

export interface Review {
  id: string;
  foodId: string;
  orderId?: string;
  customerName: string;
  rating: number;
  comment: string;
  createdAt: string;
}

export interface FoodItem {
  id: string;
  restaurantId: string;
  nameBn: string;
  nameEn: string;
  descriptionBn: string;
  descriptionEn: string;
  category: Exclude<FoodCategory, 'all'>;
  price: number;
  discountPrice?: number;
  isVeg: boolean;
  portion: string;
  prepTimeMins: number;
  available: boolean;
  rating: number;
  reviewCount: number;
  bestSeller?: boolean;
  todaysSpecial?: boolean;
  imageUrl?: string;
  accentTone?: string;
}

export interface Restaurant {
  id: string;
  nameBn: string;
  nameEn: string;
  ownerName: string;
  phone: string;
  address: string;
  cuisineLabelBn: string;
  cuisineLabelEn: string;
  rating: number;
  deliveryTimeMins: number;
  distanceKm: number;
  commissionRate: number;
  status: 'pending' | 'approved' | 'blocked';
  featured: boolean;
  fssai: string;
  pan: string;
  bankAccount: string;
  imageUrl: string;
  availableBalance: number;
  mapX: number;
  mapY: number;
}

export interface DeliveryPartner {
  id: string;
  name: string;
  phone: string;
  address: string;
  vehicle: string;
  license: string;
  bankAccount: string;
  status: 'pending' | 'approved' | 'blocked';
  isOnline: boolean;
  todayEarnings: number;
  weeklyEarnings: number;
  monthlyEarnings: number;
  completedDeliveries: number;
  pendingPayout: number;
  rating: number;
}

export interface CartItem {
  foodId: string;
  quantity: number;
  addedBy?: string;
}

export interface OrderItemSnapshot {
  foodId: string;
  nameBn: string;
  nameEn: string;
  price: number;
  quantity: number;
  isVeg: boolean;
  addedBy?: string;
}

export interface Order {
  id: string;
  customerId: string;
  customerName: string;
  customerPhone: string;
  deliveryAddress: string;
  restaurantId: string;
  restaurantNameBn: string;
  restaurantNameEn: string;
  deliveryPartnerId?: string;
  deliveryPartnerName?: string;
  items: OrderItemSnapshot[];
  status: OrderStatus;
  paymentMethod: PaymentMethod;
  paymentStatus: 'pending' | 'paid' | 'refunded';
  subtotal: number;
  discount: number;
  couponCode?: string;
  deliveryCharge: number;
  platformFee: number;
  walletUsed: number;
  commissionRate: number;
  commissionAmount: number;
  restaurantNet: number;
  deliveryPayout: number;
  total: number;
  otp: string;
  isGroupOrder: boolean;
  scheduledSlot: string;
  createdAt: string;
  updatedAt: string;
  rated?: boolean;
  refundRequested?: boolean;
  refundApproved?: boolean;
  customerMapX: number;
  customerMapY: number;
}

export interface Coupon {
  id: string;
  code: string;
  titleBn: string;
  titleEn: string;
  discountType: 'flat' | 'percent';
  value: number;
  maxDiscount: number;
  minOrder: number;
  active: boolean;
  firstOrderOnly?: boolean;
}

export interface WithdrawalRequest {
  id: string;
  partnerId: string;
  partnerName: string;
  amount: number;
  status: 'pending' | 'paid' | 'rejected';
  requestedAt: string;
}

export interface Complaint {
  id: string;
  orderId: string;
  customerName: string;
  subject: string;
  message: string;
  status: 'open' | 'resolved';
  createdAt: string;
}

export interface NotificationItem {
  id: string;
  targetRole: Role | 'all';
  titleBn: string;
  titleEn: string;
  createdAt: string;
  read: boolean;
}

export interface AppBanner {
  id: string;
  titleBn: string;
  titleEn: string;
  couponCode: string;
  active: boolean;
}

export interface AppState {
  role: Role;
  language: Language;
  selectedLocation: string;
  activeRestaurantId: string;
  activeDeliveryPartnerId: string;
  customer: CustomerProfile;
  customersList: CustomerProfile[];
  restaurants: Restaurant[];
  foods: FoodItem[];
  deliveryPartners: DeliveryPartner[];
  orders: Order[];
  cart: CartItem[];
  reviews: Review[];
  coupons: Coupon[];
  withdrawals: WithdrawalRequest[];
  complaints: Complaint[];
  notifications: NotificationItem[];
  banners: AppBanner[];
  platformFee: number;
  baseDeliveryCharge: number;
  freeDeliveryThreshold: number;
  baseDeliveryPayout: number;
}

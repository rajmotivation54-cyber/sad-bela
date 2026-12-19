import { useEffect, useState } from 'react';
import { INITIAL_STATE } from '../data/seedData';
import {
  AppState,
  Complaint,
  Coupon,
  DeliveryPartner,
  FoodItem,
  Language,
  Order,
  OrderStatus,
  PaymentMethod,
  Restaurant,
  Role,
  SavedAddress,
} from '../types';

const STORAGE_KEY = 'swadbela_food_delivery_v1';

function loadInitialState(): AppState {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      const parsed = JSON.parse(saved) as Partial<AppState>;
      return {
        ...INITIAL_STATE,
        ...parsed,
        customer: { ...INITIAL_STATE.customer, ...(parsed.customer || {}) },
      };
    }
  } catch {
    // Fallback cleanly if storage is unavailable
  }
  return INITIAL_STATE;
}

export interface PlaceOrderInput {
  address: string;
  phone: string;
  paymentMethod: PaymentMethod;
  couponCode?: string;
  useWallet: boolean;
  isGroupOrder: boolean;
  scheduledSlot: string;
}

export function useAppStore() {
  const [state, setState] = useState<AppState>(loadInitialState);
  const [toast, setToast] = useState<{ message: string; tone?: 'success' | 'error' | 'info' } | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore quota errors gracefully
    }
  }, [state]);

  const showToast = (message: string, tone: 'success' | 'error' | 'info' = 'success') => {
    setToast({ message, tone });
    window.setTimeout(() => {
      setToast((prev) => (prev?.message === message ? null : prev));
    }, 3000);
  };

  const setRole = (role: Role) => setState((s) => ({ ...s, role }));
  const setLanguage = (language: Language) => setState((s) => ({ ...s, language }));
  const setLocation = (selectedLocation: string) => setState((s) => ({ ...s, selectedLocation }));
  const setActiveRestaurantId = (activeRestaurantId: string) =>
    setState((s) => ({ ...s, activeRestaurantId }));
  const setActiveDeliveryPartnerId = (activeDeliveryPartnerId: string) =>
    setState((s) => ({ ...s, activeDeliveryPartnerId }));

  const resetDemoData = () => {
    localStorage.removeItem(STORAGE_KEY);
    setState(INITIAL_STATE);
    showToast(state.language === 'bn' ? 'ডেমো ডেটা রিসেট হয়েছে' : 'Demo data reset');
  };

  // Cart actions
  const addToCart = (foodId: string, quantity = 1, addedBy?: string) => {
    setState((s) => {
      const targetFood = s.foods.find((f) => f.id === foodId);
      if (!targetFood || !targetFood.available) return s;

      // Single-restaurant cart enforcement for accurate restaurant order routing
      const firstCartFood = s.cart[0] ? s.foods.find((f) => f.id === s.cart[0].foodId) : null;
      let nextCart = s.cart;
      if (firstCartFood && firstCartFood.restaurantId !== targetFood.restaurantId) {
        nextCart = [{ foodId, quantity, addedBy }];
        showToast(
          s.language === 'bn'
            ? 'নতুন রেস্টুরেন্টের খাবার যুক্ত হওয়ায় আগের কার্ট আপডেট হয়েছে'
            : 'Cart updated for the new restaurant',
          'info'
        );
      } else {
        const existing = s.cart.find((c) => c.foodId === foodId);
        if (existing) {
          nextCart = s.cart.map((c) =>
            c.foodId === foodId ? { ...c, quantity: c.quantity + quantity } : c
          );
        } else {
          nextCart = [...s.cart, { foodId, quantity, addedBy }];
        }
        showToast(
          s.language === 'bn' ? `${targetFood.nameBn} কার্টে যুক্ত হয়েছে` : `${targetFood.nameEn} added to cart`
        );
      }
      return { ...s, cart: nextCart };
    });
  };

  const updateCartQty = (foodId: string, delta: number) => {
    setState((s) => ({
      ...s,
      cart: s.cart
        .map((c) => (c.foodId === foodId ? { ...c, quantity: c.quantity + delta } : c))
        .filter((c) => c.quantity > 0),
    }));
  };

  const removeFromCart = (foodId: string) => {
    setState((s) => ({
      ...s,
      cart: s.cart.filter((c) => c.foodId !== foodId),
    }));
  };

  const clearCart = () => setState((s) => ({ ...s, cart: [] }));

  const reorder = (order: Order) => {
    setState((s) => ({
      ...s,
      cart: order.items.map((item) => ({ foodId: item.foodId, quantity: item.quantity })),
    }));
    showToast(state.language === 'bn' ? 'খাবারগুলো পুনরায় কার্টে যুক্ত হয়েছে' : 'Order items added to cart');
  };

  // Compute cart totals
  const getCartBreakdown = (couponCode?: string, useWallet = false) => {
    const detailed = state.cart
      .map((ci) => {
        const food = state.foods.find((f) => f.id === ci.foodId);
        if (!food) return null;
        const unitPrice = food.discountPrice ?? food.price;
        return { ...ci, food, unitPrice, lineTotal: unitPrice * ci.quantity };
      })
      .filter((x): x is NonNullable<typeof x> => Boolean(x));

    const subtotal = detailed.reduce((sum, item) => sum + item.lineTotal, 0);
    const restaurant = detailed[0]
      ? state.restaurants.find((r) => r.id === detailed[0].food.restaurantId)
      : undefined;

    let discount = 0;
    let appliedCoupon: Coupon | undefined;
    if (couponCode) {
      const normalized = couponCode.trim().toUpperCase();
      const coupon = state.coupons.find((c) => c.code === normalized && c.active);
      if (coupon && subtotal >= coupon.minOrder) {
        appliedCoupon = coupon;
        if (coupon.discountType === 'flat') {
          discount = Math.min(coupon.value, subtotal);
        } else {
          discount = Math.min(Math.round((subtotal * coupon.value) / 100), coupon.maxDiscount);
        }
      }
    }

    const deliveryCharge =
      subtotal === 0 ? 0 : subtotal >= state.freeDeliveryThreshold ? 0 : state.baseDeliveryCharge;
    const platformFee = subtotal === 0 ? 0 : state.platformFee;
    const preWalletTotal = Math.max(0, subtotal - discount + deliveryCharge + platformFee);
    const walletUsed = useWallet ? Math.min(state.customer.walletBalance, preWalletTotal) : 0;
    const total = preWalletTotal - walletUsed;

    return {
      detailed,
      restaurant,
      subtotal,
      discount,
      appliedCoupon,
      deliveryCharge,
      platformFee,
      walletUsed,
      total,
      itemCount: detailed.reduce((s, d) => s + d.quantity, 0),
    };
  };

  // Place Order — syncs Customer, Restaurant, Delivery, Admin automatically!
  const placeOrder = (input: PlaceOrderInput): Order | null => {
    const breakdown = getCartBreakdown(input.couponCode, input.useWallet);
    if (!breakdown.restaurant || breakdown.detailed.length === 0) return null;

    if (state.customer.isBlocked) {
      showToast(
        state.language === 'bn' ? 'আপনার অ্যাকাউন্টটি সাময়িকভাবে স্থগিত' : 'Account is currently suspended',
        'error'
      );
      return null;
    }

    const rest = breakdown.restaurant;
    const commissionRate = rest.commissionRate;
    const commissionAmount = Math.round((breakdown.subtotal * commissionRate) / 100);
    const restaurantNet = breakdown.subtotal - commissionAmount;
    const otp = String(Math.floor(1000 + Math.random() * 9000));
    const orderNum = 1043 + state.orders.length;

    const newOrder: Order = {
      id: `SWD-${orderNum}`,
      customerId: state.customer.id,
      customerName: state.customer.name,
      customerPhone: input.phone || state.customer.phone,
      deliveryAddress: input.address,
      restaurantId: rest.id,
      restaurantNameBn: rest.nameBn,
      restaurantNameEn: rest.nameEn,
      items: breakdown.detailed.map((d) => ({
        foodId: d.food.id,
        nameBn: d.food.nameBn,
        nameEn: d.food.nameEn,
        price: d.unitPrice,
        quantity: d.quantity,
        isVeg: d.food.isVeg,
        addedBy: d.addedBy,
      })),
      status: 'placed',
      paymentMethod: input.paymentMethod,
      paymentStatus: input.paymentMethod === 'cod' ? 'pending' : 'paid',
      subtotal: breakdown.subtotal,
      discount: breakdown.discount,
      couponCode: breakdown.appliedCoupon?.code,
      deliveryCharge: breakdown.deliveryCharge,
      platformFee: breakdown.platformFee,
      walletUsed: breakdown.walletUsed,
      commissionRate,
      commissionAmount,
      restaurantNet,
      deliveryPayout: state.baseDeliveryPayout,
      total: breakdown.total,
      otp,
      isGroupOrder: input.isGroupOrder,
      scheduledSlot: input.scheduledSlot,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      customerMapX: 78,
      customerMapY: 28 + Math.floor(Math.random() * 34),
    };

    setState((s) => ({
      ...s,
      orders: [newOrder, ...s.orders],
      cart: [],
      customer: {
        ...s.customer,
        walletBalance: Math.max(0, s.customer.walletBalance - breakdown.walletUsed),
      },
      notifications: [
        {
          id: `nt-${Date.now()}`,
          targetRole: 'restaurant',
          titleBn: `নতুন অর্ডার #${newOrder.id} এসেছে (${newOrder.restaurantNameBn})`,
          titleEn: `New order #${newOrder.id} received for ${newOrder.restaurantNameEn}`,
          createdAt: new Date().toISOString(),
          read: false,
        },
        ...s.notifications,
      ],
    }));

    showToast(
      state.language === 'bn'
        ? `অর্ডার #${newOrder.id} সফলভাবে সম্পন্ন হয়েছে!`
        : `Order #${newOrder.id} placed successfully!`
    );
    return newOrder;
  };

  // Update Order Status (shared across Customer cancel, Restaurant accept/prepare/ready, Delivery pickup/on_the_way/deliver, Admin override)
  const updateOrderStatus = (orderId: string, nextStatus: OrderStatus, deliveryPartnerId?: string) => {
    setState((s) => {
      const target = s.orders.find((o) => o.id === orderId);
      if (!target) return s;

      const partner = deliveryPartnerId
        ? s.deliveryPartners.find((d) => d.id === deliveryPartnerId)
        : target.deliveryPartnerId
        ? s.deliveryPartners.find((d) => d.id === target.deliveryPartnerId)
        : undefined;

      const wasDelivered = target.status === 'delivered';
      const nowDelivered = nextStatus === 'delivered' && !wasDelivered;

      const updatedOrders = s.orders.map((o) => {
        if (o.id !== orderId) return o;
        return {
          ...o,
          status: nextStatus,
          deliveryPartnerId: partner ? partner.id : o.deliveryPartnerId,
          deliveryPartnerName: partner ? partner.name : o.deliveryPartnerName,
          paymentStatus: nextStatus === 'delivered' ? 'paid' : o.paymentStatus,
          updatedAt: new Date().toISOString(),
        };
      });

      let updatedRestaurants = s.restaurants;
      let updatedPartners = s.deliveryPartners;

      if (nowDelivered) {
        updatedRestaurants = s.restaurants.map((r) =>
          r.id === target.restaurantId
            ? { ...r, availableBalance: r.availableBalance + target.restaurantNet }
            : r
        );
        if (partner) {
          updatedPartners = s.deliveryPartners.map((d) =>
            d.id === partner.id
              ? {
                  ...d,
                  todayEarnings: d.todayEarnings + target.deliveryPayout,
                  weeklyEarnings: d.weeklyEarnings + target.deliveryPayout,
                  monthlyEarnings: d.monthlyEarnings + target.deliveryPayout,
                  pendingPayout: d.pendingPayout + target.deliveryPayout,
                  completedDeliveries: d.completedDeliveries + 1,
                }
              : d
          );
        }
      }

      return {
        ...s,
        orders: updatedOrders,
        restaurants: updatedRestaurants,
        deliveryPartners: updatedPartners,
        notifications: [
          {
            id: `nt-${Date.now()}`,
            targetRole: 'customer',
            titleBn: `অর্ডার #${orderId} আপডেট হয়েছে`,
            titleEn: `Order #${orderId} status updated`,
            createdAt: new Date().toISOString(),
            read: false,
          },
          ...s.notifications,
        ],
      };
    });
  };

  // Favorites
  const toggleFavoriteRestaurant = (restaurantId: string) => {
    setState((s) => {
      const exists = s.customer.favoriteRestaurantIds.includes(restaurantId);
      return {
        ...s,
        customer: {
          ...s.customer,
          favoriteRestaurantIds: exists
            ? s.customer.favoriteRestaurantIds.filter((id) => id !== restaurantId)
            : [...s.customer.favoriteRestaurantIds, restaurantId],
        },
      };
    });
  };

  const toggleFavoriteFood = (foodId: string) => {
    setState((s) => {
      const exists = s.customer.favoriteFoodIds.includes(foodId);
      return {
        ...s,
        customer: {
          ...s.customer,
          favoriteFoodIds: exists
            ? s.customer.favoriteFoodIds.filter((id) => id !== foodId)
            : [...s.customer.favoriteFoodIds, foodId],
        },
      };
    });
  };

  // Reviews
  const addReview = (foodId: string, rating: number, comment: string, orderId?: string) => {
    if (!comment.trim()) return;
    setState((s) => {
      const newReview = {
        id: `rev-${Date.now()}`,
        foodId,
        orderId,
        customerName: s.customer.name,
        rating,
        comment: comment.trim(),
        createdAt: new Date().toISOString().slice(0, 10),
      };
      const updatedFoods = s.foods.map((f) => {
        if (f.id !== foodId) return f;
        const count = f.reviewCount + 1;
        const nextRating = Number(((f.rating * f.reviewCount + rating) / count).toFixed(1));
        return { ...f, reviewCount: count, rating: nextRating };
      });
      const updatedOrders = orderId
        ? s.orders.map((o) => (o.id === orderId ? { ...o, rated: true } : o))
        : s.orders;

      return {
        ...s,
        reviews: [newReview, ...s.reviews],
        foods: updatedFoods,
        orders: updatedOrders,
      };
    });
    showToast(state.language === 'bn' ? 'আপনার রিভিউয়ের জন্য ধন্যবাদ!' : 'Thank you for your review!');
  };

  // Addresses & Customer Profile
  const updateCustomerProfile = (patch: Partial<Pick<AppState['customer'], 'name' | 'phone' | 'email' | 'isLoggedIn'>>) => {
    setState((s) => ({
      ...s,
      customer: { ...s.customer, ...patch },
    }));
    showToast(state.language === 'bn' ? 'প্রোফাইল আপডেট হয়েছে' : 'Profile updated');
  };

  const addAddress = (addr: Omit<SavedAddress, 'id'>) => {
    setState((s) => ({
      ...s,
      customer: {
        ...s.customer,
        addresses: [
          ...(addr.isDefault ? s.customer.addresses.map((a) => ({ ...a, isDefault: false })) : s.customer.addresses),
          { ...addr, id: `addr-${Date.now()}` },
        ],
      },
    }));
    showToast(state.language === 'bn' ? 'নতুন ঠিকানা সংরক্ষিত হয়েছে' : 'Address saved');
  };

  const setDefaultAddress = (id: string) => {
    setState((s) => ({
      ...s,
      customer: {
        ...s.customer,
        addresses: s.customer.addresses.map((a) => ({ ...a, isDefault: a.id === id })),
      },
    }));
  };

  const deleteAddress = (id: string) => {
    setState((s) => ({
      ...s,
      customer: {
        ...s.customer,
        addresses: s.customer.addresses.filter((a) => a.id !== id),
      },
    }));
  };

  const topUpWallet = (amount: number) => {
    if (amount <= 0) return;
    setState((s) => ({
      ...s,
      customer: { ...s.customer, walletBalance: s.customer.walletBalance + amount },
    }));
    showToast(
      state.language === 'bn' ? `ওয়ালেটে ₹${amount} যুক্ত হয়েছে` : `₹${amount} added to wallet`
    );
  };

  // Complaints & Refunds
  const submitComplaint = (orderId: string, subject: string, message: string) => {
    if (!subject.trim() || !message.trim()) return;
    const newCmp: Complaint = {
      id: `cmp-${Date.now()}`,
      orderId,
      customerName: state.customer.name,
      subject: subject.trim(),
      message: message.trim(),
      status: 'open',
      createdAt: new Date().toISOString().slice(0, 10),
    };
    setState((s) => ({ ...s, complaints: [newCmp, ...s.complaints] }));
    showToast(state.language === 'bn' ? 'অভিযোগ জমা নেওয়া হয়েছে' : 'Support ticket submitted');
  };

  const requestRefund = (orderId: string) => {
    setState((s) => ({
      ...s,
      orders: s.orders.map((o) => (o.id === orderId ? { ...o, refundRequested: true } : o)),
    }));
    showToast(state.language === 'bn' ? 'রিফান্ড অনুরোধ পাঠানো হয়েছে' : 'Refund request submitted');
  };

  const approveRefund = (orderId: string) => {
    setState((s) => {
      const target = s.orders.find((o) => o.id === orderId);
      if (!target || target.refundApproved) return s;
      return {
        ...s,
        orders: s.orders.map((o) =>
          o.id === orderId
            ? { ...o, refundApproved: true, paymentStatus: 'refunded', status: 'cancelled' }
            : o
        ),
        customer:
          target.customerId === s.customer.id
            ? { ...s.customer, walletBalance: s.customer.walletBalance + target.total }
            : s.customer,
      };
    });
    showToast(state.language === 'bn' ? 'রিফান্ড ওয়ালেটে পাঠানো হয়েছে' : 'Refund credited to wallet');
  };

  const resolveComplaint = (complaintId: string) => {
    setState((s) => ({
      ...s,
      complaints: s.complaints.map((c) => (c.id === complaintId ? { ...c, status: 'resolved' } : c)),
    }));
  };

  // Restaurant Food CRUD
  const addFoodItem = (item: Omit<FoodItem, 'id' | 'rating' | 'reviewCount'>) => {
    const newFood: FoodItem = {
      ...item,
      id: `food-${Date.now()}`,
      rating: 4.5,
      reviewCount: 0,
    };
    setState((s) => ({ ...s, foods: [newFood, ...s.foods] }));
    showToast(state.language === 'bn' ? 'নতুন খাবার মেনুতে যুক্ত হয়েছে' : 'Dish added to menu');
  };

  const updateFoodItem = (foodId: string, patch: Partial<FoodItem>) => {
    setState((s) => ({
      ...s,
      foods: s.foods.map((f) => (f.id === foodId ? { ...f, ...patch } : f)),
    }));
  };

  const deleteFoodItem = (foodId: string) => {
    setState((s) => ({
      ...s,
      foods: s.foods.filter((f) => f.id !== foodId),
    }));
    showToast(state.language === 'bn' ? 'খাবারটি মুছে ফেলা হয়েছে' : 'Dish removed');
  };

  const registerRestaurant = (data: Omit<Restaurant, 'id' | 'rating' | 'status' | 'featured' | 'availableBalance' | 'mapX' | 'mapY'>) => {
    const newRest: Restaurant = {
      ...data,
      id: `rest-${Date.now()}`,
      rating: 0,
      status: 'pending',
      featured: false,
      availableBalance: 0,
      mapX: 24,
      mapY: 48,
    };
    setState((s) => ({
      ...s,
      restaurants: [newRest, ...s.restaurants],
    }));
    showToast(
      state.language === 'bn'
        ? 'রেস্টুরেন্ট আবেদন অ্যাডমিন অনুমোদনের জন্য পাঠানো হয়েছে'
        : 'Restaurant submitted for Admin approval'
    );
  };

  // Delivery Partner actions
  const togglePartnerOnline = (partnerId: string) => {
    setState((s) => ({
      ...s,
      deliveryPartners: s.deliveryPartners.map((d) =>
        d.id === partnerId ? { ...d, isOnline: !d.isOnline } : d
      ),
    }));
  };

  const requestWithdrawal = (partnerId: string, amount: number) => {
    const partner = state.deliveryPartners.find((d) => d.id === partnerId);
    if (!partner || amount <= 0 || amount > partner.pendingPayout) {
      showToast(state.language === 'bn' ? 'সঠিক পরিমাণ লিখুন' : 'Enter a valid amount', 'error');
      return;
    }
    setState((s) => ({
      ...s,
      withdrawals: [
        {
          id: `wd-${Date.now()}`,
          partnerId,
          partnerName: partner.name,
          amount,
          status: 'pending',
          requestedAt: new Date().toISOString().slice(0, 10),
        },
        ...s.withdrawals,
      ],
      deliveryPartners: s.deliveryPartners.map((d) =>
        d.id === partnerId ? { ...d, pendingPayout: Math.max(0, d.pendingPayout - amount) } : d
      ),
    }));
    showToast(
      state.language === 'bn' ? 'উত্তোলনের অনুরোধ পাঠানো হয়েছে' : 'Withdrawal request submitted'
    );
  };

  const registerDeliveryPartner = (
    data: Pick<DeliveryPartner, 'name' | 'phone' | 'address' | 'vehicle' | 'license' | 'bankAccount'>
  ) => {
    const newPartner: DeliveryPartner = {
      ...data,
      id: `dp-${Date.now()}`,
      status: 'pending',
      isOnline: false,
      todayEarnings: 0,
      weeklyEarnings: 0,
      monthlyEarnings: 0,
      completedDeliveries: 0,
      pendingPayout: 0,
      rating: 0,
    };
    setState((s) => ({
      ...s,
      deliveryPartners: [newPartner, ...s.deliveryPartners],
    }));
    showToast(
      state.language === 'bn'
        ? 'ডেলিভারি পার্টনার আবেদন জমা হয়েছে'
        : 'Partner application submitted'
    );
  };

  // Admin actions
  const setRestaurantStatus = (restaurantId: string, status: Restaurant['status']) => {
    setState((s) => ({
      ...s,
      restaurants: s.restaurants.map((r) => (r.id === restaurantId ? { ...r, status } : r)),
    }));
    showToast(state.language === 'bn' ? 'রেস্টুরেন্ট স্ট্যাটাস আপডেট হয়েছে' : 'Restaurant status updated');
  };

  const setRestaurantCommission = (restaurantId: string, commissionRate: number) => {
    const clamped = Math.max(0, Math.min(35, commissionRate));
    setState((s) => ({
      ...s,
      restaurants: s.restaurants.map((r) =>
        r.id === restaurantId ? { ...r, commissionRate: clamped } : r
      ),
    }));
  };

  const toggleRestaurantFeatured = (restaurantId: string) => {
    setState((s) => ({
      ...s,
      restaurants: s.restaurants.map((r) =>
        r.id === restaurantId ? { ...r, featured: !r.featured } : r
      ),
    }));
  };

  const setPartnerStatus = (partnerId: string, status: DeliveryPartner['status']) => {
    setState((s) => ({
      ...s,
      deliveryPartners: s.deliveryPartners.map((d) =>
        d.id === partnerId ? { ...d, status, isOnline: status === 'approved' ? d.isOnline : false } : d
      ),
    }));
  };

  const toggleCustomerBlock = (customerId: string) => {
    setState((s) => ({
      ...s,
      customersList: s.customersList.map((c) =>
        c.id === customerId ? { ...c, isBlocked: !c.isBlocked } : c
      ),
      customer:
        s.customer.id === customerId ? { ...s.customer, isBlocked: !s.customer.isBlocked } : s.customer,
    }));
  };

  const processWithdrawal = (withdrawalId: string, status: 'paid' | 'rejected') => {
    setState((s) => {
      const target = s.withdrawals.find((w) => w.id === withdrawalId);
      if (!target || target.status !== 'pending') return s;
      return {
        ...s,
        withdrawals: s.withdrawals.map((w) => (w.id === withdrawalId ? { ...w, status } : w)),
        deliveryPartners:
          status === 'rejected'
            ? s.deliveryPartners.map((d) =>
                d.id === target.partnerId
                  ? { ...d, pendingPayout: d.pendingPayout + target.amount }
                  : d
              )
            : s.deliveryPartners,
      };
    });
    showToast(
      state.language === 'bn'
        ? status === 'paid'
          ? 'পেমেন্ট সম্পন্ন হিসেবে চিহ্নিত'
          : 'অনুরোধ বাতিল ও ব্যালেন্স ফেরত হয়েছে'
        : status === 'paid'
        ? 'Marked as paid'
        : 'Rejected and refunded'
    );
  };

  const addCoupon = (coupon: Omit<Coupon, 'id'>) => {
    setState((s) => ({
      ...s,
      coupons: [{ ...coupon, id: `cp-${Date.now()}`, code: coupon.code.toUpperCase() }, ...s.coupons],
    }));
    showToast(state.language === 'bn' ? 'নতুন কুপন চালু হয়েছে' : 'Coupon created');
  };

  const toggleCoupon = (couponId: string) => {
    setState((s) => ({
      ...s,
      coupons: s.coupons.map((c) => (c.id === couponId ? { ...c, active: !c.active } : c)),
    }));
  };

  const toggleBanner = (bannerId: string) => {
    setState((s) => ({
      ...s,
      banners: s.banners.map((b) => (b.id === bannerId ? { ...b, active: !b.active } : b)),
    }));
  };

  return {
    state,
    toast,
    showToast,
    setRole,
    setLanguage,
    setLocation,
    setActiveRestaurantId,
    setActiveDeliveryPartnerId,
    resetDemoData,
    addToCart,
    updateCartQty,
    removeFromCart,
    clearCart,
    reorder,
    getCartBreakdown,
    placeOrder,
    updateOrderStatus,
    toggleFavoriteRestaurant,
    toggleFavoriteFood,
    addReview,
    updateCustomerProfile,
    addAddress,
    setDefaultAddress,
    deleteAddress,
    topUpWallet,
    submitComplaint,
    requestRefund,
    approveRefund,
    resolveComplaint,
    addFoodItem,
    updateFoodItem,
    deleteFoodItem,
    registerRestaurant,
    togglePartnerOnline,
    requestWithdrawal,
    registerDeliveryPartner,
    setRestaurantStatus,
    setRestaurantCommission,
    toggleRestaurantFeatured,
    setPartnerStatus,
    toggleCustomerBlock,
    processWithdrawal,
    addCoupon,
    toggleCoupon,
    toggleBanner,
  };
}

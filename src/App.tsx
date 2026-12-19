import { useState } from 'react';
import { Header } from './components/Header';
import { CustomerView } from './components/CustomerView';
import { RestaurantView } from './components/RestaurantView';
import { DeliveryView } from './components/DeliveryView';
import { AdminView } from './components/AdminView';
import { CartDrawer } from './components/CartDrawer';
import { useAppStore } from './store/useAppStore';
import { CustomerTab, Role } from './types';
import { t } from './utils/i18n';

const MOBILE_ROLES: { id: Role; labelBn: string; labelEn: string }[] = [
  { id: 'customer', labelBn: 'কাস্টমার', labelEn: 'Customer' },
  { id: 'restaurant', labelBn: 'রেস্টুরেন্ট', labelEn: 'Restaurant' },
  { id: 'delivery', labelBn: 'ডেলিভারি', labelEn: 'Delivery' },
  { id: 'admin', labelBn: 'অ্যাডমিন', labelEn: 'Admin' },
];

export default function App() {
  const store = useAppStore();
  const { state, toast } = store;
  const lang = state.language;

  const [customerTab, setCustomerTab] = useState<CustomerTab>('home');
  const [cartOpen, setCartOpen] = useState(false);
  const [couponCode, setCouponCode] = useState('');
  const [useWallet, setUseWallet] = useState(false);

  const breakdown = store.getCartBreakdown(couponCode, useWallet);

  const handleToggleLanguage = () => {
    store.setLanguage(lang === 'bn' ? 'en' : 'bn');
  };

  return (
    <div className="min-h-screen bg-white text-[#111827] flex flex-col">
      <Header
        role={state.role}
        lang={lang}
        cartCount={breakdown.itemCount}
        onRoleChange={(r) => store.setRole(r)}
        onOpenCart={() => setCartOpen(true)}
        onToggleLanguage={handleToggleLanguage}
      />

      {/* Mobile-only compact role switcher */}
      <div className="md:hidden border-b border-stone-200 bg-[#f8f7f5]">
        <div className="px-3 py-1.5 flex items-center gap-1.5 overflow-x-auto no-scrollbar">
          {MOBILE_ROLES.map((r) => (
            <button
              key={r.id}
              type="button"
              onClick={() => store.setRole(r.id)}
              className={`px-3 py-1.5 rounded-md text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer ${
                state.role === r.id
                  ? 'bg-[#111827] text-white'
                  : 'text-stone-600 hover:bg-stone-200/70'
              }`}
            >
              {lang === 'bn' ? r.labelBn : r.labelEn}
            </button>
          ))}
        </div>
      </div>

      <main className="flex-1">
        {state.role === 'customer' && (
          <CustomerView
            state={state}
            activeTab={customerTab}
            onTabChange={setCustomerTab}
            onLocationChange={store.setLocation}
            onAddToCart={store.addToCart}
            onUpdateCartQty={store.updateCartQty}
            onApplyCoupon={(code) => {
              setCouponCode(code);
              store.showToast(
                lang === 'bn' ? `কুপন ${code} কার্টে যুক্ত হয়েছে` : `Coupon ${code} ready in cart`
              );
            }}
            onOpenCart={() => setCartOpen(true)}
            onToggleFavoriteRestaurant={store.toggleFavoriteRestaurant}
            onToggleFavoriteFood={store.toggleFavoriteFood}
            onAddReview={store.addReview}
            onCancelOrder={(orderId) => store.updateOrderStatus(orderId, 'cancelled')}
            onReorder={store.reorder}
            onRequestRefund={store.requestRefund}
            onSubmitComplaint={store.submitComplaint}
            onUpdateProfile={store.updateCustomerProfile}
            onAddAddress={store.addAddress}
            onSetDefaultAddress={store.setDefaultAddress}
            onDeleteAddress={store.deleteAddress}
            onTopUpWallet={store.topUpWallet}
            onToggleLanguage={handleToggleLanguage}
            onSwitchToRole={store.setRole}
          />
        )}

        {state.role === 'restaurant' && (
          <RestaurantView
            state={state}
            onSelectRestaurant={store.setActiveRestaurantId}
            onUpdateOrderStatus={(orderId, status) => store.updateOrderStatus(orderId, status)}
            onAddFood={store.addFoodItem}
            onUpdateFood={store.updateFoodItem}
            onDeleteFood={store.deleteFoodItem}
            onRegisterRestaurant={store.registerRestaurant}
          />
        )}

        {state.role === 'delivery' && (
          <DeliveryView
            state={state}
            onSelectPartner={store.setActiveDeliveryPartnerId}
            onToggleOnline={store.togglePartnerOnline}
            onUpdateOrderStatus={store.updateOrderStatus}
            onRequestWithdrawal={store.requestWithdrawal}
            onRegisterPartner={store.registerDeliveryPartner}
          />
        )}

        {state.role === 'admin' && (
          <AdminView
            state={state}
            onSetRestaurantStatus={store.setRestaurantStatus}
            onSetRestaurantCommission={store.setRestaurantCommission}
            onToggleRestaurantFeatured={store.toggleRestaurantFeatured}
            onSetPartnerStatus={store.setPartnerStatus}
            onAssignPartner={store.updateOrderStatus}
            onApproveRefund={store.approveRefund}
            onToggleCustomerBlock={store.toggleCustomerBlock}
            onResolveComplaint={store.resolveComplaint}
            onProcessWithdrawal={store.processWithdrawal}
            onAddCoupon={store.addCoupon}
            onToggleCoupon={store.toggleCoupon}
            onToggleBanner={store.toggleBanner}
            onResetDemoData={store.resetDemoData}
          />
        )}
      </main>

      {/* Quiet minimal footer */}
      <footer className="border-t border-stone-200 bg-white pb-20 md:pb-0">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-stone-500">
          <p>
            © 2026 {t(lang, 'স্বাদবেলা ফুড ডেলিভারি', 'SwadBela Food Delivery')}
          </p>
          <div className="flex flex-wrap items-center gap-5">
            {MOBILE_ROLES.map((r) => (
              <button
                key={r.id}
                type="button"
                onClick={() => store.setRole(r.id)}
                className="hover:text-[#111827] transition-colors cursor-pointer"
              >
                {lang === 'bn' ? r.labelBn : r.labelEn}
              </button>
            ))}
          </div>
        </div>
      </footer>

      <CartDrawer
        open={cartOpen}
        lang={lang}
        customer={state.customer}
        coupons={state.coupons}
        breakdown={breakdown}
        couponCode={couponCode}
        useWallet={useWallet}
        onCouponChange={setCouponCode}
        onToggleWallet={setUseWallet}
        onClose={() => setCartOpen(false)}
        onUpdateQty={store.updateCartQty}
        onRemoveItem={store.removeFromCart}
        onPlaceOrder={(input) => {
          const order = store.placeOrder(input);
          if (order) {
            setCouponCode('');
            setUseWallet(false);
            store.setRole('customer');
            setCustomerTab('orders');
          }
        }}
      />

      {/* Toast Notification */}
      {toast && (
        <div
          role="status"
          className={`fixed bottom-20 md:bottom-6 left-1/2 -translate-x-1/2 z-50 px-5 py-2.5 rounded-xl text-sm font-medium text-white shadow-lg transition-all whitespace-nowrap ${
            toast.tone === 'error'
              ? 'bg-[#dc2626]'
              : toast.tone === 'info'
              ? 'bg-[#111827]'
              : 'bg-[#16a34a]'
          }`}
        >
          {toast.message}
        </div>
      )}
    </div>
  );
}

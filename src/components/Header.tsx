import { ShoppingBag } from 'lucide-react';
import { Language, Role } from '../types';
import { t } from '../utils/i18n';

interface HeaderProps {
  role: Role;
  lang: Language;
  cartCount: number;
  onRoleChange: (role: Role) => void;
  onOpenCart: () => void;
  onToggleLanguage: () => void;
}

const ROLE_LINKS: { id: Role; labelBn: string; labelEn: string }[] = [
  { id: 'customer', labelBn: 'কাস্টমার', labelEn: 'Customer' },
  { id: 'restaurant', labelBn: 'রেস্টুরেন্ট', labelEn: 'Restaurant' },
  { id: 'delivery', labelBn: 'ডেলিভারি', labelEn: 'Delivery' },
  { id: 'admin', labelBn: 'অ্যাডমিন', labelEn: 'Admin' },
];

export function Header({
  role,
  lang,
  cartCount,
  onRoleChange,
  onOpenCart,
  onToggleLanguage,
}: HeaderProps) {
  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-stone-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-14 sm:h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Single wordmark */}
        <button
          type="button"
          onClick={() => onRoleChange('customer')}
          className="text-xl font-bold tracking-tight text-[#ea580c] whitespace-nowrap shrink-0 cursor-pointer"
        >
          {t(lang, 'স্বাদবেলা', 'SwadBela')}
        </button>

        {/* Zone 2: 4 clean single-line navigation links */}
        <nav
          aria-label="Platform panels"
          className="hidden md:flex items-center gap-7 text-sm font-medium text-stone-600"
        >
          {ROLE_LINKS.map((link) => {
            const active = role === link.id;
            return (
              <button
                key={link.id}
                type="button"
                onClick={() => onRoleChange(link.id)}
                className={`relative py-2 whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  active ? 'text-[#111827] font-semibold' : 'hover:text-[#111827]'
                }`}
              >
                {lang === 'bn' ? link.labelBn : link.labelEn}
                {active && (
                  <span className="absolute left-0 right-0 -bottom-[1px] h-[2px] bg-[#ea580c]" />
                )}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: 1 primary action */}
        <div className="flex items-center shrink-0">
          {role === 'customer' ? (
            <button
              type="button"
              onClick={onOpenCart}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#ea580c] hover:bg-[#c2410c] text-white text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <ShoppingBag className="w-4 h-4" />
              <span>{t(lang, 'কার্ট', 'Cart')}</span>
              {cartCount > 0 && (
                <span className="font-mono tabular-nums text-xs bg-white text-[#ea580c] font-semibold px-1.5 py-0.5 rounded">
                  {cartCount}
                </span>
              )}
            </button>
          ) : (
            <button
              type="button"
              onClick={onToggleLanguage}
              className="px-4 py-2 rounded-lg bg-[#111827] hover:bg-stone-800 text-white text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {lang === 'bn' ? 'English' : 'বাংলা'}
            </button>
          )}
        </div>
      </div>
    </header>
  );
}

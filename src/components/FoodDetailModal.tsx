import { useState } from 'react';
import { Clock, Heart, Minus, Plus, Star, X } from 'lucide-react';
import { FoodItem, Language, Restaurant, Review } from '../types';
import { formatINR, t } from '../utils/i18n';
import { FoodImage } from './FoodImage';

interface FoodDetailModalProps {
  food: FoodItem;
  restaurant?: Restaurant;
  reviews: Review[];
  isFavorite: boolean;
  lang: Language;
  onClose: () => void;
  onAddToCart: (foodId: string, qty: number) => void;
  onToggleFavorite: (foodId: string) => void;
  onSubmitReview: (foodId: string, rating: number, comment: string) => void;
}

export function FoodDetailModal({
  food,
  restaurant,
  reviews,
  isFavorite,
  lang,
  onClose,
  onAddToCart,
  onToggleFavorite,
  onSubmitReview,
}: FoodDetailModalProps) {
  const [qty, setQty] = useState(1);
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewComment, setReviewComment] = useState('');

  const effectivePrice = food.discountPrice ?? food.price;
  const foodReviews = reviews.filter((r) => r.foodId === food.id);

  const handleReview = (e: React.FormEvent) => {
    e.preventDefault();
    if (!reviewComment.trim()) return;
    onSubmitReview(food.id, reviewRating, reviewComment);
    setReviewComment('');
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl bg-white rounded-t-2xl sm:rounded-2xl max-h-[90vh] overflow-y-auto shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="relative aspect-[16/10] w-full bg-stone-100">
          <FoodImage
            src={food.imageUrl}
            alt={lang === 'bn' ? food.nameBn : food.nameEn}
            accentTone={food.accentTone}
          />
          <button
            type="button"
            onClick={onClose}
            aria-label={t(lang, 'বন্ধ করুন', 'Close')}
            className="absolute top-3 right-3 w-10 h-10 rounded-full bg-white/95 text-[#111827] flex items-center justify-center shadow-sm hover:bg-white cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
          <button
            type="button"
            onClick={() => onToggleFavorite(food.id)}
            aria-label={t(lang, 'পছন্দের তালিকা', 'Toggle favorite')}
            className="absolute top-3 left-3 w-10 h-10 rounded-full bg-white/95 flex items-center justify-center shadow-sm hover:bg-white cursor-pointer"
          >
            <Heart
              className={`w-5 h-5 ${isFavorite ? 'fill-[#dc2626] text-[#dc2626]' : 'text-stone-700'}`}
            />
          </button>
        </div>

        <div className="p-5 sm:p-6 space-y-6">
          {/* Header details */}
          <div className="space-y-2">
            <div className="flex items-center gap-2 text-xs text-stone-500">
              <span
                className={`inline-block w-2.5 h-2.5 border ${
                  food.isVeg ? 'border-[#16a34a]' : 'border-[#dc2626]'
                } p-[1.5px]`}
              >
                <span
                  className={`block w-full h-full rounded-full ${
                    food.isVeg ? 'bg-[#16a34a]' : 'bg-[#dc2626]'
                  }`}
                />
              </span>
              <span>{food.isVeg ? t(lang, 'নিরামিষ (Veg)', 'Veg') : t(lang, 'আমিষ (Non-Veg)', 'Non-Veg')}</span>
              <span aria-hidden="true">·</span>
              <span>{restaurant ? (lang === 'bn' ? restaurant.nameBn : restaurant.nameEn) : ''}</span>
              <span aria-hidden="true">·</span>
              <span className={food.available ? 'text-[#16a34a] font-medium' : 'text-[#dc2626] font-medium'}>
                {food.available ? t(lang, 'উপলব্ধ', 'Available') : t(lang, 'স্টক শেষ', 'Unavailable')}
              </span>
            </div>

            <h2 className="text-2xl font-bold text-[#111827] text-balance">
              {lang === 'bn' ? food.nameBn : food.nameEn}
            </h2>

            <p className="text-sm text-stone-600 leading-relaxed">
              {lang === 'bn' ? food.descriptionBn : food.descriptionEn}
            </p>

            <div className="flex flex-wrap items-center gap-4 pt-1 text-sm text-stone-600 tabular-nums">
              <span className="inline-flex items-center gap-1 font-medium text-[#111827]">
                <Star className="w-4 h-4 fill-[#ea580c] text-[#ea580c]" />
                {food.rating} ({food.reviewCount})
              </span>
              <span aria-hidden="true">·</span>
              <span className="inline-flex items-center gap-1">
                <Clock className="w-4 h-4 text-stone-500" />
                {food.prepTimeMins} {t(lang, 'মিনিট', 'min')}
              </span>
              <span aria-hidden="true">·</span>
              <span>{food.portion}</span>
            </div>
          </div>

          {/* Purchase bar */}
          <div className="flex flex-wrap items-center justify-between gap-4 py-4 border-y border-stone-200">
            <div className="flex items-baseline gap-2 tabular-nums">
              <span className="text-2xl font-bold text-[#111827]">{formatINR(effectivePrice)}</span>
              {food.discountPrice && (
                <span className="text-sm text-stone-400 line-through">{formatINR(food.price)}</span>
              )}
            </div>

            <div className="flex items-center gap-3">
              <div className="flex items-center border border-stone-300 rounded-lg overflow-hidden">
                <button
                  type="button"
                  onClick={() => setQty((q) => Math.max(1, q - 1))}
                  className="w-10 h-10 flex items-center justify-center hover:bg-stone-100 text-[#111827] cursor-pointer"
                  aria-label="Decrease quantity"
                >
                  <Minus className="w-4 h-4" />
                </button>
                <span className="w-10 text-center text-sm font-semibold tabular-nums">{qty}</span>
                <button
                  type="button"
                  onClick={() => setQty((q) => q + 1)}
                  className="w-10 h-10 flex items-center justify-center hover:bg-stone-100 text-[#111827] cursor-pointer"
                  aria-label="Increase quantity"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>

              <button
                type="button"
                disabled={!food.available}
                onClick={() => {
                  onAddToCart(food.id, qty);
                  onClose();
                }}
                className="px-6 py-2.5 rounded-lg bg-[#ea580c] hover:bg-[#c2410c] disabled:bg-stone-300 text-white text-sm font-semibold transition-colors whitespace-nowrap cursor-pointer"
              >
                {food.available
                  ? `${t(lang, 'কার্টে যোগ করুন', 'Add to Cart')} · ${formatINR(effectivePrice * qty)}`
                  : t(lang, 'বর্তমানে নেই', 'Unavailable')}
              </button>
            </div>
          </div>

          {/* Reviews section */}
          <div className="space-y-4">
            <h3 className="text-base font-semibold text-[#111827]">
              {t(lang, `গ্রাহকদের রিভিউ (${foodReviews.length})`, `Customer Reviews (${foodReviews.length})`)}
            </h3>

            {foodReviews.length === 0 ? (
              <p className="text-sm text-stone-500">
                {t(lang, 'এখনও কোনো রিভিউ নেই। প্রথম রিভিউটি আপনিই দিন!', 'No reviews yet. Be the first to review!')}
              </p>
            ) : (
              <div className="divide-y divide-stone-100">
                {foodReviews.map((rev) => (
                  <div key={rev.id} className="py-3 space-y-1">
                    <div className="flex items-center justify-between text-xs text-stone-500">
                      <span className="font-semibold text-[#111827]">{rev.customerName}</span>
                      <span className="tabular-nums">
                        {rev.rating}.0 ★ · {rev.createdAt}
                      </span>
                    </div>
                    <p className="text-sm text-stone-700">{rev.comment}</p>
                  </div>
                ))}
              </div>
            )}

            <form onSubmit={handleReview} className="pt-2 space-y-3 border-t border-stone-100">
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium text-[#111827]">
                  {t(lang, 'আপনার মতামত লিখুন', 'Write a review')}
                </span>
                <div className="flex items-center gap-1">
                  {[1, 2, 3, 4, 5].map((n) => (
                    <button
                      key={n}
                      type="button"
                      onClick={() => setReviewRating(n)}
                      className="p-1 cursor-pointer"
                      aria-label={`Rate ${n} stars`}
                    >
                      <Star
                        className={`w-4 h-4 ${
                          n <= reviewRating ? 'fill-[#ea580c] text-[#ea580c]' : 'text-stone-300'
                        }`}
                      />
                    </button>
                  ))}
                </div>
              </div>
              <textarea
                value={reviewComment}
                onChange={(e) => setReviewComment(e.target.value)}
                rows={2}
                placeholder={t(lang, 'খাবারের স্বাদ ও গুণমান কেমন ছিল?', 'How was the taste and quality?')}
                className="w-full px-3 py-2 text-sm border border-stone-300 rounded-lg focus:border-[#ea580c]"
              />
              <button
                type="submit"
                className="px-4 py-2 rounded-lg bg-[#16a34a] hover:bg-[#15803d] text-white text-sm font-medium cursor-pointer"
              >
                {t(lang, 'রিভিউ জমা দিন', 'Post Review')}
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}

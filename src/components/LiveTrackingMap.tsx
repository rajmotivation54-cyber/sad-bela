import { Bike, Home, Store } from 'lucide-react';
import { Language, OrderStatus } from '../types';
import { t } from '../utils/i18n';

interface LiveTrackingMapProps {
  restaurantName: string;
  customerAddress: string;
  status: OrderStatus;
  lang: Language;
  startX?: number;
  startY?: number;
  endX?: number;
  endY?: number;
}

function getProgressForStatus(status: OrderStatus): number {
  switch (status) {
    case 'placed':
      return 0;
    case 'accepted':
      return 0.05;
    case 'preparing':
      return 0.1;
    case 'ready':
      return 0.15;
    case 'assigned':
      return 0.22;
    case 'picked_up':
      return 0.42;
    case 'on_the_way':
      return 0.72;
    case 'delivered':
      return 1;
    case 'cancelled':
      return 0;
  }
}

export function LiveTrackingMap({
  restaurantName,
  customerAddress,
  status,
  lang,
  startX = 18,
  startY = 64,
  endX = 82,
  endY = 30,
}: LiveTrackingMapProps) {
  const progress = getProgressForStatus(status);
  const ctrlX = (startX + endX) / 2;
  const ctrlY = Math.min(startY, endY) - 18;

  // Quadratic bezier interpolation for rider position
  const inv = 1 - progress;
  const riderX = inv * inv * startX + 2 * inv * progress * ctrlX + progress * progress * endX;
  const riderY = inv * inv * startY + 2 * inv * progress * ctrlY + progress * progress * endY;

  const etaMins =
    status === 'delivered'
      ? 0
      : status === 'on_the_way'
      ? 8
      : status === 'picked_up'
      ? 14
      : status === 'assigned'
      ? 18
      : status === 'ready'
      ? 22
      : 28;

  return (
    <div className="relative w-full aspect-[16/8] min-h-[200px] bg-[#f8f7f5] rounded-xl border border-stone-200 overflow-hidden">
      {/* Subtle architectural city street grid */}
      <svg viewBox="0 0 100 56" className="w-full h-full" preserveAspectRatio="xMidYMid slice">
        <defs>
          <pattern id="cityGrid" width="12" height="12" patternUnits="userSpaceOnUse">
            <path d="M 12 0 L 0 0 0 12" fill="none" stroke="#e7e5e4" strokeWidth="0.4" />
          </pattern>
        </defs>
        <rect width="100" height="56" fill="#f8f7f5" />
        <rect width="100" height="56" fill="url(#cityGrid)" />

        {/* City blocks */}
        <rect x="6" y="8" width="16" height="10" rx="1.5" fill="#efede9" />
        <rect x="28" y="6" width="18" height="12" rx="1.5" fill="#efede9" />
        <rect x="52" y="10" width="16" height="11" rx="1.5" fill="#efede9" />
        <rect x="74" y="6" width="19" height="10" rx="1.5" fill="#efede9" />
        <rect x="10" y="28" width="15" height="14" rx="1.5" fill="#efede9" />
        <rect x="34" y="32" width="22" height="12" rx="1.5" fill="#efede9" />
        <rect x="64" y="34" width="20" height="14" rx="1.5" fill="#efede9" />

        {/* Main arterial roads */}
        <path d="M 0 24 L 100 24" stroke="#ffffff" strokeWidth="2.8" />
        <path d="M 0 44 L 100 44" stroke="#ffffff" strokeWidth="2.2" />
        <path d="M 48 0 L 48 56" stroke="#ffffff" strokeWidth="2.4" />

        {/* Planned delivery route dashed */}
        <path
          d={`M ${startX} ${startY * 0.56} Q ${ctrlX} ${Math.max(4, ctrlY * 0.56)} ${endX} ${endY * 0.56}`}
          fill="none"
          stroke="#d6d3d1"
          strokeWidth="1.2"
          strokeDasharray="2 2"
        />

        {/* Completed route highlight */}
        <path
          d={`M ${startX} ${startY * 0.56} Q ${ctrlX} ${Math.max(4, ctrlY * 0.56)} ${endX} ${endY * 0.56}`}
          fill="none"
          stroke="#ea580c"
          strokeWidth="1.4"
          strokeDasharray="100"
          strokeDashoffset={100 - progress * 100}
          style={{ transition: 'stroke-dashoffset 600ms cubic-bezier(0.16, 1, 0.3, 1)' }}
        />
      </svg>

      {/* Restaurant pin */}
      <div
        className="absolute -translate-x-1/2 -translate-y-1/2 flex flex-col items-center pointer-events-none"
        style={{ left: `${startX}%`, top: `${startY}%` }}
      >
        <div className="w-8 h-8 rounded-full bg-white border border-stone-300 shadow-sm flex items-center justify-center text-[#111827]">
          <Store className="w-4 h-4" />
        </div>
        <span className="mt-1 px-1.5 py-0.5 rounded bg-white/95 text-[11px] font-medium text-stone-800 whitespace-nowrap max-w-[120px] truncate border border-stone-200">
          {restaurantName}
        </span>
      </div>

      {/* Customer pin */}
      <div
        className="absolute -translate-x-1/2 -translate-y-1/2 flex flex-col items-center pointer-events-none"
        style={{ left: `${endX}%`, top: `${endY}%` }}
      >
        <div className="w-8 h-8 rounded-full bg-[#16a34a] shadow-sm flex items-center justify-center text-white">
          <Home className="w-4 h-4" />
        </div>
        <span className="mt-1 px-1.5 py-0.5 rounded bg-white/95 text-[11px] font-medium text-stone-800 whitespace-nowrap max-w-[120px] truncate border border-stone-200">
          {t(lang, 'গ্রাহকের ঠিকানা', 'Customer')}
        </span>
      </div>

      {/* Animated Rider pin */}
      {status !== 'cancelled' && progress > 0 && (
        <div
          className="absolute -translate-x-1/2 -translate-y-1/2 transition-all duration-700 ease-out pointer-events-none"
          style={{ left: `${riderX}%`, top: `${riderY}%` }}
        >
          <div className="w-9 h-9 rounded-full bg-[#ea580c] text-white shadow-md flex items-center justify-center ring-4 ring-orange-200/70">
            <Bike className="w-4.5 h-4.5" />
          </div>
        </div>
      )}

      {/* Clean corner info bar */}
      <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between gap-3 bg-white/95 backdrop-blur-sm px-3.5 py-2 rounded-lg border border-stone-200 text-xs">
        <span className="text-stone-600 truncate">{customerAddress}</span>
        <span className="font-semibold text-[#111827] whitespace-nowrap shrink-0 tabular-nums">
          {status === 'delivered'
            ? t(lang, 'পৌঁছে গেছে', 'Delivered')
            : status === 'cancelled'
            ? t(lang, 'বাতিল হয়েছে', 'Cancelled')
            : t(lang, `আনুমানিক ${etaMins} মিনিট`, `ETA ${etaMins} min`)}
        </span>
      </div>
    </div>
  );
}

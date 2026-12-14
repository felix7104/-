import { useEffect } from 'react';
import { Bookmark, ExternalLink, Phone, X, Check } from 'lucide-react';
import { OFFICE_INFO, PropertyListing } from '../data/jamsilData';
import { ResilientImage } from './ResilientImage';

interface PropertyDetailModalProps {
  listing: PropertyListing | null;
  isSaved: boolean;
  onToggleSave: (id: string) => void;
  onClose: () => void;
  onInquire: (listing: PropertyListing) => void;
}

export function PropertyDetailModal({
  listing,
  isSaved,
  onToggleSave,
  onClose,
  onInquire,
}: PropertyDetailModalProps) {
  useEffect(() => {
    if (!listing) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [listing, onClose]);

  if (!listing) return null;

  const isNonApartment =
    listing.complexId === '오피스텔' ||
    listing.complexId === '상가' ||
    listing.complexId === '빌라';

  const specRows = [
    {
      label: isNonApartment ? '매물 구분 / 건물명' : '소재 단지',
      value: listing.propertyName
        ? `${listing.complexName} · ${listing.propertyName}${listing.locationDong ? ` (${listing.locationDong})` : ''}`
        : listing.complexName,
    },
    { label: '거래 유형', value: listing.dealType },
    {
      label: isNonApartment ? '계약 / 전용 면적' : '면적 (공급 / 전용)',
      value: listing.supplyAreaSqm
        ? `${listing.supplyAreaSqm}㎡(${listing.supplyAreaPyeong}평형) / 전용 약 ${listing.exclusiveAreaSqm}㎡`
        : `${listing.supplyAreaPyeong}평형 / 전용 ${listing.exclusiveAreaSqm}㎡`,
    },
    {
      label: listing.dongLabel ? '해당 동 / 층' : '해당 층 / 총 층',
      value: listing.dongLabel ? `${listing.dongLabel} · ${listing.floorText}` : listing.floorText,
    },
    { label: '방향 / 구조', value: `${listing.direction} · ${listing.roomsText}` },
    { label: '입주 가능일', value: listing.moveInDate },
    { label: '관리비 기준', value: listing.maintenanceFee },
    { label: '매물 번호', value: `${listing.id} (${listing.registeredDate})` },
  ];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="property-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-forest-950/60 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="bg-beige-50 border border-beige-300 rounded-lg max-w-3xl w-full max-h-[90vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Modal Header */}
        <div className="sticky top-0 z-10 bg-beige-50/95 backdrop-blur-sm border-b border-beige-300 px-6 py-4 flex items-center justify-between gap-4">
          <div className="text-xs font-medium text-forest-700 truncate">
            <span>{listing.complexName}</span>
            <span className="mx-2 text-beige-400" aria-hidden="true">
              ·
            </span>
            <span className="text-forest-900 font-semibold">{listing.dealType}</span>
            <span className="mx-2 text-beige-400" aria-hidden="true">
              ·
            </span>
            <span className="tabular-nums text-ink-500">{listing.id}</span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => onToggleSave(listing.id)}
              aria-label={isSaved ? '관심 매물 해제' : '관심 매물 저장'}
              aria-pressed={isSaved}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md border transition-colors cursor-pointer ${
                isSaved
                  ? 'bg-forest-800 border-forest-800 text-beige-50'
                  : 'bg-beige-100 border-beige-300 text-forest-900 hover:border-forest-700'
              }`}
            >
              <Bookmark className="w-3.5 h-3.5" fill={isSaved ? 'currentColor' : 'none'} />
              <span>{isSaved ? '저장됨' : '관심 담기'}</span>
            </button>

            <button
              type="button"
              onClick={onClose}
              aria-label="상세 창 닫기"
              className="w-9 h-9 rounded-md inline-flex items-center justify-center text-ink-700 hover:bg-beige-200 hover:text-forest-950 transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Modal Content */}
        <div className="p-6 sm:p-8 space-y-8">
          {/* Image */}
          <div className="aspect-[16/9] rounded-md overflow-hidden bg-beige-200">
            <ResilientImage
              src={listing.image}
              alt={listing.imageAlt}
              fallbackTitle={listing.complexName}
              className="w-full h-full object-cover"
            />
          </div>

          {/* Price & Title */}
          <div>
            <p className="font-editorial text-3xl font-bold text-forest-950 tabular-nums tracking-tight">
              {listing.priceText}
            </p>
            <h3
              id="property-modal-title"
              className="mt-2 font-editorial text-xl sm:text-2xl font-semibold text-ink-900 leading-snug"
            >
              {listing.title}
            </h3>
            <p className="mt-3 text-[15px] text-ink-700 leading-relaxed">
              {listing.summary}
            </p>
          </div>

          {/* Specs Grid */}
          <div>
            <h4 className="text-sm font-semibold text-forest-900 mb-3">매물 기본 정보</h4>
            <dl className="grid grid-cols-1 sm:grid-cols-2 border-t border-beige-300">
              {specRows.map((row) => (
                <div
                  key={row.label}
                  className="py-3 pr-4 border-b border-beige-300/80 flex items-baseline justify-between gap-4"
                >
                  <dt className="text-xs text-ink-500 shrink-0">{row.label}</dt>
                  <dd className="text-sm font-medium text-ink-900 text-right tabular-nums">
                    {row.value}
                  </dd>
                </div>
              ))}
            </dl>
          </div>

          {/* Key Features */}
          <div>
            <h4 className="text-sm font-semibold text-forest-900 mb-3">주요 특징</h4>
            <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {listing.features.map((feature) => (
                <li
                  key={feature}
                  className="flex items-center gap-2 text-sm text-ink-700"
                >
                  <Check className="w-4 h-4 text-forest-700 shrink-0" />
                  <span>{feature}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* Broker Note */}
          <div className="bg-beige-100 border border-beige-300 rounded-md p-5">
            <p className="text-xs font-medium text-forest-700 mb-1.5">
              {OFFICE_INFO.brandName} · 대표 {OFFICE_INFO.ceo} 현장 코멘트
            </p>
            <p className="text-sm text-ink-900 leading-relaxed">
              {listing.brokerComment}
            </p>
          </div>

          {/* Actions */}
          <div className="pt-2 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
              <a
                href={OFFICE_INFO.telHref}
                className="inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-medium text-forest-900 bg-beige-100 hover:bg-beige-200 border border-beige-300 rounded-md transition-colors tabular-nums"
              >
                <Phone className="w-4 h-4 text-forest-700" />
                <span>전화 문의 {OFFICE_INFO.tel}</span>
              </a>

              {listing.externalDetailUrl && (
                <a
                  href={listing.externalDetailUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-1.5 px-4 py-3 text-sm font-medium text-forest-800 bg-beige-50 hover:bg-beige-200 border border-beige-300 rounded-md transition-colors"
                >
                  <span>원문 보기</span>
                  <ExternalLink className="w-3.5 h-3.5 text-forest-700" />
                </a>
              )}
            </div>

            <button
              type="button"
              onClick={() => onInquire(listing)}
              className="inline-flex items-center justify-center px-6 py-3 text-sm font-medium text-beige-50 bg-forest-800 hover:bg-forest-900 rounded-md transition-colors cursor-pointer"
            >
              이 매물로 간편 상담 신청
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

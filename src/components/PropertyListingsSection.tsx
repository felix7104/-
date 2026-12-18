import { FormEvent, useEffect, useMemo, useState } from 'react';
import {
  Bookmark,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  RefreshCw,
  RotateCcw,
  Search,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import { COMPLEXES, ComplexId, DealType, PropertyListing } from '../data/jamsilData';

const NEONET_LIST_BASE_URL =
  'https://smart0011.neonet.co.kr/novo-agency-home/view/offerings/OfferingsList.neo';

function getNeonetOriginUrl(
  dealType: DealType | '전체',
  selectedComplex: ComplexId | '전체'
): string {
  const offerGbn =
    dealType === '전세'
      ? 'L'
      : dealType === '월세'
        ? 'M'
        : selectedComplex === '오피스텔'
          ? 'L'
          : 'P';
  const offeringsGbn = selectedComplex === '오피스텔' ? 'OP' : 'AT';
  return `${NEONET_LIST_BASE_URL}?select_menu=A&offer_gbn=${offerGbn}&offerings_gbn=${offeringsGbn}&agency_cd=0891468&page=1`;
}

function extractDongNumber(dongLabel?: string): number {
  if (!dongLabel) return Number.MAX_SAFE_INTEGER;
  const digits = dongLabel.replace(/\D/g, '');
  return digits ? Number(digits) : Number.MAX_SAFE_INTEGER;
}

function matchesListingQuery(item: PropertyListing, rawQuery: string): boolean {
  const trimmed = rawQuery.trim().toLowerCase();
  if (!trimmed) return true;

  const tokens = trimmed
    .split(/[\s,]+/)
    .map((t) => t.trim())
    .filter(Boolean);

  if (tokens.length === 0) return true;

  const dongDigits = item.dongLabel ? item.dongLabel.replace(/\D/g, '') : '';
  const floorSearch = item.floorText.includes('고/')
    ? `${item.floorText} 고층`
    : item.floorText.includes('중/')
      ? `${item.floorText} 중층`
      : item.floorText.includes('저/')
        ? `${item.floorText} 저층`
        : item.floorText;

  const searchable = [
    item.complexId,
    item.complexName,
    item.dealType,
    item.title,
    item.summary,
    item.priceText,
    `${item.supplyAreaPyeong}평`,
    `${item.supplyAreaPyeong}평형`,
    String(item.supplyAreaPyeong),
    item.supplyAreaSqm ? `${item.supplyAreaSqm}㎡` : '',
    item.supplyAreaSqm ? String(item.supplyAreaSqm) : '',
    `${item.exclusiveAreaSqm}㎡`,
    String(Math.floor(item.exclusiveAreaSqm)),
    item.dongLabel ?? '',
    dongDigits,
    item.propertyName ?? '',
    item.locationDong ?? '',
    floorSearch,
    item.direction,
    item.moveInDate,
    item.id,
    item.isToday ? '오늘 당일 당일등록 최신' : '',
    item.isFeatured ? '추천 급매' : '',
    item.features.join(' '),
  ]
    .join(' ')
    .toLowerCase();

  return tokens.every((token) => {
    const normalized = token.replace(/평형$/, '평');
    return searchable.includes(token) || searchable.includes(normalized);
  });
}

interface PropertyListingsSectionProps {
  listings: PropertyListing[];
  neonetLoading: boolean;
  neonetSyncedAt: string;
  neonetSyncNotice?: string | null;
  neonetSyncError?: string | null;
  onSyncCheck: () => void;
  onManualSync: () => void;
  selectedComplex: ComplexId | '전체';
  onSelectComplex: (complex: ComplexId | '전체') => void;
  selectedDealType: DealType | '전체';
  onSelectDealType: (dealType: DealType | '전체') => void;
  savedIds: string[];
  onToggleSave: (id: string) => void;
  onOpenDetail: (listing: PropertyListing) => void;
  onInquireListing: (listing: PropertyListing) => void;
}

const DEAL_TABS: Array<DealType | '전체'> = ['전체', '매매', '전세', '월세', '재건축'];

const COMPLEX_ORDER: ComplexId[] = [
  '3단지',
  '1단지',
  '2단지',
  '4단지',
  '5단지',
  '그외 아파트',
  '오피스텔',
  '상가',
  '빌라',
];

const EXTRA_CATEGORY_META: Partial<
  Record<ComplexId, { orderLabel: string; name: string; households: string }>
> = {
  '그외 아파트': { orderLabel: '06', name: '그외 아파트', households: '' },
  오피스텔: { orderLabel: '07', name: '오피스텔', households: '' },
  상가: { orderLabel: '08', name: '상가', households: '' },
  빌라: { orderLabel: '09', name: '빌라', households: '' },
};

const COMPLEX_OPTIONS: { id: ComplexId | '전체'; label: string }[] = [
  { id: '전체', label: '전체 매물' },
  { id: '3단지', label: '3단지 트리지움' },
  { id: '1단지', label: '1단지 엘스' },
  { id: '2단지', label: '2단지 리센츠' },
  { id: '4단지', label: '4단지 레이크팰리스' },
  { id: '5단지', label: '5단지 주공5단지' },
  { id: '그외 아파트', label: '그외 아파트' },
  { id: '오피스텔', label: '오피스텔' },
  { id: '상가', label: '상가' },
  { id: '빌라', label: '빌라' },
];

type SortOption =
  | 'recommended'
  | 'latest'
  | 'price-asc'
  | 'price-desc'
  | 'area-desc'
  | 'dong-asc';

const ITEMS_PER_PAGE = 20;

export function PropertyListingsSection({
  listings,
  neonetLoading,
  neonetSyncedAt,
  neonetSyncNotice,
  neonetSyncError,
  onSyncCheck,
  onManualSync,
  selectedComplex,
  onSelectComplex,
  selectedDealType,
  onSelectDealType,
  savedIds,
  onToggleSave,
  onOpenDetail,
  onInquireListing,
}: PropertyListingsSectionProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<SortOption>('recommended');
  const [showSavedOnly, setShowSavedOnly] = useState(false);
  const [groupPages, setGroupPages] = useState<Record<string, number>>({});

  useEffect(() => {
    setGroupPages({});
  }, [selectedComplex, selectedDealType, searchQuery, sortBy, showSavedOnly]);

  // Count per complex/category (under active deal type / search / saved filters, ignoring complex tab)
  const complexCounts = useMemo(() => {
    const counts: Record<ComplexId | '전체', number> = {
      전체: 0,
      '1단지': 0,
      '2단지': 0,
      '3단지': 0,
      '4단지': 0,
      '5단지': 0,
      '그외 아파트': 0,
      오피스텔: 0,
      상가: 0,
      빌라: 0,
    };

    for (const item of listings) {
      if (selectedDealType !== '전체' && item.dealType !== selectedDealType) continue;
      if (showSavedOnly && !savedIds.includes(item.id)) continue;
      if (!matchesListingQuery(item, searchQuery)) continue;
      counts['전체'] += 1;
      if (item.complexId in counts) {
        counts[item.complexId] += 1;
      }
    }
    return counts;
  }, [listings, selectedDealType, searchQuery, showSavedOnly, savedIds]);

  const filteredListings = useMemo(() => {
    const filtered = listings.filter((item) => {
      if (selectedDealType !== '전체' && item.dealType !== selectedDealType) {
        return false;
      }
      if (selectedComplex !== '전체' && item.complexId !== selectedComplex) {
        return false;
      }
      if (showSavedOnly && !savedIds.includes(item.id)) {
        return false;
      }
      if (!matchesListingQuery(item, searchQuery)) {
        return false;
      }
      return true;
    });

    return [...filtered].sort((a, b) => {
      if (sortBy === 'price-asc') return a.priceSortValue - b.priceSortValue;
      if (sortBy === 'price-desc') return b.priceSortValue - a.priceSortValue;
      if (sortBy === 'area-desc') {
        const areaA = a.supplyAreaSqm ?? a.exclusiveAreaSqm;
        const areaB = b.supplyAreaSqm ?? b.exclusiveAreaSqm;
        return areaB - areaA;
      }
      if (sortBy === 'dong-asc') {
        const dongDiff = extractDongNumber(a.dongLabel) - extractDongNumber(b.dongLabel);
        if (dongDiff !== 0) return dongDiff;
        return (b.offeringSeq ?? 0) - (a.offeringSeq ?? 0);
      }
      if (sortBy === 'latest') {
        const seqDiff = (b.offeringSeq ?? 0) - (a.offeringSeq ?? 0);
        if (seqDiff !== 0) return seqDiff;
        return Number(Boolean(b.isToday)) - Number(Boolean(a.isToday));
      }
      // recommended: 부동산뱅크 당일등록 → 추천·급매 → 최신 매물번호순
      const todayDiff = Number(Boolean(b.isToday)) - Number(Boolean(a.isToday));
      if (todayDiff !== 0) return todayDiff;
      const featuredDiff = Number(Boolean(b.isFeatured)) - Number(Boolean(a.isFeatured));
      if (featuredDiff !== 0) return featuredDiff;
      const seqDiff = (b.offeringSeq ?? 0) - (a.offeringSeq ?? 0);
      if (seqDiff !== 0) return seqDiff;
      return 0;
    });
  }, [
    listings,
    selectedComplex,
    selectedDealType,
    searchQuery,
    sortBy,
    showSavedOnly,
    savedIds,
  ]);

  // Group filtered listings by Jamsil complex
  const groupedByComplex = useMemo(() => {
    const groups: Array<{
      complexId: ComplexId;
      complexName: string;
      orderLabel: string;
      households: string;
      items: PropertyListing[];
      dealBreakdown: { 매매: number; 전세: number; 월세: number; 재건축: number };
    }> = [];

    for (const cId of COMPLEX_ORDER) {
      const items = filteredListings.filter((item) => item.complexId === cId);
      if (items.length === 0) continue;
      const meta = COMPLEXES.find((c) => c.id === cId);
      const extraMeta = EXTRA_CATEGORY_META[cId];
      const dealBreakdown = { 매매: 0, 전세: 0, 월세: 0, 재건축: 0 };
      for (const it of items) {
        dealBreakdown[it.dealType] += 1;
      }
      groups.push({
        complexId: cId,
        complexName: meta?.name ?? extraMeta?.name ?? items[0].complexName,
        orderLabel: meta?.orderLabel ?? extraMeta?.orderLabel ?? '',
        households: meta?.households ?? extraMeta?.households ?? '',
        items,
        dealBreakdown,
      });
    }

    return groups;
  }, [filteredListings]);

  const handleResetFilters = () => {
    onSelectComplex('전체');
    onSelectDealType('전체');
    setSearchQuery('');
    setSortBy('recommended');
    setShowSavedOnly(false);
  };

  const handleSearchSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!neonetLoading) {
      onSyncCheck();
    }
  };

  const handleSortChange = (nextSort: SortOption) => {
    setSortBy(nextSort);
    if (!neonetLoading) {
      onSyncCheck();
    }
  };

  const syncedSavedCount = useMemo(
    () => listings.filter((item) => savedIds.includes(item.id)).length,
    [listings, savedIds]
  );

  const handleToggleSavedOnly = () => {
    const nextShowSaved = !showSavedOnly;
    setShowSavedOnly(nextShowSaved);
    if (nextShowSaved) {
      // If active complex/deal filters hide all saved items while synced saved listings exist, show all synced saved listings
      if (syncedSavedCount > 0) {
        const hasVisibleInCurrentFilter = listings.some(
          (item) =>
            savedIds.includes(item.id) &&
            (selectedDealType === '전체' || item.dealType === selectedDealType) &&
            (selectedComplex === '전체' || item.complexId === selectedComplex)
        );
        if (!hasVisibleInCurrentFilter) {
          onSelectComplex('전체');
          onSelectDealType('전체');
        }
      }
      if (!neonetLoading) {
        onSyncCheck();
      }
    }
  };

  const setGroupPage = (complexId: ComplexId, nextPage: number) => {
    setGroupPages((prev) => ({
      ...prev,
      [complexId]: nextPage,
    }));
  };

  const hasActiveFilter =
    selectedComplex !== '전체' ||
    selectedDealType !== '전체' ||
    searchQuery.trim() !== '' ||
    showSavedOnly;

  const neonetOriginUrl = getNeonetOriginUrl(selectedDealType, selectedComplex);

  return (
    <section id="listings" className="py-16 lg:py-24 bg-beige-50 border-b border-beige-300/80">
      <div className="max-w-7xl mx-auto px-6 lg:px-10">
        {/* Section Heading (Preserves Focus Mode typography rules) */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-10">
          <div>
            <p className="text-[28px] font-bold text-forest-700 mb-2">
              홈런 추천 매물 아카이브
            </p>
            <h2 className="font-[Arial] text-[24px] font-semibold text-forest-950 tracking-tight">
              잠실 1~5단지 · 그외 아파트 · 오피스텔 · 상가 · 빌라 매물
            </h2>
          </div>

          <p className="text-[16px] font-bold text-ink-500 max-w-md leading-relaxed">
            부동산뱅크에 등록된 홈런 공인중개사무소 실매물을 단지 및 유형별로 동기화했습니다.
            관심 매물의 상세 조건을 확인하고 바로 상담을 요청하실 수 있습니다.
          </p>
        </div>

        {/* Clean Segmented Filter Controls */}
        <div className="bg-beige-100 border border-beige-300 rounded-lg p-5 sm:p-6 mb-8 space-y-5 text-[16px]">
          {/* Row 1: Deal Type Tabs + Saved Toggle + Live Refresh */}
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-5 border-b border-beige-300/80">
            <div
              className="flex flex-wrap items-center gap-1.5"
              role="tablist"
              aria-label="거래 유형 필터"
            >
              {DEAL_TABS.map((type) => {
                const isActive = selectedDealType === type;
                return (
                  <button
                    key={type}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    onClick={() => onSelectDealType(type)}
                    className={`px-4 py-2 text-[16px] font-bold rounded-md transition-colors duration-150 cursor-pointer whitespace-nowrap shrink-0 ${
                      isActive
                        ? 'bg-forest-800 text-beige-50'
                        : 'bg-beige-50 text-ink-700 border border-beige-300 hover:border-forest-600 hover:text-forest-900'
                    }`}
                  >
                    {type === '전체' ? '전체 거래' : type}
                  </button>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={handleToggleSavedOnly}
                aria-pressed={showSavedOnly}
                className={`inline-flex items-center gap-2 px-3.5 py-2 text-sm font-medium rounded-md border transition-colors duration-150 cursor-pointer whitespace-nowrap shrink-0 ${
                  showSavedOnly
                    ? 'bg-forest-100 border-forest-700 text-forest-900'
                    : 'bg-beige-50 border-beige-300 text-ink-700 hover:border-forest-600'
                }`}
              >
                <Bookmark
                  className="w-4 h-4"
                  fill={showSavedOnly ? 'currentColor' : 'none'}
                />
                <span className="text-[15px] font-bold">관심 매물</span>
                <span className="tabular-nums text-xs opacity-80">({syncedSavedCount})</span>
              </button>

              {hasActiveFilter && (
                <button
                  type="button"
                  onClick={handleResetFilters}
                  className="inline-flex items-center gap-1.5 px-3 py-2 text-sm text-ink-500 hover:text-forest-900 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>초기화</span>
                </button>
              )}
            </div>
          </div>

          {/* Row 2: Complex Selector with Live Counts + Search & Sort */}
          <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-2" aria-label="단지 선택">
              {COMPLEX_OPTIONS.map((option) => {
                const isActive = selectedComplex === option.id;
                const count = complexCounts[option.id];
                return (
                  <button
                    key={option.id}
                    type="button"
                    onClick={() => onSelectComplex(option.id)}
                    className={`px-3.5 py-2 text-[16px] font-bold rounded-md transition-colors duration-150 cursor-pointer whitespace-nowrap shrink-0 ${
                      isActive
                        ? 'bg-forest-100 text-forest-950 border border-forest-700'
                        : 'text-ink-700 hover:bg-beige-200 border border-transparent'
                    }`}
                  >
                    <span>{option.label}</span>
                    <span className="ml-1.5 text-xs text-ink-500 tabular-nums">({count})</span>
                  </button>
                );
              })}
            </div>

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 shrink-0">
              <form
                onSubmit={handleSearchSubmit}
                className="flex items-stretch gap-1.5"
                role="search"
                aria-label="부동산뱅크 매물 동 평형 키워드 검색"
              >
                <div className="relative flex-1 sm:flex-initial">
                  <Search className="w-4 h-4 text-ink-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="동, 평형, 올확장, 남향 검색"
                    aria-label="동 평형 매물 검색"
                    className="w-full sm:w-56 pl-10 pr-8 py-2 text-[16px] font-bold bg-beige-50 border border-beige-300 rounded-md text-ink-900 placeholder:text-ink-500/75 focus:border-forest-700 focus:outline-none"
                  />
                  {searchQuery && (
                    <button
                      type="button"
                      onClick={() => setSearchQuery('')}
                      aria-label="검색어 지우기"
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 p-0.5 text-ink-500 hover:text-forest-900 cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>

                <button
                  type="submit"
                  disabled={neonetLoading}
                  className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 text-[15px] font-bold text-beige-50 bg-forest-800 hover:bg-forest-900 disabled:opacity-60 rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0"
                >
                  <span>{neonetLoading ? '동기화중' : '검색'}</span>
                </button>
              </form>

              <div className="relative flex items-center">
                <SlidersHorizontal className="w-4 h-4 text-ink-500 absolute left-3 pointer-events-none" />
                <select
                  value={sortBy}
                  onChange={(e) => handleSortChange(e.target.value as SortOption)}
                  aria-label="부동산뱅크 매물 정렬 기준"
                  className="w-full sm:w-auto pl-9 pr-8 py-2 text-[16px] font-bold bg-beige-50 border border-beige-300 rounded-md text-ink-900 focus:border-forest-700 focus:outline-none cursor-pointer"
                >
                  <option value="recommended">추천 · 최신순</option>
                  <option value="latest">부동산뱅크 최신등록순</option>
                  <option value="price-asc">가격 낮은순</option>
                  <option value="price-desc">가격 높은순</option>
                  <option value="area-desc">넓은 평형순</option>
                  <option value="dong-asc">동 번호순</option>
                </select>
              </div>
            </div>
          </div>
        </div>

        {/* Summary Count & Source Reference Line */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-6 text-sm text-ink-500">
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
            <span className="font-bold">
              {showSavedOnly ? '동기화 관심 매물 ' : '전체 '}
              <strong className="font-semibold text-forest-900 tabular-nums">
                {filteredListings.length}건
              </strong>
            </span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums font-bold">{groupedByComplex.length}개 분류</span>
            {(neonetSyncedAt || neonetLoading) && (
              <>
                <span aria-hidden="true">·</span>
                <span className="text-[14px] font-bold text-ink-500 tabular-nums">
                  {neonetLoading
                    ? '부동산뱅크 실시간 매물 동기화 중...'
                    : `매일 07·12·16시 자동 동기화 (최근 ${neonetSyncedAt})`}
                </span>
              </>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-3 self-start sm:self-auto">
            <button
              type="button"
              onClick={onManualSync}
              disabled={neonetLoading}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-[14px] font-bold text-forest-900 bg-beige-100 hover:bg-beige-200 border border-beige-300 hover:border-forest-600 disabled:opacity-60 rounded-md transition-colors cursor-pointer whitespace-nowrap"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${neonetLoading ? 'animate-spin' : ''}`} />
              <span>{neonetLoading ? '갱신 중...' : '매물 수동 갱신'}</span>
            </button>

            <a
              href={neonetOriginUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-medium text-forest-800 hover:text-forest-950 transition-colors whitespace-nowrap"
            >
              <span className="text-[16px] font-bold">부동산뱅크 매물 원문 전체 보기</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          </div>
        </div>

        {neonetSyncNotice && (
          <p className="mb-6 text-sm font-semibold text-forest-900 bg-forest-100 border border-forest-200 rounded-md px-4 py-2.5">
            {neonetSyncNotice}
          </p>
        )}
        {neonetSyncError && (
          <p
            role="alert"
            className="mb-6 text-sm font-semibold text-red-800 bg-red-50 border border-red-200 rounded-md px-4 py-2.5"
          >
            {neonetSyncError}
          </p>
        )}

        {/* Per-Complex Grouped Listing Tables */}
        {groupedByComplex.length === 0 ? (
          <div className="bg-beige-100 border border-beige-300 rounded-lg py-16 px-6 text-center">
            <p className="font-editorial text-xl font-semibold text-forest-950 mb-2">
              {neonetLoading && listings.length === 0
                ? '부동산뱅크 실시간 매물을 동기화하는 중입니다'
                : showSavedOnly
                  ? '저장된 부동산뱅크 관심 매물이 없습니다'
                  : selectedComplex !== '전체'
                    ? `현재 부동산뱅크에 등록된 ${selectedComplex} 매물이 없습니다`
                    : '선택하신 조건의 동기화 매물이 없습니다'}
            </p>
            <p className="text-sm text-ink-500 max-w-md mx-auto mb-6 leading-relaxed">
              {neonetLoading && listings.length === 0
                ? '잠시만 기다려 주시면 최신 등록 매물을 분류해 표시합니다.'
                : showSavedOnly
                  ? '부동산뱅크 동기화 매물 목록에서 책갈피(관심 담기) 버튼을 누르시면 실시간 가격과 매물 상태를 이곳에서 모아보실 수 있습니다.'
                  : '필터를 초기화하거나 간편 상담을 남겨주시면, 비공개 매물 및 신규 접수 매물까지 확인해 김윤영 대표가 직접 안내해 드립니다.'}
            </p>
            <div className="flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={handleResetFilters}
                className="px-5 py-2.5 text-sm font-medium bg-forest-800 text-beige-50 hover:bg-forest-900 rounded-md transition-colors cursor-pointer"
              >
                전체 매물 다시 보기
              </button>
              <a
                href="#inquiry"
                className="px-5 py-2.5 text-sm font-medium bg-beige-50 text-forest-900 border border-beige-300 hover:bg-beige-200 rounded-md transition-colors"
              >
                맞춤 매물 요청하기
              </a>
            </div>
          </div>
        ) : (
          <div className="space-y-10">
            {groupedByComplex.map((group, groupIndex) => {
              const totalItems = group.items.length;
              const totalPages = Math.max(1, Math.ceil(totalItems / ITEMS_PER_PAGE));
              const currentPage = Math.min(Math.max(1, groupPages[group.complexId] ?? 1), totalPages);
              const startIndex = (currentPage - 1) * ITEMS_PER_PAGE;
              const visibleItems = group.items.slice(startIndex, startIndex + ITEMS_PER_PAGE);
              const rangeStart = totalItems === 0 ? 0 : startIndex + 1;
              const rangeEnd = Math.min(startIndex + ITEMS_PER_PAGE, totalItems);

              const dealSummaryParts: string[] = [];
              if (group.dealBreakdown.매매 > 0)
                dealSummaryParts.push(`매매 ${group.dealBreakdown.매매}`);
              if (group.dealBreakdown.전세 > 0)
                dealSummaryParts.push(`전세 ${group.dealBreakdown.전세}`);
              if (group.dealBreakdown.월세 > 0)
                dealSummaryParts.push(`월세 ${group.dealBreakdown.월세}`);
              if (group.dealBreakdown.재건축 > 0)
                dealSummaryParts.push(`재건축 ${group.dealBreakdown.재건축}`);

              return (
                <div
                  key={group.complexId}
                  className="bg-beige-100 border border-beige-300 rounded-lg overflow-hidden"
                >
                  {/* Complex Group Header */}
                  <div className="px-5 sm:px-6 py-4 bg-forest-900 text-beige-50 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                      <span
                        className={`font-editorial text-beige-300 tabular-nums ${
                          groupIndex === 1 ? 'text-[16px] font-bold' : 'text-sm font-semibold'
                        }`}
                      >
                        {group.orderLabel}.
                      </span>
                      <h3 className="font-editorial text-xl font-semibold text-beige-50">
                        {group.complexName}
                      </h3>
                      <span
                        className={`text-beige-300/90 tabular-nums ${
                          groupIndex === 1 ? 'text-[14px] font-bold' : 'text-xs'
                        }`}
                      >
                        총 {totalItems}건
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-x-2 text-xs text-beige-200 tabular-nums">
                      {dealSummaryParts.map((part, idx) => (
                        <span key={part} className="inline-flex items-center gap-2">
                          {idx > 0 && (
                            <span aria-hidden="true" className="text-forest-600">
                              ·
                            </span>
                          )}
                          <span className={groupIndex === 1 ? 'text-[14px] font-bold' : undefined}>
                            {part}
                          </span>
                        </span>
                      ))}
                    </div>
                  </div>

                  {/* Responsive Complex Offerings Table */}
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="border-b border-beige-300 bg-beige-200/60 text-xs font-semibold text-forest-900">
                          <th className="py-3.5 px-3.5 text-center whitespace-nowrap w-14">번호</th>
                          <th className="py-3.5 px-4 whitespace-nowrap">거래</th>
                          <th className="py-3.5 px-4 whitespace-nowrap">공급면적 (평형)</th>
                          <th className="py-3.5 px-4 whitespace-nowrap">매물가</th>
                          <th className="py-3.5 px-4 whitespace-nowrap">
                            {group.complexId === '그외 아파트'
                              ? '아파트명 / 동 · 층'
                              : group.complexId === '오피스텔' ||
                                  group.complexId === '상가' ||
                                  group.complexId === '빌라'
                                ? '건물명 / 층'
                                : '동 / 층'}
                          </th>
                          <th className="py-3.5 px-4 min-w-[240px]">매물 특징 · 현장 메모</th>
                          <th className="py-3.5 px-4 text-right whitespace-nowrap">상담 · 확인</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-beige-300/70 text-sm bg-beige-50/70">
                        {visibleItems.map((listing, rowIndex) => {
                          const rowNumber = startIndex + rowIndex + 1;
                          const isSaved = savedIds.includes(listing.id);
                          const areaLabel = listing.supplyAreaSqm
                            ? `${listing.supplyAreaSqm}㎡ (${listing.supplyAreaPyeong}평)`
                            : `${listing.supplyAreaPyeong}평 (전용 ${listing.exclusiveAreaSqm}㎡)`;
                          const primaryLocLabel =
                            group.complexId === '그외 아파트'
                              ? [
                                  listing.propertyName
                                    ? `${listing.propertyName}${listing.locationDong ? ` (${listing.locationDong})` : ''}`
                                    : '',
                                  listing.dongLabel ?? '',
                                ]
                                  .filter(Boolean)
                                  .join(' ')
                              : listing.dongLabel ||
                                (listing.propertyName
                                  ? `${listing.propertyName}${listing.locationDong ? ` (${listing.locationDong})` : ''}`
                                  : '');

                          return (
                            <tr
                              key={listing.id}
                              className="hover:bg-beige-100/90 transition-colors"
                            >
                              <td className="py-3.5 px-3.5 text-center font-semibold text-forest-900 tabular-nums whitespace-nowrap">
                                {rowNumber}
                              </td>

                              <td className="py-3.5 px-4 whitespace-nowrap">
                                <span
                                  className={`font-semibold ${
                                    listing.dealType === '매매' || listing.dealType === '재건축'
                                      ? 'text-forest-900'
                                      : 'text-forest-700'
                                  }`}
                                >
                                  {listing.dealType}
                                </span>
                                {listing.isToday && (
                                  <span className="ml-1.5 text-[11px] font-semibold text-forest-700">
                                    · 오늘
                                  </span>
                                )}
                              </td>

                              <td className="py-3.5 px-4 text-ink-900 tabular-nums whitespace-nowrap">
                                {areaLabel}
                              </td>

                              <td className="py-3.5 px-4 font-bold text-forest-950 tabular-nums whitespace-nowrap">
                                {listing.priceText}
                              </td>

                              <td className="py-3.5 px-4 text-ink-700 tabular-nums whitespace-nowrap">
                                {primaryLocLabel ? (
                                  <>
                                    <span className="font-medium text-ink-900">
                                      {primaryLocLabel}
                                    </span>
                                    <span className="mx-1.5 text-beige-400" aria-hidden="true">
                                      ·
                                    </span>
                                    <span>{listing.floorText}</span>
                                  </>
                                ) : (
                                  <span>{listing.floorText}</span>
                                )}
                              </td>

                              <td className="py-3.5 px-4 text-ink-700">
                                <button
                                  type="button"
                                  onClick={() => onOpenDetail(listing)}
                                  className="text-left hover:text-forest-900 transition-colors cursor-pointer leading-snug"
                                >
                                  {listing.summary}
                                </button>
                              </td>

                              <td className="py-3.5 px-4 text-right whitespace-nowrap">
                                <div className="inline-flex items-center justify-end gap-1.5">
                                  <button
                                    type="button"
                                    onClick={() => onToggleSave(listing.id)}
                                    aria-label={isSaved ? '관심 매물 해제' : '관심 매물 저장'}
                                    aria-pressed={isSaved}
                                    className={`inline-flex items-center justify-center w-8 h-8 rounded-md border transition-colors cursor-pointer ${
                                      isSaved
                                        ? 'bg-forest-800 text-beige-50 border-forest-800'
                                        : 'bg-beige-50 text-ink-500 border-beige-300 hover:text-forest-900 hover:border-forest-600'
                                    }`}
                                  >
                                    <Bookmark
                                      className="w-3.5 h-3.5"
                                      fill={isSaved ? 'currentColor' : 'none'}
                                    />
                                  </button>

                                  {listing.externalDetailUrl ? (
                                    <a
                                      href={listing.externalDetailUrl}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-ink-700 bg-beige-50 hover:bg-beige-200 border border-beige-300 rounded-md transition-colors whitespace-nowrap"
                                    >
                                      <span>원문</span>
                                      <ExternalLink className="w-3 h-3" />
                                    </a>
                                  ) : (
                                    <button
                                      type="button"
                                      onClick={() => onOpenDetail(listing)}
                                      className="px-2.5 py-1.5 text-xs font-medium text-ink-700 bg-beige-50 hover:bg-beige-200 border border-beige-300 rounded-md transition-colors cursor-pointer whitespace-nowrap"
                                    >
                                      상세
                                    </button>
                                  )}

                                  <button
                                    type="button"
                                    onClick={() => onInquireListing(listing)}
                                    className="px-3 py-1.5 text-xs font-medium text-beige-50 bg-forest-800 hover:bg-forest-900 rounded-md transition-colors cursor-pointer whitespace-nowrap"
                                  >
                                    상담
                                  </button>
                                </div>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>

                  {/* 20-Item Pagination Bar */}
                  {totalPages > 1 && (
                    <nav
                      aria-label={`${group.complexName} 매물 페이지 이동`}
                      className="px-5 py-3.5 bg-beige-100 border-t border-beige-300 flex flex-col sm:flex-row items-center justify-between gap-3"
                    >
                      <span className="text-xs font-medium text-ink-500 tabular-nums">
                        {rangeStart}–{rangeEnd}번 표시 · 총 {totalItems}건 ({ITEMS_PER_PAGE}건씩 보기)
                      </span>

                      <div className="flex flex-wrap items-center justify-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => setGroupPage(group.complexId, Math.max(1, currentPage - 1))}
                          disabled={currentPage <= 1}
                          className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-forest-900 bg-beige-50 hover:bg-beige-200 disabled:opacity-40 disabled:cursor-not-allowed border border-beige-300 rounded-md transition-colors cursor-pointer whitespace-nowrap"
                        >
                          <ChevronLeft className="w-3.5 h-3.5" />
                          <span>이전</span>
                        </button>

                        {Array.from({ length: totalPages }, (_, idx) => idx + 1).map((pageNum) => {
                          const isActive = pageNum === currentPage;
                          return (
                            <button
                              key={pageNum}
                              type="button"
                              onClick={() => setGroupPage(group.complexId, pageNum)}
                              aria-current={isActive ? 'page' : undefined}
                              className={`min-w-[34px] px-2.5 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer tabular-nums whitespace-nowrap ${
                                isActive
                                  ? 'bg-forest-800 text-beige-50 border border-forest-800'
                                  : 'bg-beige-50 text-ink-700 border border-beige-300 hover:border-forest-600 hover:text-forest-950'
                              }`}
                            >
                              {pageNum}
                            </button>
                          );
                        })}

                        <button
                          type="button"
                          onClick={() =>
                            setGroupPage(group.complexId, Math.min(totalPages, currentPage + 1))
                          }
                          disabled={currentPage >= totalPages}
                          className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-forest-900 bg-beige-50 hover:bg-beige-200 disabled:opacity-40 disabled:cursor-not-allowed border border-beige-300 rounded-md transition-colors cursor-pointer whitespace-nowrap"
                        >
                          <span>다음</span>
                          <ChevronRight className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </nav>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}

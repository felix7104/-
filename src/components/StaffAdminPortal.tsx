import { FormEvent, KeyboardEvent, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  Check,
  ChevronLeft,
  ChevronRight,
  Edit3,
  Lock,
  LogOut,
  MessageSquare,
  Building2,
  Phone,
  Plus,
  RefreshCw,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import {
  ASSETS,
  ComplexId,
  DealType,
  OFFICE_INFO,
  PropertyListing,
} from '../data/jamsilData';
import { ResilientImage } from './ResilientImage';

type InquiryStatus = '접수됨' | '상담중' | '상담완료';

interface AdminInquiry {
  id: string;
  name: string;
  phone: string;
  consultType: string;
  complex: string;
  budget: string;
  message: string;
  propertyRef?: string;
  createdAt: string;
  status: InquiryStatus;
  adminMemo: string;
}

interface StaffAdminPortalProps {
  listings: PropertyListing[];
  onListingsChanged: () => Promise<void>;
  onNeonetSynced: (listings: PropertyListing[], syncedAt: string) => void;
  onClosePortal: () => void;
}

interface NeonetAdminStatus {
  count: number;
  syncedAt: string;
  nextAutoSyncAt: string;
  lastSyncType: 'auto-07am' | 'auto-interval' | 'manual-public' | 'manual-admin';
  dealBreakdown: { 매매: number; 전세: number; 월세: number };
}

interface ListingFormState {
  originalId?: string;
  complexId: ComplexId;
  dealType: DealType;
  title: string;
  priceText: string;
  priceSortValue: string;
  supplyAreaPyeong: string;
  exclusiveAreaSqm: string;
  floorText: string;
  buildingDong: string;
  unitHo: string;
  direction: string;
  roomsText: string;
  moveInDate: string;
  maintenanceFee: string;
  summary: string;
  brokerComment: string;
  featuresText: string;
  image: string;
  isFeatured: boolean;
}

const IMAGE_PRESETS: Array<{ label: string; url: string }> = [
  { label: '잠실 거실 인테리어', url: ASSETS.interiorLiving },
  { label: '한강 조망 뷰', url: ASSETS.hanriverView },
  { label: '단지 조경 산책로', url: ASSETS.parkWalkway },
  { label: '석촌호수 전경', url: ASSETS.heroSeokchon },
  { label: '잠실 단지 외관', url: '/assets/aistudio/________1_e41ae180.png' },
  { label: '상담실 무드', url: ASSETS.officeLounge },
];

const COMPLEX_OPTIONS: ComplexId[] = [
  '1단지',
  '2단지',
  '3단지',
  '4단지',
  '5단지',
  '그외 아파트',
  '오피스텔',
  '상가',
  '빌라',
];
const DEAL_OPTIONS: DealType[] = ['매매', '전세', '월세', '재건축'];
const STATUS_OPTIONS: InquiryStatus[] = ['접수됨', '상담중', '상담완료'];

function computeAutoListingId(
  buildingDong: string,
  existingListings: PropertyListing[],
  originalId?: string
): string {
  if (originalId?.startsWith('NN-')) {
    return originalId;
  }
  const digits = buildingDong.replace(/\D/g, '');
  if (digits.length > 0) {
    const baseId = `HR-${digits}`;
    const isTaken = (candidate: string) =>
      existingListings.some((item) => item.id === candidate && item.id !== originalId);
    if (!isTaken(baseId)) return baseId;
    let suffix = 2;
    while (isTaken(`${baseId}-${suffix}`)) {
      suffix += 1;
    }
    return `${baseId}-${suffix}`;
  }
  return originalId || '동 입력 시 자동 생성';
}

function createEmptyListingForm(): ListingFormState {
  return {
    complexId: '3단지',
    dealType: '매매',
    title: '',
    priceText: '',
    priceSortValue: '',
    supplyAreaPyeong: '33',
    exclusiveAreaSqm: '84.83',
    floorText: '중층 / 28층',
    buildingDong: '',
    unitHo: '',
    direction: '남향',
    roomsText: '방 3 · 욕실 2',
    moveInDate: '입주 협의',
    maintenanceFee: '월 약 28만원',
    summary: '',
    brokerComment: '',
    featuresText: '현장 확인 완료, 채광 우수',
    image: ASSETS.interiorLiving,
    isFeatured: false,
  };
}

function listingToForm(item: PropertyListing): ListingFormState {
  return {
    originalId: item.id,
    complexId: item.complexId,
    dealType: item.dealType,
    title: item.title,
    priceText: item.priceText,
    priceSortValue: String(item.priceSortValue),
    supplyAreaPyeong: String(item.supplyAreaPyeong),
    exclusiveAreaSqm: String(item.exclusiveAreaSqm),
    floorText: item.floorText,
    buildingDong: item.buildingDong ?? item.dongLabel ?? '',
    unitHo: item.unitHo ?? '',
    direction: item.direction,
    roomsText: item.roomsText,
    moveInDate: item.moveInDate,
    maintenanceFee: item.maintenanceFee,
    summary: item.summary,
    brokerComment: item.brokerComment,
    featuresText: item.features.join(', '),
    image: item.image,
    isFeatured: Boolean(item.isFeatured),
  };
}

export function StaffAdminPortal({
  listings,
  onListingsChanged,
  onNeonetSynced,
  onClosePortal,
}: StaffAdminPortalProps) {
  // Auth token kept strictly in React memory (never localStorage/sessionStorage)
  // Passcode must always be entered fresh and never saved/autofilled by browser password managers
  const [token, setToken] = useState<string | null>(null);
  const [passwordInput, setPasswordInput] = useState('');
  const [passcodeFieldKey, setPasscodeFieldKey] = useState(() =>
    Math.random().toString(36).slice(2, 10)
  );
  const [passcodeUnlocked, setPasscodeUnlocked] = useState(false);
  const passcodeInputRef = useRef<HTMLInputElement | null>(null);
  const [authError, setAuthError] = useState<string | null>(null);
  const [authSubmitting, setAuthSubmitting] = useState(false);

  const supportsWebkitTextSecurity = useMemo(() => {
    if (typeof window === 'undefined' || typeof CSS === 'undefined' || typeof CSS.supports !== 'function') {
      return true;
    }
    return CSS.supports('-webkit-text-security', 'disc');
  }, []);

  const resetPasscodeField = useCallback(() => {
    setPasswordInput('');
    setPasscodeUnlocked(false);
    setPasscodeFieldKey(Math.random().toString(36).slice(2, 10));
    if (passcodeInputRef.current) {
      passcodeInputRef.current.value = '';
    }
  }, []);

  useEffect(() => {
    resetPasscodeField();
    return () => {
      if (passcodeInputRef.current) {
        passcodeInputRef.current.value = '';
      }
    };
  }, [resetPasscodeField]);

  // Admin workspace tabs
  const [activeTab, setActiveTab] = useState<'inquiries' | 'listings'>('inquiries');

  // BudongsanBank (Neonet) sync state (07:00 KST daily auto + STAFF ONLY manual refresh)
  const [neonetStatus, setNeonetStatus] = useState<NeonetAdminStatus | null>(null);
  const [neonetSyncing, setNeonetSyncing] = useState(false);
  const [neonetSyncNotice, setNeonetSyncNotice] = useState<string | null>(null);
  const [neonetSyncError, setNeonetSyncError] = useState<string | null>(null);

  // Inquiries state
  const [inquiries, setInquiries] = useState<AdminInquiry[]>([]);
  const [inquiriesLoading, setInquiriesLoading] = useState(false);
  const [inquiryStatusFilter, setInquiryStatusFilter] = useState<InquiryStatus | '전체'>('전체');
  const [inquirySearch, setInquirySearch] = useState('');
  const [memoDrafts, setMemoDrafts] = useState<Record<string, string>>({});
  const [savingInquiryId, setSavingInquiryId] = useState<string | null>(null);
  const [savedInquiryNotice, setSavedInquiryNotice] = useState<string | null>(null);
  const [confirmDeleteInquiryId, setConfirmDeleteInquiryId] = useState<string | null>(null);

  // Listings editor state (includes BudongsanBank-synchronized listings + private buildingDong/unitHo)
  const [adminListings, setAdminListings] = useState<PropertyListing[]>(listings);
  const [listingComplexFilter, setListingComplexFilter] = useState<ComplexId | '전체'>('전체');
  const [listingDealFilter, setListingDealFilter] = useState<DealType | '전체'>('전체');
  const [listingSearch, setListingSearch] = useState('');
  const [adminListingPage, setAdminListingPage] = useState(1);
  const [editingForm, setEditingForm] = useState<ListingFormState | null>(null);
  const [listingSaving, setListingSaving] = useState(false);
  const [listingError, setListingError] = useState<string | null>(null);
  const [listingSuccessMsg, setListingSuccessMsg] = useState<string | null>(null);
  const [confirmDeleteListingId, setConfirmDeleteListingId] = useState<string | null>(null);

  const fetchInquiries = useCallback(async (authToken: string) => {
    setInquiriesLoading(true);
    try {
      const res = await fetch(`/api/admin/inquiries?_t=${Date.now()}`, {
        cache: 'no-store',
        headers: { Authorization: `Bearer ${authToken}` },
      });
      if (res.status === 401) {
        setToken(null);
        setAuthError('세션이 만료되었습니다. 다시 로그인해 주세요.');
        return;
      }
      const data = (await res.json()) as { inquiries?: AdminInquiry[] };
      const list = Array.isArray(data.inquiries) ? data.inquiries : [];
      setInquiries(list);
      const nextDrafts: Record<string, string> = {};
      for (const item of list) {
        nextDrafts[item.id] = item.adminMemo || '';
      }
      setMemoDrafts(nextDrafts);
    } catch {
      // Keep current list on transient network error
    } finally {
      setInquiriesLoading(false);
    }
  }, []);

  const fetchAdminListings = useCallback(async (authToken: string) => {
    try {
      const res = await fetch(`/api/admin/listings?_t=${Date.now()}`, {
        cache: 'no-store',
        headers: { Authorization: `Bearer ${authToken}` },
      });
      if (res.status === 401) {
        setToken(null);
        setAuthError('세션이 만료되었습니다. 다시 로그인해 주세요.');
        return;
      }
      const data = (await res.json()) as { listings?: PropertyListing[] };
      if (Array.isArray(data.listings)) {
        setAdminListings(data.listings);
      }
    } catch {
      // Keep current admin listings on transient error
    }
  }, []);

  const fetchNeonetStatus = useCallback(async (authToken: string) => {
    try {
      const res = await fetch(`/api/admin/neonet-status?_t=${Date.now()}`, {
        cache: 'no-store',
        headers: { Authorization: `Bearer ${authToken}` },
      });
      if (res.status === 401) {
        setToken(null);
        setAuthError('세션이 만료되었습니다. 다시 로그인해 주세요.');
        return;
      }
      if (!res.ok) return;
      const data = (await res.json()) as NeonetAdminStatus;
      setNeonetStatus(data);
    } catch {
      // Keep previous status on transient error
    }
  }, []);

  const handleManualNeonetSync = async () => {
    if (!token || neonetSyncing) return;
    setNeonetSyncing(true);
    setNeonetSyncError(null);
    setNeonetSyncNotice(null);
    try {
      const res = await fetch('/api/admin/neonet-sync', {
        method: 'POST',
        cache: 'no-store',
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.status === 401) {
        setToken(null);
        setAuthError('세션이 만료되었습니다. 다시 로그인해 주세요.');
        return;
      }
      const data = (await res.json().catch(() => ({}))) as Partial<NeonetAdminStatus> & {
        listings?: PropertyListing[];
        error?: string;
      };
      if (!res.ok || !Array.isArray(data.listings)) {
        setNeonetSyncError(data.error || '부동산뱅크 수동 갱신 중 오류가 발생했습니다.');
        return;
      }
      const syncedAt = data.syncedAt || '';
      setNeonetStatus({
        count: data.count ?? data.listings.length,
        syncedAt,
        nextAutoSyncAt: data.nextAutoSyncAt || '',
        lastSyncType: 'manual-admin',
        dealBreakdown: data.dealBreakdown ?? { 매매: 0, 전세: 0, 월세: 0 },
      });
      onNeonetSynced(data.listings, syncedAt);
      await fetchAdminListings(token);
      setNeonetSyncNotice(
        `부동산뱅크 최신 매물 ${data.count ?? data.listings.length}건이 즉시 갱신되어 홈페이지와 관리자 매물 리스트에 반영되었습니다.`
      );
      window.setTimeout(() => setNeonetSyncNotice(null), 5000);
    } catch {
      setNeonetSyncError('서버와 통신하지 못했습니다. 잠시 후 다시 시도해 주세요.');
    } finally {
      setNeonetSyncing(false);
    }
  };

  useEffect(() => {
    if (token) {
      fetchInquiries(token);
      fetchAdminListings(token);
      fetchNeonetStatus(token);
    }
  }, [token, fetchInquiries, fetchAdminListings, fetchNeonetStatus]);

  const handlePasscodeChange = (nextDisplayValue: string) => {
    if (supportsWebkitTextSecurity) {
      setPasswordInput(nextDisplayValue);
      return;
    }
    // Fallback character-by-character masking for browsers without -webkit-text-security
    const prev = passwordInput;
    if (nextDisplayValue.length === 0) {
      setPasswordInput('');
      return;
    }
    if (nextDisplayValue.length < prev.length) {
      setPasswordInput(prev.slice(0, nextDisplayValue.length));
      return;
    }
    const added = nextDisplayValue.replace(/•/g, '');
    if (added.length > 0) {
      setPasswordInput(prev + added);
    }
  };

  const handleLogin = async () => {
    setAuthError(null);

    const submittedCode = passwordInput.trim();
    if (!submittedCode) {
      setAuthError('접근 불가: 관리자 비밀번호를 입력해 주세요.');
      return;
    }

    // Clear DOM input immediately before network call so browser managers never capture a filled value
    resetPasscodeField();

    setAuthSubmitting(true);
    try {
      const res = await fetch('/api/admin/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password: submittedCode }),
      });
      const data = (await res.json().catch(() => ({}))) as { token?: string; error?: string };
      if (!res.ok || !data.token) {
        resetPasscodeField();
        setAuthError(data.error || '접근 불가: 비밀번호가 일치하지 않습니다.');
        return;
      }
      setToken(data.token);
      resetPasscodeField();
    } catch {
      resetPasscodeField();
      setAuthError('서버와 통신하지 못했습니다.');
    } finally {
      setAuthSubmitting(false);
    }
  };

  const handlePasscodeKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Enter') {
      event.preventDefault();
      void handleLogin();
    }
  };

  const handleLogout = () => {
    setToken(null);
    resetPasscodeField();
    setInquiries([]);
    setEditingForm(null);
    setAuthError(null);
  };

  const handleClosePortalClean = () => {
    setToken(null);
    resetPasscodeField();
    setInquiries([]);
    setEditingForm(null);
    setAuthError(null);
    onClosePortal();
  };

  const handleUpdateInquiry = async (
    id: string,
    updates: { status?: InquiryStatus; adminMemo?: string }
  ) => {
    if (!token) return;
    setSavingInquiryId(id);
    setSavedInquiryNotice(null);
    try {
      const res = await fetch(`/api/admin/inquiries/${encodeURIComponent(id)}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(updates),
      });
      if (res.status === 401) {
        handleLogout();
        setAuthError('세션이 만료되었습니다. 다시 로그인해 주세요.');
        return;
      }
      const data = (await res.json()) as { inquiry?: AdminInquiry };
      if (res.ok && data.inquiry) {
        const updated = data.inquiry;
        setInquiries((prev) => prev.map((item) => (item.id === id ? updated : item)));
        setSavedInquiryNotice(id);
        window.setTimeout(() => {
          setSavedInquiryNotice((curr) => (curr === id ? null : curr));
        }, 1800);
      }
    } finally {
      setSavingInquiryId(null);
    }
  };

  const handleDeleteInquiry = async (id: string) => {
    if (!token) return;
    const res = await fetch(`/api/admin/inquiries/${encodeURIComponent(id)}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` },
    });
    if (res.status === 401) {
      handleLogout();
      setAuthError('세션이 만료되었습니다. 다시 로그인해 주세요.');
      return;
    }
    if (res.ok) {
      setInquiries((prev) => prev.filter((item) => item.id !== id));
      setConfirmDeleteInquiryId(null);
    }
  };

  const handleSaveListing = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!token || !editingForm) return;
    setListingError(null);
    setListingSuccessMsg(null);

    const priceNum = Number(editingForm.priceSortValue);
    const pyeongNum = Number(editingForm.supplyAreaPyeong);
    const sqmNum = Number(editingForm.exclusiveAreaSqm);

    if (editingForm.title.trim().length < 2) {
      setListingError('매물 제목을 2자 이상 입력해 주세요.');
      return;
    }
    if (!editingForm.priceText.trim()) {
      setListingError('가격 표기를 입력해 주세요. (예: 25억 5,000만)');
      return;
    }
    if (!Number.isFinite(priceNum) || priceNum < 0) {
      setListingError('정렬용 금액(만원 단위)을 숫자로 입력해 주세요. (예: 255000)');
      return;
    }
    if (!Number.isFinite(pyeongNum) || pyeongNum <= 0 || !Number.isFinite(sqmNum) || sqmNum <= 0) {
      setListingError('공급 평형과 전용 면적을 올바른 숫자로 입력해 주세요.');
      return;
    }

    const features = editingForm.featuresText
      .split(/[,\n]/)
      .map((f) => f.trim())
      .filter((f) => f.length > 0);

    const payload = {
      complexId: editingForm.complexId,
      dealType: editingForm.dealType,
      title: editingForm.title.trim(),
      priceText: editingForm.priceText.trim(),
      priceSortValue: priceNum,
      supplyAreaPyeong: pyeongNum,
      exclusiveAreaSqm: sqmNum,
      floorText: editingForm.floorText.trim(),
      buildingDong: editingForm.buildingDong.trim(),
      unitHo: editingForm.unitHo.trim(),
      direction: editingForm.direction.trim(),
      roomsText: editingForm.roomsText.trim(),
      moveInDate: editingForm.moveInDate.trim(),
      maintenanceFee: editingForm.maintenanceFee.trim(),
      summary: editingForm.summary.trim(),
      brokerComment: editingForm.brokerComment.trim(),
      features,
      image: editingForm.image.trim(),
      isFeatured: editingForm.isFeatured,
    };

    setListingSaving(true);
    try {
      const isEdit = Boolean(editingForm.originalId);
      const url = isEdit
        ? `/api/admin/listings/${encodeURIComponent(editingForm.originalId!)}`
        : '/api/admin/listings';
      const res = await fetch(url, {
        method: isEdit ? 'PUT' : 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(payload),
      });

      if (res.status === 401) {
        handleLogout();
        setAuthError('세션이 만료되었습니다. 다시 로그인해 주세요.');
        return;
      }

      const data = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) {
        setListingError(data.error || '매물 저장 중 오류가 발생했습니다.');
        return;
      }

      await Promise.all([
        fetchAdminListings(token),
        fetchNeonetStatus(token),
        onListingsChanged(),
      ]);
      setEditingForm(null);
      setListingSuccessMsg(
        isEdit
          ? '매물 정보가 수정되어 홈페이지에 즉시 반영되었습니다.'
          : '새 매물이 등록되어 홈페이지에 즉시 반영되었습니다.'
      );
      window.setTimeout(() => setListingSuccessMsg(null), 3500);
    } catch {
      setListingError('서버와 통신하지 못했습니다.');
    } finally {
      setListingSaving(false);
    }
  };

  const handleDeleteListing = async (id: string) => {
    if (!token) return;
    const res = await fetch(`/api/admin/listings/${encodeURIComponent(id)}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` },
    });
    if (res.status === 401) {
      handleLogout();
      setAuthError('세션이 만료되었습니다. 다시 로그인해 주세요.');
      return;
    }
    if (res.ok) {
      setConfirmDeleteListingId(null);
      await Promise.all([
        fetchAdminListings(token),
        fetchNeonetStatus(token),
        onListingsChanged(),
      ]);
      setListingSuccessMsg('선택한 매물이 삭제되어 홈페이지에 반영되었습니다.');
      window.setTimeout(() => setListingSuccessMsg(null), 3000);
    }
  };

  const inquiryCounts = useMemo(() => {
    return {
      all: inquiries.length,
      newCount: inquiries.filter((i) => i.status === '접수됨').length,
      inProgress: inquiries.filter((i) => i.status === '상담중').length,
      done: inquiries.filter((i) => i.status === '상담완료').length,
    };
  }, [inquiries]);

  const filteredInquiries = useMemo(() => {
    const q = inquirySearch.trim().toLowerCase();
    return inquiries.filter((item) => {
      if (inquiryStatusFilter !== '전체' && item.status !== inquiryStatusFilter) {
        return false;
      }
      if (q) {
        const text = `${item.name} ${item.phone} ${item.consultType} ${item.complex} ${item.message} ${item.propertyRef ?? ''} ${item.adminMemo}`.toLowerCase();
        if (!text.includes(q)) return false;
      }
      return true;
    });
  }, [inquiries, inquiryStatusFilter, inquirySearch]);

  const complexCounts = useMemo(() => {
    const counts: Record<string, number> = { 전체: adminListings.length };
    for (const c of COMPLEX_OPTIONS) {
      counts[c] = 0;
    }
    for (const item of adminListings) {
      counts[item.complexId] = (counts[item.complexId] ?? 0) + 1;
    }
    return counts;
  }, [adminListings]);

  const filteredAdminListings = useMemo(() => {
    const q = listingSearch.trim().toLowerCase();
    return adminListings.filter((item) => {
      if (listingComplexFilter !== '전체' && item.complexId !== listingComplexFilter) {
        return false;
      }
      if (listingDealFilter !== '전체' && item.dealType !== listingDealFilter) {
        return false;
      }
      if (q) {
        const text = `${item.id} ${item.complexId} ${item.complexName} ${item.dealType} ${item.title} ${item.priceText} ${item.buildingDong ?? ''} ${item.dongLabel ?? ''} ${item.unitHo ?? ''} ${item.supplyAreaPyeong}평 ${item.propertyName ?? ''} ${item.locationDong ?? ''}`.toLowerCase();
        if (!text.includes(q)) return false;
      }
      return true;
    });
  }, [adminListings, listingComplexFilter, listingDealFilter, listingSearch]);

  const ADMIN_LISTINGS_PER_PAGE = 20;

  useEffect(() => {
    setAdminListingPage(1);
  }, [listingComplexFilter, listingDealFilter, listingSearch]);

  const adminTotalPages = Math.max(
    1,
    Math.ceil(filteredAdminListings.length / ADMIN_LISTINGS_PER_PAGE)
  );
  const safeAdminPage = Math.min(Math.max(1, adminListingPage), adminTotalPages);
  const adminPageStart = (safeAdminPage - 1) * ADMIN_LISTINGS_PER_PAGE;
  const pagedAdminListings = useMemo(
    () =>
      filteredAdminListings.slice(adminPageStart, adminPageStart + ADMIN_LISTINGS_PER_PAGE),
    [filteredAdminListings, adminPageStart]
  );

  // 1. Unauthenticated: Login or First-Run Setup View
  if (!token) {
    return (
      <div className="min-h-screen bg-beige-100 text-ink-900 flex flex-col">
        <header className="bg-beige-50 border-b border-beige-300">
          <div className="max-w-5xl mx-auto px-6 h-20 flex items-center justify-between gap-4">
            <span className="font-sans text-lg font-bold text-forest-950 tracking-tight whitespace-nowrap">
              {OFFICE_INFO.brandName} · STAFF ONLY
            </span>
            <button
              type="button"
              onClick={handleClosePortalClean}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium text-forest-900 bg-beige-100 hover:bg-beige-200 border border-beige-300 rounded-md transition-colors cursor-pointer whitespace-nowrap"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>홈페이지로 돌아가기</span>
            </button>
          </div>
        </header>

        <main className="flex-1 flex items-center justify-center px-6 py-16">
          <div className="w-full max-w-md bg-beige-50 border border-beige-300 rounded-lg p-8 sm:p-10">
            <div role="region" aria-label="관리자 인증" className="space-y-6">
              <div>
                <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-forest-700 mb-2">
                  <Lock className="w-3.5 h-3.5" />
                  <span>STAFF ONLY</span>
                </p>
                <h1 className="font-editorial text-2xl font-semibold text-forest-950">
                  관리자 로그인
                </h1>
                <p className="mt-2 text-sm text-ink-700 leading-relaxed">
                  관계자 전용 페이지입니다. 보안을 위해 매 입장 시 관리자 비밀번호를 직접 입력해 주세요.
                </p>
              </div>

              <div>
                <label
                  htmlFor={`staff-entry-${passcodeFieldKey}`}
                  className="block text-sm font-medium text-forest-950 mb-1.5"
                >
                  관리자 비밀번호
                </label>
                <input
                  key={passcodeFieldKey}
                  ref={passcodeInputRef}
                  id={`staff-entry-${passcodeFieldKey}`}
                  name={`staff-entry-${passcodeFieldKey}`}
                  type="text"
                  inputMode="text"
                  autoComplete="off"
                  autoCorrect="off"
                  autoCapitalize="off"
                  spellCheck={false}
                  readOnly={!passcodeUnlocked}
                  data-lpignore="true"
                  data-1p-ignore="true"
                  data-bwignore="true"
                  data-form-type="other"
                  value={
                    supportsWebkitTextSecurity
                      ? passwordInput
                      : '•'.repeat(passwordInput.length)
                  }
                  onFocus={() => setPasscodeUnlocked(true)}
                  onMouseDown={() => setPasscodeUnlocked(true)}
                  onTouchStart={() => setPasscodeUnlocked(true)}
                  onChange={(e) => handlePasscodeChange(e.target.value)}
                  onKeyDown={handlePasscodeKeyDown}
                  placeholder="비밀번호를 입력해 주세요"
                  className={`w-full px-4 py-2.5 text-sm bg-beige-100 border border-beige-300 rounded-md text-ink-900 focus:border-forest-700 focus:outline-none ${
                    supportsWebkitTextSecurity ? 'staff-masked-input' : ''
                  }`}
                />
              </div>

              {authError && (
                <p
                  role="alert"
                  className="text-sm font-semibold text-red-800 bg-red-50 border border-red-200 rounded-md px-4 py-2.5"
                >
                  {authError}
                </p>
              )}

              <button
                type="button"
                onClick={() => void handleLogin()}
                disabled={authSubmitting}
                className="w-full py-3 px-5 text-sm font-medium text-beige-50 bg-forest-800 hover:bg-forest-900 disabled:opacity-60 rounded-md transition-colors cursor-pointer"
              >
                {authSubmitting ? '확인 중...' : '관리자 페이지 입장'}
              </button>
            </div>
          </div>
        </main>
      </div>
    );
  }

  // 2. Authenticated Admin Dashboard
  return (
    <div className="min-h-screen bg-beige-100 text-ink-900 flex flex-col">
      {/* Admin Top Header */}
      <header className="sticky top-0 z-30 bg-forest-950 text-beige-50 border-b border-forest-800">
        <div className="max-w-7xl mx-auto px-6 lg:px-10 h-18 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <span className="font-sans text-lg font-bold tracking-tight whitespace-nowrap">
              {OFFICE_INFO.brandName}
            </span>
            <span className="text-forest-600 hidden sm:inline" aria-hidden="true">
              |
            </span>
            <span className="text-xs text-beige-300 hidden sm:inline whitespace-nowrap">
              STAFF ONLY 관리자 모드
            </span>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={handleClosePortalClean}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs sm:text-sm font-medium text-beige-100 bg-forest-900 hover:bg-forest-800 border border-forest-700 rounded-md transition-colors cursor-pointer whitespace-nowrap"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>홈페이지 보기</span>
            </button>

            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs sm:text-sm font-medium text-beige-200 hover:text-beige-50 hover:bg-forest-800 rounded-md transition-colors cursor-pointer whitespace-nowrap"
            >
              <LogOut className="w-4 h-4" />
              <span>로그아웃</span>
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-7xl w-full mx-auto px-6 lg:px-10 py-8 lg:py-12">
        {/* BudongsanBank Auto/Manual Sync Control Strip */}
        <div className="bg-beige-50 border border-beige-300 rounded-lg p-5 sm:p-6 mb-8">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="space-y-1">
              <p className="text-xs font-semibold text-forest-700">
                부동산뱅크 매물 동기화 · 10분 주기 및 매일 오전 07:00 (KST) 자동 갱신
              </p>
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-ink-700 tabular-nums">
                {neonetStatus ? (
                  <>
                    <span className="font-semibold text-forest-950">
                      동기화 매물 {neonetStatus.count}건 (매매 {neonetStatus.dealBreakdown.매매} ·
                      전세 {neonetStatus.dealBreakdown.전세} · 월세{' '}
                      {neonetStatus.dealBreakdown.월세})
                    </span>
                    <span aria-hidden="true" className="text-beige-400">
                      |
                    </span>
                    <span>
                      최근 갱신 {neonetStatus.syncedAt} (
                      {neonetStatus.lastSyncType === 'manual-admin'
                        ? '관리자 수동'
                        : neonetStatus.lastSyncType === 'manual-public'
                          ? '홈페이지 수동'
                          : neonetStatus.lastSyncType === 'auto-interval'
                            ? '자동 동기화'
                            : '07:00 자동'}
                      )
                    </span>
                    {neonetStatus.nextAutoSyncAt && (
                      <>
                        <span aria-hidden="true" className="text-beige-400">
                          |
                        </span>
                        <span className="text-ink-500">
                          다음 자동 갱신 {neonetStatus.nextAutoSyncAt}
                        </span>
                      </>
                    )}
                  </>
                ) : (
                  <span className="text-ink-500">부동산뱅크 동기화 상태를 확인하는 중...</span>
                )}
              </div>
            </div>

            <button
              type="button"
              onClick={handleManualNeonetSync}
              disabled={neonetSyncing}
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-bold text-beige-50 bg-forest-800 hover:bg-forest-900 disabled:opacity-60 rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0 self-start lg:self-auto"
            >
              <RefreshCw className={`w-4 h-4 ${neonetSyncing ? 'animate-spin' : ''}`} />
              <span>{neonetSyncing ? '부동산뱅크 갱신 중...' : '최신 매물 갱신'}</span>
            </button>
          </div>

          {neonetSyncNotice && (
            <p className="mt-3 text-sm font-medium text-forest-900 bg-forest-100 border border-forest-200 rounded-md px-4 py-2.5">
              {neonetSyncNotice}
            </p>
          )}
          {neonetSyncError && (
            <p
              role="alert"
              className="mt-3 text-sm font-medium text-red-800 bg-red-50 border border-red-200 rounded-md px-4 py-2.5"
            >
              {neonetSyncError}
            </p>
          )}
        </div>

        {/* Primary Admin Section Tabs */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-beige-300 mb-8">
          <div className="flex items-center gap-2" role="tablist" aria-label="관리자 메뉴">
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'inquiries'}
              onClick={() => {
                setActiveTab('inquiries');
                setEditingForm(null);
              }}
              className={`inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                activeTab === 'inquiries'
                  ? 'bg-forest-800 text-beige-50'
                  : 'bg-beige-50 text-ink-700 border border-beige-300 hover:border-forest-600'
              }`}
            >
              <MessageSquare className="w-4 h-4" />
              <span>상담 문의 확인</span>
              <span className="tabular-nums text-xs opacity-85">({inquiries.length})</span>
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'listings'}
              onClick={() => setActiveTab('listings')}
              className={`inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                activeTab === 'listings'
                  ? 'bg-forest-800 text-beige-50'
                  : 'bg-beige-50 text-ink-700 border border-beige-300 hover:border-forest-600'
              }`}
            >
              <Building2 className="w-4 h-4" />
              <span>매물 리스트 편집·수정</span>
              <span className="tabular-nums text-xs opacity-85">({adminListings.length})</span>
            </button>
          </div>

          {activeTab === 'inquiries' ? (
            <button
              type="button"
              onClick={() => fetchInquiries(token)}
              disabled={inquiriesLoading}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium text-forest-900 bg-beige-50 hover:bg-beige-200 border border-beige-300 rounded-md transition-colors cursor-pointer self-start sm:self-auto whitespace-nowrap"
            >
              <RefreshCw className={`w-4 h-4 ${inquiriesLoading ? 'animate-spin' : ''}`} />
              <span>목록 새로고침</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => {
                setEditingForm(createEmptyListingForm());
                setListingError(null);
                setListingSuccessMsg(null);
              }}
              className="inline-flex items-center gap-1.5 px-5 py-2.5 text-sm font-medium text-beige-50 bg-forest-800 hover:bg-forest-900 rounded-md transition-colors cursor-pointer self-start sm:self-auto whitespace-nowrap"
            >
              <Plus className="w-4 h-4" />
              <span>새 매물 등록</span>
            </button>
          )}
        </div>

        {/* TAB 1: Consultation Inquiries Management */}
        {activeTab === 'inquiries' && (
          <div className="space-y-8">
            {/* Summary Strip */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="bg-beige-50 border border-beige-300 rounded-lg p-5">
                <p className="text-xs text-ink-500">전체 상담 문의</p>
                <p className="mt-1 font-editorial text-2xl font-bold text-forest-950 tabular-nums">
                  {inquiryCounts.all}건
                </p>
              </div>
              <div className="bg-beige-50 border border-beige-300 rounded-lg p-5">
                <p className="text-xs text-forest-700 font-medium">신규 접수</p>
                <p className="mt-1 font-editorial text-2xl font-bold text-forest-900 tabular-nums">
                  {inquiryCounts.newCount}건
                </p>
              </div>
              <div className="bg-beige-50 border border-beige-300 rounded-lg p-5">
                <p className="text-xs text-ink-500">상담 진행 중</p>
                <p className="mt-1 font-editorial text-2xl font-bold text-ink-900 tabular-nums">
                  {inquiryCounts.inProgress}건
                </p>
              </div>
              <div className="bg-beige-50 border border-beige-300 rounded-lg p-5">
                <p className="text-xs text-ink-500">상담 완료</p>
                <p className="mt-1 font-editorial text-2xl font-bold text-ink-700 tabular-nums">
                  {inquiryCounts.done}건
                </p>
              </div>
            </div>

            {/* Filter & Search Bar */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex flex-wrap items-center gap-1.5">
                {(['전체', ...STATUS_OPTIONS] as const).map((status) => (
                  <button
                    key={status}
                    type="button"
                    onClick={() => setInquiryStatusFilter(status)}
                    className={`px-3.5 py-2 text-sm rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                      inquiryStatusFilter === status
                        ? 'bg-forest-800 text-beige-50 font-medium'
                        : 'bg-beige-50 text-ink-700 border border-beige-300 hover:border-forest-600'
                    }`}
                  >
                    {status}
                  </button>
                ))}
              </div>

              <div className="relative">
                <Search className="w-4 h-4 text-ink-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={inquirySearch}
                  onChange={(e) => setInquirySearch(e.target.value)}
                  placeholder="이름, 연락처, 단지, 내용 검색"
                  aria-label="상담 문의 검색"
                  className="w-full sm:w-64 pl-10 pr-4 py-2 text-sm bg-beige-50 border border-beige-300 rounded-md text-ink-900 focus:border-forest-700 focus:outline-none"
                />
              </div>
            </div>

            {/* Inquiries List */}
            {inquiriesLoading && inquiries.length === 0 ? (
              <div className="bg-beige-50 border border-beige-300 rounded-lg py-16 text-center text-sm text-ink-500">
                상담 문의 내역을 불러오는 중입니다...
              </div>
            ) : filteredInquiries.length === 0 ? (
              <div className="bg-beige-50 border border-beige-300 rounded-lg py-16 px-6 text-center">
                <p className="font-editorial text-lg font-semibold text-forest-950">
                  {inquiries.length === 0
                    ? '아직 접수된 간편 상담 문의가 없습니다'
                    : '검색 조건에 해당하는 상담 문의가 없습니다'}
                </p>
                <p className="mt-2 text-sm text-ink-500">
                  홈페이지 간편 상담 문의에서 고객이 문의를 남기면 이곳에 실시간으로 표시됩니다.
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                {filteredInquiries.map((item) => (
                  <article
                    key={item.id}
                    className="bg-beige-50 border border-beige-300 rounded-lg p-6 space-y-5"
                  >
                    <div className="flex flex-col md:flex-row md:items-start justify-between gap-4 pb-4 border-b border-beige-200">
                      <div>
                        <div className="flex flex-wrap items-center gap-2 text-xs text-forest-700 font-medium mb-1.5">
                          <span className="tabular-nums text-ink-500">{item.id}</span>
                          <span aria-hidden="true">·</span>
                          <span className="tabular-nums">{item.createdAt}</span>
                          <span aria-hidden="true">·</span>
                          <span className="font-semibold text-forest-900">{item.consultType}</span>
                          <span aria-hidden="true">·</span>
                          <span>{item.complex}</span>
                        </div>
                        <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1">
                          <h3 className="text-lg font-bold text-forest-950">{item.name}</h3>
                          <a
                            href={`tel:${item.phone.replace(/\D/g, '')}`}
                            className="inline-flex items-center gap-1.5 text-sm font-semibold text-forest-800 hover:text-forest-600 tabular-nums"
                          >
                            <Phone className="w-3.5 h-3.5" />
                            <span>{item.phone}</span>
                          </a>
                        </div>
                      </div>

                      {/* Status & Delete Controls */}
                      <div className="flex flex-wrap items-center gap-2">
                        <div className="inline-flex items-center rounded-md border border-beige-300 bg-beige-100 p-0.5">
                          {STATUS_OPTIONS.map((statusOption) => (
                            <button
                              key={statusOption}
                              type="button"
                              disabled={savingInquiryId === item.id}
                              onClick={() => handleUpdateInquiry(item.id, { status: statusOption })}
                              className={`px-2.5 py-1 text-xs font-medium rounded transition-colors cursor-pointer whitespace-nowrap ${
                                item.status === statusOption
                                  ? 'bg-forest-800 text-beige-50'
                                  : 'text-ink-700 hover:text-forest-950'
                              }`}
                            >
                              {statusOption}
                            </button>
                          ))}
                        </div>

                        {confirmDeleteInquiryId === item.id ? (
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => handleDeleteInquiry(item.id)}
                              className="px-2.5 py-1.5 text-xs font-medium text-white bg-red-700 hover:bg-red-800 rounded-md cursor-pointer whitespace-nowrap"
                            >
                              삭제 확인
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteInquiryId(null)}
                              className="px-2.5 py-1.5 text-xs text-ink-700 bg-beige-200 hover:bg-beige-300 rounded-md cursor-pointer whitespace-nowrap"
                            >
                              취소
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteInquiryId(item.id)}
                            aria-label="상담 문의 삭제"
                            className="p-2 text-ink-500 hover:text-red-700 hover:bg-red-50 rounded-md transition-colors cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </div>

                    {/* Inquiry Content */}
                    <div className="space-y-2 text-sm">
                      {item.propertyRef && (
                        <p className="text-forest-900 font-medium">
                          선택 매물: {item.propertyRef}
                        </p>
                      )}
                      {item.budget && (
                        <p className="text-ink-700">
                          희망 평형·예산: <span className="font-medium text-ink-900">{item.budget}</span>
                        </p>
                      )}
                      <p className="bg-beige-100 border border-beige-200 rounded-md p-4 text-ink-900 leading-relaxed whitespace-pre-wrap">
                        {item.message}
                      </p>
                    </div>

                    {/* Admin Internal Memo */}
                    <div className="pt-2 flex flex-col sm:flex-row gap-3 items-stretch sm:items-end">
                      <div className="flex-1">
                        <label
                          htmlFor={`memo-${item.id}`}
                          className="block text-xs font-medium text-forest-700 mb-1"
                        >
                          관리자 상담 메모 (내부 기록용)
                        </label>
                        <input
                          id={`memo-${item.id}`}
                          type="text"
                          value={memoDrafts[item.id] ?? ''}
                          onChange={(e) =>
                            setMemoDrafts((prev) => ({ ...prev, [item.id]: e.target.value }))
                          }
                          placeholder="통화 내용, 방문 약속 일정 등 내부 메모를 입력하세요"
                          className="w-full px-3.5 py-2 text-sm bg-beige-100 border border-beige-300 rounded-md text-ink-900 focus:border-forest-700 focus:outline-none"
                        />
                      </div>
                      <button
                        type="button"
                        disabled={savingInquiryId === item.id}
                        onClick={() =>
                          handleUpdateInquiry(item.id, {
                            adminMemo: memoDrafts[item.id] ?? '',
                          })
                        }
                        className="inline-flex items-center justify-center gap-1.5 px-4 py-2 text-sm font-medium text-forest-950 bg-beige-200 hover:bg-forest-800 hover:text-beige-50 rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0"
                      >
                        {savedInquiryNotice === item.id ? (
                          <>
                            <Check className="w-4 h-4" />
                            <span>저장 완료</span>
                          </>
                        ) : (
                          <span>메모 저장</span>
                        )}
                      </button>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </div>
        )}

        {/* TAB 2: Property Listings Editor */}
        {activeTab === 'listings' && (
          <div className="space-y-8">
            {listingSuccessMsg && (
              <div className="bg-forest-100 border border-forest-600/40 text-forest-950 rounded-md px-4 py-3 text-sm font-medium flex items-center justify-between gap-3">
                <span>{listingSuccessMsg}</span>
                <button
                  type="button"
                  onClick={() => setListingSuccessMsg(null)}
                  aria-label="알림 닫기"
                  className="p-1 hover:bg-forest-200 rounded cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            )}

            {/* Create / Edit Listing Form */}
            {editingForm && (
              <form
                onSubmit={handleSaveListing}
                className="bg-beige-50 border border-forest-700/40 rounded-lg p-6 sm:p-8 space-y-6"
              >
                <div className="flex items-center justify-between gap-4 pb-4 border-b border-beige-300">
                  <div>
                    <p className="text-xs font-medium text-forest-700">
                      {editingForm.originalId ? `매물 번호 ${editingForm.originalId} 수정` : '신규 매물 추가'}
                    </p>
                    <h2 className="font-editorial text-2xl font-semibold text-forest-950">
                      {editingForm.originalId ? '매물 정보 편집' : '새 매물 등록'}
                    </h2>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setEditingForm(null);
                      setListingError(null);
                    }}
                    aria-label="편집 폼 닫기"
                    className="p-2 text-ink-500 hover:bg-beige-200 rounded-md cursor-pointer"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>

                {/* Row 0: 동 + 호수 + 자동 생성 매물번호 (읽기 전용) */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div>
                    <label
                      htmlFor="edit-dong"
                      className="block text-xs font-medium text-forest-900 mb-1.5"
                    >
                      동 <span className="font-normal text-ink-500">(관리자 전용·비공개)</span>
                    </label>
                    <input
                      id="edit-dong"
                      type="text"
                      value={editingForm.buildingDong}
                      onChange={(e) =>
                        setEditingForm({ ...editingForm, buildingDong: e.target.value })
                      }
                      placeholder="예: 312동"
                      className="w-full px-3.5 py-2.5 text-sm bg-beige-100 border border-beige-300 rounded-md text-ink-900 focus:border-forest-700 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="edit-ho"
                      className="block text-xs font-medium text-forest-900 mb-1.5"
                    >
                      호수 <span className="font-normal text-ink-500">(관리자 전용·비공개)</span>
                    </label>
                    <input
                      id="edit-ho"
                      type="text"
                      value={editingForm.unitHo}
                      onChange={(e) =>
                        setEditingForm({ ...editingForm, unitHo: e.target.value })
                      }
                      placeholder="예: 1902호"
                      className="w-full px-3.5 py-2.5 text-sm bg-beige-100 border border-beige-300 rounded-md text-ink-900 tabular-nums focus:border-forest-700 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="edit-listing-id"
                      className="block text-xs font-medium text-forest-900 mb-1.5"
                    >
                      매물번호{' '}
                      <span className="font-normal text-ink-500">
                        {editingForm.originalId?.startsWith('NN-')
                          ? '(부동산뱅크 동기화 번호)'
                          : '(동 숫자 자동 생성)'}
                      </span>
                    </label>
                    <input
                      id="edit-listing-id"
                      type="text"
                      readOnly
                      value={computeAutoListingId(
                        editingForm.buildingDong,
                        adminListings,
                        editingForm.originalId
                      )}
                      aria-readonly="true"
                      className="w-full px-3.5 py-2.5 text-sm bg-beige-200/80 border border-beige-300 rounded-md text-forest-900 font-semibold tabular-nums cursor-default focus:outline-none"
                    />
                  </div>
                </div>

                {/* Row 1: Complex, Deal Type, Featured */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div>
                    <label
                      htmlFor="edit-complex"
                      className="block text-xs font-medium text-forest-900 mb-1.5"
                    >
                      단지 선택 *
                    </label>
                    <select
                      id="edit-complex"
                      value={editingForm.complexId}
                      onChange={(e) =>
                        setEditingForm({ ...editingForm, complexId: e.target.value as ComplexId })
                      }
                      className="w-full px-3.5 py-2.5 text-sm bg-beige-100 border border-beige-300 rounded-md text-ink-900 focus:border-forest-700 focus:outline-none"
                    >
                      {COMPLEX_OPTIONS.map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label
                      htmlFor="edit-deal"
                      className="block text-xs font-medium text-forest-900 mb-1.5"
                    >
                      거래 유형 *
                    </label>
                    <select
                      id="edit-deal"
                      value={editingForm.dealType}
                      onChange={(e) =>
                        setEditingForm({ ...editingForm, dealType: e.target.value as DealType })
                      }
                      className="w-full px-3.5 py-2.5 text-sm bg-beige-100 border border-beige-300 rounded-md text-ink-900 focus:border-forest-700 focus:outline-none"
                    >
                      {DEAL_OPTIONS.map((d) => (
                        <option key={d} value={d}>
                          {d}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="flex items-end pb-2">
                    <label className="inline-flex items-center gap-2 text-sm text-forest-950 font-medium cursor-pointer select-none">
                      <input
                        type="checkbox"
                        checked={editingForm.isFeatured}
                        onChange={(e) =>
                          setEditingForm({ ...editingForm, isFeatured: e.target.checked })
                        }
                        className="w-4 h-4 accent-forest-800 rounded cursor-pointer"
                      />
                      <span>대표 추천 매물 우선 노출</span>
                    </label>
                  </div>
                </div>

                {/* Row 2: Title */}
                <div>
                  <label
                    htmlFor="edit-title"
                    className="block text-xs font-medium text-forest-900 mb-1.5"
                  >
                    매물 제목 *
                  </label>
                  <input
                    id="edit-title"
                    type="text"
                    required
                    value={editingForm.title}
                    onChange={(e) => setEditingForm({ ...editingForm, title: e.target.value })}
                    placeholder="예: 석촌호수 산책로 인접 남향 로열층 올수리 세대"
                    className="w-full px-4 py-2.5 text-sm bg-beige-100 border border-beige-300 rounded-md text-ink-900 focus:border-forest-700 focus:outline-none"
                  />
                </div>

                {/* Row 3: Price & Areas */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                  <div>
                    <label
                      htmlFor="edit-price-text"
                      className="block text-xs font-medium text-forest-900 mb-1.5"
                    >
                      표시 가격 *
                    </label>
                    <input
                      id="edit-price-text"
                      type="text"
                      required
                      value={editingForm.priceText}
                      onChange={(e) => setEditingForm({ ...editingForm, priceText: e.target.value })}
                      placeholder="예: 25억 5,000만"
                      className="w-full px-3.5 py-2.5 text-sm bg-beige-100 border border-beige-300 rounded-md text-ink-900 focus:border-forest-700 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="edit-price-num"
                      className="block text-xs font-medium text-forest-900 mb-1.5"
                    >
                      정렬 기준 금액 (만원) *
                    </label>
                    <input
                      id="edit-price-num"
                      type="number"
                      min="0"
                      required
                      value={editingForm.priceSortValue}
                      onChange={(e) =>
                        setEditingForm({ ...editingForm, priceSortValue: e.target.value })
                      }
                      placeholder="예: 255000"
                      className="w-full px-3.5 py-2.5 text-sm bg-beige-100 border border-beige-300 rounded-md text-ink-900 tabular-nums focus:border-forest-700 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="edit-pyeong"
                      className="block text-xs font-medium text-forest-900 mb-1.5"
                    >
                      공급 평형 (평) *
                    </label>
                    <input
                      id="edit-pyeong"
                      type="number"
                      step="0.1"
                      min="1"
                      required
                      value={editingForm.supplyAreaPyeong}
                      onChange={(e) =>
                        setEditingForm({ ...editingForm, supplyAreaPyeong: e.target.value })
                      }
                      className="w-full px-3.5 py-2.5 text-sm bg-beige-100 border border-beige-300 rounded-md text-ink-900 tabular-nums focus:border-forest-700 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="edit-sqm"
                      className="block text-xs font-medium text-forest-900 mb-1.5"
                    >
                      전용 면적 (㎡) *
                    </label>
                    <input
                      id="edit-sqm"
                      type="number"
                      step="0.01"
                      min="1"
                      required
                      value={editingForm.exclusiveAreaSqm}
                      onChange={(e) =>
                        setEditingForm({ ...editingForm, exclusiveAreaSqm: e.target.value })
                      }
                      className="w-full px-3.5 py-2.5 text-sm bg-beige-100 border border-beige-300 rounded-md text-ink-900 tabular-nums focus:border-forest-700 focus:outline-none"
                    />
                  </div>
                </div>

                {/* Row 4: Floor, Direction, Rooms, Move-in, Fee */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
                  <div>
                    <label
                      htmlFor="edit-floor"
                      className="block text-xs font-medium text-forest-900 mb-1.5"
                    >
                      해당 층 / 총 층
                    </label>
                    <input
                      id="edit-floor"
                      type="text"
                      value={editingForm.floorText}
                      onChange={(e) => setEditingForm({ ...editingForm, floorText: e.target.value })}
                      placeholder="예: 19층 / 28층"
                      className="w-full px-3.5 py-2 text-sm bg-beige-100 border border-beige-300 rounded-md text-ink-900 focus:border-forest-700 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="edit-direction"
                      className="block text-xs font-medium text-forest-900 mb-1.5"
                    >
                      방향
                    </label>
                    <input
                      id="edit-direction"
                      type="text"
                      value={editingForm.direction}
                      onChange={(e) => setEditingForm({ ...editingForm, direction: e.target.value })}
                      placeholder="남향"
                      className="w-full px-3.5 py-2 text-sm bg-beige-100 border border-beige-300 rounded-md text-ink-900 focus:border-forest-700 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="edit-rooms"
                      className="block text-xs font-medium text-forest-900 mb-1.5"
                    >
                      방 / 욕실
                    </label>
                    <input
                      id="edit-rooms"
                      type="text"
                      value={editingForm.roomsText}
                      onChange={(e) => setEditingForm({ ...editingForm, roomsText: e.target.value })}
                      placeholder="방 3 · 욕실 2"
                      className="w-full px-3.5 py-2 text-sm bg-beige-100 border border-beige-300 rounded-md text-ink-900 focus:border-forest-700 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="edit-movein"
                      className="block text-xs font-medium text-forest-900 mb-1.5"
                    >
                      입주 가능일
                    </label>
                    <input
                      id="edit-movein"
                      type="text"
                      value={editingForm.moveInDate}
                      onChange={(e) =>
                        setEditingForm({ ...editingForm, moveInDate: e.target.value })
                      }
                      placeholder="즉시 입주 / 협의"
                      className="w-full px-3.5 py-2 text-sm bg-beige-100 border border-beige-300 rounded-md text-ink-900 focus:border-forest-700 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="edit-fee"
                      className="block text-xs font-medium text-forest-900 mb-1.5"
                    >
                      관리비 기준
                    </label>
                    <input
                      id="edit-fee"
                      type="text"
                      value={editingForm.maintenanceFee}
                      onChange={(e) =>
                        setEditingForm({ ...editingForm, maintenanceFee: e.target.value })
                      }
                      placeholder="월 약 28만원"
                      className="w-full px-3.5 py-2 text-sm bg-beige-100 border border-beige-300 rounded-md text-ink-900 focus:border-forest-700 focus:outline-none"
                    />
                  </div>
                </div>

                {/* Row 5: Image Preset Picker */}
                <div>
                  <label className="block text-xs font-medium text-forest-900 mb-2">
                    대표 사진 선택
                  </label>
                  <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5 mb-3">
                    {IMAGE_PRESETS.map((preset) => {
                      const isSelected = editingForm.image === preset.url;
                      return (
                        <button
                          key={preset.url}
                          type="button"
                          onClick={() => setEditingForm({ ...editingForm, image: preset.url })}
                          className={`rounded-md overflow-hidden border text-left transition-colors cursor-pointer ${
                            isSelected
                              ? 'border-forest-800 ring-2 ring-forest-800/40'
                              : 'border-beige-300 hover:border-forest-600'
                          }`}
                        >
                          <div className="aspect-[4/3] bg-beige-200 overflow-hidden">
                            <ResilientImage
                              src={preset.url}
                              alt={preset.label}
                              className="w-full h-full object-cover"
                            />
                          </div>
                          <p className="px-2 py-1.5 text-[11px] font-medium text-ink-900 truncate bg-beige-100">
                            {preset.label}
                          </p>
                        </button>
                      );
                    })}
                  </div>
                  <input
                    type="text"
                    value={editingForm.image}
                    onChange={(e) => setEditingForm({ ...editingForm, image: e.target.value })}
                    placeholder="기본 이미지 경로 또는 https:// 이미지 주소"
                    aria-label="대표 사진 URL"
                    className="w-full px-3.5 py-2 text-xs bg-beige-100 border border-beige-300 rounded-md text-ink-700 focus:border-forest-700 focus:outline-none"
                  />
                </div>

                {/* Row 6: Summary, Broker Comment, Features */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                  <div>
                    <label
                      htmlFor="edit-summary"
                      className="block text-xs font-medium text-forest-900 mb-1.5"
                    >
                      매물 요약 설명
                    </label>
                    <textarea
                      id="edit-summary"
                      rows={3}
                      value={editingForm.summary}
                      onChange={(e) => setEditingForm({ ...editingForm, summary: e.target.value })}
                      placeholder="매물 카드와 상세 창 상단에 노출되는 핵심 설명을 입력하세요."
                      className="w-full px-3.5 py-2.5 text-sm bg-beige-100 border border-beige-300 rounded-md text-ink-900 focus:border-forest-700 focus:outline-none resize-y"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="edit-broker-comment"
                      className="block text-xs font-medium text-forest-900 mb-1.5"
                    >
                      대표 {OFFICE_INFO.ceo} 현장 코멘트
                    </label>
                    <textarea
                      id="edit-broker-comment"
                      rows={3}
                      value={editingForm.brokerComment}
                      onChange={(e) =>
                        setEditingForm({ ...editingForm, brokerComment: e.target.value })
                      }
                      placeholder="내부 상태, 대출·전세 조건, 입지 장점 등 중개사 코멘트를 입력하세요."
                      className="w-full px-3.5 py-2.5 text-sm bg-beige-100 border border-beige-300 rounded-md text-ink-900 focus:border-forest-700 focus:outline-none resize-y"
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="edit-features"
                    className="block text-xs font-medium text-forest-900 mb-1.5"
                  >
                    주요 특징 (쉼표로 구분)
                  </label>
                  <input
                    id="edit-features"
                    type="text"
                    value={editingForm.featuresText}
                    onChange={(e) =>
                      setEditingForm({ ...editingForm, featuresText: e.target.value })
                    }
                    placeholder="전체 올수리 완료, 시스템에어컨 4대, 석촌호수 도보 3분"
                    className="w-full px-3.5 py-2.5 text-sm bg-beige-100 border border-beige-300 rounded-md text-ink-900 focus:border-forest-700 focus:outline-none"
                  />
                </div>

                {listingError && (
                  <p
                    role="alert"
                    className="text-sm font-medium text-red-800 bg-red-50 border border-red-200 rounded-md px-4 py-2.5"
                  >
                    {listingError}
                  </p>
                )}

                <div className="flex flex-wrap items-center justify-end gap-3 pt-2 border-t border-beige-200">
                  <button
                    type="button"
                    onClick={() => {
                      setEditingForm(null);
                      setListingError(null);
                    }}
                    className="px-5 py-2.5 text-sm font-medium text-ink-700 bg-beige-200 hover:bg-beige-300 rounded-md transition-colors cursor-pointer"
                  >
                    취소
                  </button>
                  <button
                    type="submit"
                    disabled={listingSaving}
                    className="px-6 py-2.5 text-sm font-medium text-beige-50 bg-forest-800 hover:bg-forest-900 disabled:opacity-60 rounded-md transition-colors cursor-pointer"
                  >
                    {listingSaving
                      ? '저장 중...'
                      : editingForm.originalId
                        ? '수정 내용 저장하기'
                        : '새 매물 등록하기'}
                  </button>
                </div>
              </form>
            )}

            {/* Admin Listings Filters & Search */}
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div className="flex flex-wrap items-center gap-1.5">
                  {(['전체', ...COMPLEX_OPTIONS] as const).map((c) => (
                    <button
                      key={c}
                      type="button"
                      onClick={() => setListingComplexFilter(c)}
                      className={`px-3 py-1.5 text-sm rounded-md transition-colors cursor-pointer whitespace-nowrap tabular-nums ${
                        listingComplexFilter === c
                          ? 'bg-forest-800 text-beige-50 font-medium'
                          : 'bg-beige-50 text-ink-700 border border-beige-300 hover:border-forest-600'
                      }`}
                    >
                      {c === '전체' ? '전체 매물' : c} ({complexCounts[c] ?? 0})
                    </button>
                  ))}
                </div>

                <div className="relative w-full sm:w-64">
                  <Search className="w-4 h-4 text-ink-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    value={listingSearch}
                    onChange={(e) => setListingSearch(e.target.value)}
                    placeholder="동, 평형, 제목, 매물번호 검색"
                    aria-label="매물 리스트 검색"
                    className="w-full pl-10 pr-4 py-2 text-sm bg-beige-50 border border-beige-300 rounded-md text-ink-900 focus:border-forest-700 focus:outline-none"
                  />
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-1.5">
                  {(['전체', ...DEAL_OPTIONS] as const).map((d) => (
                    <button
                      key={d}
                      type="button"
                      onClick={() => setListingDealFilter(d)}
                      className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                        listingDealFilter === d
                          ? 'bg-forest-100 text-forest-950 border border-forest-700'
                          : 'bg-beige-50 text-ink-700 border border-beige-300 hover:border-forest-600'
                      }`}
                    >
                      {d === '전체' ? '전체 거래' : d}
                    </button>
                  ))}
                </div>

                <p className="text-xs text-ink-500 tabular-nums">
                  표시 매물 <strong className="text-forest-950">{filteredAdminListings.length}건</strong> ·
                  부동산뱅크 동기화 매물 포함 편집·삭제 시 홈페이지에 즉시 반영됩니다.
                </p>
              </div>
            </div>

            {/* Admin Listings Table */}
            <div className="bg-beige-50 border border-beige-300 rounded-lg overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-beige-300 bg-beige-100 text-xs font-semibold text-forest-900">
                      <th className="py-3.5 px-3.5 text-center whitespace-nowrap w-14">번호</th>
                      <th className="py-3.5 px-4 whitespace-nowrap">매물</th>
                      <th className="py-3.5 px-4 whitespace-nowrap">단지 · 거래</th>
                      <th className="py-3.5 px-4 whitespace-nowrap">동 · 호수</th>
                      <th className="py-3.5 px-4 whitespace-nowrap">가격</th>
                      <th className="py-3.5 px-4 whitespace-nowrap">평형 · 층</th>
                      <th className="py-3.5 px-4 text-right whitespace-nowrap">관리</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-beige-200 text-sm">
                    {pagedAdminListings.map((item, rowIndex) => {
                      const rowNumber = adminPageStart + rowIndex + 1;
                      return (
                        <tr key={item.id} className="hover:bg-beige-100/60 transition-colors">
                          <td className="py-4 px-3.5 text-center font-semibold text-forest-900 tabular-nums whitespace-nowrap">
                            {rowNumber}
                          </td>
                          <td className="py-4 px-4 min-w-[240px]">
                            <div className="flex items-center gap-3.5">
                              <div className="w-16 h-12 rounded overflow-hidden bg-beige-200 shrink-0">
                                <ResilientImage
                                  src={item.image}
                                  alt={item.imageAlt}
                                  className="w-full h-full object-cover"
                                />
                              </div>
                              <div className="min-w-0">
                                <p className="text-xs text-ink-500 tabular-nums">
                                  {item.id}
                                  {item.source === 'neonet' ? ' · 부동산뱅크 동기화' : ' · 직접 등록'}
                                  {item.isFeatured ? ' · 대표 추천' : ''}
                                </p>
                                <p className="font-medium text-ink-900 line-clamp-1">{item.title}</p>
                              </div>
                            </div>
                          </td>
                          <td className="py-4 px-4 whitespace-nowrap">
                            <span className="text-ink-900 font-medium">{item.complexName}</span>
                            <span className="mx-1.5 text-beige-400">·</span>
                            <span className="text-forest-800 font-semibold">{item.dealType}</span>
                          </td>
                          <td className="py-4 px-4 text-xs text-ink-700 tabular-nums whitespace-nowrap">
                            {item.buildingDong || item.unitHo
                              ? [item.buildingDong, item.unitHo].filter(Boolean).join(' ')
                              : '-'}
                          </td>
                          <td className="py-4 px-4 font-semibold text-forest-950 tabular-nums whitespace-nowrap">
                            {item.priceText}
                          </td>
                          <td className="py-4 px-4 text-xs text-ink-700 tabular-nums whitespace-nowrap">
                            {item.supplyAreaPyeong}평 ({item.exclusiveAreaSqm}㎡) · {item.floorText}
                          </td>
                          <td className="py-4 px-4 text-right whitespace-nowrap">
                            <div className="inline-flex items-center gap-2">
                              <button
                                type="button"
                                onClick={() => {
                                  setEditingForm(listingToForm(item));
                                  setListingError(null);
                                  window.scrollTo({ top: 0, behavior: 'smooth' });
                                }}
                                className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-forest-900 bg-beige-100 hover:bg-forest-800 hover:text-beige-50 border border-beige-300 hover:border-forest-800 rounded-md transition-colors cursor-pointer"
                              >
                                <Edit3 className="w-3.5 h-3.5" />
                                <span>수정</span>
                              </button>

                              {confirmDeleteListingId === item.id ? (
                                <>
                                  <button
                                    type="button"
                                    onClick={() => handleDeleteListing(item.id)}
                                    className="px-2.5 py-1.5 text-xs font-medium text-white bg-red-700 hover:bg-red-800 rounded-md cursor-pointer"
                                  >
                                    삭제 확인
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setConfirmDeleteListingId(null)}
                                    className="px-2.5 py-1.5 text-xs text-ink-700 bg-beige-200 hover:bg-beige-300 rounded-md cursor-pointer"
                                  >
                                    취소
                                  </button>
                                </>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => setConfirmDeleteListingId(item.id)}
                                  aria-label={`${item.title} 삭제`}
                                  className="p-1.5 text-ink-500 hover:text-red-700 hover:bg-red-50 rounded-md transition-colors cursor-pointer"
                                >
                                  <Trash2 className="w-4 h-4" />
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
              {filteredAdminListings.length === 0 && (
                <p className="py-12 text-center text-sm text-ink-500">
                  선택한 조건의 매물이 없습니다.
                </p>
              )}
              {adminTotalPages > 1 && (
                <nav
                  aria-label="관리자 매물 리스트 페이지 이동"
                  className="px-5 py-3.5 bg-beige-100 border-t border-beige-300 flex flex-col sm:flex-row items-center justify-between gap-3"
                >
                  <span className="text-xs font-medium text-ink-500 tabular-nums">
                    {adminPageStart + 1}–
                    {Math.min(adminPageStart + ADMIN_LISTINGS_PER_PAGE, filteredAdminListings.length)}
                    번 표시 · 총 {filteredAdminListings.length}건 ({ADMIN_LISTINGS_PER_PAGE}건씩 보기)
                  </span>
                  <div className="flex flex-wrap items-center justify-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setAdminListingPage((p) => Math.max(1, p - 1))}
                      disabled={safeAdminPage <= 1}
                      className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-forest-900 bg-beige-50 hover:bg-beige-200 disabled:opacity-40 disabled:cursor-not-allowed border border-beige-300 rounded-md transition-colors cursor-pointer whitespace-nowrap"
                    >
                      <ChevronLeft className="w-3.5 h-3.5" />
                      <span>이전</span>
                    </button>
                    {Array.from({ length: adminTotalPages }, (_, idx) => idx + 1).map((pageNum) => {
                      const isActive = pageNum === safeAdminPage;
                      return (
                        <button
                          key={pageNum}
                          type="button"
                          onClick={() => setAdminListingPage(pageNum)}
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
                      onClick={() => setAdminListingPage((p) => Math.min(adminTotalPages, p + 1))}
                      disabled={safeAdminPage >= adminTotalPages}
                      className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-forest-900 bg-beige-50 hover:bg-beige-200 disabled:opacity-40 disabled:cursor-not-allowed border border-beige-300 rounded-md transition-colors cursor-pointer whitespace-nowrap"
                    >
                      <span>다음</span>
                      <ChevronRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </nav>
              )}
            </div>
          </div>
        )}
      </main>
    </div>
  );
}

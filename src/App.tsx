import { useCallback, useEffect, useMemo, useState } from 'react';
import { ComplexId, DealType, PropertyListing } from './data/jamsilData';
import { Header } from './components/Header';
import { HeroSection } from './components/HeroSection';
import { PropertyListingsSection } from './components/PropertyListingsSection';
import { ComplexGuideSection, ComplexInfoPageKey } from './components/ComplexGuideSection';
import { RealTransactionSection } from './components/RealTransactionSection';
import { ConsultationSection } from './components/ConsultationSection';
import { LocationSection } from './components/LocationSection';
import { Footer } from './components/Footer';
import { PropertyDetailModal } from './components/PropertyDetailModal';
import { StaffAdminPortal } from './components/StaffAdminPortal';
import { ElsInfoPage } from './components/ElsInfoPage';
import { RicenzInfoPage } from './components/RicenzInfoPage';
import { TriziumInfoPage } from './components/TriziumInfoPage';
import { LakePalaceInfoPage } from './components/LakePalaceInfoPage';
import { Jamsil5InfoPage } from './components/Jamsil5InfoPage';

const SAVED_STORAGE_KEY = 'homerun_realty_saved_listings_v1';

const COMPLEX_PAGE_HASHES: Record<ComplexInfoPageKey, string> = {
  els: '#els-info',
  ricenz: '#ricenz-info',
  trizium: '#trizium-info',
  lakepalace: '#lakepalace-info',
  jamsil5: '#jamsil5-info',
};

function getComplexInfoPageFromHash(hash: string): ComplexInfoPageKey | null {
  if (hash === COMPLEX_PAGE_HASHES.els || hash.startsWith('#els-')) return 'els';
  if (hash === COMPLEX_PAGE_HASHES.ricenz || hash.startsWith('#ricenz-')) return 'ricenz';
  if (hash === COMPLEX_PAGE_HASHES.trizium || hash.startsWith('#trizium-')) return 'trizium';
  if (hash === COMPLEX_PAGE_HASHES.lakepalace || hash.startsWith('#lakepalace-'))
    return 'lakepalace';
  if (hash === COMPLEX_PAGE_HASHES.jamsil5 || hash.startsWith('#jamsil5-')) return 'jamsil5';
  return null;
}

export default function App() {
  const [listings, setListings] = useState<PropertyListing[]>([]);
  const [neonetListings, setNeonetListings] = useState<PropertyListing[]>([]);
  const [neonetLoading, setNeonetLoading] = useState(true);
  const [neonetSyncedAt, setNeonetSyncedAt] = useState('');
  const [neonetSyncNotice, setNeonetSyncNotice] = useState<string | null>(null);
  const [neonetSyncError, setNeonetSyncError] = useState<string | null>(null);
  const [selectedComplex, setSelectedComplex] = useState<ComplexId | '전체'>('전체');
  const [selectedDealType, setSelectedDealType] = useState<DealType | '전체'>('전체');
  const [activeListing, setActiveListing] = useState<PropertyListing | null>(null);
  const [inquiryListing, setInquiryListing] = useState<PropertyListing | null>(null);
  const [staffPortalOpen, setStaffPortalOpen] = useState(false);
  const [activeComplexInfoPage, setActiveComplexInfoPage] = useState<ComplexInfoPageKey | null>(
    () => getComplexInfoPageFromHash(window.location.hash)
  );
  const [savedIds, setSavedIds] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem(SAVED_STORAGE_KEY);
      return raw ? (JSON.parse(raw) as string[]) : [];
    } catch {
      return [];
    }
  });

  const loadListings = useCallback(async () => {
    try {
      const res = await fetch(`/api/listings?_t=${Date.now()}`, {
        cache: 'no-store',
      });
      if (!res.ok) return;
      const data = (await res.json()) as { listings?: PropertyListing[] };
      if (Array.isArray(data.listings)) {
        setListings(data.listings);
      }
    } catch {
      // Keep current staff listings cleanly if server is momentarily unavailable
    }
  }, []);

  const loadNeonetListings = useCallback(async (forceRefresh = false) => {
    setNeonetLoading(true);
    if (forceRefresh) {
      setNeonetSyncError(null);
      setNeonetSyncNotice(null);
    }
    try {
      const query = forceRefresh ? `?refresh=1&_t=${Date.now()}` : `?_t=${Date.now()}`;
      const res = await fetch(`/api/neonet-listings${query}`, {
        cache: 'no-store',
      });
      const data = (await res.json().catch(() => ({}))) as {
        listings?: PropertyListing[];
        syncedAt?: string;
        error?: string;
      };
      if (Array.isArray(data.listings)) {
        setNeonetListings(data.listings);
      }
      if (typeof data.syncedAt === 'string' && data.syncedAt) {
        setNeonetSyncedAt(data.syncedAt);
      }
      if (!res.ok) {
        if (forceRefresh) {
          setNeonetSyncError(
            data.error || '부동산뱅크 실시간 매물 동기화에 실패했습니다. 잠시 후 다시 시도해 주세요.'
          );
        }
        return;
      }
      setNeonetSyncError(null);
      if (forceRefresh) {
        const count = Array.isArray(data.listings) ? data.listings.length : 0;
        setNeonetSyncNotice(`부동산뱅크 최신 매물 ${count}건 동기화를 완료했습니다.`);
        window.setTimeout(() => setNeonetSyncNotice(null), 4000);
      }
    } catch {
      if (forceRefresh) {
        setNeonetSyncError('서버와 연결하지 못했습니다. 잠시 후 다시 시도해 주세요.');
      }
    } finally {
      setNeonetLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadListings();
    void loadNeonetListings(false);

    // Automatically keep deployed homepage listings synced every 10 minutes
    const autoSyncTimer = window.setInterval(() => {
      if (document.visibilityState === 'visible') {
        void loadNeonetListings(false);
      }
    }, 10 * 60 * 1000);

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        void loadNeonetListings(false);
      }
    };
    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      window.clearInterval(autoSyncTimer);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [loadListings, loadNeonetListings]);

  useEffect(() => {
    const handleHashChange = () => {
      const hash = window.location.hash;
      const matchedPage = getComplexInfoPageFromHash(hash);
      setActiveComplexInfoPage(matchedPage);
      if (Object.values(COMPLEX_PAGE_HASHES).includes(hash)) {
        window.scrollTo({ top: 0 });
      }
    };
    window.addEventListener('hashchange', handleHashChange);
    return () => window.removeEventListener('hashchange', handleHashChange);
  }, []);

  const mergedListings = useMemo(
    () => [...neonetListings, ...listings],
    [neonetListings, listings]
  );

  // Sync saved IDs against live BudongsanBank-synchronized listings (auto-remove expired/removed listings)
  useEffect(() => {
    if (neonetListings.length === 0) return;
    const validIds = new Set(mergedListings.map((item) => item.id));
    setSavedIds((prev) => {
      const next = prev.filter((id) => validIds.has(id));
      return next.length === prev.length ? prev : next;
    });
  }, [neonetListings, mergedListings]);

  const syncedSavedIds = useMemo(() => {
    const validIds = new Set(mergedListings.map((item) => item.id));
    return savedIds.filter((id) => validIds.has(id));
  }, [savedIds, mergedListings]);

  useEffect(() => {
    try {
      localStorage.setItem(SAVED_STORAGE_KEY, JSON.stringify(savedIds));
    } catch {
      // Ignore storage write errors cleanly
    }
  }, [savedIds]);

  const scrollToSection = (sectionId: string) => {
    const el = document.getElementById(sectionId);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const handleToggleSave = (id: string) => {
    setSavedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleExploreComplex = (complexId: ComplexId, dealType: DealType | '전체' = '전체') => {
    setSelectedComplex(complexId);
    setSelectedDealType(dealType);
    scrollToSection('listings');
  };

  const handleInquireListing = (listing: PropertyListing) => {
    setActiveListing(null);
    setInquiryListing(listing);
    scrollToSection('inquiry');
  };

  const handleOpenComplexInfoPage = (page: ComplexInfoPageKey) => {
    const targetHash = COMPLEX_PAGE_HASHES[page];
    setActiveComplexInfoPage(page);
    if (window.location.hash !== targetHash) {
      window.history.pushState(null, '', targetHash);
    }
    window.scrollTo({ top: 0 });
  };

  const handleCloseComplexInfoPage = (targetSection?: string) => {
    setActiveComplexInfoPage(null);
    const nextUrl = targetSection
      ? `#${targetSection}`
      : window.location.pathname + window.location.search;
    window.history.replaceState(null, '', nextUrl);
    if (targetSection) {
      window.requestAnimationFrame(() => {
        window.setTimeout(() => scrollToSection(targetSection), 40);
      });
    } else {
      window.scrollTo({ top: 0 });
    }
  };

  const handleOpenStaffFromComplexPage = () => {
    setActiveComplexInfoPage(null);
    setStaffPortalOpen(true);
    window.scrollTo({ top: 0 });
  };

  if (staffPortalOpen) {
    return (
      <StaffAdminPortal
        listings={mergedListings}
        onListingsChanged={async () => {
          await Promise.all([loadListings(), loadNeonetListings()]);
        }}
        onNeonetSynced={(nextListings, nextSyncedAt) => {
          setNeonetListings(nextListings);
          setNeonetSyncedAt(nextSyncedAt);
        }}
        onClosePortal={() => {
          setStaffPortalOpen(false);
          window.scrollTo({ top: 0 });
        }}
      />
    );
  }

  if (activeComplexInfoPage === 'els') {
    return (
      <ElsInfoPage
        onBackToMain={handleCloseComplexInfoPage}
        onExploreElsListings={() => {
          setSelectedComplex('1단지');
          setSelectedDealType('전체');
          handleCloseComplexInfoPage('listings');
        }}
        onInquireEls={() => handleCloseComplexInfoPage('inquiry')}
        onOpenStaffPortal={handleOpenStaffFromComplexPage}
      />
    );
  }

  if (activeComplexInfoPage === 'ricenz') {
    return (
      <RicenzInfoPage
        onBackToMain={handleCloseComplexInfoPage}
        onExploreRicenzListings={() => {
          setSelectedComplex('2단지');
          setSelectedDealType('전체');
          handleCloseComplexInfoPage('listings');
        }}
        onInquireRicenz={() => handleCloseComplexInfoPage('inquiry')}
        onOpenStaffPortal={handleOpenStaffFromComplexPage}
      />
    );
  }

  if (activeComplexInfoPage === 'trizium') {
    return (
      <TriziumInfoPage
        onBackToMain={handleCloseComplexInfoPage}
        onExploreTriziumListings={() => {
          setSelectedComplex('3단지');
          setSelectedDealType('전체');
          handleCloseComplexInfoPage('listings');
        }}
        onInquireTrizium={() => handleCloseComplexInfoPage('inquiry')}
        onOpenStaffPortal={handleOpenStaffFromComplexPage}
      />
    );
  }

  if (activeComplexInfoPage === 'lakepalace') {
    return (
      <LakePalaceInfoPage
        onBackToMain={handleCloseComplexInfoPage}
        onExploreLakePalaceListings={() => {
          setSelectedComplex('4단지');
          setSelectedDealType('전체');
          handleCloseComplexInfoPage('listings');
        }}
        onInquireLakePalace={() => handleCloseComplexInfoPage('inquiry')}
        onOpenStaffPortal={handleOpenStaffFromComplexPage}
      />
    );
  }

  if (activeComplexInfoPage === 'jamsil5') {
    return (
      <Jamsil5InfoPage
        onBackToMain={handleCloseComplexInfoPage}
        onExploreJamsil5Listings={() => {
          setSelectedComplex('5단지');
          setSelectedDealType('재건축');
          handleCloseComplexInfoPage('listings');
        }}
        onInquireJamsil5={() => handleCloseComplexInfoPage('inquiry')}
        onOpenStaffPortal={handleOpenStaffFromComplexPage}
      />
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-beige-100 text-ink-900">
      <Header onNavigateInquiry={() => scrollToSection('inquiry')} />

      <main className="flex-1">
        <HeroSection />

        <ComplexGuideSection
          onExploreComplex={handleExploreComplex}
          onOpenComplexInfo={handleOpenComplexInfoPage}
        />

        <PropertyListingsSection
          listings={mergedListings}
          neonetLoading={neonetLoading}
          neonetSyncedAt={neonetSyncedAt}
          neonetSyncNotice={neonetSyncNotice}
          neonetSyncError={neonetSyncError}
          onSyncCheck={() => void loadNeonetListings(false)}
          onManualSync={() => void loadNeonetListings(true)}
          selectedComplex={selectedComplex}
          onSelectComplex={setSelectedComplex}
          selectedDealType={selectedDealType}
          onSelectDealType={setSelectedDealType}
          savedIds={syncedSavedIds}
          onToggleSave={handleToggleSave}
          onOpenDetail={setActiveListing}
          onInquireListing={handleInquireListing}
        />

        <RealTransactionSection
          onNavigateInquiry={() => scrollToSection('inquiry')}
        />

        <ConsultationSection
          selectedListing={inquiryListing}
          onClearSelectedListing={() => setInquiryListing(null)}
        />

        <LocationSection />
      </main>

      <Footer
        onOpenStaffPortal={() => {
          setStaffPortalOpen(true);
          window.scrollTo({ top: 0 });
        }}
      />

      <PropertyDetailModal
        listing={activeListing}
        isSaved={activeListing ? syncedSavedIds.includes(activeListing.id) : false}
        onToggleSave={handleToggleSave}
        onClose={() => setActiveListing(null)}
        onInquire={handleInquireListing}
      />
    </div>
  );
}

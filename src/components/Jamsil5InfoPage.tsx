import { useState } from 'react';
import { ArrowLeft, ArrowRight, Check, Copy, ExternalLink } from 'lucide-react';
import { ASSETS, OFFICE_INFO } from '../data/jamsilData';
import { HeroLivingScene } from './HeroLivingScene';
import { Footer } from './Footer';

const NAVER_JAMSIL5_URL =
  'https://new.land.naver.com/complexes/639?ms=2AJUQG,3zmwEY,17&a=APT:ABYG:JGC&e=RETAIL';
const JAMSIL5_RTMS_URL = 'https://aptsonpoom.com/explore?danji=A13879102';

type Jamsil5PyeongFilter = '전체' | '34평형' | '35평형' | '36평형';

interface Jamsil5AreaType {
  id: Exclude<Jamsil5PyeongFilter, '전체'>;
  pyeongLabel: string;
  supplyAreaSqm: string;
  exclusiveAreaSqm: string;
  landShareApprox: string;
  households: number;
  ratioPercent: string;
  roomsBaths: string;
  entranceType: string;
  note: string;
}

const JAMSIL5_AREA_TYPES: Jamsil5AreaType[] = [
  {
    id: '34평형',
    pyeongLabel: '34평형 (112㎡)',
    supplyAreaSqm: '112㎡',
    exclusiveAreaSqm: '76.50㎡',
    landShareApprox: '약 23평',
    households: 2280,
    ratioPercent: '58.0%',
    roomsBaths: '방 3~4 / 욕실 1',
    entranceType: '복도식',
    note: '잠실 5단지 전체 세대의 58%를 차지하는 주력 평형으로 거래 유동성과 환금성이 가장 풍부합니다.',
  },
  {
    id: '35평형',
    pyeongLabel: '35평형 (115㎡)',
    supplyAreaSqm: '115㎡',
    exclusiveAreaSqm: '81.75㎡',
    landShareApprox: '약 25평',
    households: 300,
    ratioPercent: '7.6%',
    roomsBaths: '방 3~4 / 욕실 1',
    entranceType: '복도식',
    note: '300세대의 희소 평형으로 36평형과 비슷한 수준의 넉넉한 대지지분을 갖추고 있습니다.',
  },
  {
    id: '36평형',
    pyeongLabel: '36평형 (119㎡ A·B)',
    supplyAreaSqm: '119㎡',
    exclusiveAreaSqm: '82.51㎡ ~ 82.61㎡',
    landShareApprox: '약 25평',
    households: 1350,
    ratioPercent: '34.4%',
    roomsBaths: '방 3~4 / 욕실 1',
    entranceType: '복도식',
    note: 'A타입(600세대)·B타입(750세대)으로 구성된 5단지 최대 평형으로, 대지지분이 커 향후 재건축 대형 평형 배정에 유리합니다.',
  },
];

const BASIC_SPEC_ROWS: { label: string; value: string }[] = [
  { label: '단지명', value: '잠실 주공아파트 5단지 (잠실 5단지)' },
  { label: '도로명 주소', value: '서울특별시 송파구 송파대로 567' },
  { label: '지번 주소', value: '서울특별시 송파구 잠실동 27' },
  { label: '세대수 / 동수', value: '총 3,930세대 / 30개동 (501동 ~ 530동)' },
  { label: '저층 / 최고층', value: '전 동 지상 15층' },
  { label: '사용승인일', value: '1978년 4월 15일' },
  { label: '총 주차대수', value: '2,411대 (세대당 약 0.61대)' },
  { label: '용적률 / 건폐율', value: '용적률 138% / 건폐율 11% (약 10.91%)' },
  { label: '건설사 (시공사)', value: '대한주택공사' },
  { label: '난방 방식 / 연료', value: '지역난방 / 열병합' },
  { label: '현관 구조', value: '전 세대 복도식' },
  { label: '관리사무소', value: '02-422-4005 (재건축 조합 02-416-0871)' },
];

const AREA_FILTER_OPTIONS: Jamsil5PyeongFilter[] = ['전체', '34평형', '35평형', '36평형'];

interface Jamsil5InfoPageProps {
  onBackToMain: (targetSection?: string) => void;
  onExploreJamsil5Listings: () => void;
  onInquireJamsil5: () => void;
  onOpenStaffPortal: () => void;
}

export function Jamsil5InfoPage({
  onBackToMain,
  onExploreJamsil5Listings,
  onInquireJamsil5,
  onOpenStaffPortal,
}: Jamsil5InfoPageProps) {
  const [selectedPyeong, setSelectedPyeong] = useState<Jamsil5PyeongFilter>('전체');
  const [copiedAddress, setCopiedAddress] = useState(false);

  const visibleAreas =
    selectedPyeong === '전체'
      ? JAMSIL5_AREA_TYPES
      : JAMSIL5_AREA_TYPES.filter((item) => item.id === selectedPyeong);

  const handleCopyAddress = async () => {
    try {
      await navigator.clipboard.writeText('서울특별시 송파구 송파대로 567');
      setCopiedAddress(true);
      window.setTimeout(() => setCopiedAddress(false), 2000);
    } catch {
      // Ignore clipboard failures silently
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-beige-100 text-ink-900">
      {/* Top Bar following the 3-zone Top Bar Contract */}
      <header className="sticky top-0 z-40 bg-beige-100/95 backdrop-blur-sm border-b border-black">
        <div className="max-w-7xl mx-auto px-6 lg:px-10 h-20 flex items-center justify-between gap-6 lg:gap-8">
          <button
            type="button"
            onClick={() => onBackToMain()}
            className="inline-flex items-center gap-2.5 font-sans text-xl sm:text-2xl font-bold tracking-tight text-forest-900 hover:text-forest-700 transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <svg
              viewBox="0 0 36 36"
              fill="none"
              aria-hidden="true"
              className="w-7 h-7 text-forest-800 shrink-0"
            >
              <path
                d="M4.5 16.5L18 5.5L31.5 16.5"
                stroke="currentColor"
                strokeWidth="2.4"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <path
                d="M8.5 14V29.5H27.5V14"
                stroke="currentColor"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <path
                d="M15 29.5V21.5C15 20.67 15.67 20 16.5 20H19.5C20.33 20 21 20.67 21 21.5V29.5"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
            <span className="font-[Verdana]">{OFFICE_INFO.brandName}</span>
          </button>

          <nav
            aria-label="잠실 5단지 단지정보 메뉴"
            className="hidden md:flex items-center gap-6 text-[15px] font-medium text-ink-700"
          >
            <a
              href="#jamsil5-overview"
              className="py-1 border-b border-transparent hover:border-forest-800 hover:text-forest-900 transition-colors whitespace-nowrap shrink-0"
            >
              기본 개요
            </a>
            <a
              href="#jamsil5-areas"
              className="py-1 border-b border-transparent hover:border-forest-800 hover:text-forest-900 transition-colors whitespace-nowrap shrink-0"
            >
              면적 · 대지지분
            </a>
            <a
              href="#jamsil5-infra"
              className="py-1 border-b border-transparent hover:border-forest-800 hover:text-forest-900 transition-colors whitespace-nowrap shrink-0"
            >
              학군 · 입지
            </a>
            <a
              href="#jamsil5-office"
              className="py-1 border-b border-transparent hover:border-forest-800 hover:text-forest-900 transition-colors whitespace-nowrap shrink-0"
            >
              재건축 상담
            </a>
          </nav>

          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => onBackToMain('complexes')}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium text-beige-50 bg-forest-800 hover:bg-forest-900 rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>단지 목록으로</span>
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1">
        {/* Hero / Complex Identity Overview */}
        <section className="py-12 lg:py-16 bg-beige-50 border-b border-beige-300/80">
          <div className="max-w-7xl mx-auto px-6 lg:px-10">
            <div className="mb-6 flex items-center gap-2 text-xs sm:text-sm text-ink-500">
              <button
                type="button"
                onClick={() => onBackToMain('complexes')}
                className="hover:text-forest-800 transition-colors cursor-pointer"
              >
                잠실 1~5단지 가이드
              </button>
              <span aria-hidden="true">/</span>
              <span className="text-forest-900 font-medium">잠실 5단지 주공5단지 단지정보</span>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch">
              <div className="lg:col-span-7 flex flex-col justify-between">
                <div>
                  <p className="text-sm font-medium text-forest-700 mb-2">
                    잠실 5단지 · 한강변 대표 재건축 단지정보
                  </p>
                  <h1 className="font-editorial text-3xl sm:text-4xl lg:text-5xl font-semibold text-forest-950 tracking-tight leading-tight text-balance">
                    잠실 주공아파트 5단지
                  </h1>
                  <div className="mt-4 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-sm text-ink-700">
                    <span>서울특별시 송파구 송파대로 567 (잠실동 27)</span>
                    <span aria-hidden="true">·</span>
                    <span className="tabular-nums">3,930세대 (30개동)</span>
                    <span aria-hidden="true">·</span>
                    <span className="tabular-nums">1978.04.15 사용승인</span>
                  </div>
                  <p className="mt-5 text-[15px] sm:text-base text-ink-700 leading-relaxed max-w-2xl">
                    2·8호선 잠실역 초역세권과 잠실한강공원을 동시에 품은 대한민국 대표 재건축
                    랜드마크 단지입니다. 138%의 낮은 기존 용적률과 약 23~25평의 넓은 대지지분,
                    롯데월드타워·잠실 중심 상업지구 직결 입지로 독보적인 미래 가치를 지니고
                    있습니다.
                  </p>
                </div>

                <div className="mt-8 flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={onExploreJamsil5Listings}
                    className="inline-flex items-center gap-2 px-5 py-3 text-sm font-medium text-beige-50 bg-forest-800 hover:bg-forest-900 rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <span>5단지 재건축 매물 보기</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>

                  <a
                    href={JAMSIL5_RTMS_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-4 py-3 text-sm font-medium text-forest-900 bg-beige-100 hover:bg-beige-200 border border-beige-300 rounded-md transition-colors whitespace-nowrap shrink-0"
                  >
                    <span>실거래가 조회</span>
                    <ExternalLink className="w-4 h-4" />
                  </a>

                  <a
                    href={NAVER_JAMSIL5_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-4 py-3 text-sm font-medium text-ink-700 hover:text-forest-900 transition-colors whitespace-nowrap shrink-0"
                  >
                    <span>네이버 부동산 원문</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                </div>
              </div>

              <div className="lg:col-span-5 min-h-[240px] lg:min-h-[320px] rounded-lg overflow-hidden border border-beige-300 bg-beige-200">
                <HeroLivingScene
                  src={ASSETS.hanriverView}
                  alt="잠실 5단지 인근 한강변 전경"
                  fallbackTitle="잠실 주공 5단지"
                  variant="hanriver"
                />
              </div>
            </div>

            {/* 4-Column Key Complex Metrics Strip */}
            <dl className="mt-10 grid grid-cols-2 lg:grid-cols-4 border border-beige-300 bg-beige-100 rounded-lg divide-y lg:divide-y-0 lg:divide-x divide-beige-300">
              <div className="p-5 sm:p-6">
                <dt className="text-xs font-medium text-forest-700 mb-1.5">총 세대수 · 동수</dt>
                <dd className="font-editorial text-2xl sm:text-3xl font-semibold text-forest-950 tabular-nums">
                  3,930세대
                </dd>
                <p className="mt-1 text-xs text-ink-500 tabular-nums">총 30개동 (501~530동)</p>
              </div>
              <div className="p-5 sm:p-6">
                <dt className="text-xs font-medium text-forest-700 mb-1.5">층수 · 준공</dt>
                <dd className="font-editorial text-2xl sm:text-3xl font-semibold text-forest-950 tabular-nums">
                  15층 · 1978
                </dd>
                <p className="mt-1 text-xs text-ink-500 tabular-nums">전 동 지상 15층 · 복도식</p>
              </div>
              <div className="p-5 sm:p-6">
                <dt className="text-xs font-medium text-forest-700 mb-1.5">용적률 · 건폐율</dt>
                <dd className="font-editorial text-2xl sm:text-3xl font-semibold text-forest-950 tabular-nums">
                  138% / 11%
                </dd>
                <p className="mt-1 text-xs text-ink-500">우수한 재건축 사업성 기반</p>
              </div>
              <div className="p-5 sm:p-6">
                <dt className="text-xs font-medium text-forest-700 mb-1.5">평균 대지지분</dt>
                <dd className="font-editorial text-2xl sm:text-3xl font-semibold text-forest-950 tabular-nums">
                  약 23~25평
                </dd>
                <p className="mt-1 text-xs text-ink-500 tabular-nums">총 주차 2,411대 (0.61대/세대)</p>
              </div>
            </dl>
          </div>
        </section>

        {/* 01. Basic Complex Specification Table (Naver Land 단지정보) */}
        <section
          id="jamsil5-overview"
          className="py-14 lg:py-20 bg-beige-100 border-b border-beige-300/80"
        >
          <div className="max-w-7xl mx-auto px-6 lg:px-10">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
              <div>
                <p className="text-sm font-medium text-forest-700 mb-2 tabular-nums">
                  01. 기본 단지정보
                </p>
                <h2 className="font-editorial text-2xl sm:text-3xl font-semibold text-forest-950 tracking-tight">
                  잠실 주공 5단지 건축 · 관리 개요
                </h2>
              </div>

              <button
                type="button"
                onClick={handleCopyAddress}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs sm:text-sm font-medium text-forest-900 bg-beige-50 hover:bg-beige-200 border border-beige-300 rounded-md transition-colors cursor-pointer self-start sm:self-auto whitespace-nowrap"
              >
                {copiedAddress ? (
                  <>
                    <Check className="w-4 h-4 text-forest-700" />
                    <span>도로명 주소 복사됨</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-4 h-4" />
                    <span>단지 도로명 주소 복사</span>
                  </>
                )}
              </button>
            </div>

            <div className="bg-beige-50 border border-beige-300 rounded-lg overflow-hidden">
              <dl className="grid grid-cols-1 md:grid-cols-2 divide-y divide-beige-200">
                {BASIC_SPEC_ROWS.map((row, idx) => (
                  <div
                    key={row.label}
                    className={`flex flex-col sm:flex-row sm:items-baseline gap-1 sm:gap-5 px-6 py-4 ${
                      idx % 2 === 1 ? 'md:border-l md:border-beige-200' : ''
                    }`}
                  >
                    <dt className="text-xs sm:text-sm font-medium text-forest-700 sm:w-32 shrink-0">
                      {row.label}
                    </dt>
                    <dd className="text-sm sm:text-[15px] font-medium text-ink-900 tabular-nums">
                      {row.value}
                    </dd>
                  </div>
                ))}
              </dl>
            </div>
          </div>
        </section>

        {/* 02. Area & Land Share Composition (Naver Land 면적정보) */}
        <section
          id="jamsil5-areas"
          className="py-14 lg:py-20 bg-beige-50 border-b border-beige-300/80"
        >
          <div className="max-w-7xl mx-auto px-6 lg:px-10">
            <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-8">
              <div>
                <p className="text-sm font-medium text-forest-700 mb-2 tabular-nums">
                  02. 면적별 세대 구성 · 대지지분
                </p>
                <h2 className="font-editorial text-2xl sm:text-3xl font-semibold text-forest-950 tracking-tight">
                  평형별 공급·전용면적 및 대지지분 현황
                </h2>
                <p className="mt-2 text-sm text-ink-700">
                  잠실 5단지는 34평·35평·36평 중대형 3개 평형대로만 구성되어 있으며, 전 평형
                  대지지분이 23~25평대로 매우 넉넉합니다.
                </p>
              </div>

              <div
                role="tablist"
                aria-label="평형 필터"
                className="flex flex-wrap items-center gap-1 p-1 bg-beige-200/70 rounded-lg self-start lg:self-auto"
              >
                {AREA_FILTER_OPTIONS.map((option) => {
                  const active = selectedPyeong === option;
                  return (
                    <button
                      key={option}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => setSelectedPyeong(option)}
                      className={`px-3.5 py-2 text-xs sm:text-sm font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                        active
                          ? 'bg-forest-800 text-beige-50'
                          : 'text-ink-700 hover:text-forest-950'
                      }`}
                    >
                      {option}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="bg-beige-100 border border-beige-300 rounded-lg overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-beige-300 bg-beige-200/60 text-xs font-semibold text-forest-900">
                      <th className="py-4 px-5 whitespace-nowrap">평형 구분</th>
                      <th className="py-4 px-5 whitespace-nowrap">공급면적</th>
                      <th className="py-4 px-5 whitespace-nowrap">전용면적</th>
                      <th className="py-4 px-5 whitespace-nowrap">대지지분 (참고)</th>
                      <th className="py-4 px-5 whitespace-nowrap">세대수 (비중)</th>
                      <th className="py-4 px-5 whitespace-nowrap">방 / 욕실</th>
                      <th className="py-4 px-5 min-w-[240px]">평형 특징</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-beige-300/70 text-sm">
                    {visibleAreas.map((area) => (
                      <tr key={area.id} className="hover:bg-beige-50/90 transition-colors">
                        <td className="py-4 px-5 font-semibold text-forest-950 whitespace-nowrap">
                          {area.pyeongLabel}
                        </td>
                        <td className="py-4 px-5 text-ink-700 tabular-nums whitespace-nowrap">
                          {area.supplyAreaSqm}
                        </td>
                        <td className="py-4 px-5 font-medium text-ink-900 tabular-nums whitespace-nowrap">
                          {area.exclusiveAreaSqm}
                        </td>
                        <td className="py-4 px-5 font-semibold text-forest-800 tabular-nums whitespace-nowrap">
                          {area.landShareApprox}
                        </td>
                        <td className="py-4 px-5 text-ink-900 tabular-nums whitespace-nowrap">
                          <span className="font-semibold">
                            {area.households.toLocaleString()}세대
                          </span>
                          <span className="ml-1.5 text-xs text-ink-500">({area.ratioPercent})</span>
                        </td>
                        <td className="py-4 px-5 text-ink-700 tabular-nums whitespace-nowrap">
                          {area.roomsBaths}
                        </td>
                        <td className="py-4 px-5 text-xs sm:text-sm text-ink-700 leading-relaxed">
                          {area.note}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <p className="mt-4 text-xs text-ink-500 leading-relaxed">
              ※ 대지지분 및 권리가액은 등기부등본·동별 대지권 비율·재건축 감정평가 결과에 따라
              세부 차이가 있으며, 매수 시 조합원 지위 승계 요건 확인이 필수입니다.
            </p>
          </div>
        </section>

        {/* 03. Schools, Transit & Redevelopment Core Strengths */}
        <section
          id="jamsil5-infra"
          className="py-14 lg:py-20 bg-beige-100 border-b border-beige-300/80"
        >
          <div className="max-w-7xl mx-auto px-6 lg:px-10">
            <div className="max-w-2xl mb-10">
              <p className="text-sm font-medium text-forest-700 mb-2 tabular-nums">
                03. 학군 · 교통 · 입지 환경
              </p>
              <h2 className="font-editorial text-2xl sm:text-3xl font-semibold text-forest-950 tracking-tight">
                잠실 5단지 핵심 입지 및 인프라
              </h2>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 lg:gap-8">
              {/* Education */}
              <article className="bg-beige-50 border border-beige-300 rounded-lg p-7">
                <p className="text-xs font-semibold text-forest-700 mb-2">학군 정보</p>
                <h3 className="font-editorial text-xl font-semibold text-forest-950 pb-4 border-b border-beige-200">
                  단지 내 신천초 · 우수 통학권
                </h3>
                <dl className="mt-5 space-y-4 text-sm">
                  <div>
                    <dt className="text-xs text-forest-700 font-medium mb-1">배정 초등학교</dt>
                    <dd className="text-ink-900 font-medium">
                      서울신천초등학교 (단지 내 위치)
                    </dd>
                    <p className="mt-0.5 text-xs text-ink-500">
                      안전한 도보 통학권과 송파 핵심 학원가 인접
                    </p>
                  </div>
                  <div>
                    <dt className="text-xs text-forest-700 font-medium mb-1">인근 중·고등학교</dt>
                    <dd className="text-ink-900 font-medium">
                      잠실중 · 잠신중 · 잠실고 · 잠신고 인접
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs text-forest-700 font-medium mb-1">재건축 교육 계획</dt>
                    <dd className="text-ink-900 font-medium">
                      신규 대단지 규모에 맞춘 교육·커뮤니티 시설 확충 추진
                    </dd>
                  </div>
                </dl>
              </article>

              {/* Transit */}
              <article className="bg-beige-50 border border-beige-300 rounded-lg p-7">
                <p className="text-xs font-semibold text-forest-700 mb-2">교통 여건</p>
                <h3 className="font-editorial text-xl font-semibold text-forest-950 pb-4 border-b border-beige-200">
                  잠실역 초역세권 · 광역 교통 허브
                </h3>
                <dl className="mt-5 space-y-4 text-sm">
                  <div>
                    <dt className="text-xs text-forest-700 font-medium mb-1">2·8호선 잠실역</dt>
                    <dd className="text-ink-900 font-medium">
                      단지 남동측 출구 바로 인접 (초역세권 직결)
                    </dd>
                    <p className="mt-0.5 text-xs text-ink-500">
                      잠실 광역환승센터를 통한 강남·도심·수도권 광역버스 직통
                    </p>
                  </div>
                  <div>
                    <dt className="text-xs text-forest-700 font-medium mb-1">인접 노선</dt>
                    <dd className="text-ink-900 font-medium">
                      2호선 잠실새내역 도보권 · 올림픽대로·잠실대교 직결
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs text-forest-700 font-medium mb-1">업무지구 접근</dt>
                    <dd className="text-ink-900 font-medium">
                      삼성·강남·판교·여의도 등 서울 주요 업무권 최상 접근성
                    </dd>
                  </div>
                </dl>
              </article>

              {/* Living & Redevelopment */}
              <article className="bg-beige-50 border border-beige-300 rounded-lg p-7">
                <p className="text-xs font-semibold text-forest-700 mb-2">한강 · 중심 상권</p>
                <h3 className="font-editorial text-xl font-semibold text-forest-950 pb-4 border-b border-beige-200">
                  한강변 초고층 재건축 입지
                </h3>
                <dl className="mt-5 space-y-4 text-sm">
                  <div>
                    <dt className="text-xs text-forest-700 font-medium mb-1">한강 생활권</dt>
                    <dd className="text-ink-900 font-medium">
                      잠실한강공원 단지 북측 바로 인접
                    </dd>
                    <p className="mt-0.5 text-xs text-ink-500">
                      향후 한강변 초고층 랜드마크 조망권 기대
                    </p>
                  </div>
                  <div>
                    <dt className="text-xs text-forest-700 font-medium mb-1">쇼핑 · 문화 인프라</dt>
                    <dd className="text-ink-900 font-medium">
                      롯데월드타워 · 롯데백화점 · 롯데월드몰 · 석촌호수 바로 앞
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs text-forest-700 font-medium mb-1">의료 · 편의</dt>
                    <dd className="text-ink-900 font-medium">
                      서울아산병원 · 홈플러스 · 잠실역 지하상권 도보 이용
                    </dd>
                  </div>
                </dl>
              </article>
            </div>
          </div>
        </section>

        {/* 04. Reconstruction Advisory Banner */}
        <section id="jamsil5-office" className="py-14 lg:py-20 bg-beige-50">
          <div className="max-w-7xl mx-auto px-6 lg:px-10">
            <div className="bg-forest-900 text-beige-50 rounded-lg p-8 sm:p-10 lg:p-12 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
              <div className="lg:col-span-7">
                <p className="text-xs sm:text-sm text-beige-300 mb-2">
                  잠실 5단지 재건축 정밀 브리핑 · {OFFICE_INFO.brandName}
                </p>
                <h2 className="font-editorial text-2xl sm:text-3xl font-semibold text-beige-50 tracking-tight">
                  조합원 지위 승계 가능 여부부터
                  <br className="hidden sm:inline" /> 평형별 대지지분·분담금까지 꼼꼼히 점검합니다
                </h2>
                <p className="mt-4 text-sm sm:text-[15px] text-beige-200/90 leading-relaxed max-w-xl">
                  잠실 5단지 거래는 10년 보유·5년 거주 등 조합원 지위 양도 예외 요건 확인과
                  단계별 자금 계획이 가장 중요합니다. {OFFICE_INFO.brandName}에서 검증된 승계 가능
                  매물과 세무·법무 체크리스트를 함께 안내해 드립니다.
                </p>
                <div className="mt-5 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs sm:text-sm text-beige-200 tabular-nums">
                  <span>TEL {OFFICE_INFO.tel}</span>
                  <span aria-hidden="true">·</span>
                  <span>H.P {OFFICE_INFO.mobile}</span>
                  <span aria-hidden="true">·</span>
                  <span>{OFFICE_INFO.hoursWeekday}</span>
                </div>
              </div>

              <div className="lg:col-span-5 flex flex-col sm:flex-row lg:flex-col xl:flex-row lg:justify-end gap-3">
                <button
                  type="button"
                  onClick={onExploreJamsil5Listings}
                  className="inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-medium bg-beige-100 text-forest-950 hover:bg-beige-50 rounded-md transition-colors cursor-pointer whitespace-nowrap"
                >
                  <span>5단지 재건축 매물 보기</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={onInquireJamsil5}
                  className="inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-medium text-beige-100 border border-forest-600 hover:bg-forest-800 rounded-md transition-colors cursor-pointer whitespace-nowrap"
                >
                  <span>재건축 상담 신청</span>
                </button>
              </div>
            </div>
          </div>
        </section>
      </main>

      <Footer onOpenStaffPortal={onOpenStaffPortal} />
    </div>
  );
}

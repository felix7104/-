import { useState } from 'react';
import { ArrowLeft, ArrowRight, Check, Copy, ExternalLink } from 'lucide-react';
import { ASSETS, OFFICE_INFO } from '../data/jamsilData';
import { HeroLivingScene } from './HeroLivingScene';
import { Footer } from './Footer';

const NAVER_LAKEPALACE_URL =
  'https://new.land.naver.com/complexes/15011?ms=2AJFIr,3zmzrI,17&a=APT:ABYG:JGC&e=RETAIL';
const LAKEPALACE_RTMS_URL = 'https://aptsonpoom.com/explore?danji=A13822001';

type LakePalacePyeongFilter = '전체' | '26평형' | '34평형' | '43평형' | '50평형';

interface LakePalaceAreaType {
  id: Exclude<LakePalacePyeongFilter, '전체'>;
  pyeongLabel: string;
  supplyAreaSqm: string;
  exclusiveAreaSqm: string;
  households: number;
  ratioPercent: string;
  roomsBaths: string;
  entranceType: string;
  note: string;
}

const LAKEPALACE_AREA_TYPES: LakePalaceAreaType[] = [
  {
    id: '26평형',
    pyeongLabel: '26평형 (86㎡)',
    supplyAreaSqm: '86.43㎡',
    exclusiveAreaSqm: '59.97㎡',
    households: 536,
    ratioPercent: '20.0%',
    roomsBaths: '방 3 / 욕실 2',
    entranceType: '계단식',
    note: '석촌호수 생활권과 송전초 학군을 합리적인 면적으로 누릴 수 있어 신혼부부·3인 가족 선호도가 높습니다.',
  },
  {
    id: '34평형',
    pyeongLabel: '34평형 (114㎡)',
    supplyAreaSqm: '114.80㎡',
    exclusiveAreaSqm: '84.82㎡',
    households: 1012,
    ratioPercent: '37.8%',
    roomsBaths: '방 3 / 욕실 2',
    entranceType: '계단식',
    note: '레이크팰리스에서 가장 많은 세대를 차지하는 주력 평형으로, 넓은 거실 폭과 조용한 단지 배치가 돋보입니다.',
  },
  {
    id: '43평형',
    pyeongLabel: '43평형 (144㎡)',
    supplyAreaSqm: '144.32㎡',
    exclusiveAreaSqm: '116.19㎡',
    households: 678,
    ratioPercent: '25.3%',
    roomsBaths: '방 4 / 욕실 2',
    entranceType: '계단식',
    note: '전체 세대의 4분의 1 이상을 차지하는 핵심 중대형 평형으로, 일부 동·라인에서 석촌호수 사계절 조망이 가능합니다.',
  },
  {
    id: '50평형',
    pyeongLabel: '50평형 (166~167㎡)',
    supplyAreaSqm: '166.86㎡ ~ 167.90㎡',
    exclusiveAreaSqm: '135.82㎡ ~ 136.74㎡',
    households: 452,
    ratioPercent: '16.9%',
    roomsBaths: '방 4 / 욕실 2',
    entranceType: '계단식',
    note: '석촌호수 전면 동 라인 위주로 배치된 프리미엄 대형 평형으로, 쾌적한 실거주 만족도와 희소성이 높습니다.',
  },
];

const BASIC_SPEC_ROWS: { label: string; value: string }[] = [
  { label: '단지명', value: '잠실 레이크팰리스 (구 잠실주공 4단지 재건축)' },
  { label: '도로명 주소', value: '서울특별시 송파구 잠실로 88' },
  { label: '지번 주소', value: '서울특별시 송파구 잠실동 44' },
  { label: '세대수 / 동수', value: '총 2,678세대 / 35개동 (101동 ~ 135동)' },
  { label: '저층 / 최고층', value: '최저 19층 / 최고 32층 (지하 2층)' },
  { label: '사용승인일', value: '2006년 12월 28일' },
  { label: '총 주차대수', value: '4,113대 (세대당 약 1.53대)' },
  { label: '용적률 / 건폐율', value: '용적률 273% / 건폐율 14%' },
  { label: '건설사 (시공사)', value: '삼성물산(주) · GS건설(주)' },
  { label: '난방 방식 / 연료', value: '지역난방 / 열병합' },
  { label: '현관 구조', value: '전 세대 계단식' },
  { label: '관리사무소', value: '02-2147-1000 (FAX 02-2147-1005)' },
];

const AREA_FILTER_OPTIONS: LakePalacePyeongFilter[] = [
  '전체',
  '26평형',
  '34평형',
  '43평형',
  '50평형',
];

interface LakePalaceInfoPageProps {
  onBackToMain: (targetSection?: string) => void;
  onExploreLakePalaceListings: () => void;
  onInquireLakePalace: () => void;
  onOpenStaffPortal: () => void;
}

export function LakePalaceInfoPage({
  onBackToMain,
  onExploreLakePalaceListings,
  onInquireLakePalace,
  onOpenStaffPortal,
}: LakePalaceInfoPageProps) {
  const [selectedPyeong, setSelectedPyeong] = useState<LakePalacePyeongFilter>('전체');
  const [copiedAddress, setCopiedAddress] = useState(false);

  const visibleAreas =
    selectedPyeong === '전체'
      ? LAKEPALACE_AREA_TYPES
      : LAKEPALACE_AREA_TYPES.filter((item) => item.id === selectedPyeong);

  const handleCopyAddress = async () => {
    try {
      await navigator.clipboard.writeText('서울특별시 송파구 잠실로 88');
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
            aria-label="레이크팰리스 단지정보 메뉴"
            className="hidden md:flex items-center gap-6 text-[15px] font-medium text-ink-700"
          >
            <a
              href="#lakepalace-overview"
              className="py-1 border-b border-transparent hover:border-forest-800 hover:text-forest-900 transition-colors whitespace-nowrap shrink-0"
            >
              기본 개요
            </a>
            <a
              href="#lakepalace-areas"
              className="py-1 border-b border-transparent hover:border-forest-800 hover:text-forest-900 transition-colors whitespace-nowrap shrink-0"
            >
              면적별 구성
            </a>
            <a
              href="#lakepalace-infra"
              className="py-1 border-b border-transparent hover:border-forest-800 hover:text-forest-900 transition-colors whitespace-nowrap shrink-0"
            >
              학군 · 교통
            </a>
            <a
              href="#lakepalace-office"
              className="py-1 border-b border-transparent hover:border-forest-800 hover:text-forest-900 transition-colors whitespace-nowrap shrink-0"
            >
              현장 상담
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
              <span className="text-forest-900 font-medium">잠실 4단지 레이크팰리스 단지정보</span>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch">
              <div className="lg:col-span-7 flex flex-col justify-between">
                <div>
                  <p className="text-sm font-medium text-forest-700 mb-2">
                    잠실 4단지 · 아파트 단지정보
                  </p>
                  <h1 className="font-editorial text-3xl sm:text-4xl lg:text-5xl font-semibold text-forest-950 tracking-tight leading-tight text-balance">
                    잠실 레이크팰리스
                  </h1>
                  <div className="mt-4 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-sm text-ink-700">
                    <span>서울특별시 송파구 잠실로 88 (잠실동 44)</span>
                    <span aria-hidden="true">·</span>
                    <span className="tabular-nums">2,678세대 (35개동)</span>
                    <span aria-hidden="true">·</span>
                    <span className="tabular-nums">2006.12.28 사용승인</span>
                  </div>
                  <p className="mt-5 text-[15px] sm:text-base text-ink-700 leading-relaxed max-w-2xl">
                    석촌호수 서호와 바로 마주한 잠실 대표 호수 조망 단지입니다. 중대형(43·50평형)
                    비중이 42% 이상으로 높고, 세대당 1.53대의 넉넉한 주차 공간과 14%의 낮은 건폐율,
                    단지 내 서울송전초등학교를 품어 실거주 만족도가 매우 뛰어납니다.
                  </p>
                </div>

                <div className="mt-8 flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={onExploreLakePalaceListings}
                    className="inline-flex items-center gap-2 px-5 py-3 text-sm font-medium text-beige-50 bg-forest-800 hover:bg-forest-900 rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <span>레이크팰리스 매물 보기</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>

                  <a
                    href={LAKEPALACE_RTMS_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-4 py-3 text-sm font-medium text-forest-900 bg-beige-100 hover:bg-beige-200 border border-beige-300 rounded-md transition-colors whitespace-nowrap shrink-0"
                  >
                    <span>실거래가 조회</span>
                    <ExternalLink className="w-4 h-4" />
                  </a>

                  <a
                    href={NAVER_LAKEPALACE_URL}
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
                  src={ASSETS.heroSeokchon}
                  alt="잠실 4단지 레이크팰리스 인근 석촌호수 전경"
                  fallbackTitle="잠실 레이크팰리스"
                  variant="seokchon-calm"
                />
              </div>
            </div>

            {/* 4-Column Key Complex Metrics Strip */}
            <dl className="mt-10 grid grid-cols-2 lg:grid-cols-4 border border-beige-300 bg-beige-100 rounded-lg divide-y lg:divide-y-0 lg:divide-x divide-beige-300">
              <div className="p-5 sm:p-6">
                <dt className="text-xs font-medium text-forest-700 mb-1.5">총 세대수 · 동수</dt>
                <dd className="font-editorial text-2xl sm:text-3xl font-semibold text-forest-950 tabular-nums">
                  2,678세대
                </dd>
                <p className="mt-1 text-xs text-ink-500 tabular-nums">총 35개동 (101~135동)</p>
              </div>
              <div className="p-5 sm:p-6">
                <dt className="text-xs font-medium text-forest-700 mb-1.5">층수 구성</dt>
                <dd className="font-editorial text-2xl sm:text-3xl font-semibold text-forest-950 tabular-nums">
                  19~32층
                </dd>
                <p className="mt-1 text-xs text-ink-500 tabular-nums">지하 2층 · 전 세대 계단식</p>
              </div>
              <div className="p-5 sm:p-6">
                <dt className="text-xs font-medium text-forest-700 mb-1.5">총 주차대수</dt>
                <dd className="font-editorial text-2xl sm:text-3xl font-semibold text-forest-950 tabular-nums">
                  4,113대
                </dd>
                <p className="mt-1 text-xs text-ink-500 tabular-nums">세대당 약 1.53대 (잠실 최상급)</p>
              </div>
              <div className="p-5 sm:p-6">
                <dt className="text-xs font-medium text-forest-700 mb-1.5">용적률 · 건폐율</dt>
                <dd className="font-editorial text-2xl sm:text-3xl font-semibold text-forest-950 tabular-nums">
                  273% / 14%
                </dd>
                <p className="mt-1 text-xs text-ink-500">넓은 동간 거리 · 석촌호수 인접</p>
              </div>
            </dl>
          </div>
        </section>

        {/* 01. Basic Complex Specification Table (Naver Land 단지정보) */}
        <section
          id="lakepalace-overview"
          className="py-14 lg:py-20 bg-beige-100 border-b border-beige-300/80"
        >
          <div className="max-w-7xl mx-auto px-6 lg:px-10">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
              <div>
                <p className="text-sm font-medium text-forest-700 mb-2 tabular-nums">
                  01. 기본 단지정보
                </p>
                <h2 className="font-editorial text-2xl sm:text-3xl font-semibold text-forest-950 tracking-tight">
                  레이크팰리스 건축 · 관리 개요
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

        {/* 02. Area & Household Composition (Naver Land 면적정보) */}
        <section
          id="lakepalace-areas"
          className="py-14 lg:py-20 bg-beige-50 border-b border-beige-300/80"
        >
          <div className="max-w-7xl mx-auto px-6 lg:px-10">
            <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-8">
              <div>
                <p className="text-sm font-medium text-forest-700 mb-2 tabular-nums">
                  02. 면적별 세대 구성
                </p>
                <h2 className="font-editorial text-2xl sm:text-3xl font-semibold text-forest-950 tracking-tight">
                  평형별 공급·전용면적 및 세대수
                </h2>
                <p className="mt-2 text-sm text-ink-700">
                  레이크팰리스는 26평·34평·43평·50평으로 구성되며, 43~50평형 중대형 비중이
                  42.2%로 잠실 1~4단지 중 가장 여유로운 평형 구성을 갖췄습니다.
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
                      <th className="py-4 px-5 whitespace-nowrap">세대수 (비중)</th>
                      <th className="py-4 px-5 whitespace-nowrap">방 / 욕실</th>
                      <th className="py-4 px-5 whitespace-nowrap">현관구조</th>
                      <th className="py-4 px-5 min-w-[260px]">평형 특징</th>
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
                        <td className="py-4 px-5 text-ink-900 tabular-nums whitespace-nowrap">
                          <span className="font-semibold">
                            {area.households.toLocaleString()}세대
                          </span>
                          <span className="ml-1.5 text-xs text-ink-500">({area.ratioPercent})</span>
                        </td>
                        <td className="py-4 px-5 text-ink-700 tabular-nums whitespace-nowrap">
                          {area.roomsBaths}
                        </td>
                        <td className="py-4 px-5 text-ink-700 whitespace-nowrap">
                          {area.entranceType}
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
              ※ 공급·전용면적 및 세대수는 건축물대장 및 공동주택 정보 기준이며, 50평형 세대수에는
              특수 대형(51평형 1세대)이 포함되어 있습니다.
            </p>
          </div>
        </section>

        {/* 03. Schools, Transit & Residential Environment */}
        <section
          id="lakepalace-infra"
          className="py-14 lg:py-20 bg-beige-100 border-b border-beige-300/80"
        >
          <div className="max-w-7xl mx-auto px-6 lg:px-10">
            <div className="max-w-2xl mb-10">
              <p className="text-sm font-medium text-forest-700 mb-2 tabular-nums">
                03. 학군 · 교통 · 입지 환경
              </p>
              <h2 className="font-editorial text-2xl sm:text-3xl font-semibold text-forest-950 tracking-tight">
                레이크팰리스 생활 인프라 상세
              </h2>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 lg:gap-8">
              {/* Education */}
              <article className="bg-beige-50 border border-beige-300 rounded-lg p-7">
                <p className="text-xs font-semibold text-forest-700 mb-2">학군 정보</p>
                <h3 className="font-editorial text-xl font-semibold text-forest-950 pb-4 border-b border-beige-200">
                  단지 내 송전초 · 안정적 학군
                </h3>
                <dl className="mt-5 space-y-4 text-sm">
                  <div>
                    <dt className="text-xs text-forest-700 font-medium mb-1">배정 초등학교</dt>
                    <dd className="text-ink-900 font-medium">
                      서울송전초등학교 (단지 내 위치)
                    </dd>
                    <p className="mt-0.5 text-xs text-ink-500">
                      횡단보도 없이 안전하게 통학 가능한 쾌적한 초품아 단지
                    </p>
                  </div>
                  <div>
                    <dt className="text-xs text-forest-700 font-medium mb-1">인근 중학교</dt>
                    <dd className="text-ink-900 font-medium">잠신중 · 잠실중 · 신천중</dd>
                  </div>
                  <div>
                    <dt className="text-xs text-forest-700 font-medium mb-1">인근 고등학교</dt>
                    <dd className="text-ink-900 font-medium">
                      영동일고 · 잠신고 · 잠실고 인접
                    </dd>
                  </div>
                </dl>
              </article>

              {/* Transit */}
              <article className="bg-beige-50 border border-beige-300 rounded-lg p-7">
                <p className="text-xs font-semibold text-forest-700 mb-2">교통 여건</p>
                <h3 className="font-editorial text-xl font-semibold text-forest-950 pb-4 border-b border-beige-200">
                  2·8·9호선 멀티 생활권
                </h3>
                <dl className="mt-5 space-y-4 text-sm">
                  <div>
                    <dt className="text-xs text-forest-700 font-medium mb-1">2·8호선 잠실역</dt>
                    <dd className="text-ink-900 font-medium">
                      도보권 이용 · 광역버스 환승센터 직결
                    </dd>
                    <p className="mt-0.5 text-xs text-ink-500">
                      2호선 잠실새내역도 도보 이용 가능한 편리한 동선
                    </p>
                  </div>
                  <div>
                    <dt className="text-xs text-forest-700 font-medium mb-1">9호선 석촌고분역</dt>
                    <dd className="text-ink-900 font-medium">
                      단지 남측 도보권 (강남·여의도 방면 편리)
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs text-forest-700 font-medium mb-1">주요 도로망</dt>
                    <dd className="text-ink-900 font-medium">
                      송파대로 · 백제고분로 · 올림픽대로 진입 우수
                    </dd>
                  </div>
                </dl>
              </article>

              {/* Living & Placement */}
              <article className="bg-beige-50 border border-beige-300 rounded-lg p-7">
                <p className="text-xs font-semibold text-forest-700 mb-2">조망 · 생활 인프라</p>
                <h3 className="font-editorial text-xl font-semibold text-forest-950 pb-4 border-b border-beige-200">
                  석촌호수 바로 앞 · 프리미엄 주거
                </h3>
                <dl className="mt-5 space-y-4 text-sm">
                  <div>
                    <dt className="text-xs text-forest-700 font-medium mb-1">석촌호수 생활권</dt>
                    <dd className="text-ink-900 font-medium">
                      석촌호수(서호) 도로 건너 바로 앞 위치
                    </dd>
                    <p className="mt-0.5 text-xs text-ink-500">
                      사계절 호수 산책과 일부 동·라인 탁 트인 호수 조망
                    </p>
                  </div>
                  <div>
                    <dt className="text-xs text-forest-700 font-medium mb-1">쇼핑 · 문화</dt>
                    <dd className="text-ink-900 font-medium">
                      롯데백화점 · 롯데월드몰 · 롯데월드타워 도보권
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs text-forest-700 font-medium mb-1">주차 · 쾌적성</dt>
                    <dd className="text-ink-900 font-medium">
                      세대당 1.53대 넉넉한 주차 및 낮은 건폐율(14%)
                    </dd>
                  </div>
                </dl>
              </article>
            </div>
          </div>
        </section>

        {/* 04. Brokerage Advisory Banner */}
        <section id="lakepalace-office" className="py-14 lg:py-20 bg-beige-50">
          <div className="max-w-7xl mx-auto px-6 lg:px-10">
            <div className="bg-forest-900 text-beige-50 rounded-lg p-8 sm:p-10 lg:p-12 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
              <div className="lg:col-span-7">
                <p className="text-xs sm:text-sm text-beige-300 mb-2">
                  잠실 1~5단지 전문 중개 · 잠실새내역 2번출구 10m
                </p>
                <h2 className="font-editorial text-2xl sm:text-3xl font-semibold text-beige-50 tracking-tight">
                  레이크팰리스 석촌호수 조망 라인과
                  <br className="hidden sm:inline" /> 중대형 실매물을 꼼꼼하게 안내해 드립니다
                </h2>
                <p className="mt-4 text-sm sm:text-[15px] text-beige-200/90 leading-relaxed max-w-xl">
                  101동~135동 중 석촌호수 전면 조망 동과 조용한 내부 로열동은 시세와 매물 희소성이
                  뚜렷하게 다릅니다. {OFFICE_INFO.brandName}에서 실거주 조건에 꼭 맞는 매물을
                  비교해 드립니다.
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
                  onClick={onExploreLakePalaceListings}
                  className="inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-medium bg-beige-100 text-forest-950 hover:bg-beige-50 rounded-md transition-colors cursor-pointer whitespace-nowrap"
                >
                  <span>레이크팰리스 매물 보기</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={onInquireLakePalace}
                  className="inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-medium text-beige-100 border border-forest-600 hover:bg-forest-800 rounded-md transition-colors cursor-pointer whitespace-nowrap"
                >
                  <span>간편 상담 신청</span>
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

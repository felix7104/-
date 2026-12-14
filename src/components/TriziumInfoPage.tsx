import { useState } from 'react';
import { ArrowLeft, ArrowRight, Check, Copy, ExternalLink } from 'lucide-react';
import { ASSETS, OFFICE_INFO } from '../data/jamsilData';
import { ResilientImage } from './ResilientImage';
import { Footer } from './Footer';

const NAVER_TRIZIUM_URL =
  'https://new.land.naver.com/complexes/19127?ms=2AJAoh,3zmaTq,14&a=APT:ABYG:JGC&e=RETAIL';
const TRIZIUM_RTMS_URL = 'https://aptsonpoom.com/explore?danji=A13822002';

type PyeongFilter = '전체' | '25평형' | '33평형' | '43평형' | '54평형';

interface TriziumAreaType {
  id: Exclude<PyeongFilter, '전체'>;
  pyeongLabel: string;
  supplyAreaSqm: string;
  exclusiveAreaSqm: string;
  households: number;
  ratioPercent: string;
  roomsBaths: string;
  entranceType: string;
  note: string;
}

const TRIZIUM_AREA_TYPES: TriziumAreaType[] = [
  {
    id: '25평형',
    pyeongLabel: '25평형 (84㎡)',
    supplyAreaSqm: '84.0㎡ ~ 84.7㎡',
    exclusiveAreaSqm: '59.88㎡',
    households: 740,
    ratioPercent: '20.0%',
    roomsBaths: '방 3 / 욕실 2',
    entranceType: '계단식',
    note: '실속형 3룸·2욕실 구성으로 신혼부부 및 3인 가구 실거주와 전월세 수요가 꾸준합니다.',
  },
  {
    id: '33평형',
    pyeongLabel: '33평형 (109~110㎡ A·B)',
    supplyAreaSqm: '108.9㎡ ~ 110.86㎡',
    exclusiveAreaSqm: '84.69㎡ ~ 84.97㎡',
    households: 2402,
    ratioPercent: '65.0%',
    roomsBaths: '방 3 / 욕실 2',
    entranceType: '계단식',
    note: '전체 세대의 65%를 차지하는 주력 평형으로, 3베이 채광형(A)과 주방·발코니 활용형(B)으로 구성됩니다.',
  },
  {
    id: '43평형',
    pyeongLabel: '43평형 (143㎡)',
    supplyAreaSqm: '143.14㎡',
    exclusiveAreaSqm: '114.70㎡',
    households: 330,
    ratioPercent: '8.9%',
    roomsBaths: '방 4 / 욕실 2',
    entranceType: '계단식',
    note: '방 4개 구성의 중대형 평형으로 학령기 자녀를 둔 가족 단위 장기 거주 비중이 높습니다.',
  },
  {
    id: '54평형',
    pyeongLabel: '54평형 (180㎡)',
    supplyAreaSqm: '180.31㎡',
    exclusiveAreaSqm: '149.45㎡',
    households: 224,
    ratioPercent: '6.1%',
    roomsBaths: '방 4~5 / 욕실 2',
    entranceType: '계단식',
    note: '트리지움 내 대표 대형 평형으로 여유로운 거실 폭과 탁 트인 단지·호수 방향 개방감을 갖췄습니다.',
  },
];

const BASIC_SPEC_ROWS: { label: string; value: string }[] = [
  { label: '단지명', value: '잠실 트리지움 (구 잠실주공 3단지 재건축)' },
  { label: '도로명 주소', value: '서울특별시 송파구 잠실로 62' },
  { label: '지번 주소', value: '서울특별시 송파구 잠실동 35' },
  { label: '세대수 / 동수', value: '총 3,696세대 / 46개동 (301동 ~ 346동)' },
  { label: '저층 / 최고층', value: '최저 19층 / 최고 32층 (지하 2층)' },
  { label: '사용승인일', value: '2007년 8월 24일' },
  { label: '총 주차대수', value: '약 4,900대 (세대당 약 1.32대)' },
  { label: '용적률 / 건폐율', value: '용적률 274% / 건폐율 14%' },
  { label: '건설사 (시공사)', value: 'GS건설(주) · 현대건설(주) · 현대산업개발(주)' },
  { label: '난방 방식 / 연료', value: '지역난방 / 열병합' },
  { label: '현관 구조', value: '전 세대 계단식' },
  { label: '관리사무소', value: '02-425-7157 (FAX 02-425-7161)' },
];

const AREA_FILTER_OPTIONS: PyeongFilter[] = ['전체', '25평형', '33평형', '43평형', '54평형'];

interface TriziumInfoPageProps {
  onBackToMain: (targetSection?: string) => void;
  onExploreTriziumListings: () => void;
  onInquireTrizium: () => void;
  onOpenStaffPortal: () => void;
}

export function TriziumInfoPage({
  onBackToMain,
  onExploreTriziumListings,
  onInquireTrizium,
  onOpenStaffPortal,
}: TriziumInfoPageProps) {
  const [selectedPyeong, setSelectedPyeong] = useState<PyeongFilter>('전체');
  const [copiedAddress, setCopiedAddress] = useState(false);

  const visibleAreas =
    selectedPyeong === '전체'
      ? TRIZIUM_AREA_TYPES
      : TRIZIUM_AREA_TYPES.filter((item) => item.id === selectedPyeong);

  const handleCopyAddress = async () => {
    try {
      await navigator.clipboard.writeText('서울특별시 송파구 잠실로 62');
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
            aria-label="트리지움 단지정보 메뉴"
            className="hidden md:flex items-center gap-6 text-[15px] font-medium text-ink-700"
          >
            <a
              href="#trizium-overview"
              className="py-1 border-b border-transparent hover:border-forest-800 hover:text-forest-900 transition-colors whitespace-nowrap shrink-0"
            >
              기본 개요
            </a>
            <a
              href="#trizium-areas"
              className="py-1 border-b border-transparent hover:border-forest-800 hover:text-forest-900 transition-colors whitespace-nowrap shrink-0"
            >
              면적별 구성
            </a>
            <a
              href="#trizium-infra"
              className="py-1 border-b border-transparent hover:border-forest-800 hover:text-forest-900 transition-colors whitespace-nowrap shrink-0"
            >
              학군 · 교통
            </a>
            <a
              href="#trizium-office"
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
              <span className="text-forest-900 font-medium">잠실 3단지 트리지움 단지정보</span>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch">
              <div className="lg:col-span-7 flex flex-col justify-between">
                <div>
                  <p className="text-sm font-medium text-forest-700 mb-2">
                    잠실 3단지 · 아파트 단지정보
                  </p>
                  <h1 className="font-editorial text-3xl sm:text-4xl lg:text-5xl font-semibold text-forest-950 tracking-tight leading-tight text-balance">
                    잠실 트리지움
                  </h1>
                  <div className="mt-4 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-sm text-ink-700">
                    <span>서울특별시 송파구 잠실로 62 (잠실동 35)</span>
                    <span aria-hidden="true">·</span>
                    <span className="tabular-nums">3,696세대 (46개동)</span>
                    <span aria-hidden="true">·</span>
                    <span className="tabular-nums">2007.08.24 사용승인</span>
                  </div>
                  <p className="mt-5 text-[15px] sm:text-base text-ink-700 leading-relaxed max-w-2xl">
                    2호선 잠실새내역 도보권과 석촌호수 서호 생활권을 함께 누리는 잠실 대표
                    대단지입니다. 단지 내 서울버들초등학교와 인접한 영동일고 학군, 14%의 낮은
                    건폐율로 쾌적한 동간 거리와 조용한 주거 환경을 갖추고 있습니다.
                  </p>
                </div>

                <div className="mt-8 flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={onExploreTriziumListings}
                    className="inline-flex items-center gap-2 px-5 py-3 text-sm font-medium text-beige-50 bg-forest-800 hover:bg-forest-900 rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <span>트리지움 매물 보기</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>

                  <a
                    href={TRIZIUM_RTMS_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-4 py-3 text-sm font-medium text-forest-900 bg-beige-100 hover:bg-beige-200 border border-beige-300 rounded-md transition-colors whitespace-nowrap shrink-0"
                  >
                    <span>실거래가 조회</span>
                    <ExternalLink className="w-4 h-4" />
                  </a>

                  <a
                    href={NAVER_TRIZIUM_URL}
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
                <ResilientImage
                  src={ASSETS.interiorLiving}
                  alt="잠실 3단지 트리지움 주거 공간"
                  fallbackTitle="잠실 트리지움"
                  className="w-full h-full object-cover"
                />
              </div>
            </div>

            {/* 4-Column Key Complex Metrics Strip */}
            <dl className="mt-10 grid grid-cols-2 lg:grid-cols-4 border border-beige-300 bg-beige-100 rounded-lg divide-y lg:divide-y-0 lg:divide-x divide-beige-300">
              <div className="p-5 sm:p-6">
                <dt className="text-xs font-medium text-forest-700 mb-1.5">총 세대수 · 동수</dt>
                <dd className="font-editorial text-2xl sm:text-3xl font-semibold text-forest-950 tabular-nums">
                  3,696세대
                </dd>
                <p className="mt-1 text-xs text-ink-500 tabular-nums">총 46개동 (301~346동)</p>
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
                  4,900대
                </dd>
                <p className="mt-1 text-xs text-ink-500 tabular-nums">세대당 약 1.32대</p>
              </div>
              <div className="p-5 sm:p-6">
                <dt className="text-xs font-medium text-forest-700 mb-1.5">용적률 · 건폐율</dt>
                <dd className="font-editorial text-2xl sm:text-3xl font-semibold text-forest-950 tabular-nums">
                  274% / 14%
                </dd>
                <p className="mt-1 text-xs text-ink-500">넓은 동간 거리 · 녹지 풍부</p>
              </div>
            </dl>
          </div>
        </section>

        {/* 01. Basic Complex Specification Table (Naver Land 단지정보) */}
        <section id="trizium-overview" className="py-14 lg:py-20 bg-beige-100 border-b border-beige-300/80">
          <div className="max-w-7xl mx-auto px-6 lg:px-10">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
              <div>
                <p className="text-sm font-medium text-forest-700 mb-2 tabular-nums">
                  01. 기본 단지정보
                </p>
                <h2 className="font-editorial text-2xl sm:text-3xl font-semibold text-forest-950 tracking-tight">
                  트리지움 건축 · 관리 개요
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
        <section id="trizium-areas" className="py-14 lg:py-20 bg-beige-50 border-b border-beige-300/80">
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
                  트리지움은 25평·33평·43평·54평 4개 평형대로 구성되어 있으며, 33평형이 전체의
                  65%를 차지합니다.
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
              ※ 공급·전용면적은 건축물대장 및 공동주택 정보 기준이며, 동일 평형 내에서도 동·라인별
              타입(A/B) 및 확장 여부에 따라 세부 수치가 일부 달라질 수 있습니다.
            </p>
          </div>
        </section>

        {/* 03. Schools, Transit & Residential Environment */}
        <section id="trizium-infra" className="py-14 lg:py-20 bg-beige-100 border-b border-beige-300/80">
          <div className="max-w-7xl mx-auto px-6 lg:px-10">
            <div className="max-w-2xl mb-10">
              <p className="text-sm font-medium text-forest-700 mb-2 tabular-nums">
                03. 학군 · 교통 · 입지 환경
              </p>
              <h2 className="font-editorial text-2xl sm:text-3xl font-semibold text-forest-950 tracking-tight">
                트리지움 생활 인프라 상세
              </h2>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 lg:gap-8">
              {/* Education */}
              <article className="bg-beige-50 border border-beige-300 rounded-lg p-7">
                <p className="text-xs font-semibold text-forest-700 mb-2">학군 정보</p>
                <h3 className="font-editorial text-xl font-semibold text-forest-950 pb-4 border-b border-beige-200">
                  초품아 · 안정적 통학권
                </h3>
                <dl className="mt-5 space-y-4 text-sm">
                  <div>
                    <dt className="text-xs text-forest-700 font-medium mb-1">배정 초등학교</dt>
                    <dd className="text-ink-900 font-medium">
                      서울버들초등학교 (단지 내 위치)
                    </dd>
                    <p className="mt-0.5 text-xs text-ink-500">
                      횡단보도 없이 안전한 통학 가능 · 일부 구역 서울잠전초 배정
                    </p>
                  </div>
                  <div>
                    <dt className="text-xs text-forest-700 font-medium mb-1">인근 중학교</dt>
                    <dd className="text-ink-900 font-medium">
                      잠신중 · 잠실중 · 신천중 · 아주중
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs text-forest-700 font-medium mb-1">인근 고등학교</dt>
                    <dd className="text-ink-900 font-medium">영동일고등학교 (단지 바로 인접)</dd>
                  </div>
                </dl>
              </article>

              {/* Transit */}
              <article className="bg-beige-50 border border-beige-300 rounded-lg p-7">
                <p className="text-xs font-semibold text-forest-700 mb-2">교통 여건</p>
                <h3 className="font-editorial text-xl font-semibold text-forest-950 pb-4 border-b border-beige-200">
                  2호선 초역세권 · 9호선 연계
                </h3>
                <dl className="mt-5 space-y-4 text-sm">
                  <div>
                    <dt className="text-xs text-forest-700 font-medium mb-1">2호선 잠실새내역</dt>
                    <dd className="text-ink-900 font-medium">
                      단지 북서측 상가 인접 · 도보 약 1~5분
                    </dd>
                    <p className="mt-0.5 text-xs text-ink-500">
                      삼성역·선릉·강남역 업무지구 직통 출퇴근 용이
                    </p>
                  </div>
                  <div>
                    <dt className="text-xs text-forest-700 font-medium mb-1">9호선 이용</dt>
                    <dd className="text-ink-900 font-medium">삼전역 · 종합운동장역 인접</dd>
                  </div>
                  <div>
                    <dt className="text-xs text-forest-700 font-medium mb-1">주요 도로망</dt>
                    <dd className="text-ink-900 font-medium">
                      올림픽대로 · 송파대로 · 탄천동로 진입 편리
                    </dd>
                  </div>
                </dl>
              </article>

              {/* Living & Placement */}
              <article className="bg-beige-50 border border-beige-300 rounded-lg p-7">
                <p className="text-xs font-semibold text-forest-700 mb-2">동 배치 · 생활권</p>
                <h3 className="font-editorial text-xl font-semibold text-forest-950 pb-4 border-b border-beige-200">
                  석촌호수 산책권 · 쾌적한 배치
                </h3>
                <dl className="mt-5 space-y-4 text-sm">
                  <div>
                    <dt className="text-xs text-forest-700 font-medium mb-1">자연 · 공원</dt>
                    <dd className="text-ink-900 font-medium">
                      석촌호수(서호) 도보 약 10~15분
                    </dd>
                    <p className="mt-0.5 text-xs text-ink-500">
                      잠실한강공원 및 아시아공원 도보·자전거 이용 편리
                    </p>
                  </div>
                  <div>
                    <dt className="text-xs text-forest-700 font-medium mb-1">단지 배치 특성</dt>
                    <dd className="text-ink-900 font-medium">
                      남동·남서향 위주 배치 및 넓은 동간 거리
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs text-forest-700 font-medium mb-1">상권 · 편의시설</dt>
                    <dd className="text-ink-900 font-medium">
                      트리지움 상가 · 새마을전통시장 · 롯데백화점·롯데월드타워
                    </dd>
                  </div>
                </dl>
              </article>
            </div>
          </div>
        </section>

        {/* 04. On-site Brokerage Advisory Banner */}
        <section id="trizium-office" className="py-14 lg:py-20 bg-beige-50">
          <div className="max-w-7xl mx-auto px-6 lg:px-10">
            <div className="bg-forest-900 text-beige-50 rounded-lg p-8 sm:p-10 lg:p-12 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
              <div className="lg:col-span-7">
                <p className="text-xs sm:text-sm text-beige-300 mb-2">
                  트리지움상가 1층 161호 현장 중개
                </p>
                <h2 className="font-editorial text-2xl sm:text-3xl font-semibold text-beige-50 tracking-tight">
                  트리지움 동·라인별 조망과 시세는
                  <br className="hidden sm:inline" /> 단지 내 현장 전문가가 가장 정확합니다
                </h2>
                <p className="mt-4 text-sm sm:text-[15px] text-beige-200/90 leading-relaxed max-w-xl">
                  {OFFICE_INFO.address} ({OFFICE_INFO.directions})에 위치한{' '}
                  {OFFICE_INFO.brandName}에서 301동~346동별 일조·소음·수리 상태와 최신 매매·전월세
                  급매 현황을 직접 안내해 드립니다.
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
                  onClick={onExploreTriziumListings}
                  className="inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-medium bg-beige-100 text-forest-950 hover:bg-beige-50 rounded-md transition-colors cursor-pointer whitespace-nowrap"
                >
                  <span>트리지움 매물 보기</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={onInquireTrizium}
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

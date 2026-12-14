import { useState } from 'react';
import { ArrowLeft, ArrowRight, Check, Copy, ExternalLink } from 'lucide-react';
import { ASSETS, OFFICE_INFO } from '../data/jamsilData';
import { ResilientImage } from './ResilientImage';
import { Footer } from './Footer';

const NAVER_ELS_URL =
  'https://new.land.naver.com/complexes/22627?ms=2AJOIw,3zm0xG,17&a=APT:ABYG:JGC&e=RETAIL';
const ELS_RTMS_URL = 'https://aptsonpoom.com/explore?danji=A13822004';

type ElsPyeongFilter = '전체' | '25평형' | '33평형' | '34평형' | '45평형';

interface ElsAreaType {
  id: Exclude<ElsPyeongFilter, '전체'>;
  pyeongLabel: string;
  supplyAreaSqm: string;
  exclusiveAreaSqm: string;
  households: number;
  ratioPercent: string;
  roomsBaths: string;
  entranceType: string;
  note: string;
}

const ELS_AREA_TYPES: ElsAreaType[] = [
  {
    id: '25평형',
    pyeongLabel: '25평형 (84㎡)',
    supplyAreaSqm: '84.0㎡ ~ 84.77㎡',
    exclusiveAreaSqm: '59.96㎡',
    households: 1150,
    ratioPercent: '20.3%',
    roomsBaths: '방 3 / 욕실 2',
    entranceType: '계단식',
    note: '잠실 대단지 중 25평형 세대수가 가장 풍부해 신혼부부·3인 가족의 매매 및 전월세 거래가 매우 활발합니다.',
  },
  {
    id: '33평형',
    pyeongLabel: '33평형 (109㎡ A·B)',
    supplyAreaSqm: '109.29㎡ ~ 109.47㎡',
    exclusiveAreaSqm: '84.88㎡ ~ 84.97㎡',
    households: 1104,
    ratioPercent: '19.4%',
    roomsBaths: '방 3 / 욕실 2',
    entranceType: '계단식',
    note: 'A타입(548세대)과 B타입(556세대)으로 구성된 정통 3베이 판상형 구조로 채광·맞통풍 선호도가 높습니다.',
  },
  {
    id: '34평형',
    pyeongLabel: '34평형 (111㎡ C)',
    supplyAreaSqm: '111.52㎡',
    exclusiveAreaSqm: '84.80㎡',
    households: 2938,
    ratioPercent: '51.7%',
    roomsBaths: '방 3 / 욕실 2',
    entranceType: '계단식',
    note: '잠실엘스 전체 세대의 절반 이상을 차지하는 핵심 주력 타입으로, 동·라인 선택 폭이 넓고 환금성이 뛰어납니다.',
  },
  {
    id: '45평형',
    pyeongLabel: '45평형 (149㎡)',
    supplyAreaSqm: '149.88㎡',
    exclusiveAreaSqm: '119.93㎡',
    households: 486,
    ratioPercent: '8.6%',
    roomsBaths: '방 4 / 욕실 2',
    entranceType: '계단식',
    note: '방 4개 구성의 중대형 평형으로, 한강공원 인접 동과 조용한 내부 로열동 위주로 배치되어 있습니다.',
  },
];

const BASIC_SPEC_ROWS: { label: string; value: string }[] = [
  { label: '단지명', value: '잠실 엘스 (구 잠실주공 1단지 재건축)' },
  { label: '도로명 주소', value: '서울특별시 송파구 올림픽로 99' },
  { label: '지번 주소', value: '서울특별시 송파구 잠실동 19' },
  { label: '세대수 / 동수', value: '총 5,678세대 / 72개동 (101동 ~ 172동)' },
  { label: '저층 / 최고층', value: '최저 17층 / 최고 34층 (지하 2층)' },
  { label: '사용승인일', value: '2008년 9월 30일' },
  { label: '총 주차대수', value: '7,712대 (세대당 약 1.36대)' },
  { label: '용적률 / 건폐율', value: '용적률 275% / 건폐율 16%' },
  { label: '건설사 (시공사)', value: '대림산업(주) · 삼성물산(주) · 현대건설(주) · 현대산업개발(주)' },
  { label: '난방 방식 / 연료', value: '지역난방 / 열병합' },
  { label: '현관 구조', value: '전 세대 계단식' },
  { label: '관리사무소', value: '02-416-2883 (FAX 02-416-2280)' },
];

const AREA_FILTER_OPTIONS: ElsPyeongFilter[] = ['전체', '25평형', '33평형', '34평형', '45평형'];

interface ElsInfoPageProps {
  onBackToMain: (targetSection?: string) => void;
  onExploreElsListings: () => void;
  onInquireEls: () => void;
  onOpenStaffPortal: () => void;
}

export function ElsInfoPage({
  onBackToMain,
  onExploreElsListings,
  onInquireEls,
  onOpenStaffPortal,
}: ElsInfoPageProps) {
  const [selectedPyeong, setSelectedPyeong] = useState<ElsPyeongFilter>('전체');
  const [copiedAddress, setCopiedAddress] = useState(false);

  const visibleAreas =
    selectedPyeong === '전체'
      ? ELS_AREA_TYPES
      : ELS_AREA_TYPES.filter((item) => item.id === selectedPyeong);

  const handleCopyAddress = async () => {
    try {
      await navigator.clipboard.writeText('서울특별시 송파구 올림픽로 99');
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
            aria-label="잠실엘스 단지정보 메뉴"
            className="hidden md:flex items-center gap-6 text-[15px] font-medium text-ink-700"
          >
            <a
              href="#els-overview"
              className="py-1 border-b border-transparent hover:border-forest-800 hover:text-forest-900 transition-colors whitespace-nowrap shrink-0"
            >
              기본 개요
            </a>
            <a
              href="#els-areas"
              className="py-1 border-b border-transparent hover:border-forest-800 hover:text-forest-900 transition-colors whitespace-nowrap shrink-0"
            >
              면적별 구성
            </a>
            <a
              href="#els-infra"
              className="py-1 border-b border-transparent hover:border-forest-800 hover:text-forest-900 transition-colors whitespace-nowrap shrink-0"
            >
              학군 · 교통
            </a>
            <a
              href="#els-office"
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
              <span className="text-forest-900 font-medium">잠실 1단지 엘스 단지정보</span>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch">
              <div className="lg:col-span-7 flex flex-col justify-between">
                <div>
                  <p className="text-sm font-medium text-forest-700 mb-2">
                    잠실 1단지 · 아파트 단지정보
                  </p>
                  <h1 className="font-editorial text-3xl sm:text-4xl lg:text-5xl font-semibold text-forest-950 tracking-tight leading-tight text-balance">
                    잠실 엘스
                  </h1>
                  <div className="mt-4 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-sm text-ink-700">
                    <span>서울특별시 송파구 올림픽로 99 (잠실동 19)</span>
                    <span aria-hidden="true">·</span>
                    <span className="tabular-nums">5,678세대 (72개동)</span>
                    <span aria-hidden="true">·</span>
                    <span className="tabular-nums">2008.09.30 사용승인</span>
                  </div>
                  <p className="mt-5 text-[15px] sm:text-base text-ink-700 leading-relaxed max-w-2xl">
                    잠실 대단지 중 최대 규모인 5,678세대·72개동으로 조성된 대표 주거 단지입니다.
                    단지 내 잠일초·신천중·잠일고 원스톱 학군과 2호선 잠실새내역·9호선 종합운동장역
                    더블 역세권, 한강공원 접근성을 모두 갖추고 있습니다.
                  </p>
                </div>

                <div className="mt-8 flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={onExploreElsListings}
                    className="inline-flex items-center gap-2 px-5 py-3 text-sm font-medium text-beige-50 bg-forest-800 hover:bg-forest-900 rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <span>엘스 매물 보기</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>

                  <a
                    href={ELS_RTMS_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-4 py-3 text-sm font-medium text-forest-900 bg-beige-100 hover:bg-beige-200 border border-beige-300 rounded-md transition-colors whitespace-nowrap shrink-0"
                  >
                    <span>실거래가 조회</span>
                    <ExternalLink className="w-4 h-4" />
                  </a>

                  <a
                    href={NAVER_ELS_URL}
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
                  src={ASSETS.parkWalkway}
                  alt="잠실 1단지 엘스 단지 내 산책로와 녹지 공간"
                  fallbackTitle="잠실 엘스"
                  className="w-full h-full object-cover"
                />
              </div>
            </div>

            {/* 4-Column Key Complex Metrics Strip */}
            <dl className="mt-10 grid grid-cols-2 lg:grid-cols-4 border border-beige-300 bg-beige-100 rounded-lg divide-y lg:divide-y-0 lg:divide-x divide-beige-300">
              <div className="p-5 sm:p-6">
                <dt className="text-xs font-medium text-forest-700 mb-1.5">총 세대수 · 동수</dt>
                <dd className="font-editorial text-2xl sm:text-3xl font-semibold text-forest-950 tabular-nums">
                  5,678세대
                </dd>
                <p className="mt-1 text-xs text-ink-500 tabular-nums">총 72개동 (101~172동)</p>
              </div>
              <div className="p-5 sm:p-6">
                <dt className="text-xs font-medium text-forest-700 mb-1.5">층수 구성</dt>
                <dd className="font-editorial text-2xl sm:text-3xl font-semibold text-forest-950 tabular-nums">
                  17~34층
                </dd>
                <p className="mt-1 text-xs text-ink-500 tabular-nums">지하 2층 · 전 세대 계단식</p>
              </div>
              <div className="p-5 sm:p-6">
                <dt className="text-xs font-medium text-forest-700 mb-1.5">총 주차대수</dt>
                <dd className="font-editorial text-2xl sm:text-3xl font-semibold text-forest-950 tabular-nums">
                  7,712대
                </dd>
                <p className="mt-1 text-xs text-ink-500 tabular-nums">세대당 약 1.36대</p>
              </div>
              <div className="p-5 sm:p-6">
                <dt className="text-xs font-medium text-forest-700 mb-1.5">용적률 · 건폐율</dt>
                <dd className="font-editorial text-2xl sm:text-3xl font-semibold text-forest-950 tabular-nums">
                  275% / 16%
                </dd>
                <p className="mt-1 text-xs text-ink-500">넓은 조경 · 보행 전용 산책로</p>
              </div>
            </dl>
          </div>
        </section>

        {/* 01. Basic Complex Specification Table (Naver Land 단지정보) */}
        <section id="els-overview" className="py-14 lg:py-20 bg-beige-100 border-b border-beige-300/80">
          <div className="max-w-7xl mx-auto px-6 lg:px-10">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
              <div>
                <p className="text-sm font-medium text-forest-700 mb-2 tabular-nums">
                  01. 기본 단지정보
                </p>
                <h2 className="font-editorial text-2xl sm:text-3xl font-semibold text-forest-950 tracking-tight">
                  잠실엘스 건축 · 관리 개요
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
        <section id="els-areas" className="py-14 lg:py-20 bg-beige-50 border-b border-beige-300/80">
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
                  잠실엘스는 25평·33~34평(A·B·C)·45평으로 구성되며, 전용 84㎡(33~34평형)가 총
                  4,042세대(71.2%)로 가장 높은 비중을 차지합니다.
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
              ※ 공급·전용면적 및 세대수는 건축물대장 및 공동주택 정보 기준이며, 동·라인별 확장
              여부와 세부 평면 구조에 따라 체감 면적에 차이가 있을 수 있습니다.
            </p>
          </div>
        </section>

        {/* 03. Schools, Transit & Residential Environment */}
        <section id="els-infra" className="py-14 lg:py-20 bg-beige-100 border-b border-beige-300/80">
          <div className="max-w-7xl mx-auto px-6 lg:px-10">
            <div className="max-w-2xl mb-10">
              <p className="text-sm font-medium text-forest-700 mb-2 tabular-nums">
                03. 학군 · 교통 · 입지 환경
              </p>
              <h2 className="font-editorial text-2xl sm:text-3xl font-semibold text-forest-950 tracking-tight">
                잠실엘스 생활 인프라 상세
              </h2>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 lg:gap-8">
              {/* Education */}
              <article className="bg-beige-50 border border-beige-300 rounded-lg p-7">
                <p className="text-xs font-semibold text-forest-700 mb-2">학군 정보</p>
                <h3 className="font-editorial text-xl font-semibold text-forest-950 pb-4 border-b border-beige-200">
                  초·중·고 원스톱 단지 내 학군
                </h3>
                <dl className="mt-5 space-y-4 text-sm">
                  <div>
                    <dt className="text-xs text-forest-700 font-medium mb-1">배정 초등학교</dt>
                    <dd className="text-ink-900 font-medium">
                      서울잠일초등학교 (단지 내 위치)
                    </dd>
                    <p className="mt-0.5 text-xs text-ink-500">
                      차도 횡단 없이 안전한 도보 등하교가 가능한 초품아 환경
                    </p>
                  </div>
                  <div>
                    <dt className="text-xs text-forest-700 font-medium mb-1">배정 · 인근 중학교</dt>
                    <dd className="text-ink-900 font-medium">신천중학교 (단지 내 위치)</dd>
                  </div>
                  <div>
                    <dt className="text-xs text-forest-700 font-medium mb-1">인근 고등학교</dt>
                    <dd className="text-ink-900 font-medium">잠일고등학교 (단지 내 위치)</dd>
                  </div>
                </dl>
              </article>

              {/* Transit */}
              <article className="bg-beige-50 border border-beige-300 rounded-lg p-7">
                <p className="text-xs font-semibold text-forest-700 mb-2">교통 여건</p>
                <h3 className="font-editorial text-xl font-semibold text-forest-950 pb-4 border-b border-beige-200">
                  2호선 · 9호선 더블 역세권
                </h3>
                <dl className="mt-5 space-y-4 text-sm">
                  <div>
                    <dt className="text-xs text-forest-700 font-medium mb-1">2호선 잠실새내역</dt>
                    <dd className="text-ink-900 font-medium">
                      단지 남동측 상가·출입구 바로 인접
                    </dd>
                    <p className="mt-0.5 text-xs text-ink-500">
                      삼성역·테헤란로 업무지구까지 지하철 1~2정거장 초근접
                    </p>
                  </div>
                  <div>
                    <dt className="text-xs text-forest-700 font-medium mb-1">9호선 급행 이용</dt>
                    <dd className="text-ink-900 font-medium">
                      종합운동장역 도보권 (강남·여의도·김포공항 직결)
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs text-forest-700 font-medium mb-1">주요 도로망</dt>
                    <dd className="text-ink-900 font-medium">
                      올림픽대로 · 탄천동로 · 영동대교·청담대교 진입 우수
                    </dd>
                  </div>
                </dl>
              </article>

              {/* Living & Placement */}
              <article className="bg-beige-50 border border-beige-300 rounded-lg p-7">
                <p className="text-xs font-semibold text-forest-700 mb-2">자연 · 생활 인프라</p>
                <h3 className="font-editorial text-xl font-semibold text-forest-950 pb-4 border-b border-beige-200">
                  잠실한강공원 · 쾌적한 대단지
                </h3>
                <dl className="mt-5 space-y-4 text-sm">
                  <div>
                    <dt className="text-xs text-forest-700 font-medium mb-1">한강 · 공원</dt>
                    <dd className="text-ink-900 font-medium">
                      잠실한강공원 및 아시아공원 도보 이용
                    </dd>
                    <p className="mt-0.5 text-xs text-ink-500">
                      지상 차 없는 보행 중심 단지 설계와 넓은 중앙 녹지
                    </p>
                  </div>
                  <div>
                    <dt className="text-xs text-forest-700 font-medium mb-1">단지 상권</dt>
                    <dd className="text-ink-900 font-medium">
                      파인애플 상가 · 잠실새내역 학원가·생활 상권 밀집
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs text-forest-700 font-medium mb-1">개발 · 미래 가치</dt>
                    <dd className="text-ink-900 font-medium">
                      잠실 스포츠·MICE 복합공간 및 국제교류복합지구 인접
                    </dd>
                  </div>
                </dl>
              </article>
            </div>
          </div>
        </section>

        {/* 04. Brokerage Advisory Banner */}
        <section id="els-office" className="py-14 lg:py-20 bg-beige-50">
          <div className="max-w-7xl mx-auto px-6 lg:px-10">
            <div className="bg-forest-900 text-beige-50 rounded-lg p-8 sm:p-10 lg:p-12 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
              <div className="lg:col-span-7">
                <p className="text-xs sm:text-sm text-beige-300 mb-2">
                  잠실 1~5단지 전문 중개 · 잠실새내역 2번출구 10m
                </p>
                <h2 className="font-editorial text-2xl sm:text-3xl font-semibold text-beige-50 tracking-tight">
                  잠실엘스 72개동 학군·역세권별 맞춤 매물을
                  <br className="hidden sm:inline" /> 현장 기준으로 정확하게 추천해 드립니다
                </h2>
                <p className="mt-4 text-sm sm:text-[15px] text-beige-200/90 leading-relaxed max-w-xl">
                  101동~172동까지 넓은 부지에 자리한 잠실엘스는 역세권 동, 학교 인접 동, 한강공원
                  인접 동에 따라 선호도와 시세가 다릅니다. {OFFICE_INFO.brandName}에서 목적에 맞는
                  최적의 실매물을 안내해 드립니다.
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
                  onClick={onExploreElsListings}
                  className="inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-medium bg-beige-100 text-forest-950 hover:bg-beige-50 rounded-md transition-colors cursor-pointer whitespace-nowrap"
                >
                  <span>엘스 매물 보기</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={onInquireEls}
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

import { ExternalLink, ArrowRight } from 'lucide-react';
import { OFFICE_INFO } from '../data/jamsilData';

const SEOUL_RTMS_URL = 'https://land.seoul.go.kr/land/rtms/rtmsApartment.do';

interface ComplexRtmsGuide {
  order: string;
  complexLabel: string;
  officialSearchName: string;
  district: string;
  dong: string;
  mainAreas: string;
  note: string;
  rtmsUrl: string;
}

const JAMSIL_RTMS_GUIDES: ComplexRtmsGuide[] = [
  {
    order: '01',
    complexLabel: '잠실 1단지',
    officialSearchName: '잠실엘스',
    district: '송파구',
    dong: '잠실동',
    mainAreas: '59㎡ · 84㎡ · 119㎡',
    note: '5,678세대 대단지 · 거래량 풍부',
    rtmsUrl: 'https://aptsonpoom.com/explore?danji=A13822004',
  },
  {
    order: '02',
    complexLabel: '잠실 2단지',
    officialSearchName: '리센츠',
    district: '송파구',
    dong: '잠실동',
    mainAreas: '27㎡ · 59㎡ · 84㎡ · 124㎡',
    note: '5,563세대 · 한강 조망 동별 시세 편차 확인',
    rtmsUrl: 'https://aptsonpoom.com/explore?danji=A13822003',
  },
  {
    order: '03',
    complexLabel: '잠실 3단지',
    officialSearchName: '트리지움',
    district: '송파구',
    dong: '잠실동',
    mainAreas: '59㎡ · 84㎡ · 114㎡ · 149㎡',
    note: '3,696세대 · 석촌호수 인접 실거주 선호',
    rtmsUrl: 'https://aptsonpoom.com/explore?danji=A13822002',
  },
  {
    order: '04',
    complexLabel: '잠실 4단지',
    officialSearchName: '레이크팰리스',
    district: '송파구',
    dong: '잠실동',
    mainAreas: '84㎡ · 116㎡ · 135㎡',
    note: '2,678세대 · 중대형 면적 비중 높음',
    rtmsUrl: 'https://aptsonpoom.com/explore?danji=A13822001',
  },
  {
    order: '05',
    complexLabel: '잠실 5단지',
    officialSearchName: '주공아파트 5단지',
    district: '송파구',
    dong: '잠실동',
    mainAreas: '76㎡ · 81㎡ · 82㎡',
    note: '3,930세대 · 재건축 평형별 실거래 확인',
    rtmsUrl: 'https://aptsonpoom.com/explore?danji=A13879102',
  },
];

interface RealTransactionSectionProps {
  onNavigateInquiry: () => void;
}

export function RealTransactionSection({ onNavigateInquiry }: RealTransactionSectionProps) {
  return (
    <section id="real-price" className="py-16 lg:py-24 bg-beige-50 border-b border-beige-300/80">
      <div className="max-w-7xl mx-auto px-6 lg:px-10">
        {/* Top Editorial Banner */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-end mb-12">
          <div className="lg:col-span-7">
            <p className="text-[16px] font-bold text-forest-700 mb-2">
              서울부동산정보광장 공식 연계
            </p>
            <h2 className="font-[Arial] text-3xl sm:text-4xl font-semibold text-forest-950 tracking-tight leading-snug">
              잠실아파트 실거래가 확인
            </h2>
            <p className="mt-4 text-[16px] font-bold text-ink-700 leading-relaxed max-w-2xl">
              서울시 공식 부동산정보광장(아파트 실거래가 조회)을 통해 잠실 1~5단지의
              최신 매매·전월세 실거래 신고 내역을 바로 확인하실 수 있습니다.
            </p>
          </div>

          <div className="lg:col-span-5 flex flex-col sm:flex-row lg:justify-end items-stretch sm:items-center gap-3">
            <a
              href={SEOUL_RTMS_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-2 px-6 py-3.5 text-[15px] font-medium text-beige-50 bg-forest-800 hover:bg-forest-900 rounded-md transition-colors duration-150 whitespace-nowrap shrink-0"
            >
              <span>서울시 아파트 실거래가 바로가기</span>
              <ExternalLink className="w-4 h-4" />
            </a>
          </div>
        </div>

        {/* 3-Step Lookup Guide Strip */}
        <div className="bg-forest-900 text-beige-50 rounded-lg p-6 sm:p-8 mb-8">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-6 border-b border-forest-700/80">
            <div>
              <p className="text-xs text-beige-300 mb-1">빠른 조회 방법 안내</p>
              <h3 className="font-editorial text-xl font-semibold text-beige-50">
                실거래가 페이지 접속 후 아래 순서로 선택해 보세요
              </h3>
            </div>
            <a
              href={SEOUL_RTMS_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="text-xs text-beige-200 hover:text-beige-50 underline underline-offset-4 break-all"
            >
              {SEOUL_RTMS_URL}
            </a>
          </div>

          <div className="pt-6 grid grid-cols-1 md:grid-cols-3 gap-6 text-sm">
            <div>
              <p className="text-xs text-beige-300 mb-1 tabular-nums">01. 지역 선택</p>
              <p className="font-semibold text-beige-50">자치구 ‘송파구’ → 법정동 ‘잠실동’</p>
              <p className="mt-1 text-xs text-beige-200/85 leading-relaxed">
                조회 화면 상단에서 송파구와 잠실동을 차례로 선택합니다.
              </p>
            </div>
            <div>
              <p className="text-xs text-beige-300 mb-1 tabular-nums">02. 단지명 검색</p>
              <p className="font-semibold text-beige-50">잠실 1~5단지 공식 단지명 선택</p>
              <p className="mt-1 text-xs text-beige-200/85 leading-relaxed">
                잠실엘스, 리센츠, 트리지움, 레이크팰리스, 주공아파트 5단지 중 원하는 단지를 조회합니다.
              </p>
            </div>
            <div>
              <p className="text-xs text-beige-300 mb-1 tabular-nums">03. 실거래·시세 비교</p>
              <p className="font-semibold text-beige-50">층수·전용면적별 최근 신고가 확인</p>
              <p className="mt-1 text-xs text-beige-200/85 leading-relaxed">
                동·층·수리 상태에 따른 실제 호가 차이는 {OFFICE_INFO.brandName}로 편하게 문의해 주세요.
              </p>
            </div>
          </div>
        </div>

        {/* Jamsil 1~5 Complex Quick Lookup Table */}
        <div className="bg-beige-100 border border-beige-300 rounded-lg overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-beige-300 bg-beige-200/60 text-xs font-semibold text-forest-900">
                  <th className="py-4 px-5 whitespace-nowrap">단지 구분</th>
                  <th className="py-4 px-5 whitespace-nowrap">공식 검색 단지명</th>
                  <th className="py-4 px-5 whitespace-nowrap">소재지</th>
                  <th className="py-4 px-5 whitespace-nowrap">주요 전용면적</th>
                  <th className="py-4 px-5 whitespace-nowrap">참고 사항</th>
                  <th className="py-4 px-5 text-right whitespace-nowrap">실거래가 확인</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-beige-300/70 text-sm">
                {JAMSIL_RTMS_GUIDES.map((guide) => (
                  <tr
                    key={guide.order}
                    className="hover:bg-beige-50/80 transition-colors"
                  >
                    <td className="py-4 px-5 whitespace-nowrap">
                      <span className="font-editorial text-xs font-semibold text-forest-700 mr-2 tabular-nums">
                        {guide.order}.
                      </span>
                      <span className="font-semibold text-forest-950">
                        {guide.complexLabel}
                      </span>
                    </td>
                    <td className="py-4 px-5 whitespace-nowrap">
                      <span className="font-semibold text-ink-900">
                        {guide.officialSearchName}
                      </span>
                    </td>
                    <td className="py-4 px-5 text-ink-700 whitespace-nowrap">
                      {guide.district} {guide.dong}
                    </td>
                    <td className="py-4 px-5 text-ink-700 tabular-nums whitespace-nowrap">
                      {guide.mainAreas}
                    </td>
                    <td className="py-4 px-5 text-xs text-ink-500 min-w-[200px]">
                      {guide.note}
                    </td>
                    <td className="py-4 px-5 text-right whitespace-nowrap">
                      <a
                        href={guide.rtmsUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium text-forest-900 bg-beige-50 hover:bg-forest-800 hover:text-beige-50 border border-beige-300 hover:border-forest-800 rounded-md transition-colors whitespace-nowrap"
                      >
                        <span>실거래가 조회</span>
                        <ExternalLink className="w-3.5 h-3.5" />
                      </a>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Bottom Advisory Footnote */}
        <div className="mt-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-sm text-ink-700">
          <p className="text-[15px] font-bold text-ink-500">
            실거래가 신고는 계약일로부터 최대 30일 이내 반영되므로, 가장 최근 현장 호가와 급매 여부는 상담을 통해 확인하시는 것이 정확합니다.
          </p>
          <button
            type="button"
            onClick={onNavigateInquiry}
            className="inline-flex items-center gap-1.5 text-sm font-medium text-forest-900 hover:text-forest-700 transition-colors cursor-pointer whitespace-nowrap self-start sm:self-auto"
          >
            <span className="text-[15px] font-bold">최근 실거래 기준 시세 상담하기</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </section>
  );
}

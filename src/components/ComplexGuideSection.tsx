import { ArrowRight } from 'lucide-react';
import { COMPLEXES, ComplexId, DealType } from '../data/jamsilData';
import { HeroLivingScene } from './HeroLivingScene';

export type ComplexInfoPageKey = 'els' | 'ricenz' | 'trizium' | 'lakepalace' | 'jamsil5';

const COMPLEX_INFO_CONFIG: Partial<
  Record<ComplexId, { pageKey: ComplexInfoPageKey; buttonLabel: string }>
> = {
  '1단지': { pageKey: 'els', buttonLabel: '엘스 단지정보 보기' },
  '2단지': { pageKey: 'ricenz', buttonLabel: '리센츠 단지정보 보기' },
  '3단지': { pageKey: 'trizium', buttonLabel: '트리지움 단지정보 보기' },
  '4단지': { pageKey: 'lakepalace', buttonLabel: '레이크팰리스 단지정보 보기' },
};

interface ComplexGuideSectionProps {
  onExploreComplex: (complexId: ComplexId, dealType?: DealType | '전체') => void;
  onOpenComplexInfo: (pageKey: ComplexInfoPageKey) => void;
}

export function ComplexGuideSection({
  onOpenComplexInfo,
}: ComplexGuideSectionProps) {
  const regularComplexes = COMPLEXES.filter((c) => !c.isReconstruction);
  const reconstructionComplex = COMPLEXES.find((c) => c.isReconstruction);

  return (
    <section id="complexes" className="py-16 lg:py-24 bg-beige-100 border-b border-beige-300/80">
      <div className="max-w-7xl mx-auto px-6 lg:px-10">
        {/* Heading */}
        <div className="max-w-2xl mb-12">
          <p className="text-[28px] font-bold text-forest-700 mb-2">
            잠실 핵심 5개 단지 가이드
          </p>
          <p className="mt-4 text-[17px] font-bold text-ink-700 leading-relaxed">
            같은 잠실동이라도 단지마다 학군 배정, 지하철 동선, 석촌호수·한강 조망,
            평면 구성이 뚜렷하게 다릅니다. 관심 단지의 상세 단지 정보를 바로 확인해 보세요.
          </p>
        </div>

        {/* Asymmetric 1~4 Complex Editorial Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 lg:gap-8 mb-8">
          {regularComplexes.map((complex, index) => {
            const infoConfig = COMPLEX_INFO_CONFIG[complex.id];
            return (
              <article
                key={complex.id}
                className="bg-beige-50 border border-beige-300 rounded-lg p-7 sm:p-8 flex flex-col justify-between transition-colors duration-200 hover:border-forest-600/70"
              >
                <div>
                  <div className="flex items-baseline justify-between gap-4 pb-4 border-b border-beige-200">
                    <div className="flex items-baseline gap-3">
                      <span
                        className={`font-editorial font-semibold text-forest-700 tabular-nums ${
                          index === 1 ? 'text-[21px]' : 'text-[22px]'
                        }`}
                      >
                        {complex.orderLabel}.
                      </span>
                      <h3 className="font-editorial text-xl sm:text-2xl font-semibold text-forest-950">
                        {complex.name}
                      </h3>
                    </div>
                    <span className="text-[15px] font-bold text-ink-500 tabular-nums shrink-0">
                      {complex.households} · {complex.builtYear}
                    </span>
                  </div>

                  <p className="mt-5 text-[17px] font-bold text-ink-700 leading-relaxed">
                    {complex.summary}
                  </p>

                  <dl className="mt-6 space-y-2 text-[15px] font-bold border-t border-beige-200 pt-5">
                    <div className="flex flex-col sm:flex-row sm:items-baseline gap-1 sm:gap-4">
                      <dt className="text-[14px] text-forest-700 font-bold sm:w-20 shrink-0">
                        교통 여건
                      </dt>
                      <dd className="text-ink-900">{complex.station}</dd>
                    </div>
                    <div className="flex flex-col sm:flex-row sm:items-baseline gap-1 sm:gap-4">
                      <dt className="text-[14px] text-forest-700 font-bold sm:w-20 shrink-0">
                        교육 · 입지
                      </dt>
                      <dd className="text-ink-900">{complex.schoolNote}</dd>
                    </div>
                    <div className="flex flex-col sm:flex-row sm:items-baseline gap-1 sm:gap-4">
                      <dt className="text-[14px] text-forest-700 font-bold sm:w-20 shrink-0">
                        핵심 강점
                      </dt>
                      <dd className="text-forest-900 font-medium">{complex.keyStrength}</dd>
                    </div>
                  </dl>
                </div>

                {infoConfig && (
                  <div className="mt-7 pt-5 border-t border-beige-200">
                    <button
                      type="button"
                      onClick={() => onOpenComplexInfo(infoConfig.pageKey)}
                      className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-forest-900 bg-beige-100 hover:bg-forest-800 hover:text-beige-50 border border-beige-300 hover:border-forest-800 rounded-md transition-colors duration-150 cursor-pointer whitespace-nowrap"
                    >
                      <span className="text-[15px] font-bold">{infoConfig.buttonLabel}</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  </div>
                )}
              </article>
            );
          })}
        </div>

        {/* Featured Reconstruction Spotlight: Jamsil 5 Complex (Deep Forest Green Surface) */}
        {reconstructionComplex && (
          <article className="bg-forest-900 text-beige-50 rounded-lg overflow-hidden grid grid-cols-1 lg:grid-cols-12 items-stretch">
            <div className="lg:col-span-7 p-7 sm:p-10 flex flex-col justify-between">
              <div>
                <p className="text-[22px] font-bold text-beige-300 tracking-wide mb-3">
                  {reconstructionComplex.orderLabel}. 잠실 재건축 핵심 포커스
                  <span className="mx-2 text-forest-600" aria-hidden="true">
                    ·
                  </span>
                  {reconstructionComplex.households}
                </p>

                <h3 className="font-[Arial] text-2xl sm:text-3xl font-semibold text-beige-50 tracking-tight">
                  {reconstructionComplex.name}
                </h3>

                <p className="mt-4 text-[16px] font-bold text-beige-200/90 leading-relaxed max-w-xl">
                  {reconstructionComplex.summary}
                </p>

                <dl className="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-4 pt-6 border-t border-forest-700/80 text-sm">
                  <div>
                    <dt className="text-[14px] font-bold text-beige-300/80 mb-1">교통 · 입지</dt>
                    <dd className="text-beige-50 font-bold">{reconstructionComplex.station}</dd>
                  </div>
                  <div>
                    <dt className="text-[14px] font-bold text-beige-300/80 mb-1">중점 상담 항목</dt>
                    <dd className="text-beige-50 font-bold">
                      조합원 지위 승계 · 대지지분 · 이주 및 분담금 분석
                    </dd>
                  </div>
                </dl>
              </div>

              <div className="mt-8 flex flex-wrap items-center gap-4">
                <button
                  type="button"
                  onClick={() => onOpenComplexInfo('jamsil5')}
                  className="inline-flex items-center gap-2 px-5 py-3 text-sm font-medium bg-beige-100 text-forest-950 hover:bg-beige-50 rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0"
                >
                  <span className="text-[15px] font-bold">잠실5단지 정보 보기</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="lg:col-span-5 min-h-[240px] lg:min-h-full relative bg-forest-950 overflow-hidden">
              <div className="w-full h-full animate-window-zoom">
                <HeroLivingScene
                  src={reconstructionComplex.image}
                  alt="잠실 5단지 인근 한강 조망"
                  fallbackTitle="잠실 5단지 재건축"
                  variant="hanriver"
                />
              </div>
            </div>
          </article>
        )}
      </div>
    </section>
  );
}

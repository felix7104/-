import { useState } from 'react';
import { Check, Copy, ExternalLink, MapPin, Phone, Smartphone, Printer } from 'lucide-react';
import { OFFICE_INFO } from '../data/jamsilData';

const NAVER_MAP_URL = `https://map.naver.com/p/search/${encodeURIComponent(
  '서울 송파구 석촌호수로 61 홈런공인중개사사무소'
)}`;

export function LocationSection() {
  const [copied, setCopied] = useState(false);

  const handleCopyAddress = async () => {
    try {
      await navigator.clipboard.writeText(OFFICE_INFO.address);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
    } catch {
      // Fallback copy via textarea if clipboard API is unavailable
      const textarea = document.createElement('textarea');
      textarea.value = OFFICE_INFO.address;
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
    }
  };

  return (
    <section id="location" className="py-16 lg:py-24 bg-beige-100">
      <div className="max-w-7xl mx-auto px-6 lg:px-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
          {/* Left Office Details */}
          <div className="lg:col-span-5 flex flex-col justify-between">
            <div>
              <p className="text-[16px] font-bold text-forest-700 mb-2">
                오시는 길 및 사무소 안내
              </p>
              <h2 className="font-editorial text-3xl sm:text-4xl font-semibold text-forest-950 tracking-tight leading-snug">
                잠실새내역 2번 출구에서
                <br />
                왼쪽 10미터, 트리지움상가 1층
              </h2>
              <p className="mt-4 text-[16px] font-bold text-ink-700 leading-relaxed">
                지하철 2호선 잠실새내역 2번 출구로 나오셔서 바로 왼쪽으로 10m만
                걸어오시면 트리지움상가 1층 161호 홈런 공인중개사무소를 쉽게 찾으실 수 있습니다.
              </p>

              <dl className="mt-8 border-t border-beige-300 divide-y divide-beige-300/80 text-sm">
                <div className="py-4 flex flex-col sm:flex-row sm:items-start justify-between gap-2">
                  <dt className="text-[20px] font-bold text-forest-700 shrink-0 sm:w-24">
                    상호 · 대표
                  </dt>
                  <dd className="text-[20px] text-ink-900 font-medium sm:text-right">
                    {OFFICE_INFO.brandName} · 대표 {OFFICE_INFO.ceo}
                  </dd>
                </div>

                <div className="py-4 flex flex-col sm:flex-row sm:items-start justify-between gap-2">
                  <dt className="text-[20px] font-bold text-forest-700 shrink-0 sm:w-24">
                    도로명 주소
                  </dt>
                  <dd className="text-ink-900 sm:text-right leading-relaxed">
                    <span className="block font-bold">{OFFICE_INFO.address}</span>
                    <span className="block text-[14px] font-bold text-forest-700 mt-1">
                      {OFFICE_INFO.directions}
                    </span>
                  </dd>
                </div>

                <div className="py-4 flex flex-col sm:flex-row sm:items-start justify-between gap-2">
                  <dt className="text-[20px] font-bold text-forest-700 shrink-0 sm:w-24">
                    연락처
                  </dt>
                  <dd className="space-y-1.5 sm:text-right tabular-nums">
                    <a
                      href={OFFICE_INFO.telHref}
                      className="flex sm:justify-end items-center gap-2 text-[16px] font-bold text-forest-950 hover:text-forest-700"
                    >
                      <Phone className="w-3.5 h-3.5 text-forest-700" />
                      <span>TEL. {OFFICE_INFO.tel}</span>
                    </a>
                    <a
                      href={OFFICE_INFO.mobileHref}
                      className="flex sm:justify-end items-center gap-2 font-medium text-ink-900 hover:text-forest-700"
                    >
                      <Smartphone className="w-3.5 h-3.5 text-forest-700" />
                      <span className="text-[16px] font-bold">H.P. {OFFICE_INFO.mobile}</span>
                    </a>
                    <p className="flex sm:justify-end items-center gap-2 text-ink-500">
                      <Printer className="w-3.5 h-3.5 text-forest-700" />
                      <span className="text-[16px] font-bold">FAX. {OFFICE_INFO.fax}</span>
                    </p>
                  </dd>
                </div>

                <div className="py-4 flex flex-col sm:flex-row sm:items-start justify-between gap-2">
                  <dt className="text-[20px] font-bold text-forest-700 shrink-0 sm:w-24">
                    운영 시간
                  </dt>
                  <dd className="text-ink-700 sm:text-right tabular-nums">
                    <span className="block text-[16px] font-bold">{OFFICE_INFO.hoursWeekday}</span>
                    <span className="block text-[14px] font-bold text-ink-500 mt-0.5">
                      {OFFICE_INFO.hoursWeekend}
                    </span>
                  </dd>
                </div>
              </dl>
            </div>

            <div className="mt-6 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={handleCopyAddress}
                className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-forest-950 bg-beige-50 hover:bg-beige-200 border border-beige-300 rounded-md transition-colors cursor-pointer whitespace-nowrap"
              >
                {copied ? (
                  <>
                    <Check className="w-4 h-4 text-forest-700" />
                    <span>주소가 복사되었습니다</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-4 h-4 text-forest-700" />
                    <span>도로명 주소 복사</span>
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Right Custom Architectural Neighborhood Map Diagram */}
          <div className="lg:col-span-7 bg-beige-50 border border-beige-300 rounded-lg p-6 sm:p-8 flex flex-col justify-between">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-beige-200">
              <p className="font-[Arial] text-[20px] font-bold text-forest-950">
                잠실 1~5단지 및 사무소 약도
              </p>
              <p className="text-[18px] text-forest-700 font-bold">
                2호선 잠실새내역 2번 출구 → 왼쪽 10m
              </p>
            </div>

            <div className="my-5 flex-1 flex items-center justify-center">
              <svg
                viewBox="0 0 680 420"
                role="img"
                aria-label="잠실 1~5단지 및 잠실새내역 2번출구 왼쪽 10미터 트리지움상가 1층 161호 홈런 공인중개사무소 위치 약도"
                className="w-full h-auto max-h-[380px]"
              >
                {/* Soft beige background */}
                <rect x="0" y="0" width="680" height="420" rx="10" fill="#F6F2EA" />

                {/* Han River strip at top */}
                <path
                  d="M0 0 H680 V44 Q520 56 340 46 T0 52 Z"
                  fill="#DCE6DF"
                />
                <text
                  x="340"
                  y="30"
                  textAnchor="middle"
                  fill="#486F5A"
                  fontSize="12"
                  fontWeight="600"
                >
                  한강공원 잠실지구
                </text>

                {/* Complex 1 (ELS) & 2 (RICENZ) & 5 (Jamsil 5) north of Olympic-ro */}
                <rect x="26" y="72" width="180" height="92" rx="6" fill="#EFE9DD" stroke="#D5CBB8" />
                <text x="116" y="114" textAnchor="middle" fill="#274736" fontSize="13" fontWeight="600">
                  잠실 1단지 엘스
                </text>
                <text x="116" y="134" textAnchor="middle" fill="#606C65" fontSize="11">
                  5,678세대
                </text>

                <rect x="220" y="72" width="210" height="92" rx="6" fill="#EFE9DD" stroke="#D5CBB8" />
                <text x="325" y="114" textAnchor="middle" fill="#274736" fontSize="13" fontWeight="600">
                  잠실 2단지 리센츠
                </text>
                <text x="325" y="134" textAnchor="middle" fill="#606C65" fontSize="11">
                  5,563세대
                </text>

                <rect x="444" y="72" width="210" height="92" rx="6" fill="#E8EFE9" stroke="#5C7C69" />
                <text x="549" y="114" textAnchor="middle" fill="#1E3528" fontSize="13" fontWeight="700">
                  잠실 5단지 주공5단지
                </text>
                <text x="549" y="134" textAnchor="middle" fill="#335B46" fontSize="11">
                  재건축 중점 단지 · 3,930세대
                </text>

                {/* Main Road: Olympic-ro (Subway Line 2) */}
                <rect x="0" y="182" width="680" height="36" fill="#E3DAC9" />
                <line x1="0" y1="200" x2="680" y2="200" stroke="#486F5A" strokeWidth="2.5" strokeDasharray="6 4" />
                <text x="72" y="196" fill="#3D4741" fontSize="11" fontWeight="500">
                  올림픽로 (2호선)
                </text>

                {/* Station: Jamsilsaenae Station */}
                <rect x="234" y="185" width="142" height="30" rx="15" fill="#274736" />
                <text x="305" y="204" textAnchor="middle" fill="#FAF8F4" fontSize="12" fontWeight="600">
                  2호선 잠실새내역
                </text>

                {/* Station: Jamsil Station */}
                <rect x="528" y="185" width="110" height="30" rx="15" fill="#486F5A" />
                <text x="583" y="204" textAnchor="middle" fill="#FAF8F4" fontSize="12" fontWeight="600">
                  잠실역 (2·8호선)
                </text>

                {/* Exit 2 Marker + 10m Walking Arrow to Office */}
                <circle cx="348" cy="236" r="10" fill="#274736" />
                <text x="348" y="240" textAnchor="middle" fill="#FAF8F4" fontSize="10" fontWeight="700">
                  2
                </text>
                <text x="364" y="240" fill="#274736" fontSize="11" fontWeight="600">
                  2번 출구
                </text>

                {/* Curved short walking arrow left 10m */}
                <path
                  d="M342 246 Q326 264 300 264"
                  fill="none"
                  stroke="#1E3528"
                  strokeWidth="2.2"
                  markerEnd="url(#arrowhead)"
                />
                <defs>
                  <marker
                    id="arrowhead"
                    markerWidth="7"
                    markerHeight="7"
                    refX="5"
                    refY="3.5"
                    orient="auto"
                  >
                    <polygon points="0 0, 7 3.5, 0 7" fill="#1E3528" />
                  </marker>
                </defs>
                <text x="328" y="275" textAnchor="middle" fill="#1E3528" fontSize="10.5" fontWeight="700">
                  왼쪽 10m
                </text>

                {/* Complex 3 (TRIZIUM) south-west with Office Pin */}
                <rect x="64" y="236" width="246" height="148" rx="6" fill="#EFE9DD" stroke="#274736" strokeWidth="1.5" />
                <text x="187" y="346" textAnchor="middle" fill="#274736" fontSize="13" fontWeight="600">
                  잠실 3단지 트리지움
                </text>
                <text x="187" y="366" textAnchor="middle" fill="#606C65" fontSize="11">
                  3,696세대 · 석촌호수로 61
                </text>

                {/* Highlighted Office Box inside Trizium Commercial 1F 161 */}
                <rect x="114" y="250" width="182" height="66" rx="6" fill="#1E3528" />
                <text
                  x="205"
                  y="276"
                  textAnchor="middle"
                  fill="#FAF8F4"
                  fontSize="16.5"
                  fontWeight="700"
                  className="text-[16.5px] font-bold"
                >
                  홈런 공인중개사무소
                </text>
                <text
                  x="205"
                  y="297"
                  textAnchor="middle"
                  fill="#D5E0D8"
                  fontSize="14"
                  fontWeight="700"
                  className="text-[14px] font-bold"
                >
                  트리지움상가 1층 161호
                </text>

                {/* Complex 4 (LAKE PALACE) south-center */}
                <rect x="330" y="290" width="166" height="94" rx="6" fill="#EFE9DD" stroke="#D5CBB8" />
                <text x="413" y="332" textAnchor="middle" fill="#274736" fontSize="13" fontWeight="600">
                  잠실 4단지 레이크팰리스
                </text>
                <text x="413" y="352" textAnchor="middle" fill="#606C65" fontSize="11">
                  2,678세대
                </text>

                {/* Seokchon Lake south-east */}
                <ellipse cx="585" cy="340" rx="74" ry="44" fill="#DCE6DF" stroke="#B7CBBF" />
                <text x="585" y="338" textAnchor="middle" fill="#274736" fontSize="12.5" fontWeight="600">
                  석촌호수
                </text>
                <text x="585" y="355" textAnchor="middle" fill="#486F5A" fontSize="10.5">
                  서호 · 산책로
                </text>
              </svg>
            </div>

            <div className="pt-4 border-t border-beige-200 flex flex-wrap items-center justify-between gap-3 text-xs text-ink-500">
              <span className="text-[20px] font-bold text-[#f42d05]">☞ 트리지움상가 방문객 주차장 이용 가능</span>
              <a
                href={NAVER_MAP_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-4 py-2 text-[15px] font-bold text-white bg-[#03C75A] hover:bg-[#02b351] rounded-md transition-colors whitespace-nowrap shrink-0"
              >
                <MapPin className="w-4 h-4 shrink-0" />
                <span>네이버 지도 보기</span>
                <ExternalLink className="w-3.5 h-3.5 shrink-0 opacity-90" />
              </a>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

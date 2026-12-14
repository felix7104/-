import { Lock } from 'lucide-react';
import { OFFICE_INFO } from '../data/jamsilData';

interface FooterProps {
  onOpenStaffPortal: () => void;
}

export function Footer({ onOpenStaffPortal }: FooterProps) {
  return (
    <footer className="bg-forest-950 text-beige-200 border-t border-forest-900">
      <div className="max-w-7xl mx-auto px-6 lg:px-10 py-14">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-10 pb-10 border-b border-forest-800/80">
          {/* Brand & Info */}
          <div className="md:col-span-7 space-y-3">
            <p className="font-sans text-xl font-bold text-beige-50 tracking-tight">
              {OFFICE_INFO.brandName}
            </p>
            <div className="text-sm text-beige-300/90 space-y-1.5 leading-relaxed">
              <p>
                대표: {OFFICE_INFO.ceo}
                <span className="mx-2 text-forest-600" aria-hidden="true">
                  ·
                </span>
                잠실 1·2·3·4·5단지 매매 · 전월세 · 재건축 전문
              </p>
              <p>
                주소: {OFFICE_INFO.address} ({OFFICE_INFO.directions})
              </p>
              <p className="tabular-nums">
                TEL: {OFFICE_INFO.tel}
                <span className="mx-2 text-forest-600" aria-hidden="true">
                  ·
                </span>
                FAX: {OFFICE_INFO.fax}
                <span className="mx-2 text-forest-600" aria-hidden="true">
                  ·
                </span>
                H.P: {OFFICE_INFO.mobile}
              </p>
            </div>

            {/* STAFF ONLY button placed directly below TEL line and above the footer bottom divider */}
            <div className="pt-3">
              <button
                type="button"
                onClick={onOpenStaffPortal}
                className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold tracking-wider text-beige-100 bg-forest-900 hover:bg-forest-800 border border-forest-700 hover:border-beige-400/60 rounded-md transition-colors duration-150 cursor-pointer whitespace-nowrap"
              >
                <Lock className="w-3.5 h-3.5 text-beige-300" />
                <span>STAFF ONLY</span>
              </button>
            </div>
          </div>

          {/* Quick Navigation */}
          <div className="md:col-span-5 flex flex-col sm:flex-row md:justify-end gap-8 text-sm">
            <div>
              <p className="text-xs font-semibold text-beige-100 mb-3">바로가기</p>
              <ul className="space-y-2 text-beige-300/90">
                <li>
                  <a href="#complexes" className="hover:text-beige-50 transition-colors">
                    잠실 1~5단지 안내
                  </a>
                </li>
                <li>
                  <a href="#listings" className="hover:text-beige-50 transition-colors">
                    매물 리스트
                  </a>
                </li>
                <li>
                  <a href="#real-price" className="hover:text-beige-50 transition-colors">
                    잠실 실거래가 확인
                  </a>
                </li>
                <li>
                  <a href="#inquiry" className="hover:text-beige-50 transition-colors">
                    간편 상담 문의
                  </a>
                </li>
                <li>
                  <a href="#location" className="hover:text-beige-50 transition-colors">
                    오시는 길
                  </a>
                </li>
              </ul>
            </div>

            <div>
              <p className="text-xs font-semibold text-beige-100 mb-3">빠른 전화 연결</p>
              <ul className="space-y-2 text-beige-300/90 tabular-nums">
                <li>
                  <a href={OFFICE_INFO.telHref} className="hover:text-beige-50 transition-colors">
                    대표 {OFFICE_INFO.tel}
                  </a>
                </li>
                <li>
                  <a href={OFFICE_INFO.mobileHref} className="hover:text-beige-50 transition-colors">
                    직통 {OFFICE_INFO.mobile}
                  </a>
                </li>
              </ul>
            </div>
          </div>
        </div>

        <div className="pt-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs text-beige-400">
          <p>© {new Date().getFullYear()} {OFFICE_INFO.brandName}. All rights reserved.</p>
          <p>정확한 시세 및 계약 가능 여부는 상담을 통해 실시간 확인해 드립니다.</p>
        </div>
      </div>
    </footer>
  );
}

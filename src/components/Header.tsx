import { useState } from 'react';
import { Menu, X } from 'lucide-react';
import { OFFICE_INFO } from '../data/jamsilData';

interface HeaderProps {
  onNavigateInquiry: () => void;
}

const NAV_LINKS = [
  { href: '#complexes', label: '잠실 1~5단지' },
  { href: '#listings', label: '매물 리스트' },
  { href: '#real-price', label: '실거래가' },
  { href: '#inquiry', label: '간편 상담' },
  { href: '#location', label: '오시는 길' },
];

export function Header({ onNavigateInquiry }: HeaderProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handleMobileAction = () => {
    setMobileMenuOpen(false);
    onNavigateInquiry();
  };

  return (
    <header className="sticky top-0 z-40 bg-beige-100/95 backdrop-blur-sm border-b border-black">
      <div className="max-w-7xl mx-auto px-6 lg:px-10 h-20 md:h-24 flex items-center justify-between gap-6 lg:gap-8">
        {/* Zone 1: Brand mark with simple house logo and 2x typography */}
        <a
          href="#top"
          className="inline-flex items-center gap-2.5 sm:gap-3 font-sans text-2xl sm:text-[28px] lg:text-[36px] xl:text-[40px] leading-none font-bold tracking-tight text-forest-900 hover:text-forest-700 transition-colors duration-150 whitespace-nowrap shrink-0"
        >
          <svg
            viewBox="0 0 36 36"
            fill="none"
            aria-hidden="true"
            className="w-7 h-7 sm:w-8 sm:h-8 lg:w-10 lg:h-10 text-forest-800 shrink-0"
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
          <span className="font-[Verdana] text-[30px]">{OFFICE_INFO.brandName}</span>
        </a>

        {/* Zone 2: Clean single-line navigation links */}
        <nav
          aria-label="주요 메뉴"
          className="hidden lg:flex items-center gap-5 xl:gap-6 text-[15px] font-medium text-ink-700"
        >
          {NAV_LINKS.map((link) => (
            <a
              key={link.href}
              href={link.href}
              className="py-1 font-[Verdana] text-[16px] border-b border-transparent hover:border-forest-800 hover:text-forest-900 transition-colors duration-150 whitespace-nowrap shrink-0"
            >
              {link.label}
            </a>
          ))}
        </nav>

        {/* Zone 3: Single primary CTA + mobile menu toggle */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={onNavigateInquiry}
            className="hidden sm:inline-flex items-center justify-center px-5 py-2.5 text-sm font-medium text-beige-50 bg-forest-800 hover:bg-forest-900 rounded-md transition-colors duration-150 cursor-pointer whitespace-nowrap shrink-0"
          >
            간편 상담 문의
          </button>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-label={mobileMenuOpen ? '메뉴 닫기' : '메뉴 열기'}
            aria-expanded={mobileMenuOpen}
            className="lg:hidden inline-flex items-center justify-center w-11 h-11 rounded-md text-forest-900 hover:bg-beige-200 transition-colors cursor-pointer"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Navigation Drawer */}
      {mobileMenuOpen && (
        <div className="lg:hidden border-t border-beige-300 bg-beige-50 px-6 py-5">
          <nav aria-label="모바일 메뉴" className="flex flex-col gap-1">
            {NAV_LINKS.map((link) => (
              <a
                key={link.href}
                href={link.href}
                onClick={() => setMobileMenuOpen(false)}
                className="py-3 text-base font-medium text-ink-900 border-b border-beige-200 last:border-b-0 hover:text-forest-800 transition-colors"
              >
                {link.label}
              </a>
            ))}
          </nav>
          <div className="mt-5">
            <button
              type="button"
              onClick={handleMobileAction}
              className="w-full py-3 px-5 text-sm font-medium text-beige-50 bg-forest-800 hover:bg-forest-900 rounded-md transition-colors cursor-pointer"
            >
              간편 상담 문의
            </button>
          </div>
        </div>
      )}
    </header>
  );
}

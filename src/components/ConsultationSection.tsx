import { FormEvent, useEffect, useState } from 'react';
import { CheckCircle2, Phone, Smartphone, Printer, X, Clock } from 'lucide-react';
import {
  ASSETS,
  ComplexId,
  OFFICE_INFO,
  PropertyListing,
} from '../data/jamsilData';
import { ResilientImage } from './ResilientImage';

interface ConsultationSectionProps {
  selectedListing: PropertyListing | null;
  onClearSelectedListing: () => void;
}

interface InquiryRecord {
  id: string;
  name: string;
  phone: string;
  consultType: string;
  complex: string;
  budget: string;
  message: string;
  propertyRef?: string;
  createdAt: string;
}

const STORAGE_KEY = 'homerun_realty_inquiries_v1';

const CONSULT_TYPES = ['매매 상담', '전세 상담', '월세 상담', '재건축 상담', '매도·임대 매물 접수'];

const COMPLEX_CHOICES: Array<ComplexId | '단지 미정·추천 희망'> = [
  '1단지',
  '2단지',
  '3단지',
  '4단지',
  '5단지',
  '그외 아파트',
  '오피스텔',
  '상가',
  '빌라',
  '단지 미정·추천 희망',
];

function formatKoreanPhone(raw: string): string {
  const digits = raw.replace(/\D/g, '').slice(0, 11);
  if (digits.length < 4) return digits;
  if (digits.startsWith('02')) {
    if (digits.length <= 5) return `${digits.slice(0, 2)}-${digits.slice(2)}`;
    if (digits.length <= 9) {
      return `${digits.slice(0, 2)}-${digits.slice(2, 5)}-${digits.slice(5)}`;
    }
    return `${digits.slice(0, 2)}-${digits.slice(2, 6)}-${digits.slice(6, 10)}`;
  }
  if (digits.length <= 7) return `${digits.slice(0, 3)}-${digits.slice(3)}`;
  if (digits.length <= 10) {
    return `${digits.slice(0, 3)}-${digits.slice(3, 6)}-${digits.slice(6)}`;
  }
  return `${digits.slice(0, 3)}-${digits.slice(3, 7)}-${digits.slice(7)}`;
}

export function ConsultationSection({
  selectedListing,
  onClearSelectedListing,
}: ConsultationSectionProps) {
  const [fieldKey, setFieldKey] = useState(() => Math.random().toString(36).slice(2, 8));
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [consultType, setConsultType] = useState<string>('매매 상담');
  const [complex, setComplex] = useState<string>('3단지');
  const [budget, setBudget] = useState('');
  const [message, setMessage] = useState('');
  const [agreed, setAgreed] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [submittedRecord, setSubmittedRecord] = useState<InquiryRecord | null>(null);
  const [recentInquiries, setRecentInquiries] = useState<InquiryRecord[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      return saved ? (JSON.parse(saved) as InquiryRecord[]) : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    if (!selectedListing) return;
    setComplex(selectedListing.complexId);
    const matchedType =
      selectedListing.dealType === '재건축'
        ? '재건축 상담'
        : `${selectedListing.dealType} 상담`;
    setConsultType(matchedType);
    setBudget(`${selectedListing.supplyAreaPyeong}평형 · ${selectedListing.priceText}`);
    setMessage(
      `[${selectedListing.id}] ${selectedListing.complexName} ${selectedListing.supplyAreaPyeong}평 (${selectedListing.priceText}) 매물 방문 및 상세 조건 상담을 희망합니다.`
    );
    setSubmittedRecord(null);
    setErrorMsg(null);
  }, [selectedListing]);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setErrorMsg(null);

    const trimmedName = name.trim();
    const digits = phone.replace(/\D/g, '');

    if (trimmedName.length < 2) {
      setErrorMsg('성함을 2자 이상 입력해 주세요.');
      return;
    }

    if (digits.length < 9 || digits.length > 11) {
      setErrorMsg('연락 가능한 전화번호를 정확히 입력해 주세요. (예: 010-1234-5678)');
      return;
    }

    if (!agreed) {
      setErrorMsg('상담 진행을 위해 개인정보 수집 및 이용에 동의해 주세요.');
      return;
    }

    setIsSubmitting(true);
    try {
      const response = await fetch('/api/inquiries', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: trimmedName,
          phone,
          consultType,
          complex,
          budget: budget.trim(),
          message: message.trim() || '빠른 전화 상담을 요청드립니다.',
          propertyRef: selectedListing
            ? `${selectedListing.complexName} ${selectedListing.supplyAreaPyeong}평 (${selectedListing.id})`
            : undefined,
        }),
      });

      const data = (await response.json().catch(() => ({}))) as {
        inquiry?: InquiryRecord;
        error?: string;
      };

      if (!response.ok || !data.inquiry) {
        setErrorMsg(data.error || '상담 문의 접수 중 오류가 발생했습니다. 잠시 후 다시 시도해 주세요.');
        return;
      }

      const record = data.inquiry;
      const nextHistory = [record, ...recentInquiries].slice(0, 5);
      setRecentInquiries(nextHistory);
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(nextHistory));
      } catch {
        // Ignore storage quota errors cleanly
      }

      setSubmittedRecord(record);
      setName('');
      setPhone('');
      setBudget('');
      setMessage('');
      setFieldKey(Math.random().toString(36).slice(2, 8));
      onClearSelectedListing();
    } catch {
      setErrorMsg('서버와 통신하지 못했습니다. 전화(02-419-0011) 또는 잠시 후 다시 시도해 주세요.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <section id="inquiry" className="py-16 lg:py-24 bg-beige-50 border-b border-beige-300/80">
      <div className="max-w-7xl mx-auto px-6 lg:px-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-start">
          {/* Left Editorial Advisory Column */}
          <div className="lg:col-span-5 space-y-8">
            <div>
              <p className="text-[28px] font-bold text-forest-700 mb-2">
                1:1 간편 상담 문의
              </p>
              <h2 className="font-editorial text-3xl sm:text-4xl font-semibold text-forest-950 tracking-tight leading-snug">
                부담 없이 편하게
                <br />
                원하시는 조건을 남겨주세요
              </h2>
              <p className="mt-4 text-[15px] font-bold text-ink-700 leading-relaxed">
                매수·전월세 탐색은 물론, 보유 중인 잠실 1~5단지 매도·임대
                접수나 5단지 재건축 권리 상담까지 대표 {OFFICE_INFO.ceo}이 직접
                검토 후 신속하게 연락드립니다.
              </p>
            </div>

            <div className="aspect-[4/3] rounded-lg overflow-hidden bg-beige-200">
              <ResilientImage
                src={ASSETS.officeLounge}
                alt="홈런 공인중개사무소 상담 공간 분위기"
                fallbackTitle="홈런 공인중개사무소 상담실"
                className="w-full h-full object-cover"
              />
            </div>

            {/* Direct Contact Details */}
            <div className="border-t border-beige-300 pt-6 space-y-3.5 text-[16px] font-bold">
              <div className="flex items-center justify-between gap-4">
                <span className="inline-flex items-center gap-2 text-ink-500">
                  <Phone className="w-4 h-4 text-forest-700" />
                  <span className="text-[18px]">대표 전화</span>
                </span>
                <a
                  href={OFFICE_INFO.telHref}
                  className="font-semibold text-forest-950 hover:text-forest-700 tabular-nums"
                >
                  {OFFICE_INFO.tel}
                </a>
              </div>

              <div className="flex items-center justify-between gap-4">
                <span className="inline-flex items-center gap-2 text-ink-500">
                  <Smartphone className="w-4 h-4 text-forest-700" />
                  <span className="text-[18px]">휴대전화 (H.P)</span>
                </span>
                <a
                  href={OFFICE_INFO.mobileHref}
                  className="font-semibold text-forest-950 hover:text-forest-700 tabular-nums"
                >
                  {OFFICE_INFO.mobile}
                </a>
              </div>

              <div className="flex items-center justify-between gap-4">
                <span className="inline-flex items-center gap-2 text-ink-500">
                  <Printer className="w-4 h-4 text-forest-700" />
                  <span className="text-[18px]">팩스 (FAX)</span>
                </span>
                <span className="font-medium text-ink-900 tabular-nums">
                  {OFFICE_INFO.fax}
                </span>
              </div>

              <div className="flex items-center justify-between gap-4 pt-2 border-t border-beige-200">
                <span className="inline-flex items-center gap-2 text-ink-500">
                  <Clock className="w-4 h-4 text-forest-700" />
                  <span className="text-[18px]">상담 시간</span>
                </span>
                <span className="text-ink-700 text-right tabular-nums">
                  {OFFICE_INFO.hoursWeekday}
                </span>
              </div>
            </div>
          </div>

          {/* Right Form Surface */}
          <div className="lg:col-span-7">
            <div className="bg-beige-100 border border-beige-300 rounded-lg p-6 sm:p-9">
              {submittedRecord ? (
                <div className="py-6 space-y-6">
                  <div className="flex items-start gap-3.5">
                    <CheckCircle2 className="w-7 h-7 text-forest-700 shrink-0 mt-0.5" />
                    <div>
                      <p className="text-xs font-medium text-forest-700 mb-1 tabular-nums">
                        접수번호 {submittedRecord.id} · {submittedRecord.createdAt}
                      </p>
                      <h3 className="font-editorial text-2xl font-semibold text-forest-950">
                        간편 상담 문의가 정상 접수되었습니다
                      </h3>
                      <p className="mt-2 text-sm text-ink-700 leading-relaxed">
                        남겨주신 연락처({submittedRecord.phone})로 대표 {OFFICE_INFO.ceo}이
                        확인 후 빠르게 회신드리겠습니다. 급하신 용무는 대표전화{' '}
                        <a
                          href={OFFICE_INFO.telHref}
                          className="font-semibold text-forest-900 underline underline-offset-4"
                        >
                          {OFFICE_INFO.tel}
                        </a>
                        로 바로 연결하실 수 있습니다.
                      </p>
                    </div>
                  </div>

                  <dl className="bg-beige-50 border border-beige-300 rounded-md p-5 space-y-2.5 text-sm">
                    <div className="flex justify-between gap-4">
                      <dt className="text-ink-500">문의자</dt>
                      <dd className="font-medium text-ink-900">{submittedRecord.name}</dd>
                    </div>
                    <div className="flex justify-between gap-4">
                      <dt className="text-ink-500">상담 유형 / 관심 단지</dt>
                      <dd className="font-medium text-ink-900">
                        {submittedRecord.consultType} · {submittedRecord.complex}
                      </dd>
                    </div>
                    {submittedRecord.propertyRef && (
                      <div className="flex justify-between gap-4">
                        <dt className="text-ink-500">선택 매물</dt>
                        <dd className="font-medium text-forest-900 text-right">
                          {submittedRecord.propertyRef}
                        </dd>
                      </div>
                    )}
                    {submittedRecord.budget && (
                      <div className="flex justify-between gap-4">
                        <dt className="text-ink-500">희망 평형·예산</dt>
                        <dd className="font-medium text-ink-900 text-right">
                          {submittedRecord.budget}
                        </dd>
                      </div>
                    )}
                    <div className="pt-2 border-t border-beige-200">
                      <dt className="text-xs text-ink-500 mb-1">문의 내용</dt>
                      <dd className="text-ink-900 leading-relaxed">{submittedRecord.message}</dd>
                    </div>
                  </dl>

                  <div className="flex flex-wrap items-center gap-3">
                    <button
                      type="button"
                      onClick={() => setSubmittedRecord(null)}
                      className="px-5 py-2.5 text-sm font-medium text-beige-50 bg-forest-800 hover:bg-forest-900 rounded-md transition-colors cursor-pointer"
                    >
                      추가 상담 문의 작성
                    </button>
                    <a
                      href="#listings"
                      className="px-5 py-2.5 text-sm font-medium text-forest-900 bg-beige-50 hover:bg-beige-200 border border-beige-300 rounded-md transition-colors"
                    >
                      매물 목록으로 돌아가기
                    </a>
                  </div>
                </div>
              ) : (
                <form onSubmit={handleSubmit} autoComplete="off" noValidate className="space-y-6">
                  <div className="pb-4 border-b border-beige-300/80">
                    <h3 className="font-[Arial] text-[24px] font-semibold text-forest-950">
                      간편 상담 신청서
                    </h3>
                    <p className="mt-1 text-[14px] text-ink-500">
                      필수 항목(*)만 입력하셔도 빠르게 상담을 도와드립니다.
                    </p>
                  </div>

                  {/* Selected Listing Reference Notice */}
                  {selectedListing && (
                    <div className="bg-forest-100/80 border border-forest-200 rounded-md px-4 py-3 flex items-center justify-between gap-3">
                      <div className="text-sm text-forest-950 min-w-0">
                        <span className="text-xs font-medium text-forest-700 block">
                          선택하신 매물로 상담 연결됨
                        </span>
                        <span className="font-semibold truncate block">
                          {selectedListing.complexName} {selectedListing.supplyAreaPyeong}평 ·{' '}
                          {selectedListing.priceText} ({selectedListing.id})
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={onClearSelectedListing}
                        aria-label="선택 매물 해제"
                        className="p-1.5 text-forest-800 hover:bg-forest-200/70 rounded-md cursor-pointer shrink-0"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                  )}

                  {/* Consult Type Buttons */}
                  <div>
                    <label className="block text-sm font-medium text-forest-950 mb-2.5">
                      상담 유형 *
                    </label>
                    <div className="flex flex-wrap gap-2">
                      {CONSULT_TYPES.map((type) => {
                        const isActive = consultType === type;
                        return (
                          <button
                            key={type}
                            type="button"
                            onClick={() => setConsultType(type)}
                            className={`px-3.5 py-2 text-sm rounded-md transition-colors duration-150 cursor-pointer whitespace-nowrap shrink-0 ${
                              isActive
                                ? 'bg-forest-800 text-beige-50 font-medium'
                                : 'bg-beige-50 text-ink-700 border border-beige-300 hover:border-forest-600'
                            }`}
                          >
                            {type}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Complex Selector */}
                  <div>
                    <label className="block text-sm font-medium text-forest-950 mb-2.5">
                      관심 단지
                    </label>
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                      {COMPLEX_CHOICES.map((choice) => {
                        const isActive = complex === choice;
                        const displayLabel =
                          choice === '1단지'
                            ? '1단지 (엘스)'
                            : choice === '2단지'
                              ? '2단지 (리센츠)'
                              : choice === '3단지'
                                ? '3단지 (트리지움)'
                                : choice === '4단지'
                                  ? '4단지 (레이크팰리스)'
                                  : choice === '5단지'
                                    ? '5단지 (주공5단지)'
                                    : choice;
                        return (
                          <button
                            key={choice}
                            type="button"
                            onClick={() => setComplex(choice)}
                            className={`px-3 py-2 text-sm rounded-md text-center transition-colors duration-150 cursor-pointer truncate ${
                              isActive
                                ? 'bg-forest-100 text-forest-950 font-semibold border border-forest-700'
                                : 'bg-beige-50 text-ink-700 border border-beige-300 hover:border-forest-600'
                            }`}
                          >
                            {displayLabel}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Name & Phone */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label
                        htmlFor={`c-f1-${fieldKey}`}
                        className="block text-sm font-medium text-forest-950 mb-1.5"
                      >
                        성함 *
                      </label>
                      <input
                        id={`c-f1-${fieldKey}`}
                        name={`c-f1-${fieldKey}`}
                        type="text"
                        required
                        autoComplete="new-password"
                        data-lpignore="true"
                        data-form-type="other"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder="홍길동"
                        className="w-full px-4 py-2.5 text-sm bg-beige-50 border border-beige-300 rounded-md text-ink-900 placeholder:text-ink-500/60 focus:border-forest-700 focus:outline-none"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor={`c-f2-${fieldKey}`}
                        className="block text-sm font-medium text-forest-950 mb-1.5"
                      >
                        연락처 *
                      </label>
                      <input
                        id={`c-f2-${fieldKey}`}
                        name={`c-f2-${fieldKey}`}
                        type="text"
                        inputMode="tel"
                        required
                        autoComplete="new-password"
                        data-lpignore="true"
                        data-form-type="other"
                        value={phone}
                        onChange={(e) => setPhone(formatKoreanPhone(e.target.value))}
                        placeholder="010-0000-0000"
                        className="w-full px-4 py-2.5 text-sm bg-beige-50 border border-beige-300 rounded-md text-ink-900 placeholder:text-ink-500/60 tabular-nums focus:border-forest-700 focus:outline-none"
                      />
                    </div>
                  </div>

                  {/* Desired Size / Budget */}
                  <div>
                    <label
                      htmlFor={`c-f3-${fieldKey}`}
                      className="block text-sm font-medium text-forest-950 mb-1.5"
                    >
                      희망 평형 및 예산 <span className="text-xs font-normal text-ink-500">(선택)</span>
                    </label>
                    <input
                      id={`c-f3-${fieldKey}`}
                      name={`c-f3-${fieldKey}`}
                      type="text"
                      autoComplete="new-password"
                      data-lpignore="true"
                      data-form-type="other"
                      value={budget}
                      onChange={(e) => setBudget(e.target.value)}
                      placeholder="예: 33평형 / 전세 13억대 / 2027년 2월 입주 희망"
                      className="w-full px-4 py-2.5 text-sm bg-beige-50 border border-beige-300 rounded-md text-ink-900 placeholder:text-ink-500/60 focus:border-forest-700 focus:outline-none"
                    />
                  </div>

                  {/* Message */}
                  <div>
                    <label
                      htmlFor={`c-f4-${fieldKey}`}
                      className="block text-sm font-medium text-forest-950 mb-1.5"
                    >
                      문의 내용 <span className="text-xs font-normal text-ink-500">(선택)</span>
                    </label>
                    <textarea
                      id={`c-f4-${fieldKey}`}
                      name={`c-f4-${fieldKey}`}
                      rows={4}
                      autoComplete="off"
                      data-lpignore="true"
                      data-form-type="other"
                      value={message}
                      onChange={(e) => setMessage(e.target.value)}
                      placeholder="학군, 조망, 입주 시기, 매도·임대 접수 조건 등 궁금하신 내용을 편하게 적어주세요."
                      className="w-full px-4 py-3 text-sm bg-beige-50 border border-beige-300 rounded-md text-ink-900 placeholder:text-ink-500/60 leading-relaxed focus:border-forest-700 focus:outline-none resize-y"
                    />
                  </div>

                  {/* Privacy Agreement */}
                  <label className="flex items-start gap-2.5 text-xs text-ink-700 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={agreed}
                      onChange={(e) => setAgreed(e.target.checked)}
                      className="mt-0.5 w-4 h-4 accent-forest-800 rounded cursor-pointer"
                    />
                    <span className="leading-relaxed text-[14px]">
                      상담 회신 및 매물 안내를 위해 성함과 연락처를 수집·이용하는 것에 동의합니다.
                      수집된 정보는 상담 목적 외에 사용되지 않습니다.
                    </span>
                  </label>

                  {/* Error Message */}
                  {errorMsg && (
                    <p
                      role="alert"
                      className="text-sm font-medium text-red-800 bg-red-50 border border-red-200 rounded-md px-4 py-2.5"
                    >
                      {errorMsg}
                    </p>
                  )}

                  {/* Submit Button */}
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="w-full py-3.5 px-6 text-[15px] font-medium text-beige-50 bg-forest-800 hover:bg-forest-900 disabled:opacity-60 rounded-md transition-colors duration-150 cursor-pointer"
                  >
                    {isSubmitting ? '상담 문의 접수 중...' : '간편 상담 문의 접수하기'}
                  </button>
                </form>
              )}

              {/* Local Recent Inquiry Receipt Log (if user has submitted before) */}
              {recentInquiries.length > 0 && !submittedRecord && (
                <div className="mt-8 pt-6 border-t border-beige-300 text-[16px]">
                  <p className="text-[14px] font-bold text-forest-700 mb-3">
                    최근 접수한 내 상담 내역 ({recentInquiries.length}건)
                  </p>
                  <ul className="space-y-2">
                    {recentInquiries.slice(0, 3).map((item) => (
                      <li
                        key={item.id}
                        className="flex flex-wrap items-center justify-between gap-2 text-[14px] font-bold text-ink-700 py-2 border-b border-beige-200 last:border-b-0"
                      >
                        <span className="font-medium text-ink-900">
                          {item.consultType} · {item.complex}
                        </span>
                        <span className="text-ink-500 tabular-nums">
                          {item.id} · {item.createdAt}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

import 'dotenv/config';
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import express from 'express';
import type { NextFunction, Request, Response } from 'express';
import type { ComplexId, DealType, PropertyListing } from './src/data/jamsilData.ts';

const IS_PRODUCTION = process.env.NODE_ENV === 'production';
const PORT = IS_PRODUCTION ? Number(process.env.PORT) || 3000 : 3000;
const ROOT_DIR = process.cwd();

function resolveWritableDataDir(): string {
  const preferred = path.resolve(ROOT_DIR, 'data');
  try {
    fs.mkdirSync(preferred, { recursive: true });
    fs.accessSync(preferred, fs.constants.W_OK);
    return preferred;
  } catch {
    const fallback = path.resolve(os.tmpdir(), 'homerun-realty-data');
    try {
      fs.mkdirSync(fallback, { recursive: true });
    } catch {
      // Fall back to in-memory only if tmpdir is also restricted
    }
    return fallback;
  }
}

const DATA_DIR = resolveWritableDataDir();
const STORE_PATH = path.resolve(DATA_DIR, 'store.json');
const NEONET_CACHE_PATH = path.resolve(DATA_DIR, 'neonet-cache.json');

// Ensure confined storage paths inside DATA_DIR
if (
  !STORE_PATH.startsWith(DATA_DIR + path.sep) ||
  !NEONET_CACHE_PATH.startsWith(DATA_DIR + path.sep)
) {
  throw new Error('Invalid store path configuration');
}

const VALID_DEAL_TYPES: ReadonlySet<string> = new Set(['매매', '전세', '월세', '재건축']);
const VALID_COMPLEX_IDS: ReadonlySet<string> = new Set([
  '1단지',
  '2단지',
  '3단지',
  '4단지',
  '5단지',
  '그외 아파트',
  '오피스텔',
  '상가',
  '빌라',
]);
const COMPLEX_NAMES: Record<ComplexId, string> = {
  '1단지': '잠실 1단지 엘스',
  '2단지': '잠실 2단지 리센츠',
  '3단지': '잠실 3단지 트리지움',
  '4단지': '잠실 4단지 레이크팰리스',
  '5단지': '잠실 5단지 주공5단지',
  '그외 아파트': '그외 아파트',
  오피스텔: '오피스텔',
  상가: '상가',
  빌라: '빌라',
};

type InquiryStatus = '접수됨' | '상담중' | '상담완료';
const VALID_INQUIRY_STATUSES: ReadonlySet<string> = new Set([
  '접수됨',
  '상담중',
  '상담완료',
]);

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
  status: InquiryStatus;
  adminMemo: string;
}

interface StoreData {
  adminPasswordHash: string | null; // Format: scrypt$<saltHex>$<hashHex>
  listings: PropertyListing[];
  inquiries: InquiryRecord[];
  neonetOverrides: Record<string, Partial<PropertyListing>>;
  deletedNeonetIds: string[];
}

function isSafeNeonetId(id: string): boolean {
  return /^NN-\d{5,15}$/.test(id);
}

// Ephemeral session signing key fallback in memory if not configured in env
const SESSION_SECRET =
  process.env.STAFF_SESSION_SECRET && process.env.STAFF_SESSION_SECRET.trim().length >= 16
    ? process.env.STAFF_SESSION_SECRET.trim()
    : crypto.randomBytes(32).toString('hex');

const TOKEN_TTL_MS = 12 * 60 * 60 * 1000; // 12 hours

// Simple in-memory login rate limiter (per IP)
const loginAttempts = new Map<string, { count: number; resetAt: number }>();
const LOGIN_WINDOW_MS = 5 * 60 * 1000;
const MAX_LOGIN_ATTEMPTS = 5;

// Salted scrypt digest for the fixed STAFF ONLY passcode (never stored in plaintext)
const FIXED_ADMIN_PASSWORD_HASH =
  'scrypt$b43860963f4c37176bfc982ed911aee8$83bed6949db20f5bda68e815e0af290a67b79b9ee3b2d5b92d4115ce1d8406cfb929a47a889e026ef3d446b53fccb5a6f88a0f7b9b71840b666d267f30d28aef';

function sanitizeNeonetOverrides(
  raw: unknown
): Record<string, Partial<PropertyListing>> {
  const safe: Record<string, Partial<PropertyListing>> = {};
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return safe;
  for (const [key, value] of Object.entries(raw as Record<string, unknown>)) {
    if (!isSafeNeonetId(key)) continue;
    if (value && typeof value === 'object' && !Array.isArray(value)) {
      safe[key] = value as Partial<PropertyListing>;
    }
  }
  return safe;
}

function sanitizeDeletedNeonetIds(raw: unknown): string[] {
  if (!Array.isArray(raw)) return [];
  const unique = new Set<string>();
  for (const entry of raw) {
    if (typeof entry === 'string' && isSafeNeonetId(entry)) {
      unique.add(entry);
    }
  }
  return Array.from(unique);
}

function ensureStoreFile(): StoreData {
  const initial: StoreData = {
    adminPasswordHash: null,
    listings: [],
    inquiries: [],
    neonetOverrides: {},
    deletedNeonetIds: [],
  };

  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    if (!fs.existsSync(STORE_PATH)) {
      fs.writeFileSync(STORE_PATH, JSON.stringify(initial, null, 2), 'utf8');
      return initial;
    }

    const raw = fs.readFileSync(STORE_PATH, 'utf8');
    const parsed = JSON.parse(raw) as Partial<StoreData>;
    return {
      adminPasswordHash:
        typeof parsed.adminPasswordHash === 'string' ? parsed.adminPasswordHash : null,
      listings: Array.isArray(parsed.listings) ? parsed.listings : [],
      inquiries: Array.isArray(parsed.inquiries) ? parsed.inquiries : [],
      neonetOverrides: sanitizeNeonetOverrides(parsed.neonetOverrides),
      deletedNeonetIds: sanitizeDeletedNeonetIds(parsed.deletedNeonetIds),
    };
  } catch {
    return initial;
  }
}

let store: StoreData = ensureStoreFile();

function persistStore(): void {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    const tmpPath = path.resolve(DATA_DIR, `store.${process.pid}.tmp`);
    if (!tmpPath.startsWith(DATA_DIR + path.sep)) {
      throw new Error('Invalid temporary store path');
    }
    fs.writeFileSync(tmpPath, JSON.stringify(store, null, 2), 'utf8');
    fs.renameSync(tmpPath, STORE_PATH);
  } catch (err) {
    console.warn('Non-fatal: failed to persist store to disk, continuing in memory:', err);
  }
}

function getEnvAdminPassword(): string | null {
  const val = process.env.STAFF_ADMIN_PASSWORD;
  return val && val.trim().length > 0 ? val.trim() : null;
}

function verifyScryptHash(password: string, stored: string): boolean {
  const parts = stored.split('$');
  if (parts.length !== 3 || parts[0] !== 'scrypt') return false;
  const [, salt, hashHex] = parts;
  if (!salt || !hashHex) return false;
  const derived = crypto.scryptSync(password, salt, 64);
  const expected = Buffer.from(hashHex, 'hex');
  if (derived.length !== expected.length) return false;
  return crypto.timingSafeEqual(derived, expected);
}

function verifyEnvPassword(input: string, envPassword: string): boolean {
  const inputDigest = crypto.createHash('sha256').update(input, 'utf8').digest();
  const envDigest = crypto.createHash('sha256').update(envPassword, 'utf8').digest();
  return crypto.timingSafeEqual(inputDigest, envDigest);
}

function issueSessionToken(): string {
  const payload = Buffer.from(
    JSON.stringify({
      role: 'staff',
      iat: Date.now(),
      exp: Date.now() + TOKEN_TTL_MS,
      nonce: crypto.randomBytes(8).toString('hex'),
    }),
    'utf8'
  ).toString('base64url');
  const sig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(payload)
    .digest('base64url');
  return `${payload}.${sig}`;
}

function verifySessionToken(token: string): boolean {
  const parts = token.split('.');
  if (parts.length !== 2) return false;
  const [payloadB64, sigB64] = parts;
  if (!payloadB64 || !sigB64) return false;

  const expectedSig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(payloadB64)
    .digest('base64url');

  const sigBuf = Buffer.from(sigB64, 'utf8');
  const expectedBuf = Buffer.from(expectedSig, 'utf8');
  if (sigBuf.length !== expectedBuf.length || !crypto.timingSafeEqual(sigBuf, expectedBuf)) {
    return false;
  }

  try {
    const parsed = JSON.parse(
      Buffer.from(payloadB64, 'base64url').toString('utf8')
    ) as { role?: string; exp?: number };
    if (parsed.role !== 'staff' || typeof parsed.exp !== 'number') return false;
    return Date.now() < parsed.exp;
  } catch {
    return false;
  }
}

function requireAdmin(req: Request, res: Response, next: NextFunction): void {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: '관리자 인증이 필요합니다.' });
    return;
  }
  const token = authHeader.slice('Bearer '.length).trim();
  if (!verifySessionToken(token)) {
    res.status(401).json({ error: '세션이 만료되었거나 유효하지 않습니다. 다시 로그인해 주세요.' });
    return;
  }
  next();
}

function cleanString(value: unknown, maxLen: number): string {
  if (typeof value !== 'string') return '';
  return value.trim().slice(0, maxLen);
}

function isSafeImageUrl(url: string): boolean {
  if (!url) return false;
  if (url.startsWith('/src/assets/') || url.startsWith('/assets/')) {
    return !url.includes('..');
  }
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

function formatNowKorean(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  const hh = String(now.getHours()).padStart(2, '0');
  const mm = String(now.getMinutes()).padStart(2, '0');
  return `${y}.${m}.${d} ${hh}:${mm}`;
}

function generateListingIdFromDong(
  buildingDong: string,
  complexId: ComplexId,
  existingListings: PropertyListing[],
  currentListingId?: string
): string {
  const dongDigits = buildingDong.replace(/\D/g, '');
  if (dongDigits.length > 0) {
    const baseId = `HR-${dongDigits}`;
    const isTaken = (candidate: string) =>
      existingListings.some((item) => item.id === candidate && item.id !== currentListingId);
    if (!isTaken(baseId)) {
      return baseId;
    }
    let suffix = 2;
    while (isTaken(`${baseId}-${suffix}`)) {
      suffix += 1;
    }
    return `${baseId}-${suffix}`;
  }

  if (currentListingId) {
    return currentListingId;
  }

  const prefixMap: Record<ComplexId, string> = {
    '1단지': '1',
    '2단지': '2',
    '3단지': '3',
    '4단지': '4',
    '5단지': '5',
    '그외 아파트': 'OA',
    오피스텔: 'OP',
    상가: 'SG',
    빌라: 'VL',
  };
  return `HR-${prefixMap[complexId]}${String(Math.floor(10 + Math.random() * 90))}${String(Date.now()).slice(-2)}`;
}

function validateAndBuildListing(
  body: Record<string, unknown>,
  existingListings: PropertyListing[],
  currentListingId?: string,
  preserveCurrentId = false
): { listing?: PropertyListing; error?: string } {
  const complexIdRaw = cleanString(body.complexId, 20);
  if (!VALID_COMPLEX_IDS.has(complexIdRaw)) {
    return { error: '유효한 매물 구분(1~5단지/그외 아파트/오피스텔/상가/빌라)을 선택해 주세요.' };
  }
  const complexId = complexIdRaw as ComplexId;

  const dealTypeRaw = cleanString(body.dealType, 20);
  if (!VALID_DEAL_TYPES.has(dealTypeRaw)) {
    return { error: '유효한 거래 유형(매매/전세/월세/재건축)을 선택해 주세요.' };
  }
  const dealType = dealTypeRaw as DealType;

  const title = cleanString(body.title, 120);
  if (title.length < 2) {
    return { error: '매물 제목을 2자 이상 입력해 주세요.' };
  }

  const priceText = cleanString(body.priceText, 50);
  if (priceText.length < 1) {
    return { error: '가격 표기를 입력해 주세요.' };
  }

  const priceSortValue = Number(body.priceSortValue);
  if (!Number.isFinite(priceSortValue) || priceSortValue < 0 || priceSortValue > 100000000) {
    return { error: '정렬용 금액(만원 단위)을 올바른 숫자로 입력해 주세요.' };
  }

  const exclusiveAreaSqm = Number(body.exclusiveAreaSqm);
  if (!Number.isFinite(exclusiveAreaSqm) || exclusiveAreaSqm <= 0 || exclusiveAreaSqm > 1000) {
    return { error: '전용 면적(㎡)을 올바른 숫자로 입력해 주세요.' };
  }

  const supplyAreaPyeong = Number(body.supplyAreaPyeong);
  if (!Number.isFinite(supplyAreaPyeong) || supplyAreaPyeong <= 0 || supplyAreaPyeong > 300) {
    return { error: '공급 평형(평)을 올바른 숫자로 입력해 주세요.' };
  }

  const image = cleanString(body.image, 300) || '/src/assets/images/jamsil_interior_living_1796711996139.jpg';
  if (!isSafeImageUrl(image)) {
    return { error: '이미지는 기본 제공 사진 또는 https:// 주소만 사용할 수 있습니다.' };
  }

  const rawFeatures = Array.isArray(body.features)
    ? body.features
        .map((f) => cleanString(f, 40))
        .filter((f) => f.length > 0)
        .slice(0, 8)
    : [];

  const now = new Date();
  const defaultRegistered = `${now.getFullYear()}.${String(now.getMonth() + 1).padStart(2, '0')}`;
  const buildingDong = cleanString(body.buildingDong, 30);
  const unitHo = cleanString(body.unitHo, 30);
  const id =
    preserveCurrentId && currentListingId
      ? currentListingId
      : generateListingIdFromDong(
          buildingDong,
          complexId,
          existingListings,
          currentListingId
        );

  const listing: PropertyListing = {
    id,
    complexId,
    complexName: COMPLEX_NAMES[complexId],
    dealType,
    title,
    priceText,
    priceSortValue: Math.round(priceSortValue),
    exclusiveAreaSqm: Math.round(exclusiveAreaSqm * 100) / 100,
    supplyAreaPyeong: Math.round(supplyAreaPyeong * 10) / 10,
    floorText: cleanString(body.floorText, 40) || '중층',
    ...(buildingDong ? { buildingDong } : {}),
    ...(unitHo ? { unitHo } : {}),
    direction: cleanString(body.direction, 40) || '남향',
    roomsText: cleanString(body.roomsText, 40) || '방 3 · 욕실 2',
    moveInDate: cleanString(body.moveInDate, 50) || '입주 협의',
    maintenanceFee: cleanString(body.maintenanceFee, 40) || '관리규약 따름',
    registeredDate: cleanString(body.registeredDate, 20) || defaultRegistered,
    summary: cleanString(body.summary, 400) || title,
    brokerComment:
      cleanString(body.brokerComment, 400) ||
      '현장 확인 완료 매물입니다. 자세한 조건은 전화 또는 방문 상담 시 안내해 드립니다.',
    features: rawFeatures.length > 0 ? rawFeatures : ['현장 확인 완료'],
    image,
    imageAlt: cleanString(body.imageAlt, 120) || `${COMPLEX_NAMES[complexId]} ${supplyAreaPyeong}평 매물`,
    isFeatured: Boolean(body.isFeatured),
  };

  return { listing };
}

const NEONET_HOST = 'smart0011.neonet.co.kr';
const NEONET_AGENCY_CD = '0891468';
const NEONET_HOME_URL =
  `https://${NEONET_HOST}/novo-agency-home/view/common/Home.neo?select_menu=M`;
const NEONET_LIST_PATH = '/novo-agency-home/view/offerings/OfferingsList.neo';
const NEONET_LIST_BASE_URL = `https://${NEONET_HOST}${NEONET_LIST_PATH}`;
const NEONET_DETAIL_BASE_URL =
  `https://${NEONET_HOST}/novo-agency-home/view/offerings/OfferingsDetail.neo`;
const NEONET_MAX_PAGES_PER_TYPE = 15;
const KST_OFFSET_MS = 9 * 60 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;
const NEONET_AUTO_REFRESH_TTL_MS = 10 * 60 * 1000; // Auto-sync every 10 minutes + daily 07:00 KST
const PUBLIC_MANUAL_REFRESH_COOLDOWN_MS = 15 * 1000; // Prevent upstream abuse on public manual refresh

const COMPLEX_IMAGES: Record<ComplexId, string> = {
  '1단지': '/src/assets/images/jamsil_park_walkway_1796711996072.jpg',
  '2단지': '/src/assets/images/jamsil_hanriver_view_1796711996016.jpg',
  '3단지': '/src/assets/images/jamsil_interior_living_1796711996139.jpg',
  '4단지': '/src/assets/images/hero_jamsil_seokchon_1796711994163.jpg',
  '5단지': '/src/assets/images/jamsil_hanriver_view_1796711996016.jpg',
  '그외 아파트': '/src/assets/images/jamsil_interior_living_1796711996139.jpg',
  오피스텔: '/src/assets/images/jamsil_office_consultation_1796711996913.jpg',
  상가: '/src/assets/images/hero_jamsil_seokchon_1796711994163.jpg',
  빌라: '/src/assets/images/jamsil_interior_living_1796711996139.jpg',
};

const NEONET_CACHE_VERSION = 4;
type NeonetSyncType = 'auto-07am' | 'auto-interval' | 'manual-public' | 'manual-admin';
type NeonetOfferGbn = 'P' | 'L' | 'M';

interface NeonetCacheState {
  cacheVersion?: number;
  listings: PropertyListing[];
  fetchedAt: number;
  syncedAtLabel: string;
  lastSyncType: NeonetSyncType;
}

function formatKstTimestamp(ms: number): string {
  const kst = new Date(ms + KST_OFFSET_MS);
  const y = kst.getUTCFullYear();
  const m = String(kst.getUTCMonth() + 1).padStart(2, '0');
  const d = String(kst.getUTCDate()).padStart(2, '0');
  const hh = String(kst.getUTCHours()).padStart(2, '0');
  const mm = String(kst.getUTCMinutes()).padStart(2, '0');
  return `${y}.${m}.${d} ${hh}:${mm}`;
}

function getSevenAmKstBounds(nowMs: number): {
  mostRecentSevenAmMs: number;
  nextSevenAmMs: number;
} {
  const kst = new Date(nowMs + KST_OFFSET_MS);
  const todaySevenAmMs =
    Date.UTC(kst.getUTCFullYear(), kst.getUTCMonth(), kst.getUTCDate(), 7, 0, 0, 0) -
    KST_OFFSET_MS;
  if (nowMs >= todaySevenAmMs) {
    return {
      mostRecentSevenAmMs: todaySevenAmMs,
      nextSevenAmMs: todaySevenAmMs + DAY_MS,
    };
  }
  return {
    mostRecentSevenAmMs: todaySevenAmMs - DAY_MS,
    nextSevenAmMs: todaySevenAmMs,
  };
}

function loadNeonetCacheFromDisk(): NeonetCacheState | null {
  try {
    if (!fs.existsSync(NEONET_CACHE_PATH)) return null;
    const raw = fs.readFileSync(NEONET_CACHE_PATH, 'utf8');
    const parsed = JSON.parse(raw) as Partial<NeonetCacheState>;
    if (
      parsed.cacheVersion !== NEONET_CACHE_VERSION ||
      !Array.isArray(parsed.listings) ||
      typeof parsed.fetchedAt !== 'number'
    ) {
      return null;
    }
    return {
      cacheVersion: NEONET_CACHE_VERSION,
      listings: parsed.listings,
      fetchedAt: parsed.fetchedAt,
      syncedAtLabel:
        typeof parsed.syncedAtLabel === 'string'
          ? parsed.syncedAtLabel
          : formatKstTimestamp(parsed.fetchedAt),
      lastSyncType:
        parsed.lastSyncType === 'manual-admin' ||
        parsed.lastSyncType === 'manual-public' ||
        parsed.lastSyncType === 'auto-interval'
          ? parsed.lastSyncType
          : 'auto-07am',
    };
  } catch {
    return null;
  }
}

function persistNeonetCache(cache: NeonetCacheState): void {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    const tmpPath = path.resolve(DATA_DIR, `neonet-cache.${process.pid}.tmp`);
    if (!tmpPath.startsWith(DATA_DIR + path.sep)) return;
    fs.writeFileSync(tmpPath, JSON.stringify(cache), 'utf8');
    fs.renameSync(tmpPath, NEONET_CACHE_PATH);
  } catch {
    // Non-fatal: keep cache in memory if disk write fails
  }
}

let neonetCache: NeonetCacheState | null = loadNeonetCacheFromDisk();
let neonetInFlightSync: Promise<NeonetCacheState> | null = null;
let lastPublicManualSyncMs = 0;
let dailyNeonetTimer: ReturnType<typeof setTimeout> | null = null;
let periodicNeonetTimer: ReturnType<typeof setInterval> | null = null;

function decodeHtmlEntities(input: string): string {
  return input
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'");
}

function stripTags(html: string): string {
  return decodeHtmlEntities(html.replace(/<[^>]+>/g, ' '))
    .replace(/\s+/g, ' ')
    .trim();
}

const COMMERCIAL_GBN_CODES: ReadonlySet<string> = new Set([
  'SG',
  'SR',
  'ST',
  'OF',
  'CM',
  'S1',
  'S2',
  'BD',
]);
const VILLA_GBN_CODES: ReadonlySet<string> = new Set([
  'VL',
  'YR',
  'DS',
  'DG',
  'JT',
  'RH',
  'OR',
  'HD',
]);

function mapNeonetCategory(
  rawName: string,
  sortLabel: string,
  offeringsGbn: string
): {
  complexId: ComplexId;
  complexName: string;
  isNonApartment: boolean;
  isOtherApartment?: boolean;
} | null {
  const normalizedName = rawName.replace(/\s+/g, '');
  const normalizedSort = sortLabel.replace(/\s+/g, '');
  const upperGbn = offeringsGbn.toUpperCase();

  if (upperGbn === 'OP' || normalizedSort.includes('오피스텔')) {
    return { complexId: '오피스텔', complexName: COMPLEX_NAMES['오피스텔'], isNonApartment: true };
  }
  if (
    COMMERCIAL_GBN_CODES.has(upperGbn) ||
    normalizedSort.includes('상가') ||
    normalizedSort.includes('점포') ||
    normalizedSort.includes('사무실') ||
    normalizedSort.includes('근린') ||
    normalizedSort.includes('빌딩')
  ) {
    return { complexId: '상가', complexName: COMPLEX_NAMES['상가'], isNonApartment: true };
  }
  if (
    VILLA_GBN_CODES.has(upperGbn) ||
    normalizedSort.includes('빌라') ||
    normalizedSort.includes('연립') ||
    normalizedSort.includes('다세대') ||
    normalizedSort.includes('다가구') ||
    normalizedSort.includes('단독') ||
    normalizedSort.includes('주택') ||
    normalizedSort.includes('원룸')
  ) {
    return { complexId: '빌라', complexName: COMPLEX_NAMES['빌라'], isNonApartment: true };
  }

  if (normalizedName.includes('엘스')) {
    return { complexId: '1단지', complexName: COMPLEX_NAMES['1단지'], isNonApartment: false };
  }
  if (normalizedName.includes('리센츠')) {
    return { complexId: '2단지', complexName: COMPLEX_NAMES['2단지'], isNonApartment: false };
  }
  if (normalizedName.includes('트리지움')) {
    return { complexId: '3단지', complexName: COMPLEX_NAMES['3단지'], isNonApartment: false };
  }
  if (normalizedName.includes('레이크팰리스') || normalizedName.includes('레이크')) {
    return { complexId: '4단지', complexName: COMPLEX_NAMES['4단지'], isNonApartment: false };
  }
  if (normalizedName.includes('5단지') || normalizedName.includes('주공5')) {
    return { complexId: '5단지', complexName: COMPLEX_NAMES['5단지'], isNonApartment: false };
  }
  if (
    upperGbn === 'AT' ||
    upperGbn === 'AP' ||
    upperGbn === 'JS' ||
    normalizedSort.includes('아파트') ||
    normalizedSort.includes('주상복합') ||
    normalizedSort.includes('재건축') ||
    normalizedSort.includes('분양권') ||
    normalizedName.length > 0
  ) {
    return {
      complexId: '그외 아파트',
      complexName: COMPLEX_NAMES['그외 아파트'],
      isNonApartment: false,
      isOtherApartment: true,
    };
  }
  return null;
}

function formatManwonKorean(amountManwon: number): string {
  if (!Number.isFinite(amountManwon) || amountManwon <= 0) return '가격 협의';
  const eok = Math.floor(amountManwon / 10000);
  const man = Math.round(amountManwon % 10000);
  if (eok > 0 && man > 0) {
    return `${eok}억 ${man.toLocaleString()}만`;
  }
  if (eok > 0) {
    return `${eok}억`;
  }
  return `${man.toLocaleString()}만`;
}

function parseNeonetPrice(
  rawPrice: string,
  dealType: DealType
): {
  priceText: string;
  priceSortValue: number;
  depositText?: string;
  monthlyRentText?: string;
} {
  const cleaned = rawPrice.replace(/,/g, '').trim();
  if (dealType === '월세' && cleaned.includes('/')) {
    const [depRaw, rentRaw] = cleaned.split('/');
    const depVal = Number(depRaw.replace(/[^\d.]/g, '')) || 0;
    const rentVal = Number(rentRaw.replace(/[^\d.]/g, '')) || 0;
    const depText = formatManwonKorean(depVal);
    const rentText = rentVal > 0 ? `${rentVal.toLocaleString()}만` : '협의';
    return {
      priceText: `보증금 ${depText} / 월 ${rentText}`,
      priceSortValue: depVal,
      depositText: depText,
      monthlyRentText: rentText,
    };
  }

  const val = Number(cleaned.replace(/[^\d.]/g, '')) || 0;
  const formatted = formatManwonKorean(val);
  if (dealType === '전세') {
    return {
      priceText: `전세 ${formatted}`,
      priceSortValue: val,
      depositText: formatted,
    };
  }
  return {
    priceText: formatted,
    priceSortValue: val,
  };
}

function estimateExclusiveAreaSqm(supplySqm: number, isNonApartment: boolean): number {
  if (isNonApartment) {
    return Math.round(supplySqm * 0.65 * 100) / 100;
  }
  if (supplySqm <= 48) return 27.68;
  if (supplySqm <= 88) return 59.88;
  if (supplySqm <= 116) return 84.83;
  if (supplySqm <= 132) return 98.5;
  if (supplySqm <= 152) return 114.7;
  if (supplySqm <= 165) return 124.22;
  return 149.45;
}

function isValidOfferingsGbn(code: string): boolean {
  return /^[A-Z0-9]{2,4}$/.test(code);
}

function isValidAgencyCd(code: string): boolean {
  return /^\d{4,12}$/.test(code);
}

function extractAgencyCdFromHtml(html: string): string {
  const match = html.match(/agency_cd=(\d{4,12})/i);
  if (match && isValidAgencyCd(match[1])) {
    return match[1];
  }
  return NEONET_AGENCY_CD;
}

function extractNeonetSidebarTargets(
  html: string
): Array<{ offeringsGbn: string; offerGbn: NeonetOfferGbn }> {
  const seen = new Set<string>();
  const targets: Array<{ offeringsGbn: string; offerGbn: NeonetOfferGbn }> = [];
  const addTarget = (offeringsGbn: string, offerGbn: NeonetOfferGbn) => {
    const cleanGbn = offeringsGbn.toUpperCase();
    if (!isValidOfferingsGbn(cleanGbn)) return;
    const key = `${cleanGbn}:${offerGbn}`;
    if (seen.has(key)) return;
    seen.add(key);
    targets.push({ offeringsGbn: cleanGbn, offerGbn });
  };

  // Discover all active offering category + deal links from BudongsanBank's Home/Sidebar menu
  const menuRegex = /OfferingsList\.neo\?([^"'<> ]+)/gi;
  for (const match of html.matchAll(menuRegex)) {
    const query = decodeHtmlEntities(match[1] || '');
    const params = new URLSearchParams(query);
    const offerGbn = params.get('offer_gbn');
    const offeringsGbn = params.get('offerings_gbn');
    if (
      (offerGbn === 'P' || offerGbn === 'L' || offerGbn === 'M') &&
      offeringsGbn &&
      isValidOfferingsGbn(offeringsGbn.toUpperCase())
    ) {
      addTarget(offeringsGbn, offerGbn);
    }
  }

  // Only fall back to default targets when sidebar discovery returned nothing
  if (targets.length === 0) {
    addTarget('AT', 'P');
    addTarget('AT', 'L');
    addTarget('AT', 'M');
    addTarget('OP', 'L');
  }

  return targets;
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function fetchNeonetUrl(pathAndQuery: string, attempt = 0): Promise<string> {
  if (!pathAndQuery.startsWith('/novo-agency-home/')) {
    throw new Error('Disallowed Neonet path');
  }
  // On final retry, allow http fallback on allowlisted NEONET_HOST in case TLS handshake fails on a cloud egress node
  const protocol = attempt >= 2 ? 'http' : 'https';
  const url = `${protocol}://${NEONET_HOST}${pathAndQuery}`;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 20000);
  try {
    const res = await fetch(url, {
      redirect: 'follow',
      headers: {
        'User-Agent':
          'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36',
        Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
        'Accept-Language': 'ko-KR,ko;q=0.9,en-US;q=0.8,en;q=0.7',
        Referer: NEONET_HOME_URL,
        'Cache-Control': 'no-cache',
      },
      signal: controller.signal,
    });
    if (!res.ok) {
      throw new Error(`Neonet upstream status ${res.status}`);
    }
    const buf = await res.arrayBuffer();
    const contentType = (res.headers.get('content-type') || '').toLowerCase();
    const decoderEncoding = contentType.includes('utf-8') ? 'utf-8' : 'euc-kr';
    return new TextDecoder(decoderEncoding).decode(buf);
  } catch (err) {
    if (attempt < 2) {
      await sleep(300 * (attempt + 1));
      return fetchNeonetUrl(pathAndQuery, attempt + 1);
    }
    throw err;
  } finally {
    clearTimeout(timer);
  }
}

async function fetchNeonetHomeHtml(): Promise<string> {
  return fetchNeonetUrl('/novo-agency-home/view/common/Home.neo?select_menu=M');
}

async function fetchNeonetHtml(
  offerGbn: NeonetOfferGbn,
  offeringsGbn: string,
  page: number,
  agencyCd: string = NEONET_AGENCY_CD
): Promise<string> {
  const safeOfferingsGbn = isValidOfferingsGbn(offeringsGbn.toUpperCase())
    ? offeringsGbn.toUpperCase()
    : 'AT';
  const safeAgencyCd = isValidAgencyCd(agencyCd) ? agencyCd : NEONET_AGENCY_CD;
  const safePage =
    Number.isInteger(page) && page >= 1 && page <= NEONET_MAX_PAGES_PER_TYPE ? page : 1;
  const pathAndQuery = `${NEONET_LIST_PATH}?select_menu=A&offer_gbn=${offerGbn}&offerings_gbn=${safeOfferingsGbn}&agency_cd=${safeAgencyCd}&page=${safePage}`;
  return fetchNeonetUrl(pathAndQuery);
}

function extractTd(html: string, className: string): string {
  const re = new RegExp(`<td[^>]*class="${className}"[^>]*>([\\s\\S]*?)<\\/td>`, 'i');
  const m = html.match(re);
  return m ? m[1] : '';
}

function resolveRowDealType(mTypeText: string, fallbackOfferGbn: NeonetOfferGbn): DealType {
  if (mTypeText.includes('전세')) return '전세';
  if (mTypeText.includes('월세') || mTypeText.includes('임대')) return '월세';
  if (mTypeText.includes('매매')) return '매매';
  return fallbackOfferGbn === 'P' ? '매매' : fallbackOfferGbn === 'L' ? '전세' : '월세';
}

function parseNeonetPageHtml(
  html: string,
  offerGbn: NeonetOfferGbn,
  offeringsGbn: string,
  agencyCd: string = NEONET_AGENCY_CD
): { items: PropertyListing[]; pageNumbers: number[] } {
  const pageNumbers = Array.from(
    new Set(
      Array.from(html.matchAll(/page=(\d+)/g))
        .map((m) => Number(m[1]))
        .filter((n) => Number.isInteger(n) && n >= 1 && n <= NEONET_MAX_PAGES_PER_TYPE)
    )
  ).sort((a, b) => a - b);

  // Match each 2-row offering entry (works for both apartments with m_dong and non-apartments without m_dong)
  const pairRegex =
    /<tr[^>]*>\s*<td class="m_type">([\s\S]*?)<\/tr>\s*<tr[^>]*>([\s\S]*?)<\/tr>/gi;

  const items: PropertyListing[] = [];
  const todayLabel = formatNowKorean().slice(0, 10);

  for (const match of html.matchAll(pairRegex)) {
    const row1Html = `<td class="m_type">${match[1] || ''}`;
    const row2Html = match[2] || '';

    const typeLabel = stripTags(extractTd(row1Html, 'm_type'));
    const dealType = resolveRowDealType(typeLabel, offerGbn);
    const effectiveOfferGbn: NeonetOfferGbn =
      dealType === '전세' ? 'L' : dealType === '월세' ? 'M' : 'P';

    const sortLabel = stripTags(extractTd(row1Html, 'm_sort'));
    const specHtml = extractTd(row1Html, 'm_spec');
    const detailCallMatch = specHtml.match(/onClickDetail\(\s*'([A-Z0-9]{2,4})'\s*,\s*'(\d{5,15})'\s*\)/i);
    const idFallbackMatch = specHtml.match(/'(\d{5,15})'/);
    const rowOfferingsGbn = detailCallMatch
      ? detailCallMatch[1].toUpperCase()
      : offeringsGbn.toUpperCase();
    const offeringId = detailCallMatch
      ? detailCallMatch[2]
      : idFallbackMatch
        ? idFallbackMatch[1]
        : '';
    if (!offeringId) continue;

    const rawName = stripTags(specHtml);
    const categoryMapped = mapNeonetCategory(rawName, sortLabel, rowOfferingsGbn);
    if (!categoryMapped) continue;

    const isToday = specHtml.includes('당일등록매물') || specHtml.includes('ic_new');
    const areaText = stripTags(extractTd(row1Html, 'm_area'));
    const areaSqm = Number(areaText.replace(/[^\d.]/g, '')) || 0;
    const supplyAreaPyeong =
      areaSqm > 0 ? Math.max(1, Math.floor(areaSqm / 3.3058)) : categoryMapped.isNonApartment ? 12 : 33;
    const exclusiveAreaSqm = estimateExclusiveAreaSqm(
      areaSqm || (categoryMapped.isNonApartment ? 38 : 110),
      categoryMapped.isNonApartment
    );

    const rawPrice = stripTags(extractTd(row1Html, 'm_price'));
    const parsedPrice = parseNeonetPrice(rawPrice, dealType);

    const dongRaw = stripTags(extractTd(row1Html, 'm_dong'));
    const dongLabel = dongRaw ? (dongRaw.endsWith('동') ? dongRaw : `${dongRaw}동`) : '';

    const floorRaw = stripTags(extractTd(row1Html, 'm_floor'));
    const floorText = floorRaw ? (floorRaw.includes('층') ? floorRaw : `${floorRaw}층`) : '중층';

    const locationDong = stripTags(extractTd(row2Html, 'm_local'));
    const descMatch = row2Html.match(/<span class="txt">([\s\S]*?)<\/span>/i);
    const desc = stripTags(descMatch ? descMatch[1] : '');
    const featureTokens = desc
      .split(/[,/]/)
      .map((t) => t.trim())
      .filter((t) => t.length >= 2 && t.length <= 20)
      .slice(0, 6);

    const direction = desc.includes('남동')
      ? '남동향'
      : desc.includes('남서')
        ? '남서향'
        : desc.includes('남향')
          ? '남향'
          : '남향계열';

    const moveInDate = desc.includes('즉시')
      ? '즉시 입주'
      : desc.includes('입주매매') || desc.includes('입주가능')
        ? '실입주 가능'
        : '입주 협의';

    const roomsText = categoryMapped.complexId === '상가'
      ? '상가 · 점포'
      : supplyAreaPyeong <= 15
        ? '방 1 · 욕실 1'
        : supplyAreaPyeong >= 40
          ? '방 4 · 욕실 2'
          : '방 3 · 욕실 2';

    const shortPropertyName = rawName || categoryMapped.complexName;
    const title = categoryMapped.isNonApartment
      ? `${shortPropertyName}${locationDong ? ` (${locationDong})` : ''} ${supplyAreaPyeong}평형${
          desc ? ` · ${desc.slice(0, 42)}` : ''
        }`
      : `${shortPropertyName} ${supplyAreaPyeong}평형${dongLabel ? ` ${dongLabel}` : ''}${
          desc ? ` · ${desc.slice(0, 42)}` : ''
        }`;

    const safeDetailGbn = isValidOfferingsGbn(rowOfferingsGbn) ? rowOfferingsGbn : 'AT';
    const safeAgencyCd = isValidAgencyCd(agencyCd) ? agencyCd : NEONET_AGENCY_CD;
    const detailUrl = `${NEONET_DETAIL_BASE_URL}?select_menu=A&offerings_cd=${offeringId}&offerings_gbn=${safeDetailGbn}&offer_gbn=${effectiveOfferGbn}&agency_cd=${safeAgencyCd}`;

    items.push({
      id: `NN-${offeringId}`,
      complexId: categoryMapped.complexId,
      complexName: categoryMapped.complexName,
      dealType: categoryMapped.complexId === '5단지' && dealType === '매매' ? '재건축' : dealType,
      title,
      priceText: parsedPrice.priceText,
      priceSortValue: parsedPrice.priceSortValue,
      ...(parsedPrice.depositText ? { depositText: parsedPrice.depositText } : {}),
      ...(parsedPrice.monthlyRentText ? { monthlyRentText: parsedPrice.monthlyRentText } : {}),
      exclusiveAreaSqm,
      supplyAreaPyeong,
      supplyAreaSqm: areaSqm > 0 ? areaSqm : undefined,
      dongLabel: dongLabel || undefined,
      propertyName:
        categoryMapped.isNonApartment || categoryMapped.isOtherApartment
          ? shortPropertyName
          : undefined,
      locationDong: locationDong || undefined,
      offeringsGbn: safeDetailGbn,
      floorText,
      direction,
      roomsText,
      moveInDate,
      maintenanceFee: '관리규약 따름',
      registeredDate: todayLabel,
      summary:
        desc ||
        `${shortPropertyName}${locationDong ? ` (${locationDong})` : ''} ${supplyAreaPyeong}평형 ${dealType} 실매물입니다.`,
      brokerComment: `${OFFICE_INFO_BRAND} 현장 확인 매물입니다. 동·층·입주 조건과 정확한 시세는 전화(02-419-0011)로 실시간 안내해 드립니다.`,
      features: featureTokens.length > 0 ? featureTokens : ['현장 확인 매물'],
      image: COMPLEX_IMAGES[categoryMapped.complexId],
      imageAlt: `${shortPropertyName} ${supplyAreaPyeong}평형 매물`,
      isFeatured:
        isToday ||
        desc.includes('추천') ||
        desc.includes('급매') ||
        desc.includes('특급') ||
        desc.includes('로열'),
      source: 'neonet',
      externalDetailUrl: detailUrl,
      isToday,
      offeringSeq: Number(offeringId) || 0,
    });
  }

  return { items, pageNumbers };
}

const OFFICE_INFO_BRAND = '홈런 공인중개사무소';

function summarizeNeonetDeals(listings: PropertyListing[]): {
  매매: number;
  전세: number;
  월세: number;
} {
  const counts = { 매매: 0, 전세: 0, 월세: 0 };
  for (const item of listings) {
    if (item.dealType === '전세') counts.전세 += 1;
    else if (item.dealType === '월세') counts.월세 += 1;
    else counts.매매 += 1;
  }
  return counts;
}

function applyNeonetOverrides(
  rawListings: PropertyListing[],
  includePrivate: boolean
): PropertyListing[] {
  const deletedSet = new Set(store.deletedNeonetIds);
  const result: PropertyListing[] = [];

  for (const item of rawListings) {
    if (deletedSet.has(item.id)) continue;
    const hasOverride = Object.prototype.hasOwnProperty.call(store.neonetOverrides, item.id);
    const override = hasOverride ? store.neonetOverrides[item.id] : undefined;
    const merged: PropertyListing = {
      ...item,
      ...(override ?? {}),
      id: item.id,
      source: 'neonet',
    };

    if (includePrivate) {
      const hasOverrideDong =
        override !== undefined && Object.prototype.hasOwnProperty.call(override, 'buildingDong');
      const privateDong = hasOverrideDong
        ? (override.buildingDong ?? '')
        : (merged.buildingDong ?? merged.dongLabel ?? '');
      const privateHo = merged.unitHo ?? '';
      const { buildingDong: _d, unitHo: _h, ...cleanRest } = merged;
      result.push({
        ...cleanRest,
        ...(privateDong ? { buildingDong: privateDong } : {}),
        ...(privateHo ? { unitHo: privateHo } : {}),
      });
    } else {
      const { buildingDong: _d, unitHo: _h, ...publicItem } = merged;
      result.push(publicItem);
    }
  }

  return result;
}

async function runNeonetSync(syncType: NeonetSyncType): Promise<NeonetCacheState> {
  if (neonetInFlightSync) {
    return neonetInFlightSync;
  }

  neonetInFlightSync = (async () => {
    const now = Date.now();
    const deduped = new Map<string, PropertyListing>();

    // Seed from Home.neo?select_menu=M first to discover live agency_cd and active sidebar menus
    let homeHtml = '';
    try {
      homeHtml = await fetchNeonetHomeHtml();
    } catch (err) {
      console.warn('Neonet Home.neo seed fetch failed, falling back to OfferingsList:', err);
    }

    const agencyCd = extractAgencyCdFromHtml(homeHtml);

    let seedListHtml = '';
    try {
      seedListHtml = await fetchNeonetHtml('P', 'AT', 1, agencyCd);
    } catch (err) {
      console.warn('Neonet AT/P page 1 seed fetch failed:', err);
    }

    const targets = extractNeonetSidebarTargets(`${homeHtml}\n${seedListHtml}`);
    let succeededTargets = 0;
    let lastError: unknown = null;

    // Fetch targets with bounded concurrency (2 at a time) so upstream Korean servers never drop bursts
    const perTargetResults: PropertyListing[][] = [];
    for (let i = 0; i < targets.length; i += 2) {
      const batch = targets.slice(i, i + 2);
      const batchResults = await Promise.all(
        batch.map(async ({ offeringsGbn, offerGbn }) => {
          const targetDeal: DealType =
            offerGbn === 'P' ? '매매' : offerGbn === 'L' ? '전세' : '월세';
          try {
            const html1 =
              offeringsGbn === 'AT' && offerGbn === 'P' && seedListHtml
                ? seedListHtml
                : await fetchNeonetHtml(offerGbn, offeringsGbn, 1, agencyCd);
            succeededTargets += 1;
            const parsed1 = parseNeonetPageHtml(html1, offerGbn, offeringsGbn, agencyCd);
            const collected = [...parsed1.items];
            const extraPages = parsed1.pageNumbers.filter((p) => p > 1);
            for (const p of extraPages) {
              try {
                const extraHtml = await fetchNeonetHtml(offerGbn, offeringsGbn, p, agencyCd);
                if (extraHtml) {
                  collected.push(
                    ...parseNeonetPageHtml(extraHtml, offerGbn, offeringsGbn, agencyCd).items
                  );
                }
              } catch (pageErr) {
                console.warn(`Neonet page fetch failed (${offeringsGbn}/${offerGbn} p${p}):`, pageErr);
              }
            }
            return collected;
          } catch (targetErr) {
            lastError = targetErr;
            console.warn(`Neonet target fetch failed (${offeringsGbn}/${offerGbn}):`, targetErr);
            return (neonetCache?.listings ?? []).filter((item) => {
              const sameGbn = (item.offeringsGbn ?? 'AT').toUpperCase() === offeringsGbn;
              if (!sameGbn) return false;
              return offerGbn === 'P'
                ? item.dealType === '매매' || item.dealType === '재건축'
                : item.dealType === targetDeal;
            });
          }
        })
      );
      perTargetResults.push(...batchResults);
    }

    if (succeededTargets === 0) {
      const reason = lastError instanceof Error ? lastError.message : 'upstream unreachable';
      throw new Error(`부동산뱅크(${NEONET_HOST}) 연결 실패: ${reason}`);
    }

    for (const list of perTargetResults) {
      for (const item of list) {
        if (!deduped.has(item.id)) {
          deduped.set(item.id, item);
        }
      }
    }

    const listings = Array.from(deduped.values()).sort((a, b) => {
      const todayDiff = Number(Boolean(b.isToday)) - Number(Boolean(a.isToday));
      if (todayDiff !== 0) return todayDiff;
      return (b.offeringSeq ?? 0) - (a.offeringSeq ?? 0);
    });

    if (listings.length > 0 || !neonetCache) {
      neonetCache = {
        cacheVersion: NEONET_CACHE_VERSION,
        listings,
        fetchedAt: now,
        syncedAtLabel: formatKstTimestamp(now),
        lastSyncType: syncType,
      };
      if (listings.length > 0) {
        persistNeonetCache(neonetCache);
      }
    }

    return neonetCache;
  })();

  try {
    return await neonetInFlightSync;
  } finally {
    neonetInFlightSync = null;
  }
}

async function getScheduledNeonetListings(forceRefresh = false): Promise<NeonetCacheState> {
  const now = Date.now();
  const { mostRecentSevenAmMs } = getSevenAmKstBounds(now);
  const cached = neonetCache;

  if (forceRefresh) {
    return runNeonetSync('manual-public');
  }

  const isBeforeTodaySevenAm = !cached || cached.fetchedAt < mostRecentSevenAmMs;
  const isOlderThanAutoTtl = !cached || now - cached.fetchedAt >= NEONET_AUTO_REFRESH_TTL_MS;

  if (!cached || cached.listings.length === 0 || isBeforeTodaySevenAm) {
    return runNeonetSync('auto-07am');
  }
  if (isOlderThanAutoTtl) {
    try {
      return await runNeonetSync('auto-interval');
    } catch (err) {
      console.warn('Auto-interval Neonet refresh failed, serving cached listings:', err);
      return cached;
    }
  }
  return cached;
}

function scheduleDailySevenAmNeonetSync(): void {
  if (dailyNeonetTimer) {
    clearTimeout(dailyNeonetTimer);
    dailyNeonetTimer = null;
  }
  const now = Date.now();
  const { nextSevenAmMs } = getSevenAmKstBounds(now);
  const delayMs = Math.max(1000, nextSevenAmMs - now + 1000);

  dailyNeonetTimer = setTimeout(async () => {
    try {
      await runNeonetSync('auto-07am');
    } catch (err) {
      console.warn('Scheduled 07:00 KST Neonet sync failed, will retry on next request:', err);
    } finally {
      scheduleDailySevenAmNeonetSync();
    }
  }, delayMs);

  // Do not keep process alive on shutdown solely because of background timer
  if (typeof dailyNeonetTimer.unref === 'function') {
    dailyNeonetTimer.unref();
  }

  // Also keep a lightweight 10-minute background auto-sync while the server instance is warm
  if (!periodicNeonetTimer) {
    periodicNeonetTimer = setInterval(() => {
      void runNeonetSync('auto-interval').catch((err) => {
        console.warn('Periodic 10-min Neonet sync failed:', err);
      });
    }, NEONET_AUTO_REFRESH_TTL_MS);
    if (typeof periodicNeonetTimer.unref === 'function') {
      periodicNeonetTimer.unref();
    }
  }
}

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '100kb' }));

  // Prevent browser/CDN/proxy caching on all live API endpoints in deployed environments
  app.use('/api', (_req, res, next) => {
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
    res.setHeader('Pragma', 'no-cache');
    res.setHeader('Expires', '0');
    next();
  });

  // Start daily 07:00 KST + 10-minute automatic sync scheduler and warm cache on boot
  scheduleDailySevenAmNeonetSync();
  void getScheduledNeonetListings().catch((err) => {
    console.warn('Initial Neonet warmup sync failed, will retry on request:', err);
  });

  // Public API: Get staff-managed listings (strips private buildingDong/unitHo fields)
  app.get('/api/listings', (_req, res) => {
    const publicListings = store.listings.map(({ buildingDong: _d, unitHo: _h, ...rest }) => ({
      ...rest,
      source: 'staff' as const,
    }));
    res.json({ listings: publicListings });
  });

  // Public API: Get auto-synchronized Neonet offerings (supports ?refresh=1 for manual sync with short cooldown)
  app.get('/api/neonet-listings', async (req, res) => {
    const wantsManualRefresh = req.query.refresh === '1' || req.query.refresh === 'true';
    try {
      let result: NeonetCacheState;
      if (wantsManualRefresh) {
        const now = Date.now();
        if (neonetCache && now - lastPublicManualSyncMs < PUBLIC_MANUAL_REFRESH_COOLDOWN_MS) {
          result = neonetCache;
        } else {
          lastPublicManualSyncMs = now;
          result = await getScheduledNeonetListings(true);
        }
      } else {
        result = await getScheduledNeonetListings(false);
      }

      const publicNeonet = applyNeonetOverrides(result.listings, false);
      const { nextSevenAmMs } = getSevenAmKstBounds(Date.now());
      res.json({
        listings: publicNeonet,
        count: publicNeonet.length,
        syncedAt: result.syncedAtLabel,
        nextAutoSyncAt: formatKstTimestamp(nextSevenAmMs),
        lastSyncType: result.lastSyncType,
        sourceUrl: NEONET_HOME_URL,
      });
    } catch (err) {
      console.error('GET /api/neonet-listings failed:', err);
      res.status(502).json({
        listings: applyNeonetOverrides(neonetCache?.listings ?? [], false),
        syncedAt: neonetCache?.syncedAtLabel ?? '',
        error: '부동산뱅크 실시간 매물 동기화에 실패했습니다. 잠시 후 다시 시도해 주세요.',
      });
    }
  });

  // Public API: Submit consultation inquiry
  app.post('/api/inquiries', (req, res) => {
    const body = (req.body ?? {}) as Record<string, unknown>;
    const name = cleanString(body.name, 40);
    const phone = cleanString(body.phone, 24);
    const digits = phone.replace(/\D/g, '');

    if (name.length < 2) {
      res.status(400).json({ error: '성함을 2자 이상 입력해 주세요.' });
      return;
    }
    if (digits.length < 9 || digits.length > 11) {
      res.status(400).json({ error: '연락 가능한 전화번호를 정확히 입력해 주세요.' });
      return;
    }

    const record: InquiryRecord = {
      id: `INQ-${String(Date.now()).slice(-6)}`,
      name,
      phone,
      consultType: cleanString(body.consultType, 40) || '매매 상담',
      complex: cleanString(body.complex, 40) || '단지 미정·추천 희망',
      budget: cleanString(body.budget, 120),
      message: cleanString(body.message, 1000) || '빠른 전화 상담을 요청드립니다.',
      propertyRef: cleanString(body.propertyRef, 120) || undefined,
      createdAt: formatNowKorean(),
      status: '접수됨',
      adminMemo: '',
    };

    store.inquiries.unshift(record);
    persistStore();
    res.status(201).json({ inquiry: record });
  });

  // Admin Auth API: Fixed passcode mode is always initialized
  app.get('/api/admin/status', (_req, res) => {
    const envConfigured = Boolean(getEnvAdminPassword());
    res.json({ initialized: true, envConfigured });
  });

  // Admin Auth API: Setup route disabled under fixed passcode policy
  app.post('/api/admin/setup', (_req, res) => {
    res.status(403).json({ error: '고정 비밀번호 모드에서는 비밀번호를 재설정할 수 없습니다.' });
  });

  // Admin Auth API: Login with fixed password (denies access on mismatch)
  app.post('/api/admin/login', (req, res) => {
    const ip = req.ip || 'unknown';
    const now = Date.now();
    const attempt = loginAttempts.get(ip);
    if (attempt && attempt.resetAt > now && attempt.count >= MAX_LOGIN_ATTEMPTS) {
      res.status(429).json({
        error: '접근 불가: 비밀번호 입력 오류가 누적되어 잠시 접근이 제한되었습니다.',
      });
      return;
    }

    const body = (req.body ?? {}) as Record<string, unknown>;
    const password = typeof body.password === 'string' ? body.password.trim() : '';

    if (!password) {
      res.status(401).json({ error: '접근 불가: 관리자 비밀번호를 입력해 주세요.' });
      return;
    }

    const envPass = getEnvAdminPassword();
    const isValid = envPass
      ? verifyEnvPassword(password, envPass)
      : verifyScryptHash(password, FIXED_ADMIN_PASSWORD_HASH);

    if (!isValid) {
      const nextCount = attempt && attempt.resetAt > now ? attempt.count + 1 : 1;
      loginAttempts.set(ip, { count: nextCount, resetAt: now + LOGIN_WINDOW_MS });
      res.status(401).json({ error: '접근 불가: 비밀번호가 일치하지 않습니다.' });
      return;
    }

    loginAttempts.delete(ip);
    const token = issueSessionToken();
    res.json({ token });
  });

  // Admin Protected API: Verify session
  app.get('/api/admin/verify', requireAdmin, (_req, res) => {
    res.json({ ok: true });
  });

  // Admin Protected API: View BudongsanBank sync schedule & latest status
  app.get('/api/admin/neonet-status', requireAdmin, async (_req, res) => {
    try {
      const result = await getScheduledNeonetListings();
      const effectiveListings = applyNeonetOverrides(result.listings, false);
      const { nextSevenAmMs } = getSevenAmKstBounds(Date.now());
      res.json({
        count: effectiveListings.length,
        syncedAt: result.syncedAtLabel,
        nextAutoSyncAt: formatKstTimestamp(nextSevenAmMs),
        lastSyncType: result.lastSyncType,
        dealBreakdown: summarizeNeonetDeals(effectiveListings),
      });
    } catch {
      res.status(502).json({ error: '부동산뱅크 동기화 상태를 불러오지 못했습니다.' });
    }
  });

  // Admin Protected API: Manual BudongsanBank refresh (moved to STAFF ONLY)
  app.post('/api/admin/neonet-sync', requireAdmin, async (_req, res) => {
    try {
      const result = await runNeonetSync('manual-admin');
      const publicNeonet = applyNeonetOverrides(result.listings, false);
      const { nextSevenAmMs } = getSevenAmKstBounds(Date.now());
      res.json({
        listings: publicNeonet,
        count: publicNeonet.length,
        syncedAt: result.syncedAtLabel,
        nextAutoSyncAt: formatKstTimestamp(nextSevenAmMs),
        lastSyncType: result.lastSyncType,
        dealBreakdown: summarizeNeonetDeals(publicNeonet),
      });
    } catch {
      res.status(502).json({
        error: '부동산뱅크 최신 매물 동기화에 실패했습니다. 잠시 후 다시 시도해 주세요.',
      });
    }
  });

  // Admin Protected API: Get all inquiries
  app.get('/api/admin/inquiries', requireAdmin, (_req, res) => {
    res.json({ inquiries: store.inquiries });
  });

  // Admin Protected API: Update inquiry status / memo
  app.patch('/api/admin/inquiries/:id', requireAdmin, (req, res) => {
    const { id } = req.params;
    const inquiry = store.inquiries.find((item) => item.id === id);
    if (!inquiry) {
      res.status(404).json({ error: '해당 상담 문의를 찾을 수 없습니다.' });
      return;
    }

    const body = (req.body ?? {}) as Record<string, unknown>;
    if (body.status !== undefined) {
      const statusStr = cleanString(body.status, 20);
      if (!VALID_INQUIRY_STATUSES.has(statusStr)) {
        res.status(400).json({ error: '유효하지 않은 상담 상태입니다.' });
        return;
      }
      inquiry.status = statusStr as InquiryStatus;
    }
    if (body.adminMemo !== undefined) {
      inquiry.adminMemo = cleanString(body.adminMemo, 1000);
    }

    persistStore();
    res.json({ inquiry });
  });

  // Admin Protected API: Delete inquiry
  app.delete('/api/admin/inquiries/:id', requireAdmin, (req, res) => {
    const { id } = req.params;
    const idx = store.inquiries.findIndex((item) => item.id === id);
    if (idx === -1) {
      res.status(404).json({ error: '해당 상담 문의를 찾을 수 없습니다.' });
      return;
    }
    store.inquiries.splice(idx, 1);
    persistStore();
    res.json({ deletedId: id });
  });

  // Admin Protected API: Get all listings (BudongsanBank-synchronized + staff listings, including private buildingDong / unitHo)
  app.get('/api/admin/listings', requireAdmin, async (_req, res) => {
    let neonetRaw: PropertyListing[] = neonetCache?.listings ?? [];
    let syncedAt = neonetCache?.syncedAtLabel ?? '';
    try {
      const result = await getScheduledNeonetListings();
      neonetRaw = result.listings;
      syncedAt = result.syncedAtLabel;
    } catch {
      // Fall back to cached Neonet listings if upstream is momentarily unreachable
    }
    const syncedNeonet = applyNeonetOverrides(neonetRaw, true);
    res.json({
      listings: [...syncedNeonet, ...store.listings],
      syncedAt,
    });
  });

  // Admin Protected API: Create listing (매물번호 auto-generated from 동 digits)
  app.post('/api/admin/listings', requireAdmin, (req, res) => {
    const result = validateAndBuildListing(
      (req.body ?? {}) as Record<string, unknown>,
      store.listings
    );
    if (result.error || !result.listing) {
      res.status(400).json({ error: result.error || '매물 입력값을 확인해 주세요.' });
      return;
    }
    store.listings.unshift(result.listing);
    persistStore();
    res.status(201).json({ listing: result.listing });
  });

  // Admin Protected API: Update listing (supports both BudongsanBank NN-* listings and staff-created listings)
  app.put('/api/admin/listings/:id', requireAdmin, async (req, res) => {
    const originalId = req.params.id;
    const idx = store.listings.findIndex((item) => item.id === originalId);
    if (idx !== -1) {
      const result = validateAndBuildListing(
        (req.body ?? {}) as Record<string, unknown>,
        store.listings,
        originalId
      );
      if (result.error || !result.listing) {
        res.status(400).json({ error: result.error || '매물 입력값을 확인해 주세요.' });
        return;
      }
      store.listings[idx] = result.listing;
      persistStore();
      res.json({ listing: result.listing });
      return;
    }

    if (isSafeNeonetId(originalId)) {
      let neonetRaw: PropertyListing[] = neonetCache?.listings ?? [];
      try {
        const synced = await getScheduledNeonetListings();
        neonetRaw = synced.listings;
      } catch {
        // Use cached Neonet listings if upstream fails
      }
      const baseItem = neonetRaw.find((item) => item.id === originalId);
      if (baseItem) {
        const result = validateAndBuildListing(
          (req.body ?? {}) as Record<string, unknown>,
          store.listings,
          originalId,
          true
        );
        if (result.error || !result.listing) {
          res.status(400).json({ error: result.error || '매물 입력값을 확인해 주세요.' });
          return;
        }
        const validated = result.listing;
        store.neonetOverrides[originalId] = {
          complexId: validated.complexId,
          complexName: validated.complexName,
          dealType: validated.dealType,
          title: validated.title,
          priceText: validated.priceText,
          priceSortValue: validated.priceSortValue,
          exclusiveAreaSqm: validated.exclusiveAreaSqm,
          supplyAreaPyeong: validated.supplyAreaPyeong,
          floorText: validated.floorText,
          buildingDong: validated.buildingDong ?? '',
          unitHo: validated.unitHo ?? '',
          direction: validated.direction,
          roomsText: validated.roomsText,
          moveInDate: validated.moveInDate,
          maintenanceFee: validated.maintenanceFee,
          summary: validated.summary,
          brokerComment: validated.brokerComment,
          features: validated.features,
          image: validated.image,
          imageAlt: validated.imageAlt,
          isFeatured: validated.isFeatured,
        };
        store.deletedNeonetIds = store.deletedNeonetIds.filter((id) => id !== originalId);
        persistStore();

        const [updatedForAdmin] = applyNeonetOverrides([baseItem], true);
        res.json({ listing: updatedForAdmin });
        return;
      }
    }

    res.status(404).json({ error: '수정할 매물을 찾을 수 없습니다.' });
  });

  // Admin Protected API: Delete listing (supports both BudongsanBank NN-* listings and staff-created listings)
  app.delete('/api/admin/listings/:id', requireAdmin, async (req, res) => {
    const { id } = req.params;
    const idx = store.listings.findIndex((item) => item.id === id);
    if (idx !== -1) {
      store.listings.splice(idx, 1);
      persistStore();
      res.json({ deletedId: id });
      return;
    }

    if (isSafeNeonetId(id)) {
      let neonetRaw: PropertyListing[] = neonetCache?.listings ?? [];
      try {
        const synced = await getScheduledNeonetListings();
        neonetRaw = synced.listings;
      } catch {
        // Use cached Neonet listings if upstream fails
      }
      if (neonetRaw.some((item) => item.id === id)) {
        if (!store.deletedNeonetIds.includes(id)) {
          store.deletedNeonetIds.push(id);
        }
        delete store.neonetOverrides[id];
        persistStore();
        res.json({ deletedId: id });
        return;
      }
    }

    res.status(404).json({ error: '삭제할 매물을 찾을 수 없습니다.' });
  });

  // Vite middleware for dev / static serving for production
  if (!IS_PRODUCTION) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(ROOT_DIR, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.resolve(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server listening on http://0.0.0.0:${PORT} (production=${IS_PRODUCTION})`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});

/**
 * 파일 역할: 업체정보·게시글의 검색엔진용 제목/설명을 만드는 유틸리티 파일.
 * 화면에 보이는 제목(ad.title, post.title)과 URL은 바꾸지 않고 검색 결과에 쓰이는 문구만 따로 만듭니다.
 */
const { BUSINESS_NAME_ALIASES, findGenres } = require('../config/seoKeywords');

const BUSINESS_TITLE_BRAND = '미드나잇맨즈';
const ROLE_PATTERN = '(?:대표|실장|이사|상무|전무|부장|사장|팀장|마담)';
const ROLE_SUFFIX_REGEX = new RegExp(`${ROLE_PATTERN}$`, 'u');
const TITLE_ALIAS_REGEX = new RegExp(`(?:^|[^\\p{L}\\p{N}])([가-힣]{1,4}${ROLE_PATTERN})(?![\\p{L}\\p{N}])`, 'u');
const FORMER_NAME_REGEX = /[([]\s*구\s*[)\]]\s*([\p{L}\p{N}]+)/u;
const PHONE_REGEX = /(?<!\d)0\d{1,2}[-.\s]?\d{3,4}[-.\s]?\d{4}(?!\d)/g;
const PRICE_REGEX = /\d\s*만|\d{2,3},\d{3}\s*원/u;

function toPlainText(value = '') {
  return String(value ?? '')
    .replace(/<[^>]*>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/&amp;/gi, '&')
    .replace(/\s+/g, ' ')
    .trim();
}

// 이모지, ▶◀·━ 같은 장식 기호를 제거합니다. 글자·숫자·일반 문장부호는 유지합니다.
function removeDecorations(value = '') {
  return toPlainText(value)
    .replace(/[\p{So}\p{Sk}\p{Extended_Pictographic}\u2190-\u2BFF\uFE0E\uFE0F\u200B-\u200D\u20E3]/gu, ' ')
    .replace(/([!?~])\1+/g, '$1')
    .replace(/\s+/g, ' ')
    .trim();
}

function truncate(value, maxLength) {
  return value.length <= maxLength ? value : `${value.slice(0, maxLength - 1).trim()}…`;
}

function shortenDistrict(value = '') {
  const place = toPlainText(value);
  const short = place.replace(/(구|시|군)$/u, '');
  return short.length >= 2 ? short : place;
}

// 담당자명에 직함이 있으면 그대로, 없으면 제목에 쓴 활동명("한우대표")을 우선 사용합니다.
function resolveManagerLabel(ad, businessName) {
  let manager = removeDecorations(ad.managerName);
  businessName.split(' ').filter((word) => word.length >= 2).forEach((word) => {
    if (manager !== word && manager.startsWith(word)) manager = manager.slice(word.length).trim();
  });
  if (ROLE_SUFFIX_REGEX.test(manager)) return manager;
  const alias = removeDecorations(ad.title).match(TITLE_ALIAS_REGEX)?.[1];
  return alias || (manager === businessName ? '' : manager);
}

// 예: 강남 바빌론(구 타이밍) 강대표
function buildBusinessSeoName(ad = {}) {
  const businessName = removeDecorations(ad.businessName);
  if (!businessName) return truncate(removeDecorations(ad.title) || '업체정보', 40);

  const place = shortenDistrict(ad.district || ad.region);
  const formerName = removeDecorations(ad.title).match(FORMER_NAME_REGEX)?.[1] || '';
  const alias = BUSINESS_NAME_ALIASES[businessName.replace(/\s+/g, '')];
  const nameNote = formerName && !businessName.includes(formerName) ? `구 ${formerName}` : alias;
  const genre = findGenres(removeDecorations(ad.title))[0] || '';
  return [
    businessName.includes(place) ? '' : place,
    `${businessName}${nameNote ? `(${nameNote})` : ''}`,
    businessName.includes(genre) ? '' : genre,
    resolveManagerLabel(ad, businessName)
  ].filter(Boolean).join(' ');
}

// 본문에 실제 금액이 있을 때만 "가격"을 제목에 넣어 검색 결과와 내용이 어긋나지 않게 합니다.
function buildBusinessSeoTitle(ad = {}) {
  const label = PRICE_REGEX.test(toPlainText(ad.description)) ? '가격·업소정보' : '업소정보';
  return `${buildBusinessSeoName(ad)} | ${label} - ${BUSINESS_TITLE_BRAND}`;
}

function formatBusinessHours(ad = {}) {
  const open = toPlainText(ad.openHour);
  const close = toPlainText(ad.closeHour);
  if (!/^\d{1,2}:\d{2}$/.test(open) || !/^\d{1,2}:\d{2}$/.test(close)) return '';
  return open === '00:00' && close === '24:00' ? '24시간 영업' : `영업시간 ${open}~${close}`;
}

// 등록된 담당자 연락처를 우선 쓰고, 전화번호 형식이 아니면 본문의 첫 번호를 사용합니다.
function resolvePhone(ad = {}) {
  const contact = toPlainText(ad.managerContact).match(PHONE_REGEX)?.[0]
    || toPlainText(ad.description).match(PHONE_REGEX)?.[0]
    || '';
  return contact.replace(/^(01\d)[-.\s]?(\d{3,4})[-.\s]?(\d{4})$/, '$1-$2-$3');
}

// 예: 문의 010-0000-0000, 카톡 abc, 텔레그램 abcd (카톡과 텔레그램 아이디가 같으면 한 번만 표시)
function buildContactText(ad = {}) {
  const phone = resolvePhone(ad);
  const kakao = truncate(toPlainText(ad.kakaoTalkId), 30);
  const telegram = truncate(toPlainText(ad.telegramId).replace(/^@+/, ''), 30);
  const messengers = kakao && kakao === telegram
    ? [`카톡·텔레그램 ${kakao}`]
    : [kakao && `카톡 ${kakao}`, telegram && `텔레그램 ${telegram}`];
  return [phone && `문의 ${phone}`, ...messengers].filter(Boolean).join(', ');
}

function buildBusinessSeoDescription(ad = {}, maxLength = 150) {
  const location = [ad.region, ad.district, ad.category].map(toPlainText).filter(Boolean).join(' ');
  const lead = [`${buildBusinessSeoName(ad)} 업체정보`, location, formatBusinessHours(ad), buildContactText(ad)].filter(Boolean).join(', ');
  // 연락처는 앞에 한 번만 표시하고, 본문에 반복되는 번호는 빼서 소개 문구가 더 보이게 합니다.
  const body = removeDecorations(toPlainText(ad.description).replace(PHONE_REGEX, ' '));
  return truncate(body ? `${lead}. ${body}` : `${lead}.`, maxLength);
}

module.exports = {
  buildBusinessSeoDescription,
  buildBusinessSeoName,
  buildBusinessSeoTitle,
  formatBusinessHours,
  removeDecorations
};

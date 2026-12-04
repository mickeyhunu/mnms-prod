/**
 * 파일 역할: 기업회원(광고회원)으로만 이용 가능한 가입자(여성 본인인증 가입자)의 이용 범위를 판단하는 정책 유틸리티.
 *
 * - 여성 본인인증 정보로도 회원가입은 가능하다.
 * - 단, 기업회원 신청이 승인되어 member_type 이 BUSINESS 가 되기 전까지는
 *   기업회원 신청/문의/알림 확인/회원정보 수정·탈퇴 외의 쓰기 요청을 할 수 없고,
 *   로그인 선택(optional) API 에서는 비로그인(게스트) 사용자와 똑같이 취급한다.
 */

const FEMALE_GENDER_DIGITS = ['2', '4', '6', '8'];

const BUSINESS_APPROVAL_REQUIRED_MESSAGE = '기업회원(광고회원) 승인 후 이용할 수 있습니다. 기업회원 신청을 먼저 진행해주세요.';

// 승인 전에도 허용하는 쓰기 요청 경로 (쿼리스트링 제외한 originalUrl 기준)
const BUSINESS_PENDING_ALLOWED_WRITE_PATHS = [
  /^\/api\/users\/me\/?$/,
  /^\/api\/users\/me\/business-profile(\/|$)/,
  /^\/api\/users\/me\/notifications\//,
  /^\/api\/users\/me\/admin-messages\//,
  /^\/api\/support\/inquiries(\/|$)/,
  /^\/api\/uploads\/support\/attachments\/?$/,
  /^\/api\/auth\//
];

const SAFE_METHODS = ['GET', 'HEAD', 'OPTIONS'];

function normalizeGenderDigit(genderDigit = '') {
  const normalizedValue = String(genderDigit || '').trim();
  if (!normalizedValue) return '';
  if (/^\d$/.test(normalizedValue)) return normalizedValue;

  const lowerValue = normalizedValue.toLowerCase();
  if (['m', 'male', 'man', '남', '남성'].includes(lowerValue)) return '1';
  if (['f', 'female', 'woman', '여', '여성'].includes(lowerValue)) return '2';
  return normalizedValue;
}

function isFemaleGenderDigit(genderDigit = '') {
  return FEMALE_GENDER_DIGITS.includes(normalizeGenderDigit(genderDigit));
}

function isBusinessMember(user) {
  const role = String(user?.role || '').toUpperCase();
  const memberType = String(user?.member_type || user?.memberType || '').toUpperCase();
  return role === 'BUSINESS' || memberType === 'BUSINESS';
}

/**
 * 기업회원 승인 전까지 이용이 제한되는 회원인지 여부.
 */
function requiresBusinessApproval(user) {
  if (!user) return false;
  if (String(user.role || '').toUpperCase() === 'ADMIN') return false;
  if (isBusinessMember(user)) return false;
  return isFemaleGenderDigit(user.gender_digit ?? user.genderDigit);
}

function isRequestAllowedBeforeBusinessApproval(method, originalUrl = '') {
  const path = String(originalUrl || '').split('?')[0];
  if (SAFE_METHODS.includes(String(method || '').toUpperCase())) return true;
  return BUSINESS_PENDING_ALLOWED_WRITE_PATHS.some((pattern) => pattern.test(path));
}

module.exports = {
  BUSINESS_APPROVAL_REQUIRED_MESSAGE,
  normalizeGenderDigit,
  isFemaleGenderDigit,
  requiresBusinessApproval,
  isRequestAllowedBeforeBusinessApproval
};

/**
 * 파일 역할: 닉네임 길이/금지어 정책을 서버 공통으로 검증하는 유틸리티 파일.
 */
const NICKNAME_MIN_LENGTH = 2;
const NICKNAME_MAX_LENGTH = 20;
const BLOCKED_NICKNAME_TERMS = [
  '시발',
  '씨발',
  '병신',
  '지랄',
  '개새끼',
  '좆'
];

// 시스템 표시 이름과 헷갈리는 닉네임(사칭)을 막습니다. 공백·대소문자를 무시하고 비교합니다.
const RESERVED_NICKNAME_TERMS = ['탈퇴', '관리자', '운영자', '운영팀', '익명', 'admin'];
const RESERVED_NICKNAME_EXACT = ['비회원', '비공개', '알수없음', '회원', '조각원'];

function findReservedNicknameTerm(value) {
  const normalized = normalizeNickname(value);
  if (!normalized) return null;
  return RESERVED_NICKNAME_TERMS.find((term) => normalized.includes(term))
    || RESERVED_NICKNAME_EXACT.find((term) => normalized === term)
    || null;
}

function getNicknameLength(value) {
  return Array.from(String(value || '').trim()).length;
}

function normalizeNickname(value) {
  return String(value || '').toLowerCase().replace(/\s+/g, '');
}

function findBlockedNicknameTerm(value) {
  const normalized = normalizeNickname(value);
  if (!normalized) return null;
  return BLOCKED_NICKNAME_TERMS.find((term) => normalized.includes(term)) || null;
}

function hasStandaloneJamo(value) {
  return /[ㄱ-ㅎㅏ-ㅣ]/.test(String(value || ''));
}

/**
 * @param {object} [options]
 * @param {boolean} [options.allowReserved] 관리자가 회원 정보를 수정할 때처럼 예약어 검사를 건너뜁니다.
 * @param {string} [options.currentNickname] 지금 쓰는 닉네임을 그대로 저장할 때는 예약어 검사를 건너뜁니다.
 */
function validateNickname(value, { allowReserved = false, currentNickname = null } = {}) {
  const nickname = String(value || '').trim();
  const length = getNicknameLength(nickname);

  if (length < NICKNAME_MIN_LENGTH || length > NICKNAME_MAX_LENGTH) {
    return {
      valid: false,
      message: `닉네임은 ${NICKNAME_MIN_LENGTH}자 이상 ${NICKNAME_MAX_LENGTH}자 이하로 입력해주세요.`
    };
  }

  const blockedTerm = findBlockedNicknameTerm(nickname);
  if (blockedTerm) {
    return {
      valid: false,
      message: '닉네임에 사용할 수 없는 표현이 포함되어 있습니다.'
    };
  }

  if (hasStandaloneJamo(nickname)) {
    return {
      valid: false,
      message: '닉네임에는 단독 자음/모음을 사용할 수 없습니다.'
    };
  }

  const isUnchanged = currentNickname != null && String(currentNickname).trim() === nickname;
  if (!allowReserved && !isUnchanged && findReservedNicknameTerm(nickname)) {
    return {
      valid: false,
      message: '운영팀·탈퇴·익명 등 시스템 표시와 헷갈리는 닉네임은 사용할 수 없습니다.'
    };
  }

  return { valid: true, message: '' };
}

module.exports = {
  NICKNAME_MIN_LENGTH,
  NICKNAME_MAX_LENGTH,
  findBlockedNicknameTerm,
  findReservedNicknameTerm,
  validateNickname
};

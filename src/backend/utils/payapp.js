/**
 * 페이앱(PayApp) 결제 요청 API 통신과 결제통보(feedbackurl) 검증을 담당한다.
 * 매뉴얼: https://payapp.kr/dev_center/dev_center01.html
 */
const crypto = require('crypto');

const PAYAPP_API_URL = 'https://api.payapp.kr/oapi/v2';
const PAYAPP_REQUEST_TIMEOUT_MS = 10000;
// 결제창에 표시할 결제수단. 수수료가 건당 정액인 가상계좌만 판매에 사용한다.
const PAYAPP_OPEN_PAY_TYPE = 'vbank';

// 결제통보 pay_state 값
const PAY_STATE = {
  REQUESTED: ['1'],
  PAID: ['4'],
  REQUEST_CANCELED: ['8', '32'],
  APPROVAL_CANCELED: ['9', '64'],
  WAITING: ['10'],
  PARTIAL_CANCELED: ['70', '71']
};

// 결제통보 pay_type 값
const PAY_TYPE = { VIRTUAL_ACCOUNT: 7 };
const PAY_TYPE_LABELS = {
  1: '신용카드',
  2: '휴대전화',
  4: '대면결제',
  6: '계좌이체',
  7: '가상계좌',
  15: '카카오페이',
  16: '네이버페이',
  17: '등록결제',
  21: '스마일페이',
  22: '위챗페이',
  23: '애플페이',
  24: '내통장결제',
  25: '토스페이',
  26: '나나결제'
};

function createError(message, status, code) {
  const error = new Error(message);
  error.status = status;
  if (code) error.code = code;
  return error;
}

function getPayappConfig() {
  const read = (key) => String(process.env[key] || '').trim();
  const config = {
    userId: read('PAYAPP_USER_ID'),
    linkKey: read('PAYAPP_LINK_KEY'),
    linkValue: read('PAYAPP_LINK_VALUE'),
    requestKey: read('PAYAPP_REQUEST_KEY'),
    siteOrigin: (read('SITE_ORIGIN') || read('PUBLIC_SITE_URL') || 'https://nightmens.com').replace(/\/$/, '')
  };

  // 통보 검증 값이 하나라도 없으면 결제 후 스탬프를 지급할 수 없으므로 결제 자체를 막는다.
  if (!config.userId || !config.linkKey || !config.linkValue || !config.requestKey) {
    throw createError('결제 서비스가 아직 설정되지 않았습니다. 관리자에게 문의해주세요.', 503, 'PAYAPP_NOT_CONFIGURED');
  }
  return config;
}

/** 국내 휴대폰 번호를 숫자만 남겨 반환한다. 올바르지 않으면 빈 문자열을 반환한다. */
function normalizeMobilePhone(value) {
  const digits = String(value || '').replace(/\D/g, '').replace(/^82(?=0?1)/, '0').replace(/^00/, '0');
  return /^01[016789]\d{7,8}$/.test(digits) ? digits : '';
}

function isPayappUrl(value) {
  try {
    const { protocol, hostname } = new URL(value);
    return ['http:', 'https:'].includes(protocol) && (hostname === 'payapp.kr' || hostname.endsWith('.payapp.kr'));
  } catch (_error) {
    return false;
  }
}

async function postPayapp(params) {
  try {
    const response = await fetch(PAYAPP_API_URL, {
      method: 'POST',
      body: new URLSearchParams(params),
      signal: AbortSignal.timeout(PAYAPP_REQUEST_TIMEOUT_MS)
    });
    return new URLSearchParams((await response.text()).trim());
  } catch (error) {
    console.error('PayApp 통신 실패:', params.cmd, error.message);
    throw createError('결제사와 통신하지 못했습니다. 잠시 후 다시 시도해주세요.', 502, 'PAYAPP_UNREACHABLE');
  }
}

async function requestPayappPayment({ orderId, goodName, amount, supplyPrice, vat, phone }) {
  const config = getPayappConfig();
  const result = await postPayapp({
    cmd: 'payrequest',
    userid: config.userId,
    goodname: goodName,
    price: String(amount),
    amount_taxable: String(supplyPrice),
    amount_taxfree: '0',
    amount_vat: String(vat),
    recvphone: phone,
    openpaytype: PAYAPP_OPEN_PAY_TYPE,
    smsuse: 'n',
    feedbackurl: `${config.siteOrigin}/api/payments/payapp/feedback`,
    returnurl: `${config.siteOrigin}/payapp/return?orderId=${encodeURIComponent(orderId)}`,
    checkretry: 'y',
    var1: orderId
  });

  const mulNo = String(result.get('mul_no') || '').trim();
  const payUrl = String(result.get('payurl') || '').trim();
  if (result.get('state') !== '1') {
    console.error('PayApp 결제요청 거절:', result.get('errno') || '', result.get('errorMessage') || '');
    throw createError(result.get('errorMessage') || '결제 요청에 실패했습니다.', 502, 'PAYAPP_REQUEST_FAILED');
  }
  if (!mulNo || !isPayappUrl(payUrl)) {
    throw createError('결제사 응답이 올바르지 않습니다. 잠시 후 다시 시도해주세요.', 502, 'PAYAPP_INVALID_RESPONSE');
  }
  return { mulNo, payUrl };
}

/** 전액 결제취소. unpaidOnly 이면 아직 결제되지 않은 요청만 취소한다. 페이앱이 명확히 거절한 경우만 PAYAPP_CANCEL_REJECTED 로 구분한다. */
async function cancelPayappPayment({ mulNo, memo, unpaidOnly = false }) {
  const config = getPayappConfig();
  // requestdate 는 한국시간 yyyymmddhhiiss 형식이다.
  const requestDate = new Date(Date.now() + 9 * 60 * 60 * 1000).toISOString().replace(/\D/g, '').slice(0, 14);
  const result = await postPayapp({
    cmd: 'paycancel',
    userid: config.userId,
    linkkey: config.linkKey,
    requestdate: requestDate,
    hash: crypto.createHash('sha256').update(`${config.userId}${requestDate}${config.requestKey}`).digest('hex'),
    mul_no: mulNo,
    cancelmemo: memo,
    ...(unpaidOnly ? { cancelmode: 'ready' } : {}),
    partcancel: '0'
  });

  if (result.get('state') === '1') return;
  if (result.get('state') === '0') {
    console.error('PayApp 결제취소 거절:', result.get('errno') || '', result.get('errorMessage') || '');
    throw createError(result.get('errorMessage') || '결제취소가 거절되었습니다.', 409, 'PAYAPP_CANCEL_REJECTED');
  }
  throw createError('결제사 응답을 확인하지 못했습니다.', 502, 'PAYAPP_INVALID_RESPONSE');
}

function safeEqual(left, right) {
  const digest = (value) => crypto.createHash('sha256').update(String(value ?? '')).digest();
  return crypto.timingSafeEqual(digest(left), digest(right));
}

/** 페이앱이 보낸 통보인지 확인한다. 결제/취소 상태에는 hash 검증이 필수다. */
function verifyPayappNotification(payload = {}) {
  const config = getPayappConfig();
  const payState = String(payload.pay_state || '');
  const isLinked = safeEqual(payload.userid, config.userId)
    && safeEqual(payload.linkkey, config.linkKey)
    && safeEqual(payload.linkval, config.linkValue);
  if (!isLinked) return false;

  // responsedate/hash 는 결제·취소 상태에만 전달된다. 요청·대기는 스탬프를 변경하지 않는다.
  const hash = String(payload.hash || '');
  if (!hash && [...PAY_STATE.REQUESTED, ...PAY_STATE.WAITING].includes(payState)) return true;

  const expected = crypto.createHash('sha256')
    .update(`${config.userId}${payload.responsedate || ''}${config.requestKey}`)
    .digest('hex');
  return safeEqual(hash.toLowerCase(), expected);
}

module.exports = {
  PAY_STATE,
  PAY_TYPE,
  PAY_TYPE_LABELS,
  getPayappConfig,
  normalizeMobilePhone,
  requestPayappPayment,
  cancelPayappPayment,
  verifyPayappNotification
};

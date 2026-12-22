/**
 * 환불 계좌번호처럼 저장 시 암호화가 필요한 값을 AES-256-GCM 으로 암·복호화한다.
 */
const crypto = require('crypto');

function getKey() {
  const secret = String(process.env.JWT_ACCESS_SECRET || process.env.JWT_SECRET || '').trim();
  if (!secret) {
    const error = new Error('개인정보 암호화 설정이 없어 요청을 처리할 수 없습니다. 관리자에게 문의해주세요.');
    error.status = 503;
    throw error;
  }
  // 토큰 서명 키를 그대로 쓰지 않도록 용도별 키를 유도한다.
  return Buffer.from(crypto.hkdfSync('sha256', secret, 'midnightmens', 'refund-account', 32));
}

function encryptField(value) {
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', getKey(), iv);
  const encrypted = Buffer.concat([cipher.update(String(value), 'utf8'), cipher.final()]);
  return Buffer.concat([iv, cipher.getAuthTag(), encrypted]).toString('base64');
}

function decryptField(value) {
  if (!value) return '';
  try {
    const data = Buffer.from(String(value), 'base64');
    const decipher = crypto.createDecipheriv('aes-256-gcm', getKey(), data.subarray(0, 12));
    decipher.setAuthTag(data.subarray(12, 28));
    return Buffer.concat([decipher.update(data.subarray(28)), decipher.final()]).toString('utf8');
  } catch (_error) {
    return '';
  }
}

module.exports = { encryptField, decryptField };

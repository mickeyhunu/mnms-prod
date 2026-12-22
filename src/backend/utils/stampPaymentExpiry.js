const { cancelPayappPayment } = require('./payapp');
const { closeUnpaidStampPayment, listExpiredWaitingStampPayments } = require('../models/stampModel');

const EXPIRY_INTERVAL_MS = 10 * 60 * 1000;
let expiryTimer = null;
let isRunning = false;

/**
 * 입금 기한이 지난 결제대기 주문을 취소한다.
 * 페이앱이 거절해도 주문은 정리한다. 이후 입금 완료 통보가 오면 스탬프는 정상 지급된다.
 */
async function expireUnpaidStampPayments() {
  if (isRunning) return;
  isRunning = true;
  try {
    for (const { orderId, mulNo } of await listExpiredWaitingStampPayments()) {
      let rejectedReason = '';
      try {
        await cancelPayappPayment({ mulNo, memo: '입금 기한 경과' });
      } catch (error) {
        // 취소됐는지 알 수 없는 주문은 그대로 두고 다음 실행에서 다시 시도한다.
        if (error.code !== 'PAYAPP_CANCEL_REJECTED') {
          console.error('Stamp payment expiry skipped:', orderId, error.message);
          continue;
        }
        rejectedReason = error.message;
      }
      await closeUnpaidStampPayment(orderId, {
        code: 'UNPAID_EXPIRED',
        message: rejectedReason ? `입금 기한 경과 (페이앱 취소 거절: ${rejectedReason})` : '입금 기한 경과',
        notify: true
      });
    }
  } finally {
    isRunning = false;
  }
}

function startStampPaymentExpiryScheduler() {
  if (expiryTimer) return expiryTimer;
  const run = () => expireUnpaidStampPayments()
    .catch((error) => console.error('Stamp payment expiry error:', error.message));
  expiryTimer = setInterval(run, EXPIRY_INTERVAL_MS);
  expiryTimer.unref?.();
  run();
  return expiryTimer;
}

module.exports = { expireUnpaidStampPayments, startStampPaymentExpiryScheduler };

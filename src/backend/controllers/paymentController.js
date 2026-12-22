/**
 * 파일 역할: 페이앱 결제통보(웹노티)와 결제 완료 후 복귀 요청을 처리하는 컨트롤러 파일.
 */
const { applyStampPaymentNotification } = require('../models/stampModel');
const { PAY_STATE, verifyPayappNotification } = require('../utils/payapp');

const EVENT_BY_PAY_STATE = Object.fromEntries(
  Object.entries(PAY_STATE).flatMap(([event, states]) => states.map((state) => [state, event]))
);

// 페이앱은 HTTP 200 + 본문 'SUCCESS' 만 성공으로 보고, 그 외에는 재통보한다.
async function handlePayappFeedback(req, res) {
  const payload = req.body || {};
  const orderId = String(payload.var1 || '').trim();
  const payState = String(payload.pay_state || '').trim();

  try {
    if (!verifyPayappNotification(payload)) {
      console.warn('PayApp 결제통보 검증 실패:', { orderId, payState });
      return res.status(403).type('text/plain').send('FAIL');
    }

    const event = EVENT_BY_PAY_STATE[payState];
    if (event && event !== 'REQUESTED') {
      const result = await applyStampPaymentNotification({
        event,
        orderId,
        mulNo: String(payload.mul_no || '').trim(),
        originalMulNo: String(payload.orig_mul_no || '').trim(),
        price: Number(payload.price),
        payType: Number(payload.pay_type) || null,
        virtualAccount: {
          bankName: String(payload.vbank || '').trim().slice(0, 50),
          accountNumber: String(payload.vbankno || '').trim().slice(0, 50),
          accountHolder: String(payload.depositor || '').trim().slice(0, 100)
        }
      });
      console.log('PayApp 결제통보 처리:', { orderId, payState, result });
    }
    return res.status(200).type('text/plain').send('SUCCESS');
  } catch (error) {
    console.error('PayApp 결제통보 처리 실패:', { orderId, payState, message: error.message });
    return res.status(error.status || 500).type('text/plain').send('FAIL');
  }
}

// 결제창에서 GET 또는 POST 로 돌아온다. 지급 여부는 결제통보로만 결정한다.
function handlePayappReturn(req, res) {
  const orderId = String(req.query.orderId || '');
  const query = /^[A-Za-z0-9-]{1,64}$/.test(orderId) ? `?orderId=${orderId}` : '';
  res.redirect(303, `/stamp-purchase${query}`);
}

module.exports = { handlePayappFeedback, handlePayappReturn };

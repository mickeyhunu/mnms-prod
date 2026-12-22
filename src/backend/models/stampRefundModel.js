/**
 * 파일 역할: 스탬프 결제취소·환불 신청과 관리자 결제 조회를 담당하는 모델 파일.
 *
 * 취소·환불을 시작하면 스탬프를 먼저 회수해 처리 중에 사용하지 못하게 하고,
 * 처리에 실패하거나 거절되면 되돌린다.
 */
const { getPool } = require('../config/database');
const { getStampPurchasePlan } = require('./stampModel');
const { PAY_TYPE, PAY_TYPE_LABELS } = require('../utils/payapp');
const { encryptField, decryptField } = require('../utils/fieldCipher');

const REFUND_WINDOW_DAYS = 7;
const REFUND_TRANSFER_DELAY_DAYS = 3;
const DAY_MS = 24 * 60 * 60 * 1000;
const KST_OFFSET_MS = 9 * 60 * 60 * 1000;

function createError(message, status, reasonCode) {
  const error = new Error(message);
  error.status = status;
  if (reasonCode) error.reasonCode = reasonCode;
  return error;
}

const toKstDay = (value) => Math.floor((new Date(value).getTime() + KST_OFFSET_MS) / DAY_MS);

/** 결제일 다음 날부터 7일째 되는 날의 자정(한국시간)까지 신청할 수 있다. */
function isWithinRefundWindow(approvedAt, now = Date.now()) {
  return Boolean(approvedAt) && toKstDay(now) - toKstDay(approvedAt) <= REFUND_WINDOW_DAYS;
}

/** 계좌이체 환불은 결제일부터 3일째 되는 날 0시(한국시간)부터 보낸다. 공제 정책 이전 주문에는 적용하지 않는다. */
function getTransferAvailableAt(refundFee, approvedAt) {
  if (!Number(refundFee) || !approvedAt) return null;
  return new Date((toKstDay(approvedAt) + REFUND_TRANSFER_DELAY_DAYS) * DAY_MS - KST_OFFSET_MS);
}

/**
 * 스탬프 내역을 먼저 적립된 순서대로 사용한 것으로 계산해, 주문별로 남은 수량을 구한다.
 * rows 는 id 오름차순이어야 한다.
 */
function calculateRemainingByOrder(rows) {
  const lots = [];
  let debt = 0;

  const addLot = (label, amount) => {
    const lot = { label, size: amount, remaining: amount };
    const paidDebt = Math.min(debt, lot.remaining);
    lot.remaining -= paidDebt;
    debt -= paidDebt;
    lots.push(lot);
  };
  const consume = (amount, preferredLabel) => {
    let left = amount;
    const targets = preferredLabel
      ? [...lots.filter((lot) => lot.label === preferredLabel), ...lots.filter((lot) => lot.label !== preferredLabel)]
      : lots;
    for (const lot of targets) {
      const used = Math.min(lot.remaining, left);
      lot.remaining -= used;
      left -= used;
      if (!left) break;
    }
    debt += left;
  };
  const restore = (amount, label) => {
    let left = amount;
    for (const lot of [...lots].reverse()) {
      if (label && lot.label !== label) continue;
      const returned = Math.min(lot.size - lot.remaining, left);
      lot.remaining += returned;
      left -= returned;
      if (!left) break;
    }
    if (left) addLot(null, left);
  };

  rows.forEach(({ actionType, amount: rawAmount, sourceLabel }) => {
    const amount = Number(rawAmount || 0);
    if (['STAMP_PURCHASE_CANCEL', 'STAMP_REFUND'].includes(actionType)) consume(Math.abs(amount), sourceLabel);
    else if (actionType === 'STAMP_REFUND_RESTORE') restore(amount, sourceLabel);
    else if (actionType === 'BANNER_AD_REFUND') restore(amount);
    else if (amount > 0) addLot(actionType === 'STAMP_PURCHASE' ? sourceLabel : null, amount);
    else if (amount < 0) consume(-amount);
  });

  return new Map(lots.filter((lot) => lot.label).map((lot) => [lot.label, lot]));
}

/** 약관 기준: 유상 스탬프부터 사용한 것으로 보고 남은 유상 비율에서 공제액을 뺀 금액을 환불한다. */
function calculateRefundQuote(order, lot, fee) {
  const plan = getStampPurchasePlan(order.plan_code);
  const granted = Number(lot?.size || 0);
  const remaining = Number(lot?.remaining || 0);
  const used = granted - remaining;
  const paidCount = plan.paidCount;
  const remainingPaid = Math.max(0, paidCount - used);
  const grossAmount = granted ? Math.floor((Number(order.amount) * remainingPaid) / paidCount) : 0;
  const feeAmount = Math.min(fee, grossAmount);
  return { granted, remaining, used, feeAmount, refundAmount: grossAmount - feeAmount };
}

function describeRefundOptions(order, lot) {
  const payType = order.pay_type == null ? null : Number(order.pay_type);
  const needsRefundAccount = payType === null || payType === PAY_TYPE.VIRTUAL_ACCOUNT;
  const fee = needsRefundAccount ? Number(order.refund_fee || 0) : 0;
  const quote = calculateRefundQuote(order, lot, fee);
  const isOpen = order.status === 'PAID' && isWithinRefundWindow(order.approved_at) && quote.refundAmount > 0;
  // 가상계좌는 페이앱에서 취소할 수 없고, 일부 사용한 건은 금액 확인이 필요해 신청으로 받는다.
  const canCancel = isOpen && quote.used === 0 && payType !== PAY_TYPE.VIRTUAL_ACCOUNT;
  return {
    ...quote,
    canCancel,
    canRequestRefund: isOpen,
    needsRefundAccount,
    transferAvailableAt: getTransferAvailableAt(fee, order.approved_at)
  };
}

async function loadLots(executor, userId, stampType, { lock = false } = {}) {
  const [rows] = await executor.query(
    `SELECT id, action_type AS actionType, amount, source_label AS sourceLabel
       FROM stamp_histories
      WHERE user_id = ? AND stamp_type = ?
      ORDER BY id ASC${lock ? ' FOR UPDATE' : ''}`,
    [userId, stampType]
  );
  return calculateRemainingByOrder(rows);
}

async function withTransaction(work) {
  const connection = await getPool().getConnection();
  try {
    await connection.beginTransaction();
    const result = await work(connection);
    await connection.commit();
    return result;
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}

// 잠금 순서(주문 -> 회원)는 결제통보 처리와 같게 유지한다.
async function lockOrder(connection, orderId) {
  const [rows] = await connection.query(
    'SELECT * FROM stamp_payment_orders WHERE order_id = ? LIMIT 1 FOR UPDATE',
    [orderId]
  );
  return rows[0] || null;
}

async function lockRefundableOrder(connection, userId, orderId) {
  const order = await lockOrder(connection, orderId);
  if (!order || Number(order.user_id) !== Number(userId)) throw createError('주문을 찾을 수 없습니다.', 404);
  if (order.status !== 'PAID') throw createError('이미 취소·환불이 진행 중이거나 처리할 수 없는 주문입니다.', 409);
  if (!isWithinRefundWindow(order.approved_at)) {
    throw createError('결제일부터 7일이 지나 직접 취소할 수 없습니다. 1:1 고객센터로 문의해주세요.', 409);
  }
  await connection.query('SELECT id FROM users WHERE id = ? FOR UPDATE', [userId]);
  const lots = await loadLots(connection, userId, order.stamp_type, { lock: true });
  const options = describeRefundOptions(order, lots.get(order.order_id));
  if (options.refundAmount <= 0) throw createError('구매한 스탬프를 모두 사용해 환불할 금액이 없습니다.', 409);
  return { order, options };
}

async function insertStampHistory(connection, order, actionType, amount) {
  const plan = getStampPurchasePlan(order.plan_code);
  await connection.query(
    `INSERT INTO stamp_histories (user_id, stamp_type, action_type, amount, reason, source_label)
     VALUES (?, ?, ?, ?, ?, ?)`,
    [order.user_id, order.stamp_type, actionType, amount, `${plan.name} (${plan.composition})`, order.order_id]
  );
}

async function setOrderStatus(connection, order, status) {
  await connection.query('UPDATE stamp_payment_orders SET status = ? WHERE id = ?', [status, order.id]);
}

/** 스탬프를 회수하고 주문을 취소 진행 상태로 바꾼다. 이후 페이앱 취소를 호출한다. */
async function beginStampPaymentCancel(userId, orderId) {
  return withTransaction(async (connection) => {
    const { order, options } = await lockRefundableOrder(connection, userId, orderId);
    if (!options.canCancel) {
      throw createError('바로 취소할 수 없는 결제입니다. 환불 신청을 이용해주세요.', 409, 'REFUND_REQUEST_REQUIRED');
    }
    await insertStampHistory(connection, order, 'STAMP_PURCHASE_CANCEL', -options.granted);
    await setOrderStatus(connection, order, 'CANCELING');
    return { mulNo: order.payment_key };
  });
}

/** 취소 진행 중인 주문을 확정하거나 되돌린다. 결제통보가 먼저 확정했으면 아무것도 하지 않는다. */
async function settleStampPaymentCancel(orderId, { canceled }) {
  return withTransaction(async (connection) => {
    const order = await lockOrder(connection, orderId);
    if (!order || order.status !== 'CANCELING') return false;
    if (!canceled) {
      await connection.query(
        "DELETE FROM stamp_histories WHERE user_id = ? AND source_label = ? AND action_type = 'STAMP_PURCHASE_CANCEL'",
        [order.user_id, order.order_id]
      );
    }
    await setOrderStatus(connection, order, canceled ? 'CANCELED' : 'PAID');
    return true;
  });
}

function normalizeRefundRequest({ reason, bankName, accountNumber, accountHolder }, needsAccount) {
  const text = (value) => String(value || '').trim();
  const request = {
    reason: text(reason),
    bankName: text(bankName),
    accountNumber: text(accountNumber).replace(/[\s-]/g, ''),
    accountHolder: text(accountHolder)
  };
  if (!request.reason || request.reason.length > 500) {
    throw createError('환불 사유를 1자 이상 500자 이하로 입력해주세요.', 400);
  }
  const hasAccount = Boolean(request.bankName || request.accountNumber || request.accountHolder);
  if (needsAccount || hasAccount) {
    if (!request.bankName || request.bankName.length > 30) throw createError('환불받을 은행명을 입력해주세요.', 400);
    if (!/^\d{8,20}$/.test(request.accountNumber)) throw createError('계좌번호를 숫자로 정확히 입력해주세요.', 400);
    if (!request.accountHolder || request.accountHolder.length > 50) throw createError('예금주를 입력해주세요.', 400);
  }
  return request;
}

async function createStampRefundRequest(userId, orderId, payload) {
  return withTransaction(async (connection) => {
    const { order, options } = await lockRefundableOrder(connection, userId, orderId);
    const request = normalizeRefundRequest(payload, options.needsRefundAccount);

    await insertStampHistory(connection, order, 'STAMP_REFUND', -options.remaining);
    await connection.query(
      `INSERT INTO stamp_refund_requests
         (order_id, user_id, reason, bank_name, account_number_encrypted, account_number_last4, account_holder, stamp_count, refund_amount, fee_amount)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        order.order_id, userId, request.reason, request.bankName || null,
        request.accountNumber ? encryptField(request.accountNumber) : null,
        request.accountNumber ? request.accountNumber.slice(-4) : null,
        request.accountHolder || null, options.remaining, options.refundAmount, options.feeAmount
      ]
    );
    await setOrderStatus(connection, order, 'REFUND_REQUESTED');
    return {
      refundAmount: options.refundAmount,
      feeAmount: options.feeAmount,
      stampCount: options.remaining,
      transferAvailableAt: options.transferAvailableAt
    };
  });
}

/** 관리자가 환불 신청을 완료하거나 거절한다. waiveFee 이면 회사 사유로 보고 공제 없이 환불한 것으로 기록한다. 처리한 뒤에는 계좌번호 원문을 지운다. */
async function processStampRefundRequest(requestId, { approved, note, adminUserId, waiveFee = false }) {
  return withTransaction(async (connection) => {
    const [found] = await connection.query('SELECT order_id FROM stamp_refund_requests WHERE id = ?', [requestId]);
    const order = found[0] ? await lockOrder(connection, found[0].order_id) : null;
    const [rows] = await connection.query('SELECT * FROM stamp_refund_requests WHERE id = ? FOR UPDATE', [requestId]);
    const request = rows[0];
    if (!order || !request) throw createError('환불 신청을 찾을 수 없습니다.', 404);
    if (request.status !== 'REQUESTED' || order.status !== 'REFUND_REQUESTED') {
      throw createError('이미 처리된 환불 신청입니다.', 409);
    }

    const waivedAmount = approved && waiveFee ? Number(request.fee_amount) : 0;
    const refundAmount = Number(request.refund_amount) + waivedAmount;
    const feeAmount = Number(request.fee_amount) - waivedAmount;
    if (!approved) await insertStampHistory(connection, order, 'STAMP_REFUND_RESTORE', Number(request.stamp_count));
    await setOrderStatus(connection, order, approved ? 'REFUNDED' : 'PAID');
    await connection.query(
      `UPDATE stamp_refund_requests
          SET status = ?, admin_note = ?, processed_by = ?, processed_at = NOW(), account_number_encrypted = NULL,
              refund_amount = ?, fee_amount = ?
        WHERE id = ?`,
      [approved ? 'COMPLETED' : 'REJECTED', note || null, adminUserId, refundAmount, feeAmount, requestId]
    );
    return {
      userId: Number(order.user_id),
      orderId: order.order_id,
      refundAmount,
      feeAmount,
      stampCount: Number(request.stamp_count)
    };
  });
}

/** 회원 결제 내역에 주문 상태와 가능한 취소·환불 방법을 붙인다. */
async function attachRefundOptions(userId, stampType, histories) {
  const [orders] = await getPool().query(
    `SELECT * FROM stamp_payment_orders
      WHERE user_id = ? AND stamp_type = ? AND status NOT IN ('READY', 'WAITING', 'FAILED')`,
    [userId, stampType]
  );
  if (!orders.length) return histories;

  const lots = await loadLots(getPool(), userId, stampType);
  const orderById = new Map(orders.map((order) => [order.order_id, order]));
  return histories.map((item) => {
    const order = item.actionType === 'STAMP_PURCHASE' ? orderById.get(item.sourceLabel) : null;
    if (!order) return item;
    return {
      ...item,
      orderStatus: order.status,
      totalPrice: Number(order.amount),
      payTypeLabel: PAY_TYPE_LABELS[order.pay_type] || '',
      refund: describeRefundOptions(order, lots.get(order.order_id))
    };
  });
}

async function listStampPaymentsForAdmin({ status = '', includeAccount = false, limit = 500 } = {}) {
  const conditions = status ? 'WHERE o.status = ?' : '';
  const [rows] = await getPool().query(
    `SELECT o.order_id AS orderId, o.payment_key AS mulNo, o.plan_code AS planCode, o.amount, o.status,
            o.pay_type AS payType, o.vbank_name AS vbankName, o.vbank_account AS vbankAccount, o.vbank_holder AS vbankHolder,
            o.vbank_expires_at AS vbankExpiresAt, o.failure_code AS failureCode, o.failure_message AS failureMessage,
            o.created_at AS createdAt, o.approved_at AS approvedAt,
            u.id AS userId, u.login_id AS loginId, u.nickname,
            r.id AS refundId, r.status AS refundStatus, r.reason AS refundReason, r.bank_name AS bankName,
            r.account_number_encrypted AS accountEncrypted, r.account_number_last4 AS accountLast4,
            r.account_holder AS accountHolder, r.stamp_count AS refundStampCount, r.refund_amount AS refundAmount,
            r.fee_amount AS refundFee, o.refund_fee AS orderRefundFee,
            r.admin_note AS adminNote, r.created_at AS refundRequestedAt, r.processed_at AS refundProcessedAt
       FROM stamp_payment_orders o
       JOIN users u ON u.id = o.user_id
       LEFT JOIN stamp_refund_requests r
         ON r.id = (SELECT MAX(latest.id) FROM stamp_refund_requests latest WHERE latest.order_id = o.order_id)
       ${conditions}
      ORDER BY o.id DESC
      LIMIT ?`,
    status ? [status, limit] : [limit]
  );

  return rows.map(({ accountEncrypted, accountLast4, orderRefundFee, ...row }) => {
    const plan = getStampPurchasePlan(row.planCode);
    const accountNumber = includeAccount ? decryptField(accountEncrypted) : '';
    return {
      ...row,
      planName: plan ? `${plan.name} (${plan.composition})` : row.planCode,
      stampCount: plan?.stampCount || 0,
      payTypeLabel: PAY_TYPE_LABELS[row.payType] || '',
      transferAvailableAt: getTransferAvailableAt(orderRefundFee, row.approvedAt),
      accountNumber: accountNumber || (accountLast4 ? `****${accountLast4}` : '')
    };
  });
}

async function countPendingStampRefunds() {
  const [rows] = await getPool().query(
    "SELECT COUNT(*) AS total FROM stamp_payment_orders WHERE status IN ('REFUND_REQUESTED', 'CANCELING')"
  );
  return Number(rows[0]?.total || 0);
}

module.exports = {
  isWithinRefundWindow,
  calculateRemainingByOrder,
  beginStampPaymentCancel,
  settleStampPaymentCancel,
  createStampRefundRequest,
  processStampRefundRequest,
  attachRefundOptions,
  listStampPaymentsForAdmin,
  countPendingStampRefunds
};

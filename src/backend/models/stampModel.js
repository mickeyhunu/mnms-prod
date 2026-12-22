/**
 * 파일 역할: 회원 스탬프 잔액과 적립/사용 내역 조회를 담당하는 모델 파일.
 */
const { getPool } = require('../config/database');

const STAMP_TYPES = {
  MEMBER: 'MEMBER',
  BUSINESS: 'BUSINESS'
};

// stampCount 는 보너스를 포함한 지급 수량, paidCount 는 환불 계산에 쓰는 유상 수량이다.
const STAMP_PURCHASE_PLANS = {
  starter: {
    name: '🥉 스타터팩',
    composition: '스탬프 5개',
    stampCount: 5,
    paidCount: 5,
    price: 100000
  },
  basic: {
    name: '🥈 베이직팩',
    composition: '스탬프 10개 + 1개',
    stampCount: 11,
    paidCount: 10,
    price: 200000
  },
  premium: {
    name: '🥇 프리미엄팩',
    composition: '스탬프 20개 + 3개',
    stampCount: 23,
    paidCount: 20,
    price: 400000
  },
  vip: {
    name: '💎 VIP팩',
    composition: '스탬프 30개 + 5개',
    stampCount: 35,
    paidCount: 30,
    price: 600000
  },
  // 실결제 연동 확인용으로 지정한 회원만 구매할 수 있다. 부가세 91원을 더해 페이앱 최소 결제금액인 1,000원이 된다.
  test: {
    name: '🧪 결제 테스트',
    composition: '스탬프 1개',
    stampCount: 1,
    paidCount: 1,
    price: 909,
    allowedUserIds: [50]
  }
};

const STAMP_ACTION_LABELS = {
  STAMP_PURCHASE: '스탬프 구매',
  STAMP_PURCHASE_CANCEL: '스탬프 결제취소',
  STAMP_REFUND: '스탬프 환불',
  STAMP_REFUND_RESTORE: '스탬프 환불 거절 복구',
  VISIT_VERIFICATION: '업소 방문 인증',
  SERVICE_BOTTLE_USE: '이벤트 참여 사용',
  BUSINESS_AD_BASIC: '베이직 광고 활성화',
  BUSINESS_AD_PLUS: '플러스 광고 활성화',
  BUSINESS_AD_PREMIUM: '프리미엄 광고 활성화',
  BUSINESS_AD_PIECE: '조각제휴 광고 활성화',
  BANNER_AD_BID: '배너광고 입찰',
  BANNER_AD_REFUND: '배너광고 입찰 환불',
  ADMIN_ADJUST_ADD: '관리자 수동 적립',
  ADMIN_ADJUST_DEDUCT: '관리자 수동 차감',
  EXPIRED: '유효기간 만료'
};

function normalizeStampType(stampType) {
  const value = String(stampType || '').trim().toUpperCase();
  return value === STAMP_TYPES.BUSINESS ? STAMP_TYPES.BUSINESS : STAMP_TYPES.MEMBER;
}

function normalizeStampPurchasePlanCode(planCode) {
  const value = String(planCode || '').trim().toLowerCase();
  return Object.prototype.hasOwnProperty.call(STAMP_PURCHASE_PLANS, value) ? value : '';
}

function getStampPurchasePlan(planCode) {
  const normalizedCode = normalizeStampPurchasePlanCode(planCode);
  if (!normalizedCode) return null;

  return {
    code: normalizedCode,
    ...STAMP_PURCHASE_PLANS[normalizedCode]
  };
}


async function createStampPurchase(userId, { planCode, stampType = STAMP_TYPES.MEMBER } = {}) {
  const pool = getPool();
  const plan = getStampPurchasePlan(planCode);

  if (!plan) {
    const error = new Error('구매할 스탬프 상품을 선택해주세요.');
    error.status = 400;
    throw error;
  }

  const normalizedType = normalizeStampType(stampType);
  const vat = Math.round(plan.price * 0.1);
  const totalPrice = plan.price + vat;
  const orderId = `STAMP-${Date.now()}-${Math.random().toString(36).slice(2, 8).toUpperCase()}`;
  const reason = `${plan.name} (${plan.composition})`;

  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    const [result] = await connection.query(
      `INSERT INTO stamp_histories (user_id, stamp_type, action_type, amount, reason, source_label)
       VALUES (?, ?, 'STAMP_PURCHASE', ?, ?, ?)`,
      [userId, normalizedType, plan.stampCount, reason, orderId]
    );
    await connection.commit();

    return {
      id: Number(result.insertId),
      orderId,
      planCode: plan.code,
      planName: plan.name,
      composition: plan.composition,
      stampCount: plan.stampCount,
      supplyPrice: plan.price,
      vat,
      totalPrice,
      stampType: normalizedType,
      status: '결제완료'
    };
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}

async function createStampPaymentOrder(userId, { planCode, stampType = STAMP_TYPES.MEMBER } = {}) {
  const pool = getPool();
  const plan = getStampPurchasePlan(planCode);
  if (!plan || (plan.allowedUserIds && !plan.allowedUserIds.includes(Number(userId)))) {
    const error = new Error('구매할 스탬프 상품을 선택해주세요.');
    error.status = 400;
    throw error;
  }

  const normalizedType = normalizeStampType(stampType);
  const amount = plan.price + Math.round(plan.price * 0.1);
  const orderId = `STAMP-${userId}-${Date.now()}-${Math.random().toString(36).slice(2, 8).toUpperCase()}`;
  await pool.query(
    `INSERT INTO stamp_payment_orders (order_id, user_id, plan_code, stamp_type, amount)
     VALUES (?, ?, ?, ?, ?)`,
    [orderId, userId, plan.code, normalizedType, amount]
  );

  return {
    orderId,
    amount,
    supplyPrice: plan.price,
    vat: amount - plan.price,
    // 결제창과 매출전표에 표시되는 이름이므로 이모지를 제외한다.
    goodName: `${plan.name.replace(/[^가-힣A-Za-z0-9 ]/g, '').trim()} - ${plan.composition}`
  };
}

/** 페이앱이 발급한 결제요청번호(mul_no)를 주문에 연결한다. */
async function attachStampPaymentRequest(orderId, mulNo) {
  await getPool().query('UPDATE stamp_payment_orders SET payment_key = ? WHERE order_id = ?', [mulNo, orderId]);
}

async function markStampPaymentOrderFailed(orderId, { code, message } = {}) {
  await getPool().query(
    `UPDATE stamp_payment_orders
        SET status = 'FAILED', failure_code = ?, failure_message = ?
      WHERE order_id = ? AND status = 'READY'`,
    [String(code || '').slice(0, 100) || null, String(message || '').slice(0, 500) || null, orderId]
  );
}

/**
 * 검증을 마친 결제통보를 주문에 반영한다. 통보는 여러 번, 순서가 바뀌어 올 수 있으므로
 * 주문 행을 잠그고 현재 상태에서 허용되는 변경만 한 번 적용한다.
 */
async function applyStampPaymentNotification({ event, orderId, mulNo, originalMulNo, price, payType = null, virtualAccount = {} }) {
  const connection = await getPool().getConnection();
  try {
    await connection.beginTransaction();
    const [orders] = await connection.query(
      'SELECT * FROM stamp_payment_orders WHERE order_id = ? LIMIT 1 FOR UPDATE',
      [orderId]
    );
    const order = orders[0];
    if (!order) {
      // 공통 통보 URL 로 다른 결제 건이 올 수 있고, 재통보로 해결되지 않으므로 기록만 남긴다.
      await connection.commit();
      return 'UNKNOWN_ORDER';
    }

    const matchesOrder = Boolean(order.payment_key)
      && (order.payment_key === mulNo || (event === 'PARTIAL_CANCELED' && order.payment_key === originalMulNo));
    if (!matchesOrder) {
      const error = new Error('결제요청번호가 주문과 일치하지 않습니다.');
      error.status = 400;
      throw error;
    }

    const result = await applyStampPaymentEvent(connection, order, { event, mulNo, price, payType, virtualAccount });
    await connection.commit();
    return result;
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}

const VBANK_DEPOSIT_DAYS = 3;
const UNPAID_CANCEL_REASONS = {
  UNPAID_CANCELED: '회원 주문취소',
  UNPAID_EXPIRED: '입금 기한 경과',
  REQUEST_CANCELED: '운영팀 또는 결제사 취소'
};

/** 발급일부터 3일째 되는 날의 23:59:59(한국시간)를 입금 기한으로 정한다. */
function getVbankExpiresAt(now = new Date()) {
  const kstOffset = 9 * 60 * 60 * 1000;
  const kst = new Date(now.getTime() + kstOffset);
  return new Date(Date.UTC(kst.getUTCFullYear(), kst.getUTCMonth(), kst.getUTCDate() + VBANK_DEPOSIT_DAYS, 23, 59, 59) - kstOffset);
}

function formatKoreanDateTime(date) {
  return new Intl.DateTimeFormat('ko-KR', {
    timeZone: 'Asia/Seoul', month: 'long', day: 'numeric', hour: '2-digit', minute: '2-digit', hourCycle: 'h23'
  }).format(date);
}

/** 회원의 사이트 알림(운영팀 쪽지)으로 결제 진행 상황을 알린다. */
async function notifyStampBuyer(connection, order, title, content) {
  await connection.query(
    'INSERT INTO admin_user_messages (recipient_user_id, sender_admin_id, title, content) VALUES (?, NULL, ?, ?)',
    [order.user_id, title, content]
  );
}

async function applyStampPaymentEvent(connection, order, { event, mulNo, price, payType, virtualAccount }) {
  const isUnpaid = ['READY', 'WAITING', 'FAILED'].includes(order.status);

  if (event === 'PAID') {
    if (!isUnpaid) return 'IGNORED';
    if (price !== Number(order.amount)) {
      const error = new Error('결제 금액이 주문 금액과 일치하지 않습니다.');
      error.status = 400;
      throw error;
    }

    const plan = getStampPurchasePlan(order.plan_code);
    await connection.query(
      `INSERT INTO stamp_histories (user_id, stamp_type, action_type, amount, reason, source_label)
       VALUES (?, ?, 'STAMP_PURCHASE', ?, ?, ?)`,
      [order.user_id, order.stamp_type, plan.stampCount, `${plan.name} (${plan.composition})`, order.order_id]
    );
    await connection.query(
      `UPDATE stamp_payment_orders
          SET status = 'PAID', approved_at = NOW(), pay_type = ?, failure_code = NULL, failure_message = NULL
        WHERE id = ?`,
      [payType, order.id]
    );
    // 가상계좌는 회원이 화면을 떠난 뒤 입금되므로 지급 사실을 따로 알린다.
    if (order.status === 'WAITING' || order.vbank_account) {
      await notifyStampBuyer(
        connection, order, '입금이 확인되어 스탬프가 지급되었습니다',
        `${plan.name} (${plan.composition})\n입금액: ${Number(order.amount).toLocaleString('ko-KR')}원\n주문번호: ${order.order_id}`
      );
    }
    return 'PAID';
  }

  if (event === 'WAITING') {
    if (order.status !== 'READY') return 'IGNORED';
    const { bankName, accountNumber, accountHolder } = virtualAccount;
    const expiresAt = getVbankExpiresAt();
    await connection.query(
      `UPDATE stamp_payment_orders
          SET status = 'WAITING', pay_type = ?, vbank_name = ?, vbank_account = ?, vbank_holder = ?, vbank_expires_at = ?
        WHERE id = ?`,
      [payType, bankName || null, accountNumber || null, accountHolder || null, expiresAt, order.id]
    );
    if (accountNumber) {
      await notifyStampBuyer(
        connection, order, '스탬프 구매 입금 계좌 안내',
        [
          `입금 계좌: ${bankName} ${accountNumber}`,
          `예금주: ${accountHolder || '-'}`,
          `입금액: ${Number(order.amount).toLocaleString('ko-KR')}원`,
          `입금 기한: ${formatKoreanDateTime(expiresAt)}까지`,
          `주문번호: ${order.order_id}`,
          '기한이 지나면 주문이 자동으로 취소됩니다. 입금이 확인되면 스탬프가 자동으로 지급됩니다. 계좌는 스탬프 결제 내역에서도 볼 수 있습니다.'
        ].join('\n')
      );
    }
    return 'WAITING';
  }

  if (event === 'REQUEST_CANCELED') {
    if (!['READY', 'WAITING'].includes(order.status)) return 'IGNORED';
    await connection.query(
      "UPDATE stamp_payment_orders SET status = 'FAILED', failure_code = 'REQUEST_CANCELED', failure_message = '페이앱에서 취소' WHERE id = ?",
      [order.id]
    );
    return 'REQUEST_CANCELED';
  }

  if (event === 'APPROVAL_CANCELED') {
    if (order.status === 'CANCELED') return 'IGNORED';
    // 회원 취소나 환불 신청으로 이미 회수한 수량을 빼고, 이 주문에서 남은 지급분만 회수한다.
    const [grants] = await connection.query(
      'SELECT COALESCE(SUM(amount), 0) AS granted FROM stamp_histories WHERE user_id = ? AND source_label = ?',
      [order.user_id, order.order_id]
    );
    const granted = Number(grants[0]?.granted || 0);
    if (granted > 0) {
      const plan = getStampPurchasePlan(order.plan_code);
      // 이미 사용한 스탬프가 있으면 합계가 음수가 되고, 이후 적립분에서 상계된다.
      await connection.query(
        `INSERT INTO stamp_histories (user_id, stamp_type, action_type, amount, reason, source_label)
         VALUES (?, ?, 'STAMP_PURCHASE_CANCEL', ?, ?, ?)`,
        [order.user_id, order.stamp_type, -granted, `${plan.name} (${plan.composition})`, order.order_id]
      );
    }
    await connection.query(
      `UPDATE stamp_refund_requests
          SET status = 'COMPLETED', admin_note = '페이앱 전액 취소', processed_at = NOW(), account_number_encrypted = NULL
        WHERE order_id = ? AND status = 'REQUESTED'`,
      [order.order_id]
    );
    await connection.query("UPDATE stamp_payment_orders SET status = 'CANCELED' WHERE id = ?", [order.id]);
    return 'CANCELED';
  }

  // 부분취소는 회수할 스탬프 수를 자동으로 정할 수 없어 관리자가 확인하도록 기록만 남긴다.
  await connection.query(
    "UPDATE stamp_payment_orders SET failure_code = 'PARTIAL_CANCELED', failure_message = ? WHERE id = ?",
    [`부분취소 확인 필요: 결제요청번호 ${mulNo}, 금액 ${price}`.slice(0, 500), order.id]
  );
  return 'PARTIAL_CANCELED_NEEDS_REVIEW';
}

async function getStampPaymentOrder(userId, orderId) {
  const pool = getPool();
  const [rows] = await pool.query(
    'SELECT * FROM stamp_payment_orders WHERE order_id = ? AND user_id = ? LIMIT 1',
    [orderId, userId]
  );
  return rows[0] || null;
}

/** 입금 처리 시간을 감안해 기한이 10분 넘게 지난 결제대기 주문을 조회한다. */
async function listExpiredWaitingStampPayments({ limit = 20 } = {}) {
  const [rows] = await getPool().query(
    `SELECT order_id AS orderId, payment_key AS mulNo
       FROM stamp_payment_orders
      WHERE status = 'WAITING' AND vbank_expires_at < DATE_SUB(NOW(), INTERVAL 10 MINUTE)
      ORDER BY vbank_expires_at
      LIMIT ?`,
    [limit]
  );
  return rows;
}

/** 미입금 주문을 닫는다. 그사이 입금됐다면 바꾸지 않고 현재 상태를 돌려준다. */
async function closeUnpaidStampPayment(orderId, { code, message, notify = false }) {
  const connection = await getPool().getConnection();
  try {
    await connection.beginTransaction();
    const [rows] = await connection.query('SELECT * FROM stamp_payment_orders WHERE order_id = ? LIMIT 1 FOR UPDATE', [orderId]);
    const order = rows[0];
    // 페이앱의 요청취소 통보가 먼저 도착한 경우에도 취소 사유를 남긴다.
    const isClosable = order?.status === 'WAITING'
      || (order?.status === 'FAILED' && order.failure_code === 'REQUEST_CANCELED');
    if (isClosable) {
      await connection.query(
        "UPDATE stamp_payment_orders SET status = 'FAILED', failure_code = ?, failure_message = ? WHERE id = ?",
        [code, message.slice(0, 500), order.id]
      );
      if (notify) {
        await notifyStampBuyer(
          connection, order, '입금 기한이 지나 주문이 취소되었습니다',
          `주문번호: ${order.order_id}\n안내한 계좌로 입금하지 마시고, 필요하시면 스탬프를 다시 주문해주세요.`
        );
      }
    }
    await connection.commit();
    return isClosable ? 'FAILED' : order?.status;
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}

/** 결제대기 주문과 입금 전에 취소된 주문을 최신순으로 조회한다. 결제창만 열었던 주문(pay_type 없음)은 제외한다. */
async function getUserUnpaidStampPayments(userId, stampType, { limit = 20 } = {}) {
  const [rows] = await getPool().query(
    `SELECT order_id AS orderId, plan_code AS planCode, amount, vbank_name AS bankName,
            vbank_account AS accountNumber, vbank_holder AS accountHolder, vbank_expires_at AS expiresAt,
            status, failure_code AS failureCode, created_at AS createdAt
       FROM stamp_payment_orders
      WHERE user_id = ? AND stamp_type = ?
        AND (status = 'WAITING' OR (status = 'FAILED' AND pay_type IS NOT NULL AND failure_code IN (?)))
      ORDER BY id DESC
      LIMIT ?`,
    [userId, normalizeStampType(stampType), Object.keys(UNPAID_CANCEL_REASONS), limit]
  );
  return rows.map(({ planCode, failureCode, ...row }) => {
    const plan = getStampPurchasePlan(planCode);
    return {
      ...row,
      amount: Number(row.amount),
      planName: plan ? `${plan.name} (${plan.composition})` : planCode,
      cancelReason: UNPAID_CANCEL_REASONS[failureCode] || '',
      isExpired: failureCode === 'UNPAID_EXPIRED'
    };
  });
}

async function getUserStampBalance(userId, stampType = STAMP_TYPES.MEMBER) {
  const pool = getPool();
  const normalizedType = normalizeStampType(stampType);
  const [rows] = await pool.query(
    `SELECT COALESCE(SUM(amount), 0) AS totalStamps
     FROM stamp_histories
     WHERE user_id = ?
       AND stamp_type = ?`,
    [userId, normalizedType]
  );

  return Math.max(0, Number(rows[0]?.totalStamps || 0));
}

async function getUserStampHistories(userId, options = {}) {
  const pool = getPool();
  const stampType = normalizeStampType(options.stampType);
  const limit = Math.max(1, Math.min(50, Number(options.limit) || 20));
  const page = Math.max(1, Number(options.page) || 1);
  const offset = (page - 1) * limit;

  const [countRows] = await pool.query(
    `SELECT COUNT(*) AS totalCount
     FROM stamp_histories
     WHERE user_id = ?
       AND stamp_type = ?`,
    [userId, stampType]
  );
  const totalCount = Number(countRows[0]?.totalCount || 0);

  const [rows] = await pool.query(
    `SELECT
       id,
       stamp_type AS stampType,
       action_type AS actionType,
       amount,
       reason,
       source_label AS sourceLabel,
       created_at AS createdAt
     FROM stamp_histories
     WHERE user_id = ?
       AND stamp_type = ?
     ORDER BY created_at DESC, id DESC
     LIMIT ? OFFSET ?`,
    [userId, stampType, limit, offset]
  );

  const histories = rows.map((row) => ({
    id: Number(row.id),
    stampType: row.stampType,
    actionType: row.actionType,
    actionLabel: STAMP_ACTION_LABELS[row.actionType] || row.actionType,
    amount: Number(row.amount || 0),
    reason: row.reason || '',
    sourceLabel: row.sourceLabel || '',
    createdAt: row.createdAt
  }));

  return {
    histories,
    pagination: {
      page,
      limit,
      totalCount,
      totalPages: Math.max(1, Math.ceil(totalCount / limit))
    }
  };
}


async function getUserStampPaymentHistories(userId, options = {}) {
  const pool = getPool();
  const stampType = normalizeStampType(options.stampType);
  const limit = Math.max(1, Math.min(50, Number(options.limit) || 20));
  const [rows] = await pool.query(
    `SELECT
       id,
       stamp_type AS stampType,
       action_type AS actionType,
       amount,
       reason,
       source_label AS sourceLabel,
       created_at AS createdAt
     FROM stamp_histories
     WHERE user_id = ?
       AND stamp_type = ?
       AND action_type IN ('STAMP_PURCHASE', 'STAMP_PURCHASE_CANCEL')
     ORDER BY created_at DESC, id DESC
     LIMIT ?`,
    [userId, stampType, limit]
  );

  return rows.map((row) => ({
    id: Number(row.id),
    stampType: row.stampType,
    actionType: row.actionType,
    actionLabel: STAMP_ACTION_LABELS[row.actionType] || row.actionType,
    amount: Number(row.amount || 0),
    reason: row.reason || '',
    sourceLabel: row.sourceLabel || '',
    createdAt: row.createdAt,
    status: row.actionType === 'STAMP_PURCHASE_CANCEL' || Number(row.amount || 0) < 0 ? '결제취소' : '결제완료'
  }));
}

async function adjustUserStampsByAdmin(userId, {
  stampType = STAMP_TYPES.MEMBER,
  amount,
  reason,
  actionType,
  adminUserId
} = {}) {
  const pool = getPool();
  const normalizedType = normalizeStampType(stampType);
  const normalizedAmount = Number(amount);
  const normalizedActionType = String(actionType || '').trim().toUpperCase();
  const connection = await pool.getConnection();

  try {
    await connection.beginTransaction();
    await connection.query('SELECT id FROM users WHERE id = ? FOR UPDATE', [userId]);

    const [balanceRows] = await connection.query(
      `SELECT COALESCE(SUM(amount), 0) AS balance
         FROM stamp_histories
        WHERE user_id = ? AND stamp_type = ?`,
      [userId, normalizedType]
    );
    const currentBalance = Math.max(0, Number(balanceRows[0]?.balance || 0));

    if (normalizedActionType === 'ADMIN_ADJUST_DEDUCT' && normalizedAmount > currentBalance) {
      const error = new Error(`보유 스탬프(${currentBalance}개)보다 많이 차감할 수 없습니다.`);
      error.status = 400;
      throw error;
    }

    const signedAmount = normalizedActionType === 'ADMIN_ADJUST_ADD' ? normalizedAmount : -normalizedAmount;
    await connection.query(
      `INSERT INTO stamp_histories (user_id, stamp_type, action_type, amount, reason, source_label)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [userId, normalizedType, normalizedActionType, signedAmount, reason, `ADMIN:${adminUserId}`]
    );
    await connection.commit();
    return currentBalance + signedAmount;
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}

module.exports = {
  STAMP_TYPES,
  STAMP_PURCHASE_PLANS,
  STAMP_ACTION_LABELS,
  getStampPurchasePlan,
  createStampPurchase,
  createStampPaymentOrder,
  getStampPaymentOrder,
  attachStampPaymentRequest,
  markStampPaymentOrderFailed,
  applyStampPaymentNotification,
  getUserStampBalance,
  getUserUnpaidStampPayments,
  listExpiredWaitingStampPayments,
  closeUnpaidStampPayment,
  getUserStampHistories,
  getUserStampPaymentHistories,
  adjustUserStampsByAdmin
};

/**
 * 파일 역할: userModel 도메인 데이터의 DB 조회/저장 쿼리를 담당하는 모델 파일.
 */
const { getPool } = require('../config/database');
const {
  KOREA_CURRENT_DATE_SQL,
  KOREA_CURRENT_DAY_START_UTC_SQL,
  KOREA_NEXT_DAY_START_UTC_SQL
} = require('../utils/koreaTimeSql');
const { getLoginRestrictionState, LOGIN_STATUS } = require('../utils/loginRestriction');
const { hashPassword } = require('../utils/passwordHasher');
const { resolvePieceChatLifecycle } = require('../utils/pieceChatLifecycle');

async function createUser({
  loginId,
  password,
  nickname,
  name = null,
  birthDate = null,
  genderDigit = null,
  role = 'MEMBER',
  memberType = 'MEMBER',
  phone = null,
  termsConsent = false,
  privacyConsent = false,
  marketingConsent = false,
  smsConsent = false,
  identityCiHash = null,
  identityDiHash = null,
  phoneHash = null,
  isAdultVerified = false,
  adultVerifiedAt = null,
  lastIdentityVerifiedAt = null
}) {
  const pool = getPool();
  const [result] = await pool.query(
    `INSERT INTO users
      (login_id, password, nickname, name, birth_date, gender_digit, role, member_type, phone, terms_consent, privacy_consent, marketing_consent, sms_consent, identity_ci_hash, identity_di_hash, phone_hash, is_adult_verified, adult_verified_at, last_identity_verified_at, total_points)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [loginId, password, nickname, name, birthDate, genderDigit, role, memberType, phone, termsConsent ? 1 : 0, privacyConsent ? 1 : 0, marketingConsent ? 1 : 0, smsConsent ? 1 : 0, identityCiHash, identityDiHash, phoneHash, isAdultVerified ? 1 : 0, adultVerifiedAt, lastIdentityVerifiedAt, 0]
  );
  return result.insertId;
}

const USER_WITH_ACTIVE_BUSINESS_AD_SELECT = `SELECT u.*,
    (
      SELECT ba.plan_type
        FROM business_ads ba
       WHERE ba.owner_user_id = u.id
         AND ba.registration_status = 'REGISTERED'
         AND ba.activated_until IS NOT NULL
         AND ba.activated_until > NOW()
       ORDER BY CASE ba.plan_type WHEN 'PREMIUM' THEN 0 WHEN 'PLUS' THEN 1 ELSE 2 END, ba.display_order ASC, ba.id DESC
       LIMIT 1
    ) AS active_business_ad_plan,
    EXISTS (
      SELECT 1
        FROM business_ads ba
       WHERE ba.owner_user_id = u.id
         AND ba.registration_status = 'REGISTERED'
         AND ba.activated_until IS NOT NULL
         AND ba.activated_until > NOW()
       LIMIT 1
    ) AS has_active_business_ad,
    (
      SELECT COALESCE(SUM(
        CASE sh.action_type
          WHEN 'BUSINESS_AD_PREMIUM' THEN 1
          WHEN 'BUSINESS_AD_PLUS' THEN 2
          WHEN 'BUSINESS_AD_BASIC' THEN 3
          ELSE 0
        END * ABS(sh.amount)
      ), 0)
        FROM stamp_histories sh
       WHERE sh.user_id = u.id
         AND sh.stamp_type = 'BUSINESS'
         AND sh.amount < 0
         AND sh.action_type IN ('BUSINESS_AD_PREMIUM','BUSINESS_AD_PLUS','BUSINESS_AD_BASIC')
    ) AS cumulative_business_ad_days
   FROM users u`;

async function findByLoginId(loginId) {
  const pool = getPool();
  const [rows] = await pool.query(`${USER_WITH_ACTIVE_BUSINESS_AD_SELECT} WHERE u.login_id = ?`, [loginId]);
  return ensureResolvedLoginRestriction(rows[0] || null);
}

async function findById(id) {
  const pool = getPool();
  const [rows] = await pool.query(`${USER_WITH_ACTIVE_BUSINESS_AD_SELECT} WHERE u.id = ?`, [id]);
  return ensureResolvedLoginRestriction(rows[0] || null);
}

async function recordUserLoginHistory(userId, { ipAddress, userAgent }) {
  const pool = getPool();
  await pool.query(
    `INSERT INTO user_login_histories (user_id, ip_address, user_agent)
     VALUES (?, ?, ?)`,
    [userId, String(ipAddress || 'unknown').slice(0, 255), userAgent ? String(userAgent).slice(0, 500) : null]
  );
}

async function getUserLoginHistories(userId, { limit = 10 } = {}) {
  const pool = getPool();
  const safeLimit = Math.max(1, Math.min(1000, Number(limit) || 10));
  const [rows] = await pool.query(
    `SELECT id, ip_address AS ipAddress, user_agent AS userAgent, created_at AS createdAt
     FROM user_login_histories
     WHERE user_id = ?
     ORDER BY created_at DESC, id DESC
     LIMIT ?`,
    [userId, safeLimit]
  );
  return rows;
}


async function clearExpiredLoginRestriction(userId) {
  const pool = getPool();
  await pool.query(
    `UPDATE users
     SET account_status = ?,
         login_restricted_until = NULL,
         is_login_restriction_permanent = 0
     WHERE id = ?`,
    [LOGIN_STATUS.ACTIVE, userId]
  );
}

async function ensureResolvedLoginRestriction(user) {
  if (!user) return null;

  const state = getLoginRestrictionState(user);
  if (!state.isExpired) return user;

  await clearExpiredLoginRestriction(user.id);
  return findById(user.id);
}

async function getUserActivityStats(userId) {
  const pool = getPool();
  const [rows] = await pool.query(
    `SELECT
        (SELECT COUNT(*) FROM posts p WHERE p.user_id = ? AND p.is_deleted = 0 AND p.is_hidden = 0) AS postCount,
        (SELECT COUNT(*)
           FROM comments c
           INNER JOIN posts cp ON cp.id = c.post_id
          WHERE c.user_id = ? AND c.is_deleted = 0 AND c.is_hidden = 0
            AND cp.is_deleted = 0 AND cp.is_hidden = 0) AS commentCount,
        (SELECT COUNT(*) FROM point_histories ph WHERE ph.user_id = ? AND ph.action_type = 'LOGIN_DAILY') AS attendanceCount,
        (SELECT COUNT(*) FROM posts p2 WHERE p2.user_id = ? AND p2.board_type = 'REVIEW' AND p2.is_deleted = 0) AS reviewCount,
        (SELECT COUNT(*) FROM post_likes pl WHERE pl.user_id = ?) AS recommendCount`,
    [userId, userId, userId, userId, userId]
  );
  return rows[0] || {};
}

async function getUserCumulativeBusinessAdDays(userId) {
  const pool = getPool();
  const [rows] = await pool.query(
    `SELECT COALESCE(SUM(
        CASE action_type
          WHEN 'BUSINESS_AD_PREMIUM' THEN 1
          WHEN 'BUSINESS_AD_PLUS' THEN 2
          WHEN 'BUSINESS_AD_BASIC' THEN 3
          ELSE 0
        END * ABS(amount)
      ), 0) AS totalAdDays
       FROM stamp_histories
      WHERE user_id = ?
        AND stamp_type = 'BUSINESS'
        AND amount < 0
        AND action_type IN ('BUSINESS_AD_PREMIUM','BUSINESS_AD_PLUS','BUSINESS_AD_BASIC')`,
    [userId]
  );

  return Number(rows[0]?.totalAdDays || 0);
}


async function getUserDailyActivityStats(userId) {
  const pool = getPool();
  const [rows] = await pool.query(
    `SELECT
        (SELECT COUNT(*)
           FROM posts p
          WHERE p.user_id = ?
            AND p.is_deleted = 0
            AND p.created_at >= ${KOREA_CURRENT_DAY_START_UTC_SQL}
            AND p.created_at < ${KOREA_NEXT_DAY_START_UTC_SQL}) AS todayPostCount,
        (SELECT COUNT(*)
           FROM comments c
          WHERE c.user_id = ?
            AND c.is_deleted = 0
            AND c.created_at >= ${KOREA_CURRENT_DAY_START_UTC_SQL}
            AND c.created_at < ${KOREA_NEXT_DAY_START_UTC_SQL}) AS todayCommentCount`,
    [userId, userId]
  );

  return rows[0] || {};
}

async function getUserPointHistories(userId, { limit = 20, page = 1 } = {}) {
  const pool = getPool();
  const safeLimit = Math.max(1, Math.min(1000, Number(limit) || 20));
  const safePage = Math.max(1, Number(page) || 1);
  const offset = (safePage - 1) * safeLimit;

  const [countRows] = await pool.query(
    'SELECT COUNT(*) AS totalCount FROM point_histories WHERE user_id = ?',
    [userId]
  );
  const totalCount = Number(countRows[0]?.totalCount || 0);

  const [rows] = await pool.query(
    `SELECT id, action_type AS actionType, points, reason, created_at AS createdAt
     FROM point_histories
     WHERE user_id = ?
     ORDER BY created_at DESC, id DESC
     LIMIT ? OFFSET ?`,
    [userId, safeLimit, offset]
  );

  return {
    histories: rows,
    pagination: {
      page: safePage,
      limit: safeLimit,
      totalCount,
      totalPages: Math.max(1, Math.ceil(totalCount / safeLimit))
    }
  };
}

async function getUserActivityDetails(userId, {
  limit = 20,
  authorMemberType = '',
  filterLikedPostsByDate = false,
  likedSince = null
} = {}) {
  const pool = getPool();
  const safeLimit = Math.max(1, Math.min(1000, Number(limit) || 20));
  const normalizedAuthorMemberType = String(authorMemberType || '').trim().toUpperCase();
  const postAuthorFilter = normalizedAuthorMemberType === 'BUSINESS'
    ? "AND (p.author_role_snapshot = 'BUSINESS' OR p.author_member_type_snapshot = 'BUSINESS')"
    : '';
  const commentAuthorFilter = normalizedAuthorMemberType === 'BUSINESS'
    ? "AND (c.author_role_snapshot = 'BUSINESS' OR c.author_member_type_snapshot = 'BUSINESS')"
    : '';
  const likedPostTimeFilter = filterLikedPostsByDate ? 'AND pl.created_at >= ?' : '';

  const [posts] = await pool.query(
    `SELECT p.id, p.title, p.content, p.board_type AS boardType, p.created_at AS createdAt, p.view_count AS viewCount, p.view_count AS view_count,
            (SELECT COUNT(*) FROM comments c WHERE c.post_id = p.id AND c.is_deleted = 0 AND c.is_hidden = 0) AS commentCount,
            (SELECT COUNT(DISTINCT pl.user_id) FROM post_likes pl WHERE pl.post_id = p.id) AS likeCount
     FROM posts p
     WHERE p.user_id = ? AND p.is_deleted = 0 AND p.is_hidden = 0
       AND UPPER(COALESCE(p.board_type, '')) <> 'ANON'
       ${postAuthorFilter}
     ORDER BY p.created_at DESC, p.id DESC
     LIMIT ?`,
    [userId, safeLimit]
  );

  const [comments] = await pool.query(
    `SELECT c.id, c.post_id AS postId, c.content, c.created_at AS createdAt,
            p.title AS postTitle,
            p.board_type AS postBoardType
     FROM comments c
     INNER JOIN posts p ON p.id = c.post_id
     WHERE c.user_id = ? AND c.is_deleted = 0 AND c.is_hidden = 0
       AND p.is_deleted = 0 AND p.is_hidden = 0
       AND UPPER(COALESCE(p.board_type, '')) <> 'ANON'
       ${commentAuthorFilter}
     ORDER BY c.created_at DESC, c.id DESC
     LIMIT ?`,
    [userId, safeLimit]
  );

  const [likedPosts] = await pool.query(
    `SELECT p.id, p.title, p.content, p.board_type AS boardType, p.created_at AS createdAt, p.view_count AS viewCount, p.view_count AS view_count,
            pl.created_at AS likedAt,
            (SELECT COUNT(*) FROM comments c WHERE c.post_id = p.id AND c.is_deleted = 0 AND c.is_hidden = 0) AS commentCount,
            (SELECT COUNT(DISTINCT pl2.user_id) FROM post_likes pl2 WHERE pl2.post_id = p.id) AS likeCount
     FROM post_likes pl
     INNER JOIN posts p ON p.id = pl.post_id
     WHERE pl.user_id = ? AND p.is_deleted = 0 AND p.is_hidden = 0
       AND UPPER(COALESCE(p.board_type, '')) <> 'ANON'
       ${likedPostTimeFilter}
     ORDER BY pl.created_at DESC, p.id DESC
     LIMIT ?`,
    filterLikedPostsByDate ? [userId, likedSince, safeLimit] : [userId, safeLimit]
  );

  const [participatedPieces] = await pool.query(
    `SELECT p.id, p.title, p.content, p.board_type AS boardType, p.created_at AS createdAt,
            p.view_count AS viewCount, p.view_count AS view_count,
            COALESCE(pp.created_at, p.created_at) AS joinedAt, pp.attended_at AS attendedAt,
            p.user_id AS leaderId, p.piece_closed_at AS pieceClosedAt,
            (SELECT COUNT(*) FROM comments c WHERE c.post_id = p.id AND c.is_deleted = 0 AND c.is_hidden = 0) AS commentCount,
            (SELECT COUNT(DISTINCT pl.user_id) FROM post_likes pl WHERE pl.post_id = p.id) AS likeCount,
            (1 + (SELECT COUNT(DISTINCT pp2.user_id) FROM piece_participants pp2 WHERE pp2.post_id = p.id AND pp2.user_id <> p.user_id AND pp2.removed_at IS NULL)) AS participantCount
     FROM posts p
     LEFT JOIN piece_participants pp ON pp.post_id = p.id AND pp.user_id = ? AND pp.removed_at IS NULL
     WHERE p.is_deleted = 0 AND p.is_hidden = 0
       AND UPPER(p.board_type) = 'PIECE'
       AND (p.user_id = ? OR pp.user_id IS NOT NULL)
     ORDER BY COALESCE(pp.created_at, p.created_at) DESC, p.id DESC
     LIMIT ?`,
    [userId, userId, safeLimit]
  );

  participatedPieces.forEach((post) => {
    const lifecycle = resolvePieceChatLifecycle(post, new Date(), Math.max(0, Number(post.participantCount || 1) - 1));
    const hasStarted = lifecycle.startsAt && new Date(lifecycle.startsAt) <= new Date();
    if (lifecycle.isCancelled) post.attendedAt = null;
    else if (Number(post.leaderId) === Number(userId) && hasStarted) post.attendedAt = lifecycle.startsAt;
  });

  return { posts, comments, likedPosts, participatedPieces };
}


async function getUserNotifications(userId, { limit = 50 } = {}) {
  const pool = getPool();
  const safeLimit = Math.max(1, Math.min(100, Number(limit) || 50));

  const [rows] = await pool.query(
    `SELECT *
     FROM (
       SELECT
         CONCAT('post-comment-', c.id) AS notificationKey,
         'post_comment' AS type,
         c.id AS sourceId,
         c.post_id AS postId,
         p.title AS postTitle,
         NULL AS inquiryId,
         c.parent_id AS parentId,
         c.content AS content,
         c.created_at AS createdAt,
         CASE
           WHEN p.board_type = 'ANON'
             AND COALESCE(c.author_member_type_snapshot, u.member_type, 'MEMBER') <> 'BUSINESS'
             AND UPPER(COALESCE(c.author_role_snapshot, u.role, 'MEMBER')) <> 'ADMIN' THEN '익명'
           ELSE COALESCE(c.author_nickname_snapshot, u.nickname, '익명')
         END AS actorNickname,
         CONCAT('내 게시글 "', p.title, '"에 새로운 댓글이 달렸습니다.') AS message
       FROM comments c
       INNER JOIN posts p ON p.id = c.post_id
       LEFT JOIN users u ON u.id = c.user_id
       WHERE p.user_id = ?
         AND c.user_id <> ?
         AND c.parent_id IS NULL
         AND c.is_deleted = 0
         AND c.is_hidden = 0
         AND p.is_deleted = 0
         AND p.is_hidden = 0

       UNION ALL

       SELECT
         CONCAT('comment-reply-', c.id) AS notificationKey,
         'comment_reply' AS type,
         c.id AS sourceId,
         c.post_id AS postId,
         p.title AS postTitle,
         NULL AS inquiryId,
         c.parent_id AS parentId,
         c.content AS content,
         c.created_at AS createdAt,
         CASE
           WHEN p.board_type = 'ANON'
             AND COALESCE(c.author_member_type_snapshot, u.member_type, 'MEMBER') <> 'BUSINESS'
             AND UPPER(COALESCE(c.author_role_snapshot, u.role, 'MEMBER')) <> 'ADMIN' THEN '익명'
           ELSE COALESCE(c.author_nickname_snapshot, u.nickname, '익명')
         END AS actorNickname,
         CONCAT('내 댓글에 새로운 대댓글이 달렸습니다.') AS message
       FROM comments c
       INNER JOIN comments parent ON parent.id = c.parent_id
       INNER JOIN posts p ON p.id = c.post_id
       LEFT JOIN users u ON u.id = c.user_id
       WHERE parent.user_id = ?
         AND c.user_id <> ?
         AND c.is_deleted = 0
         AND c.is_hidden = 0
         AND parent.is_deleted = 0
         AND p.is_deleted = 0
         AND p.is_hidden = 0

       UNION ALL

       SELECT
         CONCAT('comment-mention-', c.id) AS notificationKey,
         'comment_mention' AS type,
         c.id AS sourceId,
         c.post_id AS postId,
         p.title AS postTitle,
         NULL AS inquiryId,
         c.parent_id AS parentId,
         c.content AS content,
         cm.created_at AS createdAt,
         CASE
           WHEN p.board_type = 'ANON'
             AND COALESCE(c.author_member_type_snapshot, u.member_type, 'MEMBER') <> 'BUSINESS'
             AND UPPER(COALESCE(c.author_role_snapshot, u.role, 'MEMBER')) <> 'ADMIN' THEN '익명'
           ELSE COALESCE(c.author_nickname_snapshot, u.nickname, '익명')
         END AS actorNickname,
         CONCAT('"', p.title, '" 게시글 댓글에서 회원님을 언급했습니다.') AS message
       FROM comment_mentions cm
       INNER JOIN comments c ON c.id = cm.comment_id
       INNER JOIN posts p ON p.id = c.post_id
       LEFT JOIN comments parent ON parent.id = c.parent_id
       LEFT JOIN users u ON u.id = c.user_id
       WHERE cm.mentioned_user_id = ?
         AND (c.user_id IS NULL OR c.user_id <> cm.mentioned_user_id)
         AND c.is_deleted = 0
         AND c.is_hidden = 0
         AND c.is_secret = 0
         AND p.is_deleted = 0
         AND p.is_hidden = 0
         AND NOT (c.parent_id IS NULL AND p.user_id <=> cm.mentioned_user_id)
         AND NOT (c.parent_id IS NOT NULL AND parent.user_id <=> cm.mentioned_user_id AND parent.is_deleted = 0)

       UNION ALL

       SELECT
         CONCAT('piece-join-', pp.post_id, '-', pp.user_id) AS notificationKey,
         'piece_join' AS type,
         pp.user_id AS sourceId,
         pp.post_id AS postId,
         p.title AS postTitle,
         NULL AS inquiryId,
         NULL AS parentId,
         NULL AS content,
         pp.created_at AS createdAt,
         COALESCE(u.nickname, '회원') AS actorNickname,
         CONCAT('내 조각글 "', p.title, '"에 @', COALESCE(u.nickname, '회원'), '님이 참여했습니다.') AS message
       FROM piece_participants pp
       INNER JOIN posts p ON p.id = pp.post_id
       LEFT JOIN users u ON u.id = pp.user_id
       WHERE p.user_id = ?
         AND pp.user_id <> ?
         AND pp.removed_at IS NULL
         AND UPPER(COALESCE(p.board_type, '')) = 'PIECE'
         AND p.is_deleted = 0
         AND p.is_hidden = 0

       UNION ALL

       SELECT
         CONCAT('piece-chat-message-', pcm.id) AS notificationKey,
         'piece_chat_message' AS type,
         pcm.id AS sourceId,
         pcm.post_id AS postId,
         p.title AS postTitle,
         NULL AS inquiryId,
         NULL AS parentId,
         pcm.content AS content,
         pcm.created_at AS createdAt,
         COALESCE(NULLIF(sender.nickname, ''), '회원') AS actorNickname,
         CONCAT('"', p.title, '" 조각 채팅방에 새 메시지가 도착했습니다.') AS message
       FROM piece_chat_messages pcm
       INNER JOIN posts p ON p.id = pcm.post_id
       LEFT JOIN users sender ON sender.id = pcm.user_id
       LEFT JOIN piece_chat_reads pcr ON pcr.post_id = pcm.post_id AND pcr.user_id = ?
       WHERE pcm.user_id <> ?
         AND pcm.message_type = 'CHAT'
         AND pcm.is_hidden = 0
         AND pcm.id > COALESCE(pcr.last_read_message_id, 0)
         AND UPPER(COALESCE(p.board_type, '')) = 'PIECE'
         AND p.is_deleted = 0
         AND p.is_hidden = 0
         AND (
           p.user_id = ?
           OR EXISTS (
             SELECT 1
             FROM piece_participants viewer_participation
             WHERE viewer_participation.post_id = pcm.post_id
               AND viewer_participation.user_id = ?
               AND viewer_participation.removed_at IS NULL
               AND pcm.created_at >= viewer_participation.created_at
           )
         )

       UNION ALL

       SELECT
         CONCAT('piece-created-for-ad-', p.id, '-', ba.id) AS notificationKey,
         'piece_created_for_ad' AS type,
         p.id AS sourceId,
         p.id AS postId,
         p.title AS postTitle,
         NULL AS inquiryId,
         NULL AS parentId,
         NULL AS content,
         p.created_at AS createdAt,
         COALESCE(p.author_nickname_snapshot, author.nickname, '회원') AS actorNickname,
         CONCAT('내 광고 "', COALESCE(NULLIF(ba.title, ''), NULLIF(ba.business_name, ''), '광고'), '"에 새 조각 "', p.title, '"이 생성되었습니다.') AS message
       FROM posts p
       INNER JOIN business_ads ba
         ON p.content REGEXP CONCAT('/business-info/[^[:space:]]*-', ba.id, '([[:space:]]|$)')
       LEFT JOIN users author ON author.id = p.user_id
       WHERE ba.owner_user_id = ?
         AND p.user_id <> ?
         AND UPPER(COALESCE(p.board_type, '')) = 'PIECE'
         AND p.is_deleted = 0
         AND p.is_hidden = 0

       UNION ALL

       SELECT
         CONCAT('stamp-event-request-', ser.id) AS notificationKey,
         'stamp_event_request' AS type,
         ser.id AS sourceId,
         NULL AS postId,
         NULL AS postTitle,
         NULL AS inquiryId,
         NULL AS parentId,
         COALESCE(NULLIF(ba.business_name, ''), NULLIF(ba.title, ''), '내 광고') AS content,
         ser.created_at AS createdAt,
         COALESCE(NULLIF(applicant.nickname, ''), NULLIF(applicant.login_id, ''), '회원') AS actorNickname,
         CONCAT(
           COALESCE(NULLIF(applicant.nickname, ''), NULLIF(applicant.login_id, ''), '회원'),
           '님이 ',
           CASE WHEN ser.request_type = 'VISIT_VERIFICATION' THEN '방문인증' ELSE '스탬프사용' END,
           '을 신청했습니다.'
         ) AS message
       FROM stamp_event_requests ser
       INNER JOIN business_ads ba ON ba.id = ser.business_ad_id
       LEFT JOIN users applicant ON applicant.id = ser.applicant_user_id
       WHERE ser.owner_user_id = ?
     ) notifications
     ORDER BY createdAt DESC, sourceId DESC
     LIMIT ?`,
    [userId, userId, userId, userId, userId, userId, userId, userId, userId, userId, userId, userId, userId, userId, safeLimit]
  );

  return rows.map((row) => ({
    notificationKey: row.notificationKey,
    type: row.type,
    sourceId: Number(row.sourceId),
    postId: Number(row.postId),
    inquiryId: row.inquiryId ? Number(row.inquiryId) : null,
    parentId: row.parentId ? Number(row.parentId) : null,
    postTitle: row.postTitle,
    content: row.content,
    actorNickname: row.actorNickname,
    message: row.message,
    createdAt: row.createdAt
  }));
}


async function getUserNotificationReadMap(userId, notificationKeys = []) {
  const uniqueKeys = [...new Set((Array.isArray(notificationKeys) ? notificationKeys : [])
    .map((key) => String(key || '').trim())
    .filter(Boolean))];

  if (!uniqueKeys.length) {
    return {};
  }

  const pool = getPool();
  const placeholders = uniqueKeys.map(() => '?').join(', ');
  const [rows] = await pool.query(
    `SELECT notification_key AS notificationKey, read_at AS readAt
     FROM user_notification_reads
     WHERE user_id = ?
       AND notification_key IN (${placeholders})`,
    [userId, ...uniqueKeys]
  );

  return rows.reduce((acc, row) => {
    acc[row.notificationKey] = row.readAt;
    return acc;
  }, {});
}

async function markNotificationsAsRead(userId, notificationKeys = []) {
  const uniqueKeys = [...new Set((Array.isArray(notificationKeys) ? notificationKeys : [])
    .map((key) => String(key || '').trim())
    .filter(Boolean))];

  if (!uniqueKeys.length) {
    return 0;
  }

  const pool = getPool();
  const values = uniqueKeys.map((key) => [userId, key]);
  await pool.query(
    `INSERT INTO user_notification_reads (user_id, notification_key)
     VALUES ?
     ON DUPLICATE KEY UPDATE read_at = CURRENT_TIMESTAMP`,
    [values]
  );

  return uniqueKeys.length;
}

async function getUserReadPostIdSet(userId, options = {}) {
  const safeLimit = Math.max(1, Math.min(1000, Number(options.limit) || 500));
  const pool = getPool();
  const [rows] = await pool.query(
    `SELECT post_id AS postId
     FROM user_post_reads
     WHERE user_id = ?
     ORDER BY read_at DESC
     LIMIT ?`,
    [userId, safeLimit]
  );

  return rows
    .map((row) => Number(row.postId))
    .filter((postId) => Number.isInteger(postId) && postId > 0);
}

async function markPostsAsRead(userId, postIds = []) {
  const uniquePostIds = [...new Set((Array.isArray(postIds) ? postIds : [])
    .map((postId) => Number(postId))
    .filter((postId) => Number.isInteger(postId) && postId > 0))];

  if (!uniquePostIds.length) {
    return 0;
  }

  const pool = getPool();
  const values = uniquePostIds.map((postId) => [userId, postId]);
  await pool.query(
    `INSERT INTO user_post_reads (user_id, post_id)
     VALUES ?
     ON DUPLICATE KEY UPDATE read_at = CURRENT_TIMESTAMP`,
    [values]
  );

  return uniquePostIds.length;
}

async function findByNickname(nickname) {
  const pool = getPool();
  const [rows] = await pool.query('SELECT id FROM users WHERE nickname = ?', [nickname]);
  return rows[0] || null;
}

async function findPublicProfileByNickname(nickname, { includeAllActivity = false } = {}) {
  const pool = getPool();
  const businessActivityCountFilter = includeAllActivity
    ? ''
    : `AND ((COALESCE(u.role, 'MEMBER') <> 'BUSINESS' AND COALESCE(u.member_type, 'MEMBER') <> 'BUSINESS')
      OR __ALIAS__.author_role_snapshot = 'BUSINESS' OR __ALIAS__.author_member_type_snapshot = 'BUSINESS')`;
  const [rows] = await pool.query(
    `SELECT u.id, u.nickname, u.profile_image_url AS profileImageUrl, u.total_points AS totalPoints,
            u.role, u.member_type AS memberType,
            u.profile_introduction AS profileIntroduction,
            u.profile_introduction AS profile_introduction,
            u.created_at AS joinedAt,
            (SELECT bp.approved_at FROM business_profiles bp WHERE bp.user_id = u.id LIMIT 1) AS businessConvertedAt,
            (SELECT COUNT(*) FROM posts p WHERE p.user_id = u.id AND p.is_deleted = 0 AND p.is_hidden = 0
                ${businessActivityCountFilter.replaceAll('__ALIAS__', 'p')}) AS postCount,
            (SELECT COUNT(*)
               FROM comments c
               INNER JOIN posts cp ON cp.id = c.post_id
              WHERE c.user_id = u.id AND c.is_deleted = 0 AND c.is_hidden = 0
                AND cp.is_deleted = 0 AND cp.is_hidden = 0
                ${businessActivityCountFilter.replaceAll('__ALIAS__', 'c')}) AS commentCount,
            (SELECT COUNT(*) FROM posts p2 WHERE p2.user_id = u.id AND p2.board_type = 'REVIEW' AND p2.is_deleted = 0 AND p2.is_hidden = 0
                ${businessActivityCountFilter.replaceAll('__ALIAS__', 'p2')}) AS reviewCount
       FROM users u
      WHERE u.nickname = ?
      LIMIT 1`,
    [nickname]
  );
  return rows[0] || null;
}

async function findByNicknameExceptUser(nickname, userId) {
  const pool = getPool();
  const [rows] = await pool.query('SELECT id FROM users WHERE nickname = ? AND id <> ?', [nickname, userId]);
  return rows[0] || null;
}


function isBusinessAccount(row) {
  const role = String(row?.role || '').toUpperCase();
  const memberType = String(row?.member_type || row?.memberType || '').toUpperCase();
  return role === 'BUSINESS' || memberType === 'BUSINESS';
}

async function updateBusinessAuthorNicknameSnapshots(userId, nickname, connection = null) {
  const db = connection || getPool();
  const normalizedNickname = String(nickname || '').trim() || null;
  const [postResult] = await db.query(
    `UPDATE posts
        SET author_nickname_snapshot = ?
      WHERE user_id = ?
        AND author_nickname_snapshot IS NOT NULL
        AND (author_role_snapshot = 'BUSINESS' OR author_member_type_snapshot = 'BUSINESS')`,
    [normalizedNickname, userId]
  );
  const [commentResult] = await db.query(
    `UPDATE comments
        SET author_nickname_snapshot = ?
      WHERE user_id = ?
        AND author_nickname_snapshot IS NOT NULL
        AND (author_role_snapshot = 'BUSINESS' OR author_member_type_snapshot = 'BUSINESS')`,
    [normalizedNickname, userId]
  );

  return {
    posts: Number(postResult.affectedRows || 0),
    comments: Number(commentResult.affectedRows || 0)
  };
}

async function updateUserProfile(userId, payload) {
  const pool = getPool();
  const fields = [];
  const values = [];
  const hasNicknameUpdate = Object.prototype.hasOwnProperty.call(payload, 'nickname');

  if (Object.prototype.hasOwnProperty.call(payload, 'password')) {
    fields.push('password = ?');
    values.push(payload.password);
  }

  if (hasNicknameUpdate) {
    fields.push('nickname = ?');
    values.push(payload.nickname);
    fields.push('last_nickname_changed_at = NOW()');
  }

  if (Object.prototype.hasOwnProperty.call(payload, 'phone')) {
    fields.push('phone = ?');
    values.push(payload.phone || null);
  }

  if (Object.prototype.hasOwnProperty.call(payload, 'sms_consent')) {
    fields.push('sms_consent = ?');
    values.push(payload.sms_consent ? 1 : 0);
  }

  if (Object.prototype.hasOwnProperty.call(payload, 'profile_image_url')) {
    fields.push('profile_image_url = ?');
    values.push(payload.profile_image_url || null);
  }

  if (Object.prototype.hasOwnProperty.call(payload, 'profile_introduction')) {
    fields.push('profile_introduction = ?');
    values.push(payload.profile_introduction || null);
  }

  if (!fields.length) return;

  if (!hasNicknameUpdate) {
    values.push(userId);
    await pool.query(`UPDATE users SET ${fields.join(', ')} WHERE id = ?`, values);
    return;
  }

  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    const [rows] = await connection.query(
      'SELECT role, member_type FROM users WHERE id = ? LIMIT 1 FOR UPDATE',
      [userId]
    );
    values.push(userId);
    await connection.query(`UPDATE users SET ${fields.join(', ')} WHERE id = ?`, values);

    if (isBusinessAccount(rows[0])) {
      await updateBusinessAuthorNicknameSnapshots(userId, payload.nickname, connection);
    }

    await connection.commit();
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}

async function getBusinessProfileByUserId(userId) {
  const pool = getPool();
  const [rows] = await pool.query(
    `SELECT user_id AS userId,
            company_name AS companyName,
            business_registration_number AS businessRegistrationNumber,
            manager_name AS managerName,
            contact_phone AS contactPhone,
            has_ad_permission AS hasAdPermission,
            approval_status AS approvalStatus,
            rejection_reason AS rejectionReason,
            registration_status AS registrationStatus,
            business_info AS businessInfo,
            last_approved_business_info AS lastApprovedBusinessInfo,
            approved_at AS approvedAt,
            created_at AS createdAt,
            updated_at AS updatedAt
       FROM business_profiles
      WHERE user_id = ?`,
    [userId]
  );
  return rows[0] || null;
}

async function upsertBusinessProfileByUserId(userId, payload = {}) {
  const pool = getPool();
  const {
    companyName = null,
    businessRegistrationNumber = null,
    managerName = null,
    contactPhone = null,
    registrationStatus = 'UNREGISTERED',
    businessInfo = null,
    lastApprovedBusinessInfo = undefined,
    approvalStatus = null,
    rejectionReason = null
  } = payload;

  await pool.query(
    `INSERT INTO business_profiles (
      user_id, company_name, business_registration_number, manager_name, contact_phone, registration_status, business_info, last_approved_business_info, approval_status, rejection_reason
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, COALESCE(?, 'PENDING'), ?)
    ON DUPLICATE KEY UPDATE
      company_name = VALUES(company_name),
      business_registration_number = VALUES(business_registration_number),
      manager_name = VALUES(manager_name),
      contact_phone = VALUES(contact_phone),
      registration_status = VALUES(registration_status),
      business_info = VALUES(business_info),
      last_approved_business_info = IF(? IS NULL, last_approved_business_info, VALUES(last_approved_business_info)),
      approval_status = IF(? IS NULL, approval_status, VALUES(approval_status)),
      rejection_reason = IF(? IS NULL, rejection_reason, VALUES(rejection_reason))`,
    [
      userId,
      companyName,
      businessRegistrationNumber,
      managerName,
      contactPhone,
      registrationStatus,
      businessInfo ? JSON.stringify(businessInfo) : null,
      lastApprovedBusinessInfo === undefined ? null : (lastApprovedBusinessInfo ? JSON.stringify(lastApprovedBusinessInfo) : null),
      approvalStatus,
      rejectionReason,
      lastApprovedBusinessInfo === undefined ? null : 'SET',
      approvalStatus,
      approvalStatus
    ]
  );
}

async function updateBusinessProfileReviewByUserId(userId, { approvalStatus = 'PENDING', rejectionReason = '' } = {}) {
  const pool = getPool();
  const normalizedApprovalStatus = String(approvalStatus || 'PENDING').trim().toUpperCase();
  const normalizedRejectionReason = normalizedApprovalStatus === 'REJECTED' ? String(rejectionReason || '').trim().slice(0, 500) : null;

  await pool.query(
    `UPDATE business_profiles
        SET approval_status = ?,
            rejection_reason = ?,
            business_info = CASE
              WHEN ? = 'REJECTED' AND last_approved_business_info IS NOT NULL THEN last_approved_business_info
              ELSE business_info
            END,
            company_name = CASE
              WHEN ? = 'REJECTED' AND last_approved_business_info IS NOT NULL THEN JSON_UNQUOTE(JSON_EXTRACT(last_approved_business_info, '$.businessName'))
              ELSE company_name
            END,
            business_registration_number = CASE
              WHEN ? = 'REJECTED' AND last_approved_business_info IS NOT NULL THEN JSON_UNQUOTE(JSON_EXTRACT(last_approved_business_info, '$.businessNumber'))
              ELSE business_registration_number
            END,
            manager_name = CASE
              WHEN ? = 'REJECTED' AND last_approved_business_info IS NOT NULL THEN JSON_UNQUOTE(JSON_EXTRACT(last_approved_business_info, '$.businessOwner'))
              ELSE manager_name
            END,
            last_approved_business_info = CASE
              WHEN ? = 'APPROVED' THEN business_info
              ELSE last_approved_business_info
            END,
            approved_at = CASE
              WHEN ? = 'APPROVED' AND approved_at IS NULL THEN NOW()
              WHEN ? <> 'APPROVED' THEN NULL
              ELSE approved_at
            END
      WHERE user_id = ?`,
    [
      normalizedApprovalStatus,
      normalizedRejectionReason,
      normalizedApprovalStatus,
      normalizedApprovalStatus,
      normalizedApprovalStatus,
      normalizedApprovalStatus,
      normalizedApprovalStatus,
      normalizedApprovalStatus,
      normalizedApprovalStatus,
      userId
    ]
  );
}

async function withdrawUserById(userId, { reason = '' } = {}) {
  const pool = getPool();
  const connection = await pool.getConnection();

  try {
    await connection.beginTransaction();
    const [rows] = await connection.query(
      `SELECT id, nickname, identity_ci_hash, identity_di_hash, phone_hash,
              DATE_FORMAT(${KOREA_CURRENT_DATE_SQL}, '%Y-%m-%d') AS withdrawal_date
       FROM users
       WHERE id = ?
       LIMIT 1`,
      [userId]
    );
    const user = rows[0];
    if (!user) {
      throw new Error('사용자를 찾을 수 없습니다.');
    }

    const restrictedUntil = new Date(Date.now() + (7 * 24 * 60 * 60 * 1000));
    await connection.query(
      `INSERT INTO signup_restrictions (ci_hash, di_hash, phone_hash, restriction_type, reason, restricted_until)
       VALUES (?, ?, ?, 'REJOIN_WAIT', ?, ?)`,
      [user.identity_ci_hash || null, user.identity_di_hash || null, user.phone_hash || null, reason || null, restrictedUntil]
    );

    const withdrawnNickname = `${user.nickname} (탈퇴 ${user.withdrawal_date})`;
    const withdrawnLoginId = `withdrawn${userId}${Date.now()}`;
    const withdrawnPasswordHash = await hashPassword(`withdrawn:${userId}:${Date.now()}`);
    await connection.query(
      `UPDATE users
       SET nickname = ?,
           last_nickname_changed_at = NOW(),
           login_id = ?,
           password = ?,
           gender_digit = NULL,
           sms_consent = 0,
           marketing_consent = 0,
           privacy_consent = 0,
           terms_consent = 0,
           identity_ci_hash = NULL,
           identity_di_hash = NULL,
           phone_hash = NULL,
           is_adult_verified = 0,
           adult_verified_at = NULL,
           last_identity_verified_at = NULL,
           account_status = 'SUSPENDED',
           login_restricted_until = NULL,
           is_login_restriction_permanent = 1,
           withdrawal_reason = ?
       WHERE id = ?`,
      [withdrawnNickname, withdrawnLoginId, withdrawnPasswordHash, reason, userId]
    );

    await connection.query(
      `UPDATE business_ads
       SET business_name = '',
           manager_name = '',
           manager_contact = '',
           description = NULL,
           registration_status = 'UNREGISTERED'
       WHERE owner_user_id = ?`,
      [userId]
    );

    await connection.query(
      `UPDATE business_profiles
       SET company_name = NULL,
           business_registration_number = NULL,
           manager_name = NULL,
           contact_phone = NULL,
           has_ad_permission = 0,
           approval_status = 'PENDING',
           rejection_reason = NULL,
           registration_status = 'UNREGISTERED',
           business_info = NULL,
           last_approved_business_info = NULL
       WHERE user_id = ?`,
      [userId]
    );

    await connection.query(
      'DELETE FROM user_login_histories WHERE user_id = ? AND created_at < DATE_SUB(NOW(), INTERVAL 3 MONTH)',
      [userId]
    );

    await connection.query(
      'DELETE FROM support_inquiries WHERE user_id = ? AND created_at < DATE_SUB(NOW(), INTERVAL 3 YEAR)',
      [userId]
    );

    await connection.query(
      'DELETE FROM point_histories WHERE user_id = ? AND created_at < DATE_SUB(NOW(), INTERVAL 5 YEAR)',
      [userId]
    );
    await connection.commit();
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}

module.exports = {
  clearExpiredLoginRestriction,
  ensureResolvedLoginRestriction,
  createUser,
  findByLoginId,
  findById,
  findByNickname,
  findPublicProfileByNickname,
  findByNicknameExceptUser,
  updateUserProfile,
  updateBusinessAuthorNicknameSnapshots,
  withdrawUserById,
  getBusinessProfileByUserId,
  upsertBusinessProfileByUserId,
  updateBusinessProfileReviewByUserId,
  recordUserLoginHistory,
  getUserLoginHistories,
  getUserActivityStats,
  getUserCumulativeBusinessAdDays,
  getUserDailyActivityStats,
  getUserPointHistories,
  getUserActivityDetails,
  getUserNotifications,
  getUserNotificationReadMap,
  markNotificationsAsRead,
  getUserReadPostIdSet,
  markPostsAsRead
};

/**
 * 파일 역할: postModel 도메인 데이터의 DB 조회/저장 쿼리를 담당하는 모델 파일.
 */
const { getPool } = require('../config/database');
const { buildCumulativeAdDaysSql } = require('../utils/adDaysSql');
const { extractTrailingSlugId, normalizeSeoSlug } = require('../utils/seoSlug');
const { buildMemberLevelCaseSql } = require('../utils/memberLevel');
const { KOREA_CURRENT_DAY_START_UTC_SQL, KOREA_NEXT_DAY_START_UTC_SQL } = require('../utils/koreaTimeSql');

const AUTHOR_LEVEL_SQL = buildMemberLevelCaseSql('u.total_points', 'u.id');
const AUTHOR_ADVERTISER_AD_DAYS_SQL = `(${buildCumulativeAdDaysSql('u.id')})`;

const BOARD_TYPES = {
  FREE: 'FREE',
  ANON: 'ANON',
  REVIEW: 'REVIEW',
  STORY: 'STORY',
  PIECE: 'PIECE',
  ATTENDANCE: 'ATTENDANCE',
  QUESTION: 'QUESTION',
  EVENT: 'EVENT',
  NEWS: 'NEWS',
  PROMOTION: 'PROMOTION'
};

const BOARD_TYPE_SET = new Set(Object.values(BOARD_TYPES));
const MEMBER_WRITABLE_BOARD_TYPES = [
  BOARD_TYPES.FREE,
  BOARD_TYPES.ANON,
  BOARD_TYPES.REVIEW,
  BOARD_TYPES.STORY,
  BOARD_TYPES.PIECE,
  BOARD_TYPES.ATTENDANCE,
  BOARD_TYPES.QUESTION
];

function normalizeBoardType(boardType) {
  const normalized = String(boardType || '').toUpperCase();
  return BOARD_TYPE_SET.has(normalized) ? normalized : BOARD_TYPES.FREE;
}

function normalizeBoardFilter(boardType) {
  const normalized = String(boardType || 'ALL').toUpperCase();
  return normalized === 'ALL' ? 'ALL' : normalizeBoardType(normalized);
}

function normalizeNoticeTargetBoards(noticeTargetBoards = []) {
  if (!Array.isArray(noticeTargetBoards)) return [];
  const unique = new Set();

  noticeTargetBoards.forEach((board) => {
    const normalized = normalizeBoardType(board);
    if (normalized) unique.add(normalized);
  });

  return Array.from(unique);
}

function serializeNoticeTargetBoards(noticeTargetBoards = []) {
  const normalized = normalizeNoticeTargetBoards(noticeTargetBoards);
  return normalized.length ? normalized.join(',') : null;
}

function parseNoticeTargetBoards(raw) {
  if (!raw) return [];
  return normalizeNoticeTargetBoards(String(raw).split(','));
}


function normalizeImageUrls(imageUrls) {
  if (!Array.isArray(imageUrls)) return [];
  return imageUrls
    .map((url) => String(url || '').trim())
    .filter((url) => url.startsWith('http://') || url.startsWith('https://'))
    .slice(0, 5);
}

function extractSelectedPieceAdId(content = '') {
  const selectedAdLine = String(content).split('\n').find((line) => line.includes('선택 광고')) || '';
  const match = selectedAdLine.match(/\/business-info\/[^\s)]*-(\d+)(?:\s|$|\))/);
  return match ? Number(match[1]) : null;
}

function parseImageUrlsFromRow(row) {
  const raw = row?.imageUrls;
  if (!raw) return [];

  try {
    const parsed = JSON.parse(raw);
    return normalizeImageUrls(parsed);
  } catch (error) {
    return [];
  }
}

function normalizePostImages(row) {
  const imageUrls = parseImageUrlsFromRow(row);
  return {
    ...row,
    imageUrls,
    imageUrl: imageUrls[0] || null
  };
}


async function listPosts(page = 0, size = 10, options = {}) {
  const pool = getPool();
  const offset = page * size;
  const keyword = typeof options.keyword === 'string' ? options.keyword.trim() : '';
  const searchType = options.searchType || 'bbs_title';
  const boardFilter = normalizeBoardFilter(options.boardType);
  const excludeAdminAuthors = Boolean(options.excludeAdminAuthors);

  const includeDeleted = Boolean(options.includeDeleted);
  const whereConditions = [];
  if (!includeDeleted) {
    whereConditions.push('p.is_deleted = 0');
  }
  const whereParams = [];

  if (excludeAdminAuthors) {
    whereConditions.push("p.is_notice = 0");
    whereConditions.push("UPPER(COALESCE(p.author_role_snapshot, u.role, 'MEMBER')) <> 'ADMIN'");
  }

  if (boardFilter === 'ALL') {
    whereConditions.push(`(
      p.is_notice = 0
      OR p.notice_type = 'IMPORTANT'
    )`);
  } else {
    whereConditions.push(`(
      p.board_type = ?
      OR (
        p.is_notice = 1
        AND FIND_IN_SET(?, REPLACE(COALESCE(p.notice_target_boards, ''), ' ', '')) > 0
      )
    )`);
    whereParams.push(boardFilter, boardFilter);
  }

  if (keyword) {
    const likeKeyword = `%${keyword}%`;

    if (searchType === 'bbs_review') {
      whereConditions.push('p.content LIKE ?');
      whereParams.push(likeKeyword);
    } else if (searchType === 'bbs_title_review') {
      whereConditions.push('(p.title LIKE ? OR p.content LIKE ?)');
      whereParams.push(likeKeyword, likeKeyword);
    } else {
      whereConditions.push('p.title LIKE ?');
      whereParams.push(likeKeyword);
    }
  }

  const whereClause = whereConditions.length ? `WHERE ${whereConditions.join(' AND ')}` : "";

  const [[countRows], [rows]] = await Promise.all([
    pool.query(
      `SELECT COUNT(*) AS total
       FROM posts p
       LEFT JOIN users u ON u.id = p.user_id
       ${whereClause}`,
      whereParams
    ),
    pool.query(
      `SELECT p.id, p.title, p.content, p.user_id AS userId, p.board_type AS boardType,
              p.is_notice AS isNotice, p.notice_type AS noticeType, p.is_pinned AS isPinned,
              p.notice_target_boards AS noticeTargetBoards,
              p.is_hidden AS isHidden, p.is_deleted AS isDeleted, p.deleted_at AS deletedAt, p.deleted_by AS deletedBy, p.piece_closed_at AS pieceClosedAt,
              p.view_count AS viewCount, p.image_urls AS imageUrls, p.created_at AS createdAt, p.updated_at AS updatedAt,
              CASE WHEN u.withdrawn_at IS NOT NULL THEN '탈퇴한 회원' ELSE COALESCE(p.author_nickname_snapshot, u.nickname, '비회원') END AS authorNickname, CASE WHEN u.withdrawn_at IS NOT NULL THEN COALESCE(u.nickname, p.author_nickname_snapshot) END AS withdrawnAuthorNickname,
              COALESCE(p.author_role_snapshot, u.role, 'MEMBER') AS authorRole,
              COALESCE(p.author_member_type_snapshot, u.member_type, 'MEMBER') AS authorMemberType,
              CASE
                WHEN p.author_role_snapshot = 'MEMBER' AND p.author_member_type_snapshot = 'MEMBER' THEN NULL
                ELSE u.profile_image_url
              END AS authorProfileImageUrl,
              (
                SELECT ba.plan_type
                  FROM business_ads ba
                 WHERE ba.owner_user_id = u.id
                   AND ba.registration_status = 'REGISTERED'
                   AND ba.activated_until IS NOT NULL
                   AND ba.activated_until > NOW()
                 ORDER BY CASE ba.plan_type WHEN 'PREMIUM' THEN 0 WHEN 'PLUS' THEN 1 ELSE 2 END, ba.display_order ASC, ba.id DESC
                 LIMIT 1
              ) AS authorPlanType,
              EXISTS (
                SELECT 1
                  FROM business_ads ba
                 WHERE ba.owner_user_id = u.id
                   AND ba.registration_status = 'REGISTERED'
                   AND ba.activated_until IS NOT NULL
                   AND ba.activated_until > NOW()
                 LIMIT 1
              ) AS authorHasActiveBusinessAd,
              ${AUTHOR_LEVEL_SQL} AS authorLevel,
              ${AUTHOR_ADVERTISER_AD_DAYS_SQL} AS authorAdvertiserAdDays
       FROM posts p
       LEFT JOIN users u ON u.id = p.user_id
       ${whereClause}
       ORDER BY p.is_pinned DESC,
                CASE WHEN p.is_notice = 1 AND p.notice_type = 'IMPORTANT' THEN 1 ELSE 0 END DESC,
                p.is_notice DESC,
                p.created_at DESC
       LIMIT ? OFFSET ?`,
      [...whereParams, size, offset]
    )
  ]);

  let supportNoticeRows = [];
  if (!keyword && page === 0 && !excludeAdminAuthors) {
    const supportBoardCondition = boardFilter === 'ALL'
      ? "a.board_type <> 'SUPPORT_ONLY' AND a.notice_type = 'IMPORTANT'"
      : 'a.board_type = ?';
    const supportBoardParams = boardFilter === 'ALL' ? [] : [boardFilter];
    const [supportRows] = await pool.query(
      `SELECT CONCAT('support-', a.id) AS id,
              a.id AS sourceId,
              'SUPPORT' AS sourceType,
              a.title,
              a.content,
              a.board_type AS boardType,
              1 AS isNotice,
              a.notice_type AS noticeType,
              a.is_pinned AS isPinned,
              0 AS isHidden,
              a.view_count AS viewCount,
              '[]' AS imageUrls,
              a.created_at AS createdAt,
              a.updated_at AS updatedAt,
              '운영팀' AS authorNickname,
              'ADMIN' AS authorRole,
              'MEMBER' AS authorMemberType,
              NULL AS authorPlanType,
              0 AS authorHasActiveBusinessAd,
              NULL AS authorLevel,
              NULL AS authorAdvertiserAdDays,
              0 AS commentCount,
              0 AS likeCount,
              '' AS noticeTargetBoards
       FROM support_articles a
       WHERE a.is_deleted = 0
         AND a.category = 'NOTICE'
         AND ${supportBoardCondition}
       ORDER BY a.is_pinned DESC, a.created_at DESC, a.id DESC`,
      supportBoardParams
    );
    supportNoticeRows = supportRows;
  }

  const postIds = rows.map((row) => row.id);
  const commentCountMap = new Map();
  const likeCountMap = new Map();
  const pieceParticipantCountMap = new Map();

  if (postIds.length) {
    const [commentCountRows, likeCountRows, pieceParticipantCountRows] = await Promise.all([
      pool.query(
        `SELECT c.post_id AS postId, COUNT(*) AS commentCount
         FROM comments c
         WHERE c.post_id IN (?)
           AND c.is_deleted = 0
           AND c.is_hidden = 0
         GROUP BY c.post_id`,
        [postIds]
      ),
      pool.query(
        `SELECT pl.post_id AS postId, COUNT(DISTINCT pl.user_id) AS likeCount
         FROM post_likes pl
         WHERE pl.post_id IN (?)
         GROUP BY pl.post_id`,
        [postIds]
      ),
      pool.query(
        `SELECT pp.post_id AS postId, COUNT(DISTINCT pp.user_id) AS pieceParticipantCount
         FROM piece_participants pp
         WHERE pp.post_id IN (?) AND pp.removed_at IS NULL
         GROUP BY pp.post_id`,
        [postIds]
      )
    ]);

    commentCountRows[0].forEach((row) => {
      commentCountMap.set(Number(row.postId), Number(row.commentCount || 0));
    });

    likeCountRows[0].forEach((row) => {
      likeCountMap.set(Number(row.postId), Number(row.likeCount || 0));
    });

    pieceParticipantCountRows[0].forEach((row) => {
      pieceParticipantCountMap.set(Number(row.postId), Number(row.pieceParticipantCount || 0));
    });
  }

  return {
    rows: [...supportNoticeRows, ...rows].map((row) => normalizePostImages({
      ...row,
      noticeTargetBoards: parseNoticeTargetBoards(row.noticeTargetBoards),
      commentCount: commentCountMap.get(Number(row.id)) || 0,
      likeCount: likeCountMap.get(Number(row.id)) || 0,
      pieceParticipantCount: pieceParticipantCountMap.get(Number(row.id)) || 0
    })),
    total: Number(countRows[0].total)
  };
}


async function findUserAttendancePostForCurrentDbDay(userId) {
  const pool = getPool();
  const [rows] = await pool.query(
    `SELECT id, created_at AS createdAt
       FROM posts
      WHERE user_id = ?
        AND board_type = ?
        AND created_at >= ${KOREA_CURRENT_DAY_START_UTC_SQL}
        AND created_at < ${KOREA_NEXT_DAY_START_UTC_SQL}
      ORDER BY created_at ASC, id ASC
      LIMIT 1`,
    [userId, BOARD_TYPES.ATTENDANCE]
  );
  return rows[0] || null;
}

async function findActiveBusinessAdPlanForUser(userId) {
  const pool = getPool();
  const [rows] = await pool.query(
    `SELECT plan_type AS planType
       FROM business_ads
      WHERE owner_user_id = ?
        AND registration_status = 'REGISTERED'
        AND activated_until IS NOT NULL
        AND activated_until > NOW()
      ORDER BY CASE plan_type WHEN 'PREMIUM' THEN 0 WHEN 'PLUS' THEN 1 ELSE 2 END, display_order ASC, id DESC
      LIMIT 1`,
    [userId]
  );
  return rows[0]?.planType || null;
}

async function findUserPromotionPostForCurrentDbDay(userId) {
  const pool = getPool();
  const [rows] = await pool.query(
    `SELECT id, created_at AS createdAt, is_deleted AS isDeleted
       FROM posts
      WHERE user_id = ?
        AND board_type = ?
        AND created_at >= ${KOREA_CURRENT_DAY_START_UTC_SQL}
        AND created_at < ${KOREA_NEXT_DAY_START_UTC_SQL}
      ORDER BY created_at ASC, id ASC
      LIMIT 1`,
    [userId, BOARD_TYPES.PROMOTION]
  );
  return rows[0] || null;
}

async function countUserCommentsOnOthersPostsForCurrentDbDay(userId) {
  const pool = getPool();
  const [rows] = await pool.query(
    `SELECT COUNT(*) AS commentCount
       FROM comments c
       INNER JOIN posts p ON p.id = c.post_id
      WHERE c.user_id = ?
        AND p.user_id <> ?
        AND c.created_at >= ${KOREA_CURRENT_DAY_START_UTC_SQL}
        AND c.created_at < ${KOREA_NEXT_DAY_START_UTC_SQL}`,
    [userId, userId]
  );
  return Number(rows[0]?.commentCount || 0);
}

async function createPost({ userId, title, content, imageUrls = [], boardType = BOARD_TYPES.FREE, isNotice = false, noticeType = null, isPinned = false, noticeTargetBoards = [], authorSnapshot = null }) {
  const pool = getPool();
  const connection = await pool.getConnection();
  const normalizedBoardType = normalizeBoardType(boardType);
  const normalizedNoticeType = isNotice ? (String(noticeType || '').toUpperCase() === 'IMPORTANT' ? 'IMPORTANT' : 'NOTICE') : null;
  const serializedNoticeTargetBoards = isNotice
    ? serializeNoticeTargetBoards(noticeTargetBoards.length ? noticeTargetBoards : [normalizedBoardType])
    : null;
  try {
    await connection.beginTransaction();
    const [result] = await connection.query(
      'INSERT INTO posts (user_id, author_nickname_snapshot, author_role_snapshot, author_member_type_snapshot, board_type, is_notice, notice_type, is_pinned, notice_target_boards, title, content, image_urls) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
      [userId || null, authorSnapshot?.nickname || null, authorSnapshot?.role || null, authorSnapshot?.memberType || null, normalizedBoardType, isNotice ? 1 : 0, normalizedNoticeType, isNotice && isPinned ? 1 : 0, serializedNoticeTargetBoards, title, content, JSON.stringify(normalizeImageUrls(imageUrls))]
    );

    if (normalizedBoardType === BOARD_TYPES.PIECE) {
      const selectedAdId = extractSelectedPieceAdId(content);
      if (selectedAdId) {
        const [ads] = await connection.query(
          `SELECT owner_user_id AS ownerUserId, piece_chat_notice AS pieceChatNotice
             FROM business_ads
            WHERE id = ?
              AND registration_status = 'REGISTERED'
            LIMIT 1`,
          [selectedAdId]
        );
        const notice = String(ads[0]?.pieceChatNotice || '').trim();
        if (notice) {
          await connection.query(
            "INSERT INTO piece_chat_messages (post_id, user_id, content, message_type) VALUES (?, ?, ?, 'CHAT')",
            [result.insertId, ads[0].ownerUserId, notice]
          );
        }
      }
    }

    await connection.commit();
    return result.insertId;
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}

async function findPostById(id, options = {}) {
  const pool = getPool();
  const includeDeleted = Boolean(options.includeDeleted);
  const [rows] = await pool.query(
    `SELECT * FROM posts WHERE id = ?${includeDeleted ? '' : ' AND is_deleted = 0'}`,
    [id]
  );
  return rows[0] || null;
}

async function findPostByIdIncludingDeleted(id) {
  const pool = getPool();
  const [rows] = await pool.query('SELECT * FROM posts WHERE id = ?', [id]);
  return rows[0] || null;
}


async function findPostDetailById(id, options = {}) {
  const pool = getPool();
  const includeDeleted = Boolean(options.includeDeleted);
  const [rows] = await pool.query(
    `SELECT p.id, p.title, p.content, p.user_id AS userId, p.board_type AS boardType,
            p.is_notice AS isNotice, p.notice_type AS noticeType, p.is_pinned AS isPinned,
            p.notice_target_boards AS noticeTargetBoards,
            p.is_hidden AS isHidden, p.is_deleted AS isDeleted, p.deleted_at AS deletedAt, p.deleted_by AS deletedBy, p.piece_closed_at AS pieceClosedAt,
            p.view_count AS viewCount, p.image_urls AS imageUrls, p.created_at AS createdAt, p.updated_at AS updatedAt,
            CASE WHEN u.withdrawn_at IS NOT NULL THEN '탈퇴한 회원' ELSE COALESCE(p.author_nickname_snapshot, u.nickname, '비회원') END AS authorNickname, CASE WHEN u.withdrawn_at IS NOT NULL THEN COALESCE(u.nickname, p.author_nickname_snapshot) END AS withdrawnAuthorNickname,
            COALESCE(p.author_role_snapshot, u.role, 'MEMBER') AS authorRole,
            COALESCE(p.author_member_type_snapshot, u.member_type, 'MEMBER') AS authorMemberType,
            CASE
              WHEN p.author_role_snapshot = 'MEMBER' AND p.author_member_type_snapshot = 'MEMBER' THEN NULL
              ELSE u.profile_image_url
            END AS authorProfileImageUrl,
            u.profile_introduction AS authorProfileIntroduction,
            p.author_role_snapshot AS authorRoleSnapshot,
            p.author_member_type_snapshot AS authorMemberTypeSnapshot,
            (
              SELECT ba.plan_type
                FROM business_ads ba
               WHERE ba.owner_user_id = u.id
                 AND ba.registration_status = 'REGISTERED'
                   AND ba.activated_until IS NOT NULL
                   AND ba.activated_until > NOW()
               ORDER BY CASE ba.plan_type WHEN 'PREMIUM' THEN 0 WHEN 'PLUS' THEN 1 ELSE 2 END, ba.display_order ASC, ba.id DESC
               LIMIT 1
            ) AS authorPlanType,
            EXISTS (
              SELECT 1
                FROM business_ads ba
               WHERE ba.owner_user_id = u.id
                 AND ba.registration_status = 'REGISTERED'
                   AND ba.activated_until IS NOT NULL
                   AND ba.activated_until > NOW()
               LIMIT 1
            ) AS authorHasActiveBusinessAd,
            ${AUTHOR_LEVEL_SQL} AS authorLevel,
              ${AUTHOR_ADVERTISER_AD_DAYS_SQL} AS authorAdvertiserAdDays,
            (SELECT COUNT(DISTINCT pl.user_id) FROM post_likes pl WHERE pl.post_id = p.id) AS likeCount
     FROM posts p
     LEFT JOIN users u ON u.id = p.user_id
     WHERE p.id = ?${includeDeleted ? '' : ' AND p.is_deleted = 0'}`,
    [id]
  );
  return rows[0]
    ? normalizePostImages({
      ...rows[0],
      noticeTargetBoards: parseNoticeTargetBoards(rows[0].noticeTargetBoards)
    })
    : null;
}


async function findPostDetailBySlug(slug, options = {}) {
  const normalizedSlug = normalizeSeoSlug(slug);
  if (!normalizedSlug) return null;
  const includeDeleted = Boolean(options.includeDeleted);

  const slugId = extractTrailingSlugId(normalizedSlug);
  if (slugId) {
    const postById = await findPostDetailById(slugId, { includeDeleted });
    if (postById) {
      return postById;
    }
  }

  const pool = getPool();
  const [rows] = await pool.query(
    `SELECT id, title
       FROM posts
      WHERE ${includeDeleted ? '1 = 1' : 'is_deleted = 0'}
      ORDER BY id DESC
      LIMIT 5000`
  );
  const match = rows.find((row) => normalizeSeoSlug(row.title) === normalizedSlug);
  return match ? findPostDetailById(match.id, { includeDeleted }) : null;
}


// 검색엔진 색인 제외 게시판(내용이 짧은 출석 글 등)입니다. server.js의 SEO_NOINDEX_BOARD_TYPES와 같게 유지하세요.
const SEO_EXCLUDED_BOARD_TYPES = ['ATTENDANCE'];
const SEO_EXCLUDED_BOARD_SQL = SEO_EXCLUDED_BOARD_TYPES.map(() => '?').join(', ');

async function listSeoSitemapPosts(limit = 300, offset = 0) {
  const pool = getPool();
  const safeLimit = Math.min(Math.max(Number(limit) || 300, 1), 50000);
  const safeOffset = Math.max(Number(offset) || 0, 0);
  const [rows] = await pool.query(
    `SELECT id, title, created_at AS createdAt, updated_at AS updatedAt
       FROM posts
      WHERE is_deleted = 0
        AND is_hidden = 0
        AND UPPER(COALESCE(board_type, '')) NOT IN (${SEO_EXCLUDED_BOARD_SQL})
      ORDER BY id DESC
      LIMIT ? OFFSET ?`,
    [...SEO_EXCLUDED_BOARD_TYPES, safeLimit, safeOffset]
  );
  return rows;
}

async function countSeoSitemapPosts() {
  const pool = getPool();
  const [rows] = await pool.query(
    `SELECT COUNT(*) AS total
       FROM posts
      WHERE is_deleted = 0
        AND is_hidden = 0
        AND UPPER(COALESCE(board_type, '')) NOT IN (${SEO_EXCLUDED_BOARD_SQL})`,
    SEO_EXCLUDED_BOARD_TYPES
  );
  return Number(rows[0]?.total || 0);
}


async function listSeoRssPosts(limit = 50) {
  const pool = getPool();
  const safeLimit = Math.min(Math.max(Number(limit) || 50, 1), 100);
  const [rows] = await pool.query(
    `SELECT id, title, content, board_type AS boardType, created_at AS createdAt, updated_at AS updatedAt
       FROM posts
      WHERE is_deleted = 0
        AND is_hidden = 0
        AND UPPER(COALESCE(board_type, '')) NOT IN (${SEO_EXCLUDED_BOARD_SQL})
      ORDER BY COALESCE(updated_at, created_at) DESC, id DESC
      LIMIT ?`,
    [...SEO_EXCLUDED_BOARD_TYPES, safeLimit]
  );
  return rows;
}


async function findAdjacentPosts(id) {
  const pool = getPool();
  const [currentRows] = await pool.query(
    'SELECT id, board_type AS boardType, created_at AS createdAt FROM posts WHERE id = ? AND is_deleted = 0 LIMIT 1',
    [id]
  );

  const current = currentRows[0] || null;
  if (!current) {
    return { previous: null, next: null };
  }

  const [previousRows] = await pool.query(
    `SELECT p.id, p.title, p.is_hidden AS isHidden
     FROM posts p
     WHERE p.is_deleted = 0
       AND p.board_type = ?
       AND (
         p.created_at > ?
         OR (p.created_at = ? AND p.id > ?)
       )
     ORDER BY p.created_at ASC, p.id ASC
     LIMIT 1`,
    [current.boardType, current.createdAt, current.createdAt, current.id]
  );

  const [nextRows] = await pool.query(
    `SELECT p.id, p.title, p.is_hidden AS isHidden
     FROM posts p
     WHERE p.is_deleted = 0
       AND p.board_type = ?
       AND (
         p.created_at < ?
         OR (p.created_at = ? AND p.id < ?)
       )
     ORDER BY p.created_at DESC, p.id DESC
     LIMIT 1`,
    [current.boardType, current.createdAt, current.createdAt, current.id]
  );

  return {
    previous: previousRows[0] || null,
    next: nextRows[0] || null
  };
}

async function incrementPostViewCount(id) {
  const pool = getPool();
  await pool.query('UPDATE posts SET view_count = view_count + 1 WHERE id = ?', [id]);
}
async function updatePost(id, { title, content, imageUrls = [], boardType, isNotice, noticeType, isPinned, noticeTargetBoards = [] }) {
  const pool = getPool();
  const normalizedBoardType = normalizeBoardType(boardType);
  const normalizedNoticeType = isNotice ? (String(noticeType || '').toUpperCase() === 'IMPORTANT' ? 'IMPORTANT' : 'NOTICE') : null;
  const serializedNoticeTargetBoards = isNotice ? serializeNoticeTargetBoards(noticeTargetBoards) : null;
  await pool.query(
    'UPDATE posts SET title = ?, content = ?, image_urls = ?, board_type = ?, is_notice = ?, notice_type = ?, is_pinned = ?, notice_target_boards = ? WHERE id = ?',
    [title, content, JSON.stringify(normalizeImageUrls(imageUrls)), normalizedBoardType, isNotice ? 1 : 0, normalizedNoticeType, isNotice && isPinned ? 1 : 0, serializedNoticeTargetBoards, id]
  );
}

async function setPostHidden(id, isHidden) {
  const pool = getPool();
  await pool.query('UPDATE posts SET is_hidden = ? WHERE id = ?', [isHidden ? 1 : 0, id]);
}

async function deletePost(id, deletedBy = null) {
  const pool = getPool();
  await pool.query(
    `UPDATE posts
        SET is_deleted = 1,
            deleted_at = COALESCE(deleted_at, NOW()),
            deleted_by = COALESCE(deleted_by, ?),
            create_point_awarded = 0,
            review_bonus_point_awarded = 0
      WHERE id = ?`,
    [deletedBy || null, id]
  );
}

async function updatePostPointAwards(id, { createPointAwarded, reviewBonusPointAwarded }) {
  const pool = getPool();
  await pool.query(
    'UPDATE posts SET create_point_awarded = ?, review_bonus_point_awarded = ? WHERE id = ?',
    [createPointAwarded ? 1 : 0, reviewBonusPointAwarded ? 1 : 0, id]
  );
}

async function listComments(postId) {
  const pool = getPool();
  const [rows] = await pool.query(
      `SELECT c.id, c.post_id AS postId, c.user_id AS userId, c.parent_id AS parentId, c.is_secret AS isSecret, c.is_hidden AS isHidden, c.is_deleted AS isDeleted, c.content, c.created_at AS createdAt,
            CASE WHEN u.withdrawn_at IS NOT NULL THEN '탈퇴한 회원' ELSE COALESCE(c.author_nickname_snapshot, u.nickname, '비회원') END AS authorNickname, CASE WHEN u.withdrawn_at IS NOT NULL THEN COALESCE(u.nickname, c.author_nickname_snapshot) END AS withdrawnAuthorNickname,
            COALESCE(c.author_role_snapshot, u.role, 'MEMBER') AS authorRole,
            COALESCE(c.author_member_type_snapshot, u.member_type, 'MEMBER') AS authorMemberType,
            CASE
              WHEN c.author_role_snapshot = 'MEMBER' AND c.author_member_type_snapshot = 'MEMBER' THEN NULL
              ELSE u.profile_image_url
            END AS authorProfileImageUrl,
            c.author_role_snapshot AS authorRoleSnapshot,
            c.author_member_type_snapshot AS authorMemberTypeSnapshot,
            (
              SELECT ba.plan_type
                FROM business_ads ba
               WHERE ba.owner_user_id = u.id
                 AND ba.registration_status = 'REGISTERED'
                   AND ba.activated_until IS NOT NULL
                   AND ba.activated_until > NOW()
               ORDER BY CASE ba.plan_type WHEN 'PREMIUM' THEN 0 WHEN 'PLUS' THEN 1 ELSE 2 END, ba.display_order ASC, ba.id DESC
               LIMIT 1
            ) AS authorPlanType,
            EXISTS (
              SELECT 1
                FROM business_ads ba
               WHERE ba.owner_user_id = u.id
                 AND ba.registration_status = 'REGISTERED'
                   AND ba.activated_until IS NOT NULL
                   AND ba.activated_until > NOW()
               LIMIT 1
            ) AS authorHasActiveBusinessAd,
            ${AUTHOR_LEVEL_SQL} AS authorLevel,
              ${AUTHOR_ADVERTISER_AD_DAYS_SQL} AS authorAdvertiserAdDays
     FROM comments c
     LEFT JOIN users u ON u.id = c.user_id
     WHERE c.post_id = ?
     ORDER BY c.created_at ASC`,
    [postId]
  );
  return rows;
}

async function listAllCommentsForAdmin() {
  const pool = getPool();
  const [rows] = await pool.query(
    `SELECT c.id, c.post_id AS postId, c.user_id AS userId, c.parent_id AS parentId, c.is_secret AS isSecret, c.is_hidden AS isHidden, c.is_deleted AS isDeleted, c.content, c.created_at AS createdAt,
            CASE WHEN u.withdrawn_at IS NOT NULL THEN COALESCE(u.nickname, c.author_nickname_snapshot) ELSE COALESCE(c.author_nickname_snapshot, u.nickname, '비회원') END AS authorNickname,
            COALESCE(c.author_role_snapshot, u.role, 'MEMBER') AS authorRole,
            COALESCE(c.author_member_type_snapshot, u.member_type, 'MEMBER') AS authorMemberType,
            p.board_type AS boardType
     FROM comments c
     LEFT JOIN users u ON u.id = c.user_id
     LEFT JOIN posts p ON p.id = c.post_id
     ORDER BY c.created_at DESC`
  );
  return rows;
}

async function findCommentById(id) {
  const pool = getPool();
  const [rows] = await pool.query('SELECT * FROM comments WHERE id = ?', [id]);
  return rows[0] || null;
}

async function createComment({ postId, userId, content, parentId = null, isSecret = false, authorSnapshot = null }) {
  const pool = getPool();
  const [result] = await pool.query(
    'INSERT INTO comments (post_id, user_id, author_nickname_snapshot, author_role_snapshot, author_member_type_snapshot, parent_id, is_secret, content) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
    [postId, userId, authorSnapshot?.nickname || null, authorSnapshot?.role || null, authorSnapshot?.memberType || null, parentId, isSecret ? 1 : 0, content]
  );
  return result.insertId;
}

async function updateComment(id, content) {
  const pool = getPool();
  await pool.query('UPDATE comments SET content = ? WHERE id = ?', [content, id]);
}

async function findMentionableUserIdsByNicknames(nicknames = [], excludeUserId = null) {
  const uniqueNicknames = [...new Set((nicknames || []).map((name) => String(name || '').trim()).filter(Boolean))];
  if (!uniqueNicknames.length) return [];

  const pool = getPool();
  const [rows] = await pool.query(
    'SELECT id FROM users WHERE nickname IN (?) AND (? IS NULL OR id <> ?)',
    [uniqueNicknames, excludeUserId, excludeUserId]
  );
  return rows.map((row) => Number(row.id)).filter((id) => Number.isInteger(id) && id > 0);
}

async function syncCommentMentions(commentId, mentionedUserIds = []) {
  const uniqueUserIds = [...new Set((mentionedUserIds || []).map(Number).filter((id) => Number.isInteger(id) && id > 0))];
  const pool = getPool();

  if (!uniqueUserIds.length) {
    await pool.query('DELETE FROM comment_mentions WHERE comment_id = ?', [commentId]);
    return;
  }

  await pool.query(
    'DELETE FROM comment_mentions WHERE comment_id = ? AND mentioned_user_id NOT IN (?)',
    [commentId, uniqueUserIds]
  );
  await pool.query(
    'INSERT IGNORE INTO comment_mentions (comment_id, mentioned_user_id) VALUES ?',
    [uniqueUserIds.map((userId) => [commentId, userId])]
  );
}

async function setCommentHidden(id, isHidden) {
  const pool = getPool();
  await pool.query('UPDATE comments SET is_hidden = ? WHERE id = ?', [isHidden ? 1 : 0, id]);
}

async function deleteComment(id) {
  const pool = getPool();
  await pool.query('UPDATE comments SET is_deleted = 1 WHERE id = ?', [id]);
}

async function updateCommentPointAwarded(id, pointAwarded) {
  const pool = getPool();
  await pool.query('UPDATE comments SET point_awarded = ? WHERE id = ?', [pointAwarded ? 1 : 0, id]);
}

async function isPostLikedByUser(postId, userId) {
  const pool = getPool();
  const [rows] = await pool.query(
    'SELECT 1 FROM post_likes WHERE post_id = ? AND user_id = ? LIMIT 1',
    [postId, userId]
  );
  return rows.length > 0;
}

async function togglePostLike(postId, userId) {
  const pool = getPool();
  const [likeRows] = await pool.query(
    'SELECT liker_point_awarded AS likerPointAwarded, author_point_awarded AS authorPointAwarded FROM post_likes WHERE post_id = ? AND user_id = ? LIMIT 1',
    [postId, userId]
  );
  const liked = likeRows.length > 0;
  const existingLike = likeRows[0] || null;

  if (liked) {
    await pool.query('DELETE FROM post_likes WHERE post_id = ? AND user_id = ?', [postId, userId]);
  } else {
    await pool.query('INSERT INTO post_likes (post_id, user_id) VALUES (?, ?)', [postId, userId]);
  }

  const [countRows] = await pool.query('SELECT COUNT(DISTINCT user_id) AS likeCount FROM post_likes WHERE post_id = ?', [postId]);
  return {
    isLiked: !liked,
    likeCount: Number(countRows[0].likeCount),
    likerPointAwarded: Boolean(existingLike?.likerPointAwarded),
    authorPointAwarded: Boolean(existingLike?.authorPointAwarded)
  };
}

async function updatePostLikePointAwards(postId, userId, { likerPointAwarded, authorPointAwarded }) {
  const pool = getPool();
  await pool.query(
    'UPDATE post_likes SET liker_point_awarded = ?, author_point_awarded = ? WHERE post_id = ? AND user_id = ?',
    [likerPointAwarded ? 1 : 0, authorPointAwarded ? 1 : 0, postId, userId]
  );
}



async function countPieceParticipants(postId) {
  const pool = getPool();
  const [rows] = await pool.query(
    'SELECT COUNT(DISTINCT user_id) AS participantCount FROM piece_participants WHERE post_id = ? AND removed_at IS NULL',
    [postId]
  );
  return Number(rows[0]?.participantCount || 0);
}

async function closePiecePost(postId) {
  const pool = getPool();
  await pool.query('UPDATE posts SET piece_closed_at = COALESCE(piece_closed_at, NOW()) WHERE id = ?', [postId]);
  return findPostDetailById(postId);
}

async function listPieceParticipants(postId) {
  const pool = getPool();
  const [rows] = await pool.query(
    `SELECT pp.post_id AS postId, pp.user_id AS userId, pp.attended_at AS attendedAt, pp.created_at AS joinedAt,
            COALESCE(u.nickname, '회원') AS nickname,
            u.profile_image_url AS profileImageUrl,
            u.profile_image_url AS profile_image_url,
            u.profile_introduction AS profileIntroduction,
            u.profile_introduction AS profile_introduction
       FROM piece_participants pp
       LEFT JOIN users u ON u.id = pp.user_id
      WHERE pp.post_id = ? AND pp.removed_at IS NULL
      ORDER BY pp.created_at ASC`,
    [postId]
  );
  return rows;
}

async function isPieceParticipant(postId, userId) {
  const pool = getPool();
  const [rows] = await pool.query(
    'SELECT 1 FROM piece_participants WHERE post_id = ? AND user_id = ? AND removed_at IS NULL LIMIT 1',
    [postId, userId]
  );
  return rows.length > 0;
}

async function joinPiece(postId, userId, maxParticipants = 1) {
  const pool = getPool();
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    await connection.query('SELECT id FROM posts WHERE id = ? FOR UPDATE', [postId]);

    const [existingRows] = await connection.query(
      'SELECT removed_at AS removedAt, expelled_at AS expelledAt FROM piece_participants WHERE post_id = ? AND user_id = ? LIMIT 1',
      [postId, userId]
    );

    if (existingRows[0]?.expelledAt) {
      const error = new Error('이 조각에서 내보내기 처리되어 다시 참여할 수 없습니다.');
      error.code = 'PIECE_EXPELLED';
      throw error;
    }

    if (!existingRows.length || existingRows[0].removedAt) {
      const numericMaxParticipants = Number(maxParticipants);
      const maxJoinableParticipants = Number.isFinite(numericMaxParticipants)
        ? Math.max(0, numericMaxParticipants - 1)
        : Infinity;
      const [participantRows] = await connection.query(
        'SELECT user_id FROM piece_participants WHERE post_id = ? AND removed_at IS NULL FOR UPDATE',
        [postId]
      );
      const participantCount = new Set(participantRows.map((row) => Number(row.user_id))).size;
      if (participantCount >= maxJoinableParticipants) {
        const error = new Error('조각 참여 가능 인원이 모두 찼습니다.');
        error.code = 'PIECE_FULL';
        throw error;
      }

      await connection.query(
        'INSERT INTO piece_participants (post_id, user_id, removed_at, attendance_status, attended_at) VALUES (?, ?, NULL, NULL, NULL) ON DUPLICATE KEY UPDATE removed_at = NULL, attendance_status = NULL, attended_at = NULL, created_at = CURRENT_TIMESTAMP',
        [postId, userId]
      );
      const [users] = await connection.query("SELECT COALESCE(nickname, '조각원') AS nickname FROM users WHERE id = ? LIMIT 1", [userId]);
      await connection.query(
        "INSERT INTO piece_chat_messages (post_id, user_id, content, message_type) VALUES (?, ?, ?, 'SYSTEM')",
        [postId, userId, `${users[0]?.nickname || '조각원'}님이 새로 참여했습니다.`]
      );
    }

    await connection.commit();
    return listPieceParticipants(postId);
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}

async function cancelPieceJoin(postId, userId) {
  const pool = getPool();
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    const [participants] = await connection.query(
      `SELECT COALESCE(u.nickname, '조각원') AS nickname
         FROM piece_participants pp LEFT JOIN users u ON u.id = pp.user_id
        WHERE pp.post_id = ? AND pp.user_id = ? AND pp.removed_at IS NULL FOR UPDATE`,
      [postId, userId]
    );
    if (participants.length) {
      await connection.query('UPDATE piece_participants SET removed_at = NOW() WHERE post_id = ? AND user_id = ?', [postId, userId]);
      await connection.query(
        "INSERT INTO piece_chat_messages (post_id, user_id, content, message_type) VALUES (?, ?, ?, 'SYSTEM')",
        [postId, userId, `${participants[0].nickname}님이 조각 참여를 취소했습니다.`]
      );
    }
    await connection.commit();
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
  return listPieceParticipants(postId);
}

async function checkPieceAttendance(postId, userId) {
  const pool = getPool();
  await pool.query(
    'UPDATE piece_participants SET attended_at = COALESCE(attended_at, NOW()) WHERE post_id = ? AND user_id = ?',
    [postId, userId]
  );
  return listPieceParticipants(postId);
}

async function clearPieceAttendance(postId) {
  await getPool().query(
    'UPDATE piece_participants SET attendance_status = NULL, attended_at = NULL WHERE post_id = ?',
    [postId]
  );
}

async function listPointAwardedCommentsByPostId(postId) {
  const pool = getPool();
  const [rows] = await pool.query(
    'SELECT id, user_id AS userId FROM comments WHERE post_id = ? AND is_deleted = 0 AND point_awarded = 1',
    [postId]
  );
  return rows;
}

async function listPointAwardedLikesByPostId(postId) {
  const pool = getPool();
  const [rows] = await pool.query(
    'SELECT user_id AS userId, liker_point_awarded AS likerPointAwarded, author_point_awarded AS authorPointAwarded FROM post_likes WHERE post_id = ?',
    [postId]
  );
  return rows;
}

async function clearPostLikePointAwardsByPostId(postId) {
  const pool = getPool();
  await pool.query('UPDATE post_likes SET liker_point_awarded = 0, author_point_awarded = 0 WHERE post_id = ?', [postId]);
}

async function markCommentsDeletedByPostId(postId) {
  const pool = getPool();
  await pool.query('UPDATE comments SET is_deleted = 1, point_awarded = 0 WHERE post_id = ?', [postId]);
}

async function listBestPosts(boardType = 'ALL') {
  const pool = getPool();
  const normalizedBoardType = normalizeBoardFilter(boardType);
  const isMemberWritableBoard = MEMBER_WRITABLE_BOARD_TYPES.includes(normalizedBoardType);
  const boardFilter = normalizedBoardType === 'ALL'
    ? ` AND p.board_type IN (${MEMBER_WRITABLE_BOARD_TYPES.map(() => '?').join(', ')})`
    : ' AND p.board_type = ?';
  const boardParams = normalizedBoardType === 'ALL'
    ? MEMBER_WRITABLE_BOARD_TYPES
    : (isMemberWritableBoard ? [normalizedBoardType] : []);

  if (!boardParams.length) {
    return { daily: [], weekly: [], monthly: [] };
  }

  const selectQuery = `SELECT p.id, p.title, p.content, p.user_id AS userId, p.board_type AS boardType,
            p.is_notice AS isNotice, p.notice_type AS noticeType, p.is_pinned AS isPinned, p.piece_closed_at AS pieceClosedAt,
            p.view_count AS viewCount, p.image_urls AS imageUrls, p.created_at AS createdAt, p.updated_at AS updatedAt,
            CASE WHEN u.withdrawn_at IS NOT NULL THEN '탈퇴한 회원' ELSE COALESCE(p.author_nickname_snapshot, u.nickname, '비회원') END AS authorNickname, CASE WHEN u.withdrawn_at IS NOT NULL THEN COALESCE(u.nickname, p.author_nickname_snapshot) END AS withdrawnAuthorNickname,
            COALESCE(p.author_role_snapshot, u.role, 'MEMBER') AS authorRole,
            COALESCE(p.author_member_type_snapshot, u.member_type, 'MEMBER') AS authorMemberType,
            (
              SELECT ba.plan_type
                FROM business_ads ba
               WHERE ba.owner_user_id = u.id
                 AND ba.registration_status = 'REGISTERED'
                   AND ba.activated_until IS NOT NULL
                   AND ba.activated_until > NOW()
               ORDER BY CASE ba.plan_type WHEN 'PREMIUM' THEN 0 WHEN 'PLUS' THEN 1 ELSE 2 END, ba.display_order ASC, ba.id DESC
               LIMIT 1
            ) AS authorPlanType,
            EXISTS (
              SELECT 1
                FROM business_ads ba
               WHERE ba.owner_user_id = u.id
                 AND ba.registration_status = 'REGISTERED'
                   AND ba.activated_until IS NOT NULL
                   AND ba.activated_until > NOW()
               LIMIT 1
            ) AS authorHasActiveBusinessAd,
            ${AUTHOR_LEVEL_SQL} AS authorLevel,
              ${AUTHOR_ADVERTISER_AD_DAYS_SQL} AS authorAdvertiserAdDays,
            COALESCE(stats.commentCount, 0) AS commentCount,
            COALESCE(stats.likeCount, 0) AS likeCount,
            ((COALESCE(stats.likeCount, 0) * 5) + (COALESCE(stats.commentCount, 0) * 2) + (p.view_count * 0.1)) AS score
     FROM posts p
     LEFT JOIN users u ON u.id = p.user_id
     LEFT JOIN (
       SELECT p2.id,
              COUNT(DISTINCT pl.user_id) AS likeCount,
              (SELECT COUNT(*) FROM comments c WHERE c.post_id = p2.id AND c.is_deleted = 0 AND c.is_hidden = 0) AS commentCount
       FROM posts p2
       LEFT JOIN post_likes pl ON pl.post_id = p2.id
       GROUP BY p2.id
     ) stats ON stats.id = p.id
     WHERE p.is_deleted = 0 AND p.is_notice = 0${boardFilter}`;

  const [todayRows] = await pool.query(
    `${selectQuery}
     AND p.created_at >= DATE_SUB(NOW(), INTERVAL 24 HOUR)
     AND COALESCE(stats.likeCount, 0) >= 3
     ORDER BY score DESC, p.created_at DESC
     LIMIT 5`,
    boardParams
  );

  const [weeklyRows] = await pool.query(
    `${selectQuery}
     AND p.created_at >= DATE_SUB(NOW(), INTERVAL 168 HOUR)
     AND COALESCE(stats.likeCount, 0) >= 5
     ORDER BY score DESC, p.created_at DESC
     LIMIT 3`,
    boardParams
  );

  const [monthlyRows] = await pool.query(
    `${selectQuery}
     AND p.created_at >= DATE_SUB(NOW(), INTERVAL 1 MONTH)
     AND COALESCE(stats.likeCount, 0) >= 5
     ORDER BY score DESC, p.created_at DESC
     LIMIT 1`,
    boardParams
  );

  return {
    daily: todayRows.map((row) => normalizePostImages(row)),
    weekly: weeklyRows.map((row) => normalizePostImages(row)),
    monthly: monthlyRows.map((row) => normalizePostImages(row))
  };
}

module.exports = {
  BOARD_TYPES,
  listPosts,
  findUserAttendancePostForCurrentDbDay,
  findActiveBusinessAdPlanForUser,
  findUserPromotionPostForCurrentDbDay,
  countUserCommentsOnOthersPostsForCurrentDbDay,
  createPost,
  findPostById,
  findPostDetailById,
  findPostDetailBySlug,
  listSeoSitemapPosts,
  countSeoSitemapPosts,
  listSeoRssPosts,
  findAdjacentPosts,
  findPostByIdIncludingDeleted,
  incrementPostViewCount,
  updatePost,
  setPostHidden,
  deletePost,
  updatePostPointAwards,
  listComments,
  listAllCommentsForAdmin,
  findCommentById,
  createComment,
  updateComment,
  findMentionableUserIdsByNicknames,
  syncCommentMentions,
  setCommentHidden,
  deleteComment,
  updateCommentPointAwarded,
  isPostLikedByUser,
  togglePostLike,
  updatePostLikePointAwards,
  listPointAwardedCommentsByPostId,
  listPointAwardedLikesByPostId,
  clearPostLikePointAwardsByPostId,
  markCommentsDeletedByPostId,
  countPieceParticipants,
  closePiecePost,
  listPieceParticipants,
  isPieceParticipant,
  joinPiece,
  cancelPieceJoin,
  checkPieceAttendance,
  clearPieceAttendance,
  listBestPosts
};

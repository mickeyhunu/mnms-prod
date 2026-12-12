/**
 * 파일 역할: postController 관련 HTTP 요청을 처리하고 모델/응답 로직을 조합하는 컨트롤러 파일.
 */
const postModel = require('../models/postModel');
const communityEditLogModel = require('../models/communityEditLogModel');
const { awardPointByAction, revokePointByAction } = require('../models/pointModel');
const {
  deleteS3ObjectsByUrls,
  extractS3KeyFromUrl,
  normalizeExistingFileUrls,
  parseDataUrl,
  uploadDataUrlToS3
} = require('../utils/fileUpload');
const { createSeoSlugWithId } = require('../utils/seoSlug');
const { resolveMemberLevel } = require('../utils/memberLevel');
const { isPieceCancellationLocked } = require('../utils/pieceCancellationPolicy');
const { resolvePieceChatLifecycle } = require('../utils/pieceChatLifecycle');

const BOARD_TYPES = postModel.BOARD_TYPES || {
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

const DEFAULT_PAGE = 0;
const DEFAULT_SIZE = 10;
const MAX_SIZE = 100;
const PREMIUM_DAILY_COMMENT_LIMIT = 5;
const PIECE_MINIMUM_MEMBER_LEVEL = 3;
const PIECE_MINIMUM_TOTAL_POINTS = 400;
const BOARD_LABEL_ALIASES = {
  전체: 'ALL',
  all: 'ALL',
  자유: BOARD_TYPES.FREE,
  자유게시판: BOARD_TYPES.FREE,
  익명: BOARD_TYPES.ANON,
  익명게시판: BOARD_TYPES.ANON,
  후기: BOARD_TYPES.REVIEW,
  후기게시판: BOARD_TYPES.REVIEW,
  썰: BOARD_TYPES.STORY,
  썰게시판: BOARD_TYPES.STORY,
  조각: BOARD_TYPES.PIECE,
  조각게시판: BOARD_TYPES.PIECE,
  출석: BOARD_TYPES.ATTENDANCE,
  출석게시판: BOARD_TYPES.ATTENDANCE,
  질문: BOARD_TYPES.QUESTION,
  질문게시판: BOARD_TYPES.QUESTION,
  이벤트: BOARD_TYPES.EVENT,
  최신정보: BOARD_TYPES.NEWS,
  뉴스: BOARD_TYPES.NEWS,
  '최신정보(뉴스)': BOARD_TYPES.NEWS,
  홍보: BOARD_TYPES.PROMOTION
};


const PIECE_TEMPLATE_START = '<!-- PIECE_TEMPLATE_START -->';
const PIECE_TEMPLATE_END = '<!-- PIECE_TEMPLATE_END -->';

function parsePieceTemplateRows(content) {
  const rawContent = String(content || '');
  const startIndex = rawContent.indexOf(PIECE_TEMPLATE_START);
  const endIndex = rawContent.indexOf(PIECE_TEMPLATE_END);
  if (startIndex === -1 || endIndex === -1 || endIndex < startIndex) return new Map();

  return rawContent
    .slice(startIndex + PIECE_TEMPLATE_START.length, endIndex)
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => line && line !== '[조각 모집 정보]')
    .reduce((rows, line) => {
      const separatorIndex = line.indexOf(':');
      if (separatorIndex === -1) return rows;
      rows.set(line.slice(0, separatorIndex).replace(/^[^\w가-힣]+\s*/, '').trim(), line.slice(separatorIndex + 1).trim());
      return rows;
    }, new Map());
}

function parsePieceOrderedNumber(value) {
  const match = String(value || '').match(/\d+/);
  return match ? Number(match[0]) : null;
}

function getPieceMaximumParticipantCount(content) {
  const rows = parsePieceTemplateRows(content);
  const capacity = rows.get('인원') || '';
  const [, capacityMaxText = ''] = capacity.split('/');
  const capacityMax = parsePieceOrderedNumber(capacityMaxText);
  if (capacityMax !== null) {
    return /이상/.test(capacityMaxText) ? Infinity : Math.max(1, capacityMax);
  }

  const maxMatch = String(content || '').match(/최대\s*(\d+)명?\s*(이상)?/);
  if (!maxMatch) return 1;
  return maxMatch[2] ? Infinity : Math.max(1, Number(maxMatch[1]) || 1);
}

function parsePieceAgeOrder(value) {
  const rawValue = String(value || '');
  const decadeMatch = rawValue.match(/(\d+)대/);
  if (!decadeMatch) return null;
  const phaseOffsetMap = { 초반: 0, 중반: 1, 후반: 2 };
  const phaseMatch = rawValue.match(/(초반|중반|후반)/);
  return Number(decadeMatch[1]) * 10 + (phaseOffsetMap[phaseMatch?.[1]] ?? 0);
}

function parsePieceDateTime(value) {
  const normalized = String(value || '')
    .replace(/년|월/g, '-')
    .replace(/일/g, '')
    .replace(/\s+/g, ' ')
    .trim();
  const match = normalized.match(/^(\d{4})\s*-\s*(\d{1,2})\s*-\s*(\d{1,2})(?:\s+(\d{1,2}):(\d{2}))?.*?(?:UTC|GMT)([+-]\d{2}):(\d{2})/i)
    || normalized.match(/^(\d{4})\s*-\s*(\d{1,2})\s*-\s*(\d{1,2})(?:\s+(\d{1,2}):(\d{2}))?/);
  if (!match) return null;
  const [, year, month, day, hour = '0', minute = '0', offsetHour, offsetMinute] = match;
  const numericValues = [year, month, day, hour, minute].map((item) => Number(item));
  if (numericValues.some((item) => !Number.isInteger(item))) return null;

  const [dateYear, dateMonth, dateDay, dateHour, dateMinute] = numericValues;
  if (offsetHour && offsetMinute) {
    const offsetSign = offsetHour.startsWith('-') ? -1 : 1;
    const offsetMinutes = offsetSign * ((Math.abs(Number(offsetHour)) * 60) + Number(offsetMinute));
    return new Date(Date.UTC(dateYear, dateMonth - 1, dateDay, dateHour, dateMinute) - (offsetMinutes * 60 * 1000));
  }

  const date = new Date(dateYear, dateMonth - 1, dateDay, dateHour, dateMinute);
  return Number.isNaN(date.getTime()) ? null : date;
}

function validatePiecePostContent(content) {
  const rows = parsePieceTemplateRows(content);
  if (!rows.size) return '조각게시판 작성 양식을 확인해주세요.';

  const dateTime = parsePieceDateTime(rows.get('시간') || rows.get('날짜/시간'));
  if (!dateTime || dateTime.getTime() < Date.now()) return '조각 날짜/시간은 현재 이후로 선택해주세요.';

  const capacity = rows.get('인원') || '';
  const [capacityMinText, capacityMaxText] = capacity.split('/');
  const capacityMin = parsePieceOrderedNumber(capacityMinText);
  const capacityMax = parsePieceOrderedNumber(capacityMaxText);
  if (capacityMin === null || capacityMax === null || capacityMin > capacityMax) {
    return '모집 인원은 최소 인원이 최대 인원보다 많을 수 없습니다.';
  }

  const age = rows.get('연령대') || '';
  const [ageMinText, ageMaxText] = age.split('~');
  const ageMin = parsePieceAgeOrder(ageMinText);
  const ageMax = parsePieceAgeOrder(ageMaxText);
  if (ageMin === null || ageMax === null || ageMin > ageMax) {
    return '모집 연령은 최소 연령이 최대 연령보다 높을 수 없습니다.';
  }

  return '';
}


function resolvePieceLifecycle(post, participantCount = null) {
  if (String(post?.boardType || post?.board_type || '').toUpperCase() !== BOARD_TYPES.PIECE) {
    return { isEnded: false, status: '' };
  }

  const lifecycle = resolvePieceChatLifecycle(post, new Date(), participantCount);
  return {
    ...lifecycle,
    status: lifecycle.isCancelled ? '조각취소' : ({ ENDED: '종료', IN_PROGRESS: '진행중', RECRUITING: '모집중' }[lifecycle.status] || ''),
    autoEndsAt: lifecycle.startsAt ? new Date(new Date(lifecycle.startsAt).getTime() + (9 * 60 * 60 * 1000)).toISOString() : null,
    closedAt: post.pieceClosedAt || post.piece_closed_at || null
  };
}

function isPiecePostLocked(post) {
  const pieceLifecycle = resolvePieceLifecycle(post);
  return pieceLifecycle.isInProgress || pieceLifecycle.isEnded;
}

function parsePagination(rawPage, rawSize) {
  const page = Number.parseInt(rawPage, 10);
  const size = Number.parseInt(rawSize, 10);

  return {
    page: Number.isInteger(page) && page >= 0 ? page : DEFAULT_PAGE,
    size: Number.isInteger(size) && size > 0 ? Math.min(size, MAX_SIZE) : DEFAULT_SIZE
  };
}

function parseId(value) {
  const id = Number.parseInt(value, 10);
  return Number.isInteger(id) && id > 0 ? id : null;
}

function parseBoardTypeOrLabel(value) {
  const raw = String(value || '').trim();
  if (!raw) return BOARD_TYPES.FREE;
  return parseBoardTypeValue(raw);
}

function parseBoardType(value) {
  return parseBoardTypeValue(value, { fallback: BOARD_TYPES.FREE });
}

function parseBoardTypeValue(value, { allowAll = true, fallback = BOARD_TYPES.FREE } = {}) {
  const raw = String(value || '').trim();
  const normalized = raw.toUpperCase();
  if (allowAll && normalized === 'ALL') return 'ALL';
  if (Object.values(BOARD_TYPES).includes(normalized)) return normalized;
  const aliased = BOARD_LABEL_ALIASES[raw] || BOARD_LABEL_ALIASES[raw.toLowerCase()];
  if (aliased && (allowAll || aliased !== 'ALL')) return aliased;
  return fallback;
}

function parseWritableBoardType(payload = {}) {
  return parseBoardTypeValue(
    payload.boardType ?? payload.board_type ?? payload.category ?? payload.board,
    { allowAll: false, fallback: null }
  );
}

function isBusinessUser(user) {
  const role = String(user?.role || '').toUpperCase();
  const memberType = String(user?.member_type || user?.memberType || '').toUpperCase();
  return role === 'BUSINESS' || memberType === 'BUSINESS';
}

function isRegularMember(user) {
  const role = String(user?.role || '').toUpperCase();
  const memberType = String(user?.member_type || user?.memberType || '').toUpperCase();
  return role !== 'ADMIN' && role !== 'BUSINESS' && memberType !== 'BUSINESS';
}

function canUsePieceBoard(user) {
  if (!user) return false;
  if (String(user.role || '').toUpperCase() === 'ADMIN') return true;

  const totalPoints = Number(user.total_points ?? user.totalPoints ?? 0);
  const memberLevel = resolveMemberLevel(totalPoints);
  return totalPoints >= PIECE_MINIMUM_TOTAL_POINTS || memberLevel.level >= PIECE_MINIMUM_MEMBER_LEVEL;
}

function getPieceBoardRestrictionMessage(actionLabel) {
  return `조각 ${actionLabel}은 3레벨(단골) 이상 회원만 이용할 수 있습니다.`;
}

function isBusinessAuthorSnapshot(record) {
  const role = String(record?.author_role_snapshot || record?.authorRoleSnapshot || '').toUpperCase();
  const memberType = String(record?.author_member_type_snapshot || record?.authorMemberTypeSnapshot || '').toUpperCase();
  return role === 'BUSINESS' || memberType === 'BUSINESS';
}

function isBusinessUserManagingPreBusinessContent(user, content) {
  return isBusinessUser(user) && !isAdminViewer(user) && !isBusinessAuthorSnapshot(content);
}

function hasAuthorSnapshotMetadata(content) {
  return Object.prototype.hasOwnProperty.call(content || {}, 'author_role_snapshot')
    || Object.prototype.hasOwnProperty.call(content || {}, 'authorRoleSnapshot')
    || Object.prototype.hasOwnProperty.call(content || {}, 'author_member_type_snapshot')
    || Object.prototype.hasOwnProperty.call(content || {}, 'authorMemberTypeSnapshot');
}

function getPreBusinessContentRestrictionMessage(contentType, action) {
  return `광고자 계정은 일반회원으로 작성한 ${contentType}을 ${action}할 수 없습니다.`;
}

function resolvePreBusinessEditRestriction(currentUser, content, contentType) {
  const getAuthorId = contentType === '댓글' ? getCommentAuthorId : getPostAuthorId;
  const isRestricted = Boolean(
    currentUser
    && isSameUserId(getAuthorId(content), currentUser.id)
    && hasAuthorSnapshotMetadata(content)
    && isBusinessUserManagingPreBusinessContent(currentUser, content)
  );

  return {
    isRestricted,
    message: isRestricted ? getPreBusinessContentRestrictionMessage(contentType, '수정') : ''
  };
}

function normalizeAuthorSnapshotValue(value, fallback) {
  const normalized = String(value || fallback || '').trim().toUpperCase();
  return normalized || fallback;
}

function buildAuthorSnapshotForPersist(user) {
  if (!user) return null;
  const role = normalizeAuthorSnapshotValue(user.role, 'MEMBER');
  const memberType = normalizeAuthorSnapshotValue(user.member_type || user.memberType, 'MEMBER');

  if (role !== 'ADMIN' && memberType !== 'BUSINESS' && role !== 'BUSINESS') {
    return null;
  }

  return {
    nickname: String(user.nickname || '').trim() || null,
    role: ['MEMBER', 'BUSINESS', 'ADMIN'].includes(role) ? role : 'MEMBER',
    memberType: memberType === 'BUSINESS' ? 'BUSINESS' : 'MEMBER'
  };
}

function isAdminAuthor(author) {
  return String(author?.authorRole || author?.role || '').toUpperCase() === 'ADMIN';
}

function isAdvertiserAuthor(author) {
  const role = String(author?.authorRole || author?.role || '').toUpperCase();
  const memberType = String(author?.authorMemberType || author?.memberType || author?.member_type || '').toUpperCase();
  return role === 'BUSINESS' || memberType === 'BUSINESS';
}


function parseNoticeType(value) {
  const normalized = String(value || '').toUpperCase();
  if (normalized === 'NOTICE' || normalized === 'IMPORTANT') return normalized;
  return null;
}


function parseNoticeTargetBoards(value, fallbackBoardType = BOARD_TYPES.FREE) {
  const values = Array.isArray(value) ? value : (typeof value === 'string' ? value.split(',') : []);
  const normalized = Array.from(new Set(values
    .map((item) => parseBoardType(item))
    .filter((item) => item !== 'ALL')))
    .slice(0, 1);

  if (normalized.length) return normalized;
  return [parseBoardType(fallbackBoardType)];
}


async function resolveImageUrls(payload) {
  const arrayValue = Array.isArray(payload?.imageUrls)
    ? payload.imageUrls
    : (payload?.imageUrl ? [payload.imageUrl] : []);

  const existingUrls = normalizeExistingFileUrls(arrayValue, { maxCount: 5 });
  const newDataUrls = arrayValue
    .map((url) => String(url || '').trim())
    .filter((url) => parseDataUrl(url)?.mimeType?.startsWith('image/'))
    .slice(0, 5);

  const extensionByMimeType = {
    'image/jpeg': 'jpg',
    'image/png': 'png',
    'image/gif': 'gif',
    'image/webp': 'webp',
    'image/heic': 'heic',
    'image/heif': 'heif'
  };

  const uploadedUrls = [];
  for (const [index, dataUrl] of newDataUrls.entries()) {
    const parsed = parseDataUrl(dataUrl);
    const extension = extensionByMimeType[parsed?.mimeType] || 'jpg';
    const uploadResult = await uploadDataUrlToS3({
      dataUrl,
      fileName: `post-image-${index + 1}.${extension}`,
      folder: 'posts',
      allowedMimeTypes: ['image/jpeg', 'image/png', 'image/gif', 'image/webp', 'image/heic', 'image/heif'],
      maxBytes: 8 * 1024 * 1024
    });
    uploadedUrls.push(uploadResult.url);
  }

  return [...existingUrls, ...uploadedUrls].slice(0, 5);
}

// 웹 에디터로 작성한 게시글 본문은 이 마커로 시작하는 HTML입니다. (프론트 helpers.js의 POST_RICH_CONTENT_MARKER와 동일하게 유지)
const POST_RICH_CONTENT_MARKER = '<!-- MNMS_RICH_CONTENT -->';
const MAX_POST_IMAGE_COUNT = 5;
const POST_IMAGE_MIME_TYPES = ['image/jpeg', 'image/png', 'image/gif', 'image/webp', 'image/heic', 'image/heif'];
const POST_IMAGE_EXTENSION_BY_MIME_TYPE = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/gif': 'gif',
  'image/webp': 'webp',
  'image/heic': 'heic',
  'image/heif': 'heif'
};
// posts.content 컬럼은 TEXT(65,535 bytes)입니다. 이미지가 S3 주소로 치환된 뒤의 크기로 검사합니다.
const MAX_POST_CONTENT_BYTES = 60000;

const MAX_POST_TITLE_LENGTH = 100;
const MAX_COMMENT_LENGTH = 2000;

function getCharacterLength(value) {
  return Array.from(String(value || '')).length;
}

// 리치 본문은 태그·공백을 걷어낸 글자나 이미지가 있어야 내용이 있는 것으로 봅니다.
function hasMeaningfulPostContent(content) {
  const rawContent = String(content || '');
  if (!isRichPostContent(rawContent)) return rawContent.trim().length > 0;
  if (/<img\b/i.test(rawContent)) return true;
  const text = rawContent
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/<[^>]*>/g, '')
    .replace(/&nbsp;|&#160;/gi, ' ')
    .trim();
  return text.length > 0;
}

/** 제목·본문 입력값을 검사하고 앞뒤 공백을 정리한 제목을 돌려줍니다. 문제가 있으면 오류 문구를 돌려줍니다. */
function validatePostInput(title, content) {
  const normalizedTitle = String(title ?? '').trim();
  if (!normalizedTitle || !hasMeaningfulPostContent(content)) {
    return { error: '제목과 내용을 입력해주세요.' };
  }
  if (getCharacterLength(normalizedTitle) > MAX_POST_TITLE_LENGTH) {
    return { error: `제목은 ${MAX_POST_TITLE_LENGTH}자 이하로 입력해주세요.` };
  }
  return { title: normalizedTitle };
}

function validateCommentContent(content) {
  const normalizedContent = String(content ?? '').trim();
  if (!normalizedContent) return { error: '댓글 내용을 입력해주세요.' };
  if (getCharacterLength(normalizedContent) > MAX_COMMENT_LENGTH) {
    return { error: `댓글은 ${MAX_COMMENT_LENGTH}자 이하로 입력해주세요.` };
  }
  return { content: normalizedContent };
}

function createHttpError(status, message) {
  const error = new Error(message);
  error.status = status;
  return error;
}

function isRichPostContent(content) {
  return String(content || '').includes(POST_RICH_CONTENT_MARKER);
}

function readHtmlAttribute(tag, attributeName) {
  const pattern = new RegExp(`\\s${attributeName}\\s*=\\s*(?:"([^"]*)"|'([^']*)'|([^\\s>]+))`, 'i');
  const matched = String(tag || '').match(pattern);
  if (!matched) return '';
  return String(matched[1] ?? matched[2] ?? matched[3] ?? '').trim();
}

/**
 * 리치 본문의 <img>를 정리합니다.
 * - data URL 이미지는 S3에 업로드하고 주소를 치환합니다.
 * - 이미 업로드된(관리 중인 S3) 이미지는 유지합니다.
 * - 그 밖의 외부 이미지는 핫링크/추적 방지를 위해 제거합니다.
 * 반환된 imageUrls는 목록 썸네일·SEO·이미지 정리(삭제)용으로 posts.image_urls에 저장합니다.
 */
async function resolveRichContentImages(content, uploadedUrls = []) {
  const rawContent = String(content || '');
  const imageTags = rawContent.match(/<img\b[^>]*>/gi) || [];
  const keptImageCount = imageTags.filter((tag) => {
    const src = readHtmlAttribute(tag, 'src');
    return parseDataUrl(src)?.mimeType?.startsWith('image/') || Boolean(extractS3KeyFromUrl(src));
  }).length;
  if (keptImageCount > MAX_POST_IMAGE_COUNT) {
    throw createHttpError(400, `이미지는 최대 ${MAX_POST_IMAGE_COUNT}개까지 첨부할 수 있습니다.`);
  }

  const imageUrls = [];
  let resolvedContent = '';
  let lastIndex = 0;
  const imageTagPattern = /<img\b[^>]*>/gi;
  let matched;

  while ((matched = imageTagPattern.exec(rawContent)) !== null) {
    const tag = matched[0];
    resolvedContent += rawContent.slice(lastIndex, matched.index);
    lastIndex = matched.index + tag.length;

    const src = readHtmlAttribute(tag, 'src');
    const parsedDataUrl = parseDataUrl(src);
    let nextSrc = '';

    if (parsedDataUrl?.mimeType?.startsWith('image/')) {
      const extension = POST_IMAGE_EXTENSION_BY_MIME_TYPE[parsedDataUrl.mimeType] || 'jpg';
      try {
        const uploadResult = await uploadDataUrlToS3({
          dataUrl: src,
          fileName: `post-image-${imageUrls.length + 1}.${extension}`,
          folder: 'posts',
          allowedMimeTypes: POST_IMAGE_MIME_TYPES,
          maxBytes: 8 * 1024 * 1024
        });
        nextSrc = uploadResult.url;
        uploadedUrls.push(uploadResult.url);
      } catch (error) {
        throw createHttpError(400, `이미지 업로드에 실패했습니다. ${error.message || ''}`.trim());
      }
    } else if (extractS3KeyFromUrl(src)) {
      nextSrc = src;
    }

    if (!nextSrc) continue;

    const style = readHtmlAttribute(tag, 'style').replace(/"/g, '');
    imageUrls.push(nextSrc);
    resolvedContent += `<img src="${nextSrc.replace(/"/g, '%22')}"${style ? ` style="${style}"` : ''}>`;
  }
  resolvedContent += rawContent.slice(lastIndex);

  if (Buffer.byteLength(resolvedContent, 'utf8') > MAX_POST_CONTENT_BYTES) {
    throw createHttpError(400, '본문 서식이 너무 많아 저장할 수 없습니다. 내용을 줄여주세요.');
  }

  return { content: resolvedContent, imageUrls };
}

/**
 * 게시글 본문/이미지를 저장 가능한 형태로 정리합니다.
 * 리치 본문이면 본문 안의 이미지가 곧 첨부 이미지이고, 기존 평문 본문이면 imageUrls 필드를 그대로 처리합니다.
 */
async function resolvePostContentAndImages(content, payload, uploadedUrls = []) {
  if (isRichPostContent(content)) {
    return resolveRichContentImages(content, uploadedUrls);
  }
  const imageUrls = await resolveImageUrls(payload);
  return { content, imageUrls };
}

function extractImageUrlsFromPost(post) {
  if (!post) return [];

  if (Array.isArray(post.imageUrls)) {
    return normalizeExistingFileUrls(post.imageUrls, { maxCount: 5 });
  }

  if (typeof post.image_urls === 'string') {
    try {
      const parsed = JSON.parse(post.image_urls);
      return normalizeExistingFileUrls(parsed, { maxCount: 5 });
    } catch (error) {
      return [];
    }
  }

  if (typeof post.imageUrls === 'string') {
    try {
      const parsed = JSON.parse(post.imageUrls);
      return normalizeExistingFileUrls(parsed, { maxCount: 5 });
    } catch (error) {
      return normalizeExistingFileUrls([post.imageUrls], { maxCount: 5 });
    }
  }

  return normalizeExistingFileUrls([post.imageUrl], { maxCount: 5 });
}

function getPostAuthorId(post) {
  return post?.user_id ?? post?.userId;
}

function getCommentAuthorId(comment) {
  return comment?.userId ?? comment?.user_id;
}

function getCommentParentId(comment) {
  return comment?.parentId ?? comment?.parent_id;
}

function isAdminViewer(user) {
  return String(user?.role || '').toUpperCase() === 'ADMIN';
}

function isSameUserId(left, right) {
  if (left == null || right == null) return false;
  return Number(left) === Number(right);
}

function getSecretThreadOwnerId(comment) {
  return comment?.secretThreadOwnerId ?? comment?.secret_thread_owner_id;
}

function canParticipateInSecretComment(comment, post, currentUser) {
  if (!currentUser) return false;

  const currentUserId = currentUser.id;
  return isSameUserId(currentUserId, getCommentAuthorId(comment))
    || isSameUserId(currentUserId, getPostAuthorId(post))
    || isSameUserId(currentUserId, getSecretThreadOwnerId(comment));
}


function stripSecretThreadMetadata(comment) {
  const sanitized = { ...comment };
  delete sanitized.secretThreadOwnerId;
  delete sanitized.secret_thread_owner_id;
  return sanitized;
}

function canViewSecretComment(comment, post, currentUser) {
  if (!comment.isSecret) {
    return true;
  }

  return canParticipateInSecretComment(comment, post, currentUser) || isAdminViewer(currentUser);
}

function isPromotionBoardPost(post) {
  const boardType = parseBoardType(post?.boardType || post?.board_type);
  return boardType === BOARD_TYPES.PROMOTION;
}

function isPromotionPostOwner(post, user) {
  return isSameUserId(user?.id, getPostAuthorId(post));
}

function canBusinessUserCommentOnPost(post, user) {
  if (!isBusinessUser(user)) {
    return true;
  }

  return !isPromotionBoardPost(post) || isPromotionPostOwner(post, user);
}

function canReplyToComment(comment, post, currentUser) {
  if (!currentUser || comment.isDeleted || comment.isHidden || isHiddenPost(post)) {
    return false;
  }

  if (!canBusinessUserCommentOnPost(post, currentUser)) {
    return false;
  }

  if (!comment.isSecret) {
    return true;
  }

  return canParticipateInSecretComment(comment, post, currentUser);
}

function canReportComment(comment, post, currentUser) {
  if (!currentUser || comment.isDeleted || comment.isHidden || isHiddenPost(post)) {
    return false;
  }

  if (isSameUserId(currentUser.id, getCommentAuthorId(comment))) {
    return false;
  }

  if (!comment.isSecret) {
    return true;
  }

  return isSameUserId(currentUser.id, getPostAuthorId(post))
    || isSameUserId(currentUser.id, getSecretThreadOwnerId(comment));
}

function annotateSecretThreadOwnerIds(comments = []) {
  const commentMap = new Map();

  comments.forEach((comment) => {
    commentMap.set(Number(comment.id), comment);
  });

  const resolveSecretThreadOwnerId = (comment, visiting = new Set()) => {
    if (!comment || !comment.isSecret) return null;
    if (Object.prototype.hasOwnProperty.call(comment, 'secretThreadOwnerId')) {
      return comment.secretThreadOwnerId;
    }

    if (visiting.has(Number(comment.id))) {
      comment.secretThreadOwnerId = getCommentAuthorId(comment);
      return comment.secretThreadOwnerId;
    }

    visiting.add(Number(comment.id));
    const parentId = getCommentParentId(comment);
    const parentComment = parentId ? commentMap.get(Number(parentId)) : null;
    const parentSecretThreadOwnerId = parentComment && parentComment.isSecret
      ? resolveSecretThreadOwnerId(parentComment, visiting)
      : null;

    comment.secretThreadOwnerId = parentSecretThreadOwnerId ?? getCommentAuthorId(comment);
    visiting.delete(Number(comment.id));
    return comment.secretThreadOwnerId;
  };

  comments.forEach((comment) => {
    comment.secretThreadOwnerId = comment.isSecret ? resolveSecretThreadOwnerId(comment) : null;
  });

  return comments;
}


function getRequestOrigin(req) {
  const forwardedHost = String(req.get('x-forwarded-host') || '').split(',')[0].trim();
  const host = forwardedHost || req.get('host');
  if (!host) return '';

  const forwardedProto = String(req.get('x-forwarded-proto') || '').split(',')[0].trim();
  const protocol = forwardedProto || req.protocol || 'http';
  return `${protocol}://${host}`;
}

function createPostDetailUrl(req, post) {
  const slug = createSeoSlugWithId(post?.title || '', post?.id, 'post');
  const path = `/post-detail/${encodeURIComponent(slug)}`;
  const origin = getRequestOrigin(req);
  return origin ? `${origin}${path}` : path;
}

function attachPostDetailUrl(req, post) {
  if (!post) return post;
  return {
    ...post,
    url: createPostDetailUrl(req, post)
  };
}

function formatAnonymousAuthorNickname(nickname, currentUser) {
  const trimmedNickname = String(nickname || '').trim();
  if (!isAdminViewer(currentUser) || !trimmedNickname || trimmedNickname === '익명') {
    return '익명';
  }

  return `익명(${trimmedNickname})`;
}

// 탈퇴 회원은 일반 회원에게 '탈퇴한 회원'으로만 보이고(사진·레벨 제외), 관리자에게만 실제 닉네임을 보여줍니다.
function resolveWithdrawnAuthorNickname(item, currentUser) {
  const { withdrawnAuthorNickname, ...rest } = item;
  if (!withdrawnAuthorNickname) return rest;

  if (isAdminViewer(currentUser)) {
    rest.authorNickname = withdrawnAuthorNickname;
  } else {
    rest.authorProfileImageUrl = '';
    rest.authorLevel = null;
  }
  return rest;
}

/**
 * 익명·비밀·삭제 처리로 작성자를 감춘 글/댓글에서 회원 번호를 지웁니다.
 * 회원 번호가 남아 있으면 공개 프로필의 id와 대조해 작성자를 알아낼 수 있기 때문입니다.
 * 화면은 isAuthor(본인 여부)와 hasMemberAuthor(회원 작성 여부)로 동작합니다.
 */
function concealAuthorIdentity(item, currentUser) {
  const authorId = item.userId ?? item.user_id ?? item.authorId;
  const concealed = {
    ...item,
    isAuthor: isSameUserId(currentUser?.id, authorId),
    hasMemberAuthor: authorId != null,
    userId: null,
    authorLevel: null,
    authorProfileImageUrl: ''
  };
  delete concealed.user_id;
  delete concealed.authorId;
  return concealed;
}

function sanitizePostForViewer(post, currentUser = null) {
  if (!post) return post;

  const normalized = {
    ...resolveWithdrawnAuthorNickname(post, currentUser),
    boardType: parseBoardType(post.boardType),
    isNotice: Boolean(post.isNotice),
    isPinned: Boolean(post.isPinned),
    isHidden: Boolean(post.isHidden),
    isDeleted: Boolean(post.isDeleted || post.is_deleted),
    noticeType: parseNoticeType(post.noticeType),
    noticeTargetBoards: Array.isArray(post.noticeTargetBoards) ? post.noticeTargetBoards.map((board) => parseBoardType(board)) : []
  };

  if (normalized.boardType === BOARD_TYPES.PIECE && post.pieceParticipantCount !== undefined) {
    const lifecycle = resolvePieceLifecycle(normalized, Number(post.pieceParticipantCount || 0));
    normalized.pieceStatus = lifecycle.status;
    normalized.isPieceEnded = lifecycle.isEnded;
    normalized.isPieceCancelled = lifecycle.isCancelled;
  }

  if (normalized.isHidden && !canViewHiddenPost(post, currentUser)) {
    normalized.content = '관리자에 의해 제한된 게시글입니다.';
    normalized.imageUrls = [];
    normalized.imageUrl = null;
  }

  normalized.authorIsBusiness = isAdvertiserAuthor(normalized);
  const isAnonymousAuthor = normalized.boardType === BOARD_TYPES.ANON
    && !normalized.authorIsBusiness
    && !isAdminAuthor(normalized);
  if (isAnonymousAuthor) {
    normalized.authorNickname = formatAnonymousAuthorNickname(normalized.authorNickname, currentUser);
    normalized.authorProfileImageUrl = '';
  }

  const editRestriction = resolvePreBusinessEditRestriction(currentUser, normalized, '게시글');
  normalized.isPreBusinessEditRestricted = editRestriction.isRestricted;
  normalized.preBusinessEditRestrictionMessage = editRestriction.message;

  if (isAnonymousAuthor && !isAdminViewer(currentUser)) {
    return concealAuthorIdentity(normalized, currentUser);
  }

  return normalized;
}

function isHiddenPost(post) {
  return Boolean(post?.is_hidden || post?.isHidden);
}

// 가려진 글은 관리자와 글쓴이 본인만 열람할 수 있습니다.
function canViewHiddenPost(post, currentUser) {
  return isAdminViewer(currentUser) || isSameUserId(currentUser?.id, post?.user_id ?? post?.userId);
}

const HIDDEN_POST_READ_ONLY_MESSAGE = '관리자에 의해 제한된 게시글은 열람만 할 수 있습니다.';
const HIDDEN_COMMENT_READ_ONLY_MESSAGE = '관리자에 의해 제한된 댓글은 수정하거나 삭제할 수 없습니다.';

function ensurePostAccessible(post, currentUser, res) {
  if (!isHiddenPost(post) || canViewHiddenPost(post, currentUser)) {
    return true;
  }

  res.status(403).json({ message: '제한된 게시글입니다.' });
  return false;
}

function sanitizeCommentForViewer(comment, post, currentUser) {
  const normalized = {
    ...resolveWithdrawnAuthorNickname(comment, currentUser),
    isSecret: Boolean(comment.isSecret),
    isHidden: Boolean(comment.isHidden),
    isDeleted: Boolean(comment.isDeleted)
  };

  normalized.canReply = canReplyToComment(normalized, post, currentUser);
  normalized.canReport = canReportComment(normalized, post, currentUser);

  const editRestriction = resolvePreBusinessEditRestriction(currentUser, normalized, '댓글');
  normalized.isPreBusinessEditRestricted = editRestriction.isRestricted;
  normalized.preBusinessEditRestrictionMessage = editRestriction.message;

  const isAdminUser = isAdminViewer(currentUser);

  normalized.authorIsBusiness = isAdvertiserAuthor(normalized);

  const isAnonymousAuthor = (post.board_type === BOARD_TYPES.ANON || post.boardType === BOARD_TYPES.ANON)
    && !normalized.authorIsBusiness
    && !isAdminAuthor(normalized);
  if (isAnonymousAuthor) {
    normalized.authorNickname = formatAnonymousAuthorNickname(normalized.authorNickname, currentUser);
    normalized.authorProfileImageUrl = '';
  }

  if (isAdminUser) {
    return stripSecretThreadMetadata(normalized);
  }

  const canViewSecret = canViewSecretComment(normalized, post, currentUser);

  if (normalized.isDeleted) {
    return stripSecretThreadMetadata(concealAuthorIdentity({
      ...normalized,
      content: '삭제된 댓글입니다.',
      authorNickname: '알 수 없음'
    }, currentUser));
  }

  if (normalized.isHidden) {
    // 비밀댓글이 가려져도 볼 권한이 없는 사람에게는 작성자를 드러내지 않습니다.
    const hiddenComment = {
      ...normalized,
      content: '관리자에 의해 제한된 댓글입니다.',
      authorProfileImageUrl: ''
    };
    if (!canViewSecret) {
      return stripSecretThreadMetadata(concealAuthorIdentity({ ...hiddenComment, authorNickname: '비공개' }, currentUser));
    }
    return stripSecretThreadMetadata(isAnonymousAuthor ? concealAuthorIdentity(hiddenComment, currentUser) : hiddenComment);
  }

  if (canViewSecret) {
    return stripSecretThreadMetadata(isAnonymousAuthor ? concealAuthorIdentity(normalized, currentUser) : normalized);
  }

  return stripSecretThreadMetadata(concealAuthorIdentity({
    ...normalized,
    content: '비밀댓글입니다.',
    authorNickname: '비공개'
  }, currentUser));
}

async function listPosts(req, res, next) {
  try {
    const { page, size } = parsePagination(req.query.page, req.query.size);
    const keyword = typeof req.query.keyword === 'string' ? req.query.keyword.trim() : '';
    const searchType = typeof req.query.search === 'string' ? req.query.search : 'bbs_title';
    const boardType = parseBoardType(req.query.boardType || 'ALL');
    const excludeAdminAuthors = String(req.query.excludeAdminAuthors || '').toLowerCase() === 'true';
    const { rows, total } = await postModel.listPosts(page, size, {
      keyword,
      searchType,
      boardType,
      excludeAdminAuthors,
      includeDeleted: isAdminViewer(req.user)
    });
    const normalizedRows = rows.map((item) => attachPostDetailUrl(req, sanitizePostForViewer(item, req.user)));
    res.json({ content: normalizedRows, totalElements: total, page, size, totalPages: Math.ceil(total / size) });
  } catch (error) {
    next(error);
  }
}


async function searchPostsBySignal(req, res, next) {
  try {
    const { page, size, boardType: rawBoardType, board, category, keyword: rawKeyword, title } = req.query;
    const pagination = parsePagination(page, size);
    const boardType = parseBoardTypeOrLabel(rawBoardType || board || category);
    const keyword = String(rawKeyword || title || '').trim();

    if (!keyword) {
      return res.status(400).json({ message: '게시글 제목 검색어가 필요합니다.' });
    }

    const { rows, total } = await postModel.listPosts(pagination.page, pagination.size, {
      keyword,
      searchType: 'bbs_title',
      boardType,
      includeDeleted: isAdminViewer(req.user)
    });
    const normalizedRows = rows.map((item) => attachPostDetailUrl(req, sanitizePostForViewer(item, req.user)));

    return res.json({
      boardType,
      keyword,
      content: normalizedRows,
      totalElements: total,
      page: pagination.page,
      size: pagination.size,
      totalPages: Math.ceil(total / pagination.size)
    });
  } catch (error) {
    return next(error);
  }
}

async function listBestPosts(req, res, next) {
  try {
    const boardType = parseBoardType(req.query.boardType || 'ALL');
    const result = await postModel.listBestPosts(boardType);
    const normalizeRows = (rows = []) => rows.map((item) => sanitizePostForViewer(item, req.user));

    res.json({
      daily: normalizeRows(result.daily),
      weekly: normalizeRows(result.weekly),
      monthly: normalizeRows(result.monthly)
    });
  } catch (error) {
    next(error);
  }
}


async function resolvePostIdForDetail(req) {
  const directId = parseId(req.params.id);
  if (directId) return directId;

  const slug = String(req.params.slug || '').trim();
  if (!slug) return null;

  const post = await postModel.findPostDetailBySlug(slug, { includeDeleted: isAdminViewer(req.user) });
  return post?.id || null;
}

function getParticipantProfileImageUrl(participant = {}) {
  return participant.profileImageUrl || participant.profile_image_url || '';
}

function getParticipantProfileIntroduction(participant = {}) {
  return participant.profileIntroduction || participant.profile_introduction || '';
}

async function getPost(req, res, next) {
  try {
    const postId = await resolvePostIdForDetail(req);
    if (!postId) return res.status(400).json({ message: '유효하지 않은 게시글 주소입니다.' });

    const post = await postModel.findPostById(postId, { includeDeleted: isAdminViewer(req.user) });
    if (!post) return res.status(404).json({ message: '게시글을 찾을 수 없습니다.' });
    if (!ensurePostAccessible(post, req.user, res)) return;

    await postModel.incrementPostViewCount(postId);

    const postDetail = await postModel.findPostDetailById(postId, { includeDeleted: isAdminViewer(req.user) });
    const comments = annotateSecretThreadOwnerIds(await postModel.listComments(postId));
    const visibleComments = comments.map((comment) => sanitizeCommentForViewer(comment, post, req.user));
    const adjacentPosts = await postModel.findAdjacentPosts(postId);
    const pieceParticipants = String(postDetail?.boardType || '').toUpperCase() === BOARD_TYPES.PIECE
      ? await postModel.listPieceParticipants(postId)
      : [];
    const pieceLifecycle = resolvePieceLifecycle(postDetail, pieceParticipants.length);
    if (pieceLifecycle.isCancelled) {
      await postModel.clearPieceAttendance(postId);
      pieceParticipants.forEach((participant) => { participant.attendedAt = null; });
    }

    const isLiked = req.user
      ? await postModel.isPostLikedByUser(postId, req.user.id)
      : false;

    res.json({
      ...sanitizePostForViewer(postDetail, req.user),
      isLiked,
      comments: visibleComments,
      pieceParticipants: pieceParticipants.map((participant) => ({
        userId: participant.userId,
        nickname: participant.nickname,
        profileImageUrl: getParticipantProfileImageUrl(participant),
        profileIntroduction: getParticipantProfileIntroduction(participant),
        joinedAt: participant.joinedAt,
        attendedAt: participant.attendedAt
      })),
      isPieceParticipant: req.user ? pieceParticipants.some((participant) => Number(participant.userId) === Number(req.user.id)) : false,
      pieceStatus: pieceLifecycle.status,
      isPieceEnded: pieceLifecycle.isEnded,
      isPieceCancelled: pieceLifecycle.isCancelled,
      pieceStartsAt: pieceLifecycle.startsAt,
      pieceAutoEndsAt: pieceLifecycle.autoEndsAt,
      pieceClosedAt: pieceLifecycle.closedAt,
      previousPost: adjacentPosts.previous,
      nextPost: adjacentPosts.next
    });
  } catch (error) {
    next(error);
  }
}


function serializePieceParticipants(participants = [], currentUser = null) {
  return participants.map((participant) => ({
    userId: participant.userId,
    nickname: participant.nickname,
    profileImageUrl: getParticipantProfileImageUrl(participant),
    profileIntroduction: getParticipantProfileIntroduction(participant),
    joinedAt: participant.joinedAt,
    attendedAt: participant.attendedAt,
    isCurrentUser: currentUser ? Number(participant.userId) === Number(currentUser.id) : false
  }));
}

async function resolveJoinablePiecePost(req, res) {
  const postId = parseId(req.params.id);
  if (!postId) {
    res.status(400).json({ message: '유효하지 않은 게시글 ID입니다.' });
    return null;
  }

  const post = await postModel.findPostById(postId);
  if (!post) {
    res.status(404).json({ message: '게시글을 찾을 수 없습니다.' });
    return null;
  }

  if (String(post.board_type || '').toUpperCase() !== BOARD_TYPES.PIECE) {
    res.status(400).json({ message: '조각게시판 게시글만 참여할 수 있습니다.' });
    return null;
  }

  if (post.is_hidden) {
    res.status(403).json({ message: '관리자에 의해 제한된 조각은 참여할 수 없습니다.' });
    return null;
  }

  const participantCount = await postModel.countPieceParticipants(post.id);
  const lifecycle = resolvePieceLifecycle(post, participantCount);
  if (lifecycle.isEnded) {
    if (lifecycle.isCancelled) await postModel.clearPieceAttendance(post.id);
    res.status(400).json({ message: lifecycle.isCancelled ? '최소 인원 미달로 취소된 조각입니다.' : '종료된 조각입니다.' });
    return null;
  }

  return post;
}

async function joinPiece(req, res, next) {
  try {
    if (!req.user) return res.status(401).json({ message: '인증이 필요합니다.' });
    const post = await resolveJoinablePiecePost(req, res);
    if (!post) return;
    if (!isRegularMember(req.user)) {
      return res.status(403).json({ message: '조각은 일반회원만 참여할 수 있습니다.' });
    }
    if (!canUsePieceBoard(req.user)) {
      return res.status(403).json({ message: getPieceBoardRestrictionMessage('참여') });
    }
    if (Number(post.user_id) === Number(req.user.id)) {
      return res.status(400).json({ message: '조각장은 이미 참여중입니다.' });
    }

    const maxParticipants = getPieceMaximumParticipantCount(post.content || '');
    const participants = await postModel.joinPiece(post.id, req.user.id, maxParticipants);
    res.json({ pieceParticipants: serializePieceParticipants(participants, req.user), isPieceParticipant: true });
  } catch (error) {
    if (error?.code === 'PIECE_FULL') {
      return res.status(409).json({ message: '조각 참여 가능 인원이 모두 찼습니다.' });
    }
    if (error?.code === 'PIECE_EXPELLED') {
      return res.status(403).json({ message: error.message });
    }
    next(error);
  }
}

async function cancelPieceJoin(req, res, next) {
  try {
    if (!req.user) return res.status(401).json({ message: '인증이 필요합니다.' });
    const post = await resolveJoinablePiecePost(req, res);
    if (!post) return;
    if (Number(post.user_id) === Number(req.user.id)) {
      return res.status(400).json({ message: '조각장은 참여를 취소할 수 없습니다.' });
    }
    const pieceLifecycle = resolvePieceLifecycle(post);
    if (isPieceCancellationLocked(pieceLifecycle.startsAt)) {
      return res.status(409).json({ message: '조각 시작 10분 전부터는 참여를 취소할 수 없습니다.' });
    }

    const participants = await postModel.cancelPieceJoin(post.id, req.user.id);
    res.json({ pieceParticipants: serializePieceParticipants(participants, req.user), isPieceParticipant: false });
  } catch (error) {
    next(error);
  }
}

async function checkPieceAttendance(req, res, next) {
  try {
    if (!req.user) return res.status(401).json({ message: '인증이 필요합니다.' });
    const post = await resolveJoinablePiecePost(req, res);
    if (!post) return;
    if (Number(post.user_id) !== Number(req.user.id)) {
      return res.status(403).json({ message: '조각장만 출석 체크를 할 수 있습니다.' });
    }

    const participantUserId = parseId(req.params.userId);
    if (!participantUserId) return res.status(400).json({ message: '유효하지 않은 참여자 ID입니다.' });
    const isParticipant = await postModel.isPieceParticipant(post.id, participantUserId);
    if (!isParticipant) return res.status(404).json({ message: '참여자를 찾을 수 없습니다.' });

    const participants = await postModel.checkPieceAttendance(post.id, participantUserId);
    res.json({ pieceParticipants: serializePieceParticipants(participants, req.user) });
  } catch (error) {
    next(error);
  }
}


async function closePiece(req, res, next) {
  try {
    if (!req.user) return res.status(401).json({ message: '인증이 필요합니다.' });
    const post = await resolveJoinablePiecePost(req, res);
    if (!post) return;
    if (Number(post.user_id) !== Number(req.user.id)) {
      return res.status(403).json({ message: '조각장만 조각을 종료할 수 있습니다.' });
    }

    const updatedPost = await postModel.closePiecePost(post.id);
    const participants = await postModel.listPieceParticipants(post.id);
    const pieceLifecycle = resolvePieceLifecycle(updatedPost);
    res.json({
      ...updatedPost,
      pieceParticipants: serializePieceParticipants(participants, req.user),
      pieceStatus: pieceLifecycle.status,
      isPieceEnded: pieceLifecycle.isEnded,
      pieceStartsAt: pieceLifecycle.startsAt,
      pieceAutoEndsAt: pieceLifecycle.autoEndsAt,
      pieceClosedAt: pieceLifecycle.closedAt
    });
  } catch (error) {
    next(error);
  }
}

async function toggleLike(req, res, next) {
  try {
    if (!req.user) return res.status(401).json({ message: '인증이 필요합니다.' });

    const postId = parseId(req.params.id);
    if (!postId) return res.status(400).json({ message: '유효하지 않은 게시글 ID입니다.' });

    const post = await postModel.findPostById(postId);
    if (!post) return res.status(404).json({ message: '게시글을 찾을 수 없습니다.' });
    if (post.is_hidden) return res.status(403).json({ message: '관리자에 의해 제한된 게시글은 추천할 수 없습니다.' });

    const result = await postModel.togglePostLike(postId, req.user.id);

    if (result.isLiked) {
      const likePointResult = await awardPointByAction(req.user.id, 'LIKE_POST');
      let authorPointAwarded = false;

      if (Number(post.user_id) !== Number(req.user.id)) {
        const receivePointResult = await awardPointByAction(post.user_id, 'RECEIVE_POST_LIKE');
        authorPointAwarded = receivePointResult.awarded;
      }

      await postModel.updatePostLikePointAwards(postId, req.user.id, {
        likerPointAwarded: likePointResult.awarded,
        authorPointAwarded
      });
    } else {
      if (result.likerPointAwarded) {
        await revokePointByAction(req.user.id, 'LIKE_POST');
      }

      if (result.authorPointAwarded && Number(post.user_id) !== Number(req.user.id)) {
        await revokePointByAction(post.user_id, 'RECEIVE_POST_LIKE');
      }
    }

    res.json(result);
  } catch (error) {
    next(error);
  }
}

async function createPost(req, res, next) {
  try {
    if (!req.user) return res.status(401).json({ message: '인증이 필요합니다.' });

    const { content } = req.body;
    const postInput = validatePostInput(req.body.title, content);
    if (postInput.error) return res.status(400).json({ message: postInput.error });
    const { title } = postInput;
    const boardType = parseWritableBoardType(req.body);
    if (!boardType) {
      return res.status(400).json({ message: '게시판을 선택해주세요.' });
    }
    const isAdmin = req.user.role === 'ADMIN';
    if (!isAdmin && boardType === BOARD_TYPES.EVENT) {
      return res.status(403).json({ message: '이벤트게시판은 관리자만 글을 작성할 수 있습니다.' });
    }
    if (!isAdmin && boardType === BOARD_TYPES.NEWS) {
      return res.status(403).json({ message: '뉴스게시판은 관리자만 글을 작성할 수 있습니다.' });
    }
    if (!isAdmin && !isBusinessUser(req.user) && boardType === BOARD_TYPES.PROMOTION) {
      return res.status(403).json({ message: '홍보게시판은 광고자 또는 관리자만 글을 작성할 수 있습니다.' });
    }
    if (isBusinessUser(req.user) && boardType !== BOARD_TYPES.PROMOTION) {
      return res.status(403).json({ message: '광고자 계정은 홍보게시판에만 글을 작성할 수 있습니다.' });
    }
    if (!isAdmin && isBusinessUser(req.user) && boardType === BOARD_TYPES.PROMOTION) {
      const activePlanType = String(await postModel.findActiveBusinessAdPlanForUser(req.user.id) || '').toUpperCase();
      if (activePlanType !== 'PREMIUM') {
        return res.status(403).json({ message: '홍보게시글은 활성화된 프리미엄 광고 기간에만 작성할 수 있습니다.' });
      }

      const existingPromotionPost = await postModel.findUserPromotionPostForCurrentDbDay(req.user.id);
      if (existingPromotionPost) {
        return res.status(409).json({ message: '홍보게시글은 활성화 기간동안 하루에 한 번만 작성할 수 있습니다.' });
      }
    }
    if (boardType === BOARD_TYPES.PIECE) {
      if (!canUsePieceBoard(req.user)) {
        return res.status(403).json({ message: getPieceBoardRestrictionMessage('게시글 작성') });
      }

      const pieceValidationError = validatePiecePostContent(content);
      if (pieceValidationError) return res.status(400).json({ message: pieceValidationError });
    }
    if (boardType === BOARD_TYPES.ATTENDANCE) {
      const existingAttendancePost = await postModel.findUserAttendancePostForCurrentDbDay(req.user.id);
      if (existingAttendancePost) {
        return res.status(409).json({ message: '출석게시판은 하루에 한 번만 글을 작성할 수 있습니다.' });
      }
    }
    const isNotice = isAdmin ? Boolean(req.body.isNotice) : false;
    const noticeType = isNotice ? parseNoticeType(req.body.noticeType) || 'NOTICE' : null;
    const isPinned = isNotice && isAdmin ? Boolean(req.body.isPinned) : false;
    const noticeTargetBoards = isNotice
      ? parseNoticeTargetBoards(req.body.noticeTargetBoards, boardType)
      : [];
    const uploadedRichImageUrls = [];
    const resolvedPostBody = await resolvePostContentAndImages(content, req.body, uploadedRichImageUrls);
    let postId;
    try {
      postId = await postModel.createPost({
        userId: req.user.id,
        authorSnapshot: buildAuthorSnapshotForPersist(req.user),
        title,
        content: resolvedPostBody.content,
        boardType,
        imageUrls: resolvedPostBody.imageUrls,
        isNotice,
        noticeType,
        isPinned,
        noticeTargetBoards
      });
    } catch (error) {
      await deleteS3ObjectsByUrls(uploadedRichImageUrls);
      throw error;
    }
    const post = await postModel.findPostById(postId);
    const createPostPointResult = await awardPointByAction(req.user.id, 'CREATE_POST');
    let reviewBonusAwarded = false;

    if (boardType === BOARD_TYPES.REVIEW) {
      const reviewBonusResult = await awardPointByAction(req.user.id, 'CREATE_REVIEW_BONUS');
      reviewBonusAwarded = reviewBonusResult.awarded;
    }

    await postModel.updatePostPointAwards(postId, {
      createPointAwarded: createPostPointResult.awarded,
      reviewBonusPointAwarded: reviewBonusAwarded
    });

    res.status(201).json({ success: true, post });
  } catch (error) {
    next(error);
  }
}

async function updatePost(req, res, next) {
  try {
    const postId = parseId(req.params.id);
    if (!postId) return res.status(400).json({ message: '유효하지 않은 게시글 ID입니다.' });

    const post = await postModel.findPostById(postId);
    if (!post) return res.status(404).json({ message: '게시글을 찾을 수 없습니다.' });
    if (!req.user || (!isSameUserId(post.user_id, req.user.id) && !isAdminViewer(req.user))) {
      return res.status(403).json({ message: '수정 권한이 없습니다.' });
    }
    if (isHiddenPost(post) && !isAdminViewer(req.user)) {
      return res.status(403).json({ message: HIDDEN_POST_READ_ONLY_MESSAGE });
    }
    if (isSameUserId(post.user_id, req.user.id) && isBusinessUserManagingPreBusinessContent(req.user, post)) {
      return res.status(403).json({ message: getPreBusinessContentRestrictionMessage('게시글', '수정') });
    }
    if (Boolean(post.is_notice)) {
      return res.status(403).json({ message: '공지글/필독글은 관리자 페이지에서만 수정할 수 있습니다.' });
    }
    const currentBoardType = parseBoardType(post.board_type || post.boardType);
    const requestedBoardValue = req.body.boardType ?? req.body.board_type ?? req.body.category ?? req.body.board;
    const requestedBoardType = requestedBoardValue == null
      ? currentBoardType
      : parseWritableBoardType(req.body);
    if (!requestedBoardType) {
      return res.status(400).json({ message: '게시판을 선택해주세요.' });
    }
    if (!isAdminViewer(req.user) && requestedBoardType === BOARD_TYPES.EVENT) {
      return res.status(403).json({ message: '이벤트게시판은 관리자만 글을 수정할 수 있습니다.' });
    }
    if (!isAdminViewer(req.user) && requestedBoardType === BOARD_TYPES.NEWS) {
      return res.status(403).json({ message: '뉴스게시판은 관리자만 글을 수정할 수 있습니다.' });
    }
    if (currentBoardType === BOARD_TYPES.PIECE && isPiecePostLocked(post)) {
      return res.status(409).json({ message: '진행중이거나 종료된 조각글은 수정할 수 없습니다.' });
    }
    if (!isAdminViewer(req.user) && !isBusinessUser(req.user) && requestedBoardType === BOARD_TYPES.PROMOTION) {
      return res.status(403).json({ message: '홍보게시판은 광고자 또는 관리자만 이용할 수 있습니다.' });
    }
    if (isBusinessUser(req.user) && requestedBoardType !== BOARD_TYPES.PROMOTION) {
      return res.status(403).json({ message: '광고자 계정은 홍보게시판 글만 수정할 수 있습니다.' });
    }

    const previousImageUrls = extractImageUrlsFromPost(post);

    const postInput = validatePostInput(req.body.title ?? post.title, req.body.content ?? post.content);
    if (postInput.error) return res.status(400).json({ message: postInput.error });
    const nextTitle = postInput.title;
    const requestedContent = req.body.content ?? post.content;
    if (requestedBoardType === BOARD_TYPES.PIECE) {
      if (!canUsePieceBoard(req.user)) {
        return res.status(403).json({ message: getPieceBoardRestrictionMessage('게시글 수정') });
      }
      const pieceValidationError = validatePiecePostContent(requestedContent);
      if (pieceValidationError) return res.status(400).json({ message: pieceValidationError });
    }
    const uploadedRichImageUrls = [];
    const resolvedPostBody = await resolvePostContentAndImages(requestedContent, req.body, uploadedRichImageUrls);
    const nextContent = resolvedPostBody.content;
    const nextImageUrls = resolvedPostBody.imageUrls;
    const hasPostBodyChanged = String(nextTitle) !== String(post.title)
      || String(nextContent) !== String(post.content);

    if (hasPostBodyChanged) {
      await communityEditLogModel.cleanupExpiredEditLogs();
      await communityEditLogModel.createPostEditLog({
        postId,
        editorUserId: req.user.id,
        previousTitle: post.title,
        previousContent: post.content,
        nextTitle,
        nextContent
      });
    }

    try {
      await postModel.updatePost(postId, {
        title: nextTitle,
        content: nextContent,
        imageUrls: nextImageUrls,
        boardType: requestedBoardType,
        isNotice: req.user.role === 'ADMIN' ? Boolean(req.body.isNotice) : Boolean(post.is_notice),
        noticeType: req.user.role === 'ADMIN'
          ? (Boolean(req.body.isNotice) ? (parseNoticeType(req.body.noticeType) || 'NOTICE') : null)
          : post.notice_type,
        isPinned: req.user.role === 'ADMIN'
          ? (Boolean(req.body.isNotice) && Boolean(req.body.isPinned))
          : Boolean(post.is_pinned),
        noticeTargetBoards: req.user.role === 'ADMIN'
          ? (Boolean(req.body.isNotice)
            ? parseNoticeTargetBoards(req.body.noticeTargetBoards, requestedBoardType)
            : [])
          : parseNoticeTargetBoards(post.notice_target_boards || post.noticeTargetBoards, post.board_type || post.boardType)
      });
    } catch (error) {
      await deleteS3ObjectsByUrls(uploadedRichImageUrls);
      throw error;
    }

    const removedImageUrls = previousImageUrls.filter((url) => !nextImageUrls.includes(url));
    await deleteS3ObjectsByUrls(removedImageUrls);

    const updated = await postModel.findPostById(postId);
    res.json({ success: true, post: updated });
  } catch (error) {
    next(error);
  }
}

async function deletePost(req, res, next) {
  try {
    const postId = parseId(req.params.id);
    if (!postId) return res.status(400).json({ message: '유효하지 않은 게시글 ID입니다.' });

    const post = await postModel.findPostByIdIncludingDeleted(postId);
    if (!post) return res.status(404).json({ message: '게시글을 찾을 수 없습니다.' });
    if (post.is_deleted) return res.status(400).json({ message: '이미 삭제된 게시글입니다.' });
    if (Boolean(post.is_notice)) {
      return res.status(403).json({ message: '공지글/필독글은 관리자 페이지에서만 삭제할 수 있습니다.' });
    }
    if (!req.user || (!isSameUserId(post.user_id, req.user.id) && !isAdminViewer(req.user))) {
      return res.status(403).json({ message: '삭제 권한이 없습니다.' });
    }
    if (isHiddenPost(post) && !isAdminViewer(req.user)) {
      return res.status(403).json({ message: HIDDEN_POST_READ_ONLY_MESSAGE });
    }
    if (isSameUserId(post.user_id, req.user.id) && isBusinessUserManagingPreBusinessContent(req.user, post)) {
      return res.status(403).json({ message: getPreBusinessContentRestrictionMessage('게시글', '삭제') });
    }
    if (String(post.board_type || '').toUpperCase() === BOARD_TYPES.PIECE) {
      if (isPiecePostLocked(post)) {
        return res.status(409).json({ message: '진행중이거나 종료된 조각글은 삭제할 수 없습니다.' });
      }
      const pieceParticipantCount = await postModel.countPieceParticipants(postId);
      if (pieceParticipantCount > 0) {
        return res.status(409).json({ message: '참여자가 있는 조각글은 삭제할 수 없습니다.' });
      }
    }

    const likes = await postModel.listPointAwardedLikesByPostId(postId);
    for (const like of likes) {
      if (like.likerPointAwarded) {
        await revokePointByAction(like.userId, 'LIKE_POST');
      }

      if (like.authorPointAwarded && Number(post.user_id) !== Number(like.userId)) {
        await revokePointByAction(post.user_id, 'RECEIVE_POST_LIKE');
      }
    }

    const comments = await postModel.listPointAwardedCommentsByPostId(postId);
    for (const comment of comments) {
      await revokePointByAction(comment.userId, 'CREATE_COMMENT');
    }

    if (post.create_point_awarded) {
      await revokePointByAction(post.user_id, 'CREATE_POST');
    }

    if (post.review_bonus_point_awarded) {
      await revokePointByAction(post.user_id, 'CREATE_REVIEW_BONUS');
    }

    await postModel.clearPostLikePointAwardsByPostId(postId);
    await postModel.markCommentsDeletedByPostId(postId);
    await postModel.deletePost(postId, req.user.id);

    res.json({ success: true });
  } catch (error) {
    next(error);
  }
}

async function listComments(req, res, next) {
  try {
    const postId = parseId(req.params.postId);
    if (!postId) return res.status(400).json({ message: '유효하지 않은 게시글 ID입니다.' });

    const post = await postModel.findPostById(postId, { includeDeleted: isAdminViewer(req.user) });
    if (!post) return res.status(404).json({ message: '게시글을 찾을 수 없습니다.' });
    if (!ensurePostAccessible(post, req.user, res)) return;

    const comments = annotateSecretThreadOwnerIds(await postModel.listComments(postId));
    const visibleComments = comments.map((comment) => sanitizeCommentForViewer(comment, post, req.user));
    res.json(visibleComments);
  } catch (error) {
    next(error);
  }
}

async function createComment(req, res, next) {
  try {
    if (!req.user) return res.status(401).json({ message: '인증이 필요합니다.' });

    const postId = parseId(req.params.postId);
    if (!postId) return res.status(400).json({ message: '유효하지 않은 게시글 ID입니다.' });

    const post = await postModel.findPostById(postId);
    if (!post) return res.status(404).json({ message: '게시글을 찾을 수 없습니다.' });
    if (post.is_hidden) return res.status(403).json({ message: '관리자에 의해 제한된 게시글에는 댓글을 작성할 수 없습니다.' });
    if (!canBusinessUserCommentOnPost(post, req.user)) {
      return res.status(403).json({ message: '광고자 계정은 다른 광고자의 홍보게시글에 댓글을 작성할 수 없습니다.' });
    }
    const isOwnPromotionPost = isPromotionBoardPost(post) && isPromotionPostOwner(post, req.user);
    if (isBusinessUser(req.user)) {
      const activePlanType = String(await postModel.findActiveBusinessAdPlanForUser(req.user.id) || '').toUpperCase();
      if (activePlanType !== 'PREMIUM') {
        return res.status(403).json({ message: '댓글은 활성화된 프리미엄 광고 기간에만 작성할 수 있습니다.' });
      }

      if (!isOwnPromotionPost) {
        const dailyCommentCount = await postModel.countUserCommentsOnOthersPostsForCurrentDbDay(req.user.id);
        if (dailyCommentCount >= PREMIUM_DAILY_COMMENT_LIMIT) {
          return res.status(409).json({ message: `다른 사람의 게시글에는 하루에 ${PREMIUM_DAILY_COMMENT_LIMIT}번까지 댓글을 작성할 수 있습니다.` });
        }
      }
    }

    const { parentId: rawParentId, isSecret } = req.body;
    const commentInput = validateCommentContent(req.body.content);
    if (commentInput.error) return res.status(400).json({ message: commentInput.error });
    const { content } = commentInput;

    const parentId = rawParentId == null ? null : parseId(rawParentId);
    if (rawParentId != null && !parentId) {
      return res.status(400).json({ message: '유효하지 않은 부모 댓글 ID입니다.' });
    }

    let parentComment = null;
    if (parentId) {
      const existingComments = annotateSecretThreadOwnerIds(await postModel.listComments(postId));
      parentComment = existingComments.find((comment) => Number(comment.id) === Number(parentId));
      if (!parentComment) {
        return res.status(400).json({ message: '같은 게시글의 댓글에만 답글을 작성할 수 있습니다.' });
      }

      if (parentComment.isHidden) {
        return res.status(403).json({ message: '관리자에 의해 제한된 댓글에는 답글을 작성할 수 없습니다.' });
      }

      const normalizedParent = {
        userId: getCommentAuthorId(parentComment),
        isSecret: Boolean(parentComment.isSecret),
        isDeleted: Boolean(parentComment.isDeleted),
        secretThreadOwnerId: getSecretThreadOwnerId(parentComment)
      };

      if (!canReplyToComment(normalizedParent, post, req.user)) {
        return res.status(403).json({ message: '답글 작성 권한이 없습니다.' });
      }
    }

    const secretCommentRequested = Boolean(isSecret);
    const inheritedSecretFromParent = Boolean(parentComment && parentComment.isSecret);
    const shouldCreateSecretComment = secretCommentRequested || inheritedSecretFromParent;

    if (isBusinessUser(req.user) && secretCommentRequested && !inheritedSecretFromParent) {
      return res.status(400).json({ message: '광고자 계정은 비밀댓글을 사용할 수 없습니다.' });
    }

    const commentId = await postModel.createComment({
      postId,
      userId: req.user.id,
      authorSnapshot: buildAuthorSnapshotForPersist(req.user),
      content,
      parentId,
      isSecret: shouldCreateSecretComment
    });
    const pointResult = await awardPointByAction(req.user.id, 'CREATE_COMMENT');
    await postModel.updateCommentPointAwarded(commentId, pointResult.awarded);
    await syncCommentMentionNotifications(commentId, content, req.user.id);

    const comments = annotateSecretThreadOwnerIds(await postModel.listComments(postId));
    const visibleComments = comments.map((comment) => sanitizeCommentForViewer(comment, post, req.user));
    res.status(201).json({ success: true, comments: visibleComments });
  } catch (error) {
    next(error);
  }
}


const COMMENT_MENTION_PATTERN = /(^|[^\w가-힣])@([A-Za-z0-9가-힣_]{2,20})/g;
const MAX_COMMENT_MENTIONS = 10;

function extractMentionNicknames(content) {
  const nicknames = new Set();
  const text = String(content || '');
  COMMENT_MENTION_PATTERN.lastIndex = 0;
  let match;
  while ((match = COMMENT_MENTION_PATTERN.exec(text)) !== null) {
    nicknames.add(match[2]);
    if (nicknames.size >= MAX_COMMENT_MENTIONS) break;
  }
  return [...nicknames];
}

async function syncCommentMentionNotifications(commentId, content, authorUserId) {
  try {
    const nicknames = extractMentionNicknames(content);
    const mentionedUserIds = nicknames.length
      ? await postModel.findMentionableUserIdsByNicknames(nicknames, authorUserId ?? null)
      : [];
    await postModel.syncCommentMentions(commentId, mentionedUserIds);
  } catch (error) {
    console.error('[comment-mentions] failed to sync mentions', { commentId, message: error?.message });
  }
}

async function updateComment(req, res, next) {
  try {
    if (!req.user) return res.status(401).json({ message: '인증이 필요합니다.' });

    const commentId = parseId(req.params.commentId);
    if (!commentId) return res.status(400).json({ message: '유효하지 않은 댓글 ID입니다.' });

    const comment = await postModel.findCommentById(commentId);
    if (!comment) return res.status(404).json({ message: '댓글을 찾을 수 없습니다.' });

    if (!isSameUserId(comment.user_id, req.user.id) && !isAdminViewer(req.user)) {
      return res.status(403).json({ message: '수정 권한이 없습니다.' });
    }

    if (isSameUserId(comment.user_id, req.user.id) && isBusinessUserManagingPreBusinessContent(req.user, comment)) {
      return res.status(403).json({ message: getPreBusinessContentRestrictionMessage('댓글', '수정') });
    }

    if (comment.is_deleted) {
      return res.status(400).json({ message: '삭제된 댓글은 수정할 수 없습니다.' });
    }

    if (comment.is_hidden && !isAdminViewer(req.user)) {
      return res.status(403).json({ message: HIDDEN_COMMENT_READ_ONLY_MESSAGE });
    }

    const post = await postModel.findPostById(comment.post_id);
    if (!post) return res.status(404).json({ message: '게시글을 찾을 수 없습니다.' });
    if (isHiddenPost(post) && !isAdminViewer(req.user)) {
      return res.status(403).json({ message: HIDDEN_POST_READ_ONLY_MESSAGE });
    }

    const commentInput = validateCommentContent(req.body.content);
    if (commentInput.error) return res.status(400).json({ message: commentInput.error });
    const { content } = commentInput;

    if (String(comment.content || '') !== content) {
      await communityEditLogModel.cleanupExpiredEditLogs();
      await communityEditLogModel.createCommentEditLog({
        commentId,
        editorUserId: req.user.id,
        previousContent: comment.content,
        nextContent: content
      });
    }

    await postModel.updateComment(commentId, content);
    await syncCommentMentionNotifications(commentId, content, comment.user_id);
    const comments = annotateSecretThreadOwnerIds(await postModel.listComments(comment.post_id));
    const visibleComments = comments.map((item) => sanitizeCommentForViewer(item, post, req.user));
    res.json({ success: true, comments: visibleComments });
  } catch (error) {
    next(error);
  }
}

async function deleteComment(req, res, next) {
  try {
    if (!req.user) return res.status(401).json({ message: '인증이 필요합니다.' });

    const commentId = parseId(req.params.commentId);
    if (!commentId) return res.status(400).json({ message: '유효하지 않은 댓글 ID입니다.' });

    const comment = await postModel.findCommentById(commentId);
    if (!comment) return res.status(404).json({ message: '댓글을 찾을 수 없습니다.' });

    if (!isSameUserId(comment.user_id, req.user.id) && !isAdminViewer(req.user)) {
      return res.status(403).json({ message: '삭제 권한이 없습니다.' });
    }

    if (isSameUserId(comment.user_id, req.user.id) && isBusinessUserManagingPreBusinessContent(req.user, comment)) {
      return res.status(403).json({ message: getPreBusinessContentRestrictionMessage('댓글', '삭제') });
    }

    if (comment.is_deleted) {
      return res.status(400).json({ message: '이미 삭제된 댓글입니다.' });
    }

    if (comment.is_hidden && !isAdminViewer(req.user)) {
      return res.status(403).json({ message: HIDDEN_COMMENT_READ_ONLY_MESSAGE });
    }

    const post = await postModel.findPostById(comment.post_id);
    if (!post) return res.status(404).json({ message: '게시글을 찾을 수 없습니다.' });
    if (isHiddenPost(post) && !isAdminViewer(req.user)) {
      return res.status(403).json({ message: HIDDEN_POST_READ_ONLY_MESSAGE });
    }

    if (comment.point_awarded) {
      await revokePointByAction(comment.user_id, 'CREATE_COMMENT');
      await postModel.updateCommentPointAwarded(commentId, false);
    }

    await postModel.deleteComment(commentId);
    const comments = annotateSecretThreadOwnerIds(await postModel.listComments(comment.post_id));
    const visibleComments = comments.map((item) => sanitizeCommentForViewer(item, post, req.user));
    res.json({ success: true, comments: visibleComments });
  } catch (error) {
    next(error);
  }
}

module.exports = {
  listPosts,
  searchPostsBySignal,
  listBestPosts,
  getPost,
  createPost,
  updatePost,
  deletePost,
  toggleLike,
  joinPiece,
  cancelPieceJoin,
  checkPieceAttendance,
  closePiece,
  listComments,
  createComment,
  updateComment,
  deleteComment
};

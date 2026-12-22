/**
 * 파일 역할: userController 관련 HTTP 요청을 처리하고 모델/응답 로직을 조합하는 컨트롤러 파일.
 */
const {
  getUserActivityStats,
  getUserCumulativeBusinessAdDays,
  getUserDailyActivityStats,
  getUserPointHistories,
  getUserActivityDetails,
  getUserNotifications,
  getUserNotificationReadMap,
  markNotificationsAsRead,
  getUserReadPostIdSet,
  markPostsAsRead,
  findByNicknameExceptUser,
  updateUserProfile,
  withdrawUserById,
  findById,
  findPublicProfileByNickname,
  getBusinessProfileByUserId,
  upsertBusinessProfileByUserId
} = require('../models/userModel');
const { resolveMemberLevel, resolveAdvertiserAdDayLevel, MEMBER_LEVELS, ADVERTISER_AD_DAY_LEVELS } = require('../utils/memberLevel');
const { POINT_RULES } = require('../models/pointModel');
const { STAMP_TYPES, createStampPaymentOrder, getStampPaymentOrder, attachStampPaymentRequest, markStampPaymentOrderFailed, getUserStampBalance, getUserStampHistories, getUserStampPaymentHistories, getUserUnpaidStampPayments, closeUnpaidStampPayment } = require('../models/stampModel');
const { beginStampPaymentCancel, settleStampPaymentCancel, createStampRefundRequest, attachRefundOptions } = require('../models/stampRefundModel');
const { getPayappConfig, normalizeMobilePhone, requestPayappPayment, cancelPayappPayment } = require('../utils/payapp');
const { createStampEventRequest, listOwnerStampEventRequests, countOwnerPendingStampEventRequests, reviewStampEventRequest } = require('../models/stampEventRequestModel');
const supportModel = require('../models/supportModel');
const adminModel = require('../models/adminModel');
const bannerAuctionModel = require('../models/bannerAuctionModel');
const liveModel = require('../models/liveModel');
const wikiQuestionModel = require('../models/wikiQuestionModel');
const attendanceCommentModel = require('../models/attendanceCommentModel');
const adminMessageModel = require('../models/adminMessageModel');
const { deleteS3ObjectsByUrls, parseDataUrl, uploadDataUrlToS3 } = require('../utils/fileUpload');
const {
  collectBusinessInfoImageUrls,
  deleteUnreferencedBusinessInfoImages,
  deleteUploadedBusinessInfoImagesOnFailure,
  parseBusinessInfoValue,
  uploadBusinessInfoDataUrlImages
} = require('../utils/businessProfileImages');
const { createSeoSlugWithId } = require('../utils/seoSlug');
const { validateNickname } = require('../utils/nicknamePolicy');
const { validatePassword } = require('../utils/authPolicy');
const { hashPassword } = require('../utils/passwordHasher');
const sharp = require('sharp');


const NTS_BUSINESS_STATUS_API_URL = 'https://api.odcloud.kr/api/nts-businessman/v1/status';
const MIN_STAMP_EVENT_COUNT = 5;

function normalizeBusinessAdPlanTypePayload(planType) {
  return adminModel.normalizeBusinessAdPlanType(planType);
}

function normalizeBusinessRegistrationNumber(value) {
  return String(value || '').replace(/\D/g, '').slice(0, 10);
}

function formatBusinessRegistrationNumber(value) {
  const digits = normalizeBusinessRegistrationNumber(value);
  return [digits.slice(0, 3), digits.slice(3, 5), digits.slice(5, 10)].filter(Boolean).join('-');
}

function resolveBusinessRegistrationServiceKey() {
  const serviceKey = String(
    process.env.NTS_BUSINESS_API_SERVICE_KEY
    || process.env.NTS_BUSINESSMAN_API_SERVICE_KEY
    || process.env.BUSINESS_REGISTRATION_SERVICE_KEY
    || ''
  ).trim();

  try {
    return decodeURIComponent(serviceKey);
  } catch (error) {
    return serviceKey;
  }
}

function resolveNtsBusinessStatus(data = {}) {
  const statusCode = String(data.b_stt_cd || '').trim();
  const statusName = String(data.b_stt || '').trim();
  const taxType = String(data.tax_type || '').trim();
  const isNotRegistered = /등록되지 않은/u.test(taxType);
  const isActive = statusCode === '01';

  return {
    valid: Boolean(isActive && !isNotRegistered),
    statusCode,
    statusName,
    taxType,
    message: isActive && !isNotRegistered
      ? `유효한 사업자등록번호입니다.${statusName ? ` (${statusName})` : ''}`
      : '국세청에 등록된 계속사업자 번호가 아닙니다.'
  };
}

async function verifyBusinessRegistrationNumberWithNts(businessNumber) {
  const serviceKey = resolveBusinessRegistrationServiceKey();
  if (!serviceKey) {
    const error = new Error('사업자등록번호 검증 API 키가 설정되지 않았습니다.');
    error.status = 503;
    throw error;
  }

  const endpoint = new URL(NTS_BUSINESS_STATUS_API_URL);
  endpoint.searchParams.set('serviceKey', serviceKey);

  const response = await fetch(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ b_no: [businessNumber] })
  });

  let payload = {};
  try {
    payload = await response.json();
  } catch (error) {
    payload = {};
  }

  if (!response.ok) {
    const error = new Error(payload?.message || '사업자등록번호 검증 API 호출에 실패했습니다.');
    error.status = 502;
    error.payload = payload;
    throw error;
  }

  const result = Array.isArray(payload?.data) ? payload.data[0] : null;
  if (!result) {
    const error = new Error('사업자등록번호 검증 API 응답을 확인할 수 없습니다.');
    error.status = 502;
    error.payload = payload;
    throw error;
  }

  return resolveNtsBusinessStatus(result);
}

const AD_REGISTRATION_STATUSES = new Set(['UNREGISTERED', 'DRAFT', 'REGISTERED']);
const BUSINESS_IMAGE_PLACEHOLDER = '등록할 이미지를 선택해주세요.';
const BUSINESS_IMAGE_OCR_VALID_STATUS = 'valid';
const BUSINESS_IMAGE_OCR_REVIEW_REQUESTED_STATUS = 'review_requested';
const BUSINESS_AD_DEFAULT_IMAGE_URL = '/src/assets/image/ad-profile-default.webp';

function isBusinessAdDefaultImageUrl(imageUrl = '') {
  return String(imageUrl || '').trim() === BUSINESS_AD_DEFAULT_IMAGE_URL;
}

const BUSINESS_AD_IMAGE_MIME_TYPES = ['image/jpeg', 'image/png', 'image/gif', 'image/webp', 'image/heic', 'image/heif'];
const BUSINESS_AD_IMAGE_MAX_BYTES = 8 * 1024 * 1024;
const BUSINESS_AD_DESCRIPTION_IMAGE_LIMIT = 20;
const USER_PROFILE_IMAGE_MIME_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/heic', 'image/heif'];
const USER_PROFILE_IMAGE_MAX_BYTES = 5 * 1024 * 1024;

function isDataUrlImage(value = '') {
  return Boolean(parseDataUrl(value)?.mimeType?.startsWith('image/'));
}

function getImageExtensionFromDataUrl(dataUrl = '') {
  const mimeType = parseDataUrl(dataUrl)?.mimeType || 'image/jpeg';
  const extensionByMimeType = {
    'image/jpeg': 'jpg',
    'image/png': 'png',
    'image/webp': 'webp',
    'image/heic': 'heic',
    'image/heif': 'heif'
  };
  return extensionByMimeType[mimeType] || 'jpg';
}


async function assertStillProfileImageDataUrl(dataUrl = '') {
  const parsed = parseDataUrl(dataUrl);
  if (!parsed) throw new Error('지원하지 않는 프로필 이미지 형식입니다.');
  if (parsed.mimeType === 'image/gif') throw new Error('움직이는 프로필 이미지는 등록할 수 없습니다.');

  const imageBuffer = Buffer.from(parsed.base64Body || '', 'base64');
  const metadata = await sharp(imageBuffer, { animated: true }).metadata();
  const frameCount = Number(metadata.pages || 1);
  if (frameCount > 1) throw new Error('움직이는 프로필 이미지는 등록할 수 없습니다.');
}

function extractImageSrcsFromHtml(html = '') {
  const imageSrcs = new Set();
  const imageSrcPattern = /<img\b[^>]*\bsrc=["']([^"']+)["'][^>]*>/gi;
  let matched;

  while ((matched = imageSrcPattern.exec(String(html || ''))) !== null) {
    const imageSrc = String(matched[1] || '').trim();
    if (imageSrc) imageSrcs.add(imageSrc);
  }

  return [...imageSrcs];
}

function collectBusinessAdImageUrls(...ads) {
  const urls = new Set();

  for (const ad of ads) {
    const representativeImageUrl = String(ad?.imageUrl || '').trim();
    if (representativeImageUrl && !isBusinessAdDefaultImageUrl(representativeImageUrl) && !isDataUrlImage(representativeImageUrl)) {
      urls.add(representativeImageUrl);
    }

    extractImageSrcsFromHtml(ad?.description).forEach((imageUrl) => {
      if (!isDataUrlImage(imageUrl)) urls.add(imageUrl);
    });
  }

  return [...urls];
}

async function uploadBusinessAdDataUrlImage(dataUrl, { fileName, folder, uploadedUrls }) {
  const uploaded = await uploadDataUrlToS3({
    dataUrl,
    fileName,
    folder,
    allowedMimeTypes: BUSINESS_AD_IMAGE_MIME_TYPES,
    maxBytes: BUSINESS_AD_IMAGE_MAX_BYTES
  });
  uploadedUrls.push(uploaded.url);
  return uploaded.url;
}

async function resolveBusinessAdImageUrl(imageUrl = '', uploadedUrls = []) {
  const normalizedImageUrl = String(imageUrl || '').trim();
  if (!isDataUrlImage(normalizedImageUrl)) return normalizedImageUrl;

  return uploadBusinessAdDataUrlImage(normalizedImageUrl, {
    fileName: `ad-profile-image.${getImageExtensionFromDataUrl(normalizedImageUrl)}`,
    folder: 'ads',
    uploadedUrls
  });
}

async function uploadBusinessAdDescriptionImages(description = '', uploadedUrls = []) {
  const pendingDataUrls = [];
  const descriptionWithPlaceholders = String(description || '').replace(/(src=["'])(data:[^"']+)(["'])/gi, (matched, prefix, dataUrl, suffix) => {
    if (!isDataUrlImage(dataUrl)) return matched;
    if (pendingDataUrls.length >= BUSINESS_AD_DESCRIPTION_IMAGE_LIMIT) {
      throw new Error(`상세정보 이미지는 최대 ${BUSINESS_AD_DESCRIPTION_IMAGE_LIMIT}개까지 등록할 수 있습니다.`);
    }

    const placeholder = `__PENDING_BUSINESS_AD_IMAGE_${pendingDataUrls.length}__`;
    pendingDataUrls.push(dataUrl);
    return `${prefix}${placeholder}${suffix}`;
  });

  const uploadedUrlsByIndex = [];
  for (const [index, dataUrl] of pendingDataUrls.entries()) {
    uploadedUrlsByIndex[index] = await uploadBusinessAdDataUrlImage(dataUrl, {
      fileName: `ad-profile-description-${index + 1}.${getImageExtensionFromDataUrl(dataUrl)}`,
      folder: 'ads/description',
      uploadedUrls
    });
  }

  return uploadedUrlsByIndex.reduce(
    (resolvedDescription, uploadedUrl, index) => resolvedDescription.replace(`__PENDING_BUSINESS_AD_IMAGE_${index}__`, uploadedUrl),
    descriptionWithPlaceholders
  );
}

async function resolveBusinessAdImages({ imageUrl = '', description = '' }, uploadedUrls = []) {
  const resolvedImageUrl = await resolveBusinessAdImageUrl(imageUrl, uploadedUrls);
  const resolvedDescription = await uploadBusinessAdDescriptionImages(description, uploadedUrls);

  return {
    imageUrl: resolvedImageUrl,
    description: resolvedDescription
  };
}

async function deleteUnreferencedBusinessAdImages(previousAd, nextAd) {
  const previousUrls = collectBusinessAdImageUrls(previousAd);
  if (!previousUrls.length) return [];

  const retainedUrls = new Set(collectBusinessAdImageUrls(nextAd));
  const removableUrls = previousUrls.filter((url) => !retainedUrls.has(url));
  if (!removableUrls.length) return [];

  return deleteS3ObjectsByUrls(removableUrls);
}

function normalizeRegistrationStatus(value, fallback = 'UNREGISTERED') {
  const status = String(value || '').trim().toUpperCase();
  return AD_REGISTRATION_STATUSES.has(status) ? status : fallback;
}

function normalizeBusinessProfileRegistrationStatus(value, fallback = 'UNREGISTERED') {
  const status = String(value || '').trim().toUpperCase();
  if (status === 'REGISTERED' || status === 'UNREGISTERED') return status;
  return fallback;
}

function isBusinessProfileRegistrationStatusAllowed(value) {
  const status = String(value || '').trim().toUpperCase();
  return status === 'REGISTERED' || status === 'UNREGISTERED';
}

function normalizeBusinessProfileApprovalStatus(value, fallback = 'PENDING') {
  const status = String(value || '').trim().toUpperCase();
  if (status === 'PENDING' || status === 'APPROVED' || status === 'REJECTED') return status;
  return fallback;
}

function isBusinessProfilePendingReview(profile, user) {
  if (!profile) return false;

  const registrationStatus = normalizeBusinessProfileRegistrationStatus(profile.registrationStatus, 'UNREGISTERED');
  const approvalStatus = normalizeBusinessProfileApprovalStatus(profile.approvalStatus, 'PENDING');
  const memberType = String(user?.member_type || user?.memberType || '').trim().toUpperCase();

  return memberType !== 'BUSINESS' && registrationStatus === 'REGISTERED' && approvalStatus === 'PENDING';
}

function hasSubmittedBusinessImage(businessInfo = {}, imageNameKey) {
  const imageName = String(businessInfo?.[imageNameKey] || '').trim();
  return Boolean(imageName && imageName !== BUSINESS_IMAGE_PLACEHOLDER);
}

function hasValidBusinessImageInspection(businessInfo = {}, imageNameKey, statusKey) {
  if (!hasSubmittedBusinessImage(businessInfo, imageNameKey)) return false;
  const status = String(businessInfo?.[statusKey] || '').trim();
  return status === BUSINESS_IMAGE_OCR_VALID_STATUS || status === BUSINESS_IMAGE_OCR_REVIEW_REQUESTED_STATUS;
}

function hasBlockedBusinessImageInspection(businessInfo = {}) {
  const licenseBlocked = hasSubmittedBusinessImage(businessInfo, 'licenseImageName')
    && !hasValidBusinessImageInspection(businessInfo, 'licenseImageName', 'licenseImageOcrStatus');
  const permitBlocked = hasSubmittedBusinessImage(businessInfo, 'permitImageName')
    && !hasValidBusinessImageInspection(businessInfo, 'permitImageName', 'permitImageOcrStatus');

  return licenseBlocked || permitBlocked;
}

function isCompleteBusinessAdPayload(payload = {}) {
  const requiredValues = [
    payload.businessName,
    payload.managerName,
    payload.managerContact,
    payload.title,
    payload.region,
    payload.district,
    payload.category,
    payload.openHour,
    payload.closeHour,
    payload.description
  ];
  return requiredValues.every((value) => String(value || '').trim());
}

function pickTrimmedText(body, key, fallback = '') {
  if (!body || !Object.prototype.hasOwnProperty.call(body, key)) return fallback;
  return String(body[key] || '').trim();
}

function normalizeBooleanPayload(value, fallback = false) {
  if (value === undefined || value === null || value === '') return fallback;
  if (typeof value === 'boolean') return value;
  if (typeof value === 'number') return value === 1;
  const normalized = String(value || '').trim().toLowerCase();
  if (['1', 'true', 'y', 'yes', 'on'].includes(normalized)) return true;
  if (['0', 'false', 'n', 'no', 'off'].includes(normalized)) return false;
  return fallback;
}

function normalizePositiveIntPayload(value, fallback = 0) {
  const normalized = Number.parseInt(String(value || '').replace(/\D/g, ''), 10);
  return Number.isInteger(normalized) && normalized > 0 ? normalized : fallback;
}

function getBusinessAdStampEventError({ useStampEvent, stampEventDescription, stampEventCount }) {
  if (!useStampEvent) return '';
  if (!String(stampEventDescription || '').trim()) {
    return '스탬프 이벤트 설명을 입력해주세요.';
  }
  if (!Number.isInteger(Number(stampEventCount)) || Number(stampEventCount) < MIN_STAMP_EVENT_COUNT) {
    return `스탬프 이벤트는 스탬프 ${MIN_STAMP_EVENT_COUNT}개부터 설정할 수 있습니다.`;
  }
  return '';
}

function stableBusinessInfoStringify(value) {
  if (Array.isArray(value)) {
    return `[${value.map(stableBusinessInfoStringify).join(',')}]`;
  }
  if (value && typeof value === 'object') {
    return `{${Object.keys(value).sort().map((key) => `${JSON.stringify(key)}:${stableBusinessInfoStringify(value[key])}`).join(',')}}`;
  }
  return JSON.stringify(value ?? '');
}

function hasBusinessInfoChanged(previousInfo, nextInfo) {
  return stableBusinessInfoStringify(parseBusinessInfoValue(previousInfo)) !== stableBusinessInfoStringify(parseBusinessInfoValue(nextInfo));
}



function isBusinessProfileRegisteredForAdActivation(profile = {}) {
  if (!profile) return false;
  const registrationStatus = normalizeBusinessProfileRegistrationStatus(profile.registrationStatus, 'UNREGISTERED');
  const approvalStatus = normalizeBusinessProfileApprovalStatus(profile.approvalStatus, 'PENDING');
  const businessInfo = parseBusinessInfoValue(profile.lastApprovedBusinessInfo || profile.businessInfo);
  return registrationStatus === 'REGISTERED'
    && approvalStatus === 'APPROVED'
    && Boolean(String(businessInfo.businessNumber || '').trim())
    && Boolean(String(businessInfo.businessName || '').trim());
}

async function hasCurrentlyVisibleBusinessAd(ownerUserId) {
  const ads = await adminModel.listBusinessAdsByOwner(ownerUserId);
  return ads.some((ad) => Boolean(ad.isCurrentlyVisible));
}

function isNicknameChangeLocked(lastChangedAt) {
  if (!lastChangedAt) return false;
  const nextAllowedAt = new Date(lastChangedAt);
  nextAllowedAt.setDate(nextAllowedAt.getDate() + 1);
  return nextAllowedAt > new Date();
}

function getNicknameChangeAvailableAt(lastChangedAt) {
  if (!lastChangedAt) return null;
  const date = new Date(lastChangedAt);
  date.setDate(date.getDate() + 1);
  return date.toISOString();
}

async function updateMyProfile(req, res, next) {
  const uploadedProfileImageUrls = [];
  try {
    const nickname = String(req.body.nickname || '').trim();
    const phone = String(req.body.phone || '').trim();
    const password = String(req.body.password || '').trim();
    const smsConsent = Boolean(req.body.smsConsent);
    const profileImageUrl = String(req.body.profileImageUrl || '').trim();
    const hasProfileIntroduction = Object.prototype.hasOwnProperty.call(req.body, 'profileIntroduction')
      || Object.prototype.hasOwnProperty.call(req.body, 'profile_introduction')
      || Object.prototype.hasOwnProperty.call(req.body, 'introduction');
    const profileIntroduction = hasProfileIntroduction
      ? getProfileIntroductionValue(req.body)
      : String(req.user.profile_introduction || '').trim();

    if (hasProfileIntroduction && Array.from(profileIntroduction).length > 200) {
      return res.status(400).json({ message: '자기소개는 200자 이하로 입력해 주세요.' });
    }

    const nicknameValidation = validateNickname(nickname, { currentNickname: req.user.nickname });
    if (!nicknameValidation.valid) {
      return res.status(400).json({ message: nicknameValidation.message });
    }

    const updates = {
      phone,
      sms_consent: smsConsent
    };
    if (hasProfileIntroduction) {
      updates.profile_introduction = profileIntroduction;
    }
    if (Object.prototype.hasOwnProperty.call(req.body, 'profileImageUrl')) {
      if (profileImageUrl && isDataUrlImage(profileImageUrl)) {
        await assertStillProfileImageDataUrl(profileImageUrl);
        const uploaded = await uploadDataUrlToS3({
          dataUrl: profileImageUrl,
          fileName: `profile-image.${getImageExtensionFromDataUrl(profileImageUrl)}`,
          folder: 'user-profiles',
          allowedMimeTypes: USER_PROFILE_IMAGE_MIME_TYPES,
          maxBytes: USER_PROFILE_IMAGE_MAX_BYTES
        });
        uploadedProfileImageUrls.push(uploaded.url);
        updates.profile_image_url = uploaded.url;
      } else {
        const currentProfileImageUrl = String(req.user.profile_image_url || '').trim();
        updates.profile_image_url = profileImageUrl === currentProfileImageUrl ? currentProfileImageUrl : null;
      }
    }

    if (password) {
      const passwordValidation = validatePassword(password);
      if (!passwordValidation.valid) {
        return res.status(400).json({ message: passwordValidation.message });
      }
      updates.password = await hashPassword(password);
    }

    if (nickname !== req.user.nickname) {
      if (isNicknameChangeLocked(req.user.last_nickname_changed_at)) {
        return res.status(400).json({
          message: '닉네임은 하루에 한 번만 변경할 수 있습니다.',
          availableAt: getNicknameChangeAvailableAt(req.user.last_nickname_changed_at)
        });
      }

      const duplicateNickname = await findByNicknameExceptUser(nickname, req.user.id);
      if (duplicateNickname) {
        return res.status(400).json({ message: '이미 사용 중인 닉네임입니다. 중복 확인 후 다시 입력해주세요.' });
      }

      updates.nickname = nickname;
    }

    await updateUserProfile(req.user.id, updates);

    if (Object.prototype.hasOwnProperty.call(updates, 'profile_image_url')) {
      const previousProfileImageUrl = String(req.user.profile_image_url || '').trim();
      const nextProfileImageUrl = String(updates.profile_image_url || '').trim();
      if (previousProfileImageUrl && previousProfileImageUrl !== nextProfileImageUrl) {
        await deleteS3ObjectsByUrls([previousProfileImageUrl]);
      }
    }

    const updatedUser = await findById(req.user.id);

    res.json({
      success: true,
      message: '내 정보가 저장되었습니다.',
      user: {
        id: updatedUser.id,
        loginId: updatedUser.login_id,
        nickname: updatedUser.nickname,
        phone: updatedUser.phone || '',
        name: updatedUser.name || '',
        birthDate: updatedUser.birth_date || null,
        smsConsent: Boolean(updatedUser.sms_consent),
        profileImageUrl: updatedUser.profile_image_url || '',
        profileIntroduction: updatedUser.profile_introduction || '',
        nicknameChangeAvailableAt: getNicknameChangeAvailableAt(updatedUser.last_nickname_changed_at)
      }
    });
  } catch (error) {
    if (uploadedProfileImageUrls.length) {
      await deleteS3ObjectsByUrls(uploadedProfileImageUrls);
    }
    next(error);
  }
}

const POINT_ACTION_LABELS = {
  REGISTER: '회원가입',
  LOGIN_DAILY: '출석 체크',
  CREATE_POST: '게시글 작성',
  CREATE_REVIEW_BONUS: '후기 게시글 보너스 (+20P)',
  CREATE_COMMENT: '댓글 작성',
  LIKE_POST: '좋아요 누름',
  RECEIVE_POST_LIKE: '내 게시글 좋아요 받음',
  REVOKE_CREATE_POST: '게시글 삭제로 포인트 차감',
  REVOKE_CREATE_REVIEW_BONUS: '후기 보너스 포인트 차감',
  REVOKE_CREATE_COMMENT: '댓글 삭제로 포인트 차감',
  REVOKE_LIKE_POST: '좋아요 취소로 포인트 차감',
  REVOKE_RECEIVE_POST_LIKE: '받은 좋아요 취소로 포인트 차감',
  ADMIN_ADJUST_ADD: '관리자 수동 적립',
  ADMIN_ADJUST_DEDUCT: '관리자 수동 차감'
};



function isRegularMemberUser(user = {}) {
  const role = String(user.role || '').toUpperCase();
  const memberType = String(user.member_type || user.memberType || '').toUpperCase();
  return role === 'MEMBER' && memberType === 'MEMBER';
}

function resolveUserStampType(user = {}) {
  const role = String(user.role || '').toUpperCase();
  const memberType = String(user.member_type || user.memberType || '').toUpperCase();
  return role === 'BUSINESS' || memberType === 'BUSINESS' ? STAMP_TYPES.BUSINESS : STAMP_TYPES.MEMBER;
}

function formatPointRule(ruleKey, rule) {
  const limitLabel = rule.dailyLimit == null ? '제한 없음' : `일 ${rule.dailyLimit}회`;
  return {
    actionType: ruleKey,
    actionLabel: POINT_ACTION_LABELS[ruleKey] || ruleKey,
    points: Number(rule.points || 0),
    dailyLimit: rule.dailyLimit,
    dailyLimitLabel: limitLabel
  };
}

function getNextLevelInfo(level) {
  return MEMBER_LEVELS.find((item) => item.level === level + 1) || null;
}

function getNextAdvertiserLevelInfo(level) {
  return ADVERTISER_AD_DAY_LEVELS.find((item) => item.level === level + 1) || null;
}

function getProfileIntroductionValue(profile = {}) {
  return String(profile.profileIntroduction || profile.profile_introduction || profile.introduction || '').trim();
}

async function publicProfile(req, res, next) {
  try {
    const nickname = String(req.params.nickname || '').trim();
    if (!nickname) return res.status(400).json({ message: '닉네임을 입력해주세요.' });

    const isAdminViewer = String(req.user?.role || '').toUpperCase() === 'ADMIN';
    const profile = await findPublicProfileByNickname(nickname, { includeAllActivity: isAdminViewer });
    const isAdminProfile = String(profile?.role || '').toUpperCase() === 'ADMIN';
    // 탈퇴 회원 프로필은 관리자만 볼 수 있습니다.
    const isWithdrawnProfile = Boolean(profile?.withdrawnAt);
    if (!profile || isAdminProfile || (isWithdrawnProfile && !isAdminViewer)) {
      return res.status(404).json({ message: '회원을 찾을 수 없습니다.' });
    }

    const totalPoints = Number(profile.totalPoints || 0);
    const memberLevel = resolveMemberLevel(totalPoints);
    const isBusinessMember = String(profile.memberType || '').toUpperCase() === 'BUSINESS'
      || String(profile.role || '').toUpperCase() === 'BUSINESS';
    const cumulativeAdDays = isBusinessMember ? await getUserCumulativeBusinessAdDays(profile.id) : 0;
    const advertiserLevel = resolveAdvertiserAdDayLevel(cumulativeAdDays);

    const activityLimit = Math.max(1, Math.min(50, Number(req.query.limit) || 50));
    const { posts, comments, likedPosts, participatedPieces } = await getUserActivityDetails(profile.id, {
      limit: activityLimit,
      authorMemberType: isBusinessMember && !isAdminViewer ? 'BUSINESS' : '',
      filterLikedPostsByDate: isBusinessMember && !isAdminViewer,
      likedSince: isBusinessMember && !isAdminViewer ? profile.businessConvertedAt : null
    });

    res.json({
      id: Number(profile.id),
      nickname: profile.nickname,
      profileImageUrl: profile.profileImageUrl || '',
      profileIntroduction: getProfileIntroductionValue(profile),
      totalPoints,
      level: memberLevel.level,
      levelLabel: memberLevel.label,
      isBusinessMember,
      cumulativeAdDays,
      advertiserLevel: advertiserLevel.level,
      advertiserLevelLabel: advertiserLevel.label,
      joinedAt: profile.joinedAt,
      postCount: Number(profile.postCount || 0),
      commentCount: Number(profile.commentCount || 0),
      reviewCount: Number(profile.reviewCount || 0),
      activity: {
        posts: posts.map((post) => ({
          id: Number(post.id),
          title: post.title,
          content: post.content,
          boardType: post.boardType,
          createdAt: post.createdAt,
          viewCount: normalizeCountValue(post.viewCount, post.view_count),
          likeCount: Number(post.likeCount || 0),
          commentCount: Number(post.commentCount || 0)
        })),
        comments: comments.map((comment) => ({
          id: Number(comment.id),
          postId: Number(comment.postId),
          postTitle: comment.postTitle,
          postBoardType: comment.postBoardType,
          content: comment.content,
          createdAt: comment.createdAt
        })),
        likedPosts: likedPosts.map((post) => ({
          id: Number(post.id),
          title: post.title,
          content: post.content,
          boardType: post.boardType,
          createdAt: post.createdAt,
          likedAt: post.likedAt,
          viewCount: normalizeCountValue(post.viewCount, post.view_count),
          likeCount: Number(post.likeCount || 0),
          commentCount: Number(post.commentCount || 0)
        })),
        participatedPieces: (participatedPieces || []).map((post) => ({
          id: Number(post.id),
          title: post.title,
          content: post.content,
          boardType: post.boardType,
          createdAt: post.createdAt,
          joinedAt: post.joinedAt,
          attendedAt: post.attendedAt,
          viewCount: normalizeCountValue(post.viewCount, post.view_count),
          likeCount: Number(post.likeCount || 0),
          commentCount: Number(post.commentCount || 0),
          participantCount: Number(post.participantCount || 0)
        }))
      }
    });
  } catch (error) {
    next(error);
  }
}

async function myStats(req, res, next) {
  try {
    const stats = await getUserActivityStats(req.user.id);
    const totalPoints = Number(req.user.total_points || 0);
    const currentLevel = resolveMemberLevel(totalPoints);
    const nextLevel = getNextLevelInfo(currentLevel.level);

    const currentLevelMinPoints = currentLevel.minPoints;
    const currentLevelRange = nextLevel ? nextLevel.minPoints - currentLevelMinPoints : 0;
    const currentProgress = nextLevel ? totalPoints - currentLevelMinPoints : currentLevelRange;
    const progressRate = nextLevel && currentLevelRange > 0
      ? Math.max(0, Math.min(100, Math.floor((currentProgress / currentLevelRange) * 100)))
      : 100;

    const stampType = resolveUserStampType(req.user);
    const totalStamps = await getUserStampBalance(req.user.id, stampType);
    const isBusinessMember = String(req.user.member_type || req.user.memberType || '').toUpperCase() === 'BUSINESS'
      || String(req.user.role || '').toUpperCase() === 'BUSINESS';
    const cumulativeAdDays = isBusinessMember ? await getUserCumulativeBusinessAdDays(req.user.id) : 0;
    const advertiserLevel = resolveAdvertiserAdDayLevel(cumulativeAdDays);
    const nextAdvertiserLevel = getNextAdvertiserLevelInfo(advertiserLevel.level);
    const advertiserLevelRange = nextAdvertiserLevel ? nextAdvertiserLevel.minDays - advertiserLevel.minDays : 0;
    const advertiserCurrentProgress = nextAdvertiserLevel ? cumulativeAdDays - advertiserLevel.minDays : advertiserLevelRange;
    const advertiserProgressRate = nextAdvertiserLevel && advertiserLevelRange > 0
      ? Math.max(0, Math.min(100, Math.floor((advertiserCurrentProgress / advertiserLevelRange) * 100)))
      : 100;

    res.json({
      loginId: req.user.login_id,
      nickname: req.user.nickname,
      profileImageUrl: req.user.profile_image_url || '',
      profileIntroduction: req.user.profile_introduction || '',
      totalPoints,
      totalStamps,
      stampType,
      level: currentLevel.level,
      levelLabel: currentLevel.label,
      cumulativeAdDays,
      advertiserLevel: advertiserLevel.level,
      advertiserLevelLabel: advertiserLevel.label,
      nextAdvertiserLevelLabel: nextAdvertiserLevel ? `${nextAdvertiserLevel.emoji} ${nextAdvertiserLevel.title}` : 'MAX',
      neededAdDaysToNextAdvertiserLevel: nextAdvertiserLevel ? Math.max(0, nextAdvertiserLevel.minDays - cumulativeAdDays) : 0,
      advertiserProgressRate,
      nextAdvertiserLevelMinDays: nextAdvertiserLevel ? nextAdvertiserLevel.minDays : cumulativeAdDays,
      joinedAt: req.user.created_at,
      postCount: Number(stats.postCount || 0),
      commentCount: Number(stats.commentCount || 0),
      attendanceCount: Number(stats.attendanceCount || 0),
      reviewCount: Number(stats.reviewCount || 0),
      recommendCount: Number(stats.recommendCount || 0),
      neededPointsToNextLevel: nextLevel ? Math.max(0, nextLevel.minPoints - totalPoints) : 0,
      nextLevelLabel: nextLevel ? `${nextLevel.emoji} ${nextLevel.title}` : 'MAX',
      progressRate,
      nextLevelMinPoints: nextLevel ? nextLevel.minPoints : totalPoints
    });
  } catch (error) {
    next(error);
  }
}






function normalizeCountValue(...values) {
  for (const value of values) {
    if (value !== undefined && value !== null && value !== '') {
      return Number(value || 0);
    }
  }

  return 0;
}

async function myActivity(req, res, next) {
  try {
    const limit = Math.max(1, Math.min(50, Number(req.query.limit) || 20));
    const { posts, comments, likedPosts, participatedPieces } = await getUserActivityDetails(req.user.id, { limit });

    res.json({
      posts: posts.map((post) => ({
        id: Number(post.id),
        title: post.title,
        content: post.content,
        boardType: post.boardType,
        createdAt: post.createdAt,
        viewCount: normalizeCountValue(post.viewCount, post.view_count),
        likeCount: Number(post.likeCount || 0),
        commentCount: Number(post.commentCount || 0)
      })),
      comments: comments.map((comment) => ({
        id: Number(comment.id),
        postId: Number(comment.postId),
        postTitle: comment.postTitle,
        postBoardType: comment.postBoardType,
        content: comment.content,
        createdAt: comment.createdAt
      })),
      likedPosts: likedPosts.map((post) => ({
        id: Number(post.id),
        title: post.title,
        content: post.content,
        boardType: post.boardType,
        createdAt: post.createdAt,
        likedAt: post.likedAt,
        viewCount: normalizeCountValue(post.viewCount, post.view_count),
        likeCount: Number(post.likeCount || 0),
        commentCount: Number(post.commentCount || 0)
      })),
      participatedPieces: (participatedPieces || []).map((post) => ({
        id: Number(post.id),
        title: post.title,
        content: post.content,
        boardType: post.boardType,
        createdAt: post.createdAt,
        joinedAt: post.joinedAt,
        attendedAt: post.attendedAt,
        viewCount: normalizeCountValue(post.viewCount, post.view_count),
        likeCount: Number(post.likeCount || 0),
        commentCount: Number(post.commentCount || 0),
        participantCount: Number(post.participantCount || 0)
      }))
    });
  } catch (error) {
    next(error);
  }
}


async function myLiveAccessStatus(req, res, next) {
  try {
    const role = String(req.user?.role || '').toUpperCase();
    const memberType = String(req.user?.member_type || req.user?.memberType || '').toUpperCase();
    const isAdmin = role === 'ADMIN';
    const isBusinessMember = role === 'BUSINESS' || memberType === 'BUSINESS' || memberType === 'ADVERTISER';
    const hasActiveBusinessAd = Boolean(req.user?.has_active_business_ad || req.user?.hasActiveBusinessAd);
    const cumulativeAdDays = isBusinessMember
      ? Number(req.user?.cumulative_business_ad_days ?? req.user?.cumulativeBusinessAdDays ?? await getUserCumulativeBusinessAdDays(req.user.id) ?? 0)
      : 0;
    const advertiserLevelInfo = resolveAdvertiserAdDayLevel(cumulativeAdDays);
    const hasGoldAdvertiserLevel = Number(advertiserLevelInfo.level || 0) >= 4;
    const hasBusinessFullLiveAccess = isBusinessMember && (hasActiveBusinessAd || hasGoldAdvertiserLevel);
    const shouldLimitInactiveBusinessAd = isBusinessMember && !hasBusinessFullLiveAccess;
    const dailyStats = await getUserDailyActivityStats(req.user.id);
    const todayPostCount = Number(dailyStats.todayPostCount || 0);
    const todayCommentCount = Number(dailyStats.todayCommentCount || 0);
    const levelInfo = resolveMemberLevel(req.user.total_points || 0);
    const isChojoongUnlockedLevel = Number(levelInfo.level || 0) >= 3;
    const isEntryUnlockedLevel = Number(levelInfo.level || 0) >= 4;
    const isAttendanceUnlockedLevel = Number(levelInfo.level || 0) >= 5;
    const hasDailyActivity = todayPostCount >= 1 || todayCommentCount >= 5;
    const memberAccess = {
      choice: true,
      chojoong: isAdmin || isChojoongUnlockedLevel || hasDailyActivity,
      waiting: isAdmin || isChojoongUnlockedLevel || hasDailyActivity,
      entry: isAdmin || isEntryUnlockedLevel || (isChojoongUnlockedLevel && hasDailyActivity),
      attendance: isAdmin || isAttendanceUnlockedLevel || (isEntryUnlockedLevel && hasDailyActivity)
    };
    const access = hasBusinessFullLiveAccess || isAdmin
      ? { choice: true, chojoong: true, waiting: true, entry: true, attendance: true }
      : shouldLimitInactiveBusinessAd
        ? { choice: true, chojoong: false, waiting: false, entry: false, attendance: false }
        : memberAccess;

    res.json({
      level: Number(levelInfo.level || 0),
      levelLabel: levelInfo.label,
      todayPostCount,
      todayCommentCount,
      hasDailyActivity,
      isBusinessMember,
      hasActiveBusinessAd,
      cumulativeAdDays,
      advertiserLevel: Number(advertiserLevelInfo.level || 0),
      advertiserLevelLabel: advertiserLevelInfo.label,
      access
    });
  } catch (error) {
    next(error);
  }
}

async function myNotifications(req, res, next) {
  try {
    const limit = Math.max(1, Math.min(100, Number(req.query.limit) || 50));
    const isAdmin = String(req.user?.role || '').toUpperCase() === 'ADMIN';
    const [commentNotifications, directMessages, notices, answeredInquiries, pendingInquiries, pendingBusinessApplications, pendingWikiQuestions, pendingAttendanceCommentReports] = await Promise.all([
      getUserNotifications(req.user.id, { limit }),
      adminMessageModel.listForRecipient(req.user.id, { limit }),
      supportModel.listArticles(supportModel.SUPPORT_CATEGORIES.NOTICE, false),
      supportModel.listAnsweredInquiriesByUser(req.user.id, { limit }),
      isAdmin ? supportModel.listRecentPendingInquiries({ limit }) : Promise.resolve([]),
      isAdmin ? adminModel.listRecentPendingBusinessApplications({ limit }) : Promise.resolve([]),
      isAdmin ? wikiQuestionModel.listRecentPendingQuestions({ limit }) : Promise.resolve([]),
      isAdmin ? attendanceCommentModel.listPendingReported({ limit }) : Promise.resolve([])
    ]);

    const normalizedNotifications = [
      ...directMessages.map((item) => ({
        notificationKey: `admin-message-${item.id}`,
        type: 'admin_message',
        sourceId: Number(item.id),
        title: item.title,
        content: item.content,
        actorNickname: item.senderNickname,
        message: `관리자 쪽지: ${item.title}`,
        createdAt: item.createdAt,
        isDirectMessage: true,
        readAt: item.readAt,
        targetUrl: ''
      })),
      ...commentNotifications.map((item) => ({
        ...item,
        targetUrl: item.type === 'stamp_event_request'
          ? '/stamp-event-management'
          : item.type === 'piece_chat_message'
            ? `/piece-chat/${item.postId}`
          : item.postTitle ? `/post-detail/${encodeURIComponent(createSeoSlugWithId(item.postTitle, item.postId, 'post'))}` : '/'
      })),
      ...notices.map((notice) => ({
        notificationKey: `admin-notice-${notice.sourceType || 'SUPPORT'}-${notice.sourceId || notice.id}`,
        type: 'admin_notice',
        sourceId: Number(notice.sourceId || notice.id),
        postId: null,
        inquiryId: null,
        parentId: null,
        postTitle: null,
        content: notice.content,
        actorNickname: notice.createdByNickname || '운영팀',
        title: notice.title,
        message: `관리자 알림: ${notice.title}`,
        createdAt: notice.createdAt,
        sourceType: notice.sourceType || 'SUPPORT',
        targetUrl: `/support?articleId=${notice.sourceId || notice.id}&sourceType=${String(notice.sourceType || 'SUPPORT').toUpperCase()}`
      })),
      ...pendingInquiries.map((item) => ({
        notificationKey: `admin-pending-inquiry-${item.id}`,
        type: 'admin_pending_inquiry',
        sourceId: item.id,
        postId: null,
        inquiryId: item.id,
        parentId: null,
        postTitle: null,
        content: item.title,
        actorNickname: item.userNickname || item.userLoginId || '회원',
        title: item.title,
        message: `새 1:1 문의가 접수되었습니다: ${item.title}`,
        createdAt: item.createdAt,
        targetUrl: '/admin?tab=inquiries'
      })),
      ...pendingBusinessApplications.map((item) => ({
        notificationKey: `admin-pending-business-application-${item.userId}-${item.updatedAt || item.createdAt || ''}`,
        type: 'admin_pending_business_application',
        sourceId: item.userId,
        postId: null,
        inquiryId: null,
        parentId: null,
        postTitle: null,
        content: item.companyName || item.businessInfo?.businessName || '',
        actorNickname: item.nickname || item.loginId || '회원',
        title: item.companyName || item.businessInfo?.businessName || '기업회원 신청/변경',
        message: `새 기업회원 신청/변경 검토가 필요합니다: ${item.companyName || item.businessInfo?.businessName || item.loginId || `회원#${item.userId}`}`,
        createdAt: item.updatedAt || item.createdAt,
        targetUrl: '/admin?tab=business-applications'
      })),
      ...pendingWikiQuestions.map((item) => ({
        notificationKey: `admin-pending-wiki-question-${item.id}`,
        type: 'admin_pending_wiki_question',
        sourceId: item.id,
        postId: null,
        inquiryId: null,
        parentId: null,
        postTitle: null,
        content: item.content,
        actorNickname: item.authorNickname || '익명',
        title: item.term,
        message: `새 위키 질문이 등록되었습니다: ${item.term}`,
        createdAt: item.createdAt,
        targetUrl: '/play/wiki'
      })),
      ...pendingAttendanceCommentReports.map((item) => ({
        notificationKey: `admin-attendance-comment-report-${item.id}-${item.latestReportId}`,
        type: 'admin_attendance_comment_report',
        sourceId: item.id,
        postId: null,
        inquiryId: null,
        parentId: null,
        postTitle: null,
        content: item.content,
        actorNickname: item.workerName,
        title: '출근자 코멘트 신고',
        message: `신고된 출근자 코멘트가 있습니다 (${item.reportCount}건)`,
        createdAt: item.lastReportedAt,
        targetUrl: '/admin?tab=attendance-comments'
      })),
      ...answeredInquiries.map((item) => ({
        notificationKey: `inquiry-answer-${item.id}`,
        type: 'inquiry_answer',
        sourceId: item.id,
        postId: null,
        inquiryId: item.id,
        parentId: null,
        postTitle: null,
        content: item.answerContent,
        actorNickname: '운영팀',
        title: item.title,
        message: `1:1 문의 "${item.title}"에 답변이 등록되었습니다.`,
        createdAt: item.answeredAt || item.updatedAt,
        targetUrl: `/my-inquiries/${item.id}`
      }))
    ]
      .sort((a, b) => {
        const aUnreadMessage = a.isDirectMessage && !a.readAt ? 1 : 0;
        const bUnreadMessage = b.isDirectMessage && !b.readAt ? 1 : 0;
        return bUnreadMessage - aUnreadMessage
          || new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime();
      })
      .slice(0, limit);

    const readMap = await getUserNotificationReadMap(
      req.user.id,
      normalizedNotifications.map((item) => item.notificationKey)
    );
    const content = normalizedNotifications.map((item) => ({
      ...item,
      isRead: item.isDirectMessage ? Boolean(item.readAt) : Boolean(readMap[item.notificationKey]),
      readAt: item.isDirectMessage ? (item.readAt || null) : (readMap[item.notificationKey] || null)
    }));
    const unreadCount = content.filter((item) => !item.isRead).length;

    res.json({
      content,
      totalElements: content.length,
      unreadCount
    });
  } catch (error) {
    next(error);
  }
}

async function markMyNotificationsRead(req, res, next) {
  try {
    const notificationKeys = (Array.isArray(req.body.notificationKeys) ? req.body.notificationKeys : [])
      .filter((key) => !String(key).startsWith('admin-message-'));
    const markedCount = await markNotificationsAsRead(req.user.id, notificationKeys);
    res.json({
      success: true,
      markedCount
    });
  } catch (error) {
    next(error);
  }
}

async function readMyAdminMessage(req, res, next) {
  try {
    const id = Number.parseInt(req.params.id, 10);
    if (!Number.isInteger(id) || id <= 0) return res.status(400).json({ message: '유효하지 않은 쪽지 ID입니다.' });
    const message = await adminMessageModel.markRead(id, req.user.id);
    if (!message) return res.status(404).json({ message: '쪽지를 찾을 수 없습니다.' });
    res.json({ success: true, message });
  } catch (error) { next(error); }
}

async function myAdminMessages(req, res, next) {
  try {
    const page = Math.max(1, Number.parseInt(req.query.page, 10) || 1);
    const limit = Math.max(1, Math.min(50, Number.parseInt(req.query.limit, 10) || 20));
    const result = await adminMessageModel.listPageForRecipient(req.user.id, { page, limit });
    res.json({
      content: result.rows,
      pagination: {
        page: result.page,
        limit: result.limit,
        total: result.total,
        totalPages: result.totalPages,
        hasMore: result.page < result.totalPages
      }
    });
  } catch (error) {
    next(error);
  }
}

async function markMyNotificationsReadAll(req, res, next) {
  try {
    const limit = Math.max(1, Math.min(100, Number(req.body.limit) || 100));
    const isAdmin = String(req.user?.role || '').toUpperCase() === 'ADMIN';
    const [commentNotifications, notices, answeredInquiries, pendingInquiries, pendingBusinessApplications, pendingWikiQuestions, pendingAttendanceCommentReports] = await Promise.all([
      getUserNotifications(req.user.id, { limit }),
      supportModel.listArticles(supportModel.SUPPORT_CATEGORIES.NOTICE, false),
      supportModel.listAnsweredInquiriesByUser(req.user.id, { limit }),
      isAdmin ? supportModel.listRecentPendingInquiries({ limit }) : Promise.resolve([]),
      isAdmin ? adminModel.listRecentPendingBusinessApplications({ limit }) : Promise.resolve([]),
      isAdmin ? wikiQuestionModel.listRecentPendingQuestions({ limit }) : Promise.resolve([]),
      isAdmin ? attendanceCommentModel.listPendingReported({ limit }) : Promise.resolve([])
    ]);

    const allNotificationKeys = [
      ...commentNotifications.map((item) => item.notificationKey),
      ...notices.map((notice) => `admin-notice-${notice.sourceType || 'SUPPORT'}-${notice.sourceId || notice.id}`),
      ...pendingInquiries.map((item) => `admin-pending-inquiry-${item.id}`),
      ...pendingBusinessApplications.map((item) => `admin-pending-business-application-${item.userId}-${item.updatedAt || item.createdAt || ''}`),
      ...pendingWikiQuestions.map((item) => `admin-pending-wiki-question-${item.id}`),
      ...pendingAttendanceCommentReports.map((item) => `admin-attendance-comment-report-${item.id}-${item.latestReportId}`),
      ...answeredInquiries.map((item) => `inquiry-answer-${item.id}`)
    ];

    const markedCount = await markNotificationsAsRead(req.user.id, allNotificationKeys);
    res.json({
      success: true,
      markedCount
    });
  } catch (error) {
    next(error);
  }
}

async function myReadPosts(req, res, next) {
  try {
    const limit = Math.max(1, Math.min(1000, Number(req.query.limit) || 500));
    const postIds = await getUserReadPostIdSet(req.user.id, { limit });
    res.json({
      content: postIds,
      totalElements: postIds.length
    });
  } catch (error) {
    next(error);
  }
}

async function markMyPostsRead(req, res, next) {
  try {
    const postIds = Array.isArray(req.body.postIds) ? req.body.postIds : [];
    const markedCount = await markPostsAsRead(req.user.id, postIds);
    res.json({
      success: true,
      markedCount
    });
  } catch (error) {
    next(error);
  }
}


async function myStampHistories(req, res, next) {
  try {
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.max(1, Math.min(20, Number(req.query.limit) || 20));
    const stampType = resolveUserStampType(req.user);
    const levelGuide = MEMBER_LEVELS.map((info, index) => ({
      level: info.level,
      label: `${info.emoji} ${info.title}`,
      minPoints: info.minPoints,
      maxPoints: MEMBER_LEVELS[index + 1] ? MEMBER_LEVELS[index + 1].minPoints - 1 : null
    }));
    const [totalStamps, stampHistoryResult] = await Promise.all([
      getUserStampBalance(req.user.id, stampType),
      getUserStampHistories(req.user.id, { stampType, page, limit })
    ]);

    res.json({
      totalStamps,
      stampType,
      stampHistories: stampHistoryResult.histories,
      levelGuide,
      pagination: stampHistoryResult.pagination
    });
  } catch (error) {
    next(error);
  }
}


async function myStampPaymentHistories(req, res, next) {
  try {
    const limit = Math.max(1, Math.min(50, Number(req.query.limit) || 50));
    const stampType = resolveUserStampType(req.user);
    const [stampPaymentHistories, unpaidPayments] = await Promise.all([
      getUserStampPaymentHistories(req.user.id, { stampType, limit })
        .then((histories) => attachRefundOptions(req.user.id, stampType, histories)),
      getUserUnpaidStampPayments(req.user.id, stampType)
    ]);

    res.json({
      stampType,
      unpaidPayments,
      stampPaymentHistories
    });
  } catch (error) {
    next(error);
  }
}


async function purchaseMyStamps(req, res, next) {
  try {
    const planCode = String(req.body?.planCode || '').trim();
    const stampType = resolveUserStampType(req.user);
    getPayappConfig();

    const phone = normalizeMobilePhone(req.body?.phone) || normalizeMobilePhone(req.user.phone);
    if (!phone) {
      return res.status(400).json({
        reasonCode: 'PHONE_REQUIRED',
        message: '결제에 사용할 휴대폰 번호를 정확히 입력해주세요.'
      });
    }

    const order = await createStampPaymentOrder(req.user.id, { planCode, stampType });
    try {
      const { mulNo, payUrl } = await requestPayappPayment({ ...order, phone });
      // 통보 검증에 필요하므로 결제창 주소를 내려주기 전에 저장한다.
      await attachStampPaymentRequest(order.orderId, mulNo);
      return res.status(201).json({ success: true, orderId: order.orderId, payUrl });
    } catch (error) {
      await markStampPaymentOrderFailed(order.orderId, { code: error.code, message: error.message });
      throw error;
    }
  } catch (error) {
    next(error);
  }
}

async function myStampPaymentStatus(req, res, next) {
  try {
    const order = await getStampPaymentOrder(req.user.id, String(req.params.orderId || '').trim());
    if (!order) return res.status(404).json({ message: '주문을 찾을 수 없습니다.' });
    const totalStamps = await getUserStampBalance(req.user.id, order.stamp_type);
    res.json({ success: true, status: order.status, totalStamps });
  } catch (error) {
    next(error);
  }
}

function sendStampRefundError(error, res, next) {
  if (!error.reasonCode) return next(error);
  return res.status(error.status || 400).json({ reasonCode: error.reasonCode, message: error.message });
}

async function cancelMyStampPayment(req, res, next) {
  try {
    const orderId = String(req.params.orderId || '').trim();
    getPayappConfig();
    const { mulNo } = await beginStampPaymentCancel(req.user.id, orderId);
    try {
      await cancelPayappPayment({ mulNo, memo: '회원 결제취소' });
    } catch (error) {
      if (error.code === 'PAYAPP_CANCEL_REJECTED') {
        await settleStampPaymentCancel(orderId, { canceled: false });
        return res.status(409).json({
          reasonCode: 'REFUND_REQUEST_REQUIRED',
          message: '결제사에서 바로 취소할 수 없는 결제입니다. 환불 신청을 남겨주시면 확인 후 처리해드립니다.'
        });
      }
      // 취소됐는지 알 수 없으므로 되돌리지 않는다. 결제통보나 관리자 확인으로 확정한다.
      return res.status(202).json({ success: true, pending: true, message: '취소를 요청했고 결제사의 결과를 확인하고 있습니다. 잠시 후 결제 내역을 확인해주세요.' });
    }
    await settleStampPaymentCancel(orderId, { canceled: true });
    return res.json({ success: true, message: '결제가 취소되었습니다. 카드사에 따라 환불 표시까지 며칠 걸릴 수 있습니다.' });
  } catch (error) {
    return sendStampRefundError(error, res, next);
  }
}

async function cancelMyUnpaidStampPayment(req, res, next) {
  try {
    const orderId = String(req.params.orderId || '').trim();
    const order = await getStampPaymentOrder(req.user.id, orderId);
    if (!order) return res.status(404).json({ message: '주문을 찾을 수 없습니다.' });
    if (order.status !== 'WAITING') return res.status(409).json({ message: '입금을 기다리는 주문만 취소할 수 있습니다.' });

    // 페이앱은 발급된 가상계좌의 취소를 거절할 수 있다. 그래도 주문은 닫고, 이후 입금되면 스탬프를 지급한다.
    let rejectedReason = '';
    try {
      await cancelPayappPayment({ mulNo: order.payment_key, memo: '회원 주문취소' });
    } catch (error) {
      if (error.code === 'PAYAPP_CANCEL_REJECTED') rejectedReason = error.message;
      else return res.status(502).json({ message: '결제사의 응답을 확인하지 못했습니다. 잠시 후 다시 시도해주세요.' });
    }

    const status = await closeUnpaidStampPayment(orderId, {
      code: 'UNPAID_CANCELED',
      message: rejectedReason ? `회원 주문취소 (페이앱 취소 거절: ${rejectedReason})` : '회원 주문취소'
    });
    if (status !== 'FAILED') return res.status(409).json({ message: '입금이 먼저 확인되어 취소하지 않았습니다. 결제 내역을 확인해주세요.' });
    return res.json({ success: true, message: '주문을 취소했습니다. 안내된 계좌로 입금하지 마세요.' });
  } catch (error) {
    return next(error);
  }
}

async function requestMyStampRefund(req, res, next) {
  try {
    const result = await createStampRefundRequest(req.user.id, String(req.params.orderId || '').trim(), req.body || {});
    return res.status(201).json({ success: true, ...result, message: '환불 신청이 접수되었습니다. 확인 후 처리해드립니다.' });
  } catch (error) {
    return sendStampRefundError(error, res, next);
  }
}

async function myPointHistories(req, res, next) {
  try {
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.max(1, Math.min(20, Number(req.query.limit) || 20));
    const { histories, pagination } = await getUserPointHistories(req.user.id, { page, limit });
    const totalPoints = Number(req.user.total_points || 0);
    const currentLevel = resolveMemberLevel(totalPoints);
    const levelGuide = MEMBER_LEVELS.map((info, index) => ({
      level: info.level,
      label: `${info.emoji} ${info.title}`,
      minPoints: info.minPoints,
      maxPoints: MEMBER_LEVELS[index + 1] ? MEMBER_LEVELS[index + 1].minPoints - 1 : null
    }));

    const pointRuleGuide = Object.entries(POINT_RULES)
      .map(([ruleKey, rule]) => formatPointRule(ruleKey, rule));

    res.json({
      totalPoints,
      level: currentLevel.level,
      levelLabel: currentLevel.label,
      pointHistories: histories.map((row) => ({
        id: Number(row.id),
        actionType: row.actionType,
        actionLabel: POINT_ACTION_LABELS[row.actionType] || row.actionType,
        points: Number(row.points || 0),
        reason: row.reason || '',
        createdAt: row.createdAt
      })),
      pointRuleGuide,
      levelGuide,
      pagination
    });
  } catch (error) {
    next(error);
  }
}

async function listMyBusinessAds(req, res, next) {
  try {
    const ads = await adminModel.listBusinessAdsByOwner(req.user.id);
    res.json({ content: ads, totalElements: ads.length });
  } catch (error) {
    next(error);
  }
}

async function createMyBusinessAd(req, res, next) {
  const uploadedUrls = [];

  try {
    const businessName = String(req.body?.businessName || '').trim();
    const managerName = String(req.body?.managerName || '').trim();
    const managerContact = String(req.body?.managerContact || '').trim();
    const title = String(req.body?.title || '').trim();
    const requestedImageUrl = String(req.body?.imageUrl || '').trim();
    const linkUrl = String(req.body?.linkUrl || '#').trim() || '#';
    const region = String(req.body?.region || '').trim();
    const district = String(req.body?.district || '').trim();
    const category = String(req.body?.category || '').trim();
    const openHour = String(req.body?.openHour || '').trim();
    const closeHour = String(req.body?.closeHour || '').trim();
    const requestedDescription = String(req.body?.description || '').trim();
    const kakaoTalkId = String(req.body?.kakaoTalkId || '').trim();
    const telegramId = String(req.body?.telegramId || '').trim();
    const pieceChatNotice = String(req.body?.pieceChatNotice || '').trim().slice(0, 500);
    const showBusinessAddressMap = normalizeBooleanPayload(req.body?.showBusinessAddressMap, false);
    const useStampEvent = normalizeBooleanPayload(req.body?.useStampEvent, false);
    const useVisitVerification = useStampEvent;
    const stampEventDescription = useStampEvent ? String(req.body?.stampEventDescription || '').trim() : '';
    const stampEventCount = useStampEvent ? normalizePositiveIntPayload(req.body?.stampEventCount, 0) : 0;
    const planType = normalizeBusinessAdPlanTypePayload(req.body?.planType || 'BASIC');
    const displayOrder = Number(req.body?.displayOrder) || 0;
    const requestedStatus = normalizeRegistrationStatus(req.body?.registrationStatus, 'UNREGISTERED');
    const isRegisteredStatus = requestedStatus === 'REGISTERED';
    const isActive = false;

    if (isRegisteredStatus && !isCompleteBusinessAdPayload({
      businessName, managerName, managerContact, title, region, district, category, openHour, closeHour, description: requestedDescription
    })) {
      return res.status(400).json({ message: '광고프로필 필수 항목을 모두 입력해주세요.' });
    }

    const stampEventError = getBusinessAdStampEventError({ useStampEvent, stampEventDescription, stampEventCount });
    if (stampEventError) {
      return res.status(400).json({ message: stampEventError });
    }

    const { imageUrl, description } = await resolveBusinessAdImages({
      imageUrl: requestedImageUrl,
      description: requestedDescription
    }, uploadedUrls);

    const insertId = await adminModel.createBusinessAd({
      ownerUserId: req.user.id,
      businessName,
      managerName,
      managerContact,
      title,
      imageUrl: imageUrl || BUSINESS_AD_DEFAULT_IMAGE_URL,
      linkUrl,
      region,
      district,
      category,
      openHour,
      closeHour,
      description,
      kakaoTalkId,
      telegramId,
      pieceChatNotice,
      showBusinessAddressMap,
      useVisitVerification,
      useStampEvent,
      stampEventDescription,
      stampEventCount,
      planType,
      displayOrder,
      isActive,
      registrationStatus: requestedStatus
    });
    uploadedUrls.length = 0;
    res.status(201).json({ id: insertId });
  } catch (error) {
    await deleteS3ObjectsByUrls(uploadedUrls);
    next(error);
  }
}

async function updateMyBusinessAd(req, res, next) {
  const uploadedUrls = [];

  try {
    const id = Number.parseInt(req.params.id, 10);
    if (!Number.isInteger(id) || id <= 0) return res.status(400).json({ message: '유효하지 않은 광고 ID입니다.' });

    const target = await adminModel.findBusinessAdById(id);
    if (!target || Number(target.ownerUserId) !== Number(req.user.id)) {
      return res.status(404).json({ message: '광고를 찾을 수 없습니다.' });
    }

    const businessName = pickTrimmedText(req.body, 'businessName', target.businessName || '');
    const managerName = pickTrimmedText(req.body, 'managerName', target.managerName || '');
    const managerContact = pickTrimmedText(req.body, 'managerContact', target.managerContact || '');
    const title = pickTrimmedText(req.body, 'title', target.title || '');
    const hasImageUrlPayload = Object.prototype.hasOwnProperty.call(req.body || {}, 'imageUrl');
    const requestedImageUrl = hasImageUrlPayload ? pickTrimmedText(req.body, 'imageUrl', '') : String(target.imageUrl || '').trim();
    const linkUrl = pickTrimmedText(req.body, 'linkUrl', target.linkUrl || '#') || '#';
    const region = pickTrimmedText(req.body, 'region', target.region || '');
    const district = pickTrimmedText(req.body, 'district', target.district || '');
    const category = pickTrimmedText(req.body, 'category', target.category || '');
    const openHour = pickTrimmedText(req.body, 'openHour', target.openHour || '');
    const closeHour = pickTrimmedText(req.body, 'closeHour', target.closeHour || '');
    const requestedDescription = pickTrimmedText(req.body, 'description', target.description || '');
    const kakaoTalkId = pickTrimmedText(req.body, 'kakaoTalkId', target.kakaoTalkId || '');
    const telegramId = pickTrimmedText(req.body, 'telegramId', target.telegramId || '');
    const pieceChatNotice = pickTrimmedText(req.body, 'pieceChatNotice', target.pieceChatNotice || '').slice(0, 500);
    const showBusinessAddressMap = Object.prototype.hasOwnProperty.call(req.body || {}, 'showBusinessAddressMap')
      ? normalizeBooleanPayload(req.body?.showBusinessAddressMap, false)
      : normalizeBooleanPayload(target.showBusinessAddressMap, false);
    const useStampEvent = Object.prototype.hasOwnProperty.call(req.body || {}, 'useStampEvent')
      ? normalizeBooleanPayload(req.body?.useStampEvent, false)
      : normalizeBooleanPayload(target.useStampEvent, false);
    const useVisitVerification = useStampEvent;
    const stampEventDescription = useStampEvent
      ? pickTrimmedText(req.body, 'stampEventDescription', target.stampEventDescription || '')
      : '';
    const stampEventCount = useStampEvent
      ? normalizePositiveIntPayload(
        Object.prototype.hasOwnProperty.call(req.body || {}, 'stampEventCount') ? req.body?.stampEventCount : target.stampEventCount,
        0
      )
      : 0;
    const planType = normalizeBusinessAdPlanTypePayload(pickTrimmedText(req.body, 'planType', target.planType || 'BASIC'));
    const displayOrder = Object.prototype.hasOwnProperty.call(req.body || {}, 'displayOrder') ? (Number(req.body?.displayOrder) || 0) : (Number(target.displayOrder) || 0);
    const requestedStatus = normalizeRegistrationStatus(req.body?.registrationStatus, target.registrationStatus || 'UNREGISTERED');
    const isRegisteredStatus = requestedStatus === 'REGISTERED';

    if (target.isCurrentlyVisible && !isRegisteredStatus) {
      return res.status(409).json({ message: '광고가 활성화되어 노출 중인 동안에는 광고프로필을 임시저장 상태로 변경할 수 없습니다.' });
    }

    const isActive = isRegisteredStatus && target.registrationStatus === 'REGISTERED'
      ? normalizeBooleanPayload(target.isActive, false)
      : false;

    if (isRegisteredStatus && !isCompleteBusinessAdPayload({
      businessName, managerName, managerContact, title, region, district, category, openHour, closeHour, description: requestedDescription
    })) {
      return res.status(400).json({ message: '광고프로필 필수 항목을 모두 입력해주세요.' });
    }

    const stampEventError = getBusinessAdStampEventError({ useStampEvent, stampEventDescription, stampEventCount });
    if (stampEventError) {
      return res.status(400).json({ message: stampEventError });
    }

    const { imageUrl, description } = await resolveBusinessAdImages({
      imageUrl: requestedImageUrl,
      description: requestedDescription
    }, uploadedUrls);
    const nextAdImages = { imageUrl: imageUrl || BUSINESS_AD_DEFAULT_IMAGE_URL, description };

    await adminModel.updateBusinessAd(id, {
      businessName,
      managerName,
      managerContact,
      title,
      imageUrl: nextAdImages.imageUrl,
      linkUrl,
      region,
      district,
      category,
      openHour,
      closeHour,
      description,
      kakaoTalkId,
      telegramId,
      pieceChatNotice,
      showBusinessAddressMap,
      useVisitVerification,
      useStampEvent,
      stampEventDescription,
      stampEventCount,
      planType,
      displayOrder,
      isActive,
      registrationStatus: requestedStatus
    });
    uploadedUrls.length = 0;
    await deleteUnreferencedBusinessAdImages(target, nextAdImages);
    res.json({ success: true });
  } catch (error) {
    await deleteS3ObjectsByUrls(uploadedUrls);
    next(error);
  }
}

async function createMyStampEventRequest(req, res, next) {
  try {
    const businessAdId = Number.parseInt(req.params.id, 10);
    if (!Number.isInteger(businessAdId) || businessAdId <= 0) {
      return res.status(400).json({ message: '유효한 광고 ID가 필요합니다.' });
    }
    if (!isRegularMemberUser(req.user)) {
      return res.status(403).json({ message: '광고 이벤트는 일반 회원만 참여할 수 있습니다.' });
    }

    const request = await createStampEventRequest({
      businessAdId,
      applicantUserId: req.user.id,
      requestType: req.body?.requestType
    });

    return res.status(201).json({
      message: '스탬프 이벤트 신청이 접수되었습니다.',
      content: request
    });
  } catch (error) {
    next(error);
  }
}

async function myStampEventRequests(req, res, next) {
  try {
    const [requests, pendingCount] = await Promise.all([
      listOwnerStampEventRequests(req.user.id, {
        status: req.query?.status || 'PENDING',
        limit: req.query?.limit
      }),
      countOwnerPendingStampEventRequests(req.user.id)
    ]);

    return res.json({
      content: requests,
      totalElements: requests.length,
      pendingCount
    });
  } catch (error) {
    next(error);
  }
}

async function reviewMyStampEventRequest(req, res, next) {
  try {
    const requestId = Number.parseInt(req.params.id, 10);
    if (!Number.isInteger(requestId) || requestId <= 0) {
      return res.status(400).json({ message: '유효한 신청 ID가 필요합니다.' });
    }

    const result = await reviewStampEventRequest({
      requestId,
      ownerUserId: req.user.id,
      status: req.body?.status,
      rejectionReason: req.body?.rejectionReason
    });

    return res.json(result);
  } catch (error) {
    next(error);
  }
}



async function getMyBusinessAdPlanConfig(req, res, next) {
  try {
    return res.json({
      content: {
        ...adminModel.getBusinessAdPlanDurationConfig(),
        ...adminModel.getPieceAdPlanDurationConfig()
      }
    });
  } catch (error) {
    next(error);
  }
}

async function updateMyBusinessAdActivation(req, res, next) {
  try {
    const id = Number.parseInt(req.params.id, 10);
    if (!Number.isInteger(id) || id <= 0) return res.status(400).json({ message: '유효하지 않은 광고 ID입니다.' });

    const target = await adminModel.findBusinessAdById(id);
    if (!target || Number(target.ownerUserId) !== Number(req.user.id)) {
      return res.status(404).json({ message: '광고를 찾을 수 없습니다.' });
    }

    const planTypePayload = String(req.body?.planType || '').trim().toUpperCase();
    const isPieceAdActivation = planTypePayload === 'PIECE';
    const nextActive = normalizeBooleanPayload(req.body?.isActive, false);
    if (!nextActive) {
      if (isPieceAdActivation) {
        await adminModel.setPieceAdActivationOff(id);
      } else {
        await adminModel.setBusinessAdActivationOff(id);
      }
      const updated = await adminModel.findBusinessAdById(id);
      return res.json({
        success: true,
        message: (isPieceAdActivation ? updated?.isPieceCurrentlyVisible : updated?.isCurrentlyVisible)
          ? '자동연장이 OFF되었습니다. 진행 중인 광고는 만료일까지 노출됩니다.'
          : '자동연장이 OFF되었습니다.',
        content: updated
      });
    }

    const businessProfile = await getBusinessProfileByUserId(req.user.id);
    if (!isBusinessProfileRegisteredForAdActivation(businessProfile)) {
      return res.status(400).json({ message: '사업자정보 또는 광고프로필이 등록 상태여야 광고를 활성화할 수 있습니다.' });
    }

    const autoRenew = normalizeBooleanPayload(req.body?.autoRenew, true);
    const activation = isPieceAdActivation
      ? await adminModel.activatePieceAdWithStamp({
          adId: id,
          ownerUserId: req.user.id,
          autoRenew
        })
      : await adminModel.activateBusinessAdWithStamp({
          adId: id,
          ownerUserId: req.user.id,
          planType: req.body?.planType,
          autoRenew
        });
    const totalStamps = await getUserStampBalance(req.user.id, STAMP_TYPES.BUSINESS);
    const updated = await adminModel.findBusinessAdById(id);

    return res.json({
      success: true,
      message: activation.consumedStampCount > 0
        ? `스탬프 ${activation.consumedStampCount}개를 사용해 ${activation.durationLabel || `${activation.durationDays}일`}간 ${isPieceAdActivation ? '조각제휴 광고' : '광고'}가 활성화되었습니다.${autoRenew ? ' 자동연장이 ON되었습니다.' : ''}`
        : `진행 중인 ${isPieceAdActivation ? '조각제휴 광고' : '광고'} 자동연장이 ${autoRenew ? 'ON' : 'OFF'}으로 변경되었습니다.`,
      activation,
      totalStamps,
      content: updated
    });
  } catch (error) {
    next(error);
  }
}


async function jumpMyBusinessAd(req, res, next) {
  try {
    const id = Number.parseInt(req.params.id, 10);
    if (!Number.isInteger(id) || id <= 0) return res.status(400).json({ message: '유효하지 않은 광고 ID입니다.' });

    const updated = await adminModel.jumpBusinessAd({ adId: id, ownerUserId: req.user.id });
    return res.json({
      success: true,
      message: `점프를 사용해 광고 노출 순서를 최상위로 올렸습니다. 오늘 남은 점프: ${Number(updated?.dailyJumpRemaining || 0).toLocaleString('ko-KR')}개`,
      content: updated
    });
  } catch (error) {
    next(error);
  }
}


async function getMyBusinessAdJumpSchedules(req, res, next) {
  try {
    const id = Number.parseInt(req.params.id, 10);
    if (!Number.isInteger(id) || id <= 0) return res.status(400).json({ message: '유효하지 않은 광고 ID입니다.' });
    const content = await adminModel.listBusinessAdJumpSchedules({ adId: id, ownerUserId: req.user.id });
    return res.json({ success: true, content });
  } catch (error) {
    next(error);
  }
}

async function updateMyBusinessAdJumpSchedules(req, res, next) {
  try {
    const id = Number.parseInt(req.params.id, 10);
    if (!Number.isInteger(id) || id <= 0) return res.status(400).json({ message: '유효하지 않은 광고 ID입니다.' });
    const content = await adminModel.replaceBusinessAdJumpSchedules({
      adId: id,
      ownerUserId: req.user.id,
      schedules: Array.isArray(req.body?.schedules) ? req.body.schedules : []
    });
    return res.json({ success: true, message: '자동 점프 스케줄이 저장되었습니다.', content });
  } catch (error) {
    next(error);
  }
}

async function deleteMyBusinessAd(req, res, next) {
  try {
    const id = Number.parseInt(req.params.id, 10);
    if (!Number.isInteger(id) || id <= 0) return res.status(400).json({ message: '유효하지 않은 광고 ID입니다.' });

    const target = await adminModel.findBusinessAdById(id);
    if (!target || Number(target.ownerUserId) !== Number(req.user.id)) {
      return res.status(404).json({ message: '광고를 찾을 수 없습니다.' });
    }

    await adminModel.deleteBusinessAd(id);
    await deleteS3ObjectsByUrls(collectBusinessAdImageUrls(target));
    res.json({ success: true });
  } catch (error) {
    next(error);
  }
}

async function getMyBusinessProfile(req, res, next) {
  try {
    const profile = await getBusinessProfileByUserId(req.user.id);
    if (!profile) {
      return res.json({
        registrationStatus: 'UNREGISTERED',
        approvalStatus: 'PENDING',
        rejectionReason: '',
        businessInfo: {}
      });
    }

    const rawBusinessInfo = profile.businessInfo;
    let businessInfo = {};
    if (rawBusinessInfo && typeof rawBusinessInfo === 'object') {
      businessInfo = rawBusinessInfo;
    } else if (typeof rawBusinessInfo === 'string') {
      try {
        businessInfo = JSON.parse(rawBusinessInfo);
      } catch (error) {
        businessInfo = {};
      }
    }

    const normalizedApprovalStatus = normalizeBusinessProfileApprovalStatus(profile.approvalStatus, 'PENDING');
    const hasLastApprovedBusinessInfo = Object.keys(parseBusinessInfoValue(profile.lastApprovedBusinessInfo)).length > 0;

    res.json({
      registrationStatus: normalizeBusinessProfileRegistrationStatus(profile.registrationStatus, 'UNREGISTERED'),
      approvalStatus: normalizedApprovalStatus,
      rejectionReason: profile.rejectionReason || '',
      businessInfo,
      revertedToLastApprovedBusinessInfo: normalizedApprovalStatus === 'REJECTED' && hasLastApprovedBusinessInfo
    });
  } catch (error) {
    next(error);
  }
}

async function saveMyBusinessProfile(req, res, next) {
  try {
    const businessInfo = (req.body?.businessInfo && typeof req.body.businessInfo === 'object') ? req.body.businessInfo : {};

    if (Object.prototype.hasOwnProperty.call(req.body || {}, 'registrationStatus')
      && !isBusinessProfileRegistrationStatusAllowed(req.body.registrationStatus)) {
      return res.status(400).json({ message: '사업자정보 임시저장은 지원하지 않습니다.' });
    }

    const registrationStatus = normalizeBusinessProfileRegistrationStatus(req.body?.registrationStatus, 'UNREGISTERED');
    if (await hasCurrentlyVisibleBusinessAd(req.user.id)) {
      return res.status(409).json({ message: '광고가 활성화되어 노출 중인 동안에는 사업자정보를 변경할 수 없습니다.' });
    }

    const existingProfile = await getBusinessProfileByUserId(req.user.id);
    if (isBusinessProfilePendingReview(existingProfile, req.user)) {
      return res.status(409).json({ message: '이미 접수된 기업회원 신청이 검토중입니다. 검토 완료 후 다시 이용해주세요.' });
    }

    if (hasBlockedBusinessImageInspection(businessInfo)) {
      return res.status(400).json({ message: '이미지 검사 통과 또는 관리자검토 요청 후 사업자정보를 저장할 수 있습니다.' });
    }

    let businessRegistrationVerification = null;

    if (registrationStatus === 'REGISTERED') {
      const requiredValues = {
        licenseImageName: String(businessInfo.licenseImageName || '').trim(),
        businessNumber: normalizeBusinessRegistrationNumber(businessInfo.businessNumber),
        businessName: String(businessInfo.businessName || '').trim(),
        businessOwner: String(businessInfo.businessOwner || '').trim(),
        businessAddress: String(businessInfo.businessAddress || '').trim()
      };

      if (Object.values(requiredValues).some((value) => !value) || requiredValues.businessNumber.length !== 10) {
        return res.status(400).json({ message: '사업자정보 필수 항목을 모두 입력해주세요.' });
      }

      if (!hasValidBusinessImageInspection(businessInfo, 'licenseImageName', 'licenseImageOcrStatus')
        || !hasValidBusinessImageInspection(businessInfo, 'permitImageName', 'permitImageOcrStatus')) {
        return res.status(400).json({ message: '사업자등록증과 영업허가증 이미지 검사 통과 또는 관리자검토 요청 후 기업회원 신청/사업자정보 저장이 가능합니다.' });
      }

      businessRegistrationVerification = await verifyBusinessRegistrationNumberWithNts(requiredValues.businessNumber);
      if (!businessRegistrationVerification.valid) {
        return res.status(400).json({ message: businessRegistrationVerification.message || '국세청에 등록된 계속사업자 번호가 아닙니다.' });
      }
    }

    const uploadedBusinessInfoImageUrls = [];
    let normalizedBusinessInfo;
    let shouldResetReviewStatus = false;
    let shouldCaptureInitialApprovedSnapshot = false;

    try {
      normalizedBusinessInfo = await uploadBusinessInfoDataUrlImages({
        ...businessInfo,
        businessNumber: formatBusinessRegistrationNumber(businessInfo.businessNumber)
      }, uploadedBusinessInfoImageUrls);
      delete normalizedBusinessInfo.billingType;

      if (businessRegistrationVerification?.valid) {
        normalizedBusinessInfo.businessNumberVerificationStatus = 'valid';
        normalizedBusinessInfo.businessRegistrationStatusName = businessRegistrationVerification.statusName || '';
        normalizedBusinessInfo.businessRegistrationStatusCode = businessRegistrationVerification.statusCode || '';
      }

      const isBusinessMember = String(req.user?.member_type || req.user?.memberType || '').toUpperCase() === 'BUSINESS';
      const isApprovedBusinessProfile = existingProfile
        && normalizeBusinessProfileRegistrationStatus(existingProfile.registrationStatus, 'UNREGISTERED') === 'REGISTERED'
        && normalizeBusinessProfileApprovalStatus(existingProfile.approvalStatus, 'PENDING') === 'APPROVED';
      const businessInfoChanged = existingProfile ? hasBusinessInfoChanged(existingProfile.businessInfo, normalizedBusinessInfo) : true;
      shouldResetReviewStatus = registrationStatus === 'REGISTERED'
        && (!isBusinessMember || (isBusinessMember && businessInfoChanged));
      shouldCaptureInitialApprovedSnapshot = isBusinessMember
        && isApprovedBusinessProfile
        && !existingProfile.lastApprovedBusinessInfo
        && businessInfoChanged;

      await upsertBusinessProfileByUserId(req.user.id, {
        companyName: String(businessInfo.businessName || '').trim() || null,
        businessRegistrationNumber: normalizedBusinessInfo.businessNumber || null,
        managerName: String(businessInfo.businessOwner || '').trim() || null,
        contactPhone: String(req.user.phone || '').trim() || null,
        registrationStatus,
        businessInfo: normalizedBusinessInfo,
        lastApprovedBusinessInfo: shouldCaptureInitialApprovedSnapshot ? parseBusinessInfoValue(existingProfile.businessInfo) : undefined,
        approvalStatus: shouldResetReviewStatus ? 'PENDING' : null,
        rejectionReason: shouldResetReviewStatus ? null : undefined
      });
    } catch (error) {
      await deleteUploadedBusinessInfoImagesOnFailure(uploadedBusinessInfoImageUrls);
      throw error;
    }

    if (existingProfile) {
      await deleteUnreferencedBusinessInfoImages(existingProfile.businessInfo, [
        normalizedBusinessInfo,
        existingProfile.lastApprovedBusinessInfo,
        shouldCaptureInitialApprovedSnapshot ? existingProfile.businessInfo : null
      ]);
    }

    res.json({
      success: true,
      registrationStatus,
      approvalStatus: shouldResetReviewStatus ? 'PENDING' : (existingProfile?.approvalStatus || 'PENDING'),
      requiresAdminReview: shouldResetReviewStatus
    });
  } catch (error) {
    next(error);
  }
}


async function verifyMyBusinessRegistration(req, res, next) {
  try {
    const businessNumber = normalizeBusinessRegistrationNumber(req.body?.businessNumber);
    if (businessNumber.length !== 10) {
      return res.status(400).json({ message: '사업자등록번호 숫자 10자리를 입력해주세요.' });
    }

    const verification = await verifyBusinessRegistrationNumberWithNts(businessNumber);
    res.json({
      success: true,
      businessNumber: formatBusinessRegistrationNumber(businessNumber),
      ...verification
    });
  } catch (error) {
    next(error);
  }
}

async function withdrawMyAccount(req, res, next) {
  try {
    const reason = String(req.body?.reason || '').trim();
    const identityVerificationId = String(req.body?.identityVerificationId || '').trim();

    if (!reason) {
      return res.status(400).json({ message: '탈퇴 사유를 입력해주세요.' });
    }

    if (reason.length > 500) {
      return res.status(400).json({ message: '탈퇴 사유는 500자 이하로 입력해주세요.' });
    }

    if (!identityVerificationId) {
      return res.status(400).json({ message: '본인인증 확인 정보가 필요합니다.' });
    }

    const [businessProfile, businessAds] = await Promise.all([
      getBusinessProfileByUserId(req.user.id),
      adminModel.listBusinessAdsByOwner(req.user.id)
    ]);

    await withdrawUserById(req.user.id, { reason });
    await deleteS3ObjectsByUrls([
      ...collectBusinessInfoImageUrls(businessProfile?.businessInfo, businessProfile?.lastApprovedBusinessInfo),
      ...collectBusinessAdImageUrls(...businessAds)
    ]);
    res.json({ success: true, message: '회원 탈퇴가 완료되었습니다.' });
  } catch (error) {
    next(error);
  }
}

const BANNER_AD_IMAGE_MAX_BYTES = 5 * 1024 * 1024;

async function resolveBannerAdStore(placement, storeNo, { requireLiveVisible = false } = {}) {
  const config = bannerAuctionModel.getPlacementConfig(placement);
  if (!config?.requiresStore) return { storeNo: null, storeName: '' };
  const store = await liveModel.getStoreByNo(storeNo);
  if (!store) {
    const error = new Error('매장을 찾을 수 없습니다.');
    error.status = 404;
    throw error;
  }
  // 새 입찰은 PLAY LIVE 에 노출 중인 매장에만 허용한다. (입찰 취소는 기존 매장도 허용)
  if (requireLiveVisible) {
    const visibleStores = await liveModel.listLiveVisibleStores();
    if (!visibleStores.some((visibleStore) => Number(visibleStore.storeNo) === Number(store.storeNo))) {
      const error = new Error('현재 PLAY LIVE에 노출 중인 매장만 선택할 수 있습니다.');
      error.status = 400;
      throw error;
    }
  }
  return { storeNo: store.storeNo, storeName: store.storeName };
}

// 배너 입찰 매장 목록: PLAY LIVE 에 노출 중인 매장만
async function listBannerAdStores() {
  return (await liveModel.listLiveVisibleStores())
    .map((store) => ({
      storeNo: Number.parseInt(store.storeNo, 10),
      storeName: String(store.storeName || '').trim(),
      storeEmoji: String(store.storeEmoji || '').trim(),
      location: String(store.location || '').trim(),
      industryCode: String(store.industryCode || '').trim()
    }))
    .filter((store) => Number.isInteger(store.storeNo) && store.storeNo > 0 && store.storeName)
    .sort((a, b) => a.storeNo - b.storeNo);
}

async function resolveBannerAdImageUpload(imageUrl, uploadedUrls) {
  const normalized = String(imageUrl || '').trim();
  if (!isDataUrlImage(normalized)) return normalized;
  const uploaded = await uploadDataUrlToS3({
    dataUrl: normalized,
    fileName: `banner-ad.${getImageExtensionFromDataUrl(normalized)}`,
    folder: 'banner-ads',
    allowedMimeTypes: BUSINESS_AD_IMAGE_MIME_TYPES,
    maxBytes: BANNER_AD_IMAGE_MAX_BYTES
  });
  uploadedUrls.push(uploaded.url);
  return uploaded.url;
}

function sendBannerAdError(error, res, next) {
  if (error?.status && error.status < 500) return res.status(error.status).json({ message: error.message });
  return next(error);
}

// 광고 활성화 > 배너광고 탭: 위치별 입찰 현황
async function getMyBannerAds(req, res, next) {
  try {
    const placement = String(req.query.placement || 'HOME').trim().toUpperCase();
    const config = bannerAuctionModel.getPlacementConfig(placement);
    if (!config) return res.status(400).json({ message: '유효한 배너 위치를 선택해주세요.' });

    const stores = config.requiresStore ? await listBannerAdStores() : [];
    const requestedStoreNo = Number.parseInt(req.query.storeNo, 10);
    const storeNo = config.requiresStore
      ? (stores.some((store) => store.storeNo === requestedStoreNo) ? requestedStoreNo : (stores[0]?.storeNo ?? null))
      : null;

    const [overview, totalStamps, businessProfile, recentBids] = await Promise.all([
      bannerAuctionModel.getPlacementOverview({ ownerUserId: req.user.id, placement, storeNo }),
      getUserStampBalance(req.user.id, STAMP_TYPES.BUSINESS),
      getBusinessProfileByUserId(req.user.id),
      bannerAuctionModel.listMyRecentBids(req.user.id)
    ]);
    const exposingPeriodKeys = bannerAuctionModel.getExposingPeriodKeys();

    return res.json({
      content: {
        ...overview,
        placements: Object.values(bannerAuctionModel.BANNER_AUCTION_PLACEMENTS),
        // 이번 주(전환 기간엔 이번 달 월 경매 포함) 낙찰되어 노출 중인 위치 (상품 카드 '활성화 중' 표시용, LIVE는 매장 무관)
        exposedPlacements: [...new Set(recentBids
          .filter((bid) => exposingPeriodKeys.includes(bid.targetMonth) && bid.status === 'WON' && !bid.isHidden)
          .map((bid) => bid.placement))],
        stores,
        // 다음 주 LIVE 입찰이 있는 매장 (매장 선택 목록의 '입찰중/낙찰' 표시용)
        myLiveBidStores: recentBids
          .filter((bid) => bid.placement === 'LIVE' && bid.targetMonth === overview.upcoming.targetMonth)
          .map((bid) => ({ storeNo: bid.storeNo, status: bid.status, bidStamps: bid.bidStamps })),
        totalStamps,
        canBid: isBusinessProfileRegisteredForAdActivation(businessProfile)
      }
    });
  } catch (error) {
    return sendBannerAdError(error, res, next);
  }
}

async function placeMyBannerAdBid(req, res, next) {
  try {
    const businessProfile = await getBusinessProfileByUserId(req.user.id);
    if (!isBusinessProfileRegisteredForAdActivation(businessProfile)) {
      return res.status(400).json({ message: '사업자정보 승인과 업체광고프로필 등록이 완료되어야 배너광고에 입찰할 수 있습니다.' });
    }
    const placement = String(req.body?.placement || '').trim().toUpperCase();
    const store = await resolveBannerAdStore(placement, req.body?.storeNo, { requireLiveVisible: true });
    const result = await bannerAuctionModel.placeBid({
      ownerUserId: req.user.id,
      placement,
      storeNo: store.storeNo,
      storeName: store.storeName,
      bidStamps: Number(req.body?.bidStamps)
    });
    const totalStamps = await getUserStampBalance(req.user.id, STAMP_TYPES.BUSINESS);
    return res.json({ success: true, message: `스탬프 ${result.chargedStamps}개로 입찰이 완료되었습니다.`, totalStamps });
  } catch (error) {
    return sendBannerAdError(error, res, next);
  }
}

// 배너광고 자동입찰 켜기/끄기 (켤 때 입찰 기간이면 이번 주차에 바로 입찰)
async function setMyBannerAdAutoBid(req, res, next) {
  try {
    const placement = String(req.body?.placement || '').trim().toUpperCase();
    const enabled = Boolean(req.body?.enabled);
    if (enabled) {
      const businessProfile = await getBusinessProfileByUserId(req.user.id);
      if (!isBusinessProfileRegisteredForAdActivation(businessProfile)) {
        return res.status(400).json({ message: '사업자정보 승인과 업체광고프로필 등록이 완료되어야 자동입찰을 설정할 수 있습니다.' });
      }
    }
    const store = await resolveBannerAdStore(placement, req.body?.storeNo, { requireLiveVisible: enabled });
    const result = await bannerAuctionModel.setAutoBid({
      ownerUserId: req.user.id,
      placement,
      storeNo: store.storeNo,
      storeName: store.storeName,
      enabled,
      bidStamps: Number(req.body?.bidStamps)
    });
    const totalStamps = await getUserStampBalance(req.user.id, STAMP_TYPES.BUSINESS);
    const message = enabled
      ? `매주 ${result.autoBid?.bidStamps}스탬프 자동입찰이 설정되었습니다.${result.placedNow ? ' 이번 주차 입찰도 함께 완료되었습니다.' : ''}`
      : '자동입찰이 해제되었습니다. 이미 넣은 이번 주차 입찰은 그대로 유지됩니다.';
    return res.json({ success: true, message, autoBid: result.autoBid, totalStamps });
  } catch (error) {
    return sendBannerAdError(error, res, next);
  }
}

async function cancelMyBannerAdBid(req, res, next) {
  try {
    const placement = String(req.body?.placement || req.query.placement || '').trim().toUpperCase();
    const store = await resolveBannerAdStore(placement, req.body?.storeNo ?? req.query.storeNo);
    const result = await bannerAuctionModel.cancelBid({
      ownerUserId: req.user.id,
      placement,
      storeNo: store.storeNo,
      storeName: store.storeName
    });
    const totalStamps = await getUserStampBalance(req.user.id, STAMP_TYPES.BUSINESS);
    return res.json({ success: true, message: `입찰이 취소되어 스탬프 ${result.refundedStamps}개가 환불되었습니다.`, totalStamps });
  } catch (error) {
    return sendBannerAdError(error, res, next);
  }
}

// 배너광고 관리: 위치별 소재 설정
async function getMyBannerAdCreatives(req, res, next) {
  try {
    const creatives = await bannerAuctionModel.listCreatives(req.user.id);
    return res.json({
      content: {
        placements: Object.values(bannerAuctionModel.BANNER_AUCTION_PLACEMENTS),
        creatives
      }
    });
  } catch (error) {
    return sendBannerAdError(error, res, next);
  }
}

async function saveMyBannerAdCreative(req, res, next) {
  const uploadedUrls = [];
  try {
    const placement = String(req.params.placement || '').trim().toUpperCase();
    // 새 이미지(data URL)만 S3에 업로드하고, 그 외 값은 무시해 기존에 저장된 이미지를 유지한다.
    const rawImageUrl = String(req.body?.imageUrl || '').trim();
    const imageUrl = isDataUrlImage(rawImageUrl) ? await resolveBannerAdImageUpload(rawImageUrl, uploadedUrls) : '';
    const result = await bannerAuctionModel.saveCreative({
      ownerUserId: req.user.id,
      placement,
      title: req.body?.title,
      imageUrl,
      removeImage: req.body?.removeImage === true,
      linkUrl: req.body?.linkUrl
    });
    if (result.previousImageUrl && result.previousImageUrl !== result.imageUrl
      && await bannerAuctionModel.countCreativesUsingImage(result.previousImageUrl) === 0) {
      await deleteS3ObjectsByUrls([result.previousImageUrl]).catch(() => {});
    }
    return res.json({ success: true, message: '배너 설정이 저장되었습니다.' });
  } catch (error) {
    await deleteS3ObjectsByUrls(uploadedUrls).catch(() => {});
    return sendBannerAdError(error, res, next);
  }
}

module.exports = {
  publicProfile,
  myStats,
  myPointHistories,
  myStampHistories,
  myStampPaymentHistories,
  purchaseMyStamps,
  myStampPaymentStatus,
  cancelMyStampPayment,
  cancelMyUnpaidStampPayment,
  requestMyStampRefund,
  myActivity,
  myLiveAccessStatus,
  myNotifications,
  myAdminMessages,
  markMyNotificationsRead,
  markMyNotificationsReadAll,
  readMyAdminMessage,
  myReadPosts,
  markMyPostsRead,
  updateMyProfile,
  listMyBusinessAds,
  createMyBusinessAd,
  updateMyBusinessAd,
  getMyBusinessAdPlanConfig,
  updateMyBusinessAdActivation,
  jumpMyBusinessAd,
  getMyBusinessAdJumpSchedules,
  updateMyBusinessAdJumpSchedules,
  deleteMyBusinessAd,
  getMyBusinessProfile,
  saveMyBusinessProfile,
  verifyMyBusinessRegistration,
  createMyStampEventRequest,
  myStampEventRequests,
  reviewMyStampEventRequest,
  getMyBannerAds,
  placeMyBannerAdBid,
  cancelMyBannerAdBid,
  setMyBannerAdAutoBid,
  getMyBannerAdCreatives,
  saveMyBannerAdCreative,
  withdrawMyAccount
};

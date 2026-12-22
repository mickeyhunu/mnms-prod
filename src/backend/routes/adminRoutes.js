/**
 * 파일 역할: 관리자 전용 API 엔드포인트와 컨트롤러를 매핑하는 라우트 파일.
 */
const express = require('express');
const postModel = require('../models/postModel');
const adminModel = require('../models/adminModel');
const liveModel = require('../models/liveModel');
const supportController = require('../controllers/supportController');
const supportModel = require('../models/supportModel');
const { findByNicknameExceptUser } = require('../models/userModel');
const { authMiddleware, adminMiddleware } = require('../middlewares/authMiddleware');
const { LOGIN_STATUS } = require('../utils/loginRestriction');
const { deleteS3ObjectByUrl, extractS3KeyFromUrl, uploadDataUrlToS3 } = require('../utils/fileUpload');
const { deleteRejectedBusinessInfoImages, deleteUnreferencedBusinessInfoImages } = require('../utils/businessProfileImages');
const { validateNickname } = require('../utils/nicknamePolicy');
const { validatePassword } = require('../utils/authPolicy');
const { hashPassword } = require('../utils/passwordHasher');
const posterModel = require('../models/posterModel');
const { STAMP_TYPES, getUserStampBalance, adjustUserStampsByAdmin } = require('../models/stampModel');
const attendanceCommentModel = require('../models/attendanceCommentModel');
const adminMessageModel = require('../models/adminMessageModel');
const bannerAuctionModel = require('../models/bannerAuctionModel');
const stampRefundModel = require('../models/stampRefundModel');

const router = express.Router();

function isBusinessAuthor(item) {
  const role = String(item?.authorRole || item?.author_role || item?.role || '').toUpperCase();
  const memberType = String(item?.authorMemberType || item?.memberType || item?.member_type || '').toUpperCase();
  return role === 'BUSINESS' || memberType === 'BUSINESS';
}

function hasSubmittedBusinessDocument(profile = {}, imageNameKey, imageDataUrlKey) {
  const businessInfo = profile.businessInfo || {};
  const imageName = String(businessInfo?.[imageNameKey] || '').trim();
  const imageDataUrl = String(businessInfo?.[imageDataUrlKey] || '').trim();
  return Boolean(imageName && imageName !== '등록할 이미지를 선택해주세요.' && imageDataUrl);
}

function hasRequiredBusinessReviewDocuments(profile = {}) {
  return hasSubmittedBusinessDocument(profile, 'licenseImageName', 'licenseImageDataUrl')
    && hasSubmittedBusinessDocument(profile, 'permitImageName', 'permitImageDataUrl');
}

function isMasterAdminUser(user = {}) {
  return String(user?.login_id || '').trim().toLowerCase() === 'master';
}

function isManagedUserAccount(user = {}) {
  const role = String(user?.role || '').toUpperCase();
  return role === 'MEMBER' || role === 'BUSINESS';
}

function revealAnonymousAuthorForAdmin(item) {
  const boardType = String(item?.boardType || item?.board_type || '').toUpperCase();
  const authorRole = String(item?.authorRole || item?.author_role || item?.role || '').toUpperCase();
  if (boardType !== 'ANON' || isBusinessAuthor(item) || authorRole === 'ADMIN') {
    return item;
  }

  const nickname = String(item?.authorNickname || '').trim();
  return {
    ...item,
    authorNickname: nickname && nickname !== '익명' ? `익명(${nickname})` : '익명'
  };
}

router.use(authMiddleware, adminMiddleware);

function parsePosterPayload(body = {}) {
  return {
    title: String(body.title || '').trim(),
    imageUrl: String(body.imageUrl || '').trim(),
    targetUrl: String(body.targetUrl || '').trim(),
    isActive: body.isActive === true,
    displayOrder: Number.isFinite(Number(body.displayOrder)) ? Math.trunc(Number(body.displayOrder)) : 0
  };
}

function isValidPosterTargetUrl(value) {
  if (!value) return true;
  if (value.startsWith('/') && !value.startsWith('//')) return true;
  try {
    return ['http:', 'https:'].includes(new URL(value).protocol);
  } catch (error) {
    return false;
  }
}

const POSTER_IMAGE_MIME_TYPES = ['image/jpeg', 'image/png', 'image/gif', 'image/webp', 'image/heic', 'image/heif'];

async function uploadPosterImage(imageFile) {
  if (!imageFile?.dataUrl) return null;
  return uploadDataUrlToS3({
    dataUrl: imageFile.dataUrl,
    fileName: imageFile.fileName,
    folder: 'posters',
    allowedMimeTypes: POSTER_IMAGE_MIME_TYPES,
    maxBytes: 12 * 1024 * 1024
  });
}

router.get('/posters', async (req, res, next) => {
  try { res.json({ content: await posterModel.list() }); } catch (error) { next(error); }
});

router.post('/posters', async (req, res, next) => {
  let uploadedImage = null;
  try {
    const payload = parsePosterPayload(req.body);
    if (!payload.title || !req.body.imageFile?.dataUrl) return res.status(400).json({ message: '포스터 이름과 이미지는 필수입니다.' });
    if (!isValidPosterTargetUrl(payload.targetUrl)) return res.status(400).json({ message: '이동 URL 형식을 확인해주세요.' });
    uploadedImage = await uploadPosterImage(req.body.imageFile);
    payload.imageUrl = uploadedImage.url;
    res.status(201).json(await posterModel.create({ ...payload, createdBy: req.user?.id }));
  } catch (error) {
    if (uploadedImage?.url) await deleteS3ObjectByUrl(uploadedImage.url).catch(() => {});
    next(error);
  }
});

router.put('/posters/:id', async (req, res, next) => {
  let uploadedImage = null;
  try {
    const id = Number.parseInt(req.params.id, 10);
    const payload = parsePosterPayload(req.body);
    if (!Number.isInteger(id) || id <= 0 || !payload.title) return res.status(400).json({ message: '포스터 정보를 확인해주세요.' });
    if (!isValidPosterTargetUrl(payload.targetUrl)) return res.status(400).json({ message: '이동 URL 형식을 확인해주세요.' });
    const previousPoster = await posterModel.findById(id);
    if (!previousPoster) return res.status(404).json({ message: '포스터를 찾을 수 없습니다.' });
    uploadedImage = await uploadPosterImage(req.body.imageFile);
    payload.imageUrl = uploadedImage?.url || previousPoster.imageUrl;
    const poster = await posterModel.update(id, payload);
    if (!poster) return res.status(404).json({ message: '포스터를 찾을 수 없습니다.' });
    if (previousPoster.imageUrl && previousPoster.imageUrl !== poster.imageUrl) {
      try {
        await deleteS3ObjectByUrl(previousPoster.imageUrl);
      } catch (deleteError) {
        console.error('기존 포스터 이미지를 삭제하지 못했습니다.', deleteError);
      }
    }
    uploadedImage = null;
    res.json(poster);
  } catch (error) {
    if (uploadedImage?.url) await deleteS3ObjectByUrl(uploadedImage.url).catch(() => {});
    next(error);
  }
});

router.delete('/posters/:id', async (req, res, next) => {
  try {
    const id = Number.parseInt(req.params.id, 10);
    const poster = await posterModel.findById(id);
    if (!poster) return res.status(404).json({ message: '포스터를 찾을 수 없습니다.' });
    await posterModel.remove(id);
    await deleteS3ObjectByUrl(poster.imageUrl);
    res.json({ success: true });
  } catch (error) { next(error); }
});


router.get('/review-summary', async (req, res, next) => {
  try {
    const [pendingInquiries, pendingBusinessApplications, recentInquiries, recentBusinessApplications, reportedAttendanceComments, pendingStampRefunds] = await Promise.all([
      supportModel.countPendingInquiries(),
      adminModel.countPendingBusinessApplications(),
      supportModel.listRecentPendingInquiries({ limit: 5 }),
      adminModel.listRecentPendingBusinessApplications({ limit: 5 }),
      attendanceCommentModel.countReported(),
      stampRefundModel.countPendingStampRefunds()
    ]);

    res.json({
      pendingInquiries,
      pendingBusinessApplications,
      totalPending: pendingInquiries + pendingBusinessApplications,
      recentInquiries,
      recentBusinessApplications,
      reportedAttendanceComments,
      pendingStampRefunds
    });
  } catch (error) {
    next(error);
  }
});

router.get('/attendance-comments', async (_req, res, next) => {
  try { res.json({ content: await attendanceCommentModel.listAdmin() }); } catch (error) { next(error); }
});

router.put('/attendance-comments/:id/hide', async (req, res, next) => {
  try {
    const id = Number.parseInt(req.params.id, 10);
    if (!Number.isInteger(id) || id <= 0) return res.status(400).json({ message: '코멘트 정보를 확인해주세요.' });
    const isHidden = Boolean(req.body?.isHidden);
    if (!await attendanceCommentModel.setHidden(id, req.user.id, isHidden)) {
      return res.status(404).json({ message: '가릴 수 있는 코멘트를 찾을 수 없습니다.' });
    }
    res.json({ success: true, isHidden });
  } catch (error) { next(error); }
});

router.put('/attendance-comments/:id/resolve-reports', async (req, res, next) => {
  try {
    const id = Number.parseInt(req.params.id, 10);
    if (!Number.isInteger(id) || id <= 0) return res.status(400).json({ message: '코멘트 정보를 확인해주세요.' });
    if (!await attendanceCommentModel.resolveReports(id, req.user.id)) {
      return res.status(404).json({ message: '신고를 확인할 코멘트를 찾을 수 없습니다.' });
    }
    res.json({ success: true });
  } catch (error) { next(error); }
});

router.delete('/attendance-comments/:id', async (req, res, next) => {
  try {
    const id = Number.parseInt(req.params.id, 10);
    if (!Number.isInteger(id) || id <= 0) return res.status(400).json({ message: '코멘트 정보를 확인해주세요.' });
    if (!await attendanceCommentModel.remove(id)) return res.status(404).json({ message: '코멘트를 찾을 수 없습니다.' });
    res.json({ success: true });
  } catch (error) { next(error); }
});

router.get('/stats/dashboard', async (req, res, next) => {
  try {
    const rangeDays = Number.parseInt(req.query.rangeDays || '14', 10);
    const period = String(req.query.period || 'daily').toLowerCase();
    const dashboard = await adminModel.getDashboardStats(rangeDays, { period });
    res.json(dashboard);
  } catch (error) {
    next(error);
  }
});

router.get('/posts', async (req, res, next) => {
  try {
    const { rows, total } = await postModel.listPosts(0, 10000, { boardType: 'ALL', includeDeleted: true });
    const content = rows.map(({ withdrawnAuthorNickname, ...post }) => revealAnonymousAuthorForAdmin(
      withdrawnAuthorNickname ? { ...post, authorNickname: withdrawnAuthorNickname } : post
    ));
    res.json({ content, totalElements: total });
  } catch (error) {
    next(error);
  }
});

router.get('/comments', async (req, res, next) => {
  try {
    const rows = await postModel.listAllCommentsForAdmin();
    const content = rows.map((comment) => revealAnonymousAuthorForAdmin(comment));
    res.json({ content, totalElements: content.length });
  } catch (error) {
    next(error);
  }
});


router.put('/posts/:id/hide', async (req, res, next) => {
  try {
    const id = Number.parseInt(req.params.id, 10);
    if (!Number.isInteger(id) || id <= 0) return res.status(400).json({ message: '유효하지 않은 게시글 ID입니다.' });

    const post = await postModel.findPostByIdIncludingDeleted(id);
    if (!post) return res.status(404).json({ message: '게시글을 찾을 수 없습니다.' });
    if (post.is_deleted) return res.status(400).json({ message: '이미 삭제된 게시글입니다.' });

    const isHidden = Boolean(req.body?.isHidden);
    await postModel.setPostHidden(id, isHidden);
    res.json({ success: true, isHidden });
  } catch (error) {
    next(error);
  }
});

router.delete('/posts/:id', async (req, res, next) => {
  try {
    const id = Number.parseInt(req.params.id, 10);
    if (!Number.isInteger(id) || id <= 0) return res.status(400).json({ message: '유효하지 않은 게시글 ID입니다.' });

    const post = await postModel.findPostByIdIncludingDeleted(id);
    if (!post) return res.status(404).json({ message: '게시글을 찾을 수 없습니다.' });
    if (post.is_deleted) return res.status(400).json({ message: '이미 삭제된 게시글입니다.' });
    if (String(post.board_type || post.boardType || '').toUpperCase() === 'PIECE') {
      const pieceParticipantCount = await postModel.countPieceParticipants(id);
      if (pieceParticipantCount > 0) {
        return res.status(409).json({ message: '참여자가 있는 조각글은 삭제할 수 없습니다.' });
      }
    }

    await postModel.deletePost(id, req.user?.id || null);
    res.json({ success: true });
  } catch (error) {
    next(error);
  }
});


router.put('/comments/:id/hide', async (req, res, next) => {
  try {
    const id = Number.parseInt(req.params.id, 10);
    if (!Number.isInteger(id) || id <= 0) return res.status(400).json({ message: '유효하지 않은 댓글 ID입니다.' });

    const comment = await postModel.findCommentById(id);
    if (!comment) return res.status(404).json({ message: '댓글을 찾을 수 없습니다.' });
    if (comment.is_deleted) return res.status(400).json({ message: '이미 삭제된 댓글입니다.' });

    const isHidden = Boolean(req.body?.isHidden);
    await postModel.setCommentHidden(id, isHidden);
    res.json({ success: true, isHidden });
  } catch (error) {
    next(error);
  }
});

router.delete('/comments/:id', async (req, res, next) => {
  try {
    const id = Number.parseInt(req.params.id, 10);
    if (!Number.isInteger(id) || id <= 0) return res.status(400).json({ message: '유효하지 않은 댓글 ID입니다.' });

    const comment = await postModel.findCommentById(id);
    if (!comment) return res.status(404).json({ message: '댓글을 찾을 수 없습니다.' });
    if (comment.is_deleted) return res.status(400).json({ message: '이미 삭제된 댓글입니다.' });

    await postModel.deleteComment(id);
    res.json({ success: true });
  } catch (error) {
    next(error);
  }
});


router.get('/business-applications', async (req, res, next) => {
  try {
    const rows = await adminModel.listBusinessApplications();
    res.json({ content: rows, totalElements: rows.length });
  } catch (error) {
    next(error);
  }
});

router.put('/business-applications/:userId/review', async (req, res, next) => {
  try {
    const userId = Number.parseInt(req.params.userId, 10);
    if (!Number.isInteger(userId) || userId <= 0) return res.status(400).json({ message: '유효하지 않은 회원 ID입니다.' });

    const approvalStatus = String(req.body?.approvalStatus || '').toUpperCase();
    const rejectionReason = String(req.body?.rejectionReason || '').trim();
    const documentReviewConfirmed = req.body?.documentReviewConfirmed === true;

    if (!['APPROVED', 'REJECTED'].includes(approvalStatus)) {
      return res.status(400).json({ message: '승인 또는 반려 상태를 선택해주세요.' });
    }

    if (approvalStatus === 'REJECTED' && (!rejectionReason || rejectionReason.length > 500)) {
      return res.status(400).json({ message: '기업회원 신청/변경 반려 사유는 1자 이상 500자 이하로 입력해주세요.' });
    }

    const profile = await adminModel.findBusinessApplicationByUserId(userId);
    if (!profile) return res.status(404).json({ message: '기업회원 신청/변경 내역을 찾을 수 없습니다.' });

    if (!documentReviewConfirmed) {
      return res.status(400).json({ message: '사업자등록증과 영업허가증 첨부 서류 및 변경 내역 확인 후 검토를 처리할 수 있습니다.' });
    }

    if (approvalStatus === 'APPROVED' && !hasRequiredBusinessReviewDocuments(profile)) {
      return res.status(400).json({ message: '사업자등록증과 영업허가증 첨부 서류가 모두 있어야 승인할 수 있습니다.' });
    }

    await adminModel.reviewBusinessApplication(userId, { approvalStatus, rejectionReason, reviewedBy: req.user?.id || null });
    if (approvalStatus === 'APPROVED') {
      await deleteUnreferencedBusinessInfoImages(profile.lastApprovedBusinessInfo, [profile.businessInfo]);
    } else {
      await deleteRejectedBusinessInfoImages(profile.businessInfo, profile.lastApprovedBusinessInfo);
    }
    res.json({ success: true, message: approvalStatus === 'APPROVED' ? '기업회원 신청/변경을 승인했습니다.' : '기업회원 신청/변경을 반려했습니다.' });
  } catch (error) {
    next(error);
  }
});

router.get('/users', async (req, res, next) => {
  try {
    const rows = await adminModel.listUsers();
    const content = rows.map((user) => ({
      ...user,
      isCurrentUser: Number(user.id) === Number(req.user.id)
    }));
    res.json({ content, totalElements: content.length });
  } catch (error) {
    next(error);
  }
});

router.get('/admins', async (req, res, next) => {
  try {
    const rows = await adminModel.listAdmins();
    const content = rows.map((user) => ({
      ...user,
      isCurrentUser: Number(user.id) === Number(req.user.id)
    }));
    res.json({ content, totalElements: content.length });
  } catch (error) {
    next(error);
  }
});

router.get('/users/:id', async (req, res, next) => {
  try {
    const id = Number.parseInt(req.params.id, 10);
    if (!Number.isInteger(id) || id <= 0) return res.status(400).json({ message: '유효하지 않은 회원 ID입니다.' });

    const user = await adminModel.getUserDetail(id);
    if (!user || !isManagedUserAccount(user)) return res.status(404).json({ message: '회원을 찾을 수 없습니다.' });

    const stampType = String(user.role || '').toUpperCase() === 'BUSINESS'
      || String(user.memberType || user.member_type || '').toUpperCase() === 'BUSINESS'
      ? STAMP_TYPES.BUSINESS
      : STAMP_TYPES.MEMBER;
    const [activity, stampBalance] = await Promise.all([
      adminModel.getUserActivityOverview(id, { limit: 1000 }),
      getUserStampBalance(id, stampType)
    ]);

    res.json({
      user: {
        ...user,
        stampType,
        stampBalance,
        isCurrentUser: Number(user.id) === Number(req.user.id)
      },
      activity
    });
  } catch (error) {
    next(error);
  }
});

router.post('/users/:id/messages', async (req, res, next) => {
  try {
    const recipientUserId = Number.parseInt(req.params.id, 10);
    const title = String(req.body?.title || '').trim();
    const content = String(req.body?.content || '').trim();
    if (!Number.isInteger(recipientUserId) || recipientUserId <= 0) return res.status(400).json({ message: '유효하지 않은 회원 ID입니다.' });
    if (!title || title.length > 120) return res.status(400).json({ message: '제목은 1~120자로 입력해주세요.' });
    if (!content || content.length > 5000) return res.status(400).json({ message: '내용은 1~5,000자로 입력해주세요.' });
    const target = await adminModel.findUserById(recipientUserId);
    if (!target || !isManagedUserAccount(target)) return res.status(404).json({ message: '회원을 찾을 수 없습니다.' });
    const message = await adminMessageModel.create({ recipientUserId, senderAdminId: req.user.id, title, content });
    res.status(201).json({ success: true, message });
  } catch (error) { next(error); }
});

router.get('/messages', async (req, res, next) => {
  try {
    const hasRecipientFilter = req.query.recipientUserId !== undefined
      && String(req.query.recipientUserId).trim() !== '';
    const recipientUserId = hasRecipientFilter
      ? Number.parseInt(req.query.recipientUserId, 10)
      : undefined;
    if (hasRecipientFilter) {
      if (!Number.isInteger(recipientUserId) || recipientUserId <= 0) {
        return res.status(400).json({ message: '유효하지 않은 회원 ID입니다.' });
      }
      const target = await adminModel.findUserById(recipientUserId);
      if (!target || !isManagedUserAccount(target)) return res.status(404).json({ message: '회원을 찾을 수 없습니다.' });
    }
    const result = await adminMessageModel.listSentPage({
      page: req.query.page,
      limit: req.query.limit,
      recipientUserId
    });
    res.json(result);
  } catch (error) { next(error); }
});

router.put('/messages/:id', async (req, res, next) => {
  try {
    const id = Number.parseInt(req.params.id, 10);
    const title = String(req.body?.title || '').trim();
    const content = String(req.body?.content || '').trim();
    if (!Number.isInteger(id) || id <= 0) return res.status(400).json({ message: '유효하지 않은 쪽지 ID입니다.' });
    if (!title || title.length > 120) return res.status(400).json({ message: '제목은 1~120자로 입력해주세요.' });
    if (!content || content.length > 5000) return res.status(400).json({ message: '내용은 1~5,000자로 입력해주세요.' });
    const message = await adminMessageModel.update(id, { title, content });
    if (!message) return res.status(404).json({ message: '수정할 쪽지를 찾을 수 없습니다.' });
    res.json({ success: true, message });
  } catch (error) { next(error); }
});

router.delete('/messages/:id', async (req, res, next) => {
  try {
    const id = Number.parseInt(req.params.id, 10);
    if (!Number.isInteger(id) || id <= 0) return res.status(400).json({ message: '유효하지 않은 쪽지 ID입니다.' });
    const removed = await adminMessageModel.remove(id);
    if (!removed) return res.status(404).json({ message: '삭제할 쪽지를 찾을 수 없습니다.' });
    res.json({ success: true });
  } catch (error) { next(error); }
});

router.post('/users/:id/stamps/adjust', async (req, res, next) => {
  try {
    if (!isMasterAdminUser(req.user)) {
      return res.status(403).json({ message: '마스터 관리자만 스탬프를 지급하거나 차감할 수 있습니다.' });
    }

    const id = Number.parseInt(req.params.id, 10);
    if (!Number.isInteger(id) || id <= 0) return res.status(400).json({ message: '유효하지 않은 회원 ID입니다.' });

    const target = await adminModel.findUserById(id);
    if (!target || !isManagedUserAccount(target)) return res.status(404).json({ message: '회원을 찾을 수 없습니다.' });

    const adjustmentType = String(req.body?.adjustmentType || '').trim().toUpperCase();
    const amount = Number(req.body?.amount);
    const reason = String(req.body?.reason || '').trim();
    if (!['ADD', 'DEDUCT'].includes(adjustmentType)) {
      return res.status(400).json({ message: '스탬프 처리 유형을 선택해주세요.' });
    }
    if (!Number.isInteger(amount) || amount < 1) {
      return res.status(400).json({ message: '스탬프 수량은 1 이상의 정수로 입력해주세요.' });
    }
    if (!reason || reason.length > 255) {
      return res.status(400).json({ message: '지급/차감 사유는 1자 이상 255자 이하로 입력해주세요.' });
    }

    const stampType = String(target.role || '').toUpperCase() === 'BUSINESS'
      || String(target.member_type || '').toUpperCase() === 'BUSINESS'
      ? STAMP_TYPES.BUSINESS
      : STAMP_TYPES.MEMBER;
    const stampBalance = await adjustUserStampsByAdmin(id, {
      stampType,
      amount,
      reason,
      actionType: adjustmentType === 'ADD' ? 'ADMIN_ADJUST_ADD' : 'ADMIN_ADJUST_DEDUCT',
      adminUserId: req.user.id
    });

    res.json({ success: true, stampType, stampBalance });
  } catch (error) {
    next(error);
  }
});

const STAMP_PAYMENT_STATUSES = ['READY', 'WAITING', 'PAID', 'FAILED', 'CANCELING', 'CANCELED', 'REFUND_REQUESTED', 'REFUNDED'];

router.get('/stamp-payments', async (req, res, next) => {
  try {
    const status = String(req.query.status || '').trim().toUpperCase();
    if (status && !STAMP_PAYMENT_STATUSES.includes(status)) {
      return res.status(400).json({ message: '유효하지 않은 결제 상태입니다.' });
    }
    // 환불 계좌번호 전체는 환불을 처리하는 마스터 관리자에게만 보여준다.
    const canManage = isMasterAdminUser(req.user);
    const items = await stampRefundModel.listStampPaymentsForAdmin({ status, includeAccount: canManage });
    res.set('Cache-Control', 'no-store').json({ items, canManage });
  } catch (error) {
    next(error);
  }
});

router.patch('/stamp-payments/refunds/:id', async (req, res, next) => {
  try {
    if (!isMasterAdminUser(req.user)) return res.status(403).json({ message: '마스터 관리자만 환불을 처리할 수 있습니다.' });
    const id = Number.parseInt(req.params.id, 10);
    const action = String(req.body?.action || '').trim();
    const note = String(req.body?.note || '').trim();
    if (!(id > 0) || !['complete', 'reject'].includes(action)) return res.status(400).json({ message: '유효하지 않은 요청입니다.' });
    if (note.length > 500 || (action === 'reject' && !note)) {
      return res.status(400).json({ message: '거절 사유를 1자 이상 500자 이하로 입력해주세요.' });
    }

    const approved = action === 'complete';
    const refund = await stampRefundModel.processStampRefundRequest(id, {
      approved,
      note,
      adminUserId: req.user.id,
      waiveFee: req.body?.waiveFee === true
    });
    await adminMessageModel.create({
      recipientUserId: refund.userId,
      senderAdminId: req.user.id,
      title: approved ? '스탬프 환불이 완료되었습니다' : '스탬프 환불 신청이 거절되었습니다',
      content: approved
        ? `주문번호 ${refund.orderId}의 환불 ${refund.refundAmount.toLocaleString('ko-KR')}원이 처리되었습니다.${refund.feeAmount ? `\n가상계좌 결제 수수료와 이체 비용 ${refund.feeAmount.toLocaleString('ko-KR')}원을 공제한 금액입니다.` : ''}`
        : `주문번호 ${refund.orderId}의 환불 신청이 거절되어 스탬프 ${refund.stampCount}개를 돌려드렸습니다.\n사유: ${note}`
    }).catch(() => {});
    res.json({ success: true, message: approved ? '환불 완료로 처리하고 회원에게 알렸습니다.' : '환불 신청을 거절하고 스탬프를 되돌렸습니다.' });
  } catch (error) {
    next(error);
  }
});

// 페이앱 응답을 받지 못해 '취소 확인 중'으로 남은 결제를 관리자가 확정한다.
router.patch('/stamp-payments/:orderId/cancel-result', async (req, res, next) => {
  try {
    if (!isMasterAdminUser(req.user)) return res.status(403).json({ message: '마스터 관리자만 결제취소를 처리할 수 있습니다.' });
    if (typeof req.body?.canceled !== 'boolean') return res.status(400).json({ message: '취소 결과를 선택해주세요.' });
    const settled = await stampRefundModel.settleStampPaymentCancel(String(req.params.orderId || ''), { canceled: req.body.canceled });
    if (!settled) return res.status(409).json({ message: '이미 처리된 결제입니다.' });
    res.json({ success: true, message: req.body.canceled ? '취소 완료로 처리했습니다.' : '결제완료로 되돌리고 스탬프를 복구했습니다.' });
  } catch (error) {
    next(error);
  }
});

router.post('/users/:id/points/adjust', async (req, res, next) => {
  try {
    const id = Number.parseInt(req.params.id, 10);
    if (!Number.isInteger(id) || id <= 0) return res.status(400).json({ message: '유효하지 않은 회원 ID입니다.' });

    const target = await adminModel.findUserById(id);
    if (!target || !isManagedUserAccount(target)) return res.status(404).json({ message: '회원을 찾을 수 없습니다.' });

    const adjustmentType = String(req.body?.adjustmentType || '').trim().toUpperCase();
    const amount = Number(req.body?.amount);
    const reason = String(req.body?.reason || '').trim();
    if (!['ADD', 'DEDUCT'].includes(adjustmentType)) {
      return res.status(400).json({ message: '포인트 처리 유형을 선택해주세요.' });
    }
    if (!Number.isInteger(amount) || amount < 1) {
      return res.status(400).json({ message: '포인트 수량은 1 이상의 정수로 입력해주세요.' });
    }
    if (!reason || reason.length > 255) {
      return res.status(400).json({ message: '지급/차감 사유는 1자 이상 255자 이하로 입력해주세요.' });
    }

    await adminModel.adjustUserPointsByAdmin(id, {
      amount,
      reason,
      actionType: adjustmentType === 'ADD' ? 'ADMIN_ADJUST_ADD' : 'ADMIN_ADJUST_DEDUCT'
    });
    const updatedUser = await adminModel.getUserDetail(id);

    res.json({ success: true, totalPoints: Number(updatedUser?.totalPoints || 0) });
  } catch (error) {
    next(error);
  }
});

router.put('/users/:id', async (req, res, next) => {
  try {
    const id = Number.parseInt(req.params.id, 10);
    if (!Number.isInteger(id) || id <= 0) return res.status(400).json({ message: '유효하지 않은 회원 ID입니다.' });

    const target = await adminModel.findUserById(id);
    if (!target || !isManagedUserAccount(target)) return res.status(404).json({ message: '회원을 찾을 수 없습니다.' });

    const nickname = String(req.body?.nickname || '').trim();
    const password = String(req.body?.password || '').trim();
    const phone = String(req.body?.phone || '').trim();
    const role = String(req.body?.role || '').toUpperCase();
    const memberType = String(req.body?.memberType || '').toUpperCase();
    const businessApprovalStatus = String(req.body?.businessApprovalStatus || '').toUpperCase();
    const businessRejectionReason = String(req.body?.businessRejectionReason || '').trim();
    const pointAdjustmentType = String(req.body?.pointAdjustmentType || 'NONE').toUpperCase();
    const pointAdjustmentAmount = Number(req.body?.pointAdjustmentAmount || 1);
    const pointAdjustmentReason = String(req.body?.pointAdjustmentReason || '').trim();
    const stampAdjustmentType = String(req.body?.stampAdjustmentType || 'NONE').toUpperCase();
    const stampAdjustmentAmount = Number(req.body?.stampAdjustmentAmount || 1);
    const stampAdjustmentReason = String(req.body?.stampAdjustmentReason || '').trim();
    const smsConsent = Boolean(req.body?.smsConsent);
    const accountStatus = String(req.body?.accountStatus || LOGIN_STATUS.ACTIVE).toUpperCase();
    const isLoginRestrictionPermanent = Boolean(req.body?.isLoginRestrictionPermanent);
    const loginRestrictionDaysRaw = req.body?.loginRestrictionDays;
    const hasLoginRestrictionDays = loginRestrictionDaysRaw !== undefined && loginRestrictionDaysRaw !== null && String(loginRestrictionDaysRaw).trim() !== '';
    const loginRestrictionDays = hasLoginRestrictionDays ? Number(loginRestrictionDaysRaw) : null;

    // 관리자 계정('운영팀')이나 탈퇴 회원('… (탈퇴 날짜)')도 그대로 저장할 수 있어야 합니다.
    const nicknameValidation = validateNickname(nickname, { allowReserved: true });
    if (!nicknameValidation.valid) {
      return res.status(400).json({ message: nicknameValidation.message });
    }

    if (password) {
      const passwordValidation = validatePassword(password);
      if (!passwordValidation.valid) {
        return res.status(400).json({ message: passwordValidation.message });
      }
    }

    if (phone && !/^01\d-\d{3,4}-\d{4}$/.test(phone)) {
      return res.status(400).json({ message: '연락처 형식은 010-0000-0000으로 입력해 주세요.' });
    }

    if (!['MEMBER', 'BUSINESS', 'ADMIN'].includes(role)) {
      return res.status(400).json({ message: '유효하지 않은 권한입니다.' });
    }

    const isMasterAdmin = isMasterAdminUser(req.user);
    if (role === 'ADMIN' && !isMasterAdmin) {
      return res.status(403).json({ message: '마스터 관리자만 관리자 권한을 부여할 수 있습니다.' });
    }

    if (!['MEMBER', 'BUSINESS'].includes(memberType)) {
      return res.status(400).json({ message: '유효하지 않은 회원 구분입니다.' });
    }

    if (businessApprovalStatus && !['PENDING', 'APPROVED', 'REJECTED'].includes(businessApprovalStatus)) {
      return res.status(400).json({ message: '유효하지 않은 기업회원 신청 상태입니다.' });
    }

    if (businessApprovalStatus === 'REJECTED' && (!businessRejectionReason || businessRejectionReason.length > 500)) {
      return res.status(400).json({ message: '기업회원 신청/변경 반려 사유는 1자 이상 500자 이하로 입력해주세요.' });
    }

    if (!['NONE', 'ADD', 'DEDUCT'].includes(pointAdjustmentType)) {
      return res.status(400).json({ message: '유효하지 않은 포인트 처리 유형입니다.' });
    }

    if (!Number.isInteger(pointAdjustmentAmount) || pointAdjustmentAmount < 1) {
      return res.status(400).json({ message: '포인트 처리 수량은 1 이상의 정수만 입력할 수 있습니다.' });
    }

    if (pointAdjustmentType !== 'NONE' && pointAdjustmentAmount < 1) {
      return res.status(400).json({ message: '포인트를 적립/차감하려면 수량을 1 이상 입력해주세요.' });
    }

    if (pointAdjustmentType !== 'NONE' && (!pointAdjustmentReason || pointAdjustmentReason.length > 255)) {
      return res.status(400).json({ message: '지급 사유는 1자 이상 255자 이하로 입력해주세요.' });
    }

    if (!['NONE', 'ADD', 'DEDUCT'].includes(stampAdjustmentType)) {
      return res.status(400).json({ message: '유효하지 않은 스탬프 처리 유형입니다.' });
    }

    if (!Number.isInteger(stampAdjustmentAmount) || stampAdjustmentAmount < 1) {
      return res.status(400).json({ message: '스탬프 처리 수량은 1 이상의 정수만 입력할 수 있습니다.' });
    }

    if (stampAdjustmentType !== 'NONE' && !isMasterAdmin) {
      return res.status(403).json({ message: '마스터 관리자만 스탬프를 지급하거나 차감할 수 있습니다.' });
    }

    if (stampAdjustmentType !== 'NONE' && (!stampAdjustmentReason || stampAdjustmentReason.length > 255)) {
      return res.status(400).json({ message: '스탬프 지급/차감 사유는 1자 이상 255자 이하로 입력해주세요.' });
    }

    if (![LOGIN_STATUS.ACTIVE, LOGIN_STATUS.SUSPENDED].includes(accountStatus)) {
      return res.status(400).json({ message: '유효하지 않은 계정 상태입니다.' });
    }

    if (accountStatus === LOGIN_STATUS.SUSPENDED && !isLoginRestrictionPermanent) {
      if (!Number.isFinite(loginRestrictionDays) || loginRestrictionDays < 1 || !Number.isInteger(loginRestrictionDays)) {
        return res.status(400).json({ message: '로그인 제한 일수는 1일 이상의 정수만 입력할 수 있습니다.' });
      }
    }

    const duplicateNickname = await findByNicknameExceptUser(nickname, id);
    if (duplicateNickname) {
      return res.status(400).json({ message: '이미 사용 중인 닉네임입니다. 다른 닉네임을 입력해주세요.' });
    }

    const effectiveMemberType = role === 'BUSINESS' || businessApprovalStatus === 'APPROVED'
      ? 'BUSINESS'
      : (businessApprovalStatus === 'REJECTED' ? 'MEMBER' : memberType);

    const updates = {
      nickname,
      phone,
      sms_consent: smsConsent,
      role,
      member_type: effectiveMemberType,
      account_status: accountStatus,
      login_restricted_until: accountStatus === LOGIN_STATUS.SUSPENDED && !isLoginRestrictionPermanent
        ? new Date(Date.now() + loginRestrictionDays * 24 * 60 * 60 * 1000)
        : null,
      is_login_restriction_permanent: accountStatus === LOGIN_STATUS.SUSPENDED && isLoginRestrictionPermanent
    };

    if (password) {
      updates.password = await hashPassword(password);
    }

    const wasBusinessMember = String(target.member_type || target.memberType || '').toUpperCase() === 'BUSINESS';
    if (businessApprovalStatus === 'APPROVED' && !wasBusinessMember) {
      await adminModel.freezeUserCommunityAuthorSnapshotsBeforeBusinessConversion(id);
    }

    await adminModel.updateUserByAdmin(id, updates);
    if (businessApprovalStatus) {
      const previousBusinessProfile = await adminModel.findBusinessApplicationByUserId(id);
      await adminModel.updateBusinessProfileReviewByUserId(id, {
        approvalStatus: businessApprovalStatus,
        rejectionReason: businessRejectionReason,
        reviewedBy: req.user?.id || null
      });
      if (previousBusinessProfile) {
        if (businessApprovalStatus === 'APPROVED') {
          await deleteUnreferencedBusinessInfoImages(previousBusinessProfile.lastApprovedBusinessInfo, [previousBusinessProfile.businessInfo]);
        } else if (businessApprovalStatus === 'REJECTED') {
          await deleteRejectedBusinessInfoImages(previousBusinessProfile.businessInfo, previousBusinessProfile.lastApprovedBusinessInfo);
        }
      }
    }
    if (pointAdjustmentType !== 'NONE' && pointAdjustmentAmount > 0) {
      await adminModel.adjustUserPointsByAdmin(id, {
        amount: pointAdjustmentAmount,
        reason: pointAdjustmentReason,
        actionType: pointAdjustmentType === 'ADD' ? 'ADMIN_ADJUST_ADD' : 'ADMIN_ADJUST_DEDUCT'
      });
    }
    let updatedUser = await adminModel.getUserDetail(id);
    if (stampAdjustmentType !== 'NONE') {
      const stampType = String(updatedUser?.role || '').toUpperCase() === 'BUSINESS'
        || String(updatedUser?.memberType || updatedUser?.member_type || '').toUpperCase() === 'BUSINESS'
        ? STAMP_TYPES.BUSINESS
        : STAMP_TYPES.MEMBER;
      await adjustUserStampsByAdmin(id, {
        stampType,
        amount: stampAdjustmentAmount,
        reason: stampAdjustmentReason,
        actionType: stampAdjustmentType === 'ADD' ? 'ADMIN_ADJUST_ADD' : 'ADMIN_ADJUST_DEDUCT',
        adminUserId: req.user.id
      });
      updatedUser = await adminModel.getUserDetail(id);
    }

    res.json({
      success: true,
      message: '회원 정보가 저장되었습니다.',
      user: updatedUser
    });
  } catch (error) {
    next(error);
  }
});

router.patch('/users/:id/role', async (req, res, next) => {
  try {
    const id = Number.parseInt(req.params.id, 10);
    const role = String(req.body?.role || '').toUpperCase();
    if (!Number.isInteger(id) || id <= 0) return res.status(400).json({ message: '유효하지 않은 회원 ID입니다.' });
    if (!['MEMBER', 'BUSINESS', 'ADMIN'].includes(role)) return res.status(400).json({ message: '유효하지 않은 권한입니다.' });
    if (!isMasterAdminUser(req.user)) {
      return res.status(403).json({ message: '마스터 관리자만 관리자 권한을 변경할 수 있습니다.' });
    }

    const target = await adminModel.findUserById(id);
    if (!target) return res.status(404).json({ message: '회원을 찾을 수 없습니다.' });
    if (String(target.login_id || '').trim().toLowerCase() === 'master' && role !== 'ADMIN') {
      return res.status(400).json({ message: '마스터 관리자 권한은 해지할 수 없습니다.' });
    }

    await adminModel.updateUserRole(id, role);
    res.json({ success: true });
  } catch (error) {
    next(error);
  }
});


router.patch('/users/:id/member-type', async (req, res, next) => {
  try {
    const id = Number.parseInt(req.params.id, 10);
    const memberType = String(req.body?.memberType || '').toUpperCase();
    if (!Number.isInteger(id) || id <= 0) return res.status(400).json({ message: '유효하지 않은 회원 ID입니다.' });
    if (!['MEMBER', 'BUSINESS'].includes(memberType)) return res.status(400).json({ message: '유효하지 않은 회원 구분입니다.' });

    const target = await adminModel.findUserById(id);
    if (!target || !isManagedUserAccount(target)) return res.status(404).json({ message: '회원을 찾을 수 없습니다.' });

    await adminModel.updateUserMemberType(id, memberType);
    res.json({ success: true });
  } catch (error) {
    next(error);
  }
});

// ---- 배너광고 경매 (회원 입찰) 관리 ----
function sendBannerAuctionError(error, res, next) {
  if (error?.status && error.status < 500) return res.status(error.status).json({ message: error.message });
  return next(error);
}

router.get('/banner-auction', async (req, res, next) => {
  try {
    const [months, result, stores] = await Promise.all([
      bannerAuctionModel.adminListAuctionMonths(),
      bannerAuctionModel.adminListBids({
        month: req.query.month,
        placement: String(req.query.placement || '').toUpperCase(),
        storeNo: req.query.storeNo,
        status: req.query.status
      }),
      liveModel.listStores().catch(() => [])
    ]);
    const storeNameByNo = new Map(stores.map((store) => [Number(store.storeNo), String(store.storeName || '').trim()]));
    res.json({
      content: {
        ...result,
        months,
        placements: Object.values(bannerAuctionModel.BANNER_AUCTION_PLACEMENTS),
        stores: stores
          .map((store) => ({ storeNo: Number(store.storeNo), storeName: String(store.storeName || '').trim() }))
          .filter((store) => store.storeNo > 0 && store.storeName),
        items: result.items.map((item) => ({
          ...item,
          storeName: item.storeNo ? (storeNameByNo.get(item.storeNo) || `${item.storeNo}번 매장`) : ''
        }))
      }
    });
  } catch (error) {
    sendBannerAuctionError(error, res, next);
  }
});

router.patch('/banner-auction/bids/:id/visibility', async (req, res, next) => {
  try {
    const bidId = Number.parseInt(req.params.id, 10);
    if (!(bidId > 0)) return res.status(400).json({ message: '유효하지 않은 입찰 ID입니다.' });
    const hidden = req.body?.hidden === true;
    const reason = String(req.body?.reason || '').trim();
    if (hidden && !reason) return res.status(400).json({ message: '노출 중지 사유를 입력해주세요.' });
    const bid = await bannerAuctionModel.adminSetBidHidden({ bidId, hidden, reason });
    const target = bannerAuctionModel.describeBidForMessage(bid);
    await adminMessageModel.create({
      recipientUserId: bid.ownerUserId,
      senderAdminId: req.user.id,
      title: hidden ? '배너광고 노출이 중지되었습니다' : '배너광고 노출이 재개되었습니다',
      content: hidden
        ? `${target}가 관리자에 의해 노출 중지되었습니다.\n사유: ${reason}\n배너광고 관리에서 이미지·링크를 수정한 뒤 고객센터로 문의해주세요.`
        : `${target}의 노출이 다시 시작되었습니다.`
    }).catch(() => {});
    res.json({ success: true, message: hidden ? '노출을 중지하고 회원에게 알렸습니다.' : '노출을 재개하고 회원에게 알렸습니다.' });
  } catch (error) {
    sendBannerAuctionError(error, res, next);
  }
});

router.post('/banner-auction/bids/:id/cancel', async (req, res, next) => {
  try {
    const bidId = Number.parseInt(req.params.id, 10);
    if (!(bidId > 0)) return res.status(400).json({ message: '유효하지 않은 입찰 ID입니다.' });
    const reason = String(req.body?.reason || '').trim();
    if (!reason) return res.status(400).json({ message: '입찰 취소 사유를 입력해주세요.' });
    const bid = await bannerAuctionModel.adminCancelBid({ bidId, reason });
    await adminMessageModel.create({
      recipientUserId: bid.ownerUserId,
      senderAdminId: req.user.id,
      title: '배너광고 입찰이 취소되었습니다',
      content: `${bannerAuctionModel.describeBidForMessage(bid)} 입찰이 관리자에 의해 취소되어 스탬프 ${bid.refundedStamps}개가 환불되었습니다.\n사유: ${reason}`
    }).catch(() => {});
    res.json({ success: true, message: `입찰을 취소하고 스탬프 ${bid.refundedStamps}개를 환불했습니다.` });
  } catch (error) {
    sendBannerAuctionError(error, res, next);
  }
});


router.get('/business-ads', async (req, res, next) => {
  try {
    const ads = await adminModel.listBusinessAdsForAdmin();
    res.json({ content: ads, totalElements: ads.length });
  } catch (error) {
    next(error);
  }
});

function readBusinessAdPayload(body = {}, fallback = {}) {
  const useStampEvent = Boolean(body.useStampEvent);
  return {
    ownerUserId: Number.parseInt(body.ownerUserId ?? fallback.ownerUserId, 10),
    businessName: String(body.businessName ?? fallback.businessName ?? '').trim(),
    managerName: String(body.managerName ?? fallback.managerName ?? '').trim(),
    managerContact: String(body.managerContact ?? fallback.managerContact ?? '').trim(),
    title: String(body.title ?? fallback.title ?? '').trim(),
    imageUrl: String(body.imageUrl ?? fallback.imageUrl ?? '').trim(),
    linkUrl: String(body.linkUrl ?? fallback.linkUrl ?? '#').trim() || '#',
    region: String(body.region ?? fallback.region ?? '').trim(),
    district: String(body.district ?? fallback.district ?? '').trim(),
    category: String(body.category ?? fallback.category ?? '').trim(),
    openHour: String(body.openHour ?? fallback.openHour ?? '').trim(),
    closeHour: String(body.closeHour ?? fallback.closeHour ?? '').trim(),
    description: String(body.description ?? fallback.description ?? '').trim(),
    kakaoTalkId: String(body.kakaoTalkId ?? fallback.kakaoTalkId ?? '').trim(),
    telegramId: String(body.telegramId ?? fallback.telegramId ?? '').trim(),
    pieceChatNotice: String(body.pieceChatNotice ?? fallback.pieceChatNotice ?? '').trim().slice(0, 500),
    showBusinessAddressMap: Boolean(body.showBusinessAddressMap),
    useVisitVerification: useStampEvent,
    useStampEvent,
    stampEventDescription: useStampEvent ? String(body.stampEventDescription ?? fallback.stampEventDescription ?? '').trim() : '',
    stampEventCount: useStampEvent ? (Number.parseInt(body.stampEventCount, 10) || 0) : 0,
    planType: String(body.planType ?? fallback.planType ?? 'BASIC').trim().toUpperCase(),
    registrationStatus: String(body.registrationStatus ?? fallback.registrationStatus ?? 'UNREGISTERED').trim().toUpperCase(),
    displayOrder: Number(body.displayOrder ?? fallback.displayOrder) || 0,
    isActive: Boolean(body.isActive)
  };
}

function validateBusinessAdPayload(payload, { requireOwner = true } = {}) {
  if (requireOwner && (!Number.isInteger(payload.ownerUserId) || payload.ownerUserId <= 0)) return '소유 회원 ID가 필요합니다.';
  if (!payload.title || !payload.imageUrl) return '광고 제목과 대표 이미지 URL은 필수입니다.';
  if (!['UNREGISTERED', 'DRAFT', 'REGISTERED'].includes(payload.registrationStatus)) return '유효하지 않은 등록 상태입니다.';
  if (payload.linkUrl !== '#') {
    try {
      const parsed = new URL(payload.linkUrl);
      if (!['http:', 'https:'].includes(parsed.protocol)) return '광고 링크 URL은 http:// 또는 https:// 형식이어야 합니다.';
    } catch (error) {
      return '광고 링크 URL은 http:// 또는 https:// 형식이어야 합니다.';
    }
  }
  if (payload.useStampEvent && (!payload.stampEventDescription || payload.stampEventCount <= 0)) return '스탬프 이벤트 사용 시 설명과 사용 개수를 입력하세요.';
  return '';
}

router.post('/business-ads', async (req, res, next) => {
  try {
    const payload = readBusinessAdPayload(req.body);
    const errorMessage = validateBusinessAdPayload(payload);
    if (errorMessage) return res.status(400).json({ message: errorMessage });
    const insertId = await adminModel.createBusinessAd(payload);
    res.status(201).json({ id: insertId });
  } catch (error) {
    next(error);
  }
});

router.delete('/business-ads/pending-image', async (req, res, next) => {
  try {
    const imageUrl = String(req.body?.imageUrl || '').trim();
    if (!imageUrl) return res.status(400).json({ message: '삭제할 이미지 URL이 필요합니다.' });
    const imageKey = extractS3KeyFromUrl(imageUrl);
    if (!imageKey?.startsWith('ads/')) {
      return res.status(400).json({ message: '업체 광고용 S3 이미지 URL만 삭제할 수 있습니다.' });
    }

    if (await adminModel.isBusinessAdImageUrlInUse(imageUrl)) {
      return res.status(409).json({ message: '저장된 업체 광고가 사용 중인 이미지는 삭제할 수 없습니다.' });
    }

    const result = await deleteS3ObjectByUrl(imageUrl);
    res.json({ success: true, deleted: result.deleted });
  } catch (error) {
    next(error);
  }
});

router.put('/business-ads/:id', async (req, res, next) => {
  try {
    const id = Number.parseInt(req.params.id, 10);
    if (!Number.isInteger(id) || id <= 0) return res.status(400).json({ message: '유효하지 않은 업체 광고 ID입니다.' });
    const target = await adminModel.findBusinessAdById(id);
    if (!target) return res.status(404).json({ message: '업체 광고를 찾을 수 없습니다.' });
    const payload = readBusinessAdPayload(req.body, target);
    const errorMessage = validateBusinessAdPayload(payload, { requireOwner: false });
    if (errorMessage) return res.status(400).json({ message: errorMessage });
    await adminModel.updateBusinessAd(id, payload);
    if (target.imageUrl && target.imageUrl !== payload.imageUrl) await deleteS3ObjectByUrl(target.imageUrl);
    res.json({ success: true });
  } catch (error) {
    next(error);
  }
});

router.delete('/business-ads/:id', async (req, res, next) => {
  try {
    const id = Number.parseInt(req.params.id, 10);
    if (!Number.isInteger(id) || id <= 0) return res.status(400).json({ message: '유효하지 않은 업체 광고 ID입니다.' });
    const target = await adminModel.findBusinessAdById(id);
    if (!target) return res.status(404).json({ message: '업체 광고를 찾을 수 없습니다.' });
    await adminModel.deleteBusinessAd(id);
    if (target.imageUrl) await deleteS3ObjectByUrl(target.imageUrl);
    res.json({ success: true });
  } catch (error) {
    next(error);
  }
});

router.get('/entries/stores', async (req, res, next) => {
  try {
    const stores = await adminModel.listEntryStores();
    res.json({ content: stores, totalElements: stores.length });
  } catch (error) {
    next(error);
  }
});

router.get('/entries', async (req, res, next) => {
  try {
    const storeNo = Number.parseInt(req.query.storeNo, 10);
    if (!Number.isInteger(storeNo) || storeNo <= 0) {
      return res.status(400).json({ message: '유효한 매장을 선택해주세요.' });
    }

    const store = await adminModel.getStoreByNo(storeNo);
    if (!store) return res.status(404).json({ message: '매장을 찾을 수 없습니다.' });

    const rows = await adminModel.listEntries(storeNo);
    res.json({
      selectedStore: store,
      content: rows,
      totalElements: rows.length
    });
  } catch (error) {
    next(error);
  }
});

router.post('/entries', async (req, res, next) => {
  try {
    const storeNo = Number.parseInt(req.body?.storeNo, 10);
    const workerName = String(req.body?.workerName || '').trim();

    if (!Number.isInteger(storeNo) || storeNo <= 0) {
      return res.status(400).json({ message: '유효한 매장을 선택해주세요.' });
    }

    if (!workerName || workerName.length < 1) {
      return res.status(400).json({ message: '엔트리 이름을 입력해주세요.' });
    }

    const store = await adminModel.getStoreByNo(storeNo);
    if (!store) return res.status(404).json({ message: '매장을 찾을 수 없습니다.' });

    const duplicate = await adminModel.findEntryByStoreAndName(storeNo, workerName);
    if (duplicate) {
      return res.status(409).json({ message: '같은 매장에 동일한 엔트리 이름이 이미 등록되어 있습니다.' });
    }

    const entry = await adminModel.createEntry({ storeNo, workerName });
    res.status(201).json({ success: true, entry });
  } catch (error) {
    next(error);
  }
});

router.put('/entries/:entryId', async (req, res, next) => {
  try {
    const entryId = String(req.params.entryId || '').trim();
    const workerName = String(req.body?.workerName || '').trim();
    if (!entryId) return res.status(400).json({ message: '유효하지 않은 엔트리 ID입니다.' });
    if (!workerName) return res.status(400).json({ message: '엔트리 이름을 입력해주세요.' });

    const target = await adminModel.findEntryById(entryId);
    if (!target) return res.status(404).json({ message: '엔트리 항목을 찾을 수 없습니다.' });

    if (target.workerName !== workerName) {
      const duplicate = await adminModel.findEntryByStoreAndName(target.storeNo, workerName);
      if (duplicate) {
        return res.status(409).json({ message: '같은 매장에 동일한 엔트리 이름이 이미 등록되어 있습니다.' });
      }
    }

    res.json({
      success: true,
      entry: await adminModel.updateEntry(entryId, { workerName })
    });
  } catch (error) {
    next(error);
  }
});

router.delete('/entries/:entryId', async (req, res, next) => {
  try {
    const entryId = String(req.params.entryId || '').trim();
    if (!entryId) return res.status(400).json({ message: '유효하지 않은 엔트리 ID입니다.' });

    const target = await adminModel.findEntryById(entryId);
    if (!target) return res.status(404).json({ message: '엔트리 항목을 찾을 수 없습니다.' });

    await adminModel.deleteEntry(entryId);
    res.json({ success: true });
  } catch (error) {
    next(error);
  }
});

router.delete('/live/chojoong/:id', async (req, res, next) => {
  try {
    const id = Number.parseInt(req.params.id, 10);
    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({ message: '유효하지 않은 초중 메시지 ID입니다.' });
    }

    const deletedRows = await liveModel.deleteLiveHistoryRow('chojoong', id);
    if (!deletedRows) {
      return res.status(404).json({ message: '삭제할 초중 메시지를 찾을 수 없습니다.' });
    }

    return res.json({ success: true, id });
  } catch (error) {
    return next(error);
  }
});

router.get('/support', supportController.listAdminArticles);
router.get('/support/article/:id', supportController.getAdminArticleDetail);
router.get('/support/inquiries', supportController.listAdminInquiries);
router.put('/support/inquiries/:id/answer', supportController.answerInquiry);
router.post('/support', supportController.createArticle);
router.put('/support/:id', supportController.updateArticle);
router.delete('/support/:id', supportController.deleteArticle);

module.exports = router;

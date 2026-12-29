/**
 * 파일 역할: LIVE 페이지 전용 공개 API 엔드포인트를 매핑하는 라우트 파일.
 */
const express = require('express');
const liveController = require('../controllers/liveController');
const attendanceCommentModel = require('../models/attendanceCommentModel');
const { authMiddleware, optionalAuthMiddleware } = require('../middlewares/authMiddleware');
const { findBlockedAttendanceCommentExpression } = require('../utils/attendanceCommentPolicy');

const router = express.Router();

router.get('/filters', liveController.getLiveFilters);
router.get('/stores/:storeNo/profile-image', liveController.getStoreProfileImage);
router.get('/entries', liveController.getLiveEntries);
router.get('/categories', liveController.getLiveCategoryCounts);
router.get('/signal', liveController.getLiveSignal);
router.get('/ads', liveController.getLiveAds);
router.get('/top-ads', liveController.getTopAds);
router.get('/business-ads/areas', liveController.getBusinessAdAreas);
router.get('/business-ads/piece-areas', liveController.getPieceBusinessAdAreas);
router.post('/business-ads/:id/view', liveController.recordBusinessAdView);
router.get('/business-ads/:id', liveController.getBusinessAd);
router.get('/business-ads', liveController.getBusinessAds);

function parseCommentTarget(req, res) {
  const storeNo = Number.parseInt(req.query.storeNo || req.body?.storeNo, 10);
  const workerName = String(req.query.workerName || req.body?.workerName || '').trim();
  if (!Number.isInteger(storeNo) || storeNo <= 0 || !workerName || workerName.length > 100) {
    res.status(400).json({ message: '출근자 정보를 확인해주세요.' });
    return null;
  }
  return { storeNo, workerName };
}

function validateAttendanceComment(content, res) {
  if (!content || content.length > 500) {
    res.status(400).json({ message: '코멘트는 1~500자로 입력해주세요.' });
    return false;
  }

  if (findBlockedAttendanceCommentExpression(content)) {
    res.status(400).json({ message: '코멘트에 금지된 문구나 기호가 포함되어 있습니다.' });
    return false;
  }

  return true;
}

router.get('/attendance-comments', optionalAuthMiddleware, async (req, res, next) => {
  try {
    const target = parseCommentTarget(req, res);
    if (!target) return;
    res.json({ content: await attendanceCommentModel.listPublic(target.storeNo, target.workerName, req.user) });
  } catch (error) { next(error); }
});

router.post('/attendance-comments', authMiddleware, async (req, res, next) => {
  try {
    const target = parseCommentTarget(req, res);
    if (!target) return;
    const content = String(req.body?.content || '').trim();
    if (!validateAttendanceComment(content, res)) return;
    res.status(201).json(await attendanceCommentModel.create({ ...target, userId: req.user.id, content }));
  } catch (error) { next(error); }
});

router.post('/attendance-comments/:id/report', authMiddleware, async (req, res, next) => {
  try {
    const id = Number.parseInt(req.params.id, 10);
    if (!Number.isInteger(id) || id <= 0) return res.status(400).json({ message: '코멘트 정보를 확인해주세요.' });
    const reported = await attendanceCommentModel.report(id, req.user.id);
    if (!reported) return res.status(404).json({ message: '코멘트를 찾을 수 없습니다.' });
    res.json({ success: true });
  } catch (error) { next(error); }
});

router.put('/attendance-comments/:id', authMiddleware, async (req, res, next) => {
  try {
    const id = Number.parseInt(req.params.id, 10);
    const content = String(req.body?.content || '').trim();
    if (!Number.isInteger(id) || id <= 0) return res.status(400).json({ message: '코멘트 정보를 확인해주세요.' });
    if (!validateAttendanceComment(content, res)) return;
    const updated = await attendanceCommentModel.updateOwn(id, req.user.id, content);
    if (!updated) return res.status(404).json({ message: '수정할 수 있는 코멘트를 찾을 수 없습니다.' });
    res.json({ success: true });
  } catch (error) { next(error); }
});

router.delete('/attendance-comments/:id', authMiddleware, async (req, res, next) => {
  try {
    const id = Number.parseInt(req.params.id, 10);
    if (!Number.isInteger(id) || id <= 0) return res.status(400).json({ message: '코멘트 정보를 확인해주세요.' });
    const removed = await attendanceCommentModel.removeOwn(id, req.user.id);
    if (!removed) return res.status(404).json({ message: '삭제할 수 있는 코멘트를 찾을 수 없습니다.' });
    res.json({ success: true });
  } catch (error) { next(error); }
});

module.exports = router;

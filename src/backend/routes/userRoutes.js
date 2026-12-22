/**
 * 파일 역할: user 관련 API 라우트를 정의하는 라우터 파일.
 */
const express = require('express');
const { authMiddleware, optionalAuthMiddleware } = require('../middlewares/authMiddleware');
const {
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
  withdrawMyAccount,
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
  saveMyBannerAdCreative
} = require('../controllers/userController');

const router = express.Router();

router.get('/profiles/:nickname', optionalAuthMiddleware, publicProfile);

router.get('/me/stats', authMiddleware, myStats);
router.get('/me/points', authMiddleware, myPointHistories);
router.get('/me/stamps', authMiddleware, myStampHistories);
router.get('/me/stamps/payments', authMiddleware, myStampPaymentHistories);
router.post('/me/stamps/purchases', authMiddleware, purchaseMyStamps);
router.get('/me/stamps/purchases/:orderId', authMiddleware, myStampPaymentStatus);
router.post('/me/stamps/purchases/:orderId/cancel', authMiddleware, cancelMyStampPayment);
router.post('/me/stamps/purchases/:orderId/cancel-unpaid', authMiddleware, cancelMyUnpaidStampPayment);
router.post('/me/stamps/purchases/:orderId/refund-requests', authMiddleware, requestMyStampRefund);
router.get('/me/stamp-event-requests', authMiddleware, myStampEventRequests);
router.patch('/me/stamp-event-requests/:id', authMiddleware, reviewMyStampEventRequest);
router.post('/me/business-ads/:id/stamp-event-requests', authMiddleware, createMyStampEventRequest);
router.get('/me/activity', authMiddleware, myActivity);
router.get('/me/live-access', authMiddleware, myLiveAccessStatus);
router.get('/me/notifications', authMiddleware, myNotifications);
router.get('/me/admin-messages', authMiddleware, myAdminMessages);
router.post('/me/notifications/read', authMiddleware, markMyNotificationsRead);
router.post('/me/notifications/read-all', authMiddleware, markMyNotificationsReadAll);
router.post('/me/admin-messages/:id/read', authMiddleware, readMyAdminMessage);
router.get('/me/posts/read', authMiddleware, myReadPosts);
router.post('/me/posts/read', authMiddleware, markMyPostsRead);
router.put('/me', authMiddleware, updateMyProfile);
router.delete('/me', authMiddleware, withdrawMyAccount);
router.get('/me/business-ad-plans', authMiddleware, getMyBusinessAdPlanConfig);
router.get('/me/business-ads', authMiddleware, listMyBusinessAds);
router.post('/me/business-ads', authMiddleware, createMyBusinessAd);
router.put('/me/business-ads/:id', authMiddleware, updateMyBusinessAd);
router.patch('/me/business-ads/:id/activation', authMiddleware, updateMyBusinessAdActivation);
router.get('/me/business-ads/:id/jump-schedules', authMiddleware, getMyBusinessAdJumpSchedules);
router.put('/me/business-ads/:id/jump-schedules', authMiddleware, updateMyBusinessAdJumpSchedules);
router.post('/me/business-ads/:id/jump', authMiddleware, jumpMyBusinessAd);
router.delete('/me/business-ads/:id', authMiddleware, deleteMyBusinessAd);
router.get('/me/banner-ads', authMiddleware, getMyBannerAds);
router.put('/me/banner-ads/bid', authMiddleware, placeMyBannerAdBid);
router.delete('/me/banner-ads/bid', authMiddleware, cancelMyBannerAdBid);
router.put('/me/banner-ads/auto-bid', authMiddleware, setMyBannerAdAutoBid);
router.get('/me/banner-ads/creatives', authMiddleware, getMyBannerAdCreatives);
router.put('/me/banner-ads/creatives/:placement', authMiddleware, saveMyBannerAdCreative);
router.get('/me/business-profile', authMiddleware, getMyBusinessProfile);
router.post('/me/business-profile/verify-registration', authMiddleware, verifyMyBusinessRegistration);
router.put('/me/business-profile', authMiddleware, saveMyBusinessProfile);

module.exports = router;

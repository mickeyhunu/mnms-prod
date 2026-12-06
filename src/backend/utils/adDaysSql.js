/**
 * 파일 역할: 업체 누적 광고일수 SQL 조각을 만드는 유틸.
 * 구매한 광고일수 합계에서 현재 진행 중인 광고의 남은 기간(아직 지나지 않은 날)을 빼서
 * 광고 시작 당일을 1일차로 보고 하루에 1일씩 올라가도록 계산한다.
 */

function buildCumulativeAdDaysSql(userIdExpr) {
  return `GREATEST(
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
     WHERE sh.user_id = ${userIdExpr}
       AND sh.stamp_type = 'BUSINESS'
       AND sh.amount < 0
       AND sh.action_type IN ('BUSINESS_AD_PREMIUM','BUSINESS_AD_PLUS','BUSINESS_AD_BASIC')
  ) - (
    SELECT COALESCE(SUM(FLOOR((TIMESTAMPDIFF(SECOND, NOW(), ad_rem.activated_until) - 1) / 86400)), 0)
      FROM business_ads ad_rem
     WHERE ad_rem.owner_user_id = ${userIdExpr}
       AND ad_rem.activated_until IS NOT NULL
       AND ad_rem.activated_until > NOW()
  ),
  0
)`;
}

module.exports = { buildCumulativeAdDaysSql };

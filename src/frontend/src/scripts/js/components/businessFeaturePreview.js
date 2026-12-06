/**
 * 파일 역할: 기업회원 신청 화면에서 기업회원 전용 기능(스탬프 구매, 광고 활성화 등)을 미리보기로 보여주는 컴포넌트.
 */
(function () {
    const BUSINESS_FEATURE_PREVIEW_TABS = [
        {
            key: 'stamp',
            label: '스탬프 구매',
            title: '광고 스탬프 구매',
            description: '광고 활성화와 배너 경매에 쓰는 광고 스탬프를 패키지로 충전합니다.',
            body: `
                <table class="business-preview-table">
                    <thead><tr><th>상품</th><th>구성</th><th>금액</th></tr></thead>
                    <tbody>
                        <tr><td>🥉 스타터팩</td><td>스탬프 5개</td><td>100,000원</td></tr>
                        <tr class="is-highlight"><td>🥈 베이직팩</td><td>스탬프 10개 + 1개</td><td>200,000원</td></tr>
                        <tr><td>🥇 프리미엄팩</td><td>스탬프 20개 + 3개</td><td>400,000원</td></tr>
                        <tr><td>💎 VIP팩</td><td>스탬프 30개 + 5개</td><td>600,000원</td></tr>
                    </tbody>
                </table>
                <p class="business-preview-note">부가세 별도 · 충전한 스탬프와 사용 내역은 마이페이지에서 확인할 수 있습니다.</p>`
        },
        {
            key: 'activation',
            label: '광고 활성화',
            title: '업체광고 · 조각제휴광고 활성화',
            description: '스탬프 5개로 업체정보에 광고를 노출합니다. 자동연장을 켜면 기간이 끝날 때 자동으로 이어집니다.',
            body: `
                <div class="business-preview-plans">
                    <div class="business-preview-plan is-premium"><strong>프리미엄</strong><span>5일 노출</span><em>점프 하루 12회</em><small>최상단 노출</small></div>
                    <div class="business-preview-plan is-plus"><strong>플러스</strong><span>10일 노출</span><em>점프 하루 9회</em><small>상단 노출</small></div>
                    <div class="business-preview-plan"><strong>베이직</strong><span>15일 노출</span><em>점프 하루 6회</em><small>기본 노출</small></div>
                </div>
                <div class="business-preview-row"><span>조각제휴광고</span><strong>스탬프 5개 · 10일</strong></div>
                <div class="business-preview-row"><span>자동연장</span><span class="business-preview-toggle is-on" aria-hidden="true"></span></div>
                <div class="business-preview-row"><span>광고 활성화 현황</span><span class="business-preview-segment"><b class="is-on">업</b><b class="is-on">조</b><b>배</b></span></div>`
        },
        {
            key: 'jump',
            label: '점프 관리',
            title: '점프 관리',
            description: '점프를 누르면 업체정보 목록에서 같은 등급 맨 위로 올라갑니다. 원하는 시간에 예약 점프도 걸 수 있습니다.',
            body: `
                <div class="business-preview-stat"><span>오늘 남은 점프</span><strong>12회</strong></div>
                <button type="button" class="business-preview-fake-btn" tabindex="-1">지금 점프하기</button>
                <p class="business-preview-subtitle">예약 점프</p>
                <ul class="business-preview-chips"><li>12:00</li><li>18:00</li><li>21:30</li><li>23:00</li></ul>`
        },
        {
            key: 'profile',
            label: '업체프로필',
            title: '업체광고 프로필 관리',
            description: '업체정보에 보여질 업체명, 지역, 업종, 영업시간, 연락처, 소개글과 이미지를 직접 꾸밉니다.',
            body: `
                <div class="business-preview-card">
                    <div class="business-preview-card__thumb" aria-hidden="true">IMG</div>
                    <div class="business-preview-card__info">
                        <strong>예시 업체 <span class="business-preview-tag">PREMIUM</span></strong>
                        <span>서울 강남구 · 하이퍼블릭</span>
                        <span>영업시간 20:00 ~ 05:00</span>
                        <span>카카오톡 · 텔레그램 · 전화 연결</span>
                    </div>
                </div>
                <p class="business-preview-note">방문 인증, 스탬프 이벤트, 지도 노출도 함께 설정할 수 있습니다.</p>`
        },
        {
            key: 'banner',
            label: '배너광고',
            title: '배너광고 주간 경매',
            description: '매주(월~일) 경매로 배너 노출 순서를 정합니다. 많이 입찰한 업체가 앞에 노출되고, 자동입찰로 매주 자동 참여할 수 있습니다.',
            body: `
                <div class="business-preview-row"><span>홈 배너</span><strong>최소 2스탬프 / 1주 · 20자리</strong></div>
                <div class="business-preview-row"><span>커뮤니티 배너</span><strong>최소 3스탬프 / 1주 · 20자리</strong></div>
                <div class="business-preview-row"><span>LIVE 하단 배너</span><strong>최소 4스탬프 / 1주 · 10자리</strong></div>
                <div class="business-preview-row"><span>자동입찰</span><span class="business-preview-toggle is-on" aria-hidden="true"></span></div>`
        }
    ];

    function renderBusinessFeaturePreview(container, initialKey = BUSINESS_FEATURE_PREVIEW_TABS[0].key) {
        if (!container) return;
        container.classList.add('business-preview-inline');
        container.innerHTML = `
            <nav class="business-preview-tabs" role="tablist" aria-label="기업회원 기능">
                ${BUSINESS_FEATURE_PREVIEW_TABS.map((tab) => `<button type="button" role="tab" class="business-preview-tab" data-preview-tab="${tab.key}">${tab.label}</button>`).join('')}
            </nav>
            <div class="business-preview-screen" role="tabpanel"></div>`;

        const renderTab = (key) => {
            const tab = BUSINESS_FEATURE_PREVIEW_TABS.find((item) => item.key === key) || BUSINESS_FEATURE_PREVIEW_TABS[0];
            container.querySelectorAll('[data-preview-tab]').forEach((button) => {
                const active = button.dataset.previewTab === tab.key;
                button.classList.toggle('is-active', active);
                button.setAttribute('aria-selected', String(active));
            });
            container.querySelector('.business-preview-screen').innerHTML = `
                <span class="business-preview-ribbon">미리보기 화면</span>
                <h4 class="business-preview-screen__title">${tab.title}</h4>
                <p class="business-preview-screen__desc">${tab.description}</p>
                <div class="business-preview-screen__body">${tab.body}</div>`;
        };

        container.addEventListener('click', (event) => {
            const tabButton = event.target.closest('[data-preview-tab]');
            if (tabButton) renderTab(tabButton.dataset.previewTab);
        });
        renderTab(initialKey);
    }

    window.renderBusinessFeaturePreview = renderBusinessFeaturePreview;

    const init = () => renderBusinessFeaturePreview(document.getElementById('business-feature-preview'));
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }
})();

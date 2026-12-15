/**
 * 파일 역할: LIVE 페이지의 필터/목록 렌더링과 이벤트를 초기화하는 페이지 스크립트 파일.
 */
const LIVE_CATEGORIES = {
    choice: { key: 'choice', label: '초이스톡' },
    chojoong: { key: 'chojoong', label: '초중' },
    waiting: { key: 'waiting', label: '룸/웨이팅' },
    entry: { key: 'entry', label: '엔트리' },
    attendance: { key: 'attendance', label: '출근자 정보' }
};

const BLOCKED_ATTENDANCE_COMMENT_EXPRESSIONS = [
    '마인드', 'ㅁㅇㄷ', '수위', 'ㅅㅇ', '배팅', '베팅', 'ㅂㅌ', '전투', 'ㅈㅌ', '성관계', '성행위',
    '번호', '전번', '폰번', '연락처', '연락', '휴대폰', '핸드폰', '카톡', '카카오톡', '텔레그램',
    '인스타', '인스타그램', '라인아이디', 'sns', '실명', '본명', '주소', '학교', '직장', '거주지',
    '사이즈', '가슴', '컵사이즈', '몸무게'
];

function findBlockedAttendanceCommentExpression(value) {
    const normalize = (text) => String(text || '')
        .normalize('NFKC')
        .toLowerCase()
        .replace(/[\u200B-\u200D\u2060\uFEFF]/g, '');
    const normalized = normalize(value);
    return BLOCKED_ATTENDANCE_COMMENT_EXPRESSIONS.find((expression) => normalized.includes(normalize(expression))) || null;
}

function alertIfAttendanceCommentIsBlocked(content) {
    if (!findBlockedAttendanceCommentExpression(content)) return false;
    alert('코멘트에 금지된 문구나 기호가 포함되어 있습니다.');
    return true;
}

const LIVE_HELP_GUIDES = {
    choice: {
        title: '초이스톡',
        content: `
            <p class="live-help-dialog__description">초이스톡은 보통 <strong>방번호 → 담당(구좌) → 초이스 필요 인원 → 담당 웨이터 → 상태/용어</strong> 순서로 표시됩니다. 상황에 따라 일부 항목이 생략되거나 추가될 수 있습니다.</p>
            <div class="live-help-dialog__example">
                <code>101 미맨 3 똘비 ㄷㅊ</code>
                <dl>
                    <div><dt>101</dt><dd>방번호</dd></div>
                    <div><dt>미맨</dt><dd>해당 방의 담당(구좌)</dd></div>
                    <div><dt>3</dt><dd>초이스가 필요한 인원 3명</dd></div>
                    <div><dt>똘비</dt><dd>해당 방을 담당하는 웨이터</dd></div>
                    <div><dt>ㄷㅊ</dt><dd>담초. 담당이 직접 초이스를 봄</dd></div>
                </dl>
                <p>101번 방에서 미맨 담당이 3명의 초이스를 필요로 하며, 똘비 웨이터가 담당하고 담당자가 직접 초이스를 보는 방이라는 뜻입니다.</p>
            </div>
            <h4 class="live-help-dialog__section-title">주요 용어</h4>
            <dl class="live-help-dialog__terms">
                <div><dt>ㄷㅊ / 담초</dt><dd><b>담당 초이스</b> — 담당(구좌)이 직접 초이스를 봄</dd></div>
                <div><dt>ㄷㄱ / 대기</dt><dd><b>대기</b> — 아직 초이스를 보지 않고 대기 중</dd></div>
                <div><dt>ㅃ1</dt><dd><b>빵꾸 1</b> — 초이스로 맞춰야 할 인원이 1명 남음</dd></div>
                <div><dt>ㅈㅃ1</dt><dd><b>지명빵꾸 1</b> — 신규방에 지명이 들어와 있고 추가로 1명을 맞춰야 함</dd></div>
                <div><dt>ㅇㅎㅃ1</dt><dd><b>일행빵꾸 1</b> — 일행이 추가로 와서 초이스로 1명을 맞춰야 함</dd></div>
                <div><dt>SSS</dt><dd><b>선불방</b> — 선불로 진행되는 방</dd></div>
                <div><dt>PPP</dt><dd><b>패스방</b> — 패스가 심해 초이스를 보여주지 않는 방</dd></div>
                <div><dt>ㅈㅁ</dt><dd>지명으로 진행되는 경우</dd></div>
                <div><dt>ㄴㄱ</dt><dd>날개</dd></div>
                <div><dt>a</dt><dd>아베크</dd></div>
            </dl>
            <p class="live-help-dialog__note"><strong>ㅃ 계열 뒤의 숫자</strong>는 현재 추가로 맞춰야 하는 인원 수입니다. 예: ㅃ2는 2명, ㅈㅃ1은 지명이 들어온 신규방에서 추가 1명, ㅇㅎㅃ2는 일행으로 인해 추가 2명이 필요한 상황입니다.</p>
        `
    },
    chojoong: {
        title: '현재 인원',
        content: `
            <p class="live-help-dialog__description">LIVE에서는 현재 인원들의 상태를 다음과 같이 구분해 표시합니다.</p>
            <dl class="live-help-dialog__terms">
                <div><dt>초중</dt><dd>현재 초이스를 보고 있는 인원</dd></div>
                <div><dt>방중</dt><dd>현재 방 안에서 일을 하고 있는 인원</dd></div>
                <div><dt>바로대기 / ㅂㄹㄷㄱ</dt><dd>초이스를 모두 보고 난 뒤 바로 대기 중인 인원</dd></div>
                <div><dt>첫초</dt><dd>출근한 뒤 처음으로 초이스를 돌고 있는 인원</dd></div>
            </dl>
        `
    },
    waiting: {
        title: '룸/웨이팅',
        content: `
            <p class="live-help-dialog__description">매장별 현재 인원 상태와 룸·웨이팅 현황을 빠르게 확인할 수 있습니다. 매장을 먼저 선택하고 가장 최근 등록 시간을 함께 확인해 주세요.</p>
            <p class="live-help-dialog__note">LIVE 정보는 실시간 상황을 이해하기 위한 참고용 정보입니다. 실제 현장 상황과 차이가 있을 수 있으며 업장 및 담당에 따라 사용하는 용어의 의미가 일부 다를 수 있습니다.</p>
        `
    },
    entry: {
        title: '엔트리',
        content: `
            <p class="live-help-dialog__description">엔트리에 표시되는 인원은 실제 전체 출근 인원과 다를 수 있습니다. 출근 후 최소 한 번 이상 방에 들어간 기록이 있어야 엔트리 데이터에 표시됩니다.</p>
            <p class="live-help-dialog__note">LIVE 엔트리는 실제 총 출근 인원의 약 <strong>80~90%</strong> 수준만 표시될 수 있으며, 엔트리에 없다고 해서 반드시 출근하지 않았다는 의미는 아닙니다.</p>
            <h4 class="live-help-dialog__section-title">멤버별 점수</h4>
            <p class="live-help-dialog__description">멤버별 점수는 일한 개수나 들어간 방의 개수가 아닙니다. 미드나잇맨즈 자체 알고리즘으로 산정하는 활동·참고용 포인트이므로 실제 근무 횟수나 실적으로 해석하지 않는 것이 좋습니다.</p>
        `
    },
    attendance: {
        title: '출근자 정보',
        content: `
            <p class="live-help-dialog__description">출근자 정보는 최근 출근 기록을 기반으로 관리됩니다. 마지막 출근 기록으로부터 <strong>6개월 이상</strong> 새 기록이 없는 출근자는 자동으로 삭제되어 LIVE에 더 이상 표시되지 않을 수 있습니다.</p>
            <h4 class="live-help-dialog__section-title">출근자 코멘트 운영정책</h4>
            <p class="live-help-dialog__description">출근자 코멘트는 이용자의 실제 경험을 바탕으로 다른 이용자에게 참고가 될 수 있는 정보를 공유하기 위한 기능입니다. 출근자의 사생활과 권리를 보호하기 위해 아래 기준을 지켜주세요.</p>
            <h4 class="live-help-dialog__section-title">작성 가능한 내용</h4>
            <ul class="live-help-dialog__policy-list live-help-dialog__policy-list--allowed">
                <li>친절함, 응대 스타일 등 일반적인 서비스 경험</li>
                <li>대화 분위기 등 주관적인 이용 경험</li>
                <li>사이트 내 공개된 가명을 이용한 후기</li>
                <li>개인의 사생활을 침해하지 않는 범위의 일반적인 평가</li>
            </ul>
            <h4 class="live-help-dialog__section-title">작성 금지 내용</h4>
            <ul class="live-help-dialog__policy-list live-help-dialog__policy-list--prohibited">
                <li>성적 행위 또는 성적 서비스에 관한 내용</li>
                <li>‘배팅’, ‘수위’, ‘마인드’ 등 성적인 의미의 평가</li>
                <li>본명, 전화번호, SNS, 주소 등 개인정보</li>
                <li>학교, 직장, 거주지역 등 신원을 특정할 수 있는 정보</li>
                <li>신체의 특정 부위 등 지나치게 상세한 신체적 특징</li>
                <li>사진이나 외부 SNS 등을 이용하여 실제 신원을 찾아내거나 공유하는 행위</li>
                <li>질병, 가족관계, 연애관계 등 사생활에 관한 정보</li>
                <li>범죄경력 등 민감하거나 중대한 개인 정보에 관한 주장</li>
                <li>확인되지 않은 소문이나 허위사실</li>
                <li>욕설, 모욕, 비방 및 인신공격</li>
                <li>그 밖에 타인의 권리를 침해하거나 관련 법령에 위반되는 내용</li>
            </ul>
            <p class="live-help-dialog__note">사실에 기반한 내용이라도 개인정보, 사생활 또는 타인의 권리를 침해하는 내용은 허용되지 않을 수 있습니다.</p>
            <p class="live-help-dialog__warning">신고가 접수된 코멘트는 운영진 검토 후 숨김 또는 삭제될 수 있으며, 반복적으로 운영정책을 위반하는 이용자는 코멘트 작성 제한 또는 서비스 이용 제한 등의 조치를 받을 수 있습니다.</p>
        `
    }
};

const LIVE_FILTERS_CACHE_KEY = 'liveFiltersCache:v1';
const LIVE_HISTORY_PAGE_SIZE = 30;
const LIVE_SEARCH_REQUEST_SIZE = 50;
const LIVE_SEARCH_BATCH_SIZE = 300;
const LIVE_ENTRY_PAGE_SIZE = 200;
const LIVE_REFRESH_INTERVAL_MS = 20000;
const LIVE_HISTORY_TOP_THRESHOLD_PX = 160;
const LIVE_BOTTOM_BUTTON_THRESHOLD_PX = 220;
const LIVE_AVATAR_IMAGE_BASE_PATH = '/src/assets/live-avatars';
const LIVE_KAKAO_SHARE_TITLE = '미드나잇 맨즈 커뮤니티';
const LIVE_KAKAO_SHARE_IMAGE_URL = 'https://nightmens.com/src/assets/live-avatars/brand-logo3.png';
const LIVE_AD_AUTOPLAY_INTERVAL_MS = 5000;
const LIVE_LEVEL_BADGE_TOKEN_PATTERN = /\{\{LIVE_LEVEL_BADGE:(\d+)\}\}/g;
const LIVE_LEVEL_BADGE_ALT_TEXT = {
    3: 'LV3 계급 배지',
    4: 'LV4 계급 배지',
    5: 'LV5 계급 배지'
};
let shareSheetController = null;

function removeLivePageSharedChrome() {
    document.querySelectorAll('body > .bottom-nav-footer, .page-shell--live > .bottom-nav-footer, .page-shell--live > .header').forEach((element) => {
        element.remove();
    });

    const sharedHeader = document.querySelector('.page-shell--live > div:first-child > .header');
    if (sharedHeader) {
        const wrapper = sharedHeader.parentElement;
        sharedHeader.remove();
        if (wrapper && !wrapper.childElementCount && !wrapper.textContent.trim()) {
            wrapper.remove();
        }
    }

    document.body.classList.remove('has-bottom-nav');
}

const LIVE_PREFETCH_FRESH_MS = LIVE_REFRESH_INTERVAL_MS;
const LIVE_PREFETCH_CONCURRENCY = 3;
// key: counts:{storeNo} | ads:{storeNo} | entries:{storeNo}:{categoryKey} → { data, fetchedAt }
const livePrefetchCache = new Map();
const livePrefetchPending = new Map();

const liveState = {
    stores: [],
    categories: [],
    selectedStoreNo: null,
    selectedLocation: null,
    selectedIndustryCode: null,
    isFilterDropdownOpen: false,
    selectedCategoryKey: 'choice',
    // 선택한 매장의 카테고리별 데이터 수. null 이면(미조회·조회 실패) 모든 카테고리를 보여준다.
    categoryCounts: null,
    categoryCountsRequestId: 0,
    refreshTimerId: null,
    entriesRequestId: 0,
    filtersRequestId: 0,
    hasBoundEvents: false,
    searchTerm: '',
    searchMatchIndex: -1,
    searchRequestId: 0,
    searchTimerId: null,
    searchLoadingRequestId: null,
    searchNextOffset: 0,
    searchHasMore: false,
    searchCheckedCount: 0,
    hasCachedEntries: false,
    rawRows: [],
    rows: [],
    totalCount: 0,
    titleColumn: null,
    hasMoreHistory: false,
    nextOffset: 0,
    isLoadingOlder: false,
    hasAlignedInitialViewport: false,
    lastSeenLatestSignature: '',
    pendingLatestSignature: '',
    pendingLatestStoreName: '',
    hasUnseenLatestCard: false,
    ads: [],
    adsRequestId: 0,
    adsLoadedStoreNo: null,
    adAutoPlayTimerId: null,
    attendanceCommentRequestId: 0,
    isAdmin: false,
    canDeleteChojoong: false,
    accessRules: {
        level: 0,
        levelLabel: '',
        todayPostCount: 0,
        todayCommentCount: 0,
        hasDailyActivity: false,
        access: {
            choice: true,
            chojoong: false,
            waiting: false,
            entry: false
        }
    }
};

function initializeScrollableFilter(element) {
    if (!element || element.dataset.scrollCueBound === 'true') return;

    const updateScrollState = () => {
        window.requestAnimationFrame(() => {
            syncScrollableFilterState(element);
        });
    };

    element.addEventListener('scroll', updateScrollState, { passive: true });
    window.addEventListener('resize', updateScrollState);
    element.dataset.scrollCueBound = 'true';
}

function syncScrollableFilterState(element) {
    if (!element) return;

    const maxScrollLeft = Math.max(0, element.scrollWidth - element.clientWidth);
    const scrollLeft = Math.max(0, element.scrollLeft);
    const hasOverflow = maxScrollLeft > 4;
    const canScrollLeft = scrollLeft > 4;
    const canScrollRight = scrollLeft < maxScrollLeft - 4;

    const stateTarget = element.closest('.area-filter-frame') || element;
    stateTarget.classList.toggle('has-overflow', hasOverflow);
    stateTarget.classList.toggle('can-scroll-left', hasOverflow && canScrollLeft);
    stateTarget.classList.toggle('can-scroll-right', hasOverflow && canScrollRight);
}

async function initLivePage() {
    removeLivePageSharedChrome();
    Auth.updateHeaderUI();
    liveState.isAdmin = Auth.isAdminAccount(Auth.getUser());
    liveState.canDeleteChojoong = liveState.isAdmin;
    bindLiveEvents();
    setupShareSheet();

    await loadLiveAccessRules();

    if (typeof initHeader === 'function') {
        initHeader();
    }

    hydrateLiveFiltersCache();
    startLiveAutoRefresh();

    try {
        resetLiveEntriesState();
        await refreshLiveData({ showLoading: true, syncToLatest: true });
        scheduleLiveIdleTask(prefetchLiveStores);
    } catch (error) {
        if (!liveState.hasCachedEntries) {
            showLiveError(error.message || 'LIVE 데이터를 불러오지 못했습니다.');
        }
    }
}

function getDefaultLiveAccessRules() {
    const level = Number(Auth.getUser()?.level || 0);
    return {
        level,
        levelLabel: String(Auth.getUser()?.levelLabel || ''),
        todayPostCount: 0,
        todayCommentCount: 0,
        hasDailyActivity: false,
        access: {
            choice: true,
            chojoong: level >= 3,
            waiting: level >= 3,
            entry: level >= 4,
            attendance: level >= 5
        }
    };
}

async function loadLiveAccessRules() {
    liveState.accessRules = getDefaultLiveAccessRules();

    if (!Auth.isAuthenticated()) {
        return liveState.accessRules;
    }

    try {
        const response = await APIClient.get('/users/me/live-access');
        liveState.accessRules = {
            level: Number(response?.level || 0),
            levelLabel: String(response?.levelLabel || ''),
            todayPostCount: Number(response?.todayPostCount || 0),
            todayCommentCount: Number(response?.todayCommentCount || 0),
            hasDailyActivity: Boolean(response?.hasDailyActivity),
            isBusinessMember: Boolean(response?.isBusinessMember),
            hasActiveBusinessAd: Boolean(response?.hasActiveBusinessAd),
            cumulativeAdDays: Number(response?.cumulativeAdDays || 0),
            advertiserLevel: Number(response?.advertiserLevel || 0),
            advertiserLevelLabel: String(response?.advertiserLevelLabel || ''),
            access: {
                choice: Boolean(response?.access?.choice ?? true),
                chojoong: Boolean(response?.access?.chojoong),
                waiting: Boolean(response?.access?.waiting),
                entry: Boolean(response?.access?.entry),
                attendance: Boolean(response?.access?.attendance)
            }
        };
    } catch (error) {
        console.error('LIVE access rules load error:', error);
    }

    return liveState.accessRules;
}

function renderLiveHelp(categoryKey = liveState.selectedCategoryKey) {
    const activeKey = LIVE_HELP_GUIDES[categoryKey] ? categoryKey : 'choice';
    const tabsElement = document.getElementById('live-help-tabs');
    const contentElement = document.getElementById('live-help-content');
    const guide = LIVE_HELP_GUIDES[activeKey];

    if (tabsElement) {
        tabsElement.innerHTML = Object.entries(LIVE_HELP_GUIDES).map(([key, item]) => `
            <button
                type="button"
                class="live-help-dialog__tab ${key === activeKey ? 'is-active' : ''}"
                data-live-help-category="${key}"
                aria-pressed="${key === activeKey ? 'true' : 'false'}"
            >${sanitizeHTML(item.title)}</button>
        `).join('');
    }

    if (contentElement) {
        contentElement.innerHTML = `
            <h3 class="live-help-dialog__category-title">${sanitizeHTML(guide.title)}</h3>
            ${guide.content}
        `;
    }
}

function openLiveHelp() {
    const modal = document.getElementById('live-help-modal');
    if (!modal) return;

    renderLiveHelp();
    modal.classList.remove('hidden');
    modal.setAttribute('aria-hidden', 'false');
    document.body.classList.add('live-help-open');
    window.requestAnimationFrame(() => modal.classList.add('is-visible'));
    modal.querySelector('.live-help-dialog__close')?.focus();
}

function closeLiveHelp() {
    const modal = document.getElementById('live-help-modal');
    if (!modal || modal.classList.contains('hidden')) return;

    modal.classList.remove('is-visible');
    modal.setAttribute('aria-hidden', 'true');
    document.body.classList.remove('live-help-open');
    window.setTimeout(() => modal.classList.add('hidden'), 180);
    document.getElementById('live-help-button')?.focus();
}

function handleLiveHelpClick(event) {
    if (event.target.closest('[data-live-help-close]')) {
        closeLiveHelp();
        return;
    }

    const categoryButton = event.target.closest('[data-live-help-category]');
    if (categoryButton) {
        renderLiveHelp(categoryButton.dataset.liveHelpCategory);
    }
}

function handleLiveHelpKeydown(event) {
    if (event.key === 'Escape' && !document.getElementById('live-header-search')?.classList.contains('hidden')) {
        closeLiveSearch();
        return;
    }

    if (event.key === 'Escape' && !document.getElementById('live-help-modal')?.classList.contains('hidden')) {
        closeLiveHelp();
    }
}

function openLiveSearch() {
    const searchForm = document.getElementById('live-header-search');
    if (!searchForm) return;

    const preservedScrollY = window.scrollY;

    document.querySelectorAll('#live-section-header [data-live-header-default]').forEach((element) => {
        element.classList.add('hidden');
    });
    searchForm.classList.remove('hidden');
    document.getElementById('live-search-open-btn')?.setAttribute('aria-expanded', 'true');
    document.getElementById('live-search-input')?.focus({ preventScroll: true });
    window.scrollTo({ top: preservedScrollY, behavior: 'auto' });
}

function closeLiveSearch() {
    const searchForm = document.getElementById('live-header-search');
    const searchInput = document.getElementById('live-search-input');
    if (!searchForm) return;

    searchForm.classList.add('hidden');
    document.querySelectorAll('#live-section-header [data-live-header-default]').forEach((element) => {
        element.classList.remove('hidden');
    });
    document.getElementById('live-search-open-btn')?.setAttribute('aria-expanded', 'false');
    if (searchInput) searchInput.value = '';
    liveState.searchRequestId += 1;
    if (liveState.searchTimerId) {
        window.clearTimeout(liveState.searchTimerId);
        liveState.searchTimerId = null;
    }
    setLiveSearchLoading(false);
    liveState.searchTerm = '';
    liveState.searchNextOffset = 0;
    liveState.searchHasMore = false;
    syncLiveSearchMoreButton();
    renderSearchFilteredLiveEntries();
    releaseLiveSearchLayout();
    document.getElementById('live-search-open-btn')?.focus({ preventScroll: true });
}

function normalizeLiveSearchTerm(value) {
    return String(value || '').normalize('NFKC').trim().toLocaleLowerCase('ko-KR');
}

function isLiveRowSearchMatch(row, searchTerm) {
    if (!searchTerm) return true;

    const searchableText = Object.values(row && typeof row === 'object' ? row : {})
        .filter((value) => value !== null && value !== undefined)
        .map((value) => typeof value === 'object' ? stableSerializeValue(value) : String(value))
        .join(' ');
    return normalizeLiveSearchTerm(searchableText).includes(searchTerm);
}

function getLiveSearchHighlights() {
    return Array.from(document.querySelectorAll('#live-entry-list .live-search-highlight')).reverse();
}

function preserveLiveSearchLayout() {
    const listElement = document.getElementById('live-entry-list');
    if (!listElement || listElement.style.minHeight) return;

    // Filtering replaces the whole timeline. Keep its previous footprint so the
    // browser cannot clamp the viewport to the top before a result is focused.
    listElement.style.minHeight = `${listElement.offsetHeight}px`;
    listElement.classList.add('live-entry-list--searching');
}

function releaseLiveSearchLayout() {
    const listElement = document.getElementById('live-entry-list');
    listElement?.style.removeProperty('min-height');
    listElement?.classList.remove('live-entry-list--searching');
}

function restoreLiveSearchViewport(scrollY, searchRequestId = null) {
    const restore = () => {
        if (searchRequestId !== null && searchRequestId !== liveState.searchRequestId) return;
        window.scrollTo({ top: scrollY, behavior: 'auto' });
    };

    // DOM replacement can trigger scroll anchoring again during the following
    // layout pass. Restore now and once more after the new rows have settled.
    restore();
    window.requestAnimationFrame(() => {
        restore();
        window.requestAnimationFrame(restore);
    });
}

function setLiveSearchLoading(isLoading, searchRequestId = null) {
    if (isLoading) {
        liveState.searchLoadingRequestId = searchRequestId;
        return;
    }

    if (searchRequestId !== null && liveState.searchLoadingRequestId !== searchRequestId) return;
    liveState.searchLoadingRequestId = null;
}

function focusCurrentLiveSearchResult({ behavior = 'smooth' } = {}) {
    const currentHighlight = getLiveSearchHighlights()[liveState.searchMatchIndex];
    if (!currentHighlight) return;

    currentHighlight.scrollIntoView({ behavior, block: 'center' });
}

function revealCurrentLiveSearchResultAfterLayout(searchRequestId, preservedScrollY = null) {
    if (Number.isFinite(preservedScrollY)) {
        restoreLiveSearchViewport(preservedScrollY, searchRequestId);
    }

    // The result list is replaced while older data is searched. Wait for that
    // replacement and scroll anchoring to settle before revealing the match;
    // otherwise scrollIntoView can run against the old layout and land at the
    // top of the page instead of at the highlighted keyword.
    window.requestAnimationFrame(() => {
        window.requestAnimationFrame(() => {
            if (searchRequestId !== liveState.searchRequestId) return;
            focusCurrentLiveSearchResult({ behavior: 'auto' });
        });
    });
}

function updateLiveSearchNavigation() {
    const highlights = getLiveSearchHighlights();
    const hasMatches = highlights.length > 0;
    const previousButton = document.getElementById('live-search-previous-btn');
    const nextButton = document.getElementById('live-search-next-btn');

    if (!hasMatches) {
        liveState.searchMatchIndex = -1;
        if (previousButton) previousButton.disabled = true;
        if (nextButton) nextButton.disabled = true;
        return;
    }

    liveState.searchMatchIndex = Math.min(Math.max(liveState.searchMatchIndex, 0), highlights.length - 1);
    if (previousButton) previousButton.disabled = liveState.searchMatchIndex >= highlights.length - 1;
    if (nextButton) nextButton.disabled = liveState.searchMatchIndex <= 0;
    highlights.forEach((highlight, index) => {
        const isCurrent = index === liveState.searchMatchIndex;
        highlight.classList.toggle('is-current', isCurrent);
        if (isCurrent) {
            highlight.setAttribute('aria-current', 'true');
        } else {
            highlight.removeAttribute('aria-current');
        }
    });
}

function highlightLiveSearchMatches(searchTerm) {
    const listElement = document.getElementById('live-entry-list');
    if (!listElement || !searchTerm) {
        updateLiveSearchNavigation();
        return;
    }

    const escapedTerm = searchTerm.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const matcher = new RegExp(escapedTerm, 'giu');
    const textNodes = [];
    const walker = document.createTreeWalker(listElement, NodeFilter.SHOW_TEXT, {
        acceptNode(node) {
            const parent = node.parentElement;
            if (!node.nodeValue.trim() || parent?.closest('script, style, textarea, input, mark')) {
                return NodeFilter.FILTER_REJECT;
            }
            matcher.lastIndex = 0;
            return matcher.test(node.nodeValue) ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT;
        }
    });

    while (walker.nextNode()) textNodes.push(walker.currentNode);

    textNodes.forEach((textNode) => {
        const fragment = document.createDocumentFragment();
        let lastIndex = 0;
        matcher.lastIndex = 0;
        for (const match of textNode.nodeValue.matchAll(matcher)) {
            fragment.append(textNode.nodeValue.slice(lastIndex, match.index));
            const highlight = document.createElement('mark');
            highlight.className = 'live-search-highlight';
            highlight.textContent = match[0];
            fragment.append(highlight);
            lastIndex = match.index + match[0].length;
        }
        fragment.append(textNode.nodeValue.slice(lastIndex));
        textNode.replaceWith(fragment);
    });

    updateLiveSearchNavigation();
}

function moveLiveSearchResult(direction) {
    const highlights = getLiveSearchHighlights();
    if (!highlights.length) return;

    liveState.searchMatchIndex = Math.min(
        highlights.length - 1,
        Math.max(0, liveState.searchMatchIndex + direction)
    );
    updateLiveSearchNavigation();
    focusCurrentLiveSearchResult();
}

function syncLiveSearchMoreButton({ isLoading = false } = {}) {
    const button = document.getElementById('live-search-more-button');
    if (!button) return;

    const shouldShow = Boolean(
        liveState.searchTerm
        && shouldUseHistoryPagination()
        && (isLoading || liveState.searchCheckedCount > 0)
    );
    button.classList.toggle('hidden', !shouldShow);
    button.classList.toggle('is-loading', isLoading);
    button.disabled = isLoading || !liveState.searchHasMore;

    const checkedLabel = `${liveState.searchCheckedCount.toLocaleString('ko-KR')}건 확인함`;
    const actionLabel = isLoading
        ? '이전 데이터 검색 중'
        : (liveState.searchHasMore ? '이전 데이터 추가검색' : '이전 데이터 모두 확인');
    const textElement = button.querySelector('.live-header-search__loading-text');
    if (textElement) textElement.textContent = `${actionLabel} · ${checkedLabel}`;
}

async function searchRecentLiveEntries(searchRequestId, { append = false } = {}) {
    if (!liveState.searchTerm || !shouldUseHistoryPagination()) return;

    const entriesRequestId = ++liveState.entriesRequestId;
    const scrollAnchor = append ? createLiveScrollAnchor() : null;
    let nextOffset = append ? liveState.searchNextOffset : 0;
    let searchedCount = 0;
    let latestResponse = null;
    const batchRows = [];

    setLiveSearchLoading(true, searchRequestId);
    syncLiveSearchMoreButton({ isLoading: true });
    try {
        while (searchedCount < LIVE_SEARCH_BATCH_SIZE) {
            const response = await APIClient.get('/live/entries', buildLiveEntriesQuery({
                limit: LIVE_SEARCH_REQUEST_SIZE,
                offset: nextOffset
            }));
            if (
                entriesRequestId !== liveState.entriesRequestId
                || searchRequestId !== liveState.searchRequestId
                || !liveState.searchTerm
            ) return;

            latestResponse = response;
            const responseRows = Array.isArray(response?.rows) ? response.rows : [];
            batchRows.push(...responseRows);
            searchedCount += responseRows.length;
            nextOffset = Number(response?.nextOffset ?? (nextOffset + responseRows.length));
            liveState.searchCheckedCount = nextOffset;
            syncLiveSearchMoreButton({ isLoading: true });

            if (!responseRows.length || !response?.hasMore) break;
        }

        if (!latestResponse) return;
        const preservedScrollY = window.scrollY;
        updateLiveEntriesState({ ...latestResponse, rows: batchRows }, {
            appendOlder: append,
            replaceRows: !append
        });
        liveState.searchNextOffset = nextOffset;
        liveState.searchHasMore = Boolean(latestResponse.hasMore);
        liveState.hasCachedEntries = true;
        applyLiveEntriesResponse();
        const hasMatches = getLiveSearchHighlights().length > 0;
        if (hasMatches) {
            liveState.searchMatchIndex = 0;
            updateLiveSearchNavigation();
        }

        if (append) {
            restoreLiveScrollAnchor(scrollAnchor);
            if (hasMatches) {
                revealCurrentLiveSearchResultAfterLayout(searchRequestId);
            }
        } else if (hasMatches) {
            revealCurrentLiveSearchResultAfterLayout(searchRequestId, preservedScrollY);
        } else {
            // A search without a match must leave the viewport untouched.
            restoreLiveSearchViewport(preservedScrollY, searchRequestId);
        }
    } catch (error) {
        console.error('LIVE recent entries search error:', error);
        return;
    } finally {
        setLiveSearchLoading(false, searchRequestId);
        if (searchRequestId === liveState.searchRequestId) {
            syncLiveSearchMoreButton();
        }
    }
}

function scheduleRecentLiveSearch() {
    liveState.searchRequestId += 1;
    const searchRequestId = liveState.searchRequestId;
    setLiveSearchLoading(false);
    liveState.searchNextOffset = 0;
    liveState.searchHasMore = false;
    liveState.searchCheckedCount = 0;
    syncLiveSearchMoreButton();

    if (liveState.searchTimerId) {
        window.clearTimeout(liveState.searchTimerId);
    }
    if (!liveState.searchTerm) {
        liveState.searchTimerId = null;
        return;
    }

    liveState.searchTimerId = window.setTimeout(() => {
        liveState.searchTimerId = null;
        if (getLiveSearchHighlights().length) {
            liveState.searchMatchIndex = 0;
            updateLiveSearchNavigation();
            if (!shouldUseHistoryPagination()) {
                revealCurrentLiveSearchResultAfterLayout(searchRequestId);
            }
        }
        searchRecentLiveEntries(searchRequestId);
    }, 250);
}

function renderSearchFilteredLiveEntries() {
    renderLiveEntries(liveState.rows, liveState.titleColumn);
    highlightLiveSearchMatches(liveState.searchTerm);

    const emptyElement = document.getElementById('live-empty');
    if (emptyElement) {
        emptyElement.textContent = liveState.searchTerm
            ? '검색 결과가 없습니다.'
            : '선택한 조건에 해당하는 데이터가 없습니다.';
    }
}

function bindLiveEvents() {
    if (liveState.hasBoundEvents) return;

    const backBtn = document.getElementById('back-btn');
    const locationFilter = document.getElementById('live-location-filter');
    const industryFilter = document.getElementById('live-industry-filter');
    const storeFilter = document.getElementById('live-store-filter');
    const categoryFilter = document.getElementById('live-category-filter');
    const listElement = document.getElementById('live-entry-list');
    const scrollBottomButton = document.getElementById('live-scroll-bottom-button');
    const scrollMessageButton = document.getElementById('live-scroll-message-button');
    const shareButton = document.getElementById('share-btn');
    const searchOpenButton = document.getElementById('live-search-open-btn');
    const searchCloseButton = document.getElementById('live-search-close-btn');
    const searchForm = document.getElementById('live-header-search');
    const searchInput = document.getElementById('live-search-input');
    const searchPreviousButton = document.getElementById('live-search-previous-btn');
    const searchNextButton = document.getElementById('live-search-next-btn');
    const searchMoreButton = document.getElementById('live-search-more-button');
    const helpButton = document.getElementById('live-help-button');

    initializeScrollableFilter(industryFilter);
    initializeScrollableFilter(storeFilter);
    bindLiveFilterDropdown();

    backBtn?.addEventListener('click', () => {
        if (window.history.length > 1) {
            window.history.back();
            return;
        }

        window.location.href = '/play';
    });
    shareButton?.addEventListener('click', handleSharePost);
    searchOpenButton?.addEventListener('click', openLiveSearch);
    searchCloseButton?.addEventListener('click', closeLiveSearch);
    searchPreviousButton?.addEventListener('click', () => moveLiveSearchResult(1));
    searchNextButton?.addEventListener('click', () => moveLiveSearchResult(-1));
    searchMoreButton?.addEventListener('click', () => {
        if (!liveState.searchTerm || !liveState.searchHasMore) return;
        const searchRequestId = ++liveState.searchRequestId;
        searchRecentLiveEntries(searchRequestId, { append: true });
    });
    searchForm?.addEventListener('submit', (event) => event.preventDefault());
    searchInput?.addEventListener('input', (event) => {
        const preservedScrollY = window.scrollY;
        const nextSearchTerm = normalizeLiveSearchTerm(event.target.value);
        if (nextSearchTerm && !liveState.searchTerm) preserveLiveSearchLayout();
        liveState.searchTerm = nextSearchTerm;
        liveState.searchMatchIndex = 0;
        renderSearchFilteredLiveEntries();
        restoreLiveSearchViewport(preservedScrollY);
        if (!liveState.searchTerm) releaseLiveSearchLayout();
        scheduleRecentLiveSearch();
    });
    helpButton?.addEventListener('click', openLiveHelp);
    document.getElementById('live-help-modal')?.addEventListener('click', handleLiveHelpClick);
    document.addEventListener('keydown', handleLiveHelpKeydown);

    locationFilter?.addEventListener('click', async (event) => {
        const button = event.target.closest('[data-location-option]');
        if (!button) return;

        const nextLocation = button.dataset.locationOption ?? '';
        if (liveState.selectedLocation === nextLocation) return;

        liveState.selectedLocation = nextLocation;
        const industryCodes = getLiveIndustryCodes(nextLocation);
        if (!industryCodes.includes(liveState.selectedIndustryCode)) {
            liveState.selectedIndustryCode = industryCodes[0] ?? null;
        }
        await selectLiveStore(getVisibleLiveStores()[0]?.storeNo ?? null);
    });

    industryFilter?.addEventListener('click', async (event) => {
        const button = event.target.closest('[data-industry-option]');
        if (!button) return;

        const nextIndustryCode = button.dataset.industryOption ?? '';
        if (liveState.selectedIndustryCode === nextIndustryCode) return;

        liveState.selectedIndustryCode = nextIndustryCode;
        await selectLiveStore(getVisibleLiveStores()[0]?.storeNo ?? null);
    });

    storeFilter?.addEventListener('click', async (event) => {
        const button = event.target.closest('[data-store-option]');
        if (!button) return;

        const nextStoreNo = Number.parseInt(button.dataset.storeOption || '', 10);
        if (!Number.isInteger(nextStoreNo) || liveState.selectedStoreNo === nextStoreNo) {
            return;
        }

        await selectLiveStore(nextStoreNo);
    });

    categoryFilter?.addEventListener('click', async (event) => {
        const button = event.target.closest('[data-category-option]');
        if (!button) return;
        const nextCategoryKey = button.dataset.categoryOption || 'choice';
        if (liveState.selectedCategoryKey === nextCategoryKey) return;

        liveState.selectedCategoryKey = nextCategoryKey;
        if (button.dataset.locked === 'true') {
            showLiveAccessConditionMessage(button.dataset.deniedReason || '열람 조건을 충족해야 합니다.');
        }
        renderCategoryButtons(liveState.categories);
        resetLiveEntriesState();
        await loadLiveEntries({ showLoading: true, syncToLatest: true, useCache: true });
    });

    listElement?.addEventListener('click', async (event) => {
        const attendanceNameButton = event.target.closest('[data-attendance-detail-toggle]');
        if (attendanceNameButton) {
            await selectAttendanceCommentTarget(attendanceNameButton);
            return;
        }

        const reportButton = event.target.closest('[data-attendance-comment-report]');
        if (reportButton) {
            if (!Auth.isAuthenticated()) return alert('로그인 후 신고할 수 있습니다.');
            if (!window.confirm('이 코멘트를 신고할까요?')) return;
            reportButton.disabled = true;
            try {
                await APIClient.post(`/live/attendance-comments/${reportButton.dataset.attendanceCommentReport}/report`);
                reportButton.textContent = '신고됨';
            } catch (error) {
                reportButton.disabled = false;
                alert(error.message || '신고하지 못했습니다.');
            }
            return;
        }

        const hideButton = event.target.closest('[data-attendance-comment-hide]');
        if (hideButton && liveState.isAdmin) {
            const isHidden = hideButton.dataset.currentHidden === 'true';
            hideButton.disabled = true;
            try {
                await APIClient.put(`/admin/attendance-comments/${hideButton.dataset.attendanceCommentHide}/hide`, {
                    isHidden: !isHidden
                });
                await loadAttendanceComments(hideButton.closest('.attendance-list'));
            } catch (error) {
                hideButton.disabled = false;
                alert(error.message || '코멘트 가리기 상태를 변경하지 못했습니다.');
            }
            return;
        }

        const editButton = event.target.closest('[data-attendance-comment-edit]');
        if (editButton) {
            const article = editButton.closest('.attendance-comment');
            const currentContent = article?.querySelector('.attendance-comment__content')?.textContent || '';
            const content = window.prompt('코멘트를 수정해주세요.', currentContent);
            if (content === null) return;
            const normalizedContent = content.trim();
            if (!normalizedContent || normalizedContent.length > 500) return alert('코멘트는 1~500자로 입력해주세요.');
            if (alertIfAttendanceCommentIsBlocked(normalizedContent)) return;
            editButton.disabled = true;
            try {
                await APIClient.put(`/live/attendance-comments/${editButton.dataset.attendanceCommentEdit}`, { content: normalizedContent });
                await loadAttendanceComments(editButton.closest('.attendance-list'));
            } catch (error) {
                editButton.disabled = false;
                alert(error.message || '코멘트를 수정하지 못했습니다.');
            }
            return;
        }

        const commentDeleteButton = event.target.closest('[data-attendance-comment-delete]');
        if (commentDeleteButton) {
            if (!window.confirm('이 코멘트를 삭제할까요? 삭제 후 복구할 수 없습니다.')) return;
            commentDeleteButton.disabled = true;
            try {
                await APIClient.delete(`/live/attendance-comments/${commentDeleteButton.dataset.attendanceCommentDelete}`);
                await loadAttendanceComments(commentDeleteButton.closest('.attendance-list'));
            } catch (error) {
                commentDeleteButton.disabled = false;
                alert(error.message || '코멘트를 삭제하지 못했습니다.');
            }
            return;
        }

        const deleteButton = event.target.closest('[data-live-chojoong-delete]');
        if (!deleteButton || !liveState.canDeleteChojoong) return;

        const targetId = Number.parseInt(deleteButton.dataset.liveChojoongDelete || '', 10);
        if (!Number.isInteger(targetId) || targetId <= 0) return;

        if (!window.confirm('이 초중 메시지를 삭제할까요? 삭제 후 복구할 수 없습니다.')) {
            return;
        }

        deleteButton.disabled = true;

        try {
            await APIClient.delete(`/admin/live/chojoong/${targetId}`);
            await loadLiveEntries({ showLoading: false, syncToLatest: false });
        } catch (error) {
            alert(error.message || '초중 메시지 삭제에 실패했습니다.');
        } finally {
            deleteButton.disabled = false;
        }
    });

    listElement?.addEventListener('keydown', async (event) => {
        const attendanceName = event.target.closest('[data-attendance-detail-toggle]');
        if (!attendanceName || (event.key !== 'Enter' && event.key !== ' ')) return;

        event.preventDefault();
        await selectAttendanceCommentTarget(attendanceName);
    });

    listElement?.addEventListener('submit', async (event) => {
        const form = event.target.closest('[data-attendance-comment-form]');
        if (!form) return;
        event.preventDefault();
        if (!Auth.isAuthenticated()) return alert('로그인 후 코멘트를 작성할 수 있습니다.');
        const input = form.querySelector('[name="content"]');
        const content = String(input?.value || '').trim();
        if (!content) return;
        if (alertIfAttendanceCommentIsBlocked(content)) return;
        const submitButton = form.querySelector('button[type="submit"]');
        submitButton.disabled = true;
        try {
            await APIClient.post('/live/attendance-comments', {
                storeNo: Number(form.dataset.storeNo),
                workerName: form.dataset.workerName,
                content
            });
            input.value = '';
            await loadAttendanceComments(form.closest('.attendance-list'));
        } catch (error) {
            alert(error.message || '코멘트를 등록하지 못했습니다.');
        } finally {
            submitButton.disabled = false;
        }
    });

    listElement?.addEventListener('input', (event) => {
        const searchInput = event.target.closest('[data-attendance-search]');
        if (!searchInput) return;

        renderAttendanceSearchResults(searchInput.value);
    });

    document.addEventListener('visibilitychange', () => {
        if (!document.hidden && shouldAutoRefreshLiveData()) {
            refreshLiveData({ showLoading: false, syncToLatest: isLiveViewportNearBottom() }).catch((error) => {
                console.error('LIVE visibility refresh error:', error);
            });
        }
    });

    window.addEventListener('scroll', () => {
        updateLiveScrollBottomButton();
        maybeLoadOlderLiveHistory().catch((error) => {
            console.error('LIVE history load error:', error);
        });
    }, { passive: true });

    window.addEventListener('resize', () => {
        updateLiveScrollBottomButton();
        syncAttendanceCommentsViewport();
    }, { passive: true });

    scrollBottomButton?.addEventListener('click', () => {
        scrollLiveToLatest();
    });

    scrollMessageButton?.addEventListener('click', () => {
        scrollLiveToLatest();
    });

    liveState.hasBoundEvents = true;
    updateLiveScrollBottomButton();
}

function startLiveAutoRefresh() {
    if (liveState.refreshTimerId) {
        clearInterval(liveState.refreshTimerId);
    }

    liveState.refreshTimerId = window.setInterval(() => {
        if (document.hidden || !shouldAutoRefreshLiveData()) return;

        refreshLiveData({ showLoading: false, syncToLatest: isLiveViewportNearBottom() }).catch((error) => {
            console.error('LIVE auto refresh error:', error);
        });
    }, LIVE_REFRESH_INTERVAL_MS);
}

function shouldAutoRefreshLiveData() {
    return liveState.selectedCategoryKey !== 'attendance' && !liveState.searchTerm;
}

async function refreshLiveData({ showLoading = false, syncToLatest = false } = {}) {
    await loadLiveAccessRules();
    await loadLiveFilters();
    await ensureLiveAdsLoadedForSelectedStore();
    const previousCategoryKey = liveState.selectedCategoryKey;
    await loadLiveCategoryAvailability({ force: true });
    // 보고 있던 카테고리의 데이터가 사라져 다른 탭으로 옮겨졌다면 목록을 새로 불러온다.
    if (liveState.selectedCategoryKey !== previousCategoryKey) {
        resetLiveEntriesState();
        await loadLiveEntries({ showLoading: true, syncToLatest: true });
        return;
    }
    await loadLiveEntries({ showLoading, syncToLatest });
}

function getAvailableLiveCategoryKeys(counts = liveState.categoryCounts) {
    const keys = Object.keys(LIVE_CATEGORIES);
    if (!counts) return keys;
    // 매장에 데이터가 하나도 없으면 빈 배열 → 카테고리 탭을 모두 숨긴다.
    return keys.filter((key) => Number(counts[key] || 0) > 0);
}

// 매장의 카테고리 수를 기준으로 실제로 보여줄 카테고리를 고른다.
function resolveLiveCategoryKeyForCounts(counts) {
    const availableKeys = getAvailableLiveCategoryKeys(counts);
    if (!availableKeys.length || availableKeys.includes(liveState.selectedCategoryKey)) {
        return liveState.selectedCategoryKey;
    }
    return availableKeys[0];
}

// 카테고리 수를 반영하고, 선택 카테고리가 바뀌었는지 돌려준다.
function applyLiveCategoryCounts(counts) {
    const previousCategoryKey = liveState.selectedCategoryKey;
    liveState.categoryCounts = counts;
    liveState.selectedCategoryKey = resolveLiveCategoryKeyForCounts(counts);
    renderCategoryButtons(liveState.categories);
    return liveState.selectedCategoryKey !== previousCategoryKey;
}

// 선택한 매장에 데이터가 없는 카테고리(초이스톡·초중·룸/웨이팅·엔트리·출근자 정보)는 탭에서 숨긴다.
// 미리 받아둔 값이 있으면 바로 반영하고, 오래된 값이면 백그라운드에서 갱신한다.
async function loadLiveCategoryAvailability({ force = false } = {}) {
    const requestId = ++liveState.categoryCountsRequestId;
    const storeNo = Number.parseInt(liveState.selectedStoreNo, 10);
    if (!Number.isInteger(storeNo) || storeNo <= 0) {
        applyLiveCategoryCounts(null);
        return;
    }

    const cached = force ? null : readLivePrefetch(`counts:${storeNo}`);
    if (cached) {
        applyLiveCategoryCounts(cached.data);
        if (isLivePrefetchFresh(cached)) return;

        fetchLiveStoreCategoryCounts(storeNo)
            .then((counts) => {
                if (requestId !== liveState.categoryCountsRequestId) return;
                if (!applyLiveCategoryCounts(counts)) return;
                resetLiveEntriesState();
                loadLiveEntries({ showLoading: true, syncToLatest: true, useCache: true }).catch(() => {});
            })
            .catch(() => {});
        return;
    }

    let counts = null;
    try {
        counts = await fetchLiveStoreCategoryCounts(storeNo);
    } catch (error) {
        counts = null;
    }
    if (requestId !== liveState.categoryCountsRequestId) return;
    applyLiveCategoryCounts(counts);
}

// 매장/카테고리 클릭 시 지연 없이 보여주기 위해 매장별 데이터를 메모리에 미리 받아둔다.
function readLivePrefetch(key) {
    return livePrefetchCache.get(key) || null;
}

function isLivePrefetchFresh(entry) {
    return Boolean(entry && Date.now() - entry.fetchedAt < LIVE_PREFETCH_FRESH_MS);
}

function fetchLivePrefetch(key, loader) {
    const pending = livePrefetchPending.get(key);
    if (pending) return pending;

    const promise = loader()
        .then((data) => {
            livePrefetchCache.set(key, { data, fetchedAt: Date.now() });
            return data;
        })
        .finally(() => {
            livePrefetchPending.delete(key);
        });
    livePrefetchPending.set(key, promise);
    return promise;
}

function fetchLiveStoreCategoryCounts(storeNo) {
    return fetchLivePrefetch(`counts:${storeNo}`, () => (
        APIClient.get('/live/categories', { storeNo }).then((response) => response?.counts || null)
    ));
}

function fetchLiveStoreAds(storeNo) {
    return fetchLivePrefetch(`ads:${storeNo}`, () => (
        APIClient.get('/live/ads', { storeNo }).then((response) => (Array.isArray(response?.content) ? response.content : []))
    ));
}

function fetchLiveStoreEntries(storeNo, categoryKey) {
    return fetchLivePrefetch(`entries:${storeNo}:${categoryKey}`, () => (
        APIClient.get('/live/entries', buildLiveEntriesQuery({ storeNo, categoryKey }))
    ));
}

async function getLiveStoreCategoryCountsForPrefetch(storeNo) {
    const cached = readLivePrefetch(`counts:${storeNo}`);
    if (isLivePrefetchFresh(cached)) return cached.data;
    return fetchLiveStoreCategoryCounts(storeNo);
}

async function runLivePrefetchTasks(items, worker) {
    const queue = [...items];
    const runners = Array.from({ length: Math.min(LIVE_PREFETCH_CONCURRENCY, queue.length) }, async () => {
        while (queue.length) {
            const item = queue.shift();
            try {
                await worker(item);
            } catch (error) {
                // 미리 불러오기 실패는 무시한다. 클릭 시 다시 요청된다.
            }
        }
    });
    await Promise.all(runners);
}

// 다른 매장을 눌렀을 때 바로 보일 카테고리 수·광고·목록을 받아둔다.
async function prefetchLiveStore(storeNo) {
    if (!isLivePrefetchFresh(readLivePrefetch(`ads:${storeNo}`))) {
        fetchLiveStoreAds(storeNo).catch(() => {});
    }
    const counts = await getLiveStoreCategoryCountsForPrefetch(storeNo);
    const categoryKey = resolveLiveCategoryKeyForCounts(counts);
    if (categoryKey && !isLivePrefetchFresh(readLivePrefetch(`entries:${storeNo}:${categoryKey}`))) {
        await fetchLiveStoreEntries(storeNo, categoryKey);
    }
}

// 선택한 매장의 다른 카테고리 탭 목록을 받아둔다.
async function prefetchLiveStoreCategories(storeNo) {
    if (!Number.isInteger(storeNo) || storeNo <= 0) return;
    const counts = await getLiveStoreCategoryCountsForPrefetch(storeNo);
    const categoryKeys = getAvailableLiveCategoryKeys(counts)
        .filter((key) => !isLivePrefetchFresh(readLivePrefetch(`entries:${storeNo}:${key}`)));
    await runLivePrefetchTasks(categoryKeys, (key) => fetchLiveStoreEntries(storeNo, key));
}

async function prefetchLiveStores() {
    const currentStoreNo = liveState.selectedStoreNo;
    await prefetchLiveStoreCategories(currentStoreNo).catch(() => {});

    // 지금 보이는 매장 칩을 먼저, 나머지 매장은 그 뒤에 받아둔다.
    const visibleStoreNos = new Set(getVisibleLiveStores().map((store) => store.storeNo));
    const otherStoreNos = liveState.stores
        .map((store) => store.storeNo)
        .filter((storeNo) => storeNo !== currentStoreNo);
    const orderedStoreNos = [
        ...otherStoreNos.filter((storeNo) => visibleStoreNos.has(storeNo)),
        ...otherStoreNos.filter((storeNo) => !visibleStoreNos.has(storeNo))
    ];
    await runLivePrefetchTasks(orderedStoreNos, prefetchLiveStore);
}

function scheduleLiveIdleTask(task) {
    const run = () => {
        Promise.resolve().then(task).catch(() => {});
    };
    if (typeof window.requestIdleCallback === 'function') {
        window.requestIdleCallback(run, { timeout: 2000 });
    } else {
        window.setTimeout(run, 300);
    }
}

function hydrateLiveFiltersCache() {
    const cachedFilters = readLiveCache(LIVE_FILTERS_CACHE_KEY);
    if (!cachedFilters?.data) {
        renderStoreNameList();
        renderCategoryButtons([]);
        return false;
    }

    liveState.stores = normalizeStores(cachedFilters.data.stores);
    liveState.categories = Array.isArray(cachedFilters.data.categories) ? cachedFilters.data.categories : [];
    syncSelectedStoreNo();

    renderStoreNameList();
    renderStoreButtons();
    renderCategoryButtons(liveState.categories);
    return true;
}

async function loadLiveFilters() {
    const requestId = ++liveState.filtersRequestId;
    const response = await APIClient.get('/live/filters');

    if (requestId !== liveState.filtersRequestId) {
        return;
    }

    liveState.stores = normalizeStores(response?.stores);
    liveState.categories = Array.isArray(response?.categories) ? response.categories : [];
    syncSelectedStoreNo();

    writeLiveCache(LIVE_FILTERS_CACHE_KEY, {
        stores: liveState.stores,
        categories: liveState.categories
    });

    renderStoreNameList();
    renderStoreButtons();
    renderCategoryButtons(liveState.categories);
}

async function loadLiveEntries({ showLoading = false, appendOlder = false, syncToLatest = false, preserveScroll = false, replaceRows = false, useCache = false } = {}) {
    const loadingElement = document.getElementById('live-loading');
    const errorElement = document.getElementById('live-error');
    const emptyElement = document.getElementById('live-empty');
    const listElement = document.getElementById('live-entry-list');
    const requestId = ++liveState.entriesRequestId;
    const scrollAnchor = appendOlder ? createLiveScrollAnchor() : null;
    const storeNo = liveState.selectedStoreNo;
    const categoryKey = liveState.selectedCategoryKey;

    hideElement(errorElement);

    // 미리 받아둔 목록이 있으면 로딩 없이 바로 그리고, 오래된 데이터면 조용히 갱신한다.
    const cached = useCache && !appendOlder ? readLivePrefetch(`entries:${storeNo}:${categoryKey}`) : null;
    if (cached) {
        updateLiveEntriesState(cached.data, { replaceRows: true });
        liveState.hasCachedEntries = true;
        applyLiveEntriesResponse();
        hideElement(loadingElement);
        if (syncToLatest && shouldSyncLatestCardViewport()) {
            scrollLiveToLatest({ behavior: 'auto' });
            liveState.hasAlignedInitialViewport = true;
        }
        if (isLivePrefetchFresh(cached)) return;

        showLoading = false;
        syncToLatest = false;
        preserveScroll = true;
        replaceRows = true;
    }

    const preservedScrollY = preserveScroll ? window.scrollY : null;

    if (showLoading) {
        hideElement(emptyElement);
        showElement(loadingElement);
    } else {
        hideElement(loadingElement);
    }

    try {
        const response = appendOlder
            ? await APIClient.get('/live/entries', buildLiveEntriesQuery({ appendOlder }))
            : await fetchLiveStoreEntries(storeNo, categoryKey);

        if (requestId !== liveState.entriesRequestId) {
            return;
        }

        updateLiveEntriesState(response, { appendOlder, replaceRows });
        liveState.hasCachedEntries = true;
        applyLiveEntriesResponse();
        if (appendOlder) {
            restoreLiveScrollAnchor(scrollAnchor);
        } else if (preservedScrollY !== null) {
            window.requestAnimationFrame(() => {
                window.scrollTo({ top: preservedScrollY, behavior: 'auto' });
            });
        } else if (syncToLatest && shouldSyncLatestCardViewport()) {
            const isInitialViewportSync = !liveState.hasAlignedInitialViewport;
            scrollLiveToLatest({
                behavior: isInitialViewportSync ? 'auto' : 'smooth'
            });
            liveState.hasAlignedInitialViewport = true;
        }
    } catch (error) {
        if (requestId !== liveState.entriesRequestId) {
            return;
        }

        if (!listElement?.children.length) {
            renderLiveEntries([], null);
            showLiveError(error.message || 'LIVE 데이터를 불러오지 못했습니다.');
        }

        console.error('LIVE entries load error:', error);
        throw error;
    } finally {
        if (appendOlder) {
            liveState.isLoadingOlder = false;
        }
        hideElement(loadingElement);
    }
}

function applyLiveEntriesResponse() {
    renderLiveSummary({
        totalCount: liveState.totalCount
    });
    renderSearchFilteredLiveEntries();
    syncLiveLatestCardNotificationState();
    updateLiveScrollBottomButton();

    const visibleRows = liveState.searchTerm
        ? liveState.rows.filter((row) => isLiveRowSearchMatch(row, liveState.searchTerm))
        : liveState.rows;
    const hasRows = Array.isArray(visibleRows) && visibleRows.length > 0;
    const shouldShowSummaryCard = ['entry', 'attendance'].includes(liveState.selectedCategoryKey);
    const emptyElement = document.getElementById('live-empty');

    if (hasRows || (shouldShowSummaryCard && !liveState.searchTerm)) {
        hideElement(emptyElement);
    } else {
        showElement(emptyElement);
    }
}


async function ensureLiveAdsLoadedForSelectedStore() {
    const storeNo = Number.parseInt(liveState.selectedStoreNo, 10);
    if (!Number.isInteger(storeNo) || storeNo <= 0) {
        if (liveState.adsLoadedStoreNo !== null) {
            liveState.adsLoadedStoreNo = null;
            liveState.ads = [];
            renderLiveAds([]);
        }
        return;
    }

    if (liveState.adsLoadedStoreNo === storeNo) {
        return;
    }

    await loadLiveAds();
}

async function loadLiveAds() {
    const requestId = ++liveState.adsRequestId;
    const storeNo = Number.parseInt(liveState.selectedStoreNo, 10);

    if (!Number.isInteger(storeNo) || storeNo <= 0) {
        liveState.adsLoadedStoreNo = null;
        liveState.ads = [];
        renderLiveAds([]);
        return;
    }

    const cached = readLivePrefetch(`ads:${storeNo}`);
    if (cached) {
        liveState.ads = cached.data;
        liveState.adsLoadedStoreNo = storeNo;
        renderLiveAds(liveState.ads);
        if (isLivePrefetchFresh(cached)) return;
    }

    try {
        const ads = await fetchLiveStoreAds(storeNo);
        if (requestId !== liveState.adsRequestId) return;
        // 미리 그린 광고와 같으면 캐러셀을 다시 그리지 않는다.
        if (cached && JSON.stringify(cached.data) === JSON.stringify(ads)) return;
        liveState.ads = ads;
        liveState.adsLoadedStoreNo = storeNo;
        renderLiveAds(liveState.ads);
    } catch (error) {
        if (cached) return;
        if (requestId !== liveState.adsRequestId) return;
        liveState.ads = [];
        renderLiveAds([]);
        console.error('LIVE ads load error:', error);
    }
}

function renderLiveAds(ads = []) {
    const container = document.getElementById('live-ads-container');
    if (!container) return;

    clearLiveAdsAutoPlay();

    if (!Array.isArray(ads) || !ads.length) {
        document.body?.classList.remove('live-has-ads');
        container.classList.add('hidden');
        container.innerHTML = '';
        return;
    }

    document.body?.classList.add('live-has-ads');
    container.classList.remove('hidden');
    primeLiveAdsNetworkHints(ads);
    const bannerItems = ads.map((ad, index) => {
        const imageUrl = sanitizeHTML(ad.imageUrl || '');
        const title = sanitizeHTML(ad.title || 'LIVE 광고');
        const normalizedLinkUrl = normalizeExternalUrl(ad.linkUrl);
        const linkUrl = sanitizeHTML(normalizedLinkUrl);
        const linkTargetAttrs = isInternalPath(normalizedLinkUrl) ? '' : ' target="_blank" rel="noopener noreferrer"';
        const fetchPriority = index === 0 ? 'high' : 'low';
        return `
            <a class="live-ad-banner" href="${linkUrl}"${linkTargetAttrs} draggable="false" role="group" aria-roledescription="slide" aria-label="${index + 1} / ${ads.length}: ${title}">
                <img class="live-ad-banner__image" src="${imageUrl}" alt="${title}" loading="${index === 0 ? 'eager' : 'lazy'}" fetchpriority="${fetchPriority}" decoding="async" draggable="false">
            </a>
        `;
    }).join('');

    container.innerHTML = `
        <div class="live-ads__viewport" tabindex="0" role="region" aria-roledescription="carousel" aria-label="LIVE 광고 목록">
            <div class="live-ads__track" role="list">
                ${bannerItems}
            </div>
        </div>
        <p class="live-ads__indicator" aria-live="polite">1/${ads.length}</p>
    `;

    bindLiveAdsCarousel(container, ads.length);
}

function primeLiveAdsNetworkHints(ads = []) {
    if (!Array.isArray(ads) || !ads.length) return;

    const firstImageUrl = `${ads[0]?.imageUrl || ''}`.trim();
    if (!firstImageUrl) return;

    try {
        const firstImageOrigin = new URL(firstImageUrl).origin;
        const preconnectSelector = `link[data-live-ads-preconnect="${firstImageOrigin}"]`;
        if (!document.head.querySelector(preconnectSelector)) {
            const preconnectLink = document.createElement('link');
            preconnectLink.rel = 'preconnect';
            preconnectLink.href = firstImageOrigin;
            preconnectLink.crossOrigin = 'anonymous';
            preconnectLink.dataset.liveAdsPreconnect = firstImageOrigin;
            document.head.appendChild(preconnectLink);
        }
    } catch (error) {
        console.warn('LIVE ads preconnect skipped:', error);
    }

    const preloadSelector = 'link[data-live-ads-preload="hero"]';
    const existingPreload = document.head.querySelector(preloadSelector);
    if (existingPreload?.href === firstImageUrl) return;
    if (existingPreload) {
        existingPreload.remove();
    }

    const preloadLink = document.createElement('link');
    preloadLink.rel = 'preload';
    preloadLink.as = 'image';
    preloadLink.href = firstImageUrl;
    preloadLink.fetchPriority = 'high';
    preloadLink.dataset.liveAdsPreload = 'hero';
    document.head.appendChild(preloadLink);
}

function clearLiveAdsAutoPlay() {
    if (!liveState.adAutoPlayTimerId) return;
    window.clearInterval(liveState.adAutoPlayTimerId);
    liveState.adAutoPlayTimerId = null;
}

function bindLiveAdsCarousel(container, totalCount) {
    const viewport = container.querySelector('.live-ads__viewport');
    const indicator = container.querySelector('.live-ads__indicator');
    if (!viewport || !indicator) return;
    const wheelStepThresholdPx = {
        horizontal: 12,
        vertical: 40
    };
    let isPointerDragging = false;
    let pointerDragStartX = 0;
    let pointerDragStartScrollLeft = 0;
    let pointerDragStartIndex = 0;
    let didPointerMove = false;
    let pointerDragStartAt = 0;
    let wheelDeltaAccumulator = 0;
    let wheelResetTimerId = null;
    // 한 번의 휠/트랙패드 제스처에서는 한 칸만 넘깁니다(관성 스크롤로 여러 칸 튀는 현상 방지).
    let isWheelStepLocked = false;
    let settleTimerId = null;
    let indicatorFrameId = null;
    let lastTargetIndex = null;

    const getCurrentIndex = () => {
        const pageWidth = viewport.clientWidth || 1;
        return Math.min(totalCount - 1, Math.max(0, Math.round(viewport.scrollLeft / pageWidth)));
    };

    const updateIndicator = () => {
        const activeIndex = getCurrentIndex();
        indicator.textContent = `${activeIndex + 1}/${totalCount}`;
        indicator.classList.remove('hidden');
    };

    const scheduleIndicatorUpdate = () => {
        if (indicatorFrameId) return;
        indicatorFrameId = window.requestAnimationFrame(() => {
            indicatorFrameId = null;
            updateIndicator();
        });
    };

    // 프로그램 이동(smooth scroll) 중에는 scroll-snap을 꺼 둡니다.
    // snap이 켜진 채로 이동하면 브라우저 snap 보정과 smooth 애니메이션이 서로 당겨 버벅입니다.
    const finishSettling = () => {
        if (settleTimerId) {
            window.clearTimeout(settleTimerId);
            settleTimerId = null;
        }
        viewport.classList.remove('is-settling');
    };

    const moveToIndex = (nextIndex) => {
        const pageWidth = viewport.clientWidth;
        if (!pageWidth) return;
        const clampedIndex = Math.min(totalCount - 1, Math.max(0, nextIndex));
        const targetLeft = clampedIndex * pageWidth;
        lastTargetIndex = clampedIndex;
        if (Math.abs(viewport.scrollLeft - targetLeft) < 1) {
            finishSettling();
            scheduleIndicatorUpdate();
            return;
        }
        viewport.classList.add('is-settling');
        if (settleTimerId) window.clearTimeout(settleTimerId);
        // scrollend 미지원 브라우저(Safari 등)를 위한 안전장치
        settleTimerId = window.setTimeout(finishSettling, 900);
        viewport.scrollTo({
            left: targetLeft,
            behavior: 'smooth'
        });
        scheduleIndicatorUpdate();
    };

    const moveByStep = (step) => {
        // 이동 애니메이션 도중이면 화면 중간 위치가 아니라 이미 향하던 칸을 기준으로 계산합니다.
        const current = viewport.classList.contains('is-settling') && lastTargetIndex !== null
            ? lastTargetIndex
            : getCurrentIndex();
        const next = (current + step + totalCount) % totalCount;
        moveToIndex(next);
    };

    viewport.addEventListener('scroll', scheduleIndicatorUpdate, { passive: true });
    viewport.addEventListener('scrollend', () => {
        if (!isPointerDragging) finishSettling();
        scheduleIndicatorUpdate();
    });

    updateIndicator();

    if (totalCount <= 1) {
        return;
    }

    const handlePointerDragStart = (event) => {
        // 터치/펜은 브라우저 기본 스크롤과 scroll-snap에 맡깁니다.
        // JS 드래그를 같이 걸면 pointercancel 시점에 smooth 이동이 손가락 스크롤과 충돌해 버벅입니다.
        if (event.pointerType !== 'mouse' || event.button !== 0) return;
        event.preventDefault();
        finishSettling();
        isPointerDragging = true;
        didPointerMove = false;
        pointerDragStartX = event.clientX;
        pointerDragStartScrollLeft = viewport.scrollLeft;
        pointerDragStartIndex = getCurrentIndex();
        pointerDragStartAt = event.timeStamp;
        viewport.classList.add('is-dragging');
        viewport.setPointerCapture(event.pointerId);
    };

    const handlePointerDragMove = (event) => {
        if (!isPointerDragging) return;
        const deltaX = event.clientX - pointerDragStartX;
        if (!didPointerMove && Math.abs(deltaX) > 4) {
            didPointerMove = true;
        }
        viewport.scrollLeft = pointerDragStartScrollLeft - deltaX;
    };

    const handlePointerDragEnd = (event) => {
        if (!isPointerDragging) return;
        isPointerDragging = false;
        viewport.classList.remove('is-dragging');
        if (viewport.hasPointerCapture(event.pointerId)) {
            viewport.releasePointerCapture(event.pointerId);
        }

        const pageWidth = viewport.clientWidth || 1;
        const scrollDelta = viewport.scrollLeft - pointerDragStartScrollLeft;
        const dragDistance = Math.abs(scrollDelta);
        const direction = scrollDelta > 0 ? 1 : (scrollDelta < 0 ? -1 : 0);
        const dragThreshold = pageWidth * 0.18;
        const elapsedMs = Math.max(1, event.timeStamp - pointerDragStartAt);
        const velocityPxPerMs = dragDistance / elapsedMs;
        const velocityThreshold = 0.45;

        if (direction !== 0 && (dragDistance >= dragThreshold || velocityPxPerMs >= velocityThreshold)) {
            moveToIndex(pointerDragStartIndex + direction);
            return;
        }

        moveToIndex(pointerDragStartIndex);
    };

    const restartAutoPlay = () => {
        clearLiveAdsAutoPlay();
        liveState.adAutoPlayTimerId = window.setInterval(() => {
            if (document.hidden) return;
            moveByStep(1);
        }, LIVE_AD_AUTOPLAY_INTERVAL_MS);
    };

    const handleWheelStep = (event) => {
        const isHorizontalIntent = Math.abs(event.deltaX) >= Math.abs(event.deltaY);
        const dominantDelta = isHorizontalIntent ? event.deltaX : event.deltaY;
        const threshold = isHorizontalIntent ? wheelStepThresholdPx.horizontal : wheelStepThresholdPx.vertical;
        if (Math.abs(dominantDelta) < 1) return;

        event.preventDefault();
        clearLiveAdsAutoPlay();
        wheelDeltaAccumulator += dominantDelta;

        if (wheelResetTimerId) {
            window.clearTimeout(wheelResetTimerId);
        }

        wheelResetTimerId = window.setTimeout(() => {
            wheelDeltaAccumulator = 0;
            isWheelStepLocked = false;
            restartAutoPlay();
        }, 180);

        if (isWheelStepLocked || Math.abs(wheelDeltaAccumulator) < threshold) {
            return;
        }

        const direction = wheelDeltaAccumulator > 0 ? 1 : -1;
        wheelDeltaAccumulator = 0;
        isWheelStepLocked = true;
        moveByStep(direction);
    };

    viewport.addEventListener('pointerdown', (event) => {
        clearLiveAdsAutoPlay();
        handlePointerDragStart(event);
    });
    viewport.addEventListener('pointermove', handlePointerDragMove);
    viewport.addEventListener('pointerup', (event) => {
        handlePointerDragEnd(event);
        restartAutoPlay();
    });
    viewport.addEventListener('pointercancel', (event) => {
        handlePointerDragEnd(event);
        restartAutoPlay();
    });
    viewport.addEventListener('pointerleave', (event) => {
        if (!isPointerDragging) return;
        handlePointerDragEnd(event);
        restartAutoPlay();
    });
    viewport.addEventListener('mouseenter', clearLiveAdsAutoPlay);
    viewport.addEventListener('mouseleave', restartAutoPlay);
    viewport.addEventListener('focusin', clearLiveAdsAutoPlay);
    viewport.addEventListener('focusout', restartAutoPlay);
    viewport.addEventListener('wheel', handleWheelStep, { passive: false });
    viewport.addEventListener('click', (event) => {
        if (!didPointerMove) return;
        event.preventDefault();
        event.stopPropagation();
        didPointerMove = false;
    }, true);
    updateIndicator();
    restartAutoPlay();
}

function isValidExternalUrl(url) {
    try {
        const parsed = new URL(url);
        return parsed.protocol === 'http:' || parsed.protocol === 'https:';
    } catch (error) {
        return false;
    }
}

function isInternalPath(url) {
    const target = String(url || '').trim();
    return target.startsWith('/') && !target.startsWith('//');
}

function normalizeExternalUrl(url) {
    const target = String(url || '').trim();
    return isValidExternalUrl(target) || isInternalPath(target) ? target : '#';
}

function normalizeStores(stores) {
    return (Array.isArray(stores) ? stores : [])
        .map((store) => ({
            storeNo: Number.parseInt(store?.storeNo, 10),
            storeName: String(store?.storeName || '').trim(),
            storeAddress: String(store?.storeAddress || '').trim(),
            storeEmoji: String(store?.storeEmoji || '').trim(),
            location: String(store?.location || '').trim(),
            industryCode: String(store?.industryCode || '').trim()
        }))
        .filter((store) => Number.isInteger(store.storeNo) && store.storeName)
        .sort((a, b) => a.storeNo - b.storeNo);
}

function getSelectedStore() {
    return liveState.stores.find((store) => store.storeNo === liveState.selectedStoreNo) || null;
}

function getSelectedStoreName() {
    return getSelectedStore()?.storeName || '전체';
}

// 업종 버튼 노출 순서. 목록에 없는 업종은 매장 번호 순으로 뒤에 붙는다.
const LIVE_INDUSTRY_ORDER = ['하이퍼블릭', '가라오케', '쩜오'];
const LIVE_STORE_GROUP_FALLBACK_LABEL = '기타';

function getLiveLocations() {
    return [...new Set(liveState.stores.map((store) => store.location))];
}

function getLiveIndustryCodes(location = liveState.selectedLocation) {
    const industryCodes = [...new Set(
        liveState.stores
            .filter((store) => store.location === location)
            .map((store) => store.industryCode)
    )];
    const getOrder = (code) => {
        const index = LIVE_INDUSTRY_ORDER.indexOf(code);
        return index === -1 ? LIVE_INDUSTRY_ORDER.length : index;
    };

    return industryCodes
        .map((code, index) => ({ code, index }))
        .sort((a, b) => (getOrder(a.code) - getOrder(b.code)) || (a.index - b.index))
        .map(({ code }) => code);
}

function getVisibleLiveStores() {
    return liveState.stores.filter((store) => (
        store.location === liveState.selectedLocation
        && store.industryCode === liveState.selectedIndustryCode
    ));
}

function formatLiveStoreGroupLabel(value) {
    return String(value || '').trim() || LIVE_STORE_GROUP_FALLBACK_LABEL;
}

async function selectLiveStore(storeNo) {
    liveState.selectedStoreNo = Number.isInteger(storeNo) ? storeNo : null;
    renderStoreButtons();

    const storeFilter = document.getElementById('live-store-filter');
    if (storeFilter) {
        storeFilter.scrollLeft = 0;
        syncScrollableFilterState(storeFilter);
    }

    resetLiveEntriesState();
    // 광고는 목록 표시를 막지 않도록 기다리지 않는다.
    loadLiveAds();
    await loadLiveCategoryAvailability();
    await loadLiveEntries({ showLoading: true, syncToLatest: true, useCache: true });
    scheduleLiveIdleTask(() => prefetchLiveStoreCategories(liveState.selectedStoreNo));
}

function renderLocationButtons() {
    const locationFilter = document.getElementById('live-location-filter');
    if (!locationFilter) return;

    locationFilter.innerHTML = getLiveLocations().map((location) => {
        const isActive = liveState.selectedLocation === location;
        return `
            <button
                type="button"
                class="live-location-tabs__button ${isActive ? 'is-active' : ''}"
                data-location-option="${sanitizeHTML(location).replace(/"/g, '&quot;')}"
                aria-pressed="${isActive}"
            >${sanitizeHTML(formatLiveStoreGroupLabel(location))}</button>
        `;
    }).join('');
}

function renderIndustryButtons() {
    const industryFilter = document.getElementById('live-industry-filter');
    if (!industryFilter) return;

    industryFilter.innerHTML = getLiveIndustryCodes().map((industryCode) => {
        const isActive = liveState.selectedIndustryCode === industryCode;
        return `
            <button
                type="button"
                class="live-industry-tabs__button ${isActive ? 'is-active' : ''}"
                data-industry-option="${sanitizeHTML(industryCode).replace(/"/g, '&quot;')}"
                aria-pressed="${isActive}"
            >${sanitizeHTML(formatLiveStoreGroupLabel(industryCode))}</button>
        `;
    }).join('');
    syncScrollableFilterState(industryFilter);
}

function renderStoreButtons() {
    renderLocationButtons();
    renderIndustryButtons();

    const storeFilter = document.getElementById('live-store-filter');
    if (!storeFilter) return;

    const visibleStores = getVisibleLiveStores();
    storeFilter.innerHTML = visibleStores.length
        ? visibleStores.map((store) => `
            <button
                type="button"
                class="live-store-chip ${liveState.selectedStoreNo === store.storeNo ? 'is-active' : ''}"
                data-store-option="${store.storeNo}"
                aria-pressed="${liveState.selectedStoreNo === store.storeNo}"
            >
                ${sanitizeHTML(store.storeName)}
            </button>
        `).join('')
        : '<span class="live-store-filter__empty">등록된 매장이 없습니다.</span>';
    syncScrollableFilterState(storeFilter);
    renderLiveFilterSummary();
    updateLiveScrollMessageStoreName();
}

function renderLiveFilterSummary() {
    const summaryPath = document.getElementById('live-filter-summary-path');
    if (!summaryPath) return;

    const selectedStore = getSelectedStore();
    const groupLabels = [liveState.selectedLocation, liveState.selectedIndustryCode]
        .filter((value) => value !== null && value !== undefined)
        .map((value) => sanitizeHTML(formatLiveStoreGroupLabel(value)));
    const storeLabel = selectedStore ? `<strong>${sanitizeHTML(selectedStore.storeName)}</strong>` : '';

    summaryPath.innerHTML = [...groupLabels, storeLabel].filter(Boolean).join(' · ') || '매장 선택';
}

// 상단 필터는 '지역 · 업종 · 매장' 요약 버튼 하나로 보여주고, 누르면 선택 영역이 아래로 펼쳐진다.
// 펼친 영역은 요약 버튼을 다시 누르거나, 영역 바깥(카테고리 탭 포함)을 누를 때 닫힌다. 매장을 골라도 닫히지 않는다.
function bindLiveFilterDropdown() {
    const selectors = document.getElementById('live-filter-selectors');
    const summaryButton = document.getElementById('live-filter-summary');
    if (!selectors || !summaryButton) return;

    summaryButton.addEventListener('click', () => {
        if (liveState.isFilterDropdownOpen) {
            closeLiveFilterDropdown();
            return;
        }
        openLiveFilterDropdown();
    });

    // 지역/업종 버튼은 클릭 처리 중 다시 그려져 DOM에서 빠지므로 contains() 대신
    // 클릭 시점의 이벤트 경로로 펼침 영역 안쪽 클릭인지 판단한다.
    document.addEventListener('click', (event) => {
        if (!liveState.isFilterDropdownOpen) return;
        const path = event.composedPath();
        if (path.includes(selectors) || path.includes(summaryButton)) return;
        closeLiveFilterDropdown();
    });
}

function openLiveFilterDropdown() {
    const panel = document.getElementById('live-filter-panel');
    if (!panel) return;

    liveState.isFilterDropdownOpen = true;
    panel.classList.add('is-dropdown-open');
    document.getElementById('live-filter-summary')?.setAttribute('aria-expanded', 'true');
    syncScrollableFilterState(document.getElementById('live-industry-filter'));
    syncScrollableFilterState(document.getElementById('live-store-filter'));
}

function closeLiveFilterDropdown() {
    if (!liveState.isFilterDropdownOpen) return;

    liveState.isFilterDropdownOpen = false;
    document.getElementById('live-filter-panel')?.classList.remove('is-dropdown-open');
    document.getElementById('live-filter-summary')?.setAttribute('aria-expanded', 'false');
}

function syncSelectedStoreNo() {
    if (!Array.isArray(liveState.stores) || !liveState.stores.length) {
        liveState.selectedStoreNo = null;
        liveState.selectedLocation = null;
        liveState.selectedIndustryCode = null;
        return;
    }

    // 선택된 매장이 유효하면 지역/업종은 그 매장을 따라간다.
    const selectedStore = getSelectedStore();
    if (selectedStore) {
        liveState.selectedLocation = selectedStore.location;
        liveState.selectedIndustryCode = selectedStore.industryCode;
        return;
    }

    const locations = getLiveLocations();
    if (!locations.includes(liveState.selectedLocation)) {
        liveState.selectedLocation = locations[0];
    }

    const industryCodes = getLiveIndustryCodes();
    if (!industryCodes.includes(liveState.selectedIndustryCode)) {
        liveState.selectedIndustryCode = industryCodes[0];
    }

    liveState.selectedStoreNo = getVisibleLiveStores()[0]?.storeNo ?? null;
}

function renderStoreNameList() {
    const storeNameList = document.getElementById('live-store-name-list');
    if (!storeNameList) return;

    if (!Array.isArray(liveState.stores) || !liveState.stores.length) {
        storeNameList.innerHTML = '<p class="live-store-name-list__empty">등록된 매장명이 없습니다.</p>';
        return;
    }

    storeNameList.innerHTML = liveState.stores.map((store) => `
        <span class="live-store-name-list__item">${sanitizeHTML(store.storeName)}</span>
    `).join('');
}

function renderCategoryButtons(categories) {
    const categoryFilter = document.getElementById('live-category-filter');
    if (!categoryFilter) return;

    const availableCategoryKeys = getAvailableLiveCategoryKeys();
    categoryFilter.classList.toggle('hidden', !availableCategoryKeys.length);
    const normalizedCategories = Object.values(LIVE_CATEGORIES).filter((baseCategory) => availableCategoryKeys.includes(baseCategory.key)).map((baseCategory) => {
        const matched = Array.isArray(categories)
            ? categories.find((item) => item?.key === baseCategory.key)
            : null;
        return {
            ...baseCategory,
            totalCount: Number(matched?.totalCount || 0)
        };
    });
    const selectedHasAccess = Boolean(liveState.accessRules?.access?.[liveState.selectedCategoryKey] ?? true);
    if (!selectedHasAccess && !['entry', 'attendance', 'chojoong', 'waiting'].includes(liveState.selectedCategoryKey)) {
        liveState.selectedCategoryKey = 'choice';
    }

    categoryFilter.innerHTML = normalizedCategories.map((category) => {
        const hasAccess = Boolean(liveState.accessRules?.access?.[category.key] ?? true);
        const deniedReason = getLiveCategoryDeniedReason(category.key);
        const isActive = liveState.selectedCategoryKey === category.key;
        return `<button type="button" class="live-category-tabs__button ${isActive ? 'is-active' : ''}" data-category-option="${category.key}" data-locked="${hasAccess ? 'false' : 'true'}" aria-disabled="${hasAccess ? 'false' : 'true'}" aria-pressed="${isActive}" ${!hasAccess && deniedReason ? `data-denied-reason="${sanitizeHTML(deniedReason)}"` : ''}>${sanitizeHTML(category.label)}</button>`;
    }).join('');
}

function getLiveCategoryDeniedReason(categoryKey) {
    const level = Number(liveState.accessRules?.level || 0);
    const isInactiveBusinessMember = Boolean(liveState.accessRules?.isBusinessMember)
        && !Boolean(liveState.accessRules?.hasActiveBusinessAd)
        && Number(liveState.accessRules?.advertiserLevel || 0) < 4;

    if (isInactiveBusinessMember && ['chojoong', 'waiting', 'entry', 'attendance'].includes(categoryKey)) {
        return '광고자 계정은 광고가 활성화되어 있으면 초중/룸웨이팅/엔트리를 제한 없이 열람할 수 있습니다.\n\n광고가 비활성화된 경우 기본 초이스톡만 볼 수 있으며, 광고등급이 골드 이상이면 광고 비활성 상태에서도 모두 열람할 수 있습니다.';
    }

    if (categoryKey === 'chojoong' || categoryKey === 'waiting') {
        if (level >= 3) return '';
        return '초중/룸웨이팅은 {{LIVE_LEVEL_BADGE:3}} 미만 계급의 경우 오늘 게시글 1개 또는 댓글 5개 작성 시 열람할 수 있습니다.\n\n{{LIVE_LEVEL_BADGE:3}} 계급이 되면 제한이 해제됩니다.';
    }

    if (categoryKey === 'entry') {
        if (level >= 4) return '';
        if (level < 3) {
            return `엔트리는 {{LIVE_LEVEL_BADGE:3}} 계급부터 열람할 수 있습니다.`;
        }
        return `엔트리는 {{LIVE_LEVEL_BADGE:4}} 미만 계급의 경우 오늘 게시글 1개 또는 댓글 5개 작성 시 열람할 수 있습니다.\n\n{{LIVE_LEVEL_BADGE:4}} 계급이 되면 제한이 해제됩니다.`;
    }

    if (categoryKey === 'attendance') {
        if (level >= 5) return '';
        if (level < 4) {
            return '출근자 정보는 {{LIVE_LEVEL_BADGE:4}} 계급부터 열람할 수 있습니다.';
        }
        return '출근자 정보는 {{LIVE_LEVEL_BADGE:5}} 미만 계급의 경우 오늘 게시글 1개 또는 댓글 5개 작성 시 열람할 수 있습니다.\n\n{{LIVE_LEVEL_BADGE:5}} 계급이 되면 제한이 해제됩니다.';
    }

    return '';
}

function renderLiveLevelBadgeToken(level) {
    const badgeLevel = Number(level || 0);
    const altText = LIVE_LEVEL_BADGE_ALT_TEXT[badgeLevel];
    if (!altText) return '';

    return `<img class="live-access-condition-box__level-badge" src="/src/assets/lv-badges/lv${badgeLevel}.png" alt="${sanitizeHTML(altText)}" loading="lazy">`;
}

function renderLiveAccessConditionMessage(message) {
    const rawMessage = String(message || '');
    if (!rawMessage) return '';

    let lastIndex = 0;
    const fragments = [];

    rawMessage.replace(LIVE_LEVEL_BADGE_TOKEN_PATTERN, (match, level, offset) => {
        fragments.push(sanitizeHTML(rawMessage.slice(lastIndex, offset)).replace(/\n/g, '<br>'));
        fragments.push(renderLiveLevelBadgeToken(level));
        lastIndex = offset + match.length;
        return match;
    });

    fragments.push(sanitizeHTML(rawMessage.slice(lastIndex)).replace(/\n/g, '<br>'));
    return fragments.join('');
}

function showLiveAccessConditionMessage(message) {
    const isAuthenticated = Auth.isAuthenticated();
    const normalizedMessage = isAuthenticated
        ? String(message || '').trim()
        : '로그인 후 이용 가능합니다.';
    if (!normalizedMessage) return;

    const existing = document.querySelector('.live-access-condition-box');
    if (typeof existing?.__cleanupLiveAccessConditionBox === 'function') {
        existing.__cleanupLiveAccessConditionBox();
    }
    existing?.remove();

    const actionsHtml = isAuthenticated
        ? `
            <a class="live-access-condition-box__link" href="/community">커뮤니티 바로가기</a>
            <a class="live-access-condition-box__link" href="/my-page/points">회원등급 바로가기</a>
        `
        : `
            <a class="live-access-condition-box__link" href="/login">로그인 바로가기</a>
        `;

    const box = document.createElement('div');
    box.className = 'live-access-condition-box';
    box.innerHTML = `
        <button type="button" class="live-access-condition-box__close" aria-label="안내창 닫기">×</button>
        <p class="live-access-condition-box__message">${renderLiveAccessConditionMessage(normalizedMessage)}</p>
        <div class="live-access-condition-box__actions">${actionsHtml}</div>
    `;
    document.body.appendChild(box);

    let isClosing = false;
    let closeTimerId = null;
    let outsideClickTimerId = null;
    let removeAfterAnimationTimerId = null;

    const handleDocumentClick = (event) => {
        if (!box.contains(event.target)) {
            closeBox();
        }
    };

    const cleanup = () => {
        if (closeTimerId) {
            window.clearTimeout(closeTimerId);
            closeTimerId = null;
        }
        if (outsideClickTimerId) {
            window.clearTimeout(outsideClickTimerId);
            outsideClickTimerId = null;
        }
        if (removeAfterAnimationTimerId) {
            window.clearTimeout(removeAfterAnimationTimerId);
            removeAfterAnimationTimerId = null;
        }
        document.removeEventListener('click', handleDocumentClick);
    };

    box.__cleanupLiveAccessConditionBox = cleanup;

    const closeBox = () => {
        if (isClosing) return;
        isClosing = true;
        cleanup();
        box.classList.remove('is-visible');
        box.classList.add('is-closing');
        removeAfterAnimationTimerId = window.setTimeout(() => {
            box.remove();
        }, 240);
    };

    window.setTimeout(() => {
        box.classList.add('is-visible');
    }, 10);

    outsideClickTimerId = window.setTimeout(() => {
        document.addEventListener('click', handleDocumentClick);
    }, 0);

    closeTimerId = window.setTimeout(() => {
        closeBox();
    }, 5000);

    box.querySelector('.live-access-condition-box__close')?.addEventListener('click', () => {
        closeBox();
    });
}

function renderLiveSummary(response = null) {
    const selectedStore = document.getElementById('live-selected-store');
    const selectedCategory = document.getElementById('live-selected-category');
    const totalCount = document.getElementById('live-total-count');

    if (selectedStore) {
        selectedStore.textContent = response?.selectedStoreName || getSelectedStoreName();
    }

    if (selectedCategory) {
        selectedCategory.textContent = response?.selectedCategory?.label || LIVE_CATEGORIES[liveState.selectedCategoryKey]?.label || '초이스톡';
    }

    if (totalCount) {
        totalCount.textContent = String(response?.totalCount || 0);
    }
}

function shouldUseHistoryPagination(categoryKey = liveState.selectedCategoryKey) {
    return categoryKey === 'choice' || categoryKey === 'chojoong' || categoryKey === 'waiting';
}

function shouldSyncLatestCardViewport(categoryKey = liveState.selectedCategoryKey) {
    return Boolean(LIVE_CATEGORIES[categoryKey]) && categoryKey !== 'attendance';
}

function isChoiceLikeCategory(categoryKey = liveState.selectedCategoryKey) {
    return categoryKey === 'choice' || categoryKey === 'chojoong';
}

function isCategoryRestrictedView(categoryKey = liveState.selectedCategoryKey) {
    return !Boolean(liveState.accessRules?.access?.[categoryKey] ?? true);
}

function isEntryRestrictedView() {
    return ['entry', 'attendance'].includes(liveState.selectedCategoryKey)
        && isCategoryRestrictedView(liveState.selectedCategoryKey);
}

function getChoiceLikeMessageCandidates() {
    if (liveState.selectedCategoryKey === 'chojoong') {
        return ['chojoongMsg', 'chojoong_msg', 'message', 'msg', 'content'];
    }

    return ['choiceMsg', 'choice_msg', 'choice msg', 'message', 'msg', 'content'];
}

function syncLiveListLayout(listElement) {
    if (!listElement) return;

    const isHistoryTimeline = shouldUseHistoryPagination();
    const isAttendance = liveState.selectedCategoryKey === 'attendance';
    listElement.classList.toggle('live-entry-list--timeline', isHistoryTimeline);
    listElement.classList.toggle('live-entry-list--entry', liveState.selectedCategoryKey === 'entry');
    listElement.classList.toggle('live-entry-list--attendance', isAttendance);
    document.body.classList.toggle('live-attendance-scroll-locked', isAttendance);
    listElement.classList.toggle('live-entry-list--entry-blurred', isEntryRestrictedView());
    listElement.classList.toggle('live-entry-list--content-blurred', ['chojoong', 'waiting'].includes(liveState.selectedCategoryKey) && isCategoryRestrictedView(liveState.selectedCategoryKey));
}

function syncAttendanceCommentsViewport() {
    const section = document.querySelector('[data-attendance-comments]');
    if (!section || liveState.selectedCategoryKey !== 'attendance') return;

    const form = document.querySelector('[data-attendance-comment-form]');
    const availableHeight = window.innerHeight
        - Math.max(section.getBoundingClientRect().top, 0)
        - (form?.offsetHeight || 0);
    section.style.setProperty('--attendance-comments-height', `${Math.max(180, availableHeight)}px`);
}

function buildLiveEntriesQuery({
    appendOlder = false,
    limit = null,
    offset = null,
    storeNo = liveState.selectedStoreNo,
    categoryKey = liveState.selectedCategoryKey
} = {}) {
    if (categoryKey === 'attendance') {
        return {
            category: categoryKey,
            storeNo
        };
    }

    const query = {
        category: categoryKey,
        storeNo,
        limit: limit ?? (categoryKey === 'entry' ? LIVE_ENTRY_PAGE_SIZE : LIVE_HISTORY_PAGE_SIZE),
        offset: offset ?? (appendOlder && shouldUseHistoryPagination() ? liveState.nextOffset : 0)
    };

    return query;
}

function updateLiveEntriesState(response = {}, { appendOlder = false, replaceRows = false } = {}) {
    const responseRows = Array.isArray(response?.rows) ? response.rows : [];
    const mergedRows = shouldUseHistoryPagination()
        ? mergeLiveHistoryRows(replaceRows ? [] : liveState.rawRows, responseRows)
        : responseRows;

    liveState.rawRows = mergedRows;
    liveState.rows = shouldUseHistoryPagination()
        ? collapseDuplicateLiveHistoryRows(mergedRows)
        : mergedRows;
    liveState.totalCount = Number(response?.totalCount || mergedRows.length || 0);
    liveState.titleColumn = response?.titleColumn || null;
    liveState.nextOffset = shouldUseHistoryPagination()
        ? liveState.rawRows.length
        : Number(response?.nextOffset || 0);
    liveState.hasMoreHistory = Boolean(
        shouldUseHistoryPagination() &&
        (response?.hasMore || liveState.totalCount > liveState.rawRows.length)
    );

    if (!appendOlder && !shouldUseHistoryPagination()) {
        liveState.hasMoreHistory = false;
    }
}

function resetLiveEntriesState() {
    liveState.searchRequestId += 1;
    if (liveState.searchTimerId) {
        window.clearTimeout(liveState.searchTimerId);
        liveState.searchTimerId = null;
    }
    setLiveSearchLoading(false);
    liveState.searchMatchIndex = 0;
    liveState.searchNextOffset = 0;
    liveState.searchHasMore = false;
    liveState.searchCheckedCount = 0;
    syncLiveSearchMoreButton();
    liveState.rawRows = [];
    liveState.rows = [];
    liveState.totalCount = 0;
    liveState.titleColumn = null;
    liveState.hasMoreHistory = false;
    liveState.nextOffset = 0;
    liveState.isLoadingOlder = false;
    liveState.hasAlignedInitialViewport = false;
    liveState.lastSeenLatestSignature = '';
    liveState.pendingLatestSignature = '';
    liveState.pendingLatestStoreName = '';
    liveState.hasUnseenLatestCard = false;
}

function mergeLiveHistoryRows(previousRows = [], nextRows = []) {
    const mergedMap = new Map();

    [...previousRows, ...nextRows].forEach((row, index) => {
        const normalizedRow = row && typeof row === 'object' ? row : {};
        const signature = createLiveHistoryRowIdentitySignature(normalizedRow, index);
        const existingRow = mergedMap.get(signature);

        if (!existingRow || compareLiveRows(existingRow, normalizedRow) <= 0) {
            mergedMap.set(signature, normalizedRow);
        }
    });

    return Array.from(mergedMap.values())
        .sort(compareLiveRows);
}

function collapseDuplicateLiveHistoryRows(rows = []) {
    return rows.reduce((collapsedRows, row) => {
        const normalizedRow = row && typeof row === 'object' ? row : {};
        const nextSignature = createLiveHistoryContentSignature(normalizedRow);
        const previousRow = collapsedRows[collapsedRows.length - 1];
        const previousSignature = previousRow ? createLiveHistoryContentSignature(previousRow) : null;

        if (previousSignature === nextSignature) {
            collapsedRows[collapsedRows.length - 1] = normalizedRow;
            return collapsedRows;
        }

        collapsedRows.push(normalizedRow);
        return collapsedRows;
    }, []);
}

function createLiveHistoryRowIdentitySignature(row, index = 0) {
    const historyId = getRowValueByCandidates(row, ['id']);
    if (historyId !== null && historyId !== undefined && String(historyId).trim() !== '') {
        return `id:${String(historyId).trim()}`;
    }

    const dedupeKey = getRowValueByCandidates(row, ['dedupeKey', 'dedupe_key']);
    if (dedupeKey !== null && dedupeKey !== undefined && String(dedupeKey).trim() !== '') {
        return `dedupeKey:${String(dedupeKey).trim()}`;
    }

    return `${createLiveHistorySignature(row, index)}|${index}`;
}

function createLiveHistorySignature(row, index = 0) {
    const createdAt = getRowValueByCandidates(row, ['createdAt', 'created_at', 'updatedAt', 'updated_at', 'regDate', 'reg_date', 'date']);
    const storeNo = getRowValueByCandidates(row, ['storeNo', 'store_no', 'shopNo', 'shop_no', 'branchNo', 'branch_no']);
    const storeName = resolveChoiceStoreName(row);

    if (isChoiceLikeCategory()) {
        const choiceMessage = getRowValueByCandidates(row, getChoiceLikeMessageCandidates());
        return ['choice', storeNo, storeName, createdAt, choiceMessage].map(normalizeHistorySignaturePart).join('|');
    }

    if (liveState.selectedCategoryKey === 'waiting') {
        const roomInfo = getRoomStatus(row);
        const waitInfo = getWaitingStatus(row);
        const roomDetail = getRowValueByCandidates(row, ['roomDetail', 'room_detail', 'detail', 'details']);
        return ['waiting', storeNo, storeName, createdAt, roomInfo, waitInfo, stableSerializeValue(roomDetail)].map(normalizeHistorySignaturePart).join('|');
    }

    return ['row', storeNo, storeName, createdAt, stableSerializeValue(row), index].map(normalizeHistorySignaturePart).join('|');
}

function createLiveHistoryContentSignature(row) {
    const storeNo = getRowValueByCandidates(row, ['storeNo', 'store_no', 'shopNo', 'shop_no', 'branchNo', 'branch_no']);
    const storeName = resolveChoiceStoreName(row);

    if (isChoiceLikeCategory()) {
        const choiceMessage = getRowValueByCandidates(row, getChoiceLikeMessageCandidates());
        return ['choice', storeNo, storeName, choiceMessage].map(normalizeHistorySignaturePart).join('|');
    }

    if (liveState.selectedCategoryKey === 'waiting') {
        const roomInfo = getRoomStatus(row);
        const waitInfo = getWaitingStatus(row);
        const roomDetail = getRowValueByCandidates(row, ['roomDetail', 'room_detail', 'detail', 'details']);
        return ['waiting', storeNo, storeName, roomInfo, waitInfo, stableSerializeValue(roomDetail)].map(normalizeHistorySignaturePart).join('|');
    }

    return createLiveHistorySignature(row);
}

function normalizeHistorySignaturePart(value) {
    if (value === null || value === undefined) return '';
    return String(value).trim();
}

function stableSerializeValue(value) {
    if (value === null || value === undefined) return '';
    if (typeof value !== 'object') return String(value);

    if (Array.isArray(value)) {
        return `[${value.map((item) => stableSerializeValue(item)).join(',')}]`;
    }

    return `{${Object.keys(value).sort().map((key) => `${key}:${stableSerializeValue(value[key])}`).join(',')}}`;
}

function compareLiveRows(leftRow, rightRow) {
    const leftTime = getLiveRowSortTime(leftRow);
    const rightTime = getLiveRowSortTime(rightRow);

    if (leftTime !== rightTime) {
        return leftTime - rightTime;
    }

    return createLiveHistorySignature(leftRow).localeCompare(createLiveHistorySignature(rightRow), 'ko');
}

function getLiveRowSortTime(row) {
    const rawTimestamp = getLiveRowRawTimestamp(row);
    const timestamp = new Date(rawTimestamp).getTime();

    return Number.isFinite(timestamp) ? timestamp : Number.MAX_SAFE_INTEGER;
}

function renderLiveEntries(rows, titleColumn) {
    const listElement = document.getElementById('live-entry-list');
    const emptyElement = document.getElementById('live-empty');
    if (!listElement) return;

    syncLiveListLayout(listElement);

    if (!Array.isArray(rows) || !rows.length) {
        if (liveState.selectedCategoryKey === 'attendance') {
            listElement.innerHTML = createAttendanceList([], titleColumn, liveState.totalCount);
            hideElement(emptyElement);
            return;
        }

        if (liveState.selectedCategoryKey === 'entry') {
            listElement.innerHTML = createEntrySummaryLiveCard([], titleColumn);
            enhanceLiveAvatarImages(listElement);
            hideElement(emptyElement);
            return;
        }

        listElement.innerHTML = '';
        showElement(emptyElement);
        return;
    }

    hideElement(emptyElement);

    if (liveState.selectedCategoryKey === 'attendance') {
        listElement.innerHTML = createAttendanceList(rows, titleColumn, liveState.totalCount);
        return;
    }

    if (liveState.selectedCategoryKey === 'entry') {
        listElement.innerHTML = createEntrySummaryLiveCard(rows, titleColumn);
        enhanceLiveAvatarImages(listElement);
        return;
    }

    listElement.innerHTML = createLiveTimelineMarkup(rows, titleColumn);
    enhanceLiveAvatarImages(listElement);
}

function createAttendanceList(rows, titleColumn, totalCount = rows.length) {
    const hasAttendanceAccess = Boolean(liveState.accessRules?.access?.attendance);
    const searchPlaceholder = hasAttendanceAccess
        ? '한글 이름 두 글자를 입력해 주세요'
        : '열람 조건 충족 후 검색할 수 있습니다';

    return `
        <section class="attendance-list" aria-label="출근자 정보">
            <div class="attendance-list__search-wrap">
                <label class="sr-only" for="attendance-search">출근자 이름 검색</label>
                <input
                    type="search"
                    class="attendance-list__search"
                    id="attendance-search"
                    data-attendance-search
                    placeholder="${searchPlaceholder}"
                    autocomplete="off"
                    maxlength="2"
                    inputmode="text"
                    ${hasAttendanceAccess ? '' : 'disabled aria-disabled="true"'}
                >
            </div>
            <p class="attendance-list__summary">총 ${Number(totalCount) || 0}명의 정보가 있습니다.</p>
            <div data-attendance-results aria-live="polite">
                ${createAttendanceSearchResultsMarkup([], titleColumn, '')}
            </div>
        </section>
    `;
}

function renderAttendanceSearchResults(searchTerm, matchingRowsOverride = null) {
    const resultsElement = document.querySelector('#live-entry-list [data-attendance-results]');
    if (!resultsElement || liveState.selectedCategoryKey !== 'attendance') return;

    const normalizedSearchTerm = normalizeAttendanceSearchTerm(searchTerm);
    const canSearch = Boolean(liveState.accessRules?.access?.attendance)
        && (matchingRowsOverride ? normalizedSearchTerm.length > 0 : normalizedSearchTerm.length === 2);
    const matchingRows = canSearch
        ? sortRowsNewestFirst(matchingRowsOverride || liveState.rows.filter((row, index) => normalizeAttendanceSearchTerm(
            resolveEntryWorkerName(row, liveState.titleColumn, index)
        ).includes(normalizedSearchTerm)))
        : [];

    resultsElement.innerHTML = createAttendanceSearchResultsMarkup(
        matchingRows,
        liveState.titleColumn,
        canSearch ? normalizedSearchTerm : ''
    );

    window.requestAnimationFrame(syncAttendanceCommentsViewport);

    const firstResult = resultsElement.querySelector('[data-attendance-detail-toggle]');
    if (firstResult) selectAttendanceCommentTarget(firstResult);
}

function createAttendanceSearchResultsMarkup(rows, titleColumn, searchTerm) {
    if (!searchTerm) {
        return '<p class="attendance-list__guide">이름을 검색하면 출근자 정보가 표시됩니다.</p>';
    }

    if (!rows.length) {
        return '<p class="attendance-list__guide">검색한 이름과 일치하는 정보가 없습니다.</p>';
    }

    return `
        <header class="attendance-list__header">
            <span>이름</span>
            <span>마지막 출근날짜</span>
        </header>
        <ol class="attendance-list__items">
            ${rows.map((row, index) => createAttendanceListItem(row, titleColumn, index)).join('')}
        </ol>
        <section class="attendance-comments" data-attendance-comments aria-live="polite">
            <p class="attendance-comments__loading">코멘트를 불러오는 중...</p>
        </section>
        <form class="attendance-comment-form" data-attendance-comment-form>
            <label class="sr-only" for="attendance-comment-input">선택한 출근자에게 익명 코멘트 남기기</label>
            <textarea id="attendance-comment-input" name="content" rows="1" maxlength="500" placeholder="익명 코멘트를 입력하세요" autocomplete="off" aria-describedby="attendance-comment-policy" required></textarea>
            <button type="submit" aria-label="코멘트 등록">전송</button>
        </form>
        <p id="attendance-comment-policy" class="sr-only">성적인 평가, 연락처와 SNS 등 개인정보, 상세한 신체 정보는 입력할 수 없습니다.</p>
    `;
}

function normalizeAttendanceSearchTerm(value) {
    return String(value || '').slice(0, 2).toLocaleLowerCase('ko-KR');
}

function createAttendanceListItem(row, titleColumn, index) {
    const name = resolveEntryWorkerName(row, titleColumn, index);
    const lastAttendanceDate = formatAttendanceDate(getRowValueByCandidates(row, ['lastAttendanceAt']));

    return `
        <li class="attendance-list__item">
            <div class="attendance-list__row">
                <div
                    role="button"
                    tabindex="0"
                    class="attendance-list__name"
                    data-attendance-detail-toggle
                    data-store-no="${Number(liveState.selectedStoreNo) || 0}"
                    data-worker-name="${sanitizeHTML(name)}"
                    aria-pressed="false"
                >${sanitizeHTML(name)}</div>
                <time class="attendance-list__date">${sanitizeHTML(lastAttendanceDate)}</time>
            </div>
        </li>
    `;
}

async function selectAttendanceCommentTarget(button) {
    const attendanceList = button?.closest('.attendance-list');
    const section = attendanceList?.querySelector('[data-attendance-comments]');
    const form = attendanceList?.querySelector('[data-attendance-comment-form]');
    if (!section || !form) return;

    attendanceList.querySelectorAll('[data-attendance-detail-toggle]').forEach((item) => {
        const selected = item === button;
        item.setAttribute('aria-pressed', String(selected));
    });
    section.dataset.storeNo = button.dataset.storeNo || '';
    section.dataset.workerName = button.dataset.workerName || '';
    form.dataset.storeNo = button.dataset.storeNo || '';
    form.dataset.workerName = button.dataset.workerName || '';
    form.querySelector('textarea')?.setAttribute('placeholder', `${button.dataset.workerName || '선택한 이름'}에게 익명 코멘트 남기기`);
    await loadAttendanceComments(attendanceList);
}

async function loadAttendanceComments(container) {
    const section = container?.querySelector('[data-attendance-comments]');
    if (!section) return;
    const requestId = ++liveState.attendanceCommentRequestId;
    const storeNo = Number(section.dataset.storeNo);
    const workerName = section.dataset.workerName || '';
    section.innerHTML = '<p class="attendance-comments__loading">코멘트를 불러오는 중...</p>';
    try {
        const response = await APIClient.get('/live/attendance-comments', { storeNo, workerName });
        if (requestId !== liveState.attendanceCommentRequestId) return;
        const comments = Array.isArray(response.content) ? response.content : [];
        section.innerHTML = `
            <h3 class="attendance-comments__title">코멘트</h3>
            <div class="attendance-comments__list">
                ${comments.length ? sortRowsNewestFirst(comments).map((comment) => `
                    <article class="attendance-comment${comment.isMine ? ' attendance-comment--mine' : ''}${liveState.isAdmin ? ' attendance-comment--identified' : ''}">
                        ${comment.isMine && !liveState.isAdmin ? '' : `<img class="attendance-comment__avatar" src="${sanitizeHTML(liveState.isAdmin && comment.authorProfileImageUrl ? comment.authorProfileImageUrl : '/src/assets/image/img_profile.png')}" alt="" aria-hidden="true">`}
                        <div class="attendance-comment__message">
                            <strong>${sanitizeHTML(liveState.isAdmin ? comment.author : '익명')}</strong>
                            <p class="attendance-comment__content${comment.isHidden ? ' attendance-comment__content--restricted' : ''}">${sanitizeHTML(comment.content)}</p>
                            <div class="attendance-comment__meta"><time>${sanitizeHTML(formatDate(comment.createdAt))}</time>${comment.isHidden ? '<span class="attendance-comment__hidden-label">가려짐</span>' : ''}${liveState.isAdmin
                                ? `<button type="button" class="attendance-comment__action" data-attendance-comment-hide="${comment.id}" data-current-hidden="${comment.isHidden ? 'true' : 'false'}">${comment.isHidden ? '가리기 해제' : '가리기'}</button>`
                                : (comment.isMine
                                    ? (comment.isHidden ? '' : `<button type="button" class="attendance-comment__action" data-attendance-comment-edit="${comment.id}">수정</button><button type="button" class="attendance-comment__action attendance-comment__action--danger" data-attendance-comment-delete="${comment.id}">삭제</button>`)
                                    : `<button type="button" class="attendance-comment__report" data-attendance-comment-report="${comment.id}" ${comment.isReported ? 'disabled' : ''}>${comment.isReported ? '신고됨' : '신고'}</button>`)}</div>
                        </div>
                    </article>`).join('') : '<p class="attendance-comments__empty">첫 코멘트를 남겨보세요.</p>'}
            </div>`;
        syncAttendanceCommentsViewport();
    } catch (error) {
        if (requestId !== liveState.attendanceCommentRequestId) return;
        section.innerHTML = `<p class="attendance-comments__empty">${sanitizeHTML(error.message || '코멘트를 불러오지 못했습니다.')}</p>`;
    }
}

function sortRowsNewestFirst(rows) {
    return [...rows].sort((leftRow, rightRow) => {
        const leftTime = new Date(getLiveRowRawTimestamp(leftRow)).getTime();
        const rightTime = new Date(getLiveRowRawTimestamp(rightRow)).getTime();
        if (!Number.isFinite(leftTime)) return Number.isFinite(rightTime) ? 1 : 0;
        if (!Number.isFinite(rightTime)) return -1;
        return rightTime - leftTime || (Number(rightRow.id) || 0) - (Number(leftRow.id) || 0);
    });
}

function formatAttendanceDate(rawTimestamp) {
    const date = new Date(rawTimestamp);
    if (!Number.isFinite(date.getTime())) return '-';

    if (date.getHours() < 18) {
        date.setDate(date.getDate() - 1);
    }

    const year = String(date.getFullYear()).slice(-2);
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}/${month}/${day}`;
}

function createLiveTimelineMarkup(rows, titleColumn) {
    const timelineRows = Array.isArray(rows) ? rows : [];
    if (!timelineRows.length) return '';

    let previousDateLabel = '';

    return timelineRows.map((row, index) => {
        const dateLabel = formatLiveDateDividerLabel(getLiveRowRawTimestamp(row));
        const showDateDivider = Boolean(dateLabel && dateLabel !== previousDateLabel);
        previousDateLabel = dateLabel || previousDateLabel;

        return `${showDateDivider ? createLiveDateDivider(dateLabel) : ''}${createLiveEntryCard(row, index, titleColumn)}`;
    }).join('');
}

function getLiveRowRawTimestamp(row) {
    return getRowValueByCandidates(row, ['createdAt', 'created_at', 'updatedAt', 'updated_at', 'regDate', 'reg_date', 'entryDate', 'entry_date', 'date']);
}

function createLiveDateDivider(dateLabel) {
    return `
        <div class="live-chat-date-divider" role="presentation" aria-hidden="true">
            <p class="live-chat-date-divider__label">${sanitizeHTML(dateLabel)}</p>
        </div>
    `;
}

function formatLiveDateDividerLabel(rawTimestamp) {
    const timestamp = new Date(rawTimestamp).getTime();
    if (!Number.isFinite(timestamp)) return '';

    const date = new Date(timestamp);
    const weekdays = ['일', '월', '화', '수', '목', '금', '토'];
    const year = date.getFullYear();
    const month = date.getMonth() + 1;
    const day = date.getDate();
    const weekday = weekdays[date.getDay()] || '';

    return `${year}년 ${month}월 ${day}일(${weekday})`;
}

async function maybeLoadOlderLiveHistory() {
    if (!shouldUseHistoryPagination()) return;
    if (liveState.searchTerm) return;
    if (!liveState.hasMoreHistory || liveState.isLoadingOlder) return;
    if (window.scrollY > LIVE_HISTORY_TOP_THRESHOLD_PX) return;

    liveState.isLoadingOlder = true;
    await loadLiveEntries({ appendOlder: true });
}

function createLiveScrollAnchor() {
    return {
        scrollHeight: getLiveDocumentScrollHeight(),
        scrollY: window.scrollY
    };
}

function restoreLiveScrollAnchor(anchor) {
    if (!anchor) return;

    window.requestAnimationFrame(() => {
        const scrollDelta = getLiveDocumentScrollHeight() - anchor.scrollHeight;
        window.scrollTo({
            top: Math.max(0, anchor.scrollY + scrollDelta),
            behavior: 'auto'
        });
    });
}

function scrollLiveToLatest({ behavior = 'smooth' } = {}) {
    window.requestAnimationFrame(() => {
        const latestCard = document.querySelector('#live-entry-list .live-chat-card:last-of-type');
        if (latestCard) {
            window.scrollTo({
                top: getLiveLatestCardScrollTop(latestCard),
                behavior
            });
            return;
        }

        window.scrollTo({
            top: getLiveDocumentScrollHeight(),
            behavior
        });
    });
}

function getLiveLatestCardScrollTop(latestCard) {
    const stickyStackHeight = document.querySelector('.live-page__sticky-stack')?.offsetHeight || 0;
    const cardViewportTop = stickyStackHeight + 16;
    const latestCardTop = window.scrollY + latestCard.getBoundingClientRect().top;

    return Math.max(0, latestCardTop - cardViewportTop);
}

function isLiveViewportNearBottom() {
    const scrollBottom = window.scrollY + Math.max(window.innerHeight - getLiveAdsOffsetHeight(), 0);
    return (getLiveDocumentScrollHeight() - scrollBottom) <= 160;
}

function updateLiveScrollBottomButton() {
    const scrollBottomButton = document.getElementById('live-scroll-bottom-button');
    const scrollMessageButton = document.getElementById('live-scroll-message-button');
    if (!scrollBottomButton && !scrollMessageButton) return;

    const scrollHeight = getLiveDocumentScrollHeight();
    const visibleViewportHeight = Math.max(window.innerHeight - getLiveAdsOffsetHeight(), 0);
    const viewportBottom = window.scrollY + visibleViewportHeight;
    const remainingDistance = scrollHeight - viewportBottom;
    const hasScrollableContent = scrollHeight > (visibleViewportHeight + 120);
    const isLatestCardVisible = isLatestLiveCardVisible();
    const shouldShowFloatingButtons = hasScrollableContent && remainingDistance > LIVE_BOTTOM_BUTTON_THRESHOLD_PX;

    if (isLatestCardVisible) {
        markLatestCardAsSeen();
    }

    if (scrollMessageButton) {
        const shouldShowMessageButton = shouldShowFloatingButtons && liveState.hasUnseenLatestCard;
        scrollMessageButton.classList.toggle('hidden', !shouldShowMessageButton);
    }

    if (scrollBottomButton) {
        const shouldShowBottomButton = shouldShowFloatingButtons && !liveState.hasUnseenLatestCard;
        scrollBottomButton.classList.toggle('hidden', !shouldShowBottomButton);
    }
}

function updateLiveScrollMessageStoreName() {
    const storeNameElement = document.getElementById('live-scroll-message-store-name');
    const storeAvatarElement = document.getElementById('live-scroll-message-store-avatar');
    const notificationStoreName = String(liveState.pendingLatestStoreName || '').trim() || getSelectedStoreName();

    if (storeNameElement) {
        storeNameElement.textContent = notificationStoreName;
    }

    if (storeAvatarElement) {
        if (notificationStoreName) {
            storeAvatarElement.src = getLiveAvatarImagePath(notificationStoreName);
            storeAvatarElement.loading = 'lazy';
            storeAvatarElement.decoding = 'async';
        } else {
            storeAvatarElement.removeAttribute('src');
        }
    }
}

function syncLiveLatestCardNotificationState() {
    const latestRow = getLatestRenderedLiveRow();
    if (!latestRow) {
        liveState.pendingLatestSignature = '';
        liveState.pendingLatestStoreName = '';
        liveState.hasUnseenLatestCard = false;
        updateLiveScrollMessageStoreName();
        return;
    }

    const latestSignature = createLiveHistorySignature(latestRow);
    const latestStoreName = resolveChoiceStoreName(latestRow);

    if (!liveState.lastSeenLatestSignature) {
        liveState.lastSeenLatestSignature = latestSignature;
        liveState.pendingLatestSignature = '';
        liveState.pendingLatestStoreName = '';
        liveState.hasUnseenLatestCard = false;
        updateLiveScrollMessageStoreName();
        return;
    }

    const hasNewLatestCard = latestSignature !== liveState.lastSeenLatestSignature;
    if (hasNewLatestCard) {
        liveState.pendingLatestSignature = latestSignature;
        liveState.pendingLatestStoreName = latestStoreName;
        liveState.hasUnseenLatestCard = true;
        updateLiveScrollMessageStoreName();
        return;
    }

    liveState.pendingLatestSignature = '';
    liveState.pendingLatestStoreName = '';
    liveState.hasUnseenLatestCard = false;
    updateLiveScrollMessageStoreName();
}

function getLatestRenderedLiveRow() {
    if (!Array.isArray(liveState.rows) || !liveState.rows.length) return null;
    return liveState.rows[liveState.rows.length - 1] || null;
}

function isLatestLiveCardVisible() {
    const latestCard = document.querySelector('#live-entry-list .live-chat-card:last-of-type');
    if (!latestCard) return isLiveViewportNearBottom();

    const rect = latestCard.getBoundingClientRect();
    const stickyStackHeight = document.querySelector('.live-page__sticky-stack')?.offsetHeight || 0;
    const adsHeight = getLiveAdsOffsetHeight();
    const visibleTop = Math.max(stickyStackHeight, 0) + 16;
    const visibleBottom = Math.max(window.innerHeight - adsHeight - 16, 0);
    const intersectsViewport = rect.bottom > visibleTop && rect.top < visibleBottom;

    return intersectsViewport;
}

function getLiveAdsOffsetHeight() {
    const adsContainer = document.getElementById('live-ads-container');
    if (!adsContainer || adsContainer.classList.contains('hidden')) return 0;

    const adsWrap = document.querySelector('.live-ads-wrap');
    return Math.max(adsWrap?.offsetHeight || 0, adsContainer.offsetHeight || 0);
}

function markLatestCardAsSeen() {
    if (!liveState.pendingLatestSignature) return;

    liveState.lastSeenLatestSignature = liveState.pendingLatestSignature;
    liveState.pendingLatestSignature = '';
    liveState.pendingLatestStoreName = '';
    liveState.hasUnseenLatestCard = false;
    updateLiveScrollMessageStoreName();
}

function getLiveDocumentScrollHeight() {
    return Math.max(
        document.body?.scrollHeight || 0,
        document.documentElement?.scrollHeight || 0
    );
}

function createLiveEntryCard(row, index, titleColumn) {
    const title = resolveEntryTitle(row, titleColumn, index);
    const choiceMessage = getRowValueByCandidates(row, getChoiceLikeMessageCandidates());

    if (isChoiceLikeCategory() && choiceMessage) {
        return createChoiceLiveEntryCard(row, index, title, choiceMessage);
    }

    if (liveState.selectedCategoryKey === 'waiting') {
        return createWaitingLiveEntryCard(row, index, title);
    }

    return createStructuredLiveEntryCard(row, index, title);
}

function createChoiceLiveEntryCard(row, index, title, choiceMessage = '') {
    const storeName = resolveChoiceStoreName(row);
    const createdAt = getRowValueByCandidates(row, ['createdAt', 'created_at', 'updatedAt', 'updated_at', 'regDate', 'reg_date', 'date']);
    const timestamp = formatLiveEntryTime(createdAt);

    const rowId = Number.parseInt(getRowValueByCandidates(row, ['id']), 10);
    const actionHtml = liveState.canDeleteChojoong
        && liveState.selectedCategoryKey === 'chojoong'
        && Number.isInteger(rowId)
        && rowId > 0
        ? `<button type="button" class="live-chat-card__delete-button" data-live-chojoong-delete="${rowId}">삭제</button>`
        : '';

    const normalizedMessage = formatFieldValue(choiceMessage);
    const shouldBlurMessage = liveState.selectedCategoryKey === 'chojoong' && isCategoryRestrictedView('chojoong');

    return createLiveChatCard({
        index,
        title: resolveChoiceCardTitle(storeName, title),
        body: `<p class="live-chat-card__message">${convertTextToHtml(shouldBlurMessage ? wrapBlurMarker(normalizedMessage) : normalizedMessage)}</p>`,
        timestamp,
        rawTimestamp: createdAt,
        avatarLabel: getChoiceAvatarLabel(storeName, index),
        actionHtml
    });
}

function createStructuredLiveEntryCard(row, index, title) {
    const details = Object.entries(row || {})
        .filter(([key, value]) => value !== null && value !== undefined && String(value).trim() !== '')
        .slice(0, 6)
        .map(([key, value]) => ({
            key: formatFieldLabel(key),
            value: formatFieldValue(value)
        }));

    const storeName = resolveChoiceStoreName(row);
    const createdAt = getRowValueByCandidates(row, ['createdAt', 'created_at', 'updatedAt', 'updated_at', 'regDate', 'reg_date', 'date']);
    const timestamp = formatLiveEntryTime(createdAt);

    return createLiveChatCard({
        index,
        title: resolveStructuredCardTitle(storeName, title),
        details,
        emptyMessage: '표시할 정보가 없습니다.',
        timestamp,
        rawTimestamp: createdAt,
        avatarLabel: getChoiceAvatarLabel(storeName, index)
    });
}

function createEntrySummaryLiveCard(rows, titleColumn) {
    const sortedRows = sortEntryRowsByCreatedOrder(rows);
    const entryNames = sortedRows
        .map((row, index) => resolveEntryWorkerName(row, titleColumn, index))
        .filter(Boolean);
    const totalWorkers = entryNames.length;
    const rankedEntries = buildEntryRankings(sortedRows, titleColumn);
    // 모든 멤버 점수가 1 이하(0 또는 1)면 순위에 의미가 없으므로 인기 멤버 섹션을 숨긴다
    const hasRankingScore = rankedEntries.some((entry) => Number(entry.score) > 1);
    const latestTimestamp = findLatestEntryTimestamp(sortedRows);
    const storeName = resolveChoiceStoreName(sortedRows[0] || rows[0] || {}) || getSelectedStoreName();
    const title = storeName ? `${storeName} 엔트리` : '엔트리';
    const isRestricted = isEntryRestrictedView();
    const chipLabelRows = chunkEntryNames(entryNames, 5);
    const contentHtml = `
        <div class="entry-live-card">
            <section class="entry-live-card__section entry-live-card__section--count">
                <div class="entry-live-card__count-row">
                    <span class="entry-live-card__count-label">총 출근인원</span>
                    <strong class="entry-live-card__count-value">${sanitizeHTML(String(totalWorkers))}</strong>
                    <span class="entry-live-card__count-unit">명</span>
                </div>
            </section>

            <section class="entry-live-card__section">
                <div class="entry-live-card__section-header">
                    <h3 class="entry-live-card__section-title">엔트리 목록</h3>
                </div>
                <div class="entry-live-card__chips">
                    ${chipLabelRows.length
                        ? chipLabelRows.map((row) => `
                            <div class="entry-live-card__chip-row">
                                ${row.map((name) => `<span class="entry-live-card__chip">${renderEntryNameHtml(name, isRestricted)}</span>`).join('')}
                            </div>
                        `).join('')
                        : '<p class="entry-live-card__empty">표시할 엔트리 멤버가 없습니다.</p>'}
                </div>
            </section>

            ${hasRankingScore ? `
            <section class="entry-live-card__section entry-live-card__section--ranking">
                <div class="entry-live-card__section-header">
                    <h3 class="entry-live-card__section-title">오늘의 인기 멤버 TOP 5</h3>
                </div>
                ${rankedEntries.length ? `
                    <ol class="entry-live-card__ranking-list">
                        ${rankedEntries.map((entry, index) => {
                            return `
                            <li class="entry-live-card__ranking-item">
                                <div class="entry-live-card__ranking-main">
                                    <span class="entry-live-card__ranking-rank">${sanitizeHTML(String(index + 1))}.</span>
                                    <span class="entry-live-card__ranking-name">${renderEntryNameHtml(entry.name, isRestricted)}</span>
                                </div>
                                <span class="entry-live-card__ranking-score">합계 ${sanitizeHTML(String(entry.score))}</span>
                            </li>
                            `;
                        }).join('')}
                    </ol>
                ` : `
                    <p class="entry-live-card__empty">표시할 인기 멤버가 없습니다.</p>
                `}
            </section>
            ` : ''}
        </div>`;

    return createLiveChatCard({
        index: 0,
        title,
        body: contentHtml,
        timestamp: latestTimestamp ? formatLiveEntryTime(latestTimestamp) : '',
        rawTimestamp: latestTimestamp,
        badge: LIVE_CATEGORIES.entry.label,
        avatarLabel: getChoiceAvatarLabel(storeName || LIVE_CATEGORIES.entry.label, 0)
    });
}

function chunkEntryNames(entryNames, size = 5) {
    if (!Array.isArray(entryNames) || size <= 0) {
        return [];
    }

    const rows = [];
    for (let index = 0; index < entryNames.length; index += size) {
        rows.push(entryNames.slice(index, index + size));
    }

    return rows;
}

function resolveEntryWorkerName(row, titleColumn, index) {
    const candidates = ['workerName', 'worker_name', 'nickName', 'nickname', 'name', 'entryName'];
    const detectedName = getRowValueByCandidates(row, candidates);
    if (detectedName !== null && detectedName !== undefined && String(detectedName).trim() !== '') {
        return String(detectedName).trim();
    }

    return resolveEntryTitle(row, titleColumn, index).trim();
}

function sortEntryRowsByCreatedOrder(rows) {
    const candidates = ['createdAt', 'created_at', 'updatedAt', 'updated_at', 'regDate', 'reg_date', 'date'];

    return (Array.isArray(rows) ? rows : [])
        .map((row, index) => {
            const rawTimestamp = getRowValueByCandidates(row, candidates);
            const timestamp = new Date(rawTimestamp).getTime();

            return {
                row,
                index,
                timestamp: Number.isFinite(timestamp) ? timestamp : Number.POSITIVE_INFINITY
            };
        })
        .sort((a, b) => a.timestamp - b.timestamp || a.index - b.index)
        .map((item) => item.row);
}

function buildEntryRankings(rows, titleColumn) {
    return (Array.isArray(rows) ? rows : [])
        .map((row, index) => {
            const mentionCount = Number(getRowValueByCandidates(row, ['mentionCount', 'mention_count'])) || 0;
            const insertCount = Number(getRowValueByCandidates(row, ['insertCount', 'insert_count'])) || 0;
            const rawScore = (mentionCount * 5) + insertCount;

            return {
                name: resolveEntryWorkerName(row, titleColumn, index),
                score: Math.max(0, rawScore - 6),
                rawScore
            };
        })
        .filter((entry) => entry.name)
        .sort((a, b) => b.rawScore - a.rawScore || a.name.localeCompare(b.name, 'ko'))
        .slice(0, 5);
}

function findLatestEntryTimestamp(rows) {
    const candidates = ['updatedAt', 'updated_at', 'createdAt', 'created_at', 'regDate', 'reg_date', 'date'];

    return (Array.isArray(rows) ? rows : [])
        .map((row) => getRowValueByCandidates(row, candidates))
        .filter(Boolean)
        .map((value) => ({
            raw: value,
            time: new Date(value).getTime()
        }))
        .filter((item) => Number.isFinite(item.time))
        .sort((a, b) => b.time - a.time)[0]?.raw || '';
}

function createWaitingLiveEntryCard(row, index, title) {
    const store = resolveWaitingStore(row);
    const storeName = store?.storeName || getSelectedStoreName();
    const waitInfo = getWaitingStatus(row);
    const roomInfo = getRoomStatus(row);
    const roomDetail = getRowValueByCandidates(row, ['roomDetail', 'room_detail', 'detail', 'details']);
    const updatedAt = getRowValueByCandidates(row, ['updatedAt', 'updated_at', 'createdAt', 'created_at', 'regDate', 'reg_date', 'date']);
    const sourceUpdatedAt = getRowValueByCandidates(row, ['sourceUpdatedAt', 'source_updated_at']);
    const displayUpdatedAt = sourceUpdatedAt || updatedAt;
    const timestamp = formatLiveEntryTime(displayUpdatedAt);
    const waitingMessage = buildWaitingMessage({
        storeName,
        storeAddress: store?.storeAddress || '',
        storeEmoji: store?.storeEmoji || '',
        waitInfo,
        roomInfo,
        roomDetail,
        updatedAt: displayUpdatedAt,
        blurSensitiveLines: isCategoryRestrictedView('waiting')
    });

    return createLiveChatCard({
        index,
        title: resolveWaitingCardTitle(storeName, title),
        body: `<p class="live-chat-card__message">${convertTextToHtml(waitingMessage)}</p>`,
        timestamp,
        rawTimestamp: displayUpdatedAt,
        badge: LIVE_CATEGORIES.waiting.label,
        avatarLabel: getChoiceAvatarLabel(storeName || LIVE_CATEGORIES.waiting.label, index)
    });
}

function createLiveChatCard({
    index,
    title,
    body = '',
    details = [],
    message = '',
    emptyMessage = '',
    timestamp = '',
    rawTimestamp = '',
    badge = '',
    avatarLabel = '',
    cardClassName = '',
    bubbleClassName = '',
    hideHeader = false,
    actionHtml = ''
}) {
    const normalizedAvatarLabel = avatarLabel || getChoiceAvatarLabel(title, index);
    const normalizedDetails = Array.isArray(details) ? details : [];
    const normalizedCardClassName = ['live-chat-card', cardClassName].filter(Boolean).join(' ');
    const normalizedBubbleClassName = ['live-chat-card__bubble', bubbleClassName].filter(Boolean).join(' ');
    const contentHtml = body || (normalizedDetails.length
        ? `<ul class="live-chat-card__details">${normalizedDetails.map((detail) => `
            <li class="live-chat-card__detail-item">
                <span class="live-chat-card__detail-key">${sanitizeHTML(detail.key)}</span>
                <span class="live-chat-card__detail-value">${sanitizeHTML(detail.value)}</span>
            </li>
        `).join('')}</ul>`
        : `<p class="live-chat-card__message">${sanitizeHTML(message || emptyMessage)}</p>`);

    const avatarImageName = resolveLiveAvatarImageName(title);

    return `
        <article class="${normalizedCardClassName}">
            ${hideHeader ? '' : `
                <div class="live-chat-card__header">
                    <div class="live-chat-card__avatar" aria-hidden="true" ${avatarImageName ? `data-avatar-name="${sanitizeHTML(avatarImageName)}"` : ''}>
                        <span class="live-chat-card__avatar-fallback">${sanitizeHTML(normalizedAvatarLabel)}</span>
                    </div>
                    <div class="live-chat-card__header-copy">
                        <h3 class="live-chat-card__title">${sanitizeHTML(title)}</h3>
                    </div>
                    ${actionHtml || ''}
                </div>
            `}
            <div class="live-chat-card__body">
                <div class="live-chat-card__bubble-wrap">
                    <div class="${normalizedBubbleClassName}">
                        ${contentHtml}
                    </div>
                    ${timestamp ? `<time class="live-chat-card__time" datetime="${sanitizeHTML(String(rawTimestamp))}">${sanitizeHTML(timestamp)}</time>` : ''}
                </div>
            </div>
        </article>
    `;
}

function enhanceLiveAvatarImages(root = document) {
    root.querySelectorAll('.live-chat-card__avatar[data-avatar-name]').forEach((avatarElement) => {
        if (avatarElement.dataset.avatarInitialized === 'true') return;

        const avatarName = String(avatarElement.dataset.avatarName || '').trim();
        if (!avatarName) return;

        const imageElement = document.createElement('img');
        imageElement.className = 'live-chat-card__avatar-image';
        imageElement.alt = '';
        imageElement.loading = 'lazy';
        imageElement.decoding = 'async';
        imageElement.src = getLiveAvatarImagePath(avatarName);
        imageElement.addEventListener('load', () => {
            avatarElement.classList.add('has-image');
        }, { once: true });
        imageElement.addEventListener('error', () => {
            imageElement.remove();
        }, { once: true });

        avatarElement.prepend(imageElement);
        avatarElement.dataset.avatarInitialized = 'true';
    });
}

function getLiveAvatarImagePath(avatarName) {
    return `${LIVE_AVATAR_IMAGE_BASE_PATH}/${encodeURIComponent(avatarName)}프로필이미지.webp`;
}

function resolveLiveAvatarImageName(title) {
    const normalizedTitle = String(title || '').trim();
    if (!normalizedTitle) return '';

    const matchedStore = liveState.stores.find((store) => normalizedTitle.includes(String(store.storeName || '').trim()));
    if (matchedStore?.storeName) {
        return String(matchedStore.storeName).trim();
    }

    const titleWithoutSuffix = normalizedTitle
        .replace(/\s+(초이스톡|초중|엔트리)$/u, '')
        .replace(/\s+룸\/웨이팅$/u, '')
        .trim();

    return titleWithoutSuffix;
}

function resolveEntryTitle(row, titleColumn, index) {
    if (titleColumn && row?.[titleColumn]) {
        return String(row[titleColumn]);
    }

    const fallbackKeys = ['title', 'subject', 'name', 'nickName', 'nickname', 'roomName', 'choiceName', 'entryName'];
    for (const key of fallbackKeys) {
        if (row?.[key]) return String(row[key]);
    }

    return `${LIVE_CATEGORIES[liveState.selectedCategoryKey]?.label || 'LIVE'} 항목 ${index + 1}`;
}

function normalizeFieldKey(key) {
    return String(key || '').replace(/[^a-z0-9]/gi, '').toLowerCase();
}

function getRowValueByCandidates(row, candidates = []) {
    const entries = Object.entries(row || {});
    const normalizedCandidates = candidates.map((candidate) => normalizeFieldKey(candidate));

    for (const [key, value] of entries) {
        if (value === null || value === undefined || String(value).trim() === '') continue;
        if (normalizedCandidates.includes(normalizeFieldKey(key))) {
            return value;
        }
    }

    return '';
}

function getChoiceAvatarLabel(title, index) {
    const normalizedTitle = String(title || '').replace(/\s+/g, '');
    return normalizedTitle.slice(0, 1) || String(index + 1);
}

function resolveChoiceStoreName(row) {
    const detectedStoreName = getRowValueByCandidates(row, ['storeName', 'store_name', 'shopName', 'shop_name', 'branchName', 'branch_name', 'store', 'storeNm']);
    if (detectedStoreName !== null && detectedStoreName !== undefined && String(detectedStoreName).trim() !== '') {
        return String(detectedStoreName).trim();
    }

    return getSelectedStoreName();
}

function resolveChoiceCardTitle(storeName, fallbackTitle) {
    const normalizedStoreName = String(storeName || '').trim();
    const categoryLabel = LIVE_CATEGORIES[liveState.selectedCategoryKey]?.label || '초이스톡';
    if (normalizedStoreName) {
        return `${normalizedStoreName} ${categoryLabel}`;
    }

    return fallbackTitle;
}

function resolveWaitingStore(row) {
    const detectedStoreName = getRowValueByCandidates(row, ['storeName', 'store_name', 'shopName', 'shop_name', 'branchName', 'branch_name', 'store', 'storeNm']);
    if (detectedStoreName !== null && detectedStoreName !== undefined && String(detectedStoreName).trim() !== '') {
        const normalizedStoreName = String(detectedStoreName).trim();
        const matchedByName = liveState.stores.find((store) => store.storeName === normalizedStoreName);
        if (matchedByName) {
            return matchedByName;
        }

        return {
            storeNo: Number.parseInt(getRowValueByCandidates(row, ['storeNo', 'store_no', 'shopNo', 'shop_no', 'branchNo', 'branch_no']), 10),
            storeName: normalizedStoreName,
            storeAddress: '',
            storeEmoji: ''
        };
    }

    const storeNo = Number.parseInt(getRowValueByCandidates(row, ['storeNo', 'store_no', 'shopNo', 'shop_no', 'branchNo', 'branch_no']), 10);
    if (Number.isInteger(storeNo)) {
        const matchedStore = liveState.stores.find((store) => store.storeNo === storeNo);
        if (matchedStore) {
            return matchedStore;
        }
    }

    return getSelectedStore() || {
        storeNo: null,
        storeName: '전체',
        storeAddress: '',
        storeEmoji: ''
    };
}

function resolveWaitingStoreName(row) {
    return resolveWaitingStore(row)?.storeName || getSelectedStoreName();
}

function resolveWaitingCardTitle(storeName, fallbackTitle) {
    const normalizedStoreName = String(storeName || '').trim();
    if (normalizedStoreName) {
        return `${normalizedStoreName} 웨이팅`;
    }

    return fallbackTitle;
}


function resolveStructuredCardTitle(storeName, fallbackTitle) {
    const normalizedStoreName = String(storeName || '').trim();
    if (normalizedStoreName) {
        return `${normalizedStoreName} ${LIVE_CATEGORIES[liveState.selectedCategoryKey]?.label || 'LIVE'}`;
    }

    return fallbackTitle;
}

function getRoomStatus(row) {
    const roomInfo = getRowValueByCandidates(row, ['roomInfo', 'room_info']);
    if (roomInfo === null || roomInfo === undefined || String(roomInfo).trim() === '') {
        return '정보 없음';
    }

    return Number(roomInfo) === 999 ? '여유' : String(roomInfo).trim();
}

function getWaitingStatus(row) {
    const waitInfo = getRowValueByCandidates(row, ['waitInfo', 'wait_info', 'waitingInfo', 'waiting_info']);
    if (waitInfo === null || waitInfo === undefined || String(waitInfo).trim() === '') {
        return '정보 없음';
    }

    return String(waitInfo).trim();
}

function parseWaitingDateTime(value) {
    if (!value) return null;

    if (value instanceof Date) {
        return Number.isNaN(value.getTime()) ? null : value;
    }

    const normalized = String(value).trim();
    if (!normalized) return null;

    const hasExplicitTimeZone = /(?:Z|[+-]\d{2}:?\d{2})$/i.test(normalized);
    const isoLikeValue = normalized.includes('T') ? normalized : normalized.replace(' ', 'T');
    const parseTarget = hasExplicitTimeZone ? isoLikeValue : `${isoLikeValue}+09:00`;
    const parsed = new Date(parseTarget);

    return Number.isNaN(parsed.getTime()) ? null : parsed;
}

function formatWaitingUpdatedAt(value) {
    if (!value) return '시간 정보 없음';

    const date = parseWaitingDateTime(value);
    if (!date) return '시간 정보 없음';

    const formatter = new Intl.DateTimeFormat('ko-KR', {
        timeZone: 'Asia/Seoul',
        month: 'numeric',
        day: 'numeric',
        hour: 'numeric',
        minute: 'numeric',
        hourCycle: 'h23'
    });
    const parts = formatter.formatToParts(date);
    const getPart = (type) => Number.parseInt(parts.find((part) => part.type === type)?.value || '', 10);
    const month = getPart('month');
    const day = getPart('day');
    const hour = getPart('hour');
    const minute = getPart('minute');

    return `${month}월 ${day}일 ${hour}시 ${minute}분 기준`;
}

function formatWaitingStoreHeadline(storeName, storeEmoji) {
    const normalizedStoreName = String(storeName || '전체').trim() || '전체';
    const decoration = String(storeEmoji || '').trim();
    if (!decoration) {
        return `✨✨✨ ${normalizedStoreName} ✨✨✨`;
    }

    return `${decoration.repeat(3)} ${normalizedStoreName} ${decoration.repeat(3)}`;
}

function normalizeWaitingBulletValue(value) {
    if (value === null || value === undefined) return '정보 없음';

    const normalized = String(value).trim();
    return normalized || '정보 없음';
}

function tryParseWaitingDetail(rawDetail) {
    if (rawDetail === null || rawDetail === undefined || rawDetail === '') {
        return { object: null, text: '' };
    }

    if (typeof rawDetail === 'object') {
        return { object: rawDetail, text: '' };
    }

    const text = String(rawDetail).trim();
    if (!text) {
        return { object: null, text: '' };
    }

    try {
        return { object: JSON.parse(text), text: '' };
    } catch (error) {
        // ignore JSON parse error
    }

    try {
        const fixedText = text
            .replace(/\r?\n|\r/g, ' ')
            .replace(/([,{\s])(\w+)\s*:/g, '$1"$2":')
            .replace(/'/g, '"');
        return { object: JSON.parse(fixedText), text: '' };
    } catch (error) {
        // ignore JSON parse error
    }

    return { object: null, text };
}

function formatWaitingDetailKey(key) {
    return String(key || '')
        .replace(/_/g, ' ')
        .replace(/([a-z])([A-Z])/g, '$1 $2')
        .replace(/\s+/g, ' ')
        .trim();
}

function collectWaitingDetailLines(detail, depth = 0) {
    if (detail === null || detail === undefined || detail === '') {
        return [];
    }

    if (Array.isArray(detail)) {
        return detail.flatMap((item) => collectWaitingDetailLines(item, depth));
    }

    if (typeof detail !== 'object') {
        return String(detail)
            .split(/\r?\n|\r/)
            .map((line) => line.trim())
            .filter(Boolean)
            .map((line) => (depth > 0 ? `• ${line}` : line));
    }

    return Object.entries(detail).reduce((lines, [key, value], index) => {
        const label = formatWaitingDetailKey(key);

        if (value !== null && typeof value === 'object') {
            const childLines = collectWaitingDetailLines(value, depth + 1);
            if (depth === 0 && index > 0 && childLines.length) {
                lines.push('');
            }

            if (!childLines.length) {
                lines.push(`• ${label} : 정보 없음`);
                return lines;
            }

            lines.push(label, ...childLines);
            return lines;
        }

        lines.push(`• ${label} : ${normalizeWaitingBulletValue(value)}`);
        return lines;
    }, []);
}

function buildWaitingDetailLines(roomDetail) {
    const { object, text } = tryParseWaitingDetail(roomDetail);

    if (object) {
        return collectWaitingDetailLines(object);
    }

    if (!text) {
        return [];
    }

    return text
        .split(/\r?\n|\r/)
        .map((line) => line.trim())
        .filter(Boolean)
        .map((line) => {
            if (/^[•●\-]/.test(line) || /^[0-9]+층/.test(line)) {
                return line;
            }

            const [key, ...rest] = line.split(':');
            if (!rest.length) {
                return line;
            }

            return `• ${formatWaitingDetailKey(key)} : ${normalizeWaitingBulletValue(rest.join(':'))}`;
        });
}

function buildWaitingMessage({ storeName, storeAddress, storeEmoji, waitInfo, roomInfo, roomDetail, updatedAt, blurSensitiveLines = false }) {
    const normalizedStoreName = String(storeName || '전체').trim() || '전체';
    const normalizedStoreAddress = String(storeAddress || '').trim();
    const updatedText = formatWaitingUpdatedAt(updatedAt);
    const detailLines = buildWaitingDetailLines(roomDetail);
    const lines = [
        `    ${updatedText}`,
        ` ${formatWaitingStoreHeadline(normalizedStoreName, storeEmoji)}`,
        '        룸/웨이팅 상황'
    ];

    if (normalizedStoreAddress) {
        lines.push(`        ${normalizedStoreAddress}`);
    }

    const roomInfoLine = `● 빈방 : ${roomInfo}`;
    const waitInfoLine = `● 웨이팅 : ${waitInfo}`;

    lines.push(
        '➖➖➖➖➖➖➖➖➖',
        blurSensitiveLines ? wrapBlurMarker(roomInfoLine) : roomInfoLine
    );

    if (detailLines.length) {
        const normalizedDetailLines = blurSensitiveLines
            ? detailLines.map((line) => wrapBlurMarker(line))
            : detailLines;
        lines.push('', ...normalizedDetailLines);
    }

    lines.push('', blurSensitiveLines ? wrapBlurMarker(waitInfoLine) : waitInfoLine, '➖➖➖➖➖➖➖➖➖');

    return lines.join('\n');
}

// TODO: 레벨 달성 회원의 "마지막 한 글자 블러"를 해제하려면 false로 바꾸세요.
//       false면 레벨 달성 회원에게 이름 전체가 보입니다(레벨 미달은 계속 전체 블러).
const ENTRY_NAME_LAST_CHAR_BLUR_ENABLED = true;

// 엔트리 이름 표시: 레벨 미달(제한)이면 이름 전체를 가리고,
// 레벨을 달성해도 마지막 한 글자는 블러합니다. 예) 아롱 → 아 + (롱 블러)
function renderEntryNameHtml(name, isRestricted = false) {
    if (isRestricted) {
        return '<span class="entry-live-card__name-blur">블러</span>';
    }
    if (!ENTRY_NAME_LAST_CHAR_BLUR_ENABLED) {
        return sanitizeHTML(String(name || '').trim());
    }
    const chars = Array.from(String(name || '').trim());
    if (chars.length <= 1) {
        return `<span class="entry-live-card__name-blur">${sanitizeHTML(chars.join('') || '블러')}</span>`;
    }
    const visiblePart = chars.slice(0, -1).join('');
    const hiddenPart = chars[chars.length - 1];
    return `${sanitizeHTML(visiblePart)}<span class="entry-live-card__name-blur">${sanitizeHTML(hiddenPart)}</span>`;
}

function wrapBlurMarker(text) {
    return `[[BLUR]]${String(text || '')}[[/BLUR]]`;
}

function setupShareSheet() {
    shareSheetController = createShareSheetController({
        onKakaoShare: handleKakaoShare,
        onSmsShare: handleSmsShare,
        onCopyShare: handleCopyShareLink
    });
}

function getShareData() {
    const title = '미드나인 맨즈 커뮤니티';
    const url = resolveShareUrl();

    return {
        title,
        text: '라이브 페이지를 공유합니다.',
        url,
        kakaoTemplateObject: createLiveKakaoShareTemplate({ title, url })
    };
}

function createLiveKakaoShareTemplate({ title, url }) {
    return {
        objectType: 'feed',
        content: {
            title: LIVE_KAKAO_SHARE_TITLE,
            description: `실시간 출근부 웨이팅 초톡 확인하기`,
            imageUrl: LIVE_KAKAO_SHARE_IMAGE_URL,
            imageWidth: 1254,
            imageHeight: 1254,
            link: {
                mobileWebUrl: url,
                webUrl: url
            }
        },
        buttons: [
            {
                title: '출근부 보러가기',
                link: {
                    mobileWebUrl: url,
                    webUrl: url
                }
            }
        ]
    };
}

function closeShareSheet() {
    shareSheetController?.close();
}

function handleSharePost() {
    shareSheetController?.open();
}
async function handleKakaoShare() {
    const shareData = getShareData();

    try {
        await sendKakaoDefaultShare({
            title: shareData.title,
            description: shareData.text,
            url: shareData.url,
            buttonTitle: '출근부 보러가기',
            templateObject: shareData.kakaoTemplateObject
        });
        closeShareSheet();
    } catch (error) {
        console.error('카카오톡 공유 실패:', error);
        alert(error?.message || '카카오톡 공유에 실패했습니다.');
    }
}

function handleSmsShare() {
    const shareData = getShareData();
    const message = `${shareData.title}\n\n${document.title}\n\n${shareData.url}`;
    const isAppleDevice = /iPad|iPhone|iPod/.test(navigator.userAgent);
    const separator = isAppleDevice ? '&' : '?';
    window.location.href = `sms:${separator}body=${encodeURIComponent(message)}`;
    closeShareSheet();
}

async function handleCopyShareLink() {
    const shareData = getShareData();

    try {
        if (navigator.share) {
            await navigator.share(shareData);
            closeShareSheet();
            return;
        }

        await copyTextToClipboard(shareData.url);
        closeShareSheet();
        alert('라이브 페이지 링크가 복사되었습니다.');
    } catch (error) {
        if (error?.name === 'AbortError') {
            return;
        }

        console.error('링크 복사 실패:', error);
        closeShareSheet();
        prompt('아래 링크를 복사하세요.', shareData.url);
    }
}

async function copyTextToClipboard(text) {
    if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
        await navigator.clipboard.writeText(text);
        return;
    }

    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.setAttribute('readonly', 'readonly');
    textarea.style.position = 'fixed';
    textarea.style.top = '-9999px';
    document.body.appendChild(textarea);
    textarea.focus();
    textarea.select();

    const success = document.execCommand('copy');
    textarea.remove();

    if (!success) {
        throw new Error('clipboard copy failed');
    }
}

function convertTextToHtml(value) {
    const markerStart = '[[BLUR]]';
    const markerEnd = '[[/BLUR]]';
    return String(value || '')
        .split(markerStart)
        .map((segment) => {
            const [blurText, ...rest] = segment.split(markerEnd);
            if (!rest.length) {
                return sanitizeHTML(segment);
            }

            const safeBlurText = sanitizeHTML(blurText).replace(/\n/g, '<br>');
            const remainingText = sanitizeHTML(rest.join(markerEnd));
            return `<span class="live-chat-card__message-blur">${safeBlurText}</span>${remainingText}`;
        })
        .join('')
        .replace(/\n/g, '<br>');
}

function formatLiveEntryTime(value) {
    if (!value) return '';

    const date = parseWaitingDateTime(value);
    if (!date) return '';

    return date.toLocaleTimeString('ko-KR', {
        timeZone: 'Asia/Seoul',
        hour: '2-digit',
        minute: '2-digit',
        hour12: false
    });
}

function formatFieldLabel(key) {
    return String(key || '')
        .replace(/_/g, ' ')
        .replace(/([a-z])([A-Z])/g, '$1 $2')
        .trim();
}

function formatFieldValue(value) {
    if (value instanceof Date) {
        return formatDate(value.toISOString());
    }

    if (typeof value === 'object') {
        return JSON.stringify(value);
    }

    return String(value);
}

function readLiveCache(key) {
    try {
        const rawValue = window.localStorage.getItem(key);
        return rawValue ? JSON.parse(rawValue) : null;
    } catch (error) {
        console.error('LIVE cache read error:', error);
        return null;
    }
}

function writeLiveCache(key, data) {
    try {
        window.localStorage.setItem(key, JSON.stringify({
            savedAt: Date.now(),
            data
        }));
    } catch (error) {
        console.error('LIVE cache write error:', error);
    }
}

function showLiveError(message) {
    const errorElement = document.getElementById('live-error');
    if (!errorElement) return;

    errorElement.textContent = message;
    showElement(errorElement);
}

if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initLivePage, { once: true });
} else {
    initLivePage();
}

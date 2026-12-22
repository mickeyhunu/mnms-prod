/**
 * 파일 역할: admin 페이지의 이벤트/데이터 흐름을 초기화하는 페이지 스크립트 파일.
 */
let adminActionTarget = null;
const NOT_FOUND_PATH = '/404';
let supportEditTarget = null;
let currentSupportCategory = 'NOTICE';
let currentInquiryStatus = '';
let inquiryAnswerTarget = null;
let editingUserId = null;
let editingEntryId = null;
let editingBusinessAdId = null;
let pendingBusinessAdImageUrl = '';
let editingPosterId = null;
let adminPosters = [];
let currentEntryStoreNo = null;
let entryStores = [];
let isMasterAdmin = false;
let isGlobalAdminClickBound = false;
let isDeleteModalActionBound = false;
let isBusinessDocumentModalActionBound = false;
let lastAdminReviewSummary = null;
let messageTargetUser = null;
let sentMessagesTargetUser = null;
let editingSentMessage = null;
let sentMessagesCurrentPage = 1;

const PHONE_PATTERN = /^01\d-\d{3,4}-\d{4}$/;
const ACCOUNT_STATUS = { ACTIVE: 'ACTIVE', SUSPENDED: 'SUSPENDED' };
const ADMIN_TABS = ['stats', 'posts', 'comments', 'attendance-comments', 'users', 'business-users', 'admins', 'entries', 'posters', 'business-ads', 'banner-ads', 'stamp-payments', 'support', 'business-applications', 'inquiries'];
const ADMIN_SIDEBAR_COLLAPSED_STORAGE_KEY = 'adminSidebarCollapsed';

const ADMIN_PAGE_SIZE = 20;
const ADMIN_STATS_RANGE_DAYS = 14;
const ADMIN_DASHBOARD_STATE = { summary: null, daily: [], series: [], period: 'daily', boardStats: [], selectedMetric: 'visitors' };
const ADMIN_STATS_PERIOD_META = {
    daily: { caption: '최근 14일 추이', tableCaption: '일별 상세', tableTitle: '최근 14일 통계 테이블' },
    weekly: { caption: '최근 12주 추이', tableCaption: '주별 상세', tableTitle: '최근 12주 통계 테이블' },
    monthly: { caption: '최근 12개월 추이', tableCaption: '월별 상세', tableTitle: '최근 12개월 통계 테이블' },
    yearly: { caption: '최근 5년 추이', tableCaption: '연도별 상세', tableTitle: '최근 5년 통계 테이블' }
};
const ADMIN_STATS_METRIC_META = {
    visitors: { key: 'visitors', label: '방문자수', colorClass: 'admin-stats-bar--visitors', unit: '명' },
    pageViews: { key: 'pageViews', label: '접속량', colorClass: 'admin-stats-bar--views', unit: '회' },
    posts: { key: 'posts', label: '게시글', colorClass: 'admin-stats-bar--posts', unit: '건' },
    comments: { key: 'comments', label: '댓글', colorClass: 'admin-stats-bar--comments', unit: '건' },
    signups: { key: 'signups', label: '가입자수', colorClass: 'admin-stats-bar--signups', unit: '명' }
};
const ADMIN_LIST_STATE = {
    posts: { items: [], query: '', searchType: 'post', page: 1 },
    comments: { items: [], query: '', searchType: 'post', page: 1 },
    'attendance-comments': { items: [], query: '', page: 1 },
    users: { items: [], query: '', page: 1, sort: 'created-desc', gender: 'all', status: 'all' },
    'business-applications': { items: [], query: '', page: 1 },
    admins: { items: [], query: '', page: 1 },
    entries: { items: [], query: '', page: 1 },
    'banner-auction': { items: [], query: '', page: 1 },
    'stamp-payments': { items: [], query: '', page: 1 },
    'business-ads': { items: [], query: '', page: 1 },
    support: { items: [], query: '', page: 1 },
    inquiries: { items: [], query: '', page: 1 }
};
const ADMIN_SEARCH_PLACEHOLDERS = {
    posts: '게시글 검색',
    comments: '댓글 검색',
    'attendance-comments': '이름·작성자·내용 검색',
    users: '일반 회원 검색',
    'business-applications': '기업회원 신청/변경 검색',
    admins: '관리자 검색',
    entries: '엔트리 검색',
    'banner-auction': '업체명/아이디/매장 검색',
    'stamp-payments': '아이디/닉네임/주문번호 검색',
    'business-ads': '업체광고 검색',
    support: '공지/FAQ 검색',
    inquiries: '1:1 문의 검색'
};
const ADMIN_SEARCH_TYPE_OPTIONS = {
    posts: {
        post: { placeholder: '게시글 검색', matcher: ['id', 'title'] },
        author: { placeholder: '작성자 검색', matcher: ['authorNickname', 'user_id', 'userId'] }
    },
    comments: {
        post: { placeholder: '게시글 검색', matcher: ['postTitle', 'postId', 'post_id'] },
        author: { placeholder: '작성자 검색', matcher: ['authorNickname', 'user_id', 'userId'] }
    }
};

function revealAdminPageShell() {
    document.getElementById('admin-page-shell')?.classList.remove('hidden');
}

function isAdminSidebarCollapsed() {
    return window.localStorage?.getItem(ADMIN_SIDEBAR_COLLAPSED_STORAGE_KEY) !== 'false';
}

function setAdminSidebarCollapsed(isCollapsed) {
    const workspace = document.getElementById('admin-workspace');
    const toggleButton = document.getElementById('admin-sidebar-toggle');
    if (!workspace || !toggleButton) return;

    workspace.classList.toggle('is-sidebar-collapsed', isCollapsed);
    toggleButton.classList.toggle('is-sidebar-collapsed', isCollapsed);
    toggleButton.setAttribute('aria-expanded', String(!isCollapsed));
    toggleButton.setAttribute('aria-label', isCollapsed ? '관리 메뉴 펼치기' : '관리 메뉴 접기');
    window.localStorage?.setItem(ADMIN_SIDEBAR_COLLAPSED_STORAGE_KEY, String(isCollapsed));
}

function bindAdminSidebarToggle() {
    const toggleButton = document.getElementById('admin-sidebar-toggle');
    if (!toggleButton) return;

    setAdminSidebarCollapsed(isAdminSidebarCollapsed());
    toggleButton.addEventListener('click', () => {
        const workspace = document.getElementById('admin-workspace');
        setAdminSidebarCollapsed(!workspace?.classList.contains('is-sidebar-collapsed'));
    });

    document.addEventListener('click', (event) => {
        const workspace = document.getElementById('admin-workspace');
        const sidebar = document.getElementById('admin-sidebar');
        const clickedElement = event.target;
        if (!workspace || !sidebar || !(clickedElement instanceof Node)) return;
        if (workspace.classList.contains('is-sidebar-collapsed')) return;
        if (sidebar.contains(clickedElement) || toggleButton.contains(clickedElement)) return;

        setAdminSidebarCollapsed(true);
    });
}


function isUserManagementTab(tabKey) {
    return tabKey === 'users' || tabKey === 'business-users';
}

function getActiveUserManagementTab() {
    const activeTab = getAdminPageState().activeTab;
    return activeTab === 'business-users' ? 'business-users' : 'users';
}

function updateUsersListLabels() {
    const isBusinessUsersTab = getActiveUserManagementTab() === 'business-users';
    const placeholder = isBusinessUsersTab ? '기업 회원 검색' : '일반 회원 검색';
    const loadingText = document.querySelector('#users-loading p');
    const searchInput = document.getElementById('users-search-input');
    const idHeader = document.getElementById('users-id-header');
    const loginIdHeader = document.getElementById('users-login-id-header');
    const balanceHeader = document.getElementById('users-balance-header');

    if (loadingText) loadingText.textContent = isBusinessUsersTab ? '기업 회원 정보를 불러오는 중...' : '일반 회원 정보를 불러오는 중...';
    if (searchInput) {
        searchInput.placeholder = placeholder;
        searchInput.setAttribute('aria-label', placeholder);
    }
    if (idHeader) idHeader.textContent = isBusinessUsersTab ? '기업회원 아이디' : 'ID';
    if (loginIdHeader) loginIdHeader.textContent = isBusinessUsersTab ? '회원번호' : '아이디';
    if (balanceHeader) balanceHeader.textContent = isBusinessUsersTab ? '스탬프' : '포인트';
    renderAdminUserHeaderIndicators();
}

function getAdminPageState() {
    const params = new URLSearchParams(window.location.search);
    const requestedTab = params.get('tab');
    const activeTab = ADMIN_TABS.includes(requestedTab) ? requestedTab : 'stats';
    const editUserId = Number.parseInt(params.get('editUserId') || '', 10);

    return {
        activeTab,
        editUserId: Number.isInteger(editUserId) && editUserId > 0 ? editUserId : null
    };
}

function syncAdminPageState(nextState = {}, { replace = true } = {}) {
    const url = new URL(window.location.href);
    const currentState = getAdminPageState();
    const activeTab = ADMIN_TABS.includes(nextState.activeTab) ? nextState.activeTab : currentState.activeTab;
    const editUserId = Object.prototype.hasOwnProperty.call(nextState, 'editUserId') ? nextState.editUserId : currentState.editUserId;

    if (activeTab && activeTab !== 'stats') url.searchParams.set('tab', activeTab);
    else url.searchParams.delete('tab');

    if (Number.isInteger(editUserId) && editUserId > 0) url.searchParams.set('editUserId', String(editUserId));
    else url.searchParams.delete('editUserId');

    const method = replace ? 'replaceState' : 'pushState';
    window.history[method]({}, '', url);
}


function setAdminBadge(elementId, count) {
    const badge = document.getElementById(elementId);
    if (!badge) return;
    const safeCount = Math.max(0, Number(count) || 0);
    badge.textContent = safeCount > 99 ? '99+' : String(safeCount);
    badge.classList.toggle('hidden', safeCount <= 0);
}

function renderAdminReviewSummary(summary = {}) {
    const pendingInquiries = Math.max(0, Number(summary.pendingInquiries) || 0);
    const pendingBusinessApplications = Math.max(0, Number(summary.pendingBusinessApplications) || 0);
    setAdminBadge('inquiries-tab-badge', pendingInquiries);
    setAdminBadge('business-applications-tab-badge', pendingBusinessApplications);
    setAdminBadge('attendance-comments-tab-badge', summary.reportedAttendanceComments);
    setAdminBadge('stamp-payments-tab-badge', summary.pendingStampRefunds);
}

async function loadAdminReviewSummary() {
    try {
        const summary = await APIClient.get('/admin/review-summary');
        lastAdminReviewSummary = summary;
        renderAdminReviewSummary(summary);
        return summary;
    } catch (error) {
        if (lastAdminReviewSummary) renderAdminReviewSummary(lastAdminReviewSummary);
        return null;
    }
}

async function activateAdminTab(tabKey, options = {}) {
    const { updateHistory = true, replaceHistory = true } = options;
    const resolvedTabKey = ADMIN_TABS.includes(tabKey) ? tabKey : 'stats';
    if (getAdminPageState().activeTab === 'business-ads' && resolvedTabKey !== 'business-ads') {
        await discardPendingBusinessAdImage();
    }
    const tabs = document.querySelectorAll('.admin-tab');
    tabs.forEach((tab) => {
        const isActive = tab.dataset.tab === resolvedTabKey;
        tab.classList.toggle('active', isActive);
        tab.setAttribute('aria-current', isActive ? 'page' : 'false');
    });

    document.querySelectorAll('.tab-pane').forEach((pane) => {
        pane.classList.add('hidden');
        pane.classList.remove('active');
    });
    const activeSectionId = resolvedTabKey === 'business-users' ? 'users-section' : `${resolvedTabKey}-section`;
    const activeSection = document.getElementById(activeSectionId);
    activeSection?.classList.remove('hidden');
    activeSection?.classList.add('active');

    if (updateHistory) {
        syncAdminPageState({
            activeTab: resolvedTabKey,
            editUserId: isUserManagementTab(resolvedTabKey) ? getAdminPageState().editUserId : null
        }, { replace: replaceHistory });
    }

    if (resolvedTabKey === 'stats') await loadStatsDashboard();
    else if (resolvedTabKey === 'posts') await loadPosts();
    else if (resolvedTabKey === 'comments') await loadComments();
    else if (resolvedTabKey === 'attendance-comments') await loadAttendanceCommentsAdmin();
    else if (isUserManagementTab(resolvedTabKey)) await loadUsers();
    else if (resolvedTabKey === 'business-applications') await loadBusinessApplications();
    else if (resolvedTabKey === 'admins') await loadAdmins();
    else if (resolvedTabKey === 'entries') await loadEntries();
    else if (resolvedTabKey === 'posters') await loadPosters();
    else if (resolvedTabKey === 'banner-ads') await loadBannerAdsAdmin();
    else if (resolvedTabKey === 'stamp-payments') await loadStampPaymentsAdmin();
    else if (resolvedTabKey === 'business-ads') await loadBusinessAdsAdmin();
    else if (resolvedTabKey === 'support') await loadSupportArticles();
    else if (resolvedTabKey === 'inquiries') await loadInquiries();
}

if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initAdminPage);
} else {
    initAdminPage();
}

async function initAdminPage() {
    if (!Auth.isAuthenticated()) {
        window.location.href = '/login';
        return;
    }

    try {
        const me = await APIClient.get('/auth/me');
        if (!Auth.isAdminAccount(me)) {
            window.location.replace(NOT_FOUND_PATH);
            return;
        }

        revealAdminPageShell();
        bindCommonEvents();
        isMasterAdmin = String(me.loginId || '').trim().toLowerCase() === 'master';

        const nickname = Auth.resolveNicknameDisplayElement();
        if (nickname) Auth.applyNicknameDisplay(nickname, me);

        await loadAdminReviewSummary();

        const pageState = getAdminPageState();
        await activateAdminTab(pageState.activeTab, { updateHistory: true, replaceHistory: true });

        if (isUserManagementTab(pageState.activeTab) && pageState.editUserId) {
            await openUserEditModal(pageState.editUserId, { syncHistory: false });
        }
    } catch (error) {
        window.location.replace(NOT_FOUND_PATH);
    }
}

function bindCommonEvents() {
    Auth.bindLogoutButton();
    bindAdminSidebarToggle();

    const tabs = document.querySelectorAll('.admin-tab');
    tabs.forEach(tab => {
        tab.addEventListener('click', async () => {
            await activateAdminTab(tab.dataset.tab, { updateHistory: true, replaceHistory: false });
        });
    });

    document.getElementById('stats-retry-btn')?.addEventListener('click', loadStatsDashboard);
    document.getElementById('stats-period-select')?.addEventListener('change', async (event) => {
        ADMIN_DASHBOARD_STATE.period = String(event.target.value || 'daily').toLowerCase();
        await loadStatsDashboard();
    });
    document.getElementById('stats-summary-cards')?.addEventListener('click', handleStatsCardInteraction);
    document.getElementById('stats-summary-cards')?.addEventListener('keydown', handleStatsCardKeyboard);
    document.getElementById('posts-retry-btn')?.addEventListener('click', loadPosts);
    document.getElementById('comments-retry-btn')?.addEventListener('click', loadComments);
    document.getElementById('attendance-comments-retry-btn')?.addEventListener('click', loadAttendanceCommentsAdmin);
    document.getElementById('users-retry-btn')?.addEventListener('click', loadUsers);
    document.getElementById('business-applications-retry-btn')?.addEventListener('click', loadBusinessApplications);
    document.getElementById('admins-retry-btn')?.addEventListener('click', loadAdmins);
    document.getElementById('entries-retry-btn')?.addEventListener('click', loadEntries);
    document.getElementById('entries-retry-btn-secondary')?.addEventListener('click', loadEntries);
    document.getElementById('posters-retry-btn')?.addEventListener('click', loadPosters);
    document.getElementById('business-ads-retry-btn')?.addEventListener('click', loadBusinessAdsAdmin);
    document.getElementById('support-retry-btn')?.addEventListener('click', loadSupportArticles);
    document.getElementById('inquiries-retry-btn')?.addEventListener('click', loadInquiries);

    bindDeleteModalActions();
    bindBusinessDocumentModalActions();
    document.getElementById('user-edit-cancel-btn')?.addEventListener('click', closeUserEditModal);
    document.getElementById('user-edit-cancel-btn-secondary')?.addEventListener('click', closeUserEditModal);
    document.getElementById('user-edit-save-btn')?.addEventListener('click', saveUserDetail);
    document.getElementById('user-message-cancel-btn')?.addEventListener('click', closeUserMessageModal);
    document.getElementById('user-message-send-btn')?.addEventListener('click', sendUserMessage);
    document.getElementById('admin-sent-messages-close-btn')?.addEventListener('click', closeSentMessagesModal);
    document.getElementById('admin-sent-message-edit-cancel-btn')?.addEventListener('click', closeSentMessageEditModal);
    document.getElementById('admin-sent-message-edit-save-btn')?.addEventListener('click', saveSentMessageEdit);
    document.getElementById('admin-user-point-adjustment-btn')?.addEventListener('click', adjustUserPoints);
    document.getElementById('admin-user-stamp-adjustment-btn')?.addEventListener('click', adjustUserStamps);
    bindUserEditForm();
    bindAdminListControls();

    document.getElementById('support-category')?.addEventListener('change', async (event) => {
        currentSupportCategory = event.target.value;
        await loadSupportArticles();
    });
    document.getElementById('support-cancel-btn')?.addEventListener('click', closeSupportModal);
    document.getElementById('support-save-btn')?.addEventListener('click', saveSupportArticle);

    document.getElementById('posters-save-btn')?.addEventListener('click', savePoster);
    document.getElementById('posters-cancel-btn')?.addEventListener('click', resetPosterEditor);
    document.getElementById('business-ads-save-btn')?.addEventListener('click', saveBusinessAdAdmin);
    document.getElementById('business-ads-cancel-btn')?.addEventListener('click', resetBusinessAdEditor);
    document.getElementById('business-ads-image-upload-btn')?.addEventListener('click', uploadBusinessAdImage);
    document.getElementById('entry-store-select')?.addEventListener('change', async (event) => {
        currentEntryStoreNo = Number.parseInt(event.target.value || '', 10);
        resetEntryEditor();
        await loadEntries();
    });
    document.getElementById('entry-save-btn')?.addEventListener('click', saveEntry);
    document.getElementById('entry-cancel-btn')?.addEventListener('click', resetEntryEditor);

    document.getElementById('inquiries-status')?.addEventListener('change', async (event) => {
        currentInquiryStatus = event.target.value || '';
        await loadInquiries();
        await loadAdminReviewSummary();
    });
    document.getElementById('inquiry-answer-cancel-btn')?.addEventListener('click', closeInquiryAnswerModal);
    document.getElementById('inquiry-answer-save-btn')?.addEventListener('click', saveInquiryAnswer);
    resetBusinessAdEditor();

    if (!isGlobalAdminClickBound) {
        document.addEventListener('click', handleGlobalAdminClick);
        isGlobalAdminClickBound = true;
    }
}

function bindDeleteModalActions() {
    if (isDeleteModalActionBound) return;
    isDeleteModalActionBound = true;

    document.addEventListener('click', async (event) => {
        const cancelButton = event.target.closest('#delete-cancel-btn');
        if (cancelButton) {
            event.preventDefault();
            closeDeleteModal();
            return;
        }

        const confirmButton = event.target.closest('#delete-confirm-btn');
        if (confirmButton) {
            event.preventDefault();
            await confirmDelete();
        }
    });
}


function bindBusinessDocumentModalActions() {
    if (isBusinessDocumentModalActionBound) return;
    isBusinessDocumentModalActionBound = true;

    document.addEventListener('click', (event) => {
        const closeButton = event.target.closest('#business-document-close-btn, #business-document-x-close-btn');
        if (!closeButton) return;

        event.preventDefault();
        closeBusinessDocumentModal();
    });
}

function bindAdminListControls() {
    Object.entries(ADMIN_SEARCH_PLACEHOLDERS).forEach(([prefix, placeholder]) => {
        const input = document.getElementById(`${prefix}-search-input`);
        const typeSelect = document.getElementById(`${prefix}-search-type`);
        if (!input || input.dataset.bound === 'true') return;

        updateAdminSearchInput(prefix, placeholder);
        input.addEventListener('input', () => {
            ADMIN_LIST_STATE[prefix].query = input.value || '';
            ADMIN_LIST_STATE[prefix].page = 1;
            renderAdminList(prefix);
        });

        if (typeSelect && typeSelect.dataset.bound !== 'true') {
            const availableTypes = ADMIN_SEARCH_TYPE_OPTIONS[prefix];
            const nextSearchType = availableTypes?.[typeSelect.value] ? typeSelect.value : Object.keys(availableTypes || {})[0];
            if (nextSearchType) {
                typeSelect.value = nextSearchType;
                ADMIN_LIST_STATE[prefix].searchType = nextSearchType;
                updateAdminSearchInput(prefix, placeholder);
            }

            typeSelect.addEventListener('change', () => {
                const resolvedSearchType = availableTypes?.[typeSelect.value] ? typeSelect.value : 'post';
                ADMIN_LIST_STATE[prefix].searchType = resolvedSearchType;
                ADMIN_LIST_STATE[prefix].page = 1;
                updateAdminSearchInput(prefix, placeholder);
                renderAdminList(prefix);
            });
            typeSelect.dataset.bound = 'true';
        }

        input.dataset.bound = 'true';
    });
    bindAdminUserListFilters();
}

function getAdminListState(prefix) {
    return ADMIN_LIST_STATE[prefix] || { items: [], query: '', page: 1 };
}

function getAdminSearchConfig(prefix) {
    const searchTypes = ADMIN_SEARCH_TYPE_OPTIONS[prefix];
    if (!searchTypes) return null;

    const state = getAdminListState(prefix);
    const searchType = searchTypes[state.searchType] ? state.searchType : Object.keys(searchTypes)[0];
    return searchTypes[searchType] || null;
}

function updateAdminSearchInput(prefix, fallbackPlaceholder = '') {
    const input = document.getElementById(`${prefix}-search-input`);
    if (!input) return;

    const config = getAdminSearchConfig(prefix);
    const placeholder = config?.placeholder || fallbackPlaceholder;
    input.placeholder = placeholder;
    input.setAttribute('aria-label', placeholder);
}


function parseAdminTargetId(value) {
    if (Number.isInteger(value)) return value;
    const raw = String(value ?? '').trim();
    if (!raw) return Number.NaN;

    const direct = Number.parseInt(raw, 10);
    if (Number.isInteger(direct)) return direct;

    const matched = raw.match(/(\d+)(?!.*\d)/);
    if (!matched) return Number.NaN;

    return Number.parseInt(matched[1], 10);
}

function normalizeAdminSearchValue(value) {
    return String(value || '').trim().toLowerCase();
}

function adminListMatchesQuery(item, query, fields = []) {
    if (!query) return true;
    return fields.some((field) => {
        const value = typeof field === 'function' ? field(item) : item?.[field];
        return normalizeAdminSearchValue(value).includes(query);
    });
}

function getAdminFilteredItems(prefix) {
    const state = getAdminListState(prefix);
    const query = normalizeAdminSearchValue(state.query);
    const items = Array.isArray(state.items) ? state.items : [];

    const matchers = {
        posts: ['id', 'title', 'authorNickname', 'user_id', 'userId'],
        comments: ['id', 'content', 'authorNickname', 'user_id', 'userId', 'postId', 'post_id'],
        'attendance-comments': ['id', 'workerName', 'content', 'authorLoginId', 'authorNickname', 'storeNo'],
        users: ['id', 'loginId', 'login_id', 'userLoginId', 'name', 'nickname', 'role', 'memberType', 'member_type', 'phone', 'businessCompanyName', 'businessRegistrationNumber', 'businessManagerName', 'businessContactPhone'],
        'business-applications': ['userId', 'loginId', 'nickname', 'companyName', 'businessRegistrationNumber', 'managerName', 'contactPhone', 'userPhone', 'approvalStatus', 'registrationStatus', 'applicationType', (item) => toBusinessApplicationTypeText(item.applicationType), (item) => item.businessInfo?.businessAddress, (item) => item.businessInfo?.businessType],
        admins: ['id', 'loginId', 'nickname', 'role'],
        entries: ['workerName', 'entryId'],
        'banner-auction': ['id', 'ownerUserId', 'businessName', 'loginId', 'nickname', 'storeName', (item) => BANNER_AUCTION_PLACEMENT_LABELS[item.placement], (item) => BANNER_AUCTION_STATUS_LABELS[item.status]],
        'stamp-payments': ['orderId', 'mulNo', 'userId', 'loginId', 'nickname', 'planName', 'accountHolder', 'vbankAccount'],
        'business-ads': ['id', 'ownerUserId', 'ownerLoginId', 'ownerNickname', 'ownerCompanyName', 'businessName', 'title', 'region', 'district', 'category', 'planType', 'registrationStatus'],
        support: ['id', 'title', 'category', 'sourceType'],
        inquiries: ['id', 'title', 'userNickname', 'userLoginId', 'userId', 'type', 'status', (item) => item.target?.postTitle, (item) => item.target?.content, 'targetId', 'targetType']
    };

    const searchConfig = getAdminSearchConfig(prefix);
    const fields = searchConfig?.matcher || matchers[prefix] || [];

    const queryMatchedItems = items.filter((item) => adminListMatchesQuery(item, query, fields));
    if (prefix === 'users') {
        const activeUserTab = getActiveUserManagementTab();
        const tabItems = queryMatchedItems.filter((item) => {
            const memberType = String(item?.memberType || item?.member_type || 'MEMBER').toUpperCase();
            return activeUserTab === 'business-users' ? memberType === 'BUSINESS' : memberType !== 'BUSINESS';
        });
        return sortAdminUsers(filterAdminUsersByOptions(tabItems, state), state.sort, activeUserTab);
    }

    return queryMatchedItems;
}

function getAdminPagination(prefix) {
    const filteredItems = getAdminFilteredItems(prefix);
    const state = getAdminListState(prefix);
    const totalPages = Math.max(1, Math.ceil(filteredItems.length / ADMIN_PAGE_SIZE));
    const page = Math.min(Math.max(1, state.page || 1), totalPages);
    state.page = page;
    const startIndex = (page - 1) * ADMIN_PAGE_SIZE;

    return {
        filteredItems,
        pageItems: filteredItems.slice(startIndex, startIndex + ADMIN_PAGE_SIZE),
        page,
        totalPages
    };
}

function updateAdminTotal(prefix, total) {
    const totalElement = document.getElementById(`${prefix}-total`);
    if (totalElement) totalElement.textContent = Number(total || 0).toLocaleString();
}

function renderAdminPagination(prefix, totalPages, currentPage) {
    const container = document.getElementById(`${prefix}-pagination`);
    if (!container) return;

    if (totalPages <= 1) {
        container.classList.add('hidden');
        container.innerHTML = '';
        return;
    }

    const startPage = Math.max(1, currentPage - 2);
    const endPage = Math.min(totalPages, startPage + 4);
    const pages = [];
    for (let page = startPage; page <= endPage; page += 1) {
        pages.push(`
            <button type="button" class="btn btn-sm ${page === currentPage ? 'btn-primary' : 'btn-outline'}" data-admin-page="${page}" data-admin-page-prefix="${prefix}">
                ${page}
            </button>
        `);
    }

    container.classList.remove('hidden');
    container.innerHTML = `
        <button type="button" class="btn btn-sm btn-outline" data-admin-page="${currentPage - 1}" data-admin-page-prefix="${prefix}" ${currentPage <= 1 ? 'disabled' : ''}>이전</button>
        <div class="admin-pagination__pages">${pages.join('')}</div>
        <button type="button" class="btn btn-sm btn-outline" data-admin-page="${currentPage + 1}" data-admin-page-prefix="${prefix}" ${currentPage >= totalPages ? 'disabled' : ''}>다음</button>
    `;
}

function renderAdminList(prefix) {
    if (prefix === 'posts') renderPostsTable();
    else if (prefix === 'comments') renderCommentsTable();
    else if (prefix === 'attendance-comments') renderAttendanceCommentsAdminTable();
    else if (prefix === 'users') renderUsersTable();
    else if (prefix === 'business-applications') renderBusinessApplicationsTable();
    else if (prefix === 'entries') renderEntriesTable();
    else if (prefix === 'banner-auction') renderBannerAuctionAdmin();
    else if (prefix === 'stamp-payments') renderStampPaymentsAdmin();
    else if (prefix === 'business-ads') renderBusinessAdsAdminTable();
    else if (prefix === 'support') renderSupportTable();
    else if (prefix === 'inquiries') renderInquiriesTable();
}

function formatStatsNumber(value) {
    return Number(value || 0).toLocaleString();
}

function getBoardTypeLabel(boardType) {
    const labels = {
        FREE: '자유',
        ANON: '익명',
        REVIEW: '후기',
        STORY: '썰',
        ATTENDANCE: '출석',
        QUESTION: '질문',
        NEWS: '최신정보(뉴스)',
        PROMOTION: '홍보'
    };
    return labels[String(boardType || '').toUpperCase()] || (boardType || '기타');
}

function renderStatsSummaryCards(summary) {
    const container = document.getElementById('stats-summary-cards');
    if (!container || !summary) return;

    const cards = [
        { label: '전체 방문자수', value: summary.totalVisitors, delta: `오늘 ${formatStatsNumber(summary.todayVisitors)}명`, metricKey: 'visitors' },
        { label: '전체 접속량', value: summary.totalPageViews, delta: `오늘 ${formatStatsNumber(summary.todayPageViews)}회`, metricKey: 'pageViews' },
        { label: '전체 게시글', value: summary.totalPosts, delta: `오늘 ${formatStatsNumber(summary.todayPosts)}건`, metricKey: 'posts' },
        { label: '전체 댓글', value: summary.totalComments, delta: `오늘 ${formatStatsNumber(summary.todayComments)}건`, metricKey: 'comments' },
        { label: '전체 회원', value: summary.totalUsers, delta: `오늘 가입 ${formatStatsNumber(summary.todaySignups)}명`, metricKey: 'signups' }
    ];

    container.innerHTML = cards.map((card) => `
        <article class="admin-stats-card ${ADMIN_DASHBOARD_STATE.selectedMetric === card.metricKey ? 'is-active' : ''}" data-admin-stats-metric="${card.metricKey}" role="button" tabindex="0" aria-label="${card.label} 기준 대시보드 보기">
            <span class="admin-stats-card__label">${card.label}</span>
            <strong class="admin-stats-card__value">${formatStatsNumber(card.value)}</strong>
            <span class="admin-stats-card__delta">${card.delta}</span>
        </article>
    `).join('');
}

function getStatsMetricMeta(metricKey = ADMIN_DASHBOARD_STATE.selectedMetric) {
    return ADMIN_STATS_METRIC_META[metricKey] || ADMIN_STATS_METRIC_META.visitors;
}

function renderStatsChart(dailyStats) {
    const container = document.getElementById('stats-chart');
    if (!container) return;

    const items = Array.isArray(dailyStats) ? dailyStats : [];
    const metric = getStatsMetricMeta();
    if (!items.length) {
        container.innerHTML = '<p class="text-muted">표시할 통계 데이터가 없습니다.</p>';
        return;
    }

    const maxValue = Math.max(...items.map((item) => Number(item[metric.key] || 0)), 1);

    container.innerHTML = items.map((item) => {
        const dateLabel = sanitizeHTML(item.label || String(item.date || '').slice(5).replace('-', '.'));
        const value = Number(item[metric.key] || 0);
        return `
            <div class="admin-stats-chart-row">
                <strong>${dateLabel}</strong>
                <div class="admin-stats-bar-track">
                    <div class="admin-stats-bar-group">
                        <div class="admin-stats-bar ${metric.colorClass}" title="${metric.label} ${formatStatsNumber(value)}">
                            <span style="width:${Math.max(8, (value / maxValue) * 100)}%"></span>
                        </div>
                    </div>
                </div>
                <div class="admin-stats-chart-meta">${metric.label} ${formatStatsNumber(value)}${metric.unit}</div>
            </div>
        `;
    }).join('');
}

function renderBoardStats(boardStats) {
    const container = document.getElementById('stats-board-list');
    if (!container) return;

    const items = Array.isArray(boardStats) ? boardStats : [];
    if (!items.length) {
        container.innerHTML = '<p class="text-muted">게시판 통계가 없습니다.</p>';
        return;
    }

    container.innerHTML = items.map((item) => `
        <div class="admin-stats-board-item">
            <div>
                <strong>${sanitizeHTML(getBoardTypeLabel(item.boardType))}</strong>
                <span>오늘 ${formatStatsNumber(item.todayPosts)}건 작성</span>
            </div>
            <strong>${formatStatsNumber(item.totalPosts)}건</strong>
        </div>
    `).join('');
}

function renderStatsDailyTable(dailyStats) {
    const tbody = document.getElementById('stats-daily-tbody');
    if (!tbody) return;

    const items = Array.isArray(dailyStats) ? dailyStats : [];
    const metric = getStatsMetricMeta();
    const valueHeader = document.querySelector('#stats-section table thead th:last-child');
    if (valueHeader) valueHeader.textContent = metric.label;

    if (!items.length) {
        tbody.innerHTML = '<tr><td colspan="2">표시할 통계 데이터가 없습니다.</td></tr>';
        return;
    }

    tbody.innerHTML = items.map((item) => `
        <tr>
            <td>${sanitizeHTML(item.label || item.date)}</td>
            <td>${formatStatsNumber(item[metric.key])}${metric.unit}</td>
        </tr>
    `).join('');
}

function renderStatsPeriodMeta(period = 'daily') {
    const meta = ADMIN_STATS_PERIOD_META[period] || ADMIN_STATS_PERIOD_META.daily;
    const metric = getStatsMetricMeta();
    const caption = document.getElementById('stats-period-caption');
    const title = document.getElementById('stats-period-title');
    const tableCaption = document.getElementById('stats-table-caption');
    const tableTitle = document.getElementById('stats-table-title');
    const periodSelect = document.getElementById('stats-period-select');

    if (caption) caption.textContent = meta.caption;
    if (title) title.textContent = `${metric.label} (${period === 'daily' ? '일별' : period === 'weekly' ? '주별' : period === 'monthly' ? '월별' : '연도별'})`;
    if (tableCaption) tableCaption.textContent = meta.tableCaption;
    if (tableTitle) tableTitle.textContent = meta.tableTitle;
    if (periodSelect) periodSelect.value = period;
}

function renderStatsDashboard() {
    renderStatsPeriodMeta(ADMIN_DASHBOARD_STATE.period);
    renderStatsSummaryCards(ADMIN_DASHBOARD_STATE.summary);
    renderStatsChart(ADMIN_DASHBOARD_STATE.series);
    renderBoardStats(ADMIN_DASHBOARD_STATE.boardStats);
    renderStatsDailyTable(ADMIN_DASHBOARD_STATE.series);
}

async function handleGlobalAdminClick(event) {
    const editSentMessageButton = event.target.closest('[data-edit-sent-message]');
    if (editSentMessageButton) {
        event.preventDefault();
        openSentMessageEditModal({
            id: Number.parseInt(editSentMessageButton.dataset.editSentMessage || '', 10),
            title: editSentMessageButton.dataset.messageTitle || '',
            content: editSentMessageButton.dataset.messageContent || ''
        });
        return;
    }

    const deleteSentMessageButton = event.target.closest('[data-delete-sent-message]');
    if (deleteSentMessageButton) {
        event.preventDefault();
        await deleteSentMessage(Number.parseInt(deleteSentMessageButton.dataset.deleteSentMessage || '', 10));
        return;
    }

    const sentMessagesPageButton = event.target.closest('[data-sent-messages-page]');
    if (sentMessagesPageButton && !sentMessagesPageButton.disabled) {
        event.preventDefault();
        const nextPage = Number.parseInt(sentMessagesPageButton.dataset.sentMessagesPage || '', 10);
        if (Number.isInteger(nextPage) && nextPage > 0) await loadSentMessages(nextPage);
        return;
    }

    const pageButton = event.target.closest('[data-admin-page]');
    if (pageButton) {
        event.preventDefault();
        const prefix = pageButton.dataset.adminPagePrefix;
        const nextPage = Number.parseInt(pageButton.dataset.adminPage || '', 10);
        if (prefix && Number.isInteger(nextPage) && nextPage > 0 && ADMIN_LIST_STATE[prefix]) {
            ADMIN_LIST_STATE[prefix].page = nextPage;
            renderAdminList(prefix);
        }
        return;
    }

    const supportNewButton = event.target.closest('#support-new-btn');
    if (supportNewButton) {
        event.preventDefault();
        const category = encodeURIComponent(currentSupportCategory || 'NOTICE');
        window.location.href = `/admin/support/create?category=${category}`;
        return;
    }

    const actionButton = event.target.closest('[data-admin-action]');
    if (!actionButton) return;

    if (actionButton.dataset.adminAction === 'toggle-activity-list') {
        event.preventDefault();
        toggleAdminActivityList(actionButton);
        return;
    }

    await handleAdminTableActionClick(event);
}

function setAdminStatsMetric(metricKey) {
    if (!Object.prototype.hasOwnProperty.call(ADMIN_STATS_METRIC_META, metricKey)) return;
    ADMIN_DASHBOARD_STATE.selectedMetric = metricKey;
    renderStatsDashboard();
}

function handleStatsCardInteraction(event) {
    const card = event.target.closest('[data-admin-stats-metric]');
    if (!card) return;
    setAdminStatsMetric(String(card.dataset.adminStatsMetric || 'visitors'));
}

function handleStatsCardKeyboard(event) {
    if (event.key !== 'Enter' && event.key !== ' ') return;
    const card = event.target.closest('[data-admin-stats-metric]');
    if (!card) return;
    event.preventDefault();
    setAdminStatsMetric(String(card.dataset.adminStatsMetric || 'visitors'));
}

async function loadPosts() {
    toggleLoading('posts', true);
    try {
        const response = await APIClient.get('/admin/posts');
        ADMIN_LIST_STATE.posts.items = response.content || [];
        renderPostsTable();
        showContent('posts');
    } catch (error) {
        showError('posts', error.message || '게시글을 불러오지 못했습니다.');
    }
}

async function loadComments() {
    toggleLoading('comments', true);
    try {
        const response = await APIClient.get('/admin/comments');
        ADMIN_LIST_STATE.comments.items = response.content || [];
        renderCommentsTable();
        showContent('comments');
    } catch (error) {
        showError('comments', error.message || '댓글을 불러오지 못했습니다.');
    }
}

async function loadAttendanceCommentsAdmin() {
    toggleLoading('attendance-comments', true);
    try {
        const response = await APIClient.get('/admin/attendance-comments');
        ADMIN_LIST_STATE['attendance-comments'].items = response.content || [];
        renderAttendanceCommentsAdminTable();
        showContent('attendance-comments');
        await loadAdminReviewSummary();
    } catch (error) {
        showError('attendance-comments', error.message || '출근자 코멘트를 불러오지 못했습니다.');
    }
}

async function loadUsers() {
    updateUsersListLabels();
    toggleLoading('users', true);
    try {
        const response = await APIClient.get('/admin/users');
        ADMIN_LIST_STATE.users.items = response.content || [];
        renderUsersTable();
        showContent('users');
    } catch (error) {
        showError('users', error.message || '회원 목록을 불러오지 못했습니다.');
    }
}

async function loadBusinessApplications() {
    toggleLoading('business-applications', true);
    try {
        const response = await APIClient.get('/admin/business-applications');
        ADMIN_LIST_STATE['business-applications'].items = response.content || [];
        renderBusinessApplicationsTable();
        await loadAdminReviewSummary();
        showContent('business-applications');
    } catch (error) {
        showError('business-applications', error.message || '기업회원 신청서를 불러오지 못했습니다.');
    }
}

async function loadAdmins() {
    toggleLoading('admins', true);
    try {
        const response = await APIClient.get('/admin/admins');
        ADMIN_LIST_STATE.admins.items = response.content || [];
        renderAdminsTable();
        showContent('admins');
    } catch (error) {
        showError('admins', error.message || '관리자 목록을 불러오지 못했습니다.');
    }
}

async function loadStatsDashboard() {
    toggleLoading('stats', true);
    try {
        const response = await APIClient.get('/admin/stats/dashboard', { rangeDays: ADMIN_STATS_RANGE_DAYS, period: ADMIN_DASHBOARD_STATE.period });
        ADMIN_DASHBOARD_STATE.summary = response.summary || null;
        ADMIN_DASHBOARD_STATE.daily = response.daily || [];
        ADMIN_DASHBOARD_STATE.series = response.series || response.daily || [];
        ADMIN_DASHBOARD_STATE.period = String(response.period || ADMIN_DASHBOARD_STATE.period || 'daily').toLowerCase();
        ADMIN_DASHBOARD_STATE.boardStats = response.boardStats || [];
        renderStatsDashboard();
        showContent('stats');
    } catch (error) {
        showError('stats', error.message || '통계 정보를 불러오지 못했습니다.');
    }
}

function setEntryHelpMessage(message, color = '#6c757d') {
    const help = document.getElementById('entry-form-help');
    if (!help) return;
    help.textContent = message;
    help.style.color = color;
}

function renderEntryStoreOptions() {
    const select = document.getElementById('entry-store-select');
    if (!select) return;

    if (!entryStores.length) {
        select.innerHTML = '<option value="">매장 없음</option>';
        select.disabled = true;
        currentEntryStoreNo = null;
        return;
    }

    if (!entryStores.some((store) => store.storeNo === currentEntryStoreNo)) {
        currentEntryStoreNo = entryStores[0].storeNo;
    }

    select.disabled = false;
    select.innerHTML = entryStores.map((store) => `
        <option value="${store.storeNo}" ${store.storeNo === currentEntryStoreNo ? 'selected' : ''}>${sanitizeHTML(store.storeName)}</option>
    `).join('');
}

async function ensureEntryStoresLoaded() {
    const response = await APIClient.get('/admin/entries/stores');
    entryStores = (response.content || []).map((store) => ({
        storeNo: Number.parseInt(store.storeNo, 10),
        storeName: String(store.storeName || '').trim()
    })).filter((store) => Number.isInteger(store.storeNo) && store.storeName);
    renderEntryStoreOptions();
}

function resetEntryEditor() {
    editingEntryId = null;
    const input = document.getElementById('entry-name-input');
    const saveButton = document.getElementById('entry-save-btn');
    const cancelButton = document.getElementById('entry-cancel-btn');
    const title = document.getElementById('entry-editor-title');

    if (input) input.value = '';
    if (saveButton) saveButton.textContent = '추가';
    if (cancelButton) cancelButton.classList.add('hidden');
    if (title) title.textContent = '새 엔트리 추가';
    setEntryHelpMessage('');
}

function startEntryEdit(entry) {
    editingEntryId = entry.entryId;
    const input = document.getElementById('entry-name-input');
    const saveButton = document.getElementById('entry-save-btn');
    const cancelButton = document.getElementById('entry-cancel-btn');
    const title = document.getElementById('entry-editor-title');

    if (input) {
        input.value = entry.workerName || '';
        input.focus();
    }
    if (saveButton) saveButton.textContent = '수정 저장';
    if (cancelButton) cancelButton.classList.remove('hidden');
    if (title) title.textContent = '엔트리 수정';
    setEntryHelpMessage(`"${entry.workerName || ''}" 항목을 수정 중입니다.`);
}

async function loadEntries() {
    toggleLoading('entries', true);

    try {
        await ensureEntryStoresLoaded();

        if (!currentEntryStoreNo) {
            const tbody = document.getElementById('entries-tbody');
            ADMIN_LIST_STATE.entries.items = [];
            updateAdminTotal('entries', 0);
            renderAdminPagination('entries', 1, 1);
            if (tbody) tbody.innerHTML = '<tr><td colspan="5">관리할 매장이 없습니다.</td></tr>';
            showContent('entries');
            return;
        }

        const response = await APIClient.get('/admin/entries', { storeNo: currentEntryStoreNo });
        ADMIN_LIST_STATE.entries.items = response.content || [];
        renderEntriesTable();
        showContent('entries');
    } catch (error) {
        showError('entries', error.message || '엔트리 목록을 불러오지 못했습니다.');
    }
}

async function saveEntry() {
    const input = document.getElementById('entry-name-input');
    const saveButton = document.getElementById('entry-save-btn');
    const workerName = input?.value?.trim() || '';

    if (!currentEntryStoreNo) {
        setEntryHelpMessage('먼저 매장을 선택해주세요.', '#dc3545');
        return;
    }

    if (!workerName) {
        setEntryHelpMessage('엔트리 이름을 입력해주세요.', '#dc3545');
        return;
    }

    try {
        if (saveButton) saveButton.disabled = true;
        setEntryHelpMessage(editingEntryId ? '엔트리를 수정하는 중입니다...' : '엔트리를 추가하는 중입니다...');

        if (editingEntryId) {
            await APIClient.put(`/admin/entries/${encodeURIComponent(editingEntryId)}`, { workerName });
        } else {
            await APIClient.post('/admin/entries', { storeNo: currentEntryStoreNo, workerName });
        }

        resetEntryEditor();
        await loadEntries();
    } catch (error) {
        setEntryHelpMessage(error.message || '엔트리 저장에 실패했습니다.', '#dc3545');
    } finally {
        if (saveButton) saveButton.disabled = false;
    }
}

function renderPostsTable() {
    const tbody = document.getElementById('posts-tbody');
    if (!tbody) return;

    const { filteredItems, pageItems, page, totalPages } = getAdminPagination('posts');
    updateAdminTotal('posts', filteredItems.length);

    if (!pageItems.length) {
        tbody.innerHTML = `<tr><td colspan="8">${filteredItems.length ? '현재 페이지에 표시할 게시글이 없습니다.' : '게시글이 없습니다.'}</td></tr>`;
    } else {
        tbody.innerHTML = pageItems.map((post) => {
            const isHidden = isHiddenPost(post);
            return `
                <tr class="${getAdminPostRowClass(post)}">
                    <td>${post.id}</td>
                    <td>
                        <div class="admin-comment-cell">
                            <div class="admin-comment-flags">${renderAdminPostFlags(post)}</div>
                            <a href="${createPostDetailPath(post)}" target="_blank">${sanitizeHTML(post.title || '')}</a>
                        </div>
                    </td>
                    <td>${sanitizeHTML(post.authorNickname || `사용자#${post.user_id || post.userId}`)}</td>
                    <td>${formatDate(post.createdAt || post.created_at)}</td>
                    <td>${post.likeCount || 0}</td>
                    <td>${post.commentCount || 0}</td>
                    <td>
                        <button class="btn btn-sm ${isHidden ? 'btn-outline' : 'btn-secondary'}" type="button" data-admin-action="toggle-hide" data-target-type="post" data-target-id="${post.id}" data-current-hidden="${isHidden ? 'true' : 'false'}">${isHidden ? '가리기 해제' : '가리기'}</button>
                    </td>
                </tr>
            `;
        }).join('');
        bindAdminHideToggleButtons(tbody);
    }

    renderAdminPagination('posts', totalPages, page);
}

function renderCommentsTable() {
    const tbody = document.getElementById('comments-tbody');
    if (!tbody) return;

    const { filteredItems, pageItems, page, totalPages } = getAdminPagination('comments');
    updateAdminTotal('comments', filteredItems.length);

    if (!pageItems.length) {
        tbody.innerHTML = `<tr><td colspan="6">${filteredItems.length ? '현재 페이지에 표시할 댓글이 없습니다.' : '댓글이 없습니다.'}</td></tr>`;
    } else {
        tbody.innerHTML = pageItems.map((comment) => {
            const isHidden = isHiddenComment(comment);
            return `
                <tr class="${getAdminCommentRowClass(comment)}">
                    <td>${comment.id}</td>
                    <td>
                        <div class="admin-comment-cell">
                            <div class="admin-comment-flags">${renderAdminCommentFlags(comment)}</div>
                            <div class="admin-comment-text">${renderLinkedText((comment.content || '').slice(0, 100))}</div>
                        </div>
                    </td>
                    <td><a href="${createPostDetailPath(comment.postId || comment.post_id, comment.postTitle)}" target="_blank">게시글 보기</a></td>
                    <td>${sanitizeHTML(comment.authorNickname || `사용자#${comment.user_id || comment.userId}`)}</td>
                    <td>${formatDate(comment.createdAt || comment.created_at)}</td>
                    <td><button class="btn btn-sm ${isHidden ? 'btn-outline' : 'btn-secondary'}" type="button" data-admin-action="toggle-hide" data-target-type="comment" data-target-id="${comment.id}" data-current-hidden="${isHidden ? 'true' : 'false'}">${isHidden ? '가리기 해제' : '가리기'}</button></td>
                </tr>
            `;
        }).join('');
        bindAdminHideToggleButtons(tbody);
    }

    renderAdminPagination('comments', totalPages, page);
}


function renderAttendanceCommentsAdminTable() {
    const tbody = document.getElementById('attendance-comments-tbody');
    if (!tbody) return;
    const state = getAdminListState('attendance-comments');
    const groupedComments = Array.from(getAdminFilteredItems('attendance-comments').reduce((groups, comment) => {
        const key = `${comment.storeNo}:${comment.workerName}`;
        if (!groups.has(key)) groups.set(key, { key, storeNo: comment.storeNo, workerName: comment.workerName, comments: [] });
        groups.get(key).comments.push(comment);
        return groups;
    }, new Map()).values());
    const totalPages = Math.max(1, Math.ceil(groupedComments.length / ADMIN_PAGE_SIZE));
    const page = Math.min(Math.max(1, state.page || 1), totalPages);
    state.page = page;
    const pageGroups = groupedComments.slice((page - 1) * ADMIN_PAGE_SIZE, page * ADMIN_PAGE_SIZE);
    updateAdminTotal('attendance-comments', groupedComments.length);
    tbody.innerHTML = pageGroups.length ? pageGroups.map((group) => {
        const isExpanded = state.expandedWorkers?.has(group.key) || false;
        const reportCount = group.comments.reduce((total, comment) => total + Number(comment.reportCount || 0), 0);
        const pendingReportCount = group.comments.reduce((total, comment) => total + Number(comment.pendingReportCount || 0), 0);
        const latestCreatedAt = group.comments.reduce((latest, comment) => !latest || new Date(comment.createdAt) > new Date(latest) ? comment.createdAt : latest, null);
        return `
            <tr class="admin-attendance-worker-row ${pendingReportCount ? 'admin-row--reported' : ''}">
                <td><strong>${sanitizeHTML(group.workerName)}</strong> <small>#${Number(group.storeNo)}</small></td>
                <td>${group.comments.length}건</td>
                <td>${formatDate(latestCreatedAt)}</td>
                <td>${reportCount ? `<strong class="${pendingReportCount ? 'text-danger' : ''}">${reportCount}건${pendingReportCount ? ` (미확인 ${pendingReportCount}건)` : ' (확인됨)'}</strong>` : '없음'}</td>
                <td><button class="btn btn-sm btn-outline" type="button" data-attendance-worker-toggle="${sanitizeHTML(group.key)}" aria-expanded="${isExpanded}">${isExpanded ? '접기' : '코멘트 확인'}</button></td>
            </tr>
            <tr class="admin-attendance-comments-detail ${isExpanded ? '' : 'hidden'}">
                <td colspan="5">
                    <div class="admin-attendance-comments-detail__inner">
                        <table class="admin-table admin-attendance-comments-detail__table">
                            <thead><tr><th>작성자</th><th>내용</th><th>작성일</th><th>신고</th><th>관리</th></tr></thead>
                            <tbody>${group.comments.map((comment) => `
                                <tr class="${comment.pendingReportCount ? 'admin-row--reported' : ''}">
                                    <td>${sanitizeHTML(comment.authorNickname)}<br><small>${sanitizeHTML(comment.authorLoginId)}</small></td>
                                    <td>${sanitizeHTML(comment.content)}${comment.isDeleted ? '<br><strong class="text-danger">작성자 삭제</strong>' : (comment.isHidden ? '<br><small>가려짐</small>' : '')}</td>
                                    <td>${formatDate(comment.createdAt)}</td>
                                    <td>${comment.reportCount ? `<strong class="${comment.pendingReportCount ? 'text-danger' : ''}">${comment.reportCount}건${comment.pendingReportCount ? '' : ' (확인됨)'}</strong>` : '없음'}</td>
                                    <td>${comment.isDeleted ? '삭제됨' : `<button class="btn btn-sm ${comment.isHidden ? 'btn-outline' : 'btn-secondary'}" type="button" data-admin-action="toggle-hide" data-target-type="attendance-comment" data-target-id="${comment.id}" data-current-hidden="${comment.isHidden ? 'true' : 'false'}">${comment.isHidden ? '가리기 해제' : '가리기'}</button>${comment.pendingReportCount ? ` <button class="btn btn-sm btn-primary" type="button" data-attendance-comment-resolve="${comment.id}">신고 확인</button>` : ''}`}</td>
                                </tr>`).join('')}</tbody>
                        </table>
                    </div>
                </td>
            </tr>`;
    }).join('') : '<tr><td colspan="5">출근자 코멘트가 없습니다.</td></tr>';
    tbody.querySelectorAll('[data-attendance-worker-toggle]').forEach((button) => {
        button.addEventListener('click', () => {
            if (!(state.expandedWorkers instanceof Set)) state.expandedWorkers = new Set();
            const key = button.dataset.attendanceWorkerToggle;
            if (state.expandedWorkers.has(key)) state.expandedWorkers.delete(key);
            else state.expandedWorkers.add(key);
            renderAttendanceCommentsAdminTable();
        });
    });
    bindAdminHideToggleButtons(tbody);
    tbody.querySelectorAll('[data-attendance-comment-resolve]').forEach((button) => {
        button.addEventListener('click', async () => {
            button.disabled = true;
            button.textContent = '처리 중...';
            try {
                await APIClient.put(`/admin/attendance-comments/${button.dataset.attendanceCommentResolve}/resolve-reports`);
                await Promise.all([loadAttendanceCommentsAdmin(), loadAdminReviewSummary()]);
            } catch (error) {
                button.disabled = false;
                button.textContent = '신고 확인';
                alert(error.message || '신고를 확인 처리하지 못했습니다.');
            }
        });
    });
    renderAdminPagination('attendance-comments', totalPages, page);
}


function toBusinessApplicationTypeText(type) {
    const normalized = String(type || '').toUpperCase();
    if (normalized === 'MODIFICATION') return '수정 신청';
    if (normalized === 'APPROVED') return '승인 완료';
    return '신규 신청';
}

function renderBusinessApplicationTypeBadge(type) {
    const normalized = String(type || '').toUpperCase();
    const className = normalized === 'MODIFICATION'
        ? 'is-modification'
        : (normalized === 'APPROVED' ? 'is-approved' : 'is-new');
    return `<span class="admin-business-application-type ${className}">${toBusinessApplicationTypeText(type)}</span>`;
}

function toBusinessApplicationStatusLabel(status) {
    const normalized = String(status || '').toUpperCase();
    if (normalized === 'APPROVED') return '<span class="admin-inquiry-meta-status is-completed">승인</span>';
    if (normalized === 'REJECTED') return '<span class="admin-inquiry-meta-status is-rejected">반려</span>';
    return '<span class="admin-inquiry-meta-status">검토중</span>';
}

function renderBusinessRejectionHistories(histories = []) {
    if (!Array.isArray(histories) || histories.length === 0) {
        return '<span class="text-muted text-sm">반려 이력 없음</span>';
    }

    const latestHistory = histories[0] || {};
    const latestDate = formatDate(latestHistory.createdAt);
    const historyCountText = `반려 이력 ${histories.length}건`;

    return `
        <details class="admin-business-rejection-history-panel">
            <summary class="admin-business-rejection-history-summary">
                <span>${historyCountText}</span>
                <small>최근 ${latestDate}</small>
            </summary>
            <ul class="admin-business-rejection-history">
                ${histories.map((history) => {
                    const reviewer = history.reviewerNickname || history.reviewerLoginId || (history.reviewedBy ? `관리자 #${history.reviewedBy}` : '관리자');
                    return `
                        <li>
                            <strong>${formatDate(history.createdAt)}</strong>
                            <span>${sanitizeHTML(history.rejectionReason || '-')}</span>
                            <small>${sanitizeHTML(reviewer)}</small>
                        </li>
                    `;
                }).join('')}
            </ul>
        </details>
    `;
}

function getBusinessApplicationContact(application) {
    return application.contactPhone || application.businessInfo?.businessContact || application.userPhone || '';
}

function getBusinessApplicationDocument(application, imageNameKey, imageDataUrlKey, label) {
    const businessInfo = application?.businessInfo || {};
    const fileName = String(businessInfo?.[imageNameKey] || '').trim();
    const imageDataUrl = String(businessInfo?.[imageDataUrlKey] || '').trim();
    const hasFile = Boolean(fileName && fileName !== '등록할 이미지를 선택해주세요.' && imageDataUrl);

    return {
        label,
        fileName,
        imageDataUrl,
        hasFile
    };
}

function isSafeBusinessDocumentUrl(url) {
    const normalized = String(url || '').trim();
    return /^data:image\/(png|jpe?g|gif|webp);base64,/iu.test(normalized) || /^https?:\/\//iu.test(normalized);
}

function renderBusinessDocumentLink(documentInfo, userId, documentType) {
    if (!documentInfo?.hasFile || !isSafeBusinessDocumentUrl(documentInfo.imageDataUrl)) {
        return `<span class="admin-business-doc is-missing">${sanitizeHTML(documentInfo?.label || '첨부 서류')} 미첨부</span>`;
    }

    const safeLabel = sanitizeHTML(documentInfo.label);
    const safeFileName = sanitizeHTML(documentInfo.fileName || documentInfo.label);
    return `
        <button type="button" class="admin-business-doc" data-admin-action="preview-business-document" data-target-id="${Number(userId)}" data-document-type="${sanitizeHTML(documentType)}" title="${safeFileName} 페이지 내 팝업으로 확인">
            ${safeLabel} 확인
        </button>
    `;
}

function renderBusinessApplicationDocuments(application) {
    const licenseDocument = getBusinessApplicationDocument(application, 'licenseImageName', 'licenseImageDataUrl', '사업자등록증');
    const permitDocument = getBusinessApplicationDocument(application, 'permitImageName', 'permitImageDataUrl', '영업허가증');
    return `
        <div class="admin-business-docs">
            ${renderBusinessDocumentLink(licenseDocument, application.userId, 'license')}
            ${renderBusinessDocumentLink(permitDocument, application.userId, 'permit')}
        </div>
    `;
}

function findBusinessApplicationDocument(userId, documentType) {
    const application = ADMIN_LIST_STATE['business-applications'].items.find((item) => Number(item.userId) === Number(userId));
    if (!application) return null;

    if (documentType === 'permit') {
        return getBusinessApplicationDocument(application, 'permitImageName', 'permitImageDataUrl', '영업허가증');
    }

    return getBusinessApplicationDocument(application, 'licenseImageName', 'licenseImageDataUrl', '사업자등록증');
}

function openBusinessDocumentModal(actionElement) {
    const userId = parseAdminTargetId(actionElement?.dataset?.targetId || '');
    const documentType = String(actionElement?.dataset?.documentType || '').trim();
    const documentInfo = findBusinessApplicationDocument(userId, documentType);

    if (!Number.isInteger(userId) || !documentInfo?.hasFile || !isSafeBusinessDocumentUrl(documentInfo.imageDataUrl)) {
        alert('첨부 서류를 불러올 수 없습니다. 목록을 새로고침 후 다시 시도해주세요.');
        return;
    }

    const titleEl = document.getElementById('business-document-preview-title');
    const fileNameEl = document.getElementById('business-document-preview-file-name');
    const imageEl = document.getElementById('business-document-preview-image');

    if (titleEl) titleEl.textContent = `${documentInfo.label} 확인`;
    if (fileNameEl) fileNameEl.textContent = documentInfo.fileName || documentInfo.label;
    if (imageEl) {
        imageEl.src = documentInfo.imageDataUrl;
        imageEl.alt = `${documentInfo.label} 첨부 이미지`;
    }

    showAdminModal('business-document-modal');
}

function closeBusinessDocumentModal() {
    const imageEl = document.getElementById('business-document-preview-image');
    if (imageEl) {
        imageEl.removeAttribute('src');
        imageEl.alt = '기업회원 신청 첨부 서류 미리보기';
    }
    hideAdminModal('business-document-modal');
}


const BUSINESS_APPLICATION_CHANGE_FIELDS = [
    ['businessName', '상호'],
    ['businessNumber', '사업자번호'],
    ['businessOwner', '대표자'],
    ['businessAddress', '사업장 주소'],
    ['businessType', '업종'],
    ['businessContact', '사업장 연락처'],
    ['licenseImageName', '사업자등록증'],
    ['permitImageName', '영업허가증']
];

function normalizeBusinessChangeValue(value) {
    return String(value ?? '').trim();
}

function getBusinessApplicationChanges(application = {}) {
    const previousInfo = application.lastApprovedBusinessInfo || {};
    const currentInfo = application.businessInfo || {};
    if (!previousInfo || Object.keys(previousInfo).length === 0) return [];

    return BUSINESS_APPLICATION_CHANGE_FIELDS
        .map(([key, label]) => {
            const before = normalizeBusinessChangeValue(previousInfo[key]);
            const after = normalizeBusinessChangeValue(currentInfo[key]);
            if (before === after) return null;
            return { label, before: before || '-', after: after || '-' };
        })
        .filter(Boolean);
}

function renderBusinessApplicationChangeSummary(application = {}) {
    const changes = getBusinessApplicationChanges(application);
    if (!changes.length) {
        return '<span class="text-muted text-sm">신규 신청 또는 변경 없음</span>';
    }

    return `
        <ul class="admin-business-change-list">
            ${changes.map((change) => `
                <li>
                    <strong>${sanitizeHTML(change.label)}</strong>
                    <span><del>${sanitizeHTML(change.before)}</del> → <ins>${sanitizeHTML(change.after)}</ins></span>
                </li>
            `).join('')}
        </ul>
    `;
}

function renderBusinessApplicationsTable() {
    const tbody = document.getElementById('business-applications-tbody');
    if (!tbody) return;

    const { filteredItems, pageItems, page, totalPages } = getAdminPagination('business-applications');
    updateAdminTotal('business-applications', filteredItems.length);

    if (!pageItems.length) {
        tbody.innerHTML = `<tr><td colspan="10">${filteredItems.length ? '현재 페이지에 표시할 신청/변경 내역이 없습니다.' : '기업회원 신청/변경 내역이 없습니다.'}</td></tr>`;
    } else {
        tbody.innerHTML = pageItems.map((application) => {
            const isPending = String(application.approvalStatus || '').toUpperCase() === 'PENDING';
            const contact = getBusinessApplicationContact(application);
            return `
                <tr>
                    <td>
                        <strong>${sanitizeHTML(application.loginId || '-')}</strong><br>
                        <span class="text-muted text-sm">회원번호 #${sanitizeHTML(application.userId || '')}</span><br>
                        <span class="text-muted text-sm">${sanitizeHTML(application.nickname || '-')}</span>
                    </td>
                    <td>
                        <strong>${sanitizeHTML(application.companyName || application.businessInfo?.businessName || '-')}</strong><br>
                        <span class="text-muted text-sm">대표자 ${sanitizeHTML(application.businessInfo?.businessOwner || '-')}</span><br>
                        <span class="text-muted text-sm">${sanitizeHTML(application.businessInfo?.businessAddress || '-')}</span><br>
                        <span class="text-muted text-sm">${sanitizeHTML(application.businessRegistrationNumber || application.businessInfo?.businessNumber || '-')}</span>
                    </td>
                    <td>${sanitizeHTML(application.nickname || '-')}${contact ? `<br><span class="text-muted text-sm">${sanitizeHTML(contact)}</span>` : ''}</td>
                    <td>${renderBusinessApplicationDocuments(application)}</td>
                    <td>${renderBusinessApplicationTypeBadge(application.applicationType)}</td>
                    <td>${toBusinessApplicationStatusLabel(application.approvalStatus)}</td>
                    <td>${renderBusinessApplicationChangeSummary(application)}</td>
                    <td>${formatDate(application.createdAt)}<br><span class="text-muted text-sm">수정 ${formatDate(application.updatedAt)}</span></td>
                    <td>${renderBusinessRejectionHistories(application.rejectionHistories)}</td>
                    <td>
                        <div class="admin-user-actions">
                            <button type="button" class="btn btn-sm btn-primary" data-admin-action="review-business-application" data-review-status="APPROVED" data-target-id="${application.userId}" ${isPending ? '' : 'disabled'}>승인</button>
                            <button type="button" class="btn btn-sm btn-danger" data-admin-action="review-business-application" data-review-status="REJECTED" data-target-id="${application.userId}" ${isPending ? '' : 'disabled'}>반려</button>
                            <a class="btn btn-sm btn-secondary" href="/admin?tab=users&editUserId=${application.userId}" data-admin-action="edit-user" data-target-id="${application.userId}">회원 정보</a>
                        </div>
                    </td>
                </tr>
            `;
        }).join('');
    }

    renderAdminPagination('business-applications', totalPages, page);
}

async function reviewBusinessApplication(actionElement) {
    const userId = parseAdminTargetId(actionElement?.dataset?.targetId || '');
    const approvalStatus = String(actionElement?.dataset?.reviewStatus || '').toUpperCase();
    if (!Number.isInteger(userId) || !['APPROVED', 'REJECTED'].includes(approvalStatus)) {
        alert('검토 대상 정보를 확인할 수 없습니다.');
        return;
    }

    let rejectionReason = '';
    if (approvalStatus === 'REJECTED') {
        rejectionReason = window.prompt('반려 사유를 입력해주세요. 사용자 마이페이지에 표시됩니다.', '')?.trim() || '';
        if (!rejectionReason) {
            alert('반려 사유를 입력해주세요.');
            return;
        }
        if (rejectionReason.length > 500) {
            alert('반려 사유는 500자 이하로 입력해주세요.');
            return;
        }
    } else if (!window.confirm('사업자등록증과 영업허가증 및 변경 내역을 확인했습니다. 이 신청/변경을 승인하시겠습니까?')) {
        return;
    }

    if (approvalStatus === 'REJECTED' && !window.confirm('사업자등록증과 영업허가증 및 변경 내역을 확인했습니다. 이 신청/변경을 반려하시겠습니까?')) {
        return;
    }

    const originalText = actionElement.textContent;
    try {
        actionElement.disabled = true;
        actionElement.textContent = approvalStatus === 'APPROVED' ? '승인 중...' : '반려 중...';
        await APIClient.put(`/admin/business-applications/${userId}/review`, {
            approvalStatus,
            rejectionReason,
            documentReviewConfirmed: true
        });
        await loadBusinessApplications();
        alert(approvalStatus === 'APPROVED' ? '기업회원 신청/변경을 승인했습니다.' : '기업회원 신청/변경을 반려했습니다.');
    } catch (error) {
        alert(error.message || '기업회원 신청 검토 처리에 실패했습니다.');
    } finally {
        actionElement.disabled = false;
        actionElement.textContent = originalText;
    }
}

function getAdminUserLoginId(user = {}) {
    return String(user.loginId || user.login_id || user.userLoginId || '').trim();
}

function renderAdminBusinessUserPrimaryCell(user = {}) {
    const loginId = getAdminUserLoginId(user);
    const companyName = String(user.businessCompanyName || '').trim();
    const registrationNumber = String(user.businessRegistrationNumber || '').trim();

    return `
        <strong>${sanitizeHTML(loginId || '-')}</strong><br>
        <span class="text-muted text-sm">회원번호 #${sanitizeHTML(user.id || '')}</span>
        ${companyName ? `<br><span class="text-muted text-sm">${sanitizeHTML(companyName)}</span>` : ''}
        ${registrationNumber ? `<br><span class="text-muted text-sm">${sanitizeHTML(registrationNumber)}</span>` : ''}
    `;
}

function renderUsersTable() {
    const tbody = document.getElementById('users-tbody');
    if (!tbody) return;

    updateUsersListLabels();
    const activeUserTab = getActiveUserManagementTab();
    const isBusinessUsersTab = activeUserTab === 'business-users';
    const { filteredItems, pageItems, page, totalPages } = getAdminPagination('users');
    updateAdminTotal('users', filteredItems.length);

    if (!pageItems.length) {
        tbody.innerHTML = `<tr><td colspan="12">${filteredItems.length ? '현재 페이지에 표시할 회원이 없습니다.' : '회원이 없습니다.'}</td></tr>`;
    } else {
        tbody.innerHTML = pageItems.map((user) => {
            const loginId = getAdminUserLoginId(user);
            const memberTypeLabel = user.memberType === 'BUSINESS' ? '기업 회원' : '일반 회원';
            return `
            <tr>
                <td>${isBusinessUsersTab ? renderAdminBusinessUserPrimaryCell(user) : user.id}</td>
                <td>${isBusinessUsersTab ? `#${sanitizeHTML(user.id || '')}` : sanitizeHTML(loginId || '-')}</td>
                <td>${sanitizeHTML(user.name || '')}</td>
                <td>${formatAdminGender(user.genderDigit)}</td>
                <td>${sanitizeHTML(user.nickname || '')}</td>
                <td>${sanitizeHTML(user.phone || '')}</td>
                <td>${formatAdminRestrictionStatus(user)}</td>
                <td>${isBusinessUsersTab
                    ? `${Number(user.businessStampBalance || 0).toLocaleString()}개`
                    : `${Number(user.totalPoints || 0).toLocaleString()} P`}</td>
                <td>${formatDate(user.createdAt || user.created_at)}</td>
                <td>${sanitizeHTML(user.role || 'MEMBER')}</td>
                <td>${memberTypeLabel}</td>
                <td>
                    <div class="admin-user-actions">
                        <a class="btn btn-sm btn-secondary" href="/admin?tab=${activeUserTab}&editUserId=${user.id}" data-admin-action="edit-user" data-target-id="${user.id}">정보 수정</a>
                    </div>
                </td>
            </tr>
        `;
        }).join('');
    }

    renderAdminPagination('users', totalPages, page);
}

function renderAdminsTable() {
    const tbody = document.getElementById('admins-tbody');
    if (!tbody) return;

    const { filteredItems, pageItems, page, totalPages } = getAdminPagination('admins');
    updateAdminTotal('admins', filteredItems.length);

    if (!pageItems.length) {
        tbody.innerHTML = '<tr><td colspan="6" class="text-center text-muted">관리자 계정이 없습니다.</td></tr>';
    } else {
        tbody.innerHTML = pageItems.map((admin) => {
            const canRevokeAdmin = isMasterAdmin && !admin.isMasterAdmin;
            const actionCell = canRevokeAdmin
                ? `<button type="button" class="btn btn-sm btn-danger" data-admin-action="revoke-admin" data-target-id="${admin.id}" data-admin-login-id="${sanitizeHTML(admin.loginId || '')}">관리자 해지</button>`
                : '<span class="text-muted">-</span>';

            return `
            <tr>
                <td>${admin.id}</td>
                <td>${sanitizeHTML(admin.loginId || '-')}</td>
                <td>${sanitizeHTML(admin.nickname || '-')}</td>
                <td>${admin.isMasterAdmin ? 'MASTER' : 'ADMIN'}</td>
                <td>${formatDate(admin.createdAt || admin.created_at)}</td>
                <td>${actionCell}</td>
            </tr>`;
        }).join('');
    }

    renderAdminPagination('admins', totalPages, page);
}

function renderEntriesTable() {
    const tbody = document.getElementById('entries-tbody');
    if (!tbody) return;

    const { filteredItems, pageItems, page, totalPages } = getAdminPagination('entries');
    updateAdminTotal('entries', filteredItems.length);

    if (!pageItems.length) {
        tbody.innerHTML = `<tr><td colspan="5">${filteredItems.length ? '현재 페이지에 표시할 엔트리가 없습니다.' : '등록된 엔트리 항목이 없습니다.'}</td></tr>`;
    } else {
        tbody.innerHTML = pageItems.map((entry) => `
            <tr>
                <td>${sanitizeHTML(entry.workerName || '')}</td>
                <td>${Number(entry.mentionCount || 0).toLocaleString()}</td>
                <td>${Number(entry.insertCount || 0).toLocaleString()}</td>
                <td>${formatDate(entry.createdAt)}</td>
                <td>
                    <div class="admin-user-actions">
                        <button type="button" class="btn btn-sm btn-secondary" data-admin-action="edit-entry" data-entry-id="${sanitizeHTML(entry.entryId || '')}" data-entry-name="${sanitizeHTML(entry.workerName || '')}">수정</button>
                        <button type="button" class="btn btn-sm btn-danger" data-admin-action="delete" data-target-type="entry" data-entry-id="${sanitizeHTML(entry.entryId || '')}" data-entry-name="${sanitizeHTML(entry.workerName || '')}">삭제</button>
                    </div>
                </td>
            </tr>
        `).join('');
        bindEntryRowActionButtons(tbody);
    }

    renderAdminPagination('entries', totalPages, page);
}

function bindEntryRowActionButtons(container) {
    if (!container) return;

    const editButtons = container.querySelectorAll('[data-admin-action="edit-entry"]');
    editButtons.forEach((button) => {
        button.onclick = (event) => {
            event.preventDefault();
            event.stopPropagation();

            const entryId = button.dataset.entryId || '';
            const entryName = button.dataset.entryName || '';

            if (!entryId) {
                alert('엔트리 정보를 확인할 수 없어 요청을 처리하지 못했습니다. 목록을 새로고침 후 다시 시도해주세요.');
                return;
            }

            startEntryEdit({ entryId, workerName: entryName });
        };
    });

    const deleteButtons = container.querySelectorAll('[data-admin-action="delete"][data-target-type="entry"]');
    deleteButtons.forEach((button) => {
        button.onclick = async (event) => {
            event.preventDefault();
            event.stopPropagation();

            const entryId = button.dataset.entryId || '';
            const entryName = button.dataset.entryName || '';

            if (!entryId) {
                alert('엔트리 정보를 확인할 수 없어 요청을 처리하지 못했습니다. 목록을 새로고침 후 다시 시도해주세요.');
                return;
            }

            const targetLabel = entryName || '선택한 엔트리';
            const shouldDelete = window.confirm(`"${targetLabel}" 엔트리 이름을 삭제하시겠습니까?`);
            if (!shouldDelete) return;

            const originalText = button.textContent;
            const originalDisabled = button.disabled;

            try {
                button.disabled = true;
                button.textContent = '삭제 중...';
                await APIClient.delete(`/admin/entries/${encodeURIComponent(entryId)}`);
                if (editingEntryId === entryId) resetEntryEditor();
                await loadEntries();
                setEntryHelpMessage(`"${targetLabel}" 엔트리 이름을 삭제했습니다.`, '#198754');
            } catch (error) {
                alert(error.message || '엔트리 삭제에 실패했습니다.');
            } finally {
                button.disabled = originalDisabled;
                button.textContent = originalText;
            }
        };
    });
}

function renderSupportTable() {
    const tbody = document.getElementById('support-tbody');
    if (!tbody) return;

    const { filteredItems, pageItems, page, totalPages } = getAdminPagination('support');
    updateAdminTotal('support', filteredItems.length);

    if (!pageItems.length) {
        tbody.innerHTML = `<tr><td colspan="6">${filteredItems.length ? '현재 페이지에 표시할 글이 없습니다.' : '등록된 글이 없습니다.'}</td></tr>`;
    } else {
        tbody.innerHTML = pageItems.map((article) => `
            ${(() => {
                const sourceType = resolveSupportSourceType(article);
                const sourceId = parseAdminTargetId(article.sourceId ?? article.id);
                const noticeType = String(article.noticeType || article.notice_type || 'NOTICE').toUpperCase();
                const categoryLabel = article.category === 'FAQ'
                    ? 'FAQ'
                    : (noticeType === 'IMPORTANT' ? '공지사항(필독)' : '공지사항');
                return `
            <tr>
                <td>${article.id}</td>
                <td>${categoryLabel}</td>
                <td>${sanitizeHTML(getSupportBoardTypeLabel(article.boardType || article.board_type))}</td>
                <td>${sanitizeHTML(article.title || '')}</td>
                <td>${formatDate(article.createdAt || article.created_at)}</td>
                <td>
                    <button type="button" class="btn btn-sm btn-secondary" data-admin-action="edit-support" data-target-id="${sourceId}" data-source-type="${sourceType}">수정</button>
                    <button type="button" class="btn btn-sm btn-danger" data-admin-action="delete" data-target-type="support" data-target-id="${sourceId}" data-source-type="${sourceType}">삭제</button>
                </td>
            </tr>
                `;
            })()}
        `).join('');
    }

    bindSupportActionButtons(tbody);
    renderAdminPagination('support', totalPages, page);
}

function getSupportBoardTypeLabel(boardType) {
    const normalized = String(boardType || '').toUpperCase();
    const labels = {
        SUPPORT_ONLY: '커뮤니티 미노출',
        FREE: '자유게시판',
        ANON: '익명게시판',
        REVIEW: '후기게시판',
        STORY: '썰게시판',
        ATTENDANCE: '출석게시판',
        QUESTION: '질문게시판',
        EVENT: '이벤트게시판',
        NEWS: '최신정보(뉴스)',
        PROMOTION: '홍보게시판'
    };
    return labels[normalized] || '커뮤니티 미노출';
}

function resolveSupportSourceType(article = {}) {
    return 'SUPPORT';
}

function bindSupportActionButtons(container) {
    if (!container) return;
    if (container.dataset.supportActionsBound === 'true') return;
    container.dataset.supportActionsBound = 'true';

    container.addEventListener('click', (event) => {
        const button = event.target.closest('[data-admin-action]');
        if (!button || !container.contains(button)) return;

        if (button.dataset.adminAction === 'edit-support') {
            event.preventDefault();
            event.stopPropagation();

            const targetId = parseAdminTargetId(button.dataset.targetId || '');
            if (!Number.isInteger(targetId)) {
                alert('대상 정보를 확인할 수 없어 요청을 처리하지 못했습니다. 목록을 새로고침 후 다시 시도해주세요.');
                return;
            }

            const sourceType = String(button.dataset.sourceType || 'SUPPORT').trim().toUpperCase();
            const category = encodeURIComponent(currentSupportCategory || 'NOTICE');
            const query = `?id=${targetId}&sourceType=${encodeURIComponent(sourceType)}&category=${category}`;
            window.location.href = `/admin/support/create${query}`;
            return;
        }

        if (button.dataset.adminAction === 'delete' && String(button.dataset.targetType || '').toLowerCase() === 'support') {
            event.preventDefault();
            event.stopPropagation();

            const targetId = parseAdminTargetId(button.dataset.targetId || '');
            if (!Number.isInteger(targetId)) {
                alert('대상 정보를 확인할 수 없어 요청을 처리하지 못했습니다. 목록을 새로고침 후 다시 시도해주세요.');
                return;
            }

            const sourceType = String(button.dataset.sourceType || 'SUPPORT').trim().toUpperCase();
            openAdminActionModal({
                action: 'delete',
                type: 'support',
                id: targetId,
                sourceType
            });
        }
    });
}

function getInquiryTargetTypeLabel(targetType) {
    const normalized = String(targetType || '').toLowerCase();
    if (normalized === 'post') return '게시글';
    if (normalized === 'comment') return '댓글';
    if (normalized === 'member') return '회원';
    return '대상';
}

function truncateText(value, maxLength = 80) {
    const normalized = String(value || '').replace(/\s+/g, ' ').trim();
    if (normalized.length <= maxLength) return normalized;
    return `${normalized.slice(0, maxLength)}...`;
}

function renderInquiryTargetSummary(inquiry, { compact = false } = {}) {
    const target = inquiry?.target;
    const targetType = target?.type || inquiry?.targetType;
    const targetId = target?.id || inquiry?.targetId;
    if (!targetType || !targetId) return '<span class="text-muted">-</span>';

    const typeLabel = getInquiryTargetTypeLabel(targetType);
    if (String(targetType).toLowerCase() === 'member') {
        const nickname = target?.nickname || target?.authorNickname;
        return nickname
            ? `<div class="admin-inquiry-target-summary"><strong>${sanitizeHTML(nickname)}</strong></div>`
            : '<span class="text-muted">-</span>';
    }
    const postTitle = target?.postTitle || target?.title || '';
    const content = target?.content || '';
    const deletedOrHidden = target?.isDeleted ? '삭제됨' : (target?.isHidden ? '가려짐' : '');
    const statusBadge = deletedOrHidden ? ` <span class="text-muted">(${sanitizeHTML(deletedOrHidden)})</span>` : '';
    const titleLine = postTitle ? sanitizeHTML(truncateText(postTitle, compact ? 34 : 70)) : `${typeLabel} #${sanitizeHTML(targetId)}`;
    const contentLine = content ? `<div class="text-muted">${sanitizeHTML(truncateText(content, compact ? 42 : 100))}</div>` : '';
    const href = target?.url || (target?.postId ? createPostDetailPath(target.postId, target.postTitle || target.title) : '');
    const linkedTitle = href
        ? `<a href="${sanitizeHTML(href)}" target="_blank" rel="noopener noreferrer">${titleLine}</a>`
        : titleLine;

    return `<div class="admin-inquiry-target-summary"><strong>${sanitizeHTML(typeLabel)} #${sanitizeHTML(targetId)}</strong>${statusBadge}<div>${linkedTitle}</div>${contentLine}</div>`;
}

function renderInquiriesTable() {
    const tbody = document.getElementById('inquiries-tbody');
    if (!tbody) return;

    const { filteredItems, pageItems, page, totalPages } = getAdminPagination('inquiries');
    updateAdminTotal('inquiries', filteredItems.length);

    if (!pageItems.length) {
        tbody.innerHTML = `<tr><td colspan="7">${filteredItems.length ? '현재 페이지에 표시할 문의가 없습니다.' : '접수된 문의가 없습니다.'}</td></tr>`;
    } else {
        tbody.innerHTML = pageItems.map((inquiry) => {
            const status = toInquiryStatusInfo(inquiry.status);
            return `
                <tr>
                    <td>${inquiry.id}</td>
                    <td>${sanitizeHTML(inquiry.userNickname || inquiry.userLoginId || `회원#${inquiry.userId}`)}</td>
                    <td>${toInquiryTypeLabel(inquiry.type)}</td>
                    <td>${sanitizeHTML(inquiry.title || '')}</td>
                    <td><span class="my-inquiry-status ${status.className}">${status.text}</span></td>
                    <td>${formatDate(inquiry.createdAt || inquiry.created_at)}</td>
                    <td><a class="btn btn-sm btn-primary" href="/admin/inquiries/${inquiry.id}/answer">답변</a></td>
                </tr>
            `;
        }).join('');
    }

    renderAdminPagination('inquiries', totalPages, page);
}

function formatPhoneNumber(value) {
    const digits = String(value || '').replace(/\D/g, '').slice(0, 11);
    if (digits.length <= 3) return digits;
    if (digits.length <= 7) return `${digits.slice(0, 3)}-${digits.slice(3)}`;
    return `${digits.slice(0, 3)}-${digits.slice(3, digits.length - 4)}-${digits.slice(-4)}`;
}

function setAdminUserHelpMessage(message, color = '#6c757d') {
    const result = document.getElementById('admin-user-save-result');
    if (!result) return;
    result.textContent = message;
    result.style.color = color;
}

function syncLoginRestrictionFields() {
    const accountStatusEl = document.getElementById('admin-user-account-status');
    const loginRestrictionDaysEl = document.getElementById('admin-user-login-restriction-days');
    const loginRestrictionPermanentEl = document.getElementById('admin-user-login-restriction-permanent');
    const loginRestrictedUntilEl = document.getElementById('admin-user-login-restricted-until');
    if (!accountStatusEl || !loginRestrictionDaysEl || !loginRestrictionPermanentEl || !loginRestrictedUntilEl) return;

    const isSuspended = accountStatusEl.value === ACCOUNT_STATUS.SUSPENDED;
    const isPermanent = loginRestrictionPermanentEl.checked;
    loginRestrictionDaysEl.disabled = !isSuspended || isPermanent;
    loginRestrictionDaysEl.placeholder = isSuspended
        ? (isPermanent ? '영구 제한은 일수 입력이 필요 없습니다.' : '예: 1, 7, 30')
        : '정상 계정은 제한이 없습니다.';

    if (!isSuspended) {
        loginRestrictionDaysEl.value = '';
        loginRestrictionPermanentEl.checked = false;
        loginRestrictedUntilEl.value = '';
    } else if (isPermanent) {
        loginRestrictionDaysEl.value = '';
        loginRestrictedUntilEl.value = '영구 제한';
    }
}

function resolveAdminGenderKey(genderDigit) {
    const label = formatAdminGender(genderDigit);
    if (label === '남') return 'male';
    if (label === '여') return 'female';
    return 'unknown';
}

function filterAdminUsersByOptions(items, state = {}) {
    const gender = state.gender || 'all';
    const status = state.status || 'all';
    return items.filter((user) => {
        if (gender !== 'all' && resolveAdminGenderKey(user.genderDigit) !== gender) return false;
        if (status !== 'all') {
            const isSuspended = user.accountStatus === ACCOUNT_STATUS.SUSPENDED;
            if (status === 'suspended' ? !isSuspended : isSuspended) return false;
        }
        return true;
    });
}

function getAdminUserCreatedTime(user) {
    const time = new Date(user.createdAt || user.created_at || 0).getTime();
    return Number.isFinite(time) ? time : 0;
}

function sortAdminUsers(items, sortKey = 'created-desc', activeUserTab = 'users') {
    const [field, direction] = String(sortKey || 'created-desc').split('-');
    const multiplier = direction === 'asc' ? 1 : -1;
    if (field === 'loginId') {
        return [...items].sort((left, right) => {
            const diff = String(getAdminUserLoginId(left) || '').localeCompare(String(getAdminUserLoginId(right) || ''), 'ko');
            return diff !== 0 ? diff * multiplier : (Number(right.id || 0) - Number(left.id || 0));
        });
    }

    const getValue = {
        created: getAdminUserCreatedTime,
        id: (user) => Number(user.id || 0),
        balance: (user) => Number(activeUserTab === 'business-users' ? user.businessStampBalance : user.totalPoints) || 0
    }[field] || getAdminUserCreatedTime;

    return [...items].sort((left, right) => {
        const diff = getValue(left) - getValue(right);
        if (diff !== 0) return diff * multiplier;
        return (Number(right.id || 0) - Number(left.id || 0));
    });
}

const ADMIN_USER_GENDER_FILTER_LABELS = { male: '남', female: '여', unknown: '미확인' };
const ADMIN_USER_STATUS_FILTER_LABELS = { active: '정상', suspended: '정지' };

// 표 머리글 칸(첫째/둘째 열)은 탭마다 보여주는 값이 달라 정렬 기준도 탭에 맞춰 정한다.
function resolveAdminUserSortField(column) {
    const isBusinessUsersTab = getActiveUserManagementTab() === 'business-users';
    if (column === 'first') return isBusinessUsersTab ? 'loginId' : 'id';
    if (column === 'second') return isBusinessUsersTab ? 'id' : 'loginId';
    if (column === 'balance' || column === 'created') return column;
    return null;
}

function renderAdminUserHeaderIndicators() {
    const state = ADMIN_LIST_STATE.users;
    const [sortField, sortDirection] = String(state.sort || 'created-desc').split('-');

    document.querySelectorAll('#users-thead .admin-sortable-th').forEach((th) => {
        const column = th.dataset.userColumn;
        if (!th.dataset.baseLabel || ['first', 'second', 'balance'].includes(column)) {
            th.dataset.baseLabel = th.textContent.replace(/\s*[▲▼]$/, '').replace(/\s*\(.*\)$/, '').trim();
        }
        const baseLabel = th.dataset.baseLabel;
        let label = baseLabel;
        let isActive = false;

        if (column === 'gender') {
            isActive = state.gender && state.gender !== 'all';
            if (isActive) label = `${baseLabel}(${ADMIN_USER_GENDER_FILTER_LABELS[state.gender]})`;
            th.title = '클릭하여 성별 선택';
        } else if (column === 'status') {
            isActive = state.status && state.status !== 'all';
            if (isActive) label = `${baseLabel}(${ADMIN_USER_STATUS_FILTER_LABELS[state.status]})`;
            th.title = '클릭하여 계정상태 선택';
        } else {
            isActive = resolveAdminUserSortField(column) === sortField;
            if (isActive) label = `${baseLabel} ${sortDirection === 'asc' ? '▲' : '▼'}`;
            th.title = '클릭하여 정렬 선택';
            th.setAttribute('aria-sort', isActive ? (sortDirection === 'asc' ? 'ascending' : 'descending') : 'none');
        }

        th.textContent = label;
        th.classList.toggle('is-active', Boolean(isActive));
    });
}

// 머리글 칸별로 고를 수 있는 정렬/필터 항목
function getAdminUserHeaderMenuOptions(column) {
    const state = ADMIN_LIST_STATE.users;
    const isBusinessUsersTab = getActiveUserManagementTab() === 'business-users';

    if (column === 'gender') {
        return [
            { value: 'all', label: '전체' },
            { value: 'male', label: '남' },
            { value: 'female', label: '여' },
            { value: 'unknown', label: '미확인' }
        ].map((option) => ({ ...option, selected: (state.gender || 'all') === option.value, apply: () => { state.gender = option.value; } }));
    }

    if (column === 'status') {
        return [
            { value: 'all', label: '전체' },
            { value: 'active', label: '정상' },
            { value: 'suspended', label: '정지' }
        ].map((option) => ({ ...option, selected: (state.status || 'all') === option.value, apply: () => { state.status = option.value; } }));
    }

    const field = resolveAdminUserSortField(column);
    if (!field) return [];
    const labelsByField = {
        id: ['번호 높은순', '번호 낮은순'],
        loginId: ['아이디 역순 (ㅎ→ㄱ, Z→A)', '아이디순 (ㄱ→ㅎ, A→Z)'],
        balance: isBusinessUsersTab ? ['스탬프 많은순', '스탬프 적은순'] : ['포인트 많은순', '포인트 적은순'],
        created: ['가입일 최신순', '가입일 오래된순']
    };
    const [descLabel, ascLabel] = labelsByField[field];
    const options = [
        { value: `${field}-desc`, label: descLabel },
        { value: `${field}-asc`, label: ascLabel }
    ];
    if (field === 'loginId') options.reverse();
    if (field !== 'created') options.push({ value: 'created-desc', label: '정렬 해제 (기본: 가입일 최신순)', isReset: true });

    return options.map((option) => ({
        ...option,
        selected: !option.isReset && state.sort === option.value,
        apply: () => { state.sort = option.value; }
    }));
}

function closeAdminUserHeaderMenu() {
    const menu = document.getElementById('admin-user-header-menu');
    if (menu) menu.remove();
    document.querySelectorAll('#users-thead .admin-sortable-th[aria-expanded="true"]').forEach((th) => th.setAttribute('aria-expanded', 'false'));
}

function openAdminUserHeaderMenu(th) {
    const column = th.dataset.userColumn;
    const wasOpenForSameColumn = document.getElementById('admin-user-header-menu')?.dataset.column === column;
    closeAdminUserHeaderMenu();
    if (wasOpenForSameColumn) return;

    const options = getAdminUserHeaderMenuOptions(column);
    if (!options.length) return;

    const menu = document.createElement('div');
    menu.id = 'admin-user-header-menu';
    menu.className = 'admin-header-menu';
    menu.setAttribute('role', 'menu');
    menu.dataset.column = column;
    menu.innerHTML = options.map((option, index) => `
        <button type="button" class="admin-header-menu__item${option.selected ? ' is-selected' : ''}" role="menuitemradio" aria-checked="${option.selected ? 'true' : 'false'}" data-option-index="${index}">
            <span class="admin-header-menu__check" aria-hidden="true">${option.selected ? '✓' : ''}</span>${sanitizeHTML(option.label)}
        </button>`).join('');

    menu.addEventListener('click', (event) => {
        const item = event.target.closest('[data-option-index]');
        if (!item) return;
        const option = options[Number(item.dataset.optionIndex)];
        closeAdminUserHeaderMenu();
        if (!option) return;
        option.apply();
        ADMIN_LIST_STATE.users.page = 1;
        renderAdminList('users');
    });

    document.body.appendChild(menu);
    const rect = th.getBoundingClientRect();
    const menuWidth = menu.offsetWidth;
    const left = Math.min(Math.max(8, rect.left + window.scrollX), window.scrollX + document.documentElement.clientWidth - menuWidth - 8);
    menu.style.top = `${rect.bottom + window.scrollY + 4}px`;
    menu.style.left = `${left}px`;
    th.setAttribute('aria-expanded', 'true');
    menu.querySelector('.admin-header-menu__item.is-selected, .admin-header-menu__item')?.focus();
}

function bindAdminUserListFilters() {
    const thead = document.getElementById('users-thead');
    if (!thead || thead.dataset.bound === 'true') return;

    thead.querySelectorAll('.admin-sortable-th').forEach((th) => {
        th.setAttribute('tabindex', '0');
        th.setAttribute('aria-haspopup', 'menu');
        th.setAttribute('aria-expanded', 'false');
    });

    thead.addEventListener('click', (event) => {
        const th = event.target.closest('.admin-sortable-th');
        if (!th) return;
        event.stopPropagation();
        openAdminUserHeaderMenu(th);
    });
    thead.addEventListener('keydown', (event) => {
        if (event.key !== 'Enter' && event.key !== ' ') return;
        const th = event.target.closest('.admin-sortable-th');
        if (!th) return;
        event.preventDefault();
        openAdminUserHeaderMenu(th);
    });

    document.addEventListener('click', (event) => {
        if (!event.target.closest('#admin-user-header-menu')) closeAdminUserHeaderMenu();
    });
    document.addEventListener('keydown', (event) => {
        if (event.key === 'Escape') closeAdminUserHeaderMenu();
    });
    window.addEventListener('resize', closeAdminUserHeaderMenu);
    thead.dataset.bound = 'true';
}

// 주민번호 뒷자리 첫 숫자(성별 식별 번호) 기준: 홀수 남성, 짝수 여성
function formatAdminGender(genderDigit) {
    const digit = String(genderDigit ?? '').trim();
    if (['1', '3', '5', '7', '9'].includes(digit)) return '남';
    if (['2', '4', '6', '8', '0'].includes(digit)) return '여';
    return '-';
}

function formatAdminRestrictionStatus(user) {
    if (user.accountStatus !== ACCOUNT_STATUS.SUSPENDED) return '정상';
    if (user.isLoginRestrictionPermanent) return '정지 (영구 제한)';
    if (user.loginRestrictedUntil) return `정지 (${formatDate(user.loginRestrictedUntil)})`;
    return '정지';
}

function formatAdminActivityBoardLabel(boardType) {
    const normalized = String(boardType || '').toUpperCase();
    if (normalized === 'FREE') return '자유';
    if (normalized === 'ANON') return '익명';
    if (normalized === 'REVIEW') return '후기';
    if (normalized === 'STORY') return '썰';
    if (normalized === 'ATTENDANCE') return '출석';
    if (normalized === 'QUESTION') return '질문';
    if (normalized === 'PROMOTION') return '홍보';
    return normalized || '-';
}

function escapeHtmlAndPreserveLineBreaks(value, maxLength = 120) {
    const normalized = String(value || '').trim();
    if (!normalized) return '-';
    const truncated = normalized.length > maxLength ? `${normalized.slice(0, maxLength)}...` : normalized;
    return renderLinkedText(truncated);
}

function formatTopLoginIps(loginHistories = [], maxCount = 3) {
    if (!Array.isArray(loginHistories) || !loginHistories.length) return [];

    const counts = loginHistories.reduce((accumulator, history) => {
        const key = String(history?.ipAddress || '').trim() || 'unknown';
        accumulator.set(key, (accumulator.get(key) || 0) + 1);
        return accumulator;
    }, new Map());

    return Array.from(counts.entries())
        .sort((left, right) => right[1] - left[1])
        .slice(0, Math.max(1, Number(maxCount) || 3))
        .map(([ipAddress, count]) => ({ ipAddress, count }));
}

function renderAdminActivityItems(containerId, items, renderItem, emptyMessage) {
    const container = document.getElementById(containerId);
    if (!container) return;

    const normalizedItems = Array.isArray(items) ? items : [];
    if (!normalizedItems.length) {
        container.innerHTML = `<div class="admin-user-activity-empty">${sanitizeHTML(emptyMessage)}</div>`;
        return;
    }

    const previewLimit = 5;
    container.dataset.previewLimit = String(previewLimit);
    container.dataset.expanded = 'false';
    container.innerHTML = `
        ${normalizedItems.map((item, index) => `
            <div class="admin-user-activity-row${index >= previewLimit ? ' admin-user-activity-row--extra hidden' : ''}">
                ${renderItem(item)}
            </div>
        `).join('')}
        ${normalizedItems.length > previewLimit ? `
            <button type="button" class="admin-user-activity-more-btn" data-admin-action="toggle-activity-list" data-target-list="${sanitizeHTML(containerId)}">
                모두 보기 (${normalizedItems.length}건)
            </button>
        ` : ''}
    `;
}

function toggleAdminActivityList(button) {
    const targetListId = button?.dataset?.targetList;
    const container = targetListId ? document.getElementById(targetListId) : null;
    if (!container) return;

    const isExpanded = container.dataset.expanded === 'true';
    container.dataset.expanded = isExpanded ? 'false' : 'true';
    container.querySelectorAll('.admin-user-activity-row--extra').forEach((row) => {
        row.classList.toggle('hidden', isExpanded);
    });

    const totalCount = container.querySelectorAll('.admin-user-activity-row').length;
    button.textContent = isExpanded ? `모두 보기 (${totalCount}건)` : '접기';
}

function renderAdminUserActivity(activity = {}) {
    const stats = activity.stats || {};
    const topIpContainer = document.getElementById('admin-user-top-login-ips');
    const statsContainer = document.getElementById('admin-user-activity-stats');
    if (statsContainer) {
        const statCards = [
            { label: '게시글', value: Number(stats.postCount || 0) },
            { label: '댓글', value: Number(stats.commentCount || 0) },
            { label: '출석', value: Number(stats.attendanceCount || 0) },
            { label: '후기', value: Number(stats.reviewCount || 0) },
            { label: '받은/준 추천', value: Number(stats.recommendCount || 0) }
        ];

        statsContainer.innerHTML = statCards.map((item) => `
            <article class="admin-user-activity-stat">
                <span class="admin-user-activity-stat__label">${item.label}</span>
                <strong class="admin-user-activity-stat__value">${item.value.toLocaleString()}</strong>
            </article>
        `).join('');
    }

    renderAdminActivityItems(
        'admin-user-activity-posts',
        activity.recentPosts,
        (post) => `
            <article class="admin-user-activity-item">
                <div class="admin-user-activity-item__meta">${formatDate(post.createdAt)} · ${sanitizeHTML(formatAdminActivityBoardLabel(post.boardType))}</div>
                <a class="admin-user-activity-item__title" href="${createPostDetailPath(post)}" target="_blank" rel="noopener noreferrer">${sanitizeHTML(post.title || `게시글 #${post.id}`)}</a>
                <div class="admin-user-activity-item__sub">좋아요 ${Number(post.likeCount || 0).toLocaleString()} · 댓글 ${Number(post.commentCount || 0).toLocaleString()}</div>
            </article>
        `,
        '최근 게시글이 없습니다.'
    );

    renderAdminActivityItems(
        'admin-user-activity-comments',
        activity.recentComments,
        (comment) => `
            <article class="admin-user-activity-item">
                <div class="admin-user-activity-item__meta">${formatDate(comment.createdAt)} · ${sanitizeHTML(formatAdminActivityBoardLabel(comment.postBoardType))}</div>
                <a class="admin-user-activity-item__title" href="${createPostDetailPath(comment.postId, comment.postTitle)}" target="_blank" rel="noopener noreferrer">${sanitizeHTML(comment.postTitle || `게시글 #${comment.postId}`)}</a>
                <div class="admin-user-activity-item__sub">${escapeHtmlAndPreserveLineBreaks(comment.content, 100)}</div>
            </article>
        `,
        '최근 댓글이 없습니다.'
    );

    renderAdminActivityItems(
        'admin-user-activity-likes',
        activity.recentLikedPosts,
        (post) => `
            <article class="admin-user-activity-item">
                <div class="admin-user-activity-item__meta">${formatDate(post.likedAt)} · ${sanitizeHTML(formatAdminActivityBoardLabel(post.boardType))}</div>
                <a class="admin-user-activity-item__title" href="${createPostDetailPath(post)}" target="_blank" rel="noopener noreferrer">${sanitizeHTML(post.title || `게시글 #${post.id}`)}</a>
                <div class="admin-user-activity-item__sub">작성일 ${formatDate(post.createdAt)} · 전체 좋아요 ${Number(post.likeCount || 0).toLocaleString()}</div>
            </article>
        `,
        '최근 좋아요 기록이 없습니다.'
    );

    renderAdminActivityItems(
        'admin-user-login-history',
        activity.loginHistories,
        (history) => `
            <article class="admin-user-activity-item">
                <div class="admin-user-activity-item__meta">${formatDate(history.createdAt)}</div>
                <div class="admin-user-activity-item__title admin-user-activity-item__title--plain">${sanitizeHTML(history.ipAddress || 'unknown')}</div>
                <div class="admin-user-activity-item__sub admin-user-activity-item__sub--single-line" title="${sanitizeHTML(String(history.userAgent || 'User-Agent 정보 없음').trim())}">${escapeHtmlAndPreserveLineBreaks(history.userAgent || 'User-Agent 정보 없음', 110)}</div>
            </article>
        `,
        '기록된 접속 IP가 없습니다.'
    );

    if (topIpContainer) {
        const topIps = formatTopLoginIps(activity.loginHistories, 3);
        topIpContainer.innerHTML = topIps.length
            ? topIps.map((entry, index) => `
                <span class="admin-user-top-login-ips__item">
                    TOP ${index + 1} ${sanitizeHTML(entry.ipAddress)} (${Number(entry.count).toLocaleString()}회)
                </span>
            `).join('')
            : '<span class="admin-user-top-login-ips__empty">주 접속 IP 기록이 없습니다.</span>';
    }
}

function resetAdminUserActivity() {
    renderAdminUserActivity({
        stats: { postCount: 0, commentCount: 0, attendanceCount: 0, reviewCount: 0, recommendCount: 0 },
        recentPosts: [],
        recentComments: [],
        recentLikedPosts: [],
        loginHistories: []
    });
}

function bindUserEditForm() {
    const phoneInput = document.getElementById('admin-user-phone');
    const passwordInput = document.getElementById('admin-user-password');
    const passwordConfirmInput = document.getElementById('admin-user-password-confirm');
    const passwordMatchResult = document.getElementById('admin-user-password-match-result');
    const accountStatusEl = document.getElementById('admin-user-account-status');
    const loginRestrictionPermanentEl = document.getElementById('admin-user-login-restriction-permanent');
    const businessApprovalStatusEl = document.getElementById('admin-user-business-approval-status');

    phoneInput?.addEventListener('input', () => {
        phoneInput.value = formatPhoneNumber(phoneInput.value);
    });

    const syncPasswordMatchMessage = () => {
        if (!passwordMatchResult || !passwordConfirmInput) return;

        const password = passwordInput?.value.trim() || '';
        const passwordConfirm = passwordConfirmInput.value.trim();

        if (!password && !passwordConfirm) {
            passwordMatchResult.textContent = '';
            return;
        }

        if (!passwordConfirm) {
            passwordMatchResult.textContent = '변경할 비밀번호를 한 번 더 입력해주세요.';
            passwordMatchResult.style.color = '#6c757d';
            return;
        }

        if (password !== passwordConfirm) {
            passwordMatchResult.textContent = '비밀번호와 비밀번호 확인이 다릅니다.';
            passwordMatchResult.style.color = '#dc3545';
            return;
        }

        passwordMatchResult.textContent = '비밀번호와 비밀번호 확인이 일치합니다.';
        passwordMatchResult.style.color = '#198754';
    };

    passwordInput?.addEventListener('input', syncPasswordMatchMessage);
    passwordConfirmInput?.addEventListener('input', syncPasswordMatchMessage);
    accountStatusEl?.addEventListener('change', syncLoginRestrictionFields);
    loginRestrictionPermanentEl?.addEventListener('change', syncLoginRestrictionFields);
    businessApprovalStatusEl?.addEventListener('change', syncBusinessRejectionReasonField);
    document.getElementById('admin-user-role')?.addEventListener('change', syncMemberTypeForBusinessRole);
}

function syncBusinessRejectionReasonField() {
    const statusEl = document.getElementById('admin-user-business-approval-status');
    const reasonEl = document.getElementById('admin-user-business-rejection-reason');
    const reasonField = document.querySelector('.admin-user-business-rejection-reason-field');
    const isRejected = statusEl?.value === 'REJECTED';

    if (reasonEl) {
        reasonEl.disabled = !isRejected;
        if (!isRejected) reasonEl.value = '';
    }
    if (reasonField) reasonField.classList.toggle('admin-user-business-rejection-reason-field--disabled', !isRejected);
}

function syncMemberTypeForBusinessRole() {
    const roleEl = document.getElementById('admin-user-role');
    const memberTypeEl = document.getElementById('admin-user-member-type');
    if (roleEl?.value === 'BUSINESS' && memberTypeEl) {
        memberTypeEl.value = 'BUSINESS';
    }
}

function fillUserEditForm(user) {
    const isBusinessUser = String(user.role || '').toUpperCase() === 'BUSINESS'
        || String(user.memberType || '').toUpperCase() === 'BUSINESS';
    document.getElementById('admin-user-login-id').value = user.loginId || '';
    document.getElementById('admin-user-name').value = user.name || user.nickname || '';
    document.getElementById('admin-user-birth').value = user.birthDate || '';
    const genderInput = document.getElementById('admin-user-gender');
    if (genderInput) genderInput.value = formatAdminGender(user.genderDigit);
    document.getElementById('admin-user-nickname').value = user.nickname || '';
    document.getElementById('admin-user-phone').value = formatPhoneNumber(user.phone || '');
    document.getElementById('admin-user-sms-consent').checked = Boolean(user.smsConsent);
    document.getElementById('admin-user-total-points').value = Number(user.totalPoints || 0);
    document.getElementById('admin-user-point-adjustment-type').value = 'NONE';
    document.getElementById('admin-user-point-adjustment-amount').value = '1';
    document.getElementById('admin-user-point-adjustment-reason').value = '';
    document.getElementById('admin-user-point-adjustment')?.classList.toggle('hidden', isBusinessUser);
    const stampAdjustment = document.getElementById('admin-user-stamp-adjustment');
    stampAdjustment?.classList.toggle('hidden', !isBusinessUser && !isMasterAdmin);
    const stampBalance = document.getElementById('admin-user-stamp-balance');
    const stampAdjustmentType = document.getElementById('admin-user-stamp-adjustment-type');
    const stampAdjustmentAmount = document.getElementById('admin-user-stamp-adjustment-amount');
    const stampAdjustmentReason = document.getElementById('admin-user-stamp-adjustment-reason');
    if (stampBalance) stampBalance.value = Number(user.stampBalance || 0);
    if (stampAdjustmentType) stampAdjustmentType.value = 'NONE';
    if (stampAdjustmentAmount) stampAdjustmentAmount.value = '1';
    if (stampAdjustmentReason) stampAdjustmentReason.value = '';
    [stampAdjustmentType, stampAdjustmentAmount, stampAdjustmentReason, document.getElementById('admin-user-stamp-adjustment-btn')]
        .forEach((control) => {
            if (control) control.disabled = !isMasterAdmin;
        });
    const roleSelect = document.getElementById('admin-user-role');
    if (roleSelect) {
        roleSelect.value = user.role || 'MEMBER';
        const adminOption = roleSelect.querySelector('option[value="ADMIN"]');
        if (adminOption) adminOption.disabled = !isMasterAdmin;
        roleSelect.disabled = !isMasterAdmin;
    }
    document.getElementById('admin-user-member-type').value = user.memberType || 'MEMBER';
    syncMemberTypeForBusinessRole();
    const businessProfile = user.businessProfile || null;
    document.getElementById('admin-user-business-approval-status').value = businessProfile?.approvalStatus || '';
    document.getElementById('admin-user-business-rejection-reason').value = businessProfile?.rejectionReason || '';
    const rejectionHistoryEl = document.getElementById('admin-user-business-rejection-history');
    if (rejectionHistoryEl) {
        rejectionHistoryEl.innerHTML = renderBusinessRejectionHistories(businessProfile?.rejectionHistories || []);
    }
    document.getElementById('admin-user-account-status').value = user.accountStatus || ACCOUNT_STATUS.ACTIVE;
    document.getElementById('admin-user-login-restriction-permanent').checked = Boolean(user.isLoginRestrictionPermanent);
    document.getElementById('admin-user-login-restriction-days').value = '';
    document.getElementById('admin-user-login-restricted-until').value = user.isLoginRestrictionPermanent
        ? '영구 제한'
        : (user.loginRestrictedUntil ? formatDate(user.loginRestrictedUntil) : '');
    const withdrawalReasonField = document.querySelector('.admin-user-withdrawal-reason-field');
    const withdrawalReasonEl = document.getElementById('admin-user-withdrawal-reason');
    const withdrawalReason = String(user.withdrawalReason || '').trim();
    if (withdrawalReasonEl) withdrawalReasonEl.value = withdrawalReason;
    withdrawalReasonField?.classList.toggle('hidden', !withdrawalReason);
    document.getElementById('admin-user-created-at').value = formatDate(user.createdAt || user.created_at);
    document.getElementById('admin-user-password').value = '';
    document.getElementById('admin-user-password-confirm').value = '';
    document.getElementById('admin-user-password-match-result').textContent = '';
    setAdminUserHelpMessage('');
    syncLoginRestrictionFields();
    syncBusinessRejectionReasonField();
}

async function openUserEditModal(userId, options = {}) {
    const { syncHistory = true, replaceHistory = true } = options;

    try {
        const response = await APIClient.get(`/admin/users/${userId}`);
        const user = response.user;
        if (!user) throw new Error('회원 정보를 찾을 수 없습니다.');

        editingUserId = userId;
        document.getElementById('user-edit-modal-title').textContent = `회원 정보 수정 #${userId}`;
        const messageButton = document.getElementById('user-edit-message-btn');
        if (messageButton) {
            messageButton.dataset.targetId = String(userId);
            messageButton.dataset.targetNickname = user.nickname || user.loginId || `회원 #${userId}`;
        }
        const sentMessagesButton = document.getElementById('admin-sent-messages-btn');
        if (sentMessagesButton) {
            sentMessagesButton.dataset.targetId = String(userId);
            sentMessagesButton.dataset.targetNickname = user.nickname || user.loginId || `회원 #${userId}`;
        }
        fillUserEditForm(user);
        renderAdminUserActivity(response.activity || {});
        showAdminModal('user-edit-modal');
        document.getElementById('user-edit-modal')?.scrollIntoView({ behavior: 'smooth', block: 'start' });

        if (syncHistory) {
            syncAdminPageState({ activeTab: getActiveUserManagementTab(), editUserId: userId }, { replace: replaceHistory });
        }
    } catch (error) {
        if (syncHistory) {
            syncAdminPageState({ activeTab: getActiveUserManagementTab(), editUserId: null }, { replace: true });
        }
        alert(error.message || '회원 정보를 불러오지 못했습니다.');
    }
}

function closeUserEditModal() {
    editingUserId = null;
    document.getElementById('user-edit-form')?.reset();
    document.getElementById('admin-user-password-match-result').textContent = '';
    setAdminUserHelpMessage('');
    resetAdminUserActivity();
    hideAdminModal('user-edit-modal');
    syncAdminPageState({ activeTab: getActiveUserManagementTab(), editUserId: null }, { replace: true });
}

async function revokeAdminRole(actionElement) {
    if (!isMasterAdmin) {
        alert('마스터 관리자만 관리자 권한을 해지할 수 있습니다.');
        return;
    }

    const targetId = parseAdminTargetId(actionElement.dataset.targetId);
    if (!Number.isInteger(targetId)) {
        alert('대상 정보를 확인할 수 없어 요청을 처리하지 못했습니다. 목록을 새로고침 후 다시 시도해주세요.');
        return;
    }

    const loginId = actionElement.dataset.adminLoginId || '선택한 관리자';
    if (!window.confirm(`${loginId} 계정의 관리자 권한을 해지하시겠습니까?`)) return;

    const originalText = actionElement.textContent;
    try {
        actionElement.disabled = true;
        actionElement.textContent = '해지 중...';
        await APIClient.patch(`/admin/users/${targetId}/role`, { role: 'MEMBER' });
        await loadAdmins();
        alert('관리자 권한이 해지되었습니다.');
    } catch (error) {
        alert(error.message || '관리자 권한 해지에 실패했습니다.');
    } finally {
        actionElement.disabled = false;
        actionElement.textContent = originalText;
    }
}

async function saveUserDetail() {
    if (!editingUserId) return;

    const nickname = document.getElementById('admin-user-nickname')?.value?.trim() || '';
    const password = document.getElementById('admin-user-password')?.value?.trim() || '';
    const passwordConfirm = document.getElementById('admin-user-password-confirm')?.value?.trim() || '';
    const phone = formatPhoneNumber(document.getElementById('admin-user-phone')?.value?.trim() || '');
    const pointAdjustmentType = document.getElementById('admin-user-point-adjustment-type')?.value || 'NONE';
    const pointAdjustmentAmount = Number.parseInt(document.getElementById('admin-user-point-adjustment-amount')?.value || '1', 10);
    const pointAdjustmentReason = document.getElementById('admin-user-point-adjustment-reason')?.value?.trim() || '';
    const stampAdjustmentType = document.getElementById('admin-user-stamp-adjustment-type')?.value || 'NONE';
    const stampAdjustmentAmount = Number.parseInt(document.getElementById('admin-user-stamp-adjustment-amount')?.value || '1', 10);
    const stampAdjustmentReason = document.getElementById('admin-user-stamp-adjustment-reason')?.value?.trim() || '';
    const role = document.getElementById('admin-user-role')?.value || 'MEMBER';
    const memberType = role === 'BUSINESS'
        ? 'BUSINESS'
        : (document.getElementById('admin-user-member-type')?.value || 'MEMBER');
    const businessApprovalStatus = document.getElementById('admin-user-business-approval-status')?.value || '';
    const businessRejectionReason = document.getElementById('admin-user-business-rejection-reason')?.value?.trim() || '';
    const smsConsent = document.getElementById('admin-user-sms-consent')?.checked || false;
    const accountStatus = document.getElementById('admin-user-account-status')?.value || ACCOUNT_STATUS.ACTIVE;
    const loginRestrictionDaysValue = document.getElementById('admin-user-login-restriction-days')?.value || '';
    const isLoginRestrictionPermanent = document.getElementById('admin-user-login-restriction-permanent')?.checked || false;
    const saveButton = document.getElementById('user-edit-save-btn');

    document.getElementById('admin-user-phone').value = phone;

    const nicknameLength = Array.from(nickname).length;
    if (nicknameLength < VALIDATION.NICKNAME_MIN_LENGTH || nicknameLength > VALIDATION.NICKNAME_MAX_LENGTH) {
        setAdminUserHelpMessage(`닉네임은 ${VALIDATION.NICKNAME_MIN_LENGTH}자 이상 ${VALIDATION.NICKNAME_MAX_LENGTH}자 이하로 입력해주세요.`, '#dc3545');
        return;
    }

    if (!validateNoBlockedExpression(nickname, '닉네임')) {
        setAdminUserHelpMessage('닉네임에 사용할 수 없는 표현이 포함되어 있습니다.', '#dc3545');
        return;
    }
    if (!validateNicknameComposition(nickname)) {
        setAdminUserHelpMessage('닉네임에는 단독 자음/모음을 사용할 수 없습니다.', '#dc3545');
        return;
    }

    if (password && password !== passwordConfirm) {
        setAdminUserHelpMessage('비밀번호와 비밀번호 확인이 일치하지 않습니다.', '#dc3545');
        return;
    }

    if (phone && !PHONE_PATTERN.test(phone)) {
        setAdminUserHelpMessage('연락처 형식은 010-0000-0000으로 입력해 주세요.', '#dc3545');
        return;
    }

    if (!Number.isInteger(pointAdjustmentAmount) || pointAdjustmentAmount < 1) {
        setAdminUserHelpMessage('포인트 처리 수량은 1 이상의 정수만 입력할 수 있습니다.', '#dc3545');
        return;
    }

    if (pointAdjustmentType !== 'NONE' && pointAdjustmentAmount < 1) {
        setAdminUserHelpMessage('포인트를 적립/차감하려면 수량을 1 이상 입력해주세요.', '#dc3545');
        return;
    }

    if (!['NONE', 'ADD', 'DEDUCT'].includes(stampAdjustmentType)) {
        setAdminUserHelpMessage('유효하지 않은 스탬프 처리 유형입니다.', '#dc3545');
        return;
    }

    if (pointAdjustmentType !== 'NONE' && (!pointAdjustmentReason || pointAdjustmentReason.length > 255)) {
        setAdminUserHelpMessage('지급 사유는 1자 이상 255자 이하로 입력해주세요.', '#dc3545');
        return;
    }

    if (!Number.isInteger(stampAdjustmentAmount) || stampAdjustmentAmount < 1) {
        setAdminUserHelpMessage('스탬프 처리 수량은 1 이상의 정수만 입력할 수 있습니다.', '#dc3545');
        return;
    }

    if (stampAdjustmentType !== 'NONE' && !isMasterAdmin) {
        setAdminUserHelpMessage('마스터 관리자만 스탬프를 지급하거나 차감할 수 있습니다.', '#dc3545');
        return;
    }

    if (stampAdjustmentType !== 'NONE' && (!stampAdjustmentReason || stampAdjustmentReason.length > 255)) {
        setAdminUserHelpMessage('스탬프 지급/차감 사유는 1자 이상 255자 이하로 입력해주세요.', '#dc3545');
        return;
    }

    if (businessApprovalStatus === 'REJECTED' && (!businessRejectionReason || businessRejectionReason.length > 500)) {
        setAdminUserHelpMessage('기업회원 신청 반려 사유는 1자 이상 500자 이하로 입력해주세요.', '#dc3545');
        return;
    }

    if (role === 'ADMIN' && !isMasterAdmin) {
        setAdminUserHelpMessage('마스터 관리자만 관리자 권한을 부여할 수 있습니다.', '#dc3545');
        return;
    }

    if (accountStatus === ACCOUNT_STATUS.SUSPENDED && !isLoginRestrictionPermanent) {
        const loginRestrictionDays = Number.parseInt(loginRestrictionDaysValue, 10);
        if (!Number.isInteger(loginRestrictionDays) || loginRestrictionDays < 1) {
            setAdminUserHelpMessage('로그인 제한 일수는 1일 이상의 정수로 입력해주세요.', '#dc3545');
            return;
        }
    }

    const payload = {
        nickname,
        phone,
        pointAdjustmentType,
        pointAdjustmentAmount,
        pointAdjustmentReason,
        stampAdjustmentType,
        stampAdjustmentAmount,
        stampAdjustmentReason,
        role,
        memberType,
        businessApprovalStatus,
        businessRejectionReason,
        accountStatus,
        loginRestrictionDays: accountStatus === ACCOUNT_STATUS.SUSPENDED && !isLoginRestrictionPermanent
            ? Number.parseInt(loginRestrictionDaysValue, 10)
            : null,
        isLoginRestrictionPermanent,
        smsConsent
    };

    if (password) payload.password = password;

    try {
        if (saveButton) saveButton.disabled = true;
        setAdminUserHelpMessage('저장 중입니다...');
        await APIClient.put(`/admin/users/${editingUserId}`, payload);
        closeUserEditModal();
        await loadUsers();
        alert('회원 정보가 저장되었습니다.');
    } catch (error) {
        setAdminUserHelpMessage(error.message || '회원 정보 저장에 실패했습니다.', '#dc3545');
    } finally {
        if (saveButton) saveButton.disabled = false;
    }
}

async function adjustUserStamps() {
    if (!editingUserId || !isMasterAdmin) {
        setAdminUserHelpMessage('마스터 관리자만 스탬프를 지급하거나 차감할 수 있습니다.', '#dc3545');
        return;
    }

    const adjustmentType = document.getElementById('admin-user-stamp-adjustment-type')?.value || '';
    const amount = Number(document.getElementById('admin-user-stamp-adjustment-amount')?.value);
    const reason = document.getElementById('admin-user-stamp-adjustment-reason')?.value?.trim() || '';
    const button = document.getElementById('admin-user-stamp-adjustment-btn');

    if (!['ADD', 'DEDUCT'].includes(adjustmentType)) {
        setAdminUserHelpMessage('스탬프 처리 유형을 선택해주세요.', '#dc3545');
        return;
    }
    if (!Number.isInteger(amount) || amount < 1) {
        setAdminUserHelpMessage('스탬프 수량은 1 이상의 정수로 입력해주세요.', '#dc3545');
        return;
    }
    if (!reason || reason.length > 255) {
        setAdminUserHelpMessage('지급/차감 사유는 1자 이상 255자 이하로 입력해주세요.', '#dc3545');
        return;
    }

    const actionLabel = adjustmentType === 'DEDUCT' ? '차감' : '지급';
    if (!window.confirm(`스탬프 ${amount}개를 ${actionLabel}하시겠습니까?`)) return;

    try {
        if (button) button.disabled = true;
        setAdminUserHelpMessage(`스탬프 ${actionLabel} 처리 중입니다...`);
        const response = await APIClient.post(`/admin/users/${editingUserId}/stamps/adjust`, {
            adjustmentType,
            amount,
            reason
        });
        const stampBalance = document.getElementById('admin-user-stamp-balance');
        const stampAdjustmentAmount = document.getElementById('admin-user-stamp-adjustment-amount');
        const stampAdjustmentReason = document.getElementById('admin-user-stamp-adjustment-reason');
        if (stampBalance) stampBalance.value = Number(response.stampBalance || 0);
        const stampAdjustmentType = document.getElementById('admin-user-stamp-adjustment-type');
        if (stampAdjustmentType) stampAdjustmentType.value = 'NONE';
        if (stampAdjustmentAmount) stampAdjustmentAmount.value = '1';
        if (stampAdjustmentReason) stampAdjustmentReason.value = '';
        setAdminUserHelpMessage(`스탬프 ${amount}개가 ${actionLabel}되었습니다.`, '#198754');
    } catch (error) {
        setAdminUserHelpMessage(error.message || `스탬프 ${actionLabel}에 실패했습니다.`, '#dc3545');
    } finally {
        if (button) button.disabled = false;
    }
}

async function adjustUserPoints() {
    if (!editingUserId) {
        setAdminUserHelpMessage('포인트를 처리할 회원을 선택해주세요.', '#dc3545');
        return;
    }

    const adjustmentType = document.getElementById('admin-user-point-adjustment-type')?.value || '';
    const amount = Number(document.getElementById('admin-user-point-adjustment-amount')?.value);
    const reason = document.getElementById('admin-user-point-adjustment-reason')?.value?.trim() || '';
    const button = document.getElementById('admin-user-point-adjustment-btn');

    if (!['ADD', 'DEDUCT'].includes(adjustmentType)) {
        setAdminUserHelpMessage('포인트 처리 유형을 선택해주세요.', '#dc3545');
        return;
    }
    if (!Number.isInteger(amount) || amount < 1) {
        setAdminUserHelpMessage('포인트 수량은 1 이상의 정수로 입력해주세요.', '#dc3545');
        return;
    }
    if (!reason || reason.length > 255) {
        setAdminUserHelpMessage('지급/차감 사유는 1자 이상 255자 이하로 입력해주세요.', '#dc3545');
        return;
    }

    const actionLabel = adjustmentType === 'DEDUCT' ? '차감' : '지급';
    if (!window.confirm(`포인트 ${amount}점을 ${actionLabel}하시겠습니까?`)) return;

    try {
        if (button) button.disabled = true;
        setAdminUserHelpMessage(`포인트 ${actionLabel} 처리 중입니다...`);
        const response = await APIClient.post(`/admin/users/${editingUserId}/points/adjust`, {
            adjustmentType,
            amount,
            reason
        });
        const totalPoints = document.getElementById('admin-user-total-points');
        const pointAdjustmentType = document.getElementById('admin-user-point-adjustment-type');
        const pointAdjustmentAmount = document.getElementById('admin-user-point-adjustment-amount');
        const pointAdjustmentReason = document.getElementById('admin-user-point-adjustment-reason');
        if (totalPoints) totalPoints.value = Number(response.totalPoints || 0);
        if (pointAdjustmentType) pointAdjustmentType.value = 'NONE';
        if (pointAdjustmentAmount) pointAdjustmentAmount.value = '1';
        if (pointAdjustmentReason) pointAdjustmentReason.value = '';
        setAdminUserHelpMessage(`포인트 ${amount}점이 ${actionLabel}되었습니다.`, '#198754');
    } catch (error) {
        setAdminUserHelpMessage(error.message || `포인트 ${actionLabel}에 실패했습니다.`, '#dc3545');
    } finally {
        if (button) button.disabled = false;
    }
}

// ---- 배너광고관리 (회원 배너 경매) ----
// 목록·검색·페이지 나누기는 다른 관리 화면과 같은 ADMIN_LIST_STATE['banner-auction'] 흐름을 쓰고,
// 월/위치/매장/상태 필터는 서버 조회 조건으로 보낸다.
const BANNER_AUCTION_ADMIN_STATE = {
    month: '',
    placement: '',
    storeNo: '',
    status: '',
    data: null,
    filtersBound: false
};
const BANNER_AUCTION_PLACEMENT_LABELS = { HOME: '홈 상단', COMMUNITY: '커뮤니티 상단', LIVE: 'LIVE 하단' };
const BANNER_AUCTION_STATUS_LABELS = { BIDDING: '입찰중', WON: '낙찰', LOST: '미낙찰', CANCELED: '취소' };
const BANNER_AUCTION_PHASE_LABELS = { NOT_OPEN: '입찰 전', BIDDING: '입찰 진행중', CLOSED: '마감 · 순서 확정', EXPOSING: '노출중', ENDED: '종료' };

// 기간 키: 'YYYY-MM-DD'(노출 주 월요일) 또는 예전 월 키 'YYYY-MM'
function formatBannerAuctionMonth(periodKey) {
    const [year, month, day] = String(periodKey || '').split('-').map(Number);
    if (!year || !month) return '-';
    if (!day) return `${year}년 ${month}월 (월 경매)`;
    const start = new Date(Date.UTC(year, month - 1, day));
    const end = new Date(start.getTime() + 6 * 86400000);
    const endText = end.getUTCMonth() === start.getUTCMonth() ? `${end.getUTCDate()}일` : `${end.getUTCMonth() + 1}월 ${end.getUTCDate()}일`;
    return `${year}년 ${month}월 ${day}일~${endText}`;
}

function formatBannerAuctionDateTime(value, { minusMinute = false } = {}) {
    if (!value) return '-';
    const date = new Date(new Date(value).getTime() - (minusMinute ? 60 * 1000 : 0));
    if (Number.isNaN(date.getTime())) return '-';
    return date.toLocaleString('ko-KR', { timeZone: 'Asia/Seoul', month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit', hour12: false });
}

function bindBannerAuctionAdminEvents() {
    if (BANNER_AUCTION_ADMIN_STATE.filtersBound) return;
    BANNER_AUCTION_ADMIN_STATE.filtersBound = true;
    const bindFilter = (id, key, { resetStore = false } = {}) => {
        document.getElementById(id)?.addEventListener('change', (event) => {
            BANNER_AUCTION_ADMIN_STATE[key] = event.target.value;
            if (resetStore) BANNER_AUCTION_ADMIN_STATE.storeNo = '';
            ADMIN_LIST_STATE['banner-auction'].page = 1;
            loadBannerAuctionAdmin();
        });
    };
    bindFilter('banner-auction-month', 'month');
    bindFilter('banner-auction-placement', 'placement', { resetStore: true });
    bindFilter('banner-auction-store', 'storeNo');
    bindFilter('banner-auction-status', 'status');
    document.getElementById('banner-auction-retry-btn')?.addEventListener('click', loadBannerAuctionAdmin);
    document.getElementById('banner-auction-tbody')?.addEventListener('click', handleBannerAuctionAction);
}

async function loadBannerAdsAdmin() {
    bindBannerAuctionAdminEvents();
    await loadBannerAuctionAdmin();
}

async function loadBannerAuctionAdmin() {
    toggleLoading('banner-auction', true);
    try {
        const { month, placement, storeNo, status } = BANNER_AUCTION_ADMIN_STATE;
        const query = {};
        if (month) query.month = month;
        if (placement) query.placement = placement;
        if (placement === 'LIVE' && storeNo) query.storeNo = storeNo;
        if (status) query.status = status;
        const response = await APIClient.get('/admin/banner-auction', query);
        const data = response.content || null;
        BANNER_AUCTION_ADMIN_STATE.data = data;
        BANNER_AUCTION_ADMIN_STATE.month = data?.targetMonth || month;
        ADMIN_LIST_STATE['banner-auction'].items = data?.items || [];
        renderBannerAuctionFilters(data);
        renderBannerAuctionAdmin();
        showContent('banner-auction');
    } catch (error) {
        showError('banner-auction', error.message || '배너광고 목록을 불러오지 못했습니다.');
    }
}

function renderBannerAuctionFilters(data) {
    if (!data) return;
    const state = BANNER_AUCTION_ADMIN_STATE;
    const monthSelect = document.getElementById('banner-auction-month');
    if (monthSelect) {
        monthSelect.innerHTML = (data.months || []).map((period) => {
            const value = typeof period === 'string' ? period : period?.value;
            return `<option value="${sanitizeHTML(value)}" ${value === data.targetMonth ? 'selected' : ''}>${formatBannerAuctionMonth(value)}</option>`;
        }).join('');
    }
    const placementSelect = document.getElementById('banner-auction-placement');
    if (placementSelect) placementSelect.value = state.placement;
    const statusSelect = document.getElementById('banner-auction-status');
    if (statusSelect) statusSelect.value = state.status;
    const storeSelect = document.getElementById('banner-auction-store');
    if (storeSelect) {
        storeSelect.classList.toggle('hidden', state.placement !== 'LIVE');
        if (state.placement === 'LIVE') {
            storeSelect.innerHTML = ['<option value="">전체 매장</option>', ...(data.stores || []).map((store) => (
                `<option value="${store.storeNo}" ${String(store.storeNo) === String(state.storeNo) ? 'selected' : ''}>${sanitizeHTML(store.storeName)}</option>`
            ))].join('');
        }
    }
    const phase = document.getElementById('banner-auction-phase');
    if (phase) {
        const closeText = ['NOT_OPEN', 'BIDDING'].includes(data.phase) ? ` · 마감 ${formatBannerAuctionDateTime(data.schedule?.bidCloseAt, { minusMinute: true })}` : '';
        phase.textContent = `· ${formatBannerAuctionMonth(data.targetMonth)} ${BANNER_AUCTION_PHASE_LABELS[data.phase] || data.phase}${closeText}`;
    }
}

function renderBannerAuctionAdmin() {
    const tbody = document.getElementById('banner-auction-tbody');
    if (!tbody) return;
    const { filteredItems, pageItems, page, totalPages } = getAdminPagination('banner-auction');
    updateAdminTotal('banner-auction', filteredItems.length);
    if (!pageItems.length) {
        tbody.innerHTML = `<tr><td colspan="10">${filteredItems.length ? '현재 페이지에 표시할 배너광고가 없습니다.' : '조건에 맞는 배너광고 입찰이 없습니다.'}</td></tr>`;
        renderAdminPagination('banner-auction', totalPages, page);
        return;
    }
    const slotByPlacement = Object.fromEntries((BANNER_AUCTION_ADMIN_STATE.data?.placements || []).map((placement) => [placement.code, placement.slotCount]));
    tbody.innerHTML = pageItems.map((item) => {
        const rankText = item.rank
            ? `${item.rank}위${item.status === 'BIDDING' ? ` <small class="${item.withinSlots ? 'banner-auction-in' : 'banner-auction-out'}">${item.withinSlots ? '노출권' : `노출권 밖 (${slotByPlacement[item.placement]}슬롯)`}</small>` : ''}`
            : '-';
        const canHide = ['BIDDING', 'WON'].includes(item.status);
        const exposureText = !canHide
            ? '-'
            : (item.isHidden ? `노출 중지${item.hiddenReason ? `<br><small class="text-muted">${sanitizeHTML(item.hiddenReason)}</small>` : ''}` : '노출');
        const actions = [
            canHide ? `<button type="button" class="btn btn-sm btn-secondary" data-banner-auction-action="${item.isHidden ? 'show' : 'hide'}" data-bid-id="${item.id}">${item.isHidden ? '노출 재개' : '노출 중지'}</button>` : '',
            item.status === 'BIDDING' ? `<button type="button" class="btn btn-sm btn-danger" data-banner-auction-action="cancel" data-bid-id="${item.id}">입찰 취소</button>` : ''
        ].filter(Boolean).join(' ');
        return `
            <tr class="${item.isHidden ? 'banner-auction-row--hidden' : ''}">
                <td>${item.id}</td>
                <td>#${item.ownerUserId} ${sanitizeHTML(item.nickname || item.loginId || '')}</td>
                <td>${sanitizeHTML(item.businessName || '')}</td>
                <td>${BANNER_AUCTION_PLACEMENT_LABELS[item.placement] || sanitizeHTML(item.placement)}${item.storeName ? ` · ${sanitizeHTML(item.storeName)}` : ''}</td>
                <td>${rankText}</td>
                <td>${item.bidStamps.toLocaleString('ko-KR')}개<br><small class="text-muted">${formatBannerAuctionDateTime(item.bidUpdatedAt)}</small></td>
                <td>${BANNER_AUCTION_STATUS_LABELS[item.status] || sanitizeHTML(item.status)}</td>
                <td>${exposureText}</td>
                <td>${item.imageUrl
                    ? `<a href="${sanitizeHTML(item.linkUrl || item.imageUrl)}" target="_blank" rel="noopener noreferrer" title="${sanitizeHTML(item.linkUrl || '')}"><img class="banner-auction-thumb" src="${sanitizeHTML(item.imageUrl)}" alt="${sanitizeHTML(item.creativeTitle || '배너')}"></a>`
                    : '<span class="text-muted">이미지 없음</span>'}</td>
                <td>${actions || '-'}</td>
            </tr>
        `;
    }).join('');
    renderAdminPagination('banner-auction', totalPages, page);
}

async function handleBannerAuctionAction(event) {
    const button = event.target instanceof Element ? event.target.closest('[data-banner-auction-action]') : null;
    if (!button) return;
    const bidId = Number(button.dataset.bidId);
    const action = button.dataset.bannerAuctionAction;
    const item = (ADMIN_LIST_STATE['banner-auction'].items || []).find((row) => row.id === bidId);
    if (!item) return;
    const label = `${item.businessName} · ${BANNER_AUCTION_PLACEMENT_LABELS[item.placement] || item.placement}${item.storeName ? `(${item.storeName})` : ''}`;

    try {
        button.disabled = true;
        let response;
        if (action === 'hide') {
            const reason = window.prompt(`[${label}] 배너를 노출 중지합니다.\n회원에게 전달할 사유를 입력해주세요.`);
            if (reason == null) return;
            if (!reason.trim()) { alert('사유를 입력해주세요.'); return; }
            response = await APIClient.patch(`/admin/banner-auction/bids/${bidId}/visibility`, { hidden: true, reason: reason.trim() });
        } else if (action === 'show') {
            if (!window.confirm(`[${label}] 배너 노출을 재개할까요?`)) return;
            response = await APIClient.patch(`/admin/banner-auction/bids/${bidId}/visibility`, { hidden: false });
        } else if (action === 'cancel') {
            const reason = window.prompt(`[${label}] 입찰을 취소하고 스탬프 ${item.bidStamps}개를 환불합니다.\n회원에게 전달할 사유를 입력해주세요.`);
            if (reason == null) return;
            if (!reason.trim()) { alert('사유를 입력해주세요.'); return; }
            response = await APIClient.post(`/admin/banner-auction/bids/${bidId}/cancel`, { reason: reason.trim() });
        } else {
            return;
        }
        alert(response?.message || '처리되었습니다.');
        await loadBannerAuctionAdmin();
    } catch (error) {
        alert(error.message || '처리에 실패했습니다.');
    } finally {
        button.disabled = false;
    }
}

const STAMP_PAYMENT_ADMIN_STATE = { status: '', canManage: false, eventsBound: false };
const STAMP_PAYMENT_STATUS_LABELS = {
    READY: '결제 전', WAITING: '결제대기', PAID: '결제완료', FAILED: '실패·요청취소',
    CANCELING: '취소 확인 중', CANCELED: '결제취소', REFUND_REQUESTED: '환불 신청', REFUNDED: '환불완료'
};
const STAMP_REFUND_STATUS_LABELS = { REQUESTED: '처리 대기', COMPLETED: '완료', REJECTED: '거절' };

function bindStampPaymentsAdminEvents() {
    if (STAMP_PAYMENT_ADMIN_STATE.eventsBound) return;
    STAMP_PAYMENT_ADMIN_STATE.eventsBound = true;
    document.getElementById('stamp-payments-status')?.addEventListener('change', (event) => {
        STAMP_PAYMENT_ADMIN_STATE.status = event.target.value;
        ADMIN_LIST_STATE['stamp-payments'].page = 1;
        loadStampPaymentsAdmin();
    });
    document.getElementById('stamp-payments-retry-btn')?.addEventListener('click', loadStampPaymentsAdmin);
    document.getElementById('stamp-payments-tbody')?.addEventListener('click', handleStampPaymentAction);
}

async function loadStampPaymentsAdmin() {
    bindStampPaymentsAdminEvents();
    toggleLoading('stamp-payments', true);
    try {
        const query = STAMP_PAYMENT_ADMIN_STATE.status ? { status: STAMP_PAYMENT_ADMIN_STATE.status } : {};
        const response = await APIClient.get('/admin/stamp-payments', query);
        ADMIN_LIST_STATE['stamp-payments'].items = response.items || [];
        STAMP_PAYMENT_ADMIN_STATE.canManage = Boolean(response.canManage);
        renderStampPaymentsAdmin();
        showContent('stamp-payments');
    } catch (error) {
        showError('stamp-payments', error.message || '스탬프 결제 목록을 불러오지 못했습니다.');
    }
}

function renderStampRefundInfo(item) {
    const lines = [];
    if (item.refundId) {
        lines.push(`<strong>${STAMP_REFUND_STATUS_LABELS[item.refundStatus] || sanitizeHTML(item.refundStatus)}</strong> · ${Number(item.refundAmount).toLocaleString('ko-KR')}원 · 스탬프 ${Number(item.refundStampCount)}개`);
        if (item.refundFee) lines.push(`수수료 ${Number(item.refundFee).toLocaleString('ko-KR')}원 공제 후 금액`);
        if (item.refundStatus === 'REQUESTED' && item.transferAvailableAt) lines.push(`송금 가능일: ${formatBannerAuctionDateTime(item.transferAvailableAt)}부터`);
        if (item.bankName) lines.push(sanitizeHTML(`${item.bankName} ${item.accountNumber} ${item.accountHolder}`));
        lines.push(`사유: ${sanitizeHTML(item.refundReason)}`);
        if (item.adminNote) lines.push(`처리 메모: ${sanitizeHTML(item.adminNote)}`);
    }
    if (item.failureMessage) lines.push(`<span class="banner-auction-out">${sanitizeHTML(item.failureMessage)}</span>`);
    return lines.join('<br>') || '-';
}

function renderStampPaymentsAdmin() {
    const tbody = document.getElementById('stamp-payments-tbody');
    if (!tbody) return;
    const { filteredItems, pageItems, page, totalPages } = getAdminPagination('stamp-payments');
    updateAdminTotal('stamp-payments', filteredItems.length);

    tbody.innerHTML = pageItems.map((item) => {
        const actions = [];
        if (STAMP_PAYMENT_ADMIN_STATE.canManage && item.status === 'REFUND_REQUESTED') {
            actions.push(['complete', '환불 완료', 'btn-primary']);
            if (item.refundFee) actions.push(['complete-no-fee', '공제 없이 완료', 'btn-secondary']);
            actions.push(['reject', '거절', 'btn-danger']);
        } else if (STAMP_PAYMENT_ADMIN_STATE.canManage && item.status === 'CANCELING') {
            actions.push(['canceled', '취소 완료', 'btn-primary'], ['restore', '결제완료로 복구', 'btn-secondary']);
        }
        const buttons = actions.map(([action, label, style]) => `<button type="button" class="btn btn-sm ${style}" data-stamp-payment-action="${action}" data-order-id="${sanitizeHTML(item.orderId)}">${label}</button>`).join(' ');
        return `
            <tr>
                <td>${sanitizeHTML(item.orderId)}<br><small class="text-muted">페이앱 ${sanitizeHTML(item.mulNo) || '-'}</small></td>
                <td>${sanitizeHTML(item.nickname)}<br><small class="text-muted">${sanitizeHTML(item.loginId)} · ID ${Number(item.userId)}</small></td>
                <td>${sanitizeHTML(item.planName)}<br><small class="text-muted">스탬프 ${Number(item.stampCount)}개</small></td>
                <td>${Number(item.amount).toLocaleString('ko-KR')}원</td>
                <td>${sanitizeHTML(item.payTypeLabel) || '-'}${item.vbankAccount ? `<br><small class="text-muted">${sanitizeHTML(`${item.vbankName || ''} ${item.vbankAccount}`)}${item.status === 'WAITING' && item.vbankExpiresAt ? `<br>기한 ${formatBannerAuctionDateTime(item.vbankExpiresAt)}` : ''}</small>` : ''}</td>
                <td>${STAMP_PAYMENT_STATUS_LABELS[item.status] || sanitizeHTML(item.status)}</td>
                <td>${formatBannerAuctionDateTime(item.createdAt)}<br><small class="text-muted">결제 ${formatBannerAuctionDateTime(item.approvedAt)}</small></td>
                <td>${renderStampRefundInfo(item)}</td>
                <td>${buttons || '-'}</td>
            </tr>`;
    }).join('') || '<tr><td colspan="9" class="text-center">스탬프 결제 내역이 없습니다.</td></tr>';
    renderAdminPagination('stamp-payments', totalPages, page);
}

async function handleStampPaymentAction(event) {
    const button = event.target instanceof Element ? event.target.closest('[data-stamp-payment-action]') : null;
    if (!button) return;
    const action = button.dataset.stampPaymentAction;
    const item = ADMIN_LIST_STATE['stamp-payments'].items.find((row) => row.orderId === button.dataset.orderId);
    if (!item) return;
    const waiveFee = action === 'complete-no-fee';
    const amount = `${(Number(item.refundAmount || item.amount) + (waiveFee ? Number(item.refundFee) : 0)).toLocaleString('ko-KR')}원`;

    let path = `/admin/stamp-payments/refunds/${item.refundId}`;
    let data = { action };
    if (action === 'complete' || waiveFee) {
        data = { action: 'complete', waiveFee };
        const isEarly = item.transferAvailableAt && new Date(item.transferAvailableAt) > new Date();
        if (!window.confirm(`${isEarly ? '아직 결제 후 3일이 지나지 않은 건입니다.\n\n' : ''}${item.nickname}님에게 ${amount}을 실제로 환불하셨나요?\n\n이 버튼은 송금하지 않고 환불 완료 상태로만 바꿉니다. 처리 후에는 계좌번호를 다시 볼 수 없습니다.`)) return;
    } else if (action === 'reject') {
        const note = window.prompt(`${item.nickname}님의 환불 신청을 거절하고 스탬프 ${item.refundStampCount}개를 되돌립니다.\n회원에게 전달할 사유를 입력해주세요.`);
        if (note == null) return;
        if (!note.trim()) { alert('사유를 입력해주세요.'); return; }
        data = { action, note: note.trim() };
    } else {
        const canceled = action === 'canceled';
        if (!window.confirm(canceled
            ? '페이앱 관리자에서 취소된 결제인지 확인하셨나요? 취소 완료로 처리합니다.'
            : '페이앱 관리자에서 취소되지 않은 결제인지 확인하셨나요? 결제완료로 되돌리고 스탬프를 복구합니다.')) return;
        path = `/admin/stamp-payments/${encodeURIComponent(item.orderId)}/cancel-result`;
        data = { canceled };
    }

    button.disabled = true;
    try {
        const response = await APIClient.patch(path, data);
        alert(response?.message || '처리되었습니다.');
    } catch (error) {
        alert(error.message || '처리에 실패했습니다.');
    } finally {
        button.disabled = false;
        await Promise.all([loadStampPaymentsAdmin(), loadAdminReviewSummary()]);
    }
}

async function loadPosters() {
    toggleLoading('posters', true);
    try {
        const response = await APIClient.get('/admin/posters');
        adminPosters = response.content || [];
        const tbody = document.getElementById('posters-tbody');
        if (tbody) {
            tbody.innerHTML = adminPosters.length ? adminPosters.map((poster) => `
                <tr>
                    <td>${Number(poster.displayOrder || 0)}</td>
                    <td><img class="admin-poster-thumbnail" src="${sanitizeHTML(poster.imageUrl)}" alt=""></td>
                    <td>${sanitizeHTML(poster.title)}</td>
                    <td><span class="${poster.isActive ? 'status-active' : 'status-inactive'}">${poster.isActive ? '노출' : '비노출'}</span></td>
                    <td>${formatDate(poster.updatedAt || poster.createdAt)}</td>
                    <td><button class="btn btn-sm btn-secondary" type="button" data-poster-edit="${poster.id}">수정</button> <button class="btn btn-sm btn-danger" type="button" data-poster-delete="${poster.id}">삭제</button></td>
                </tr>`).join('') : '<tr><td colspan="6" class="text-center text-muted">등록된 포스터가 없습니다.</td></tr>';
            tbody.querySelectorAll('[data-poster-edit]').forEach((button) => button.addEventListener('click', () => fillPosterEditor(adminPosters.find((item) => Number(item.id) === Number(button.dataset.posterEdit)))));
            tbody.querySelectorAll('[data-poster-delete]').forEach((button) => button.addEventListener('click', () => deletePoster(Number(button.dataset.posterDelete))));
        }
        showContent('posters');
    } catch (error) { showError('posters', error.message || '포스터 목록을 불러오지 못했습니다.'); }
}

function setPosterHelp(message, color = '#6c757d') {
    const element = document.getElementById('posters-form-help');
    if (element) { element.textContent = message; element.style.color = color; }
}

function fillPosterEditor(poster = null) {
    editingPosterId = poster ? Number(poster.id) : null;
    document.getElementById('posters-editor-title').textContent = poster ? `포스터 수정 #${poster.id}` : '새 포스터 등록';
    document.getElementById('posters-form-title').value = poster?.title || '';
    document.getElementById('posters-form-display-order').value = Number(poster?.displayOrder || 0);
    document.getElementById('posters-form-is-active').value = String(poster ? Boolean(poster.isActive) : true);
    document.getElementById('posters-form-target-url').value = poster?.targetUrl || '';
    document.getElementById('posters-form-image-url').value = poster?.imageUrl || '';
    document.getElementById('posters-form-image-file').value = '';
    document.getElementById('posters-form-image-help').textContent = poster?.imageUrl ? '현재 이미지가 등록되어 있습니다. 새 파일을 선택하면 저장 시 교체됩니다.' : '포스터를 저장할 때 이미지가 함께 업로드됩니다.';
    document.getElementById('posters-save-btn').textContent = poster ? '수정 저장' : '포스터 등록';
    document.getElementById('posters-cancel-btn').classList.toggle('hidden', !poster);
    setPosterHelp('');
}

function resetPosterEditor() { fillPosterEditor(null); }

async function savePoster() {
    const file = document.getElementById('posters-form-image-file')?.files?.[0];
    const existingImageUrl = document.getElementById('posters-form-image-url').value.trim();
    const payload = { title: document.getElementById('posters-form-title').value.trim(), targetUrl: document.getElementById('posters-form-target-url').value.trim(), displayOrder: Number(document.getElementById('posters-form-display-order').value) || 0, isActive: document.getElementById('posters-form-is-active').value === 'true' };
    if (!payload.title || (!file && !existingImageUrl)) return setPosterHelp('관리용 이름과 이미지를 선택해주세요.', '#dc3545');
    if (file && !String(file.type).startsWith('image/')) return setPosterHelp('이미지 파일을 선택해주세요.', '#dc3545');
    const saveButton = document.getElementById('posters-save-btn');
    try {
        saveButton.disabled = true;
        if (file) {
            const dataUrl = await new Promise((resolve, reject) => { const reader = new FileReader(); reader.onload = () => resolve(reader.result); reader.onerror = reject; reader.readAsDataURL(file); });
            payload.imageFile = { dataUrl, fileName: file.name };
        }
        if (editingPosterId) await APIClient.put(`/admin/posters/${editingPosterId}`, payload); else await APIClient.post('/admin/posters', payload);
        resetPosterEditor(); await loadPosters(); setPosterHelp('포스터가 저장되었습니다.', '#198754');
    } catch (error) { setPosterHelp(error.message || '저장에 실패했습니다.', '#dc3545'); } finally { saveButton.disabled = false; }
}

async function deletePoster(id) {
    if (!window.confirm('이 포스터를 삭제할까요?')) return;
    try { await APIClient.delete(`/admin/posters/${id}`); if (editingPosterId === id) resetPosterEditor(); await loadPosters(); } catch (error) { alert(error.message || '삭제에 실패했습니다.'); }
}

function isValidExternalUrl(url) {
    try {
        const parsed = new URL(url);
        return parsed.protocol === 'http:' || parsed.protocol === 'https:';
    } catch (error) {
        return false;
    }
}


function setBusinessAdHelpMessage(message, color = '#6c757d') {
    const help = document.getElementById('business-ads-form-help');
    if (!help) return;
    help.textContent = message;
    help.style.color = color;
}

function fillBusinessAdEditorForm(ad = null) {
    const isEdit = Boolean(ad && Number.isInteger(Number(ad.id)));
    editingBusinessAdId = isEdit ? Number(ad.id) : null;
    const setValue = (id, value = '') => { const el = document.getElementById(id); if (el) el.value = value; };
    const setChecked = (id, value) => { const el = document.getElementById(id); if (el) el.checked = Boolean(value); };

    document.getElementById('business-ads-editor-title').textContent = isEdit ? `업체 광고 수정 #${ad.id}` : '새 업체 광고 등록';
    document.getElementById('business-ads-save-btn').textContent = isEdit ? '업체 광고 수정 저장' : '업체 광고 등록';
    document.getElementById('business-ads-cancel-btn')?.classList.toggle('hidden', !isEdit);
    setValue('business-ads-form-owner-user-id', ad?.ownerUserId || '');
    setValue('business-ads-form-plan-type', ad?.planType || 'BASIC');
    setValue('business-ads-form-business-name', ad?.businessName || '');
    setValue('business-ads-form-title', ad?.title || '');
    setValue('business-ads-form-manager-name', ad?.managerName || '');
    setValue('business-ads-form-manager-contact', ad?.managerContact || '');
    setValue('business-ads-form-region', ad?.region || '');
    setValue('business-ads-form-district', ad?.district || '');
    setValue('business-ads-form-category', ad?.category || '');
    setValue('business-ads-form-link-url', ad?.linkUrl || '#');
    setValue('business-ads-form-open-hour', ad?.openHour || '');
    setValue('business-ads-form-close-hour', ad?.closeHour || '');
    setValue('business-ads-form-kakao-talk-id', ad?.kakaoTalkId || '');
    setValue('business-ads-form-telegram-id', ad?.telegramId || '');
    setValue('business-ads-form-image-url', ad?.imageUrl || '');
    setValue('business-ads-form-stamp-event-description', ad?.stampEventDescription || '');
    setValue('business-ads-form-stamp-event-count', Number(ad?.stampEventCount || 0));
    setValue('business-ads-form-registration-status', ad?.registrationStatus || 'UNREGISTERED');
    setValue('business-ads-form-is-active', String(Boolean(ad?.isActive)));
    setValue('business-ads-form-display-order', Number(ad?.displayOrder || 0));
    setValue('business-ads-form-description', ad?.description || '');
    setChecked('business-ads-form-show-business-address-map', ad?.showBusinessAddressMap);
    setChecked('business-ads-form-use-stamp-event', ad?.useStampEvent);
    setValue('business-ads-form-image-file', '');
    const help = document.getElementById('business-ads-form-image-help');
    if (help) help.textContent = ad?.imageUrl ? '현재 이미지를 사용 중입니다. 새 파일 업로드 시 교체됩니다.' : '이미지를 선택하고 업로드 버튼을 누르세요.';
    setBusinessAdHelpMessage('');
}

function resetBusinessAdEditor() {
    void discardPendingBusinessAdImage();
    fillBusinessAdEditorForm(null);
    document.getElementById('business-ads-editor')?.classList.add('hidden');
}

async function openBusinessAdEditor(adId) {
    const target = (ADMIN_LIST_STATE['business-ads'].items || []).find((item) => Number(item.id) === Number(adId));
    if (!target) {
        alert('업체 광고 정보를 찾을 수 없습니다.');
        return;
    }
    await discardPendingBusinessAdImage();
    document.getElementById('business-ads-editor')?.classList.remove('hidden');
    fillBusinessAdEditorForm(target);
    document.getElementById('business-ads-editor-title')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

async function uploadBusinessAdImage() {
    const fileInput = document.getElementById('business-ads-form-image-file');
    const imageUrlInput = document.getElementById('business-ads-form-image-url');
    const uploadButton = document.getElementById('business-ads-image-upload-btn');
    const file = fileInput?.files?.[0];
    if (!file) return setBusinessAdHelpMessage('먼저 업로드할 이미지를 선택해주세요.', '#dc3545');
    if (!String(file.type || '').startsWith('image/')) return setBusinessAdHelpMessage('이미지 파일만 업로드할 수 있습니다.', '#dc3545');

    const dataUrl = await new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result);
        reader.onerror = () => reject(new Error('이미지 파일을 읽지 못했습니다.'));
        reader.readAsDataURL(file);
    });

    try {
        if (uploadButton) { uploadButton.disabled = true; uploadButton.textContent = '업로드 중...'; }
        const response = await APIClient.post('/uploads/ads/images', { files: [{ dataUrl, fileName: file.name }] });
        const uploaded = Array.isArray(response.files) ? response.files[0] : null;
        if (!uploaded?.url) throw new Error('업로드 URL을 받지 못했습니다.');
        const previousPendingUrl = pendingBusinessAdImageUrl;
        pendingBusinessAdImageUrl = uploaded.url;
        if (imageUrlInput) imageUrlInput.value = uploaded.url;
        if (previousPendingUrl && previousPendingUrl !== uploaded.url) {
            try {
                await deletePendingBusinessAdImage(previousPendingUrl);
            } catch (cleanupError) {
                console.error('이전 임시 업체 광고 이미지 삭제 실패:', cleanupError);
            }
        }
        setBusinessAdHelpMessage('대표 이미지가 업로드되었습니다.', '#198754');
    } catch (error) {
        setBusinessAdHelpMessage(error.message || '이미지 업로드에 실패했습니다.', '#dc3545');
    } finally {
        if (uploadButton) { uploadButton.disabled = false; uploadButton.textContent = '이미지 업로드'; }
    }
}

async function deletePendingBusinessAdImage(imageUrl, { keepalive = false } = {}) {
    const targetUrl = String(imageUrl || '').trim();
    if (!targetUrl) return;
    if (keepalive) {
        const token = Auth.getToken();
        const headers = { 'Content-Type': 'application/json' };
        if (token) headers.Authorization = `Bearer ${token}`;
        await fetch('/api/admin/business-ads/pending-image', {
            method: 'DELETE',
            headers,
            credentials: 'include',
            keepalive: true,
            body: JSON.stringify({ imageUrl: targetUrl })
        });
        return;
    }
    await APIClient.delete('/admin/business-ads/pending-image', { imageUrl: targetUrl });
}

async function discardPendingBusinessAdImage({ keepalive = false } = {}) {
    const targetUrl = pendingBusinessAdImageUrl;
    if (!targetUrl) return;
    pendingBusinessAdImageUrl = '';
    try {
        await deletePendingBusinessAdImage(targetUrl, { keepalive });
    } catch (error) {
        if (!keepalive) console.error('임시 업체 광고 이미지 삭제 실패:', error);
    }
}

function getBusinessAdAdminPayload() {
    const value = (id) => String(document.getElementById(id)?.value || '').trim();
    return {
        ownerUserId: Number.parseInt(value('business-ads-form-owner-user-id'), 10),
        businessName: value('business-ads-form-business-name'),
        managerName: value('business-ads-form-manager-name'),
        managerContact: value('business-ads-form-manager-contact'),
        title: value('business-ads-form-title'),
        imageUrl: value('business-ads-form-image-url'),
        linkUrl: value('business-ads-form-link-url') || '#',
        region: value('business-ads-form-region'),
        district: value('business-ads-form-district'),
        category: value('business-ads-form-category'),
        openHour: value('business-ads-form-open-hour'),
        closeHour: value('business-ads-form-close-hour'),
        kakaoTalkId: value('business-ads-form-kakao-talk-id'),
        telegramId: value('business-ads-form-telegram-id'),
        showBusinessAddressMap: Boolean(document.getElementById('business-ads-form-show-business-address-map')?.checked),
        useStampEvent: Boolean(document.getElementById('business-ads-form-use-stamp-event')?.checked),
        stampEventDescription: value('business-ads-form-stamp-event-description'),
        stampEventCount: Number.parseInt(value('business-ads-form-stamp-event-count'), 10) || 0,
        description: value('business-ads-form-description'),
        planType: value('business-ads-form-plan-type') || 'BASIC',
        registrationStatus: value('business-ads-form-registration-status') || 'UNREGISTERED',
        displayOrder: Number(value('business-ads-form-display-order')) || 0,
        isActive: value('business-ads-form-is-active') === 'true'
    };
}

async function saveBusinessAdAdmin() {
    const saveButton = document.getElementById('business-ads-save-btn');
    const wasEdit = Boolean(editingBusinessAdId);
    const payload = getBusinessAdAdminPayload();
    if (!wasEdit && (!Number.isInteger(payload.ownerUserId) || payload.ownerUserId <= 0)) return setBusinessAdHelpMessage('소유 회원 ID를 입력해주세요.', '#dc3545');
    if (!payload.title || !payload.imageUrl) return setBusinessAdHelpMessage('광고 제목과 대표 이미지 URL은 필수입니다.', '#dc3545');
    if (payload.linkUrl !== '#' && !isValidExternalUrl(payload.linkUrl)) return setBusinessAdHelpMessage('광고 링크 URL은 http:// 또는 https:// 형식이어야 합니다.', '#dc3545');
    if (payload.useStampEvent && (!payload.stampEventDescription || payload.stampEventCount <= 0)) return setBusinessAdHelpMessage('스탬프 이벤트 사용 시 설명과 사용 개수를 입력하세요.', '#dc3545');

    try {
        if (saveButton) { saveButton.disabled = true; saveButton.textContent = '저장 중...'; }
        if (wasEdit) await APIClient.put(`/admin/business-ads/${editingBusinessAdId}`, payload);
        else await APIClient.post('/admin/business-ads', payload);
        if (pendingBusinessAdImageUrl === payload.imageUrl) pendingBusinessAdImageUrl = '';
        else await discardPendingBusinessAdImage();
        resetBusinessAdEditor();
        await loadBusinessAdsAdmin();
        setBusinessAdHelpMessage('업체 광고가 저장되었습니다.', '#198754');
    } catch (error) {
        setBusinessAdHelpMessage(error.message || '업체 광고 저장에 실패했습니다.', '#dc3545');
    } finally {
        if (saveButton) { saveButton.disabled = false; saveButton.textContent = wasEdit ? '업체 광고 수정 저장' : '업체 광고 등록'; }
    }
}

window.addEventListener('pagehide', () => {
    void discardPendingBusinessAdImage({ keepalive: true });
});

function renderBusinessAdsAdminTable() {
    const tbody = document.getElementById('business-ads-tbody');
    if (!tbody) return;
    const { filteredItems, pageItems, page, totalPages } = getAdminPagination('business-ads');
    updateAdminTotal('business-ads', filteredItems.length);
    if (!pageItems.length) {
        tbody.innerHTML = `<tr><td colspan="10">${filteredItems.length ? '현재 페이지에 표시할 업체 광고가 없습니다.' : '등록된 업체 광고가 없습니다.'}</td></tr>`;
    } else {
        tbody.innerHTML = pageItems.map((ad) => `
            <tr>
                <td>${ad.id}</td>
                <td>#${ad.ownerUserId || '-'} ${sanitizeHTML(ad.ownerNickname || ad.ownerLoginId || '')}</td>
                <td>${sanitizeHTML(ad.businessName || '')}</td>
                <td>${sanitizeHTML(ad.title || '')}</td>
                <td>${sanitizeHTML([ad.region, ad.district].filter(Boolean).join(' '))}</td>
                <td>${sanitizeHTML(ad.planType || 'BASIC')}</td>
                <td>${sanitizeHTML(ad.registrationStatus || 'UNREGISTERED')}</td>
                <td>${ad.isActive ? '노출' : '숨김'}</td>
                <td>${Number(ad.viewCount || 0).toLocaleString('ko-KR')}</td>
                <td><button type="button" class="btn btn-sm btn-secondary" data-admin-action="edit-business-ad" data-target-id="${ad.id}">수정</button> <button type="button" class="btn btn-sm btn-danger" data-admin-action="delete" data-target-type="business-ad" data-target-id="${ad.id}">삭제</button></td>
            </tr>
        `).join('');
    }
    renderAdminPagination('business-ads', totalPages, page);
}

async function loadBusinessAdsAdmin() {
    toggleLoading('business-ads', true);
    try {
        const response = await APIClient.get('/admin/business-ads');
        ADMIN_LIST_STATE['business-ads'].items = response.content || [];
        renderBusinessAdsAdminTable();
        showContent('business-ads');
    } catch (error) {
        showError('business-ads', error.message || '업체 광고 목록을 불러오지 못했습니다.');
    }
}

async function loadSupportArticles() {
    toggleLoading('support', true);
    try {
        const articles = await fetchSupportArticles();
        ADMIN_LIST_STATE.support.items = articles;
        renderSupportTable();
        showContent('support');
    } catch (error) {
        showError('support', error.message || '공지/FAQ를 불러오지 못했습니다.');
    }
}

async function fetchSupportArticles() {
    const response = await APIClient.get('/admin/support', {
        category: currentSupportCategory,
        sourceType: 'SUPPORT'
    });
    return response.content || [];
}

async function openSupportModal(id = null, sourceType = 'SUPPORT') {
    const titleEl = document.getElementById('support-modal-title');
    const categoryEl = document.getElementById('support-form-category');
    const noticeOptionEl = document.getElementById('support-notice-options');
    const noticeTypeEl = document.getElementById('support-form-notice-type');
    const isPinnedEl = document.getElementById('support-form-is-pinned');
    const subjectEl = document.getElementById('support-form-title');
    const contentEl = document.getElementById('support-form-content');

    if (!categoryEl || !subjectEl || !contentEl) return;

    const syncNoticeOptionVisibility = () => {
        if (!noticeOptionEl) return;
        noticeOptionEl.classList.toggle('hidden', categoryEl.value !== 'NOTICE');
    };

    if (!id) {
        supportEditTarget = null;
        titleEl.textContent = '공지/FAQ 작성';
        categoryEl.value = currentSupportCategory;
        subjectEl.value = '';
        contentEl.value = '';
        if (noticeTypeEl) noticeTypeEl.value = 'NOTICE';
        if (isPinnedEl) isPinnedEl.checked = false;
    } else {
        let target;
        try {
            target = await APIClient.get(`/admin/support/article/${id}`, {
                sourceType
            });
        } catch (error) {
            alert(error.message || '글을 찾을 수 없습니다.');
            return;
        }

        const targetCategory = String(target.category || currentSupportCategory || 'NOTICE').toUpperCase();
        const targetNoticeType = String(target.noticeType || target.notice_type || 'NOTICE').toUpperCase();
        const targetIsPinned = Boolean(target.isPinned ?? target.is_pinned);

        supportEditTarget = { id: Number(target.sourceId || target.id), sourceType: String(target.sourceType || sourceType || 'SUPPORT') };
        titleEl.textContent = '공지/FAQ 수정';
        categoryEl.value = targetCategory;
        subjectEl.value = target.title || '';
        contentEl.value = target.content || '';
        if (noticeTypeEl) noticeTypeEl.value = targetNoticeType;
        if (isPinnedEl) isPinnedEl.checked = targetIsPinned;
    }

    categoryEl.onchange = syncNoticeOptionVisibility;
    syncNoticeOptionVisibility();

    showAdminModal('support-modal');
}

async function handleAdminTableActionClick(event) {
    const actionElement = event.target.closest('[data-admin-action]');
    if (!actionElement || actionElement.disabled) return;

    event.preventDefault();

    const action = actionElement.dataset.adminAction;
    const targetIdRaw = actionElement.dataset.targetId;
    const targetId = parseAdminTargetId(targetIdRaw);
    const targetType = String(actionElement.dataset.targetType || '').trim().toLowerCase();
    const sourceType = String(actionElement.dataset.sourceType || 'SUPPORT').trim().toUpperCase();
    const entryId = actionElement.dataset.entryId;
    const entryName = actionElement.dataset.entryName || '';

    if (action === 'sent-messages') {
        if (Number.isInteger(targetId)) {
            await openSentMessagesModal(targetId, actionElement.dataset.targetNickname || `회원 #${targetId}`);
        }
        return;
    }

    if (action === 'message-user' && Number.isInteger(targetId)) {
        openUserMessageModal(targetId, actionElement.dataset.targetNickname || `회원 #${targetId}`);
        return;
    }

    if (action === 'delete' && targetType === 'entry' && entryId) {
        openAdminActionModal({
            action,
            type: targetType,
            entryId,
            entryName
        });
        return;
    }

    if (action === 'delete' && Number.isInteger(targetId) && targetType) {
        openAdminActionModal({
            action,
            type: targetType,
            id: targetId,
            sourceType
        });
        return;
    }

    if (action === 'edit-entry' && entryId) {
        startEntryEdit({ entryId, workerName: entryName });
        return;
    }

    if (action === 'edit-business-ad' && Number.isInteger(targetId)) {
        await openBusinessAdEditor(targetId);
        return;
    }

    if (action === 'edit-support' && Number.isInteger(targetId)) {
        const category = encodeURIComponent(currentSupportCategory || 'NOTICE');
        const query = `?id=${targetId}&sourceType=${encodeURIComponent(sourceType)}&category=${category}`;
        window.location.href = `/admin/support/create${query}`;
        return;
    }

    if (action === 'edit-user' && Number.isInteger(targetId)) {
        await openUserEditModal(targetId);
        return;
    }

    if (action === 'preview-business-document') {
        openBusinessDocumentModal(actionElement);
        return;
    }

    if (action === 'review-business-application') {
        await reviewBusinessApplication(actionElement);
        return;
    }

    if (action === 'revoke-admin') {
        await revokeAdminRole(actionElement);
        return;
    }

    if (action === 'answer-inquiry' && Number.isInteger(targetId)) {
        await openInquiryAnswerModal(targetId);
        return;
    }

    if (action === 'edit-entry' && !entryId) {
        alert('엔트리 정보를 확인할 수 없어 요청을 처리하지 못했습니다. 목록을 새로고침 후 다시 시도해주세요.');
        return;
    }

    if (['delete', 'toggle-hide', 'edit-ad', 'edit-business-ad', 'edit-support', 'edit-user', 'answer-inquiry', 'review-business-application', 'preview-business-document', 'revoke-admin'].includes(action) && !entryId && !Number.isInteger(targetId)) {
        alert('대상 정보를 확인할 수 없어 요청을 처리하지 못했습니다. 목록을 새로고침 후 다시 시도해주세요.');
    }
}

function openUserMessageModal(userId, nickname) {
    messageTargetUser = { id: userId, nickname };
    document.getElementById('user-message-target').textContent = `${nickname} 회원에게 보내는 쪽지`;
    document.getElementById('user-message-title').value = '';
    document.getElementById('user-message-content').value = '';
    document.getElementById('user-message-result').textContent = '';
    showAdminModal('user-message-modal');
    document.getElementById('user-message-title')?.focus();
}

function closeUserMessageModal() {
    messageTargetUser = null;
    hideAdminModal('user-message-modal');
}

function renderSentMessages(messages = []) {
    const list = document.getElementById('admin-sent-messages-list');
    if (!list) return;
    if (!messages.length) {
        list.innerHTML = '<p class="admin-sent-messages-empty">보낸 쪽지가 없습니다.</p>';
        return;
    }

    list.innerHTML = messages.map((message) => `
        <article class="admin-sent-message-card">
            <div class="admin-sent-message-meta">
                <strong>받는 회원: ${sanitizeHTML(message.recipientNickname || `회원 #${message.recipientUserId}`)}</strong>
                <span>${sanitizeHTML(formatDate(message.createdAt))}</span>
            </div>
            <h4>${sanitizeHTML(message.title || '')}</h4>
            <p class="admin-sent-message-content">${sanitizeHTML(message.content || '')}</p>
            <div class="admin-sent-message-status">
                <span>보낸 관리자: ${sanitizeHTML(message.senderNickname || '운영팀')}</span>
                <span>${message.readAt ? `읽음 · ${sanitizeHTML(formatDate(message.readAt))}` : '읽지 않음'}</span>
            </div>
            <div class="admin-sent-message-actions">
                <button type="button" class="btn btn-sm btn-outline" data-edit-sent-message="${Number(message.id)}" data-message-title="${sanitizeHTML(message.title || '')}" data-message-content="${sanitizeHTML(message.content || '')}">수정</button>
                <button type="button" class="btn btn-sm btn-danger" data-delete-sent-message="${Number(message.id)}">삭제</button>
            </div>
        </article>
    `).join('');
}

function renderSentMessagesPagination({ page = 1, totalPages = 0, total = 0 } = {}) {
    const pagination = document.getElementById('admin-sent-messages-pagination');
    if (!pagination) return;
    if (!total) {
        pagination.innerHTML = '';
        return;
    }
    pagination.innerHTML = `
        <button type="button" class="btn btn-sm btn-outline" data-sent-messages-page="${page - 1}" ${page <= 1 ? 'disabled' : ''}>이전</button>
        <span>${page} / ${Math.max(totalPages, 1)} 페이지 · 총 ${Number(total).toLocaleString()}건</span>
        <button type="button" class="btn btn-sm btn-outline" data-sent-messages-page="${page + 1}" ${page >= totalPages ? 'disabled' : ''}>다음</button>
    `;
}

async function loadSentMessages(page = 1) {
    const list = document.getElementById('admin-sent-messages-list');
    const pagination = document.getElementById('admin-sent-messages-pagination');
    if (list) list.innerHTML = '<p class="text-muted">보낸 쪽지를 불러오는 중...</p>';
    if (pagination) pagination.innerHTML = '';
    if (!sentMessagesTargetUser) return;
    sentMessagesCurrentPage = page;
    try {
        const response = await APIClient.get('/admin/messages', {
            page,
            limit: 20,
            recipientUserId: sentMessagesTargetUser.id
        });
        renderSentMessages(response.rows || []);
        renderSentMessagesPagination(response);
    } catch (error) {
        if (list) list.innerHTML = `<p class="admin-sent-messages-error">${sanitizeHTML(error.message || '보낸 쪽지를 불러오지 못했습니다.')}</p>`;
    }
}

async function openSentMessagesModal(userId, nickname) {
    sentMessagesTargetUser = { id: userId, nickname };
    const target = document.getElementById('admin-sent-messages-target');
    if (target) target.textContent = `${nickname} 회원에게 보낸 쪽지 내역입니다.`;
    showAdminModal('admin-sent-messages-modal');
    await loadSentMessages(1);
}

function openSentMessageEditModal(message) {
    if (!Number.isInteger(message.id) || message.id <= 0) return;
    editingSentMessage = message;
    document.getElementById('admin-sent-message-edit-target').textContent = `${sentMessagesTargetUser?.nickname || '회원'} 회원에게 보낸 쪽지`;
    document.getElementById('admin-sent-message-edit-title').value = message.title;
    document.getElementById('admin-sent-message-edit-content').value = message.content;
    document.getElementById('admin-sent-message-edit-result').textContent = '';
    showAdminModal('admin-sent-message-edit-modal');
    document.getElementById('admin-sent-message-edit-title')?.focus();
}

function closeSentMessageEditModal() {
    editingSentMessage = null;
    hideAdminModal('admin-sent-message-edit-modal');
}

async function saveSentMessageEdit() {
    if (!editingSentMessage) return;
    const title = document.getElementById('admin-sent-message-edit-title')?.value.trim() || '';
    const content = document.getElementById('admin-sent-message-edit-content')?.value.trim() || '';
    const result = document.getElementById('admin-sent-message-edit-result');
    const button = document.getElementById('admin-sent-message-edit-save-btn');
    if (!title || !content) {
        result.textContent = '제목과 내용을 모두 입력해주세요.';
        return;
    }
    button.disabled = true;
    try {
        await APIClient.put(`/admin/messages/${editingSentMessage.id}`, { title, content });
        closeSentMessageEditModal();
        await loadSentMessages(sentMessagesCurrentPage);
    } catch (error) {
        result.textContent = error.message || '쪽지를 수정하지 못했습니다.';
    } finally {
        button.disabled = false;
    }
}

async function deleteSentMessage(messageId) {
    if (!Number.isInteger(messageId) || messageId <= 0) return;
    if (!window.confirm('이 쪽지를 삭제하시겠습니까? 받는 회원의 쪽지함에서도 삭제됩니다.')) return;
    try {
        await APIClient.delete(`/admin/messages/${messageId}`);
        await loadSentMessages(sentMessagesCurrentPage);
    } catch (error) {
        alert(error.message || '쪽지를 삭제하지 못했습니다.');
    }
}

function closeSentMessagesModal() {
    sentMessagesTargetUser = null;
    sentMessagesCurrentPage = 1;
    hideAdminModal('admin-sent-messages-modal');
}

async function sendUserMessage() {
    if (!messageTargetUser) return;
    const title = document.getElementById('user-message-title')?.value.trim() || '';
    const content = document.getElementById('user-message-content')?.value.trim() || '';
    const result = document.getElementById('user-message-result');
    const button = document.getElementById('user-message-send-btn');
    if (!title || !content) {
        result.textContent = '제목과 내용을 모두 입력해주세요.';
        return;
    }
    button.disabled = true;
    try {
        await APIClient.post(`/admin/users/${messageTargetUser.id}/messages`, { title, content });
        alert('쪽지를 보냈습니다.');
        closeUserMessageModal();
    } catch (error) {
        result.textContent = error.message || '쪽지를 보내지 못했습니다.';
    } finally {
        button.disabled = false;
    }
}

function closeSupportModal() {
    supportEditTarget = null;
    hideAdminModal('support-modal');
}

async function saveSupportArticle() {
    const category = document.getElementById('support-form-category')?.value || 'NOTICE';
    const noticeType = document.getElementById('support-form-notice-type')?.value || 'NOTICE';
    const isPinned = document.getElementById('support-form-is-pinned')?.checked || false;
    const title = document.getElementById('support-form-title')?.value?.trim();
    const content = document.getElementById('support-form-content')?.value?.trim();

    if (!title || !content) {
        alert('제목과 내용을 입력해주세요.');
        return;
    }

    try {
        if (supportEditTarget) {
            await APIClient.put(`/admin/support/${supportEditTarget.id}?sourceType=${encodeURIComponent(supportEditTarget.sourceType)}`, { category, title, content, noticeType, isPinned, sourceType: supportEditTarget.sourceType });
        } else {
            await APIClient.post('/admin/support', { category, title, content, noticeType, isPinned, sourceType: 'SUPPORT' });
        }

        currentSupportCategory = category;
        const categorySelect = document.getElementById('support-category');
        if (categorySelect) categorySelect.value = category;

        closeSupportModal();
        await loadSupportArticles();
    } catch (error) {
        alert(error.message || '저장에 실패했습니다.');
    }
}



function toInquiryTypeLabel(type) {
    const normalized = String(type || '').toLowerCase();
    if (normalized === 'post_report') return '게시글 신고';
    if (normalized === 'comment_report') return '댓글 신고';
    if (normalized === 'member_report') return '회원 신고';
    if (normalized === 'question') return '일반 문의';
    if (normalized === 'account') return '계정 문의';
    if (normalized === 'service_error') return '서비스 오류';
    if (normalized === 'ad_inquiry') return '광고 문의';
    if (normalized === 'etc' || normalized === 'other') return '기타';
    return '기타';
}

function toInquiryStatusInfo(status) {
    const normalized = String(status || '').toUpperCase();
    if (normalized === 'ANSWERED') return { text: '답변완료', className: 'is-completed' };
    return { text: '대기', className: '' };
}

async function loadInquiries() {
    toggleLoading('inquiries', true);
    try {
        const params = currentInquiryStatus ? { status: currentInquiryStatus } : {};
        const response = await APIClient.get('/admin/support/inquiries', params);
        ADMIN_LIST_STATE.inquiries.items = response.content || [];
        renderInquiriesTable();
        await loadAdminReviewSummary();
        showContent('inquiries');
    } catch (error) {
        showError('inquiries', error.message || '문의 목록을 불러오지 못했습니다.');
    }
}

async function openInquiryAnswerModal(inquiryId) {
    try {
        const response = await APIClient.get('/admin/support/inquiries', currentInquiryStatus ? { status: currentInquiryStatus } : {});
        const target = (response.content || []).find((item) => Number(item.id) === Number(inquiryId));
        if (!target) {
            alert('문의를 찾을 수 없습니다.');
            return;
        }

        inquiryAnswerTarget = target;
        document.getElementById('inquiry-answer-modal-title').textContent = `문의 #${target.id} 답변`;
        document.getElementById('inquiry-answer-target').innerHTML = `${sanitizeHTML(toInquiryTypeLabel(target.type))} · ${sanitizeHTML(target.userNickname || target.userLoginId || `회원#${target.userId}`)} · ${sanitizeHTML(target.title || '')}<div style="margin-top:6px;">${renderInquiryTargetSummary(target)}</div>`;
        document.getElementById('inquiry-answer-content').value = target.answerContent || '';
        showAdminModal('inquiry-answer-modal');
    } catch (error) {
        alert(error.message || '문의 정보를 불러오지 못했습니다.');
    }
}

function closeInquiryAnswerModal() {
    inquiryAnswerTarget = null;
    hideAdminModal('inquiry-answer-modal');
}

async function saveInquiryAnswer() {
    if (!inquiryAnswerTarget) return;
    const answerContent = document.getElementById('inquiry-answer-content')?.value?.trim() || '';
    if (!answerContent) {
        alert('답변 내용을 입력해주세요.');
        return;
    }

    try {
        await APIClient.put(`/admin/support/inquiries/${inquiryAnswerTarget.id}/answer`, { answerContent });
        closeInquiryAnswerModal();
        await loadInquiries();
    } catch (error) {
        alert(error.message || '답변 저장에 실패했습니다.');
    }
}


function bindAdminHideToggleButtons(container) {
    if (!container) return;

    const buttons = container.querySelectorAll('[data-admin-action="toggle-hide"]');
    buttons.forEach((button) => {
        button.onclick = async (event) => {
            event.preventDefault();
            event.stopPropagation();

            const targetId = parseAdminTargetId(button.dataset.targetId || '');
            const targetType = button.dataset.targetType;
            const isHidden = button.dataset.currentHidden === 'true';

            if (!Number.isInteger(targetId) || !targetType) {
                alert('대상 정보를 확인할 수 없어 요청을 처리하지 못했습니다. 목록을 새로고침 후 다시 시도해주세요.');
                return;
            }

            await toggleAdminHiddenState(button, {
                type: targetType,
                id: targetId,
                isHidden
            });
        };
    });
}

function renderAdminPostFlags(post) {
    const flags = [];
    if (isHiddenPost(post)) {
        flags.push('<span class="admin-comment-flag hidden">가려짐</span>');
    }
    return flags.join('');
}

function getAdminPostRowClass(post) {
    return isHiddenPost(post) ? 'admin-comment-row-hidden' : '';
}

function renderAdminCommentFlags(comment) {
    const flags = [];
    if (isHiddenComment(comment)) {
        flags.push('<span class="admin-comment-flag hidden">가려짐</span>');
    }
    if (isDeletedComment(comment)) {
        flags.push('<span class="admin-comment-flag deleted">삭제됨</span>');
    }
    if (isSecretComment(comment)) {
        flags.push('<span class="admin-comment-flag secret">비밀댓글</span>');
    }
    return flags.join('');
}

function getAdminCommentRowClass(comment) {
    const classes = [];
    if (isHiddenComment(comment)) classes.push('admin-comment-row-hidden');
    if (isDeletedComment(comment)) classes.push('admin-comment-row-deleted');
    if (isSecretComment(comment)) classes.push('admin-comment-row-secret');
    return classes.join(' ');
}

function isHiddenPost(post) {
    return Boolean(post.isHidden || post.is_hidden);
}

function isHiddenComment(comment) {
    return Boolean(comment.isHidden || comment.is_hidden);
}

function isDeletedComment(comment) {
    return Boolean(comment.isDeleted || comment.is_deleted);
}

function isSecretComment(comment) {
    return Boolean(comment.isSecret || comment.is_secret);
}

function toggleLoading(prefix, isLoading) {
    document.getElementById(`${prefix}-loading`)?.classList.toggle('hidden', !isLoading);
    document.getElementById(`${prefix}-error`)?.classList.add('hidden');
    if (isLoading) {
        document.getElementById(`${prefix}-content`)?.classList.add('hidden');
    }
}

function showContent(prefix) {
    document.getElementById(`${prefix}-loading`)?.classList.add('hidden');
    document.getElementById(`${prefix}-error`)?.classList.add('hidden');
    document.getElementById(`${prefix}-content`)?.classList.remove('hidden');
}

function showError(prefix, message) {
    document.getElementById(`${prefix}-loading`)?.classList.add('hidden');
    document.getElementById(`${prefix}-content`)?.classList.add('hidden');
    const errorBox = document.getElementById(`${prefix}-error`);
    const errorMessage = document.getElementById(`${prefix}-error-message`);
    if (errorMessage) errorMessage.textContent = message;
    if (errorBox) errorBox.classList.remove('hidden');
}

function showAdminModal(modalId) {
    const modal = document.getElementById(modalId);
    if (!modal) return;
    modal.classList.remove('hidden');
    modal.classList.add('show');
}

function hideAdminModal(modalId) {
    const modal = document.getElementById(modalId);
    if (!modal) return;
    modal.classList.remove('show');
    modal.classList.add('hidden');
}

function openAdminActionModal(target) {
    adminActionTarget = target;
    const modal = document.getElementById('delete-modal');
    const title = document.getElementById('delete-modal-title');
    const message = document.getElementById('delete-modal-message');
    const helpText = modal?.querySelector('.text-muted.text-sm');

    if (target.type === 'post') {
        if (title) title.textContent = '게시글 삭제';
        if (message) message.textContent = '이 게시글을 삭제하시겠습니까?';
    } else if (target.type === 'comment') {
        if (title) title.textContent = '댓글 삭제';
        if (message) message.textContent = '이 댓글을 삭제하시겠습니까?';
    } else if (target.type === 'user') {
        if (title) title.textContent = '회원 삭제';
        if (message) message.textContent = '이 회원을 삭제하시겠습니까?';
    } else if (target.type === 'entry') {
        if (title) title.textContent = '엔트리 삭제';
        if (message) message.textContent = `"${target.entryName || '선택한 엔트리'}" 항목을 삭제하시겠습니까?`;
        if (helpText) helpText.textContent = '삭제된 엔트리 이름은 복구할 수 없습니다.';
    } else if (target.type === 'support') {
        if (title) title.textContent = '공지/FAQ 삭제';
        if (message) message.textContent = '이 글을 삭제하시겠습니까?';
        if (helpText) helpText.textContent = '삭제된 내용은 복구할 수 없습니다.';
    } else {
        if (title) title.textContent = '공지/FAQ 삭제';
        if (message) message.textContent = '이 글을 삭제하시겠습니까?';
        if (helpText) helpText.textContent = '삭제된 내용은 복구할 수 없습니다.';
    }

    if (helpText && target.type !== 'entry') helpText.textContent = '삭제된 내용은 복구할 수 없습니다.';
    showAdminModal('delete-modal');
}

function closeDeleteModal() {
    adminActionTarget = null;
    hideAdminModal('delete-modal');
}

async function toggleAdminHiddenState(actionElement, target) {
    const nextHidden = !target.isHidden;
    const originalText = actionElement.textContent;
    const originalDisabled = actionElement.disabled;

    actionElement.disabled = true;
    actionElement.textContent = nextHidden ? '처리 중...' : '해제 중...';

    try {
        const resource = target.type === 'post' ? 'posts' : (target.type === 'attendance-comment' ? 'attendance-comments' : 'comments');
        await APIClient.put(`/admin/${resource}/${target.id}/hide`, { isHidden: nextHidden });
        if (target.type === 'post') await loadPosts();
        else if (target.type === 'attendance-comment') await loadAttendanceCommentsAdmin();
        else await loadComments();
    } catch (error) {
        actionElement.disabled = originalDisabled;
        actionElement.textContent = originalText;
        alert(error.message || '가리기 설정 변경에 실패했습니다.');
    }
}

async function confirmDelete() {
    if (!adminActionTarget) return;
    const confirmButton = document.getElementById('delete-confirm-btn');
    const originalText = confirmButton?.textContent || '삭제';

    try {
        if (confirmButton) {
            confirmButton.disabled = true;
            confirmButton.textContent = '삭제 중...';
        }
        if (adminActionTarget.type === 'post') {
            await APIClient.delete(`/admin/posts/${adminActionTarget.id}`);
            closeDeleteModal();
            await loadPosts();
        } else if (adminActionTarget.type === 'comment') {
            await APIClient.delete(`/admin/comments/${adminActionTarget.id}`);
            closeDeleteModal();
            await loadComments();
        } else if (adminActionTarget.type === 'attendance-comment') {
            await APIClient.delete(`/admin/attendance-comments/${adminActionTarget.id}`);
            closeDeleteModal();
            await loadAttendanceCommentsAdmin();
        } else if (adminActionTarget.type === 'business-ad') {
            await APIClient.delete(`/admin/business-ads/${adminActionTarget.id}`);
            closeDeleteModal();
            await loadBusinessAdsAdmin();
        } else if (adminActionTarget.type === 'entry') {
            await APIClient.delete(`/admin/entries/${encodeURIComponent(adminActionTarget.entryId)}`);
            if (editingEntryId === adminActionTarget.entryId) resetEntryEditor();
            closeDeleteModal();
            await loadEntries();
        } else if (adminActionTarget.type === 'support') {
            const primarySourceType = String(adminActionTarget.sourceType || 'SUPPORT').trim().toUpperCase();
            await APIClient.delete(`/admin/support/${adminActionTarget.id}?sourceType=${encodeURIComponent(primarySourceType)}`);
            closeDeleteModal();
            await loadSupportArticles();
        } else {
            throw new Error('삭제 대상 유형을 확인할 수 없습니다.');
        }
    } catch (error) {
        const fallbackMessage = adminActionTarget.action === 'toggle-hide' ? '가리기 설정 변경에 실패했습니다.' : '삭제에 실패했습니다.';
        alert(error.message || fallbackMessage);
    } finally {
        if (confirmButton) {
            confirmButton.disabled = false;
            confirmButton.textContent = originalText;
        }
    }
}

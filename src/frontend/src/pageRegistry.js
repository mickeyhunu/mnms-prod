/**
 * 파일 역할: 페이지 키와 실제 페이지 렌더링 모듈을 매핑하는 레지스트리 파일.
 */
import { adminPageConfig } from './pages/admin/config.js';
import { communityPageConfig } from './pages/community/config.js';
import { livePageConfig } from './pages/live/config.js';
import { postDetailPageConfig } from './pages/post-detail/config.js';
import { pieceChatPageConfig } from './pages/piece-chat/config.js';
import { rbtiPageConfig } from './pages/rbti/config.js';

const pageRegistry = {
  'piece-chat': pieceChatPageConfig,
  'member-profile': {
    template: `<main class="main-content">
        <div class="container">
            <header class="community-section-header">
                <div class="community-header-left">
                    <a href="/community" class="community-back-link icon-btn icon-btn-square" aria-label="커뮤니티로 이동">
                        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m15 18-6-6 6-6"></path></svg>
                    </a>
                    <span class="community-board-name">회원 프로필</span>
                </div>
                <div class="community-actions">
                    <button type="button" class="icon-btn icon-btn-square hidden" id="member-profile-report-btn" aria-label="이 회원 신고하기" title="회원 신고" disabled hidden>
                        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 17v-5a5 5 0 0 1 10 0v5"></path><path d="M5 20h14M12 3V1M4.2 6.2 2.8 4.8M19.8 6.2l1.4-1.4M8.5 17h7"></path></svg>
                    </button>
                </div>
            </header>
            <div id="member-profile-root" aria-live="polite">
                <section class="member-profile-card member-profile-empty"><p>회원 프로필을 불러오는 중입니다.</p></section>
            </div>
        </div>
    </main>`,
    styles: ["styles/common.css", "styles/layout.css", "styles/components.css", "styles/section-header.css", "styles/pages.css"],
    scripts: ["scripts/js/utils/constants.js", "scripts/js/utils/helpers.js", "scripts/js/utils/auth.js", "scripts/js/api/apiClient.js", "scripts/js/api/authAPI.js", "scripts/js/components/header.js", "scripts/js/pages/memberProfile.js", "scripts/js/components/footerNav.js"]
  },
  'admin': adminPageConfig,
  'rbti': rbtiPageConfig,
  'business-info': {
    template: `<header class="header">
        <div class="header-container">
            <a href="index.html" class="logo"><h1>미드나잇 맨즈</h1></a>
            <nav class="nav" id="navigation">
                <div class="nav-guest" id="nav-guest">
                    <a href="login.html" class="btn btn-outline btn-sm">로그인</a>
                    <a href="register.html" class="btn btn-outline btn-sm">회원가입</a>
                </div>
                <div class="nav-user hidden" id="nav-user">
                    <span class="user-nickname" id="user-nickname"></span>
                    <a href="admin.html" class="btn btn-secondary btn-sm hidden" id="admin-link">관리자</a>
                    <button class="btn btn-outline btn-sm" id="logout-btn">로그아웃</button>
                </div>
            </nav>
        </div>
    </header>

    <main class="main-content">
        <div class="container">
            <header class="community-section-header">
                <div class="community-header-left">
                    <span class="community-board-name">업체정보</span>
                </div>
                <div class="community-actions">
                    <button type="button" class="business-map-toggle" id="business-map-toggle" aria-controls="business-map-panel" aria-expanded="false" aria-label="지도로 보기">
                        <svg class="business-map-toggle__icon business-map-toggle__icon--map" width="19" height="19" viewBox="0 0 24 24" aria-hidden="true"><path d="M20 10c0 4.993-5.539 10.193-7.399 11.799a1 1 0 0 1-1.202 0C9.539 20.193 4 14.993 4 10a8 8 0 0 1 16 0"></path><circle cx="12" cy="10" r="3"></circle></svg>
                        <svg class="business-map-toggle__icon business-map-toggle__icon--list" width="19" height="19" viewBox="0 0 24 24" aria-hidden="true"><path d="M3 5h.01"></path><path d="M3 12h.01"></path><path d="M3 19h.01"></path><path d="M8 5h13"></path><path d="M8 12h13"></path><path d="M8 19h13"></path></svg>
                        <span id="business-map-toggle-label">지도</span>
                    </button>
                </div>
            </header>

            <section class="business-directory-card">
                <div class="business-directory-filter-v2" aria-label="업체 필터">
                    <div class="business-filter-row business-filter-row--top">
                        <div class="business-filter-left">
                            <div href="#" class="business-geo" title="GPS" aria-label="위치">
                                <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2C8.686 2 6 4.686 6 8c0 4.5 6 12 6 12s6-7.5 6-12c0-3.314-2.686-6-6-6Zm0 8.5A2.5 2.5 0 1 1 12 5.5a2.5 2.5 0 0 1 0 5Z"></path></svg>
                            </div>
                            <a href="#" class="business-badge" data-filter-toggle="region"><span id="business-region-badge-label">지역 전체</span><i class="business-chevron" aria-hidden="true"></i></a>
                            <a href="#" class="business-badge hidden" id="business-district-trigger" data-filter-toggle="district"><span id="business-district-badge-label">세부 지역</span><i class="business-chevron" aria-hidden="true"></i></a>
                            <a href="#" class="business-badge" data-filter-toggle="category"><span id="business-category-badge-label">업종 전체</span><i class="business-chevron" aria-hidden="true"></i></a>
                        </div>
                        <div class="business-filter-right">
                            <div type="button" class="business-search-btn" id="business-search-btn" aria-label="업소검색">
                                <svg viewBox="0 0 512 512" aria-hidden="true">
                                    <path d="m495,466.1l-119.2-119.2c29.1-35.5 46.5-80.8 46.5-130.3 0-113.5-92.1-205.6-205.6-205.6-113.6,0-205.7,92.1-205.7,205.7s92.1,205.7 205.7,205.7c49.4,0 94.8-17.4 130.3-46.5l119.1,119.1c8,8 20.9,8 28.9,0 8-8 8-20.9 0-28.9zm-443.2-249.4c-1.42109e-14-91 73.8-164.8 164.8-164.8 91,0 164.8,73.8 164.8,164.8s-73.8,164.8-164.8,164.8c-91,0-164.8-73.8-164.8-164.8z"></path>
                                </svg>
                            </div>
                            <div class="business-filter-search">
                                <input type="search" id="business-keyword-filter" placeholder="업체 검색">
                            </div>
                        
                        </div>
                    </div>

                    <input type="hidden" id="business-region-filter" value="">
                    <input type="hidden" id="business-district-filter" value="">
                    <input type="hidden" id="business-category-filter" value="">
                    <input type="hidden" id="business-sort-filter" value="popular">

                    <div class="business-filter-menu" id="business-menu-region">
                        <div class="business-filter-menu__content" id="business-menu-region-items"></div>
                    </div>
                    <div class="business-filter-menu" id="business-menu-district">
                        <div class="business-filter-menu__content" id="business-menu-district-items"></div>
                    </div>
                    <div class="business-filter-menu" id="business-menu-category">
                        <div class="business-filter-menu__content" id="business-menu-category-items"></div>
                    </div>
                </div>
                <ul class="business-directory-list" id="business-directory-list"></ul>
                <p class="text-muted hidden" id="business-directory-empty" style="padding: 15px">등록된 업체정보가 없습니다.</p>
                <div class="business-map-panel hidden" id="business-map-panel" aria-label="광고중인 업체 위치 지도">
                    <div class="business-map-canvas" id="business-map-canvas"></div>
                    <p class="business-map-status" id="business-map-status" aria-live="polite"></p>
                    <button type="button" class="business-map-locate" id="business-map-locate" aria-label="내 현재 위치로 이동" title="내 위치">
                        <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="7"></circle><circle cx="12" cy="12" r="3"></circle><path d="M12 2v3M12 19v3M2 12h3M19 12h3"></path></svg>
                    </button>
                    <div class="business-map-sheet" id="business-map-sheet" role="dialog" aria-label="선택한 업체 정보" inert></div>
                </div>
            </section>

        </div>
    </main>

    <script src="scripts/js/utils/constants.js"></script>
    <script src="scripts/js/utils/helpers.js"></script>
    <script src="scripts/js/utils/auth.js"></script>
    <script src="scripts/js/api/apiClient.js"></script>
    <script src="scripts/js/api/authAPI.js"></script>
    <script src="scripts/js/components/header.js"></script>
    <script src="scripts/js/components/businessDirectoryItem.js"></script>
    <script src="scripts/js/pages/businessInfo.js"></script>
    <script src="scripts/js/components/footerNav.js"></script>`,
    styles: ["styles/common.css", "styles/layout.css", "styles/components.css", "styles/section-header.css", "styles/pages.css"],
    scripts: ["scripts/js/utils/constants.js", "scripts/js/utils/helpers.js", "scripts/js/utils/auth.js", "scripts/js/api/apiClient.js", "scripts/js/api/authAPI.js", "scripts/js/components/header.js", "scripts/js/components/businessDirectoryItem.js", "scripts/js/pages/businessInfo.js", "scripts/js/components/footerNav.js"]
  },
  'business-info-detail': {
    template: `<header class="header">
        <div class="header-container">
            <a href="index.html" class="logo"><h1>미드나잇 맨즈</h1></a>
            <nav class="nav" id="navigation">
                <div class="nav-guest" id="nav-guest">
                    <a href="login.html" class="btn btn-outline btn-sm">로그인</a>
                    <a href="register.html" class="btn btn-outline btn-sm">회원가입</a>
                </div>
                <div class="nav-user hidden" id="nav-user">
                    <span class="user-nickname" id="user-nickname"></span>
                    <a href="admin.html" class="btn btn-secondary btn-sm hidden" id="admin-link">관리자</a>
                    <button class="btn btn-outline btn-sm" id="logout-btn">로그아웃</button>
                </div>
            </nav>
        </div>
    </header>

    <main class="main-content business-profile-page">
        <div class="container">
            <header class="community-section-header">
                <div class="community-header-left">
                    <a href="/business-info" class="community-back-link icon-btn icon-btn-square" aria-label="업체정보 목록으로 이동">
                        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m15 18-6-6 6-6"></path></svg>
                    </a>
                    <span class="community-board-name">업체정보</span>
                </div>
            </header>

            <section id="business-profile-detail" aria-live="polite">
                <p class="text-muted">업체정보를 불러오는 중입니다.</p>
            </section>
        </div>
        <footer class="bottom-nav-footer hidden" id="business-profile-call-footer">
            <div class="business-profile-call-bar" id="business-profile-call-bar">
                <button type="button" class="btn btn-primary business-profile-visit-button hidden" id="business-profile-visit-button" aria-haspopup="dialog" aria-controls="business-profile-event-modal">이벤트</button>
                <a class="btn btn-primary business-profile-call-button" id="business-profile-call-button" href="#">전화하기</a>
            </div>
        </footer>
        <div class="business-profile-modal business-profile-event-modal hidden" id="business-profile-event-modal" role="dialog" aria-modal="true" aria-labelledby="business-profile-event-modal-title">
            <div class="business-profile-modal-backdrop" data-business-profile-event-close></div>
            <div class="business-profile-modal-panel business-profile-event-modal-panel">
                <button type="button" class="business-profile-modal-close" data-business-profile-event-close aria-label="이벤트 창 닫기">×</button>
                <h3 id="business-profile-event-modal-title">스탬프 이벤트</h3>
                <p class="business-profile-event-modal-description" id="business-profile-event-modal-description">방문 인증 또는 스탬프 사용을 선택해주세요.</p>
                <div class="business-profile-event-modal-actions" id="business-profile-event-modal-actions">
                    <button type="button" class="btn btn-primary business-profile-event-action" id="business-profile-visit-verification-button">방문 인증</button>
                    <button type="button" class="btn btn-primary business-profile-event-action business-profile-event-action--stamp" id="business-profile-stamp-use-button">스탬프 사용</button>
                </div>
            </div>
        </div>
    </main>

    <script src="scripts/js/utils/constants.js"></script>
    <script src="scripts/js/utils/helpers.js"></script>
    <script src="scripts/js/utils/auth.js"></script>
    <script src="scripts/js/api/apiClient.js"></script>
    <script src="scripts/js/api/authAPI.js"></script>
    <script src="scripts/js/components/header.js"></script>
    <script src="scripts/js/components/businessDirectoryItem.js"></script>
    <script src="scripts/js/pages/businessInfo.js"></script>
`,
    styles: ["styles/common.css", "styles/layout.css", "styles/components.css", "styles/section-header.css", "styles/pages.css"],
    scripts: ["scripts/js/utils/constants.js", "scripts/js/utils/helpers.js", "scripts/js/utils/auth.js", "scripts/js/api/apiClient.js", "scripts/js/api/authAPI.js", "scripts/js/components/header.js", "scripts/js/components/businessDirectoryItem.js", "scripts/js/pages/businessInfo.js"]
  },
  'ad-profile-management': {
    template: `<header class="header">
        <div class="header-container">
            <a href="index.html" class="logo"><h1>미드나잇 맨즈</h1></a>
            <nav class="nav" id="navigation">
                <div class="nav-guest" id="nav-guest">
                    <a href="login.html" class="btn btn-outline btn-sm">로그인</a>
                    <a href="register.html" class="btn btn-outline btn-sm">회원가입</a>
                </div>
                <div class="nav-user hidden" id="nav-user">
                    <span class="user-nickname" id="user-nickname"></span>
                    <a href="admin.html" class="btn btn-secondary btn-sm hidden" id="admin-link">관리자</a>
                    <button class="btn btn-outline btn-sm" id="logout-btn">로그아웃</button>
                </div>
            </nav>
        </div>
    </header>

    <main class="main-content">
        <div class="container">
            <header class="community-section-header">
                <div class="community-header-left">
                    <a href="/my-page" class="community-back-link icon-btn icon-btn-square" aria-label="마이페이지로 이동">
                        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m15 18-6-6 6-6"></path></svg>
                    </a>
                    <span class="community-board-name">업체광고프로필 관리</span>
                </div>
            </header>

            <section class="ad-profile-page" aria-label="업체광고프로필 관리 폼">
                <div class="ad-profile-notice">
                    <p>미드나잇맨즈에서 성매매와 관련된 광고를 할 경우,</p>
                    <p>서비스 이용이 제한되며 법적 처벌을 받을 수 있어요.</p>
                    <a href="/support/notice/provision">자세히 보기</a>
                </div>

                <div class="ad-profile-section">
                    <h3>광고프로필</h3>

                    <div class="ad-profile-image-upload">
                        <div class="ad-profile-image-upload-control">
                            <button id="ad-profile-image-upload-btn" class="ad-profile-image-preview-wrap ad-image-dropzone h-70px w-70px" type="button" aria-label="대표이미지 업로드" aria-describedby="ad-profile-image-help">
                                <img id="ad-profile-image-preview" class="ad-profile-image-preview hidden" src="/assets/image/ad-profile-default.webp" alt="대표이미지 미리보기">
                                <svg class="ad-profile-image-add-icon stroke-font-gray" xmlns="http://www.w3.org/2000/svg" fill="none" stroke="currentColor" viewBox="0 0 20 20" width="18" height="18" aria-hidden="true">
                                    <path stroke-linecap="round" stroke-width="1.5" d="M9.754.75v18M18.75 9.753h-18"></path>
                                </svg>
                            </button>
                            <button id="ad-profile-image-clear-btn" type="button" class="business-license-clear-btn ad-profile-image-clear-btn hidden" aria-label="대표이미지 첨부 이미지 삭제"><span aria-hidden="true">×</span></button>
                        </div>
                        <div class="ad-profile-image-upload-main">
                            <label class="ad-profile-image-label" for="ad-profile-image-input">대표이미지</label>
                            <p class="ad-profile-image-help" id="ad-profile-image-help">
                                이미지 권장 사이즈: 가로 600px, 세로 600px (1:1 비율)<br>
                                대표 이미지가 없다면, <br>
                                광고 활성화 후 1~3일 내에 자동으로 제작됩니다.<br>
                                움직이는 이미지는 등록할 수 없습니다.
                            </p>
                            <input id="ad-profile-image-input" class="hidden" type="file" accept="image/*">
                        </div>
                    </div>
                    <div class="ad-profile-grid ad-profile-grid--single">
                        <label>
                            <span>업소명</span>
                            <input id="ad-profile-name" type="text" maxlength="24" placeholder="업소명을 입력해주세요." required>
                        </label>
                        <label>
                            <span>담당자명</span>
                            <input id="ad-profile-manager" type="text" maxlength="24" placeholder="담당자명을 입력해주세요." required>
                        </label>
                        <label>
                            <span>담당자 연락처</span>
                            <input id="ad-profile-manager-contact" type="text" maxlength="13" placeholder="담당자 연락처를 입력해주세요." required>
                        </label>
                    </div>

                    <div class="ad-profile-grid ad-profile-grid--region">
                        <label>
                            <span>지역</span>
                            <select id="ad-profile-region" required>
                                <option value="" selected>선택</option>
                            </select>
                        </label>
                        <label>
                            <span>세부 지역</span>
                            <select id="ad-profile-district" required>
                                <option value="" selected>선택</option>
                            </select>
                        </label>
                    </div>

                    <div class="ad-profile-grid">
                        <label>
                            <span>업종</span>
                            <select id="ad-profile-category" required>
                                <option value="" selected>선택</option>
                                <option value="룸">룸</option>
                                <option value="바">바</option>
                                <option value="클럽">클럽</option>
                                <option value="기타">기타</option>
                            </select>
                        </label>
                    </div>

                    <div class="ad-profile-grid">
                        <label>
                            <span>영업시간</span>
                            <div class="ad-profile-time-row">
                                <select id="ad-profile-open-hour" required></select>
                                <span class="ad-profile-time-separator">~</span>
                                <select id="ad-profile-close-hour" required></select>
                            </div>
                        </label>
                    </div>

                    <div class="ad-profile-additional-info" aria-labelledby="ad-profile-additional-info-title">
                        <div class="ad-profile-additional-info-heading">
                            <h3 id="ad-profile-additional-info-title">부가 정보<span>(선택)</span></h3>
                        </div>
                        <input id="ad-profile-kakao-talk-id" type="text" maxlength="50" placeholder="카카오톡 아이디를 입력해주세요." autocomplete="off">
                        <input id="ad-profile-telegram-id" type="text" maxlength="50" placeholder="텔레그램 아이디를 입력해주세요." autocomplete="off">
                        <label class="ad-profile-map-toggle" for="ad-profile-show-business-address-map">
                            <input id="ad-profile-show-business-address-map" type="checkbox">
                            <span>사업자등록기준 주소지 미니맵 노출</span>
                        </label>
                        <label class="ad-profile-map-toggle" for="ad-profile-use-stamp-event">
                            <input id="ad-profile-use-stamp-event" type="checkbox">
                            <span>스탬프 이벤트 사용</span>
                        </label>
                        <div class="ad-profile-stamp-event-fields" hidden>
                            <input id="ad-profile-stamp-event-description" type="text" maxlength="200" placeholder="이벤트 설명 입력." disabled>
                            <label class="ad-profile-stamp-event-count" for="ad-profile-stamp-event-count">
                                <span>스탬프 차감갯수</span>
                                <input id="ad-profile-stamp-event-count" type="number" min="5" max="999" inputmode="numeric" placeholder="5" disabled>
                                <span>개</span>
                            </label>
                        </div>
                        <p class="ad-profile-map-toggle-help ad-profile-stamp-event-help" hidden>이벤트 설명과 스탬프 차감갯수(최소 5개)를 필수로 입력해주세요.</p>
                        <label class="ad-profile-map-toggle" for="ad-profile-use-piece-chat-notice">
                            <input id="ad-profile-use-piece-chat-notice" type="checkbox">
                            <span>조각채팅 인사말 사용</span>
                        </label>
                        <textarea id="ad-profile-piece-chat-notice" maxlength="500" rows="3" aria-label="조각 안내 문구" aria-describedby="ad-profile-piece-chat-notice-help" placeholder="" disabled hidden></textarea>
                        <p id="ad-profile-piece-chat-notice-help" class="ad-profile-map-toggle-help ad-profile-piece-chat-notice-help" hidden>조각장소로 선택되어 채팅이 생성될 때 최초 1회 전송할 안내 문구를 입력해주세요.</p>
                    </div>
                </div>

                <div class="ad-profile-section">
                    <h3>상세정보</h3>
                    <input id="ad-profile-title" type="text" maxlength="50" placeholder="제목을 입력해주세요." required>
                    <div class="ad-profile-editor ad-profile-editor--quill" aria-label="광고 상세정보 웹 에디터">
                        <div id="ad-profile-description-toolbar" class="ad-profile-quill-toolbar" aria-label="텍스트 편집 도구">
                            <span class="ql-formats">
                                <select class="ql-size" aria-label="글씨 크기">
                                    <option value="small">작게</option>
                                    <option selected>기본</option>
                                    <option value="large">크게</option>
                                    <option value="huge">아주 크게</option>
                                </select>
                            </span>
                            <span class="ql-formats">
                                <button type="button" class="ql-bold" aria-label="굵게"></button>
                                <button type="button" class="ql-italic" aria-label="기울임"></button>
                                <button type="button" class="ql-underline" aria-label="밑줄"></button>
                                <button type="button" class="ql-strike" aria-label="취소선"></button>
                            </span>
                            <span class="ql-formats">
                                <select class="ql-color" aria-label="글자색"></select>
                                <select class="ql-background" aria-label="배경색"></select>
                            </span>
                            <span class="ql-formats">
                                <select class="ql-align" aria-label="문단 정렬"></select>
                            </span>
                            <span class="ql-formats">
                                <button type="button" class="ql-image" aria-label="이미지 첨부"></button>
                            </span>
                        </div>
                        <input id="ad-profile-editor-image-input" class="hidden" accept="image/*" type="file" multiple>
                        <div id="ad-profile-description-editor" class="ad-profile-editor-content"></div>
                        <div id="ad-profile-editor-image-resize" class="ad-profile-editor-image-resize hidden" aria-live="polite">
                            <label for="ad-profile-editor-image-size">이미지 크기</label>
                            <input id="ad-profile-editor-image-size" type="range" min="20" max="100" step="5" value="100" aria-label="상세정보 이미지 크기 조정">
                            <output id="ad-profile-editor-image-size-value" for="ad-profile-editor-image-size">100%</output>
                        </div>
                    </div>
                    <textarea id="ad-profile-description" class="hidden" maxlength="1000" placeholder="내용을 입력해주세요." required></textarea>
                </div>

                <div class="ad-profile-preview">
                    <button type="button" class="ad-profile-preview-toggle" id="ad-profile-preview-toggle" aria-expanded="false" aria-controls="ad-profile-preview-content">
                        <span>미리보기</span>
                    </button>
                    <div id="ad-profile-preview-content" class="ad-profile-preview-content hidden">
                        <ul class="business-directory-list ad-profile-preview-list">
                            <li class="business-directory-item ad-profile-preview-item">
                                <img id="ad-profile-preview-image" class="business-directory-thumbnail" src="/src/assets/image/ad-profile-default.webp" alt="대표이미지 미리보기">
                                <div class="business-directory-main">
                                    <div class="business-directory-meta">
                                        <span class="business-directory-manager" id="ad-profile-preview-manager">🌱 <strong class="business-directory-manager-nickname">담당자</strong> · 0일째 광고중</span>
                                        <span class="business-directory-views">조회수 0</span>
                                    </div>
                                    <h4 id="ad-profile-preview-title">[선택-업소명] 제목을 입력해주세요.</h4>
                                    <p class="business-directory-region-detail" id="ad-profile-preview-detail">선택 선택 · 선택 · 시간선택 ~ 시간선택</p>
                                </div>
                            </li>
                        </ul>
                        <div class="ad-profile-user-preview" aria-label="사용자에게 표시되는 광고프로필 화면 미리보기">
                            <article class="business-profile-standalone ad-profile-user-preview-card">
                            <div class="business-profile-hero">
                                <div class="business-profile-image-frame">
                                    <img id="ad-profile-detail-preview-image-blur" class="business-profile-image-blur" src="/src/assets/image/ad-profile-default.webp" alt="" aria-hidden="true">
                                    <img id="ad-profile-detail-preview-image" class="business-profile-image" src="/src/assets/image/ad-profile-default.webp" alt="대표이미지 미리보기">
                                </div>
                                <div class="business-profile-summary">
                                    <p class="business-profile-eyebrow" id="ad-profile-detail-preview-eyebrow">선택 선택 · 선택</p>
                                    <h2 id="ad-profile-detail-preview-title">[선택-업소명] 제목을 입력해주세요.</h2>
                                    <div class="business-profile-stats">
                                        <span id="ad-profile-detail-preview-hours">영업시간 시간선택 ~ 시간선택</span>
                                        <span>조회수 0</span>
                                    </div>
                                </div>
                            </div>
                            <dl class="business-profile-info">
                                <div class="business-profile-info-pair">
                                    <div class="business-profile-info-item"><dt><span aria-hidden="true">🏢</span>업체명</dt><dd id="ad-profile-detail-preview-business-name">업소명</dd></div>
                                    <div class="business-profile-info-item"><dt><span aria-hidden="true">👤</span>담당자</dt><dd id="ad-profile-detail-preview-manager-name">담당자</dd></div>
                                </div>
                                <div class="business-profile-info-pair">
                                    <div class="business-profile-info-item"><dt><span aria-hidden="true">📍</span>지역</dt><dd id="ad-profile-detail-preview-region">선택 선택</dd></div>
                                    <div class="business-profile-info-item"><dt><span aria-hidden="true">🏷️</span>업종</dt><dd id="ad-profile-detail-preview-category">선택</dd></div>
                                </div>
                                <div class="business-profile-info-item business-profile-info-item--contact">
                                    <dd>
                                        <span class="business-profile-contact-item">
                                            <span class="business-profile-contact-label"><span aria-hidden="true">📞</span>연락처</span>
                                            <span class="business-profile-contact-value" id="ad-profile-detail-preview-manager-contact">연락처</span>
                                        </span>
                                        <span class="business-profile-contact-item hidden" id="ad-profile-detail-preview-kakao-row">
                                            <span class="business-profile-contact-label"><span aria-hidden="true">💬</span>카카오톡</span>
                                            <span class="business-profile-contact-value" id="ad-profile-detail-preview-kakao">-</span>
                                        </span>
                                        <span class="business-profile-contact-item hidden" id="ad-profile-detail-preview-telegram-row">
                                            <span class="business-profile-contact-label"><span aria-hidden="true">✈️</span>텔레그램</span>
                                            <span class="business-profile-contact-value" id="ad-profile-detail-preview-telegram">-</span>
                                        </span>
                                    </dd>
                                </div>
                                <div class="business-profile-info-item business-profile-info-item--stamp hidden" id="ad-profile-detail-preview-stamp-row">
                                    <dt><span aria-hidden="true">🎟️</span>스탬프 이벤트</dt>
                                    <dd>
                                        <div class="business-profile-stamp-summary">
                                            <div class="business-profile-stamp-summary-row">
                                                <button type="button" class="business-profile-stamp-summary-label" aria-label="방문 인증 안내 보기">방문 인증시</button>
                                                <span class="business-profile-stamp-summary-value">스탬프 1개 지급</span>
                                            </div>
                                            <div class="business-profile-stamp-summary-row" id="ad-profile-detail-preview-stamp-use-row">
                                                <button type="button" class="business-profile-stamp-summary-label" id="ad-profile-detail-preview-stamp-count-label" aria-label="스탬프 사용 안내 보기">스탬프 5개 사용시</button>
                                                <span class="business-profile-stamp-summary-value" id="ad-profile-detail-preview-stamp-description">이벤트 설명</span>
                                            </div>
                                        </div>
                                    </dd>
                                </div>
                            </dl>
                            <section class="business-profile-location-section hidden" id="ad-profile-detail-preview-map-section" aria-label="위치정보">
                                <h3>위치정보</h3>
                                <div class="business-profile-location">
                                    <div class="business-profile-mini-map ad-profile-detail-preview-map-placeholder">지도 미리보기</div>
                                    <p class="business-profile-map-address">사업자등록기준 주소지가 표시됩니다.</p>
                                </div>
                            </section>
                            <section class="business-profile-description" aria-label="업체 상세정보">
                                <h3>상세정보</h3>
                                <div class="business-profile-description-content" id="ad-profile-detail-preview-description"><p>등록된 상세정보가 없습니다.</p></div>
                            </section>
                            </article>
                        </div>
                    </div>
                </div>
                
                <div class="ad-profile-submit-wrap">
                    <button id="ad-profile-draft-btn" class="btn btn-secondary hidden" type="button">임시저장</button>
                    <button id="ad-profile-save-btn" class="btn btn-primary" type="button">광고프로필 저장</button>
                </div>
                <div class="ad-profile-notice ad-profile-notice--bottom">
                    <p>미드나잇맨즈 광고관리 규정에 위배되는 내용을 입력할 경우,</p>
                    <p>별도 안내 없이 수정되거나 반려될 수 있어요.</p>
                </div>
            </section>
        </div>
    </main>`,
    styles: ["styles/common.css", "styles/layout.css", "styles/components.css", "styles/section-header.css", "https://cdn.jsdelivr.net/npm/quill@1.3.7/dist/quill.snow.css", "styles/pages.css"],
    scripts: ["scripts/js/utils/constants.js", "scripts/js/utils/helpers.js", "scripts/js/utils/auth.js", "scripts/js/api/apiClient.js", "scripts/js/api/authAPI.js", "scripts/js/components/header.js", "https://cdn.jsdelivr.net/npm/quill@1.3.7/dist/quill.min.js", "scripts/js/pages/adProfileManagement.js", "scripts/js/components/footerNav.js"]
  },
  'business-apply': {
    template: `<header class="header">
        <div class="header-container">
            <a href="index.html" class="logo"><h1>미드나잇 맨즈</h1></a>
            <nav class="nav" id="navigation">
                <div class="nav-guest" id="nav-guest">
                    <a href="login.html" class="btn btn-outline btn-sm">로그인</a>
                    <a href="register.html" class="btn btn-outline btn-sm">회원가입</a>
                </div>
                <div class="nav-user hidden" id="nav-user">
                    <span class="user-nickname" id="user-nickname"></span>
                    <a href="admin.html" class="btn btn-secondary btn-sm hidden" id="admin-link">관리자</a>
                    <button class="btn btn-outline btn-sm" id="logout-btn">로그아웃</button>
                </div>
            </nav>
        </div>
    </header>

    <main class="main-content">
        <div class="container">
            <header class="community-section-header">
                <div class="community-header-left">
                    <a href="/my-page" class="community-back-link icon-btn icon-btn-square" aria-label="마이페이지로 이동">
                        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m15 18-6-6 6-6"></path></svg>
                    </a>
                    <span class="community-board-name">기업회원 신청</span>
                </div>
            </header>

            <section class="business-apply-page" aria-label="기업회원 신청 안내 및 동의">
                <div class="business-apply-hero">
                    <p class="business-apply-eyebrow">기업회원 전환 안내</p>
                    <h2>기업회원 전환 안내</h2>
                    <p>기업회원은 광고 및 홍보 활동을 위한 계정으로, 일반회원과 이용 권한이 다르게 적용됩니다.</p>
                </div>

                <div class="business-apply-section">
                    <h3>기업회원 기능 미리보기</h3>
                    <p class="business-apply-preview-desc">기업회원으로 전환되면 아래 기능을 이용할 수 있습니다.</p>
                    <div id="business-feature-preview"></div>
                </div>

                <div class="business-apply-section">
                    <h3>이용 권한 변경</h3>
                    <ul class="business-apply-policy-list">
                        <li>기업회원으로 전환된 계정은 일반회원으로 복구할 수 없습니다.</li>
                        <li>기업회원은 일반 커뮤니티 게시판 이용이 제한됩니다.</li>
                        <li>기업회원은 홍보게시판만 이용할 수 있으며, 이용 조건은 운영정책에 따라 적용됩니다.</li>
                        <li>기업회원은 일반 게시판의 게시글 작성, 댓글 작성 등 일부 커뮤니티 활동이 제한될 수 있습니다.</li>
                        <li>PLAY - LIVE 서비스 이용 조건은 일반회원과 다르게 적용됩니다.</li>
                        <li>기업회원 관련 정책은 서비스 운영정책에 따라 변경될 수 있습니다.</li>
                    </ul>
                </div>

                <div class="business-apply-section business-apply-consent-box">
                    <h3>필수 동의</h3>
                    <label class="business-apply-consent-item">
                        <input type="checkbox" data-business-apply-consent required>
                        <span>위 기업회원 이용정책 및 권한 변경 사항을 확인하였으며 이에 동의합니다.</span>
                    </label>
                </div>

                <div class="business-apply-bottom-notice" aria-label="기업회원 전환 유의사항">
                    <p>※ 기업회원 전환 전 일반회원 권한 및 이용 범위를 충분히 확인하시기 바랍니다.</p>
                    <p>※ 기업회원 전환 후에는 일반회원으로 복구되지 않습니다.</p>
                </div>

                <div class="ad-profile-actions">
                    <button id="business-apply-submit-btn" class="btn btn-primary" type="button" disabled>동의 후 사업자정보 제출하기</button>
                </div>
            </section>
        </div>
    </main>`,
    styles: ["styles/common.css", "styles/layout.css", "styles/components.css", "styles/section-header.css", "styles/pages.css"],
    scripts: ["scripts/js/utils/constants.js", "scripts/js/utils/helpers.js", "scripts/js/utils/auth.js", "scripts/js/api/apiClient.js", "scripts/js/api/authAPI.js", "scripts/js/components/header.js", "scripts/js/components/businessFeaturePreview.js", "scripts/js/pages/businessApply.js", "scripts/js/components/footerNav.js"]
  },
  'business-management': {
    template: `<header class="header">
        <div class="header-container">
            <a href="index.html" class="logo"><h1>미드나잇 맨즈</h1></a>
            <nav class="nav" id="navigation">
                <div class="nav-guest" id="nav-guest">
                    <a href="login.html" class="btn btn-outline btn-sm">로그인</a>
                    <a href="register.html" class="btn btn-outline btn-sm">회원가입</a>
                </div>
                <div class="nav-user hidden" id="nav-user">
                    <span class="user-nickname" id="user-nickname"></span>
                    <a href="admin.html" class="btn btn-secondary btn-sm hidden" id="admin-link">관리자</a>
                    <button class="btn btn-outline btn-sm" id="logout-btn">로그아웃</button>
                </div>
            </nav>
        </div>
    </header>

    <main class="main-content">
        <div class="container">
            <header class="community-section-header">
                <div class="community-header-left">
                    <a href="/my-page" class="community-back-link icon-btn icon-btn-square" aria-label="마이페이지로 이동">
                        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m15 18-6-6 6-6"></path></svg>
                    </a>
                    <span class="community-board-name" id="business-management-page-title">사업자정보 관리</span>
                </div>
            </header>

            <section class="business-info-page" id="business-management-form" aria-label="사업자 정보 관리 폼">
                <div class="business-info-notice">
                    <p>미드나잇맨즈에서 성매매와 관련된 광고를 할 경우,</p>
                    <p>서비스 이용이 제한되며 법적 처벌을 받을 수 있어요.</p>
                    <a href="/support/notice/provision">자세히 보기</a>
                </div>
                <div id="business-management-review-notice" class="business-management-review-notice hidden" role="status" aria-live="polite"></div>

                <div class="business-info-section">
                    <div class="business-license-upload-grid" aria-label="사업자 증빙 이미지 첨부">
                        <div class="business-license-upload-item">
                            <h3>사업자등록증</h3>
                            <input id="business-license-input" class="hidden" type="file" accept="image/*">
                            <button id="business-license-upload-btn" class="business-license-upload-btn" type="button" aria-label="사업자등록증 업로드">
                                <svg xmlns="http://www.w3.org/2000/svg" fill="currentColor" viewBox="0 0 24 24" width="24" height="24" aria-hidden="true">
                                    <path d="M9 4.5 7.6 6H5.25A2.25 2.25 0 0 0 3 8.25v8.25a2.25 2.25 0 0 0 2.25 2.25h13.5A2.25 2.25 0 0 0 21 16.5V8.25A2.25 2.25 0 0 0 18.75 6H16.4L15 4.5H9Zm3 11.25a3.75 3.75 0 1 1 0-7.5 3.75 3.75 0 0 1 0 7.5Zm0-2.25a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3Z"></path>
                                </svg>
                            </button>
                        </div>
                        <div class="business-license-upload-item">
                            <h3>영업허가증</h3>
                            <input id="business-permit-input" class="hidden" type="file" accept="image/*">
                            <button id="business-permit-upload-btn" class="business-license-upload-btn" type="button" aria-label="영업허가증 업로드">
                                <svg xmlns="http://www.w3.org/2000/svg" fill="currentColor" viewBox="0 0 24 24" width="24" height="24" aria-hidden="true">
                                    <path d="M9 4.5 7.6 6H5.25A2.25 2.25 0 0 0 3 8.25v8.25a2.25 2.25 0 0 0 2.25 2.25h13.5A2.25 2.25 0 0 0 21 16.5V8.25A2.25 2.25 0 0 0 18.75 6H16.4L15 4.5H9Zm3 11.25a3.75 3.75 0 1 1 0-7.5 3.75 3.75 0 0 1 0 7.5Zm0-2.25a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3Z"></path>
                                </svg>
                            </button>
                        </div>
                    </div>
                    <div class="business-info-guide">
                        <p>• 사업자등록증과 영업허가증에 가려지는 부분이 없어야해요.</p>
                        <p>• 이미지에 왜곡이나 흐린 부분이 있는지 확인해주세요.</p>
                        <p>• 흐릿하거나 어두운 사진은 승인 지연의 원인이 될 수 있습니다.</p>
                    </div>
                </div>

                <div class="business-info-section">
                    <h3>사업자 상세정보</h3>
                    <div class="business-verify-row">
                        <input id="business-number" type="text" maxlength="12" placeholder="사업자 번호를 입력해주세요.">
                        <button id="business-verify-btn" type="button" disabled>검증</button>
                    </div>
                    <input id="business-name" type="text" maxlength="100" placeholder="사업자 상호를 입력해주세요.">
                    <input id="business-owner" type="text" maxlength="24" placeholder="대표자명을 입력해주세요.">
                    <div class="business-address-wrap">
                        <input id="business-address" type="text" maxlength="100" placeholder="사업자 주소를 입력해주세요." readonly>
                        <button id="business-address-search-btn" type="button" aria-label="주소 검색">
                            <svg xmlns="http://www.w3.org/2000/svg" fill="currentColor" viewBox="0 0 24 24" height="20" width="20">
                                <path d="M19.975 8.187c-.97-4.61-4.697-6.687-7.97-6.687h-.01c-3.264 0-7 2.066-7.97 6.677-1.082 5.15 1.951 9.424 4.596 12.17C9.6 21.363 10.742 22.5 12 22.5s2.408-1.136 3.38-2.154c2.644-2.745 5.677-7.008 4.595-12.159m-7.97 5.001c-1.61 0-2.913-1.407-2.913-3.144S10.396 6.9 12.005 6.9s2.912 1.407 2.912 3.144-1.303 3.144-2.912 3.144"></path>
                            </svg>
                        </button>
                    </div>
                    <input id="business-address-detail" type="text" maxlength="100" placeholder="(선택) 상세 주소를 입력해주세요.">
                </div>

                <div class="ad-profile-actions">
                    <button id="business-info-save-btn" class="btn btn-primary" type="button" disabled>사업자정보 저장</button>
                </div>

                <div class="business-info-notice business-info-notice--bottom">
                    <p>광고프로필과 다른 사업자이거나 상세정보에 오탈자가 있을 경우,</p>
                    <p>별도 안내 없이 수정되거나 반려될 수 있어요.</p>
                </div>
            </section>
        </div>
    </main>`,
    styles: ["styles/common.css", "styles/layout.css", "styles/components.css", "styles/section-header.css", "styles/pages.css"],
    scripts: ["scripts/js/utils/constants.js", "scripts/js/utils/helpers.js", "scripts/js/utils/auth.js", "scripts/js/api/apiClient.js", "scripts/js/api/authAPI.js", "scripts/js/components/header.js", "scripts/js/components/businessDirectoryItem.js", "scripts/js/pages/businessInfo.js", "scripts/js/components/footerNav.js"]
  },
  'stamp-purchase': {
    template: `<header class="header">
        <div class="header-container">
            <a href="index.html" class="logo"><h1>미드나잇 맨즈</h1></a>
            <nav class="nav" id="navigation">
                <div class="nav-guest" id="nav-guest">
                    <a href="login.html" class="btn btn-outline btn-sm">로그인</a>
                    <a href="register.html" class="btn btn-outline btn-sm">회원가입</a>
                </div>
                <div class="nav-user hidden" id="nav-user">
                    <span class="user-nickname" id="user-nickname"></span>
                    <a href="admin.html" class="btn btn-secondary btn-sm hidden" id="admin-link">관리자</a>
                    <button class="btn btn-outline btn-sm" id="logout-btn">로그아웃</button>
                </div>
            </nav>
        </div>
    </header>

    <main class="main-content">
        <div class="container">
            <header class="community-section-header">
                <div class="community-header-left">
                    <a href="/my-page" class="community-back-link icon-btn icon-btn-square" aria-label="마이페이지로 이동">
                        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m15 18-6-6 6-6"></path></svg>
                    </a>
                    <span class="community-board-name">스탬프 구매</span>
                </div>
            </header>

            <section class="ad-purchase-layout stamp-purchase-layout" aria-label="스탬프 구매 상품 안내">
                <article class="stamp-plan-detail" id="stamp-plan-detail">
                    <h2 class="stamp-plan-title">스탬프 상품</h2>
                    <div class="stamp-plan-table-wrap">
                        <table class="stamp-plan-table">
                            <thead>
                                <tr>
                                    <th scope="col">상품</th>
                                    <th scope="col">구성</th>
                                    <th scope="col">금액</th>
                                </tr>
                            </thead>
                            <tbody id="stamp-plan-list"></tbody>
                        </table>
                    </div>
                </article>

                <hr class="ad-payment-divider">

                <article class="ad-payment-card stamp-payment-card hidden" id="stamp-payment-card" aria-label="결제 정보" aria-live="polite">
                    <h3 class="ad-payment-title">결제정보</h3>
                    <dl class="ad-payment-list">
                        <div class="ad-payment-row">
                            <dt>선택한 상품</dt>
                            <dd id="stamp-selected-product">-</dd>
                        </div>
                        <div class="ad-payment-row">
                            <dt>상품 금액</dt>
                            <dd id="stamp-product-price">-</dd>
                        </div>
                        <div class="ad-payment-row">
                            <dt>부가세 (VAT)</dt>
                            <dd id="stamp-vat-price">-</dd>
                        </div>
                    </dl>
                    <div class="ad-payment-total">
                        <strong>총 결제 금액</strong>
                        <strong id="stamp-total-price">-</strong>
                    </div>
                    <div class="stamp-refund-summary" aria-labelledby="stamp-refund-summary-title">
                        <strong id="stamp-refund-summary-title">청약철회·환불 핵심 안내</strong>
                        <ul>
                            <li>결제내용을 받은 날부터 7일 이내에 신청할 수 있습니다. 일부 사용했다면 사용분과 보너스 회수분을 반영해 남은 유상 스탬프 금액을 환불합니다.</li>
                            <li><strong>환불 시 건당 500원 공제:</strong> 가상계좌 결제는 결제사를 통한 취소가 불가능해 회사가 직접 계좌이체로 환불합니다. 이에 따른 가상계좌 결제 수수료와 이체 비용으로 500원을 뺀 금액을 보내드립니다.</li>
                            <li><strong>결제 후 3일 이내 즉시 환불 불가:</strong> 입금과 정산 확인이 필요해 결제일부터 3일이 지난 뒤 환불금을 보내드립니다. 신청은 그 전에도 할 수 있습니다.</li>
                            <li>정상적으로 광고 노출이 시작된 사용분은 단순 변심으로 환불·복구되지 않습니다.</li>
                            <li>회사 귀책 환불이거나 관계 법령에서 공제를 제한하는 경우에는 500원을 공제하지 않습니다.</li>
                        </ul>
                        <a href="/board/terms#stamp-purchase-refund-policy" target="_blank" rel="noopener noreferrer">스탬프 청약철회·환불 정책 전문 보기</a>
                    </div>
                    <div class="stamp-payment-widget">
                        <div class="stamp-payment-phone hidden" id="stamp-payment-phone-field">
                            <label for="stamp-payment-phone">휴대폰 번호</label>
                            <input type="tel" id="stamp-payment-phone" inputmode="numeric" autocomplete="tel" maxlength="13" placeholder="01012345678">
                        </div>
                        <p class="stamp-payment-widget-status" id="stamp-payment-status" role="status" aria-live="polite"></p>
                    </div>
                </article>
            </section>
        </div>
    </main>

    <div class="stamp-purchase-submit-bar hidden" id="stamp-purchase-submit-bar">
        <button type="button" class="btn btn-primary ad-purchase-submit" id="stamp-purchase-submit" disabled>스탬프 구매하기</button>
    </div>

    <script src="scripts/js/components/footerNav.js"></script>`,
    styles: ["styles/common.css", "styles/layout.css", "styles/components.css", "styles/section-header.css", "styles/pages.css"],
    scripts: ["scripts/js/utils/constants.js", "scripts/js/utils/helpers.js", "scripts/js/utils/auth.js", "scripts/js/api/apiClient.js", "scripts/js/api/authAPI.js", "scripts/js/components/header.js", "scripts/js/components/footerNav.js", "scripts/js/pages/stampPurchase.js"]
  },
  'ad-purchase': {
    template: `<header class="header">
        <div class="header-container">
            <a href="index.html" class="logo"><h1>미드나잇 맨즈</h1></a>
            <nav class="nav" id="navigation">
                <div class="nav-guest" id="nav-guest">
                    <a href="login.html" class="btn btn-outline btn-sm">로그인</a>
                    <a href="register.html" class="btn btn-outline btn-sm">회원가입</a>
                </div>
                <div class="nav-user hidden" id="nav-user">
                    <span class="user-nickname" id="user-nickname"></span>
                    <a href="admin.html" class="btn btn-secondary btn-sm hidden" id="admin-link">관리자</a>
                    <button class="btn btn-outline btn-sm" id="logout-btn">로그아웃</button>
                </div>
            </nav>
        </div>
    </header>

    <main class="main-content">
        <div class="container">
            <header class="community-section-header">
                <div class="community-header-left">
                    <a href="/my-page" class="community-back-link icon-btn icon-btn-square" aria-label="마이페이지로 이동">
                        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m15 18-6-6 6-6"></path></svg>
                    </a>
                    <span class="community-board-name">광고 활성화</span>
                </div>
            </header>

            <div class="container ad-management-container">
                <div class="ad-category-tabs" role="tablist" aria-label="광고 유형 선택">
                    <button type="button" class="ad-category-tab is-active" data-category="business" role="tab" aria-selected="true" aria-controls="ad-business-product-panel" id="ad-business-tab">
                        업체광고
                    </button>
                    <button type="button" class="ad-category-tab" data-category="piece" role="tab" aria-selected="false" aria-controls="ad-business-product-panel">
                        조각제휴광고
                    </button>
                    <button type="button" class="ad-category-tab" data-category="banner" role="tab" aria-selected="false" aria-controls="ad-business-product-panel">
                        배너광고
                    </button>
                </div>
                <section class="ad-management-status-card" aria-labelledby="ad-management-status-title">
                    <div class="ad-management-status-copy">
                        <img src="/src/assets/ad-plan-badges/none-badge.png" alt="미광고" class="ad-management-status-badge" id="ad-management-status-badge">
                        <h2 id="ad-management-status-title">광고 상태를 확인하고 있습니다</h2>
                        <div class="ad-management-status-periods" aria-label="광고 노출 기간">
                            <div class="ad-management-status-period">
                                <p class="ad-management-status-label">광고 시작 시간</p>
                                <strong id="ad-management-start-date">-</strong>
                            </div>
                            <div class="ad-management-status-period">
                                <p class="ad-management-status-label">광고 종료 예정</p>
                                <strong id="ad-management-expire-date">-</strong>
                            </div>
                        </div>
                        <div class="ad-management-status-time">
                            <span id="ad-management-remaining-time">정보 확인 중</span>
                        </div>
                    </div>
                    <div class="ad-management-illustration" aria-hidden="true">
                        <div class="ad-management-browser">
                            <span></span><span></span><span></span>
                            <div class="ad-management-ad-tile">AD</div>
                            <i></i><i></i><i></i><i></i>
                        </div>
                        <div class="ad-management-check">✓</div>
                    </div>
                </section>

                <section class="ad-management-panel ad-activation-panel hidden" aria-labelledby="ad-management-activation-title" id="ad-management-activation-panel">
                    <div class="ad-activation-copy">
                        <h2 id="ad-management-activation-title">업체광고 자동연장 활성화</h2>
                    </div>
                    <label class="ad-activation-switch" for="ad-purchase-activation-toggle">
                        <span class="ad-activation-switch-text">OFF</span>
                        <input id="ad-purchase-activation-toggle" type="checkbox" disabled>
                        <span class="ad-activation-switch-track" aria-hidden="true"></span>
                        <span class="ad-activation-switch-text">ON</span>
                        <span class="sr-only" id="ad-purchase-activation-toggle-label">자동연장 OFF</span>
                    </label>
                    <p class="ad-management-safe-note"><span aria-hidden="true">🔒</span><b id="ad-activation-note-title">업체광고 자동연장</b><br><span id="ad-activation-note-description">자동연장 ON 시 업체광고가 계속 노출되도록 기간 종료마다 스탬프 5개가 자동 소모됩니다.</span><br><span id="ad-activation-balance-note">자동연장 ON 상태에서 보유 스탬프가 5개 미만이면 자동연장이 OFF되고 현재 활성화된 광고 기간 종료 후 노출이 중지됩니다.</span></p>
                </section>

                <section class="ad-management-panel" id="ad-product-section" aria-labelledby="ad-management-product-title">
                    <div id="ad-business-product-panel" role="tabpanel" aria-labelledby="ad-business-tab">
                    <div class="ad-management-section-title-row">
                        <div>
                            <h2 id="ad-management-product-title">상품 선택</h2>
                            <p>노출 위치와 혜택에 따라 상품을 선택하세요.</p>
                        </div>
                    </div>
                    <div class="ad-product-grid" role="tablist" aria-label="광고 상품 선택">
                        <button type="button" class="ad-product-card is-active" data-plan="basic" data-category="business" role="tab" aria-selected="true">
                            <img src="/src/assets/ad-plan-badges/basic-badge.png" alt="BASIC" class="ad-product-badge">
                            <strong>지역 목록 일반 노출</strong>
                            <span class="ad-product-divider"></span>
                            <span class="ad-product-radio" aria-hidden="true"></span>
                            <span class="ad-product-cost"><small>필요 스탬프</small><b>5개 / 15일</b></span>
                        </button>
                        <button type="button" class="ad-product-card" data-plan="plus" data-category="business" role="tab" aria-selected="false">
                            <img src="/src/assets/ad-plan-badges/plus-badge.png" alt="PLUS" class="ad-product-badge">
                            <strong>지역 상단 우선 노출</strong>
                            <span class="ad-product-divider"></span>
                            <span class="ad-product-radio" aria-hidden="true"></span>
                            <span class="ad-product-cost"><small>필요 스탬프</small><b>5개 / 10일</b></span>
                        </button>
                        <button type="button" class="ad-product-card" data-plan="premium" data-category="business" role="tab" aria-selected="false">
                            <img src="/src/assets/ad-plan-badges/premium-badge.png" alt="PREMIUM" class="ad-product-badge">
                            <strong>지역 상단 최우선 노출</strong>
                            <span class="ad-product-divider"></span>
                            <span class="ad-product-radio" aria-hidden="true"></span>
                            <span class="ad-product-cost"><small>필요 스탬프</small><b>5개 / 5일</b></span>
                        </button>
                        <button type="button" class="ad-product-card" data-plan="piece" data-category="piece" role="tab" aria-selected="false">
                            <img src="/src/assets/ad-plan-badges/piece-badge.png" alt="PIECE" class="ad-product-badge">
                            <strong>조각제휴 업체정보 노출</strong>
                            <span class="ad-product-divider"></span>
                            <span class="ad-product-radio" aria-hidden="true"></span>
                            <span class="ad-product-cost"><small>필요 스탬프</small><b>5개 / 10일</b></span>
                        </button>
                    </div>
                    <div class="ad-activation-benefits">
                        <span aria-hidden="true">📣</span>
                        <div>
                            <b id="ad-activation-benefit-title">프리미엄 광고를 활성화하면</b>
                            <ul id="ad-plan-features"></ul>
                        </div>
                    </div>
                    <div class="ad-activation-action">
                        <button type="button" class="ad-management-start-btn" id="ad-purchase-submit" disabled>⚡ 1 스탬프 사용하고 광고 시작하기</button>
                    </div>
                    </div>
                </section>

                <div class="hidden" id="ad-banner-bid-section">
                <section class="ad-management-panel banner-ad-panel" aria-labelledby="ad-banner-product-title">
                    <div class="ad-management-section-title-row">
                        <div>
                            <h2 id="ad-banner-product-title">상품 선택</h2>
                            <p>배너가 노출될 위치를 선택하세요. 매주 월요일부터 일요일까지 1주일간 노출됩니다.</p>
                        </div>
                    </div>
                    <div class="ad-product-grid" role="tablist" aria-label="배너 위치 선택" id="ad-banner-placement-tabs">
                        <button type="button" class="ad-product-card is-active" data-banner-placement="HOME" role="tab" aria-selected="true">
                            <img src="/src/assets/ad-plan-badges/home-banner-badge.png" alt="HOME" class="ad-product-badge">
                            <strong>홈 상단</strong>
                            <span class="ad-product-divider"></span>
                            <span class="ad-product-radio" aria-hidden="true"></span>
                            <span class="ad-product-cost"><small>최소 입찰</small><b data-banner-min-bid>2스탬프 / 1주</b></span>
                        </button>
                        <button type="button" class="ad-product-card" data-banner-placement="COMMUNITY" role="tab" aria-selected="false">
                            <img src="/src/assets/ad-plan-badges/community-banner-badge.png" alt="COMMUNITY" class="ad-product-badge">
                            <strong>커뮤니티 상단</strong>
                            <span class="ad-product-divider"></span>
                            <span class="ad-product-radio" aria-hidden="true"></span>
                            <span class="ad-product-cost"><small>최소 입찰</small><b data-banner-min-bid>3스탬프 / 1주</b></span>
                        </button>
                        <button type="button" class="ad-product-card" data-banner-placement="LIVE" role="tab" aria-selected="false">
                            <img src="/src/assets/ad-plan-badges/live-banner-badge.png" alt="LIVE" class="ad-product-badge">
                            <strong>LIVE 하단</strong>
                            <span class="ad-product-divider"></span>
                            <span class="ad-product-radio" aria-hidden="true"></span>
                            <span class="ad-product-cost"><small>최소 입찰</small><b data-banner-min-bid>4스탬프 / 1주</b></span>
                        </button>
                    </div>
                    <div class="banner-ad-store-picker hidden" id="ad-banner-store-row">
                        <div class="banner-ad-store-picker-head">
                            <b>LIVE 매장 선택</b>
                            <span id="ad-banner-store-selected">선택한 매장: -</span>
                        </div>
                        <div class="banner-ad-store-filters">
                            <label>
                                <span>지역</span>
                                <select id="ad-banner-store-location"><option value="">전체</option></select>
                            </label>
                            <label>
                                <span>업종</span>
                                <select id="ad-banner-store-industry"><option value="">전체</option></select>
                            </label>
                        </div>
                        <input type="search" id="ad-banner-store-search" class="banner-ad-store-search" placeholder="매장 이름을 검색해주세요." aria-label="매장 이름 검색" autocomplete="off">
                        <ul class="banner-ad-store-list" id="ad-banner-store-list" role="listbox" aria-label="LIVE 매장 목록"></ul>
                    </div>
                    <div class="ad-activation-benefits">
                        <span aria-hidden="true">📣</span>
                        <div>
                            <b id="ad-banner-benefit-title">홈 상단 배너광고를 낙찰받으면</b>
                            <ul id="ad-banner-features"></ul>
                        </div>
                    </div>
                    <div class="banner-ad-bid-body" id="ad-banner-bid-body"><div class="loading">로딩 중...</div></div>
                </section>

                <section class="ad-management-panel banner-ad-auction-panel" aria-labelledby="ad-banner-auction-title">
                    <h2 id="ad-banner-auction-title">경매 입찰 정보</h2>
                    <div class="ad-stamp-info-grid">
                        <article class="ad-stamp-info-card ad-stamp-summary-card">
                            <div><dt>보유 스탬프</dt><dd id="ad-banner-stamp-balance">확인 중...</dd></div>
                            <dl id="ad-banner-auction-info"></dl>
                        </article>
                    </div>
                    <p class="ad-management-safe-note"><span aria-hidden="true">📌</span><b>배너광고 경매 안내</b><br>매주 월요일~일요일 노출되며, 노출 전주 토요일 23:59에 입찰이 마감되고 일요일에 노출순서가 확정됩니다.<br>최소 입찰은 홈 상단 2스탬프, 커뮤니티 상단 3스탬프, LIVE 하단 4스탬프이며, 매주 새로 경매합니다. 자동입찰을 켜두면 매주 월요일 00:00에 설정한 스탬프로 자동 입찰됩니다.<br>노출순서는 입찰 스탬프가 높은 순이며, 같으면 먼저 입찰한 업체가 앞입니다.<br>입찰 스탬프는 입찰 즉시 차감되고 입찰 취소·미낙찰 시 전액 환불됩니다. 입찰가는 올리기만 할 수 있습니다.<br>배너 이미지와 이동 링크는 배너광고 관리에서 위치별로 설정합니다.</p>
                </section>
                </div>

                <section class="ad-management-panel" id="ad-stamp-section" aria-labelledby="ad-management-stamp-title">
                    <h2 id="ad-management-stamp-title">스탬프 정보</h2>
                    <div class="ad-stamp-info-grid">
                        <article class="ad-stamp-info-card ad-stamp-summary-card">
                            <div><dt>보유 스탬프</dt><dd id="ad-summary-stamp-balance">확인 중...</dd></div>
                            <dl>
                                <div><dt>선택한 상품</dt><dd id="ad-selected-product">프리미엄 광고</dd></div>
                                <div><dt>차감 스탬프</dt><dd id="ad-product-price">스탬프 5개</dd></div>
                                <div><dt>노출 기간</dt><dd id="ad-vat-price">1일</dd></div>
                                <div><dt>예상 노출 기간</dt><dd id="ad-estimated-run-days">-</dd></div>
                                <div><dt>최대 자동연장 기간</dt><dd id="ad-estimated-run-until">-</dd></div>
                                <div><dt>사용후 잔여 스탬프</dt><dd id="ad-stamps-after-use">-</dd></div>
                            </dl>
                        </article>
                    </div>
                </section>

            </div>
        </div>
    </main>

    <script src="scripts/js/components/footerNav.js"></script>`,
    styles: ["styles/common.css", "styles/layout.css", "styles/components.css", "styles/section-header.css", "styles/pages.css"],
    scripts: ["scripts/js/utils/constants.js", "scripts/js/utils/helpers.js", "scripts/js/utils/auth.js", "scripts/js/api/apiClient.js", "scripts/js/api/authAPI.js", "scripts/js/components/header.js", "scripts/js/components/footerNav.js", "scripts/js/pages/adPurchaseBanner.js", "scripts/js/pages/adPurchase.js"]
  },
  'jump-management': {
    template: `<header class="header">
        <div class="header-container">
            <a href="index.html" class="logo"><h1>미드나잇 맨즈</h1></a>
            <nav class="nav" id="navigation">
                <div class="nav-guest" id="nav-guest">
                    <a href="login.html" class="btn btn-outline btn-sm">로그인</a>
                    <a href="register.html" class="btn btn-outline btn-sm">회원가입</a>
                </div>
                <div class="nav-user hidden" id="nav-user">
                    <span class="user-nickname" id="user-nickname"></span>
                    <a href="admin.html" class="btn btn-secondary btn-sm hidden" id="admin-link">관리자</a>
                    <button class="btn btn-outline btn-sm" id="logout-btn">로그아웃</button>
                </div>
            </nav>
        </div>
    </header>

    <main class="main-content">
        <div class="container">
            <header class="community-section-header">
                <div class="community-header-left">
                    <a href="/my-page" class="community-back-link icon-btn icon-btn-square" aria-label="마이페이지로 이동">
                        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m15 18-6-6 6-6"></path></svg>
                    </a>
                    <span class="community-board-name">점프 관리</span>
                </div>
            </header>

            <div class="container ad-management-container">
                <section class="ad-management-status-card" aria-labelledby="jump-management-status-title">
                    <div class="ad-management-status-copy">
                        <img src="/src/assets/ad-plan-badges/none-badge.png" alt="미광고" class="ad-management-status-badge" id="jump-management-status-badge">
                        <h2 id="jump-management-status-title">점프 정보를 확인하고 있습니다</h2>
                        <div class="ad-management-status-periods" aria-label="광고 노출 기간">
                            <div class="ad-management-status-period">
                                <p class="ad-management-status-label">광고 시작 시간</p>
                                <strong id="jump-management-start-date">-</strong>
                            </div>
                            <div class="ad-management-status-period">
                                <p class="ad-management-status-label">광고 종료 예정</p>
                                <strong id="jump-management-expire-date">-</strong>
                            </div>
                        </div>
                        <div class="ad-management-status-time"><span id="jump-management-remaining-time">정보 확인 중</span></div>
                    </div>
                    <div class="ad-management-illustration" aria-hidden="true">
                        <div class="ad-management-browser"><span></span><span></span><span></span><div class="ad-management-ad-tile">UP</div><i></i><i></i><i></i><i></i></div>
                        <div class="ad-management-check">↟</div>
                    </div>
                </section>

                <section class="ad-management-panel ad-activation-panel" aria-labelledby="jump-management-title">
                    <div class="ad-management-section-title-row">
                        <div>
                            <h2 id="jump-management-title">점프 관리</h2>
                            <p>활성화된 광고의 점프를 사용하면 업체정보 목록 노출 순서를 최상위로 올릴 수 있습니다.</p>
                        </div>
                    </div>
                    <div class="ad-stamp-info-grid">
                        <article class="ad-stamp-info-card ad-stamp-summary-card">
                            <dl>
                                <div><dt>오늘 남은 점프</dt><dd id="jump-management-daily-remaining">확인 중...</dd></div>
                                <div><dt>최근 점프 사용</dt><dd id="jump-management-last-jumped-at">-</dd></div>
                            </dl>
                        </article>
                    </div>
                    <div class="ad-activation-action jump-management-actions">
                        <button type="button" class="ad-management-start-btn" id="jump-management-manual-submit" disabled>수동 점프</button>
                        <button type="button" class="ad-management-start-btn jump-management-auto-btn" id="jump-management-auto-submit" disabled>자동 점프</button>
                    </div>
                    <div class="jump-management-scheduler" id="jump-management-scheduler" hidden>
                        <label class="jump-management-scheduler-label" for="jump-management-schedule-time">점프 스케줄 시간</label>
                        <div class="jump-management-scheduler-row">
                            <input type="time" id="jump-management-schedule-time" class="form-control" step="60">
                            <button type="button" class="btn btn-secondary btn-sm" id="jump-management-add-schedule">스케줄 추가</button>
                            <button type="button" class="btn btn-outline btn-sm" id="jump-management-clear-schedule">자동 점프 해제</button>
                        </div>
                        <p class="jump-management-scheduler-help" id="jump-management-scheduler-help">광고 상품의 일일 점프 수만큼 매일 반복되는 자동 점프 시간을 등록할 수 있습니다.</p>
                        <ul class="jump-management-schedule-list" id="jump-management-schedule-list"></ul>
                    </div>
                    <p class="ad-management-safe-note"><span aria-hidden="true"> ⏱ </span><b>점프 갯수는 매일 00시에 초기화됩니다</b><br>점프는 광고 활성화 기간 동안만 사용할 수 있으며, 남은 개수는 00~24시 기준으로 관리됩니다.</p>
                </section>
            </div>
        </div>
    </main>

    <script src="scripts/js/components/footerNav.js"></script>`,
    styles: ["styles/common.css", "styles/layout.css", "styles/components.css", "styles/section-header.css", "styles/pages.css"],
    scripts: ["scripts/js/utils/constants.js", "scripts/js/utils/helpers.js", "scripts/js/utils/auth.js", "scripts/js/api/apiClient.js", "scripts/js/api/authAPI.js", "scripts/js/components/header.js", "scripts/js/components/footerNav.js", "scripts/js/pages/jumpManagement.js"]
  },
  'banner-ad-management': {
    template: `<header class="header">
        <div class="header-container">
            <a href="index.html" class="logo"><h1>미드나잇 맨즈</h1></a>
            <nav class="nav" id="navigation">
                <div class="nav-guest" id="nav-guest">
                    <a href="login.html" class="btn btn-outline btn-sm">로그인</a>
                    <a href="register.html" class="btn btn-outline btn-sm">회원가입</a>
                </div>
                <div class="nav-user hidden" id="nav-user">
                    <span class="user-nickname" id="user-nickname"></span>
                    <a href="admin.html" class="btn btn-secondary btn-sm hidden" id="admin-link">관리자</a>
                    <button class="btn btn-outline btn-sm" id="logout-btn">로그아웃</button>
                </div>
            </nav>
        </div>
    </header>

    <main class="main-content">
        <div class="container">
            <header class="community-section-header">
                <div class="community-header-left">
                    <a href="/my-page" class="community-back-link icon-btn icon-btn-square" aria-label="마이페이지로 이동">
                        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m15 18-6-6 6-6"></path></svg>
                    </a>
                    <span class="community-board-name">배너광고 관리</span>
                </div>
            </header>

            <section class="ad-profile-page banner-ad-page" aria-label="배너광고 관리 폼">
                <div class="ad-profile-notice">
                    <p>미드나잇맨즈에서 성매매와 관련된 광고를 할 경우,</p>
                    <p>서비스 이용이 제한되며 법적 처벌을 받을 수 있어요.</p>
                    <a href="/support/notice/provision">자세히 보기</a>
                </div>

                <div class="banner-ad-tabs-wrap">
                    <div class="ad-category-tabs banner-ad-placement-tabs" role="tablist" aria-label="배너 위치 선택" id="banner-ad-placement-tabs">
                        <button type="button" class="ad-category-tab is-active" data-placement-tab="HOME" role="tab" aria-selected="true" aria-controls="banner-ad-creative-HOME">홈 상단</button>
                        <button type="button" class="ad-category-tab" data-placement-tab="COMMUNITY" role="tab" aria-selected="false" aria-controls="banner-ad-creative-COMMUNITY">커뮤니티 상단</button>
                        <button type="button" class="ad-category-tab" data-placement-tab="LIVE" role="tab" aria-selected="false" aria-controls="banner-ad-creative-LIVE">LIVE 하단</button>
                    </div>
                </div>
                <div id="banner-ad-creative-list"><div class="ad-profile-section"><div class="loading">로딩 중...</div></div></div>

                <div class="ad-profile-submit-wrap">
                    <button id="banner-ad-save-btn" class="btn btn-primary" type="button">배너 설정 저장</button>
                </div>
                <div class="ad-profile-notice ad-profile-notice--bottom">
                    <p>위치별로 설정한 이미지와 링크가 해당 위치에 낙찰된 배너에 적용되며, 노출 중인 배너에도 바로 반영돼요.</p>
                    <p>미드나잇맨즈 광고관리 규정에 위배되는 배너는 별도 안내 없이 노출이 중지될 수 있어요.</p>
                </div>
            </section>
        </div>
    </main>

    <script src="scripts/js/components/footerNav.js"></script>`,
    styles: ["styles/common.css", "styles/layout.css", "styles/components.css", "styles/section-header.css", "styles/pages.css"],
    scripts: ["scripts/js/utils/constants.js", "scripts/js/utils/helpers.js", "scripts/js/utils/auth.js", "scripts/js/api/apiClient.js", "scripts/js/api/authAPI.js", "scripts/js/components/header.js", "scripts/js/components/footerNav.js", "scripts/js/pages/bannerAdManagement.js"]
  },
  'ad-order-history': {
    template: `<header class="header">
        <div class="header-container">
            <a href="index.html" class="logo"><h1>미드나잇 맨즈</h1></a>
            <nav class="nav" id="navigation">
                <div class="nav-guest" id="nav-guest">
                    <a href="login.html" class="btn btn-outline btn-sm">로그인</a>
                    <a href="register.html" class="btn btn-outline btn-sm">회원가입</a>
                </div>
                <div class="nav-user hidden" id="nav-user">
                    <span class="user-nickname" id="user-nickname"></span>
                    <a href="admin.html" class="btn btn-secondary btn-sm hidden" id="admin-link">관리자</a>
                    <button class="btn btn-outline btn-sm" id="logout-btn">로그아웃</button>
                </div>
            </nav>
        </div>
    </header>

    <main class="main-content">
        <div class="container">
            <header class="community-section-header">
                <div class="community-header-left">
                    <a href="/my-page" class="community-back-link icon-btn icon-btn-square" aria-label="마이페이지로 이동">
                        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m15 18-6-6 6-6"></path></svg>
                    </a>
                    <span class="community-board-name">스탬프 결제 내역</span>
                </div>
            </header>

            <div class="ad-order-history-caption">
                <p>스탬프 결제대기, 결제완료와 취소·환불 내역을 확인할 수 있어요. 결제대기 주문은 표시된 계좌로 입금하면 자동으로 완료되고, 입금 기한이 지나면 자동으로 취소됩니다. 결제일부터 7일 이내에는 아래에서 결제취소나 환불을 신청할 수 있고, 그 이후에는 <a href="/customer-service">1:1 고객센터</a>로 문의해주세요. 가상계좌 결제는 결제 수수료와 이체 비용 500원을 공제하고, 결제일부터 3일이 지난 뒤 계좌이체로 환불합니다.</p>
                <p>적립/차감 내역은 마이페이지의 스탬프 내역에서 확인해주세요.</p>
            </div>

            <section class="ad-order-history-card" aria-label="스탬프 결제 내역">
                <div class="ad-order-history-empty hidden" id="ad-order-history-empty">아직 스탬프 결제 내역이 없습니다.</div>
                <div class="ad-order-history-list" id="ad-order-history-list"></div>
            </section>
        </div>
    </main>

    <script src="scripts/js/components/footerNav.js"></script>`,
    styles: ["styles/common.css", "styles/layout.css", "styles/components.css", "styles/section-header.css", "styles/pages.css"],
    scripts: ["scripts/js/utils/constants.js", "scripts/js/utils/helpers.js", "scripts/js/utils/auth.js", "scripts/js/api/apiClient.js", "scripts/js/api/authAPI.js", "scripts/js/components/header.js", "scripts/js/pages/adOrderHistory.js", "scripts/js/components/footerNav.js"]
  },
  'stamp-event-management': {
    template: `<header class="header">
        <div class="header-container">
            <a href="index.html" class="logo"><h1>미드나잇 맨즈</h1></a>
            <nav class="nav" id="navigation">
                <div class="nav-guest" id="nav-guest">
                    <a href="login.html" class="btn btn-outline btn-sm">로그인</a>
                    <a href="register.html" class="btn btn-outline btn-sm">회원가입</a>
                </div>
                <div class="nav-user hidden" id="nav-user">
                    <span class="user-nickname" id="user-nickname"></span>
                    <a href="admin.html" class="btn btn-secondary btn-sm hidden" id="admin-link">관리자</a>
                    <button class="btn btn-outline btn-sm" id="logout-btn">로그아웃</button>
                </div>
            </nav>
        </div>
    </header>

    <main class="main-content">
        <div class="container">
            <header class="community-section-header">
                <div class="community-header-left">
                    <a href="/my-page" class="community-back-link icon-btn icon-btn-square" aria-label="마이페이지로 이동">
                        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m15 18-6-6 6-6"></path></svg>
                    </a>
                    <span class="community-board-name">스탬프 이벤트 관리</span>
                </div>
            </header>

            <div class="ad-order-history-caption">
                <p>내 광고에 신청된 방문인증 신청과 스탬프사용 신청을 확인하고 승인 또는 반려할 수 있어요.</p>
                <p id="stamp-event-management-summary">신청 내역을 확인 중입니다.</p>
            </div>

            <section class="ad-order-history-card stamp-event-management-card" aria-label="스탬프 이벤트 신청 관리">
                <div class="stamp-event-management-toolbar">
                    <label for="stamp-event-management-status">상태</label>
                    <select id="stamp-event-management-status">
                        <option value="ALL">전체</option>
                        <option value="PENDING">대기</option>
                        <option value="APPROVED">승인</option>
                        <option value="REJECTED">반려</option>
                    </select>
                </div>
                <div class="ad-order-history-empty hidden" id="stamp-event-management-empty">아직 신청 내역이 없습니다.</div>
                <div class="ad-order-history-list stamp-event-management-list" id="stamp-event-management-list"></div>
            </section>
        </div>
    </main>

    <script src="scripts/js/components/footerNav.js"></script>`,
    styles: ["styles/common.css", "styles/layout.css", "styles/components.css", "styles/section-header.css", "styles/pages.css"],
    scripts: ["scripts/js/utils/constants.js", "scripts/js/utils/helpers.js", "scripts/js/utils/auth.js", "scripts/js/api/apiClient.js", "scripts/js/api/authAPI.js", "scripts/js/components/header.js", "scripts/js/pages/stampEventManagement.js", "scripts/js/components/footerNav.js"]
  },
  'community': communityPageConfig,
  'create-post': {
    template: `<header class="header">
        <div class="header-container">
            <a href="index.html" class="logo">
                <h1>미드나잇 맨즈</h1>
            </a>
            <nav class="nav" id="navigation">
                <div class="nav-user">
                    <span class="user-nickname" id="user-nickname"></span>
                    <a href="admin.html" class="btn btn-secondary btn-sm hidden" id="admin-link">관리자</a>
                    <button class="btn btn-outline btn-sm" id="logout-btn">로그아웃</button>
                </div>
            </nav>
        </div>
    </header>

    <main class="main-content">
        <div class="container">
            <header class="community-section-header">
                <div class="community-header-left">
                    <a href="/community" class="community-back-link icon-btn icon-btn-square" aria-label="커뮤니티로 이동">
                        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m15 18-6-6 6-6"></path></svg>
                    </a>
                    <span class="community-board-name">새 글 작성</span>
                </div>
            </header>
            
            <div class="card create-post-card">
                <p class="text-muted" style="margin: 12px 0 24px;">미드나잇 맨즈에 새로운 이야기를 공유해보세요</p>
                <form id="post-form" enctype="multipart/form-data">
                    <div class="error-banner hidden" id="error-banner">
                        <p id="error-message"></p>
                    </div>
                    
                    <div class="form-group">
                    <label for="board-type" class="form-label">게시판 선택</label>
                    <select id="board-type" name="boardType" class="form-control" required>
                    <option value="" selected>선택</option>
                    <option value="FREE">자유게시판</option>
                    <option value="ANON">익명게시판</option>
                    <option value="REVIEW">후기게시판</option>
                    <option value="STORY">썰게시판</option>
                    <option value="PIECE">조각게시판</option>
                    <option value="ATTENDANCE">출석게시판</option>
                    <option value="QUESTION">질문게시판</option>
                    <option value="EVENT">이벤트게시판</option>
                    <option value="NEWS">최신정보(뉴스)</option>
                    <option value="PROMOTION">홍보게시판</option>
                    </select>
                    </div>

                    <div class="form-group hidden" id="piece-fields">
                        <label class="form-label">조각게시판 기본 작성 양식</label>
                        <div class="piece-fields-grid">
                            <div class="piece-field-row">
                                <label for="piece-location-city">장소 <span class="required-mark">필수</span></label>
                                <div class="piece-location-selector-wrap">
                                    <div class="piece-location-control-row">
                                        <select id="piece-location-city" class="form-control piece-input" data-piece-label="장소" data-piece-required="true" aria-haspopup="dialog" aria-controls="piece-ad-selector" required>
                                            <option value="" selected>선택</option>
                                        </select>
                                    </div>
                                    <div class="piece-ad-selector-modal hidden" id="piece-ad-selector" role="dialog" aria-modal="true" aria-labelledby="piece-ad-selector-title" aria-live="polite">
                                        <div class="piece-ad-selector-backdrop" data-piece-ad-selector-close></div>
                                        <div class="piece-ad-selector-panel">
                                            <button type="button" class="piece-ad-selector-close" data-piece-ad-selector-close aria-label="조각제휴 광고 선택 창 닫기">×</button>
                                            <h3 id="piece-ad-selector-title">조각제휴 광고 선택</h3>
                                            <section class="business-directory-card piece-ad-selector-card">
                                        <div class="business-directory-filter-v2 piece-ad-selector-filter" aria-label="조각제휴 업체 필터">
                                            <div class="business-filter-row business-filter-row--top">
                                                <div class="business-filter-left">
                                                    <div class="business-geo" title="GPS" aria-label="위치">
                                                        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2C8.686 2 6 4.686 6 8c0 4.5 6 12 6 12s6-7.5 6-12c0-3.314-2.686-6-6-6Zm0 8.5A2.5 2.5 0 1 1 12 5.5a2.5 2.5 0 0 1 0 5Z"></path></svg>
                                                    </div>
                                                    <a href="#" class="business-badge" data-piece-filter-toggle="region"><span id="piece-ad-region-badge-label">지역 전체</span><i class="business-chevron" aria-hidden="true"></i></a>
                                                    <a href="#" class="business-badge hidden" id="piece-ad-district-trigger" data-piece-filter-toggle="district"><span id="piece-ad-district-badge-label">세부 지역</span><i class="business-chevron" aria-hidden="true"></i></a>
                                                    <a href="#" class="business-badge" data-piece-filter-toggle="category"><span id="piece-ad-category-badge-label">업종 전체</span><i class="business-chevron" aria-hidden="true"></i></a>
                                                </div>
                                                <div class="business-filter-right">
                                                    <div type="button" class="business-search-btn" id="piece-ad-search-btn" aria-label="조각제휴 업체 검색">
                                                        <svg viewBox="0 0 512 512" aria-hidden="true"><path d="m495,466.1l-119.2-119.2c29.1-35.5 46.5-80.8 46.5-130.3 0-113.5-92.1-205.6-205.6-205.6-113.6,0-205.7,92.1-205.7,205.7s92.1,205.7 205.7,205.7c49.4,0 94.8-17.4 130.3-46.5l119.1,119.1c8,8 20.9,8 28.9,0 8-8 8-20.9 0-28.9zm-443.2-249.4c-1.42109e-14-91 73.8-164.8 164.8-164.8 91,0 164.8,73.8 164.8,164.8s-73.8,164.8-164.8,164.8c-91,0-164.8-73.8-164.8-164.8z"></path></svg>
                                                    </div>
                                                    <div class="business-filter-search">
                                                        <input type="search" id="piece-ad-keyword-filter" placeholder="제목/작성자 검색">
                                                    </div>
                                                </div>
                                            </div>
                                            <input type="hidden" id="piece-ad-region-filter" value="">
                                            <input type="hidden" id="piece-ad-district-filter" value="">
                                            <input type="hidden" id="piece-ad-category-filter" value="">
                                            <div class="business-filter-menu piece-filter-menu" id="piece-ad-menu-region"><div class="business-filter-menu__content" id="piece-ad-menu-region-items"></div></div>
                                            <div class="business-filter-menu piece-filter-menu" id="piece-ad-menu-district"><div class="business-filter-menu__content" id="piece-ad-menu-district-items"></div></div>
                                            <div class="business-filter-menu piece-filter-menu" id="piece-ad-menu-category"><div class="business-filter-menu__content" id="piece-ad-menu-category-items"></div></div>
                                        </div>
                                        <div class="piece-ad-selector-loading" id="piece-ad-selector-loading">제휴광고를 불러오는 중...</div>
                                        <p class="piece-ad-selector-empty hidden" id="piece-ad-selector-empty">선택 가능한 조각제휴 광고가 없습니다.</p>
                                        <ul class="business-directory-list piece-ad-selector-list" id="piece-ad-selector-list"></ul>
                                            </section>
                                        </div>
                                    </div>
                                    <div class="piece-selected-ad-preview hidden" id="piece-selected-ad-preview" aria-live="polite">
                                        <ul class="business-directory-list" id="piece-selected-ad-preview-list"></ul>
                                    </div>
                                </div>
                            </div>
                            <div class="piece-field-row">
                                <label for="piece-datetime">날짜/시간 <span class="required-mark">필수</span></label>
                                <input type="datetime-local" id="piece-datetime" class="form-control piece-input" data-piece-label="날짜/시간" data-piece-required="true">
                            </div>
                            <div class="piece-field-row">
                                <label for="piece-capacity-min">모집 인원 <span class="required-mark">필수</span></label>
                                <div class="piece-inline-controls">
                                    <select id="piece-capacity-min" class="form-control piece-input" data-piece-label="최소 인원" data-piece-required="true">
                                        <option value="1명" selected>최소 1명</option>
                                        <option value="2명">최소 2명</option>
                                        <option value="3명">최소 3명</option>
                                        <option value="4명">최소 4명</option>
                                        <option value="5명">최소 5명</option>
                                    </select>
                                    <select id="piece-capacity-max" class="form-control piece-input" data-piece-label="최대 인원" data-piece-required="true">
                                        <option value="2명">최대 2명</option>
                                        <option value="3명">최대 3명</option>
                                        <option value="4명" selected>최대 4명</option>
                                        <option value="5명">최대 5명</option>
                                        <option value="6명">최대 6명</option>
                                        <option value="7명 이상">최대 7명 이상</option>
                                    </select>
                                </div>
                            </div>
                            <div class="piece-field-row">
                                <label for="piece-age-min">모집 연령 <span class="required-mark">필수</span></label>
                                <div class="piece-inline-controls">
                                    <select id="piece-age-min" class="form-control piece-input" data-piece-label="최소 연령" data-piece-required="true">
                                        <option value="20대 초반 이상" selected>20대 초반 이상</option>
                                        <option value="20대 중반 이상">20대 중반 이상</option>
                                        <option value="20대 후반 이상">20대 후반 이상</option>
                                        <option value="30대 초반 이상">30대 초반 이상</option>
                                        <option value="30대 중반 이상">30대 중반 이상</option>
                                        <option value="30대 후반 이상">30대 후반 이상</option>
                                        <option value="40대 초반 이상">40대 초반 이상</option>
                                        <option value="40대 중반 이상">40대 중반 이상</option>
                                        <option value="40대 후반 이상">40대 후반 이상</option>
                                    </select>
                                    <select id="piece-age-max" class="form-control piece-input" data-piece-label="최대 연령" data-piece-required="true">
                                        <option value="20대 중반 이하">20대 중반 이하</option>
                                        <option value="20대 후반 이하">20대 후반 이하</option>
                                        <option value="30대 초반 이하">30대 초반 이하</option>
                                        <option value="30대 중반 이하">30대 중반 이하</option>
                                        <option value="30대 후반 이하">30대 후반 이하</option>
                                        <option value="40대 초반 이하">40대 초반 이하</option>
                                        <option value="40대 중반 이하">40대 중반 이하</option>
                                        <option value="40대 후반 이하" selected>40대 후반 이하</option>
                                        <option value="50대 초반 이하">50대 초반 이하</option>
                                        <option value="50대 중반 이하">50대 중반 이하</option>
                                        <option value="50대 후반 이하">50대 후반 이하</option>
                                    </select>
                                </div>
                            </div>
                            <div class="piece-field-row">
                                <label for="piece-cost">1인 예상 비용 <span class="required-mark">필수</span></label>
                                <select id="piece-cost" class="form-control piece-input" data-piece-label="1인 예상 비용" data-piece-required="true">
                                    <option value="30만원 이하">30만원 이하</option>
                                    <option value="30~50만원">30~50만원</option>
                                    <option value="50~70만원">50~70만원</option>
                                    <option value="70~100만원">70~100만원</option>
                                    <option value="100~150만원">100~150만원</option>
                                    <option value="150~200만원">150~200만원</option>
                                    <option value="200만원 이상">200만원 이상</option>
                                </select>
                            </div>
                            <div class="piece-field-row">
                                <label for="piece-drinking">주량 <span class="optional-mark">선택</span></label>
                                <select id="piece-drinking" class="form-control piece-input" data-piece-label="주량">
                                    <option value="">선택 안 함</option>
                                    <option value="상관없음">상관없음</option>
                                    <option value="비음주 가능">술을 못 마셔도 가능</option>
                                    <option value="가볍게">가볍게 마시는 분</option>
                                    <option value="보통">보통</option>
                                    <option value="잘마심">술을 잘 마시는 분</option>
                                </select>
                            </div>
                        </div>
                        <small class="text-muted">입력한 항목은 게시글 본문 상단에 고정 양식으로 표시됩니다.</small>
                    </div>

                    <div class="form-group">
                        <label for="title" class="form-label">제목</label>
                        <input type="text" id="title" name="title" class="form-control" placeholder="제목을 입력하세요" maxlength="255" required>
                        <div class="error-message hidden" id="title-error"></div>
                    </div>
                    

                    <div class="form-group">
                        <label for="post-content-editor" class="form-label">내용</label>
                        <div class="post-editor post-editor--quill" aria-label="게시글 내용 웹 에디터">
                            <div id="post-content-toolbar" class="post-editor-toolbar" aria-label="텍스트 편집 도구">
                                <span class="ql-formats">
                                    <select class="ql-size" aria-label="글씨 크기">
                                        <option value="small">작게</option>
                                        <option selected>기본</option>
                                        <option value="large">크게</option>
                                        <option value="huge">아주 크게</option>
                                    </select>
                                </span>
                                <span class="ql-formats">
                                    <button type="button" class="ql-bold" aria-label="굵게"></button>
                                    <button type="button" class="ql-italic" aria-label="기울임"></button>
                                    <button type="button" class="ql-underline" aria-label="밑줄"></button>
                                    <button type="button" class="ql-strike" aria-label="취소선"></button>
                                </span>
                                <span class="ql-formats">
                                    <select class="ql-color" aria-label="글자색"></select>
                                    <select class="ql-background" aria-label="배경색"></select>
                                </span>
                                <span class="ql-formats">
                                    <select class="ql-align" aria-label="문단 정렬"></select>
                                </span>
                                <span class="ql-formats">
                                    <button type="button" class="ql-image" aria-label="이미지 첨부"></button>
                                </span>
                            </div>
                            <input id="post-editor-image-input" class="hidden" accept="image/*" type="file" multiple>
                            <div id="post-content-editor" class="post-editor-content"></div>
                            <div id="post-editor-image-resize" class="post-editor-image-resize hidden" aria-live="polite">
                                <label for="post-editor-image-size">이미지 크기</label>
                                <input id="post-editor-image-size" type="range" min="20" max="100" step="5" value="100" aria-label="본문 이미지 크기 조정">
                                <output id="post-editor-image-size-value" for="post-editor-image-size">100%</output>
                            </div>
                        </div>
                        <textarea id="content" name="content" class="form-control hidden" placeholder="내용을 입력하세요" rows="15"></textarea>
                        <div class="error-message hidden" id="content-error"></div>
                        <small class="text-muted">내용은 6자 이상 1000자 이하로 입력해주세요. 이미지는 에디터의 이미지 버튼으로 최대 5개까지 첨부할 수 있습니다 (JPG, PNG, GIF, WEBP, HEIC, 각 8MB 이하)</small>
                    </div>

                    <div class="form-actions form-actions-inline" style="display: flex; style="justify-content: flex-end; gap: 8px;">
                        <button type="submit" class="btn btn-primary" id="submit-btn">등록</button>
                        <a href="index.html" class="btn btn-secondary">취소</a>
                    </div>
                </form>
            </div>
        </div>
    </main>

    <script src="scripts/js/utils/constants.js"></script>
    <script src="scripts/js/utils/helpers.js"></script>
    <script src="scripts/js/utils/auth.js"></script>
    <script src="scripts/js/api/apiClient.js"></script>
    <script src="scripts/js/components/businessDirectoryItem.js"></script>
    <script src="scripts/js/pages/createPost.js"></script>
    <script src="scripts/js/components/footerNav.js"></script>`,
    styles: ["styles/common.css", "styles/layout.css", "styles/components.css", "styles/section-header.css", "https://cdn.jsdelivr.net/npm/quill@1.3.7/dist/quill.snow.css"],
    scripts: ["scripts/js/utils/constants.js", "scripts/js/libs/koProfanityFilter.js", "scripts/js/utils/helpers.js", "scripts/js/utils/auth.js", "scripts/js/api/apiClient.js", "scripts/js/components/businessDirectoryItem.js", "https://cdn.jsdelivr.net/npm/quill@1.3.7/dist/quill.min.js", "scripts/js/pages/createPost.js", "scripts/js/components/footerNav.js"]
  },
  'support-create': {
    template: `<header class="header">
        <div class="header-container">
            <a href="/" class="logo">
                <h1>미드나잇 맨즈</h1>
            </a>
            <nav class="nav" id="navigation">
                <div class="nav-user">
                    <span class="user-nickname" id="user-nickname"></span>
                    <a href="/admin" class="btn btn-secondary btn-sm">관리자</a>
                    <button class="btn btn-outline btn-sm" id="logout-btn">로그아웃</button>
                </div>
            </nav>
        </div>
    </header>

    <main class="main-content">
        <div class="container">
            <header class="community-section-header">
                <div class="community-header-left">
                    <a href="/admin" class="community-back-link icon-btn icon-btn-square" aria-label="관리자 페이지로 이동">
                        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m15 18-6-6 6-6"></path></svg>
                    </a>
                    <span class="community-board-name">공지사항 새 글 작성</span>
                </div>
            </header>
            
            <div class="card">
                <p class="text-muted support-create-description" style="margin: 12px 0 24px;">커뮤니티 글쓰기 화면과 동일한 방식으로 공지사항 글을 등록할 수 있습니다.</p>
                <form id="support-post-form">
                    <div class="form-group">
                        <label for="support-form-category" class="form-label">구분</label>
                        <select id="support-form-category" class="form-control">
                            <option value="NOTICE">공지사항</option>
                            <option value="FAQ">FAQ</option>
                        </select>
                    </div>

                    <div class="form-group" id="support-pin-options">
                        <div style="margin-bottom:8px;">
                            <label for="support-form-board-type" class="form-label">노출 게시판</label>
                            <select id="support-form-board-type" class="form-control" style="max-width:260px;">
                                <option value="SUPPORT_ONLY">커뮤니티 미노출</option>
                                <option value="FREE">자유게시판</option>
                                <option value="ANON">익명게시판</option>
                                <option value="REVIEW">후기게시판</option>
                                <option value="STORY">썰게시판</option>
                                <option value="PIECE">조각게시판</option>
                                <option value="ATTENDANCE">출석게시판</option>
                                <option value="QUESTION">질문게시판</option>
                                <option value="EVENT">이벤트게시판</option>
                                <option value="NEWS">최신정보(뉴스)</option>
                                <option value="PROMOTION">홍보게시판</option>
                            </select>
                        </div>
                        <label><input type="checkbox" id="support-form-is-pinned"> 필독으로 표시</label>
                    </div>

                    <div class="form-group">
                        <label for="title" class="form-label">제목</label>
                        <input type="text" id="title" class="form-control" maxlength="255" placeholder="제목을 입력하세요" required>
                    </div>

                    <div class="form-group">
                        <label for="content" class="form-label">내용</label>
                        <textarea id="content" class="form-control" rows="15" placeholder="내용을 입력하세요" required></textarea>
                        <small class="text-muted">내용은 6자 이상 1000자 이하로 입력해주세요</small>
                    </div>

                    <div class="form-actions form-actions-inline" style="display:flex;justify-content:flex-end;gap:8px;">
                        <button type="submit" class="btn btn-primary" id="submit-btn">등록</button>
                        <a href="/admin" class="btn btn-secondary">취소</a>
                    </div>
                </form>
            </div>
        </div>
    </main>

    <script src="scripts/js/utils/constants.js"></script>
    <script src="scripts/js/utils/helpers.js"></script>
    <script src="scripts/js/utils/auth.js"></script>
    <script src="scripts/js/api/apiClient.js"></script>
    <script src="scripts/js/pages/supportCreate.js"></script>
    <script src="scripts/js/components/sectionHeader.js"></script>
    <script src="scripts/js/components/footerNav.js"></script>`,
    styles: ["styles/common.css", "styles/layout.css", "styles/components.css", "styles/section-header.css"],
    scripts: ["scripts/js/utils/constants.js", "scripts/js/utils/helpers.js", "scripts/js/utils/auth.js", "scripts/js/api/apiClient.js", "scripts/js/pages/supportCreate.js", "scripts/js/components/sectionHeader.js", "scripts/js/components/footerNav.js"]
  },

  'admin-inquiry-answer': {
    template: `<header class="header">
        <div class="header-container">
            <a href="/" class="logo"><h1>미드나잇 맨즈</h1></a>
            <nav class="nav" id="navigation">
                <div class="nav-user">
                    <span class="user-nickname" id="user-nickname"></span>
                    <a href="/admin" class="btn btn-secondary btn-sm">관리자</a>
                    <button class="btn btn-outline btn-sm" id="logout-btn">로그아웃</button>
                </div>
            </nav>
        </div>
    </header>

    <main class="main-content">
        <div class="container" style="max-width: 900px;">
            <header class="community-section-header">
                <div class="community-header-left">
                    <a href="/admin" class="community-back-link icon-btn icon-btn-square" aria-label="관리자 페이지로 이동">
                        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m15 18-6-6 6-6"></path></svg>
                    </a>
                    <span class="community-board-name">1:1 문의 답변 작성</span>
                </div>
            </header>
            <p class="text-muted admin-inquiry-answer-description" style="margin: 12px 0 24px;">문의 상세 내용을 확인하고 답변을 저장할 수 있습니다.</p>

            <div class="card admin-inquiry-answer-card">
                <div class="loading" id="admin-inquiry-loading"><div class="spinner"></div><p>문의를 불러오는 중...</p></div>
                <form id="admin-inquiry-answer-form" class="hidden">
                    <div class="form-group">
                        <label class="form-label">문의 제목</label>
                        <div id="admin-inquiry-title" class="form-control admin-inquiry-readonly admin-inquiry-title-box"></div>
                    </div>
                    <div class="form-group">
                        <label class="form-label">문의 정보</label>
                        <div id="admin-inquiry-meta" class="form-control admin-inquiry-readonly admin-inquiry-meta-grid"></div>
                    </div>
                    <div class="form-group">
                        <label class="form-label">문의 내용</label>
                        <div id="admin-inquiry-content" class="form-control admin-inquiry-readonly admin-inquiry-content-box"></div>
                    </div>
                    <div class="form-group">
                        <label class="form-label">첨부파일</label>
                        <div id="admin-inquiry-attachments" class="form-control admin-inquiry-readonly admin-inquiry-attachments-box">첨부파일이 없습니다.</div>
                    </div>
                    <div class="form-group">
                        <label for="admin-inquiry-answer-content" class="form-label">답변 내용</label>
                        <textarea id="admin-inquiry-answer-content" class="form-control" rows="8" placeholder="답변 내용을 입력해주세요." required></textarea>
                    </div>
                    <div class="form-actions form-actions-inline" style="display:flex;justify-content:flex-end;gap:8px;">
                        <a href="/admin" class="btn btn-secondary">목록으로</a>
                        <button type="submit" class="btn btn-primary" id="admin-inquiry-answer-save-btn">답변 저장</button>
                    </div>
                </form>
            </div>
        </div>
    </main>

    <script src="scripts/js/utils/constants.js"></script>
    <script src="scripts/js/utils/helpers.js"></script>
    <script src="scripts/js/utils/auth.js"></script>
    <script src="scripts/js/api/apiClient.js"></script>
    <script src="scripts/js/pages/adminInquiryAnswer.js"></script>
    <script src="scripts/js/components/sectionHeader.js"></script>
    <script src="scripts/js/components/footerNav.js"></script>`,
    styles: ["styles/common.css", "styles/layout.css", "styles/components.css", "styles/section-header.css"],
    scripts: ["scripts/js/utils/constants.js", "scripts/js/utils/helpers.js", "scripts/js/utils/auth.js", "scripts/js/api/apiClient.js", "scripts/js/pages/adminInquiryAnswer.js", "scripts/js/components/sectionHeader.js", "scripts/js/components/footerNav.js"]
  },
  'find-account': {
    template: `<header class="header">
    <div class="header-container">
        <a href="index.html" class="logo"><h1>미드나잇 맨즈</h1></a>
        <nav class="nav" id="navigation">
            <div class="nav-guest" id="nav-guest">
                <a href="login.html" class="btn btn-outline btn-sm">로그인</a>
                <a href="register.html" class="btn btn-outline btn-sm">회원가입</a>
            </div>
            <div class="nav-user hidden" id="nav-user">
                <span class="user-nickname" id="user-nickname"></span>
                <a href="admin.html" class="btn btn-secondary btn-sm hidden" id="admin-link">관리자</a>
                <button class="btn btn-outline btn-sm" id="logout-btn">로그아웃</button>
            </div>
        </nav>
    </div>
</header>

<main class="main-content">
    <div class="container auth-container">
        <div class="community-section-header">
            <h1>계정 찾기</h1>
            <p>본인인증 후 가입된 아이디를 확인하고 비밀번호를 재설정할 수 있습니다.</p>
        </div>

        <div class="card">
            <div class="form-actions">
                <button class="btn btn-primary w-full" id="find-account-btn" type="button">계정찾기 (본인인증)</button>
            </div>
            <p class="text-center mt-3" id="find-account-status" aria-live="polite"></p>
            <div class="form-group mt-3 hidden" id="found-account-section">
                <label class="form-label">가입된 아이디</label>
                <p class="form-control-static" id="found-login-id">본인인증 후 자동 입력됩니다.</p>
            </div>
            <form id="reset-password-form" class="hidden mt-3">
                <div class="form-group">
                    <label class="form-label" for="new-password">새 비밀번호</label>
                    <input class="form-control" id="new-password" type="password" minlength="8" required placeholder="새 비밀번호를 입력하세요">
                </div>
                <div class="form-group">
                    <label class="form-label" for="confirm-new-password">새 비밀번호 확인</label>
                    <input class="form-control" id="confirm-new-password" type="password" minlength="8" required placeholder="새 비밀번호를 다시 입력하세요">
                </div>
                <button class="btn btn-secondary w-full" type="submit">비밀번호 재설정</button>
            </form>
            <div class="text-center mt-3">
                <a href="login.html">로그인 화면으로 돌아가기</a>
            </div>
        </div>
    </div>
</main>
    <script src="scripts/js/components/footerNav.js"></script>`,
    styles: ["styles/common.css", "styles/layout.css", "styles/components.css"],
    scripts: ["scripts/js/utils/constants.js", "scripts/js/utils/helpers.js", "scripts/js/utils/auth.js", "scripts/js/api/apiClient.js", "scripts/js/api/authAPI.js", "scripts/js/pages/findAccount.js", "scripts/js/components/header.js", "scripts/js/components/footerNav.js"]
  },
  'index': {
    template: `<header class="header">
        <div class="header-container">
            <a href="index.html" class="logo">
                <h1>미드나잇 맨즈</h1>
            </a>
            <nav class="nav" id="navigation">
                <div class="nav-guest" id="nav-guest">
                    <a href="login.html" class="btn btn-outline btn-sm">로그인</a>
                    <a href="register.html" class="btn btn-outline btn-sm">회원가입</a>
                </div>
                <div class="nav-user hidden" id="nav-user">
                    <span class="user-nickname" id="user-nickname"></span>
                    <a href="admin.html" class="btn btn-secondary btn-sm hidden" id="admin-link">관리자</a>
                    <button class="btn btn-outline btn-sm" id="logout-btn">로그아웃</button>
                </div>
            </nav>
        </div>
    </header>

    
    <main class="main-content">
        <div class="container">
            <section class="top-ads hidden" id="top-ads-container" data-top-ad-placement="HOME" aria-label="홈 상단 광고"></section>
            <div class="home-service-wrap">
                <section class="service-category-grid" aria-label="홈 카테고리">
                    <a class="service-item" href="play.html">
                        <span class="service-icon">🎲</span>
                        <span class="service-label">PLAY</span>
                    </a>
                    <a class="service-item" href="community.html">
                        <span class="service-icon">📝</span>
                        <span class="service-label">커뮤니티</span>
                    </a>
                    <a class="service-item" href="business-info.html">
                        <span class="service-icon">🏢</span>
                        <span class="service-label">업체정보</span>
                    </a>
                    <a class="service-item service-item-business-only hidden" href="/bamcheat" id="bamcheat-service-item">
                        <span class="service-icon">🕵️</span>
                        <span class="service-label">밤치트</span>
                    </a>
                </section>
            </div>

            <div class="home-preview-grid" aria-label="홈 최신 정보">
                <section class="home-preview-section home-preview-section--community" aria-labelledby="home-community-title">
                    <header class="home-preview-header">
                        <div><span class="home-preview-eyebrow">COMMUNITY</span><h2 id="home-community-title">커뮤니티 최신글</h2></div>
                        <a href="community.html">전체보기 <span aria-hidden="true">→</span></a>
                    </header>
                    <section class="best-posts-section home-best-posts" aria-label="베스트 게시글">
                        <div class="best-posts-block">
                            <h3 class="best-posts-title">🔥 오늘의 베스트</h3>
                            <ul class="best-posts-list" id="home-daily-best-list"></ul>
                            <p class="best-posts-empty hidden" id="home-daily-best-empty">조건을 충족한 게시글이 없습니다.</p>
                        </div>
                        <div class="best-posts-block">
                            <h3 class="best-posts-title">📅 주간 베스트</h3>
                            <ul class="best-posts-list" id="home-weekly-best-list"></ul>
                            <p class="best-posts-empty hidden" id="home-weekly-best-empty">조건을 충족한 게시글이 없습니다.</p>
                        </div>
                        <div class="best-posts-block">
                            <h3 class="best-posts-title">🏆 월간 베스트</h3>
                            <ul class="best-posts-list" id="home-monthly-best-list"></ul>
                            <p class="best-posts-empty hidden" id="home-monthly-best-empty">조건을 충족한 게시글이 없습니다.</p>
                        </div>
                    </section>
                    <ul class="home-community-article-list" id="home-community-preview-list" aria-live="polite">
                        <li class="home-preview-status">최신 게시글을 불러오는 중입니다.</li>
                    </ul>
                </section>

                <section class="home-preview-section home-preview-section--live" aria-labelledby="home-live-title">
                    <header class="home-preview-header">
                        <div><span class="home-preview-eyebrow">LIVE</span><h2 id="home-live-title"><span class="home-live-dot" aria-hidden="true"></span>LIVE 정보</h2></div>
                        <a href="/play/live">전체보기 <span aria-hidden="true">→</span></a>
                    </header>
                    <div class="home-live-preview-shell">
                        <button class="home-live-scroll-button home-live-scroll-button--prev" id="home-live-scroll-prev" type="button" aria-label="이전 가게 정보" disabled>‹</button>
                        <div class="home-live-preview-list" id="home-live-preview-list" aria-live="polite" tabindex="0" aria-label="가게별 최신 LIVE 정보">
                            <p class="home-preview-status">실시간 정보를 불러오는 중입니다.</p>
                        </div>
                        <button class="home-live-scroll-button home-live-scroll-button--next" id="home-live-scroll-next" type="button" aria-label="다음 가게 정보" disabled>›</button>
                    </div>
                </section>

                <section class="home-preview-section home-preview-section--business" aria-labelledby="home-business-title">
                    <header class="home-preview-header">
                        <div><span class="home-preview-eyebrow">BUSINESS</span><h2 id="home-business-title">업체정보</h2></div>
                        <a href="business-info.html">전체보기 <span aria-hidden="true">→</span></a>
                    </header>
                    <div class="home-business-preview-list-wrap">
                        <ul class="home-business-preview-list business-directory-list" id="home-business-preview-list" aria-live="polite">
                            <li class="home-preview-status">최신 업체정보를 불러오는 중입니다.</li>
                        </ul>
                    </div>
                </section>
            </div>
        </div>

    </main>

    <script src="scripts/js/utils/constants.js"></script>
    <script src="scripts/js/libs/koProfanityFilter.js"></script>
    <script src="scripts/js/utils/helpers.js"></script>
    <script src="scripts/js/utils/auth.js"></script>
    <script src="scripts/js/api/apiClient.js"></script>
    <script src="scripts/js/api/authAPI.js"></script>
    <script src="scripts/js/components/topAds.js"></script>
    <script src="scripts/js/components/businessDirectoryItem.js"></script>
    <script src="scripts/js/pages/home.js"></script>
    <script src="scripts/js/components/footerNav.js"></script>`,
    styles: ["styles/common.css", "styles/layout.css", "styles/components.css", "styles/community-board.css", "styles/pages.css"],
    scripts: ["scripts/js/utils/constants.js", "scripts/js/utils/helpers.js", "scripts/js/utils/auth.js", "scripts/js/api/apiClient.js", "scripts/js/api/authAPI.js", "scripts/js/components/topAds.js", "scripts/js/components/businessDirectoryItem.js", "scripts/js/pages/home.js", "scripts/js/components/footerNav.js"]
  },

  'bamcheat': {
    template: `<header class="header">
        <div class="header-container">
            <a href="index.html" class="logo"><h1>미드나잇 맨즈</h1></a>
            <nav class="nav" id="navigation">
                <div class="nav-guest" id="nav-guest">
                    <a href="login.html" class="btn btn-outline btn-sm">로그인</a>
                </div>
                <div class="nav-user hidden" id="nav-user">
                    <span class="user-nickname" id="user-nickname"></span>
                    <a href="admin.html" class="btn btn-secondary btn-sm hidden" id="admin-link">관리자</a>
                    <button class="btn btn-outline btn-sm" id="logout-btn">로그아웃</button>
                </div>
            </nav>
        </div>
    </header>
    <main class="main-content">
        <div class="container">
            <header class="community-section-header bamcheat-section-header">
                <div class="community-header-left">
                    <span class="community-board-name">밤치트</span>
                </div>
            </header>
            <section class="bamcheat-hero" aria-labelledby="bamcheat-hero-title">
                <div class="bamcheat-hero-glow" aria-hidden="true"></div>
                <div class="bamcheat-hero-content">
                    <div class="bamcheat-hero-copy">
                        <h1 id="bamcheat-hero-title" class="bamcheat-hero-title">
                            <span>안전한 영업,</span>
                            <span><strong>블랙번호 조회</strong></span>
                        </h1>
                    </div>
                </div>
            </section>
            <section class="bamcheat-card hidden" id="bamcheat-access-card" aria-labelledby="bamcheat-access-title">
                <h2 id="bamcheat-access-title">밤치트 접근 코드 입력</h2>
                <p class="text-muted">미드나잇 맨즈 기업회원은 바로 이용할 수 있으며,</p>
                <p class="text-muted">그 외 사용자는 접근 코드를 입력하면 이용할 수 있습니다.</p>
                <form id="bamcheat-access-form" class="bamcheat-access-form">
                    <input class="form-control" id="bamcheat-access-code-input" type="password" placeholder="접근 코드 입력" autocomplete="off" required>
                    <button class="btn btn-primary" type="submit">입장</button>
                </form>
                <p class="text-muted" id="bamcheat-access-status"></p>
            </section>
            <section class="bamcheat-card hidden" id="bamcheat-content-card">
                <form id="bamcheat-search-form" class="bamcheat-search-form">
                    <div class="bamcheat-search-row">
                        <input class="form-control" id="bamcheat-phone-input" type="search" inputmode="numeric" pattern="[0-9]*" maxlength="11" placeholder="전화번호 입력" autocomplete="off" required>
                        <button class="btn btn-primary" type="submit">검색</button>
                    </div>
                </form>
                <p class="text-muted" id="bamcheat-status"></p>
                <span class="bamcheat-comment-heading hidden" id="bamcheat-result-heading">🔍 번호조회 결과</span>
                <section class="bamcheat-overview hidden" id="bamcheat-overview" aria-label="번호 검색 요약"></section>
                <span class="bamcheat-comment-heading hidden" id="bamcheat-comment-heading">💬 이용자 코멘트</span>
                <ul class="bamcheat-comment-list" id="bamcheat-comment-list"></ul>
                <p class="text-muted bamcheat-empty" id="bamcheat-empty"></p>
                <form id="bamcheat-comment-form" class="bamcheat-comment-form hidden">
                    <input type="hidden" id="bamcheat-comment-phone">
                    <label class="form-label" for="bamcheat-comment-input">코멘트 남기기</label>
                    <div class="bamcheat-area-row">
                            <select class="form-control" id="bamcheat-comment-region" required>
                                <option value="">시/도 선택</option>
                                <option value="서울">서울</option>
                                <option value="경기">경기</option>
                                <option value="인천">인천</option>
                                <option value="부산">부산</option>
                                <option value="대구">대구</option>
                                <option value="광주">광주</option>
                                <option value="대전">대전</option>
                                <option value="울산">울산</option>
                                <option value="강원">강원</option>
                                <option value="경남">경남</option>
                                <option value="경북">경북</option>
                                <option value="전남">전남</option>
                                <option value="전북">전북</option>
                                <option value="충남">충남</option>
                                <option value="충북">충북</option>
                                <option value="세종">세종</option>
                                <option value="제주">제주</option>
                            </select>
                            <select class="form-control" id="bamcheat-comment-district" required disabled>
                                <option value="">구/군 선택</option>
                            </select>
                        </div>
                    <textarea class="form-control" id="bamcheat-comment-input" rows="5" maxlength="1000" placeholder="예: 예약 문의 후 연락 두절 제보가 있습니다." required></textarea>
                    <button class="btn btn-primary w-full" type="submit">코멘트 등록</button>
                    <p class="bamcheat-policy-notice">주의 안내: 실명, 주소, 욕설, 범죄 단정 표현은 금지됩니다.</p>
                </form>
            </section>
        </div>
    </main>`,
    styles: ["styles/common.css", "styles/layout.css", "styles/components.css", "styles/community-board.css"],
    scripts: ["scripts/js/utils/constants.js", "scripts/js/utils/helpers.js", "scripts/js/utils/auth.js", "scripts/js/api/apiClient.js", "scripts/js/api/authAPI.js", "scripts/js/components/header.js", "scripts/js/components/sectionHeader.js", "scripts/js/pages/bamcheat.js", "scripts/js/components/footerNav.js"]
  },
  'live': livePageConfig,
  'login': {
    template: `<header class="header">
        <div class="header-container">
            <a href="index.html" class="logo">
                <h1>미드나잇 맨즈</h1>
            </a>
            <nav class="nav" id="navigation">
                <div class="nav-guest" id="nav-guest">
                    <a href="register.html" class="btn btn-outline btn-sm">회원가입</a>
                </div>
                <div class="nav-user hidden" id="nav-user">
                    <span class="user-nickname" id="user-nickname"></span>
                    <a href="admin.html" class="btn btn-secondary btn-sm hidden" id="admin-link">관리자</a>
                    <button class="btn btn-outline btn-sm" id="logout-btn">로그아웃</button>
                </div>
            </nav>
        </div>
    </header>

    <main class="main-content">
        <div class="container age-notice-banner" aria-label="청소년 이용 제한 안내">
            <div class="age-notice-icon" aria-hidden="true"><span class="age-notice-number">19</span></div>
            <div class="age-notice-text">
                <p>본 정보내용은 청소년 유해매체물로서 정보통신망 이용촉진 및 정보보호 등에 관한 법률 및 청소년 보호법의 규정에 의하여</p>
                <p class="age-notice-warning">만 19세 미만의 청소년이 이용할 수 없습니다.</p>
            </div>
        </div>

        <div class="container auth-container">
            <div class="community-section-header">
                <h1>로그인</h1>
                <p>미드나잇 맨즈에 로그인하여 다양한 사람들과 소통하세요</p>
            </div>

            <div class="card">
                <form id="login-form">
                    <div class="error-banner hidden" id="error-banner">
                        <p id="error-message"></p>
                    </div>

                    <div class="form-group">
                        <label for="loginId" class="form-label">아이디</label>
                        <input type="text" id="loginId" name="loginId" class="form-control" placeholder="아이디를 입력하세요" required>
                        <div class="error-message hidden" id="loginId-error"></div>
                    </div>

                    <div class="form-group">
                        <label for="password" class="form-label">비밀번호</label>
                        <input type="password" id="password" name="password" class="form-control" placeholder="비밀번호를 입력하세요" required>
                        <div class="error-message hidden" id="password-error"></div>
                    </div>

                    <button type="submit" class="btn btn-primary w-full" id="submit-btn">로그인</button>
                </form>

                <div class="text-center mt-3">
                    <p>아직 계정이 없으신가요? <a href="register.html">회원가입</a></p>
                </div>

                <div class="grid grid-2 mt-3">
                    <a href="register.html" class="btn btn-outline btn-sm">회원가입</a>
                    <a href="find-account.html" class="btn btn-outline btn-sm">계정 찾기</a>
                </div>
            </div>
        </div>

    </main>

    <script src="scripts/js/utils/constants.js"></script>
    <script src="scripts/js/utils/helpers.js"></script>
    <script src="scripts/js/utils/validation.js"></script>
    <script src="scripts/js/utils/auth.js"></script>
    <script src="scripts/js/api/apiClient.js"></script>
    <script src="scripts/js/api/authAPI.js"></script>
    <script src="scripts/js/pages/login.js"></script>
    <script src="scripts/js/components/footerNav.js"></script>`,
    styles: ["styles/common.css", "styles/layout.css", "styles/components.css", "styles/pages.css"],
    scripts: ["scripts/js/utils/constants.js", "scripts/js/utils/helpers.js", "scripts/js/utils/validation.js", "scripts/js/utils/auth.js", "scripts/js/api/apiClient.js", "scripts/js/api/authAPI.js", "scripts/js/components/header.js", "scripts/js/pages/login.js", "scripts/js/components/footerNav.js"]
  },
  'my-page': {
    template: `<header class="header">
        <div class="header-container">
            <a href="index.html" class="logo">
                <h1>미드나잇 맨즈</h1>
            </a>
            <nav class="nav" id="navigation">
                <div class="nav-user">
                    <span class="user-nickname" id="user-nickname"></span>
                    <a href="admin.html" class="btn btn-secondary btn-sm hidden" id="admin-link">관리자</a>
                    <button class="btn btn-outline btn-sm" id="logout-btn">로그아웃</button>
                </div>
            </nav>
        </div>
    </header>

    <main class="main-content">
        <div class="container">
            <header class="community-section-header">
                <div class="community-header-left">
                    <span class="community-board-name">마이페이지</span>
                </div>
            </header>

            <div class="container mypage-profile-container">
                <p class="mypage-mobile-title">내 정보</p>

                <section class="mypage-card mypage-info-card" id="my-stats">
                    <div class="loading">로딩 중...</div>
                </section>

                <section class="mypage-link-section hidden" id="ad-center-wrapper">
                    <p class="mypage-link-section-title">광고센터</p>
                    <div class="mypage-link-list" id="ad-center-section">
                        <a class="mypage-link-item" id="stamp-purchase-link" href="/stamp-purchase"><span>스탬프 구매</span></a>
                        <a class="mypage-link-item" href="/ad-purchase">
                            <span>광고 활성화</span>
                            <span class="mypage-ad-activation-status-wrap" id="mypage-ad-activation-status-wrap">
                                <span id="mypage-ad-activation-status" class="mypage-status-badge mypage-segment-status" aria-label="광고 활성화 현황">
                                    <span class="mypage-segment-status__part" data-ad-activation-part="BUSINESS">업</span>
                                    <span class="mypage-segment-status__part" data-ad-activation-part="PIECE">조</span>
                                    <span class="mypage-segment-status__part" data-ad-activation-part="BANNER">배</span>
                                </span>
                            </span>
                        </a>
                        <a class="mypage-link-item" href="/jump-management"><span>점프 관리</span></a>
                        <a class="mypage-link-item" href="/ad-profile-management">
                            <span>업체광고프로필 관리</span>
                            <span id="mypage-ad-profile-status" class="mypage-status-badge mypage-status-badge--unregistered">미등록</span>
                        </a>
                        <a class="mypage-link-item" href="/banner-ad-management">
                            <span>배너광고 관리</span>
                            <span id="mypage-banner-ad-status" class="mypage-status-badge mypage-segment-status" aria-label="배너 이미지 등록 현황">
                                <span class="mypage-segment-status__part" data-banner-placement="HOME">홈</span>
                                <span class="mypage-segment-status__part" data-banner-placement="COMMUNITY">커</span>
                                <span class="mypage-segment-status__part" data-banner-placement="LIVE">라</span>
                            </span>
                        </a>
                        <a class="mypage-link-item" href="/business-management">
                            <span>사업자정보 관리</span>
                            <span class="mypage-business-info-status-wrap">
                                <span id="mypage-business-info-status" class="mypage-status-badge mypage-status-badge--unregistered">미등록</span>
                                <span id="mypage-business-info-rejection-reason" class="mypage-rejection-reason hidden"></span>
                            </span>
                        </a>
                        <a class="mypage-link-item" href="/ad-order-history"><span>스탬프 결제 내역</span></a>
                        <a class="mypage-link-item" href="/stamp-event-management">
                            <span>스탬프 이벤트 관리</span>
                            <span id="mypage-stamp-event-status" class="mypage-status-badge mypage-status-badge--unregistered">OFF</span>
                        </a>
                        <a class="mypage-link-item hidden" id="business-member-apply-link" href="/business-apply">
                            <span class="mypage-link-main-text">기업회원 신청</span>
                            <span class="mypage-business-apply-status-wrap">
                                <span id="mypage-business-apply-status" class="mypage-status-badge mypage-status-badge--pending hidden">검토중</span>
                                <span id="mypage-business-apply-rejection-reason" class="mypage-rejection-reason hidden"></span>
                            </span>
                        </a>
                    </div>
                </section>

                <section class="mypage-link-section">
                    <p class="mypage-link-section-title">고객센터</p>
                    <div class="mypage-link-list">
                        <a class="mypage-link-item" href="/customer-service"><span>1:1 고객센터</span></a><a class="mypage-link-item" href="/my-inquiries"><span>내 문의함</span></a>
                        <a class="mypage-link-item" href="/support/faq"><span>FAQ</span></a>
                    </div>
                </section>

                <div class="mypage-link-section">
                    <p class="mypage-link-section-title">ABOUT 미드나잇 맨즈</p>
                    <div class="mypage-link-list">
                        <a class="mypage-link-item" href="/support"><span>공지사항</span><span class="mypage-link-chevron" aria-hidden="true">›</span></a>
                        <a class="mypage-link-item" href="/board/terms"><span>약관 및 정책</span><span class="mypage-link-chevron" aria-hidden="true">›</span></a>
                    </div>
                </div>
            </div>

        </div>
    </main>


    <script src="scripts/js/utils/constants.js"></script>
    <script src="scripts/js/utils/helpers.js"></script>
    <script src="scripts/js/utils/auth.js"></script>
    <script src="scripts/js/api/apiClient.js"></script>
    <script src="scripts/js/pages/myPage.js"></script>
    <script src="scripts/js/components/sectionHeader.js"></script>
    <script src="scripts/js/components/footerNav.js"></script>`,
    styles: ["styles/common.css", "styles/layout.css", "styles/components.css", "styles/section-header.css", "styles/pages.css"],
    scripts: ["scripts/js/utils/constants.js", "scripts/js/utils/helpers.js", "scripts/js/utils/auth.js", "scripts/js/api/apiClient.js", "scripts/js/pages/myPage.js", "scripts/js/components/sectionHeader.js", "scripts/js/components/footerNav.js"]
  },
  'my-page-profile': {
    template: `<header class="header">
        <div class="header-container">
            <a href="index.html" class="logo">
                <h1>미드나잇 맨즈</h1>
            </a>
            <nav class="nav" id="navigation">
                <div class="nav-user">
                    <span class="user-nickname" id="user-nickname"></span>
                    <a href="admin.html" class="btn btn-secondary btn-sm hidden" id="admin-link">관리자</a>
                    <button class="btn btn-outline btn-sm" id="logout-btn">로그아웃</button>
                </div>
            </nav>
        </div>
    </header>

    <main class="main-content">
      <div class="container">
        <header class="community-section-header">
          <div class="community-header-left">
            <a href="/my-page" class="community-back-link icon-btn icon-btn-square" aria-label="마이페이지로 이동"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m15 18-6-6 6-6"></path></svg></a>
            <span class="community-board-name">마이페이지 - 정보 수정</span>
          </div>
        </header>

        <section class="mypage-card">
          <h3>회원정보수정</h3>
          <form id="profile-form">
            <div class="profile-form-grid">
              <div class="profile-image-editor">
                <img id="profile-image-preview" class="profile-image-preview" src="/src/assets/image/img_profile.png" alt="프로필 이미지 미리보기" loading="lazy">
                <div class="profile-image-controls">
                  <strong>프로필 이미지</strong>
                  <input type="file" id="profile-image-input" name="profileImage" accept="image/jpeg,image/png,image/webp,image/heic,image/heif" hidden>
                  <div class="profile-image-actions">
                    <button type="button" class="btn btn-outline btn-sm" id="profile-image-upload-btn">이미지 선택</button>
                    <button type="button" class="btn btn-outline btn-sm" id="profile-image-remove-btn">삭제</button>
                  </div>
                </div>
              </div>
              <label>
                <span class="profile-field-title">자기소개</span>
                <textarea id="profile-introduction" name="profileIntroduction" maxlength="200" rows="4" placeholder="자기소개를 입력해주세요."></textarea>
                <small class="profile-char-counter" id="profile-introduction-counter" aria-live="polite">0/200</small>
              </label>
              <label>아이디
                <input type="text" id="profile-login-id" name="loginId" readonly>
              </label>
              <label>비밀번호
                <input type="password" id="profile-password" name="password" minlength="8" placeholder="변경 시 입력">
              </label>
              <label>비밀번호 확인
                <input type="password" id="profile-password-confirm" name="passwordConfirm" minlength="8" placeholder="비밀번호 재입력">
                <small id="profile-password-match-result" class="help-text" role="status"></small>
              </label>
              <label>이름
                <input type="text" id="profile-name" name="name" readonly>
              </label>
              <label>
                <span class="profile-field-title">닉네임</span>
                <span class="profile-nickname-inline">
                  <input type="text" id="profile-nickname" name="nickname" minlength="2" maxlength="20" required>
                  <button type="button" class="btn btn-outline btn-sm hidden" id="nickname-check-btn">중복 확인</button>
                </span>
                <small id="nickname-check-result" class="help-text"></small>
                <small class="profile-char-counter profile-char-counter--nickname" id="profile-nickname-counter" aria-live="polite">0/20</small>
                
              </label>
              <label>생년월일
                <input type="text" id="profile-birth" name="birthDate" readonly>
              </label>
              <label>연락처
                <span class="profile-nickname-inline">
                  <input type="text" id="profile-phone" name="phone" placeholder="본인인증 후 자동 입력" readonly>
                  <button type="button" class="btn btn-outline btn-sm" id="phone-verify-btn">연락처 변경</button>
                </span>
                <small id="phone-verify-result" class="help-text"></small>
                <span class="profile-consent-inline"><input type="checkbox" id="sms-consent" name="smsConsent"><span class="profile-consent-text">SMS 수신 동의</span></span>
              </label>
            </div>
            <div class="profile-form-actions">
              <button type="submit" class="btn btn-primary">저장</button>
            </div>
            <p id="profile-save-result" class="help-text" role="status"></p>
          </form>
          <section class="profile-withdraw-section">
            <button type="button" id="withdraw-open-btn" class="btn btn-outline btn-sm">회원탈퇴</button>
          </section>
          <section id="withdraw-form-section" class="withdraw-form-section hidden" aria-live="polite">
            <div class="withdraw-panel">
              <h4>회원 탈퇴 전 확인하세요.</h4>
              <p>탈퇴 후 계정 및 정보는 복구할 수 없습니다. 아래 내용을 충분히 확인한 후 신중하게 결정해 주세요.</p>
              <ul>
                <li>개인정보 및 광고 관련 정보가 즉시 삭제됩니다.</li>
                <li>탈퇴 시 작성자 표시는 탈퇴회원으로 익명 처리됩니다.</li>
                <li>이용 정지(차단) 이력은 재가입 후에도 유지될 수 있습니다.</li>
                <li>게시글, 댓글은 자동으로 삭제되지 않습니다.</li>
              </ul>
              <label for="withdraw-reason" class="withdraw-reason-label">탈퇴 사유를 남겨주세요.</label>
              <textarea id="withdraw-reason" rows="4" maxlength="500" placeholder="탈퇴 사유"></textarea>
              <p id="withdraw-result" class="help-text" role="status"></p>
              <div class="withdraw-actions">
                <button type="button" id="withdraw-cancel-btn" class="btn btn-outline btn-sm">회원 탈퇴 취소</button>
                <button type="button" id="withdraw-submit-btn" class="btn btn-danger btn-sm">회원 탈퇴하기</button>
              </div>
            </div>
          </section>
        </section></div>
      </div>
    </main>

    <script src="scripts/js/utils/constants.js"></script>
    <script src="scripts/js/utils/helpers.js"></script>
    <script src="scripts/js/utils/auth.js"></script>
    <script src="scripts/js/api/apiClient.js"></script>
    <script src="scripts/js/pages/myPage.js"></script>
    <script src="scripts/js/components/sectionHeader.js"></script>
    <script src="scripts/js/components/footerNav.js"></script>`,
    styles: ["styles/common.css", "styles/layout.css", "styles/components.css", "styles/section-header.css", "styles/pages.css"],
    scripts: ["scripts/js/utils/constants.js", "scripts/js/utils/helpers.js", "scripts/js/utils/auth.js", "scripts/js/api/apiClient.js", "scripts/js/pages/myPage.js", "scripts/js/components/sectionHeader.js", "scripts/js/components/footerNav.js"]
  },
  'my-page-activity': {
    template: `<header class="header"><div class="header-container"><a href="index.html" class="logo"><h1>미드나잇 맨즈</h1></a><nav class="nav" id="navigation"><div class="nav-user"><span class="user-nickname" id="user-nickname"></span><a href="admin.html" class="btn btn-secondary btn-sm hidden" id="admin-link">관리자</a><button class="btn btn-outline btn-sm" id="logout-btn">로그아웃</button></div></nav></div></header>
    <main class="main-content"><div class="container"><header class="community-section-header"><div class="community-header-left"><a href="/my-page" class="community-back-link icon-btn icon-btn-square" aria-label="마이페이지로 이동"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m15 18-6-6 6-6"></path></svg></a><span class="community-board-name">마이페이지 - 활동 내역 보기</span></div></header>
    <div id="my-stats" class="activity-summary-grid"><div class="loading">로딩 중...</div></div></div></main>
    <script src="scripts/js/utils/constants.js"></script><script src="scripts/js/utils/helpers.js"></script><script src="scripts/js/utils/auth.js"></script><script src="scripts/js/api/apiClient.js"></script><script src="scripts/js/pages/myPage.js"></script><script src="scripts/js/components/sectionHeader.js"></script><script src="scripts/js/components/footerNav.js"></script>`,
    styles: ["styles/common.css", "styles/layout.css", "styles/components.css", "styles/section-header.css", "styles/pages.css"],
    scripts: ["scripts/js/utils/constants.js", "scripts/js/utils/helpers.js", "scripts/js/utils/auth.js", "scripts/js/api/apiClient.js", "scripts/js/pages/myPage.js", "scripts/js/components/sectionHeader.js", "scripts/js/components/footerNav.js"]
  },
  'my-page-points': {
    template: `<header class="header"><div class="header-container"><a href="index.html" class="logo"><h1>미드나잇 맨즈</h1></a><nav class="nav" id="navigation"><div class="nav-user"><span class="user-nickname" id="user-nickname"></span><a href="admin.html" class="btn btn-secondary btn-sm hidden" id="admin-link">관리자</a><button class="btn btn-outline btn-sm" id="logout-btn">로그아웃</button></div></nav></div></header>
    <main class="main-content"><div class="container"><header class="community-section-header"><div class="community-header-left"><a href="/my-page" class="community-back-link icon-btn icon-btn-square" aria-label="마이페이지로 이동"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m15 18-6-6 6-6"></path></svg></a><span class="community-board-name">마이페이지 - 포인트 내역 보기</span></div></header>
    <div id="my-stats" class="activity-summary-grid"><div class="loading">로딩 중...</div></div></div></main>
    <script src="scripts/js/utils/constants.js"></script><script src="scripts/js/utils/helpers.js"></script><script src="scripts/js/utils/auth.js"></script><script src="scripts/js/api/apiClient.js"></script><script src="scripts/js/pages/myPage.js"></script><script src="scripts/js/components/sectionHeader.js"></script><script src="scripts/js/components/footerNav.js"></script>`,
    styles: ["styles/common.css", "styles/layout.css", "styles/components.css", "styles/section-header.css", "styles/pages.css"],
    scripts: ["scripts/js/utils/constants.js", "scripts/js/utils/helpers.js", "scripts/js/utils/auth.js", "scripts/js/api/apiClient.js", "scripts/js/pages/myPage.js", "scripts/js/components/sectionHeader.js", "scripts/js/components/footerNav.js"]
  },
  'my-page-stamps': {
    template: `<header class="header"><div class="header-container"><a href="index.html" class="logo"><h1>미드나잇 맨즈</h1></a><nav class="nav" id="navigation"><div class="nav-user"><span class="user-nickname" id="user-nickname"></span><a href="admin.html" class="btn btn-secondary btn-sm hidden" id="admin-link">관리자</a><button class="btn btn-outline btn-sm" id="logout-btn">로그아웃</button></div></nav></div></header>
    <main class="main-content"><div class="container"><header class="community-section-header"><div class="community-header-left"><a href="/my-page" class="community-back-link icon-btn icon-btn-square" aria-label="마이페이지로 이동"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m15 18-6-6 6-6"></path></svg></a><span class="community-board-name">마이페이지 - 스탬프 내역 보기</span></div></header>
    <div id="my-stats" class="activity-summary-grid"><div class="loading">로딩 중...</div></div></div></main>
    <script src="scripts/js/utils/constants.js"></script><script src="scripts/js/utils/helpers.js"></script><script src="scripts/js/utils/auth.js"></script><script src="scripts/js/api/apiClient.js"></script><script src="scripts/js/pages/myPage.js"></script><script src="scripts/js/components/sectionHeader.js"></script><script src="scripts/js/components/footerNav.js"></script>`,
    styles: ["styles/common.css", "styles/layout.css", "styles/components.css", "styles/section-header.css", "styles/pages.css"],
    scripts: ["scripts/js/utils/constants.js", "scripts/js/utils/helpers.js", "scripts/js/utils/auth.js", "scripts/js/api/apiClient.js", "scripts/js/pages/myPage.js", "scripts/js/components/sectionHeader.js", "scripts/js/components/footerNav.js"]
  },
  'customer-service': {
    template: `<header class="header"><div class="header-container"><a href="index.html" class="logo"><h1>미드나잇 맨즈</h1></a><nav class="nav" id="navigation"><div class="nav-user"><span class="user-nickname" id="user-nickname"></span><a href="admin.html" class="btn btn-secondary btn-sm hidden" id="admin-link">관리자</a><button class="btn btn-outline btn-sm" id="logout-btn">로그아웃</button></div></nav></div></header>
    <main class="main-content"><div class="container customer-service-page mypage-linked-container"><header class="community-section-header"><div class="community-header-left"><a href="/my-page" class="community-back-link icon-btn icon-btn-square" aria-label="마이페이지로 이동"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m15 18-6-6 6-6"></path></svg></a><span class="community-board-name">1:1 고객센터</span></div></header>
    <div class="mypage-linked-content"><section class="customer-service-card"><div class="customer-service-intro"><h2>문의 / 신고 접수</h2><p>불편하신 사항을 접수해주시면 확인 후 신속하게 처리하겠습니다.<br>게시글 신고, 댓글 신고, 회원 신고, 일반 문의 모두 동일한 화면에서 등록할 수 있습니다.</p></div>
    <form id="customer-service-form" class="customer-service-form" novalidate>
      <input type="hidden" id="inquiry-target-type" name="targetType" value="general">
      <input type="hidden" id="inquiry-target-id" name="targetId" value="">
      <div class="form-group"><label for="inquiry-type">문의 유형</label><select id="inquiry-type" name="inquiryType" class="form-control" required><option value="">-- 유형 선택 --</option><option value="question">일반 문의</option><option value="post_report">게시글 신고</option><option value="comment_report">댓글 신고</option><option value="member_report">회원 신고</option><option value="account">계정 문의</option><option value="service_error">서비스 오류</option><option value="ad_inquiry">광고 문의</option><option value="etc">기타</option></select></div>
      <div class="form-group hidden" id="inquiry-target-group"><label for="inquiry-target-nickname">신고 대상</label><input id="inquiry-target-nickname" type="text" class="form-control" readonly></div>
      <div class="form-group"><label for="inquiry-title">제목</label><input id="inquiry-title" name="title" type="text" class="form-control" maxlength="100" placeholder="문의 제목을 입력해주세요." required></div>
      <div class="form-group"><label for="inquiry-reason">신고/문의 사유</label><textarea id="inquiry-reason" name="content" class="form-control" rows="6" placeholder="상세 내용을 입력해주세요." required></textarea></div>
      <section class="customer-file-upload"><div class="file-upload-header">첨부파일</div><p class="file-upload-guide">* 파일 형식: JPG, PNG, GIF, WEBP, PDF (최대 50MB)</p>
        <div class="file-upload-item"><div class="file-input-wrapper"><input type="file" name="attachments[]" id="attachment_1" class="file-input" accept=".jpg,.jpeg,.png,.gif,.webp,.pdf,image/jpeg,image/png,image/gif,image/webp,application/pdf"><button type="button" class="cancel-button" data-target="attachment_1" aria-label="첫 번째 파일 제거">×</button></div></div>
        <div class="file-upload-item"><div class="file-input-wrapper"><input type="file" name="attachments[]" id="attachment_2" class="file-input" accept=".jpg,.jpeg,.png,.gif,.webp,.pdf,image/jpeg,image/png,image/gif,image/webp,application/pdf"><button type="button" class="cancel-button" data-target="attachment_2" aria-label="두 번째 파일 제거">×</button></div></div>
        <div class="file-upload-item"><div class="file-input-wrapper"><input type="file" name="attachments[]" id="attachment_3" class="file-input" accept=".jpg,.jpeg,.png,.gif,.webp,.pdf,image/jpeg,image/png,image/gif,image/webp,application/pdf"><button type="button" class="cancel-button" data-target="attachment_3" aria-label="세 번째 파일 제거">×</button></div></div>
      </section>
      <p class="customer-service-note">문의는 즉시 답변드릴 수 있도록 노력하고 있습니다.<br><br>답변 시간: 24시간 (순차처리)</p>
      <button type="submit" class="btn btn-primary btn-block btn-round">접수하기</button>
    </form>
    <div class="customer-service-actions"><a class="btn btn-outline btn-block" href="/my-inquiries">내 문의함 바로가기</a></div>
    </section></div></div></main>
    <script src="scripts/js/utils/constants.js"></script><script src="scripts/js/utils/helpers.js"></script><script src="scripts/js/utils/auth.js"></script><script src="scripts/js/api/apiClient.js"></script><script src="scripts/js/pages/customerService.js"></script><script src="scripts/js/components/sectionHeader.js"></script><script src="scripts/js/components/footerNav.js"></script>`,
    styles: ["styles/common.css", "styles/layout.css", "styles/components.css", "styles/section-header.css", "styles/pages.css"],
    scripts: ["scripts/js/utils/constants.js", "scripts/js/utils/helpers.js", "scripts/js/utils/auth.js", "scripts/js/api/apiClient.js", "scripts/js/pages/customerService.js", "scripts/js/components/sectionHeader.js", "scripts/js/components/footerNav.js"]
  },

  'my-inquiries': {
    template: `<header class="header"><div class="header-container"><a href="index.html" class="logo"><h1>미드나잇 맨즈</h1></a><nav class="nav" id="navigation"><div class="nav-user"><span class="user-nickname" id="user-nickname"></span><a href="admin.html" class="btn btn-secondary btn-sm hidden" id="admin-link">관리자</a><button class="btn btn-outline btn-sm" id="logout-btn">로그아웃</button></div></nav></div></header>
    <main class="main-content"><div class="container customer-service-page mypage-linked-container"><header class="community-section-header"><div class="community-header-left"><a href="/my-page" class="community-back-link icon-btn icon-btn-square" aria-label="고객센터 메뉴로 이동"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m15 18-6-6 6-6"></path></svg></a><span class="community-board-name">내 문의함</span></div></header>
    <div class="mypage-linked-content"><section class="customer-service-card"><div id="my-inquiries-list" class="my-inquiries-board"></div><p id="my-inquiries-empty" class="my-inquiries-empty">아직 접수된 문의가 없습니다.</p></section></div></div></main>
    <script src="scripts/js/utils/constants.js"></script><script src="scripts/js/utils/helpers.js"></script><script src="scripts/js/utils/auth.js"></script><script src="scripts/js/api/apiClient.js"></script><script src="scripts/js/pages/myInquiries.js"></script><script src="scripts/js/components/sectionHeader.js"></script><script src="scripts/js/components/footerNav.js"></script>`,
    styles: ["styles/common.css", "styles/layout.css", "styles/components.css", "styles/section-header.css", "styles/pages.css"],
    scripts: ["scripts/js/utils/constants.js", "scripts/js/utils/helpers.js", "scripts/js/utils/auth.js", "scripts/js/api/apiClient.js", "scripts/js/pages/myInquiries.js", "scripts/js/components/sectionHeader.js", "scripts/js/components/footerNav.js"]
  },

  'my-inquiry-detail': {
    template: `<header class="header"><div class="header-container"><a href="index.html" class="logo"><h1>미드나잇 맨즈</h1></a><nav class="nav" id="navigation"><div class="nav-user"><span class="user-nickname" id="user-nickname"></span><a href="admin.html" class="btn btn-secondary btn-sm hidden" id="admin-link">관리자</a><button class="btn btn-outline btn-sm" id="logout-btn">로그아웃</button></div></nav></div></header>
    <main class="main-content"><header class="community-section-header"><div class="community-header-left"><a href="/my-inquiries" class="community-back-link icon-btn icon-btn-square" aria-label="내 문의함으로 이동"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m15 18-6-6 6-6"></path></svg></a><span class="community-board-name">문의 상세</span></div></header><div class="container customer-service-page mypage-linked-container">
    <div class="mypage-linked-content"><section id="my-inquiry-detail" class="customer-service-card my-inquiry-detail-card"></section></div></div></main>
    <script src="scripts/js/utils/constants.js"></script><script src="scripts/js/utils/helpers.js"></script><script src="scripts/js/utils/auth.js"></script><script src="scripts/js/api/apiClient.js"></script><script src="scripts/js/pages/myInquiryDetail.js"></script><script src="scripts/js/components/sectionHeader.js"></script><script src="scripts/js/components/footerNav.js"></script>`,
    styles: ["styles/common.css", "styles/layout.css", "styles/components.css", "styles/section-header.css", "styles/pages.css"],
    scripts: ["scripts/js/utils/constants.js", "scripts/js/utils/helpers.js", "scripts/js/utils/auth.js", "scripts/js/api/apiClient.js", "scripts/js/pages/myInquiryDetail.js", "scripts/js/components/sectionHeader.js", "scripts/js/components/footerNav.js"]
  },

  'support-board': {
    template: `<header class="header"><div class="header-container"><a href="index.html" class="logo"><h1>미드나잇 맨즈</h1></a><nav class="nav" id="navigation"><div class="nav-user"><span class="user-nickname" id="user-nickname"></span><a href="admin.html" class="btn btn-secondary btn-sm hidden" id="admin-link">관리자</a><button class="btn btn-outline btn-sm" id="logout-btn">로그아웃</button></div></nav></div></header>
    <main class="main-content"><div class="container mypage-linked-container"> <header class="community-section-header"><div class="community-header-left"><a href="/my-page" class="community-back-link icon-btn icon-btn-square" aria-label="마이페이지로 이동"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m15 18-6-6 6-6"></path></svg></a><span class="community-board-name">공지사항</span></div></header><div class="loading" id="support-public-loading"><div class="spinner"></div><p>불러오는 중...</p></div>
    <div class="error-banner hidden" id="support-public-error"><p id="support-public-error-message"></p></div>
    <div id="support-public-list" class="hidden"></div><div class="mypage-linked-content">
    </div></div></main>
    <script src="scripts/js/utils/constants.js"></script><script src="scripts/js/utils/helpers.js"></script><script src="scripts/js/utils/auth.js"></script><script src="scripts/js/api/apiClient.js"></script><script src="scripts/js/pages/supportBoard.js"></script><script src="scripts/js/components/sectionHeader.js"></script><script src="scripts/js/components/footerNav.js"></script>`,
    styles: ["styles/common.css", "styles/layout.css", "styles/components.css", "styles/section-header.css", "styles/pages.css", "styles/postDetail.css"],
    scripts: ["scripts/js/utils/constants.js", "scripts/js/utils/helpers.js", "scripts/js/utils/auth.js", "scripts/js/api/apiClient.js", "scripts/js/pages/supportBoard.js", "scripts/js/components/sectionHeader.js", "scripts/js/components/footerNav.js"]
  },
  'post-detail': postDetailPageConfig,
  'play': {
    template: `<header class="header">
        <div class="header-container">
            <a href="index.html" class="logo"><h1>미드나잇 맨즈</h1></a>
            <nav class="nav" id="navigation">
                <div class="nav-guest" id="nav-guest">
                    <a href="/login" class="btn btn-outline btn-sm">로그인</a>
                    <a href="/register" class="btn btn-outline btn-sm">회원가입</a>
                </div>
                <div class="nav-user hidden" id="nav-user">
                    <span class="user-nickname" id="user-nickname"></span>
                    <a href="/admin" class="btn btn-secondary btn-sm hidden" id="admin-link">관리자</a>
                    <button class="btn btn-outline btn-sm" id="logout-btn">로그아웃</button>
                </div>
            </nav>
        </div>
    </header>

    <main class="main-content">
      <div class="container">
        <header class="community-section-header">
          <div class="community-header-left">
            <span class="community-board-name">PLAY</span>
          </div>
        </header>
        <div class="grid-collapse" style="max-height: 1600px; opacity: 1; padding: 5%;">
          <div class="play-tool-grid">
            <div class="card-enter" style="animation-delay: 0ms;">
              <a class="play-tool-card" href="/play/live">
                <div class="play-tool-card__content">
                  <span class="play-tool-card__icon">🔴</span>
                  <div class="play-tool-card__text">
                    <p class="play-tool-card__title">LIVE</p>
                    <p class="play-tool-card__description">실시간 출근부</p>
                  </div>
                </div>
              </a>
            </div>
            <div class="card-enter" style="animation-delay: 40ms;">
              <a class="play-tool-card" href="/play/ranking">
                <div class="play-tool-card__content">
                  <span class="play-tool-card__icon">🏆</span>
                  <div class="play-tool-card__text">
                    <p class="play-tool-card__title">랭킹</p>
                    <p class="play-tool-card__description">월간 회원 랭킹</p>
                  </div>
                </div>
              </a>
            </div>
            <div class="card-enter" style="animation-delay: 80ms;">
              <a class="play-tool-card" href="/play/rbti">
                <div class="play-tool-card__content">
                  <span class="play-tool-card__icon">🧠</span>
                  <div class="play-tool-card__text">
                    <p class="play-tool-card__title">RBTI</p>
                    <p class="play-tool-card__description">유흥 MBTI</p>
                  </div>
                </div>
              </a>
            </div>
            <div class="card-enter" style="animation-delay: 120ms;">
              <a class="play-tool-card" href="/play/alcohol">
                <div class="play-tool-card__content">
                  <span class="play-tool-card__icon">🍺</span>
                  <div class="play-tool-card__text">
                    <p class="play-tool-card__title">음주 측정기</p>
                    <p class="play-tool-card__description">BAC 자가진단</p>
                  </div>
                </div>
              </a>
            </div>
            <div class="card-enter" style="animation-delay: 160ms;">
              <a class="play-tool-card" href="/play/wiki">
                <div class="play-tool-card__content">
                  <span class="play-tool-card__icon">📚</span>
                  <div class="play-tool-card__text">
                    <p class="play-tool-card__title">룸빵위키</p>
                    <p class="play-tool-card__description">화류용어 사전</p>
                  </div>
                </div>
              </a>
            </div>
          </div>
        </div>
      </div>
    </main>

    <script src="scripts/js/utils/constants.js"></script>
    <script src="scripts/js/utils/helpers.js"></script>
    <script src="scripts/js/utils/auth.js"></script>
    <script src="scripts/js/api/apiClient.js"></script>
    <script src="scripts/js/api/authAPI.js"></script>
    <script src="scripts/js/components/header.js"></script>
    <script src="scripts/js/components/footerNav.js"></script>`,
    styles: ["styles/common.css", "styles/layout.css", "styles/components.css", "styles/section-header.css", "styles/pages.css"],
    scripts: ["scripts/js/utils/constants.js", "scripts/js/utils/helpers.js", "scripts/js/utils/auth.js", "scripts/js/api/apiClient.js", "scripts/js/api/authAPI.js", "scripts/js/components/header.js", "scripts/js/components/footerNav.js"]
  },


  'wiki': {
    template: `<header class="header">
        <div class="header-container">
            <a href="index.html" class="logo"><h1>미드나잇 맨즈</h1></a>
            <nav class="nav" id="navigation"><div class="nav-guest" id="nav-guest"><a href="/login" class="btn btn-outline btn-sm">로그인</a><a href="/register" class="btn btn-outline btn-sm">회원가입</a></div><div class="nav-user hidden" id="nav-user"><span class="user-nickname" id="user-nickname"></span><a href="/admin" class="btn btn-secondary btn-sm hidden" id="admin-link">관리자</a><button class="btn btn-outline btn-sm" id="logout-btn">로그아웃</button></div></nav>
        </div>
    </header>
    <main class="main-content"><div class="container">
      <header class="community-section-header"><div class="community-header-left"><a href="/play" class="community-back-link icon-btn icon-btn-square" aria-label="PLAY로 이동"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m15 18-6-6 6-6"></path></svg></a><span class="community-board-name">룸빵위키</span></div></header>
      <div class="play-tool-content" aria-labelledby="wiki-title">
        <div class="wiki-panel__hero">
          <p class="wiki-panel__eyebrow">ROOMBBANG WIKI</p>
          <h2 id="wiki-title">🍾 화류계 유흥업소 용어사전</h2>
          <p>자주 쓰이는 업계 용어를 카테고리별로 정리했습니다.</p>
          <p>원하는 용어를 검색하거나 항목을 펼쳐 뜻을 확인해보세요.</p>
        </div>
        <section class="wiki-search" aria-label="용어사전 검색">
          <label class="wiki-search__label" for="wiki-search-input">용어 검색</label>
          <div class="wiki-search__field">
            <span class="wiki-search__icon" aria-hidden="true">🔎</span>
            <input id="wiki-search-input" class="wiki-search__input" type="search" placeholder="용어 또는 설명을 입력하세요" autocomplete="off">
            <button id="wiki-search-clear" class="wiki-search__clear hidden" type="button">초기화</button>
          </div>
          <p id="wiki-search-status" class="wiki-search__status" aria-live="polite"></p>
        </section>
        <div class="wiki-glossary" aria-label="화류계 유흥업소 용어 카테고리">
        <details class="wiki-glossary-category">
          <summary><span>💰 비용 · 정산</span><strong>12개</strong></summary>
          <dl class="wiki-glossary-list">
            <dt>TC (티씨)</dt>
            <dd>여성 종업원이 손님을 접대하고 받는 봉사료.</dd>
            <dt>룸티 (RT)</dt>
            <dd>룸 사용료. 주대 외 별도 부과되는 기본 이용요금.</dd>
            <dt>주대</dt>
            <dd>술값 및 기본 테이블 이용비.</dd>
            <dt>킵술</dt>
            <dd>마시고 남아 업소에 키핑(보관)해 둔 술. 다음 방문 때 맡겨 둔 술을 다시 요청해 마실 수 있습니다.</dd>
            <dt>반티</dt>
            <dd>TC의 절반 금액.</dd>
            <dt>외티</dt>
            <dd>외부 TC의 줄임말로, 가게가 아닌 외부에 나가는 비용을 TC로 정산해주는 개념.</dd>
            <dt>꽁</dt>
            <dd>손님을 받지 못하고 퇴근하는 것. ex)꽁쳤다</dd>
            <dt>꽁비 (WT)</dt>
            <dd>웨이터 또는 종사자에게 업소에서 지급하는 기본 보전금.</dd>
            <dt>찡(뽄찌)</dt>
            <dd>업주·실장·영업진이 가져가는 수수료.</dd>
            <dt>와리</dt>
            <dd>손님 유치 등에 대한 인센티브.</dd>
            <dt>싸인</dt>
            <dd>외상 결제.</dd>
            <dt>총 맞다</dt>
            <dd>부당하게 비싼 금액을 지불한 상태.</dd>
          </dl>
        </details>
        <details class="wiki-glossary-category">
          <summary><span>👩 종사자 관련</span><strong>9개</strong></summary>
          <dl class="wiki-glossary-list">
            <dt>지정 (고정)</dt>
            <dd>특정 업소에 소속되어 정기적으로 근무하는 종업원.</dd>
            <dt>보도</dt>
            <dd>콜을 받고 출동하는 프리랜서 종업원. 노도는 노래방 보도, 룸보도는 룸살롱 보도를 뜻합니다.</dd>
            <dt>깍두기</dt>
            <dd>분위기 조성을 위해 앉히는 보조 파트너.</dd>
            <dt>개구리</dt>
            <dd>업소를 자주 옮겨 다니는 종사자.</dd>
            <dt>선수</dt>
            <dd>호스트바 남성 종사자.</dd>
            <dt>에이스</dt>
            <dd>가장 인기 많은 종사자.</dd>
            <dt>마담</dt>
            <dd>종사자 관리 및 영업을 담당하는 관리자.</dd>
            <dt>새끼마담</dt>
            <dd>마담 아래에서 손님 관리 및 인력 관리를 하는 중간 관리자.</dd>
            <dt>뼈가씨</dt>
            <dd>‘뼈 속까지 아가씨’라는 말로, 누가 봐도 유흥업계에서 일하는 것이 느껴지는 아가씨를 지칭하는 말.</dd>
          </dl>
        </details>
        <details class="wiki-glossary-category">
          <summary><span>🍸 영업 · 운영</span><strong>15개</strong></summary>
          <dl class="wiki-glossary-list">
            <dt>초이스</dt>
            <dd>손님이 파트너를 선택하는 행위.</dd>
            <dt>초톡</dt>
            <dd>초이스톡의 줄임말. 규모가 큰 업소에서 영업 종사자들이 초이스 순서와 진행 상황을 공유해 원활하게 운영하기 위한 소통 방식 또는 규칙.</dd>
            <dt>룸초이스 (룸초)</dt>
            <dd>룸 안에서 진행하는 초이스.</dd>
            <dt>미러초이스 (미러초)</dt>
            <dd>거울을 통해 진행하는 초이스.</dd>
            <dt>재초</dt>
            <dd>한 번 더 초이스를 보는 것.</dd>
            <dt>지명</dt>
            <dd>특정 종업원을 고정으로 찾는 것.</dd>
            <dt>원초</dt>
            <dd>항상 첫 번째로 선택되는 인기 종사자.</dd>
            <dt>얼초</dt>
            <dd>이미 다른 방에 있는 종사자를 잠시 보여주는 초이스.</dd>
            <dt>떼초</dt>
            <dd>초이스 인원이 매우 많은 상황.</dd>
            <dt>더블 (따블)</dt>
            <dd>여러 테이블을 동시에 담당하는 것.</dd>
            <dt>장타</dt>
            <dd>술자리가 길어지는 것.</dd>
            <dt>캔슬 (캔)</dt>
            <dd>초이스 실패. 취소하는 행위</dd>
            <dt>밀방</dt>
            <dd>초이스 없이 파트너를 배정하는 방.</dd>
            <dt>올패</dt>
            <dd>초이스 후 아무도 선택하지 않는 것.</dd>
            <dt>오바이트</dt>
            <dd>초이스 전후 손님이 그냥 돌아가는 것.</dd>
          </dl>
        </details>
        <details class="wiki-glossary-category">
          <summary><span>👤 손님 관련</span><strong>11개</strong></summary>
          <dl class="wiki-glossary-list">
            <dt>빠꼼이</dt>
            <dd>업소 사정을 잘 아는 단골 손님.</dd>
            <dt>땁(방)</dt>
            <dd>손님 1명과 파트너 1명으로 구성된 단독 룸. 단독방에서 단방, 땁방, 땁으로 변형된 은어로 봅니다.</dd>
            <dt>진상</dt>
            <dd>업소 또는 종업원에게 피해를 주는 손님.</dd>
            <dt>술진상</dt>
            <dd>술을 강요 하는 손님.</dd>
            <dt>손진상</dt>
            <dd>과도한 신체접촉을 하는 손님.</dd>
            <dt>말진상</dt>
            <dd>폭언·무례한 행동을 하는 손님.</dd>
            <dt>로진</dt>
            <dd>종업원이 자신을 진심으로 좋아한다고 착각하는 손님.</dd>
            <dt>업블</dt>
            <dd>업소 블랙리스트 등록.</dd>
            <dt>도시락</dt>
            <dd>여성을 직접 데리고 업소에 방문하는 손님.</dd>
            <dt>의리초이스</dt>
            <dd>친분 때문에 선택하는 초이스.</dd>
            <dt>NF (뉴페이스)</dt>
            <dd>‘New Face’의 약자로, 깨끗한(?) 뉴페이스만 찾아다니는 손님을 저격한 표현.</dd>
          </dl>
        </details>
        <details class="wiki-glossary-category">
          <summary><span>⭐ 외모 관련</span><strong>9개</strong></summary>
          <dl class="wiki-glossary-list">
            <dt>사이즈 / 와꾸</dt>
            <dd>외모 및 몸매 평가.</dd>
            <dt>민삘</dt>
            <dd>자연미인 느낌.</dd>
            <dt>성미</dt>
            <dd>성형미인.</dd>
            <dt>룸삘</dt>
            <dd>화류업 종사자 느낌이 강한 외모.</dd>
            <dt>수질 / 물</dt>
            <dd>업소 전체 종사자 수준.</dd>
            <dt>상띠</dt>
            <dd>최상급 외모.</dd>
            <dt>중띠</dt>
            <dd>평균 수준 외모.</dd>
            <dt>하띠</dt>
            <dd>최하위 외모.</dd>
            <dt>아까노끼</dt>
            <dd>성형·피부관리·다이어트 등을 통한 외모 업그레이드.</dd>
          </dl>
        </details>
        <details class="wiki-glossary-category">
          <summary><span>💼 직책 · 조직</span><strong>6개</strong></summary>
          <dl class="wiki-glossary-list">
            <dt>언니 / 삼촌</dt>
            <dd>업소 관리자 또는 운영자.</dd>
            <dt>실장</dt>
            <dd>영업 및 관리 담당.</dd>
            <dt>애비</dt>
            <dd>담당 영업진.</dd>
            <dt>영업진 (박스)</dt>
            <dd>업소 운영 및 영업 담당자.</dd>
            <dt>삐끼</dt>
            <dd>외부에서 손님을 유치하는 사람.</dd>
            <dt>조판</dt>
            <dd>하이업소 운영상황을 총괄하는 컨트롤타워.</dd>
          </dl>
        </details>
        <details class="wiki-glossary-category">
          <summary><span>💸 대출 · 선불</span><strong>6개</strong></summary>
          <dl class="wiki-glossary-list">
            <dt>마이킹</dt>
            <dd>업소 선불금.</dd>
            <dt>마이킹 사고</dt>
            <dd>선불금을 받고 잠적하는 것.</dd>
            <dt>일수</dt>
            <dd>고금리 단기 대출.</dd>
            <dt>월변</dt>
            <dd>월 단위 고금리 대출.</dd>
            <dt>작대</dt>
            <dd>서류조작 대출.</dd>
            <dt>성형대출</dt>
            <dd>성형을 목적으로 받는 고금리 대출.</dd>
          </dl>
        </details>
        <details class="wiki-glossary-category">
          <summary><span>🎭 업소 유형</span><strong>13개</strong></summary>
          <dl class="wiki-glossary-list">
            <dt>룸빵</dt>
            <dd>룸살롱처럼 독립된 방에서 술자리를 갖는 업소나 그 문화를 통칭하는 화류계 은어.</dd>
            <dt>가라오케·퍼블릭</dt>
            <dd>노래·술 중심 업소.</dd>
            <dt>셔츠룸</dt>
            <dd>셔츠 환복시스템 업소</dd>
            <dt>하드코어</dt>
            <dd>수위 높은 스킨십이 가능한 업소.</dd>
            <dt>오피</dt>
            <dd>오피스텔 기반 업소.</dd>
            <dt>힐링</dt>
            <dd>마사지를 표현하는 용어.</dd>
            <dt>브압</dt>
            <dd>‘VIP’의 줄임말로, VIP를 대상으로 하는 서비스를 뜻합니다. 쉽게 말해 가격대가 높은 마사지입니다.</dd>
            <dt>하퍼·하이퍼블릭</dt>
            <dd>일반 퍼블릭 등급의 상위업소.</dd>
            <dt>쩜오</dt>
            <dd>텐프로 아래 등급의 하이업소.</dd>
            <dt>텐프로</dt>
            <dd>최상급 하이업소.</dd>
            <dt>일프로</dt>
            <dd>텐프로 이상급으로 분류되는 초고가 업소.</dd>
            <dt>짭텐</dt>
            <dd>텐프로를 표방하는 업소.</dd>
            <dt>짭쩜</dt>
            <dd>정통 쩜오가 아닌 유사 쩜오 업소.</dd>
          </dl>
        </details>
        <details class="wiki-glossary-category">
          <summary><span>🗣️ 기타 자주 쓰는 용어</span><strong>16개</strong></summary>
          <dl class="wiki-glossary-list">
            <dt>작업</dt>
            <dd>이성에게 접근하여 금전적 이득을 얻으려는 행위.</dd>
            <dt>공사</dt>
            <dd>손님에게 경제적 지원을 받기 위해 접근하는 행위.</dd>
            <dt>역공사</dt>
            <dd>손님이 종사자를 역으로 이용하는 행위.</dd>
            <dt>슈킹</dt>
            <dd>돈·차·시계 등을 받아내는 행위.</dd>
            <dt>스킨십 (피아노)</dt>
            <dd>손님과 종업원 간 신체 접촉.</dd>
            <dt>스펙</dt>
            <dd>키·몸무게 등 신체조건.</dd>
            <dt>기마이</dt>
            <dd>돈을 아끼지 않고 시원하게 쓰거나 베푸는 씀씀이를 뜻하는 말.</dd>
            <dt>셋팅</dt>
            <dd>테이블 준비 또는 헤어·메이크업·의상 준비.</dd>
            <dt>사대</dt>
            <dd>화류계에서 “사대가 맞는다”는 표현은 궁합이 잘 맞는다, 호흡이 잘 맞는다, 케미가 좋다는 뜻으로 많이 쓰입니다. 종사자나 손님이 “이 가게와 사대가 맞다”처럼 사용합니다.</dd>
            <dt>엔트리</dt>
            <dd>당일 출근한 종사자 구성.</dd>
            <dt>체크</dt>
            <dd>테이블 종료 시간.</dd>
            <dt>점프</dt>
            <dd>다른 업소로 이동 근무.</dd>
            <dt>탈화류</dt>
            <dd>업계를 떠나는 것.</dd>
            <dt>강남의밤</dt>
            <dd>2026년에 개설된, 강남을 중심으로 화류계 소식과 이슈를 다루는 텔레그램 채널.</dd>
            <dt>화밍</dt>
            <dd>‘화류계 커밍아웃’의 줄임말. ‘강남주’, ‘드럼통’, ‘강남의밤’ 같은 SNS의 유명 인플루언서들이 자신이 브압이나 화류계 출신이었다고 밝히는 ‘화밍’을 하면서 큰 논란이 되기도 함.</dd>
            <dt>배팅 / 베팅</dt>
            <dd>특정 아가씨에게 조건이나 목표를 제시하고, 그 조건의 성립 여부에 돈·명품·선물 등 금전적 가치가 있는 것을 거는 행위.</dd>
          </dl>
        </details>
        </div>
        <section class="wiki-question-board" aria-labelledby="wiki-question-title">
          <div class="wiki-question-board__header">
            <div>
              <h3 id="wiki-question-title">궁금한 용어 질문하기</h3>
              <p>뜻이 궁금한 용어를 남겨주시면 관리자가 확인해드립니다.</p>
              <p>위키에 추가된 뒤 질문은 7일 뒤 삭제됩니다.</p>
            </div>
          </div>
          <form id="wiki-question-form" class="wiki-question-form">
            <label for="wiki-question-term">궁금한 용어</label>
            <input id="wiki-question-term" name="term" type="text" maxlength="80" placeholder="예: 초성/별칭/줄임말" required>
            <label for="wiki-question-content">질문 내용</label>
            <textarea id="wiki-question-content" name="content" rows="3" maxlength="500" placeholder="어떤 상황에서 쓰는 말인지 함께 적어주세요." required></textarea>
            <button class="btn btn-primary" type="submit">질문 등록</button>
            <p id="wiki-question-form-status" class="wiki-search__status" aria-live="polite"></p>
          </form>
          <div id="wiki-question-list" class="wiki-question-list" aria-live="polite"></div>
        </section>
      </div>
    </div></main>
    <script src="scripts/js/utils/constants.js"></script><script src="scripts/js/utils/helpers.js"></script><script src="scripts/js/utils/auth.js"></script><script src="scripts/js/api/apiClient.js"></script><script src="scripts/js/api/authAPI.js"></script><script src="scripts/js/components/header.js"></script><script src="scripts/js/pages/wiki.js"></script><script src="scripts/js/components/footerNav.js"></script>`,
    styles: ["styles/common.css", "styles/layout.css", "styles/components.css", "styles/section-header.css", "styles/pages.css"],
    scripts: ["scripts/js/utils/constants.js", "scripts/js/utils/helpers.js", "scripts/js/utils/auth.js", "scripts/js/api/apiClient.js", "scripts/js/api/authAPI.js", "scripts/js/components/header.js", "scripts/js/pages/wiki.js", "scripts/js/components/footerNav.js"]
  },

  'ranking': {
    template: `<header class="header">
        <div class="header-container">
            <a href="index.html" class="logo"><h1>미드나잇 맨즈</h1></a>
            <nav class="nav" id="navigation"><div class="nav-guest" id="nav-guest"><a href="/login" class="btn btn-outline btn-sm">로그인</a><a href="/register" class="btn btn-outline btn-sm">회원가입</a></div><div class="nav-user hidden" id="nav-user"><span class="user-nickname" id="user-nickname"></span><a href="/admin" class="btn btn-secondary btn-sm hidden" id="admin-link">관리자</a><button class="btn btn-outline btn-sm" id="logout-btn">로그아웃</button></div></nav>
        </div>
    </header>
    <main class="main-content"><div class="container">
      <header class="community-section-header"><div class="community-header-left"><a href="/play" class="community-back-link icon-btn icon-btn-square" aria-label="PLAY로 이동"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m15 18-6-6 6-6"></path></svg></a><span class="community-board-name">월간 랭킹</span></div></header>
      <div class="play-tool-content">
        <section class="ranking-hero card-enter"><p class="ranking-hero__eyebrow" id="ranking-period-label">🏆 이번 달 랭킹 🏆</p><h2>월간 활동 TOP 5</h2></section>
        <div class="loading" id="ranking-loading"><div class="spinner"></div><p>랭킹을 불러오는 중...</p></div>
        <div class="error-banner hidden" id="ranking-error"><p id="ranking-error-message"></p><button class="btn btn-sm btn-primary" id="ranking-retry-btn">다시 시도</button></div>
        <div class="ranking-grid hidden" id="ranking-content">
          <section class="ranking-card"><h3>포인트 획득량</h3><p class="ranking-card__description">이번 달 획득 포인트 합계</p><ol class="ranking-list" id="ranking-points"></ol></section>
          <section class="ranking-card"><h3>출석률</h3><p class="ranking-card__description">출석게시판 작성기준</p><ol class="ranking-list" id="ranking-attendance"></ol></section>
          <section class="ranking-card"><h3>추천받은 수</h3><p class="ranking-card__description">게시글 추천 받은 수</p><ol class="ranking-list" id="ranking-likes"></ol></section>
        </div>
      </div>
    </div></main>
    <script src="scripts/js/utils/constants.js"></script><script src="scripts/js/utils/helpers.js"></script><script src="scripts/js/utils/auth.js"></script><script src="scripts/js/api/apiClient.js"></script><script src="scripts/js/api/authAPI.js"></script><script src="scripts/js/components/header.js"></script><script src="scripts/js/pages/ranking.js"></script><script src="scripts/js/components/footerNav.js"></script>`,
    styles: ["styles/common.css", "styles/layout.css", "styles/components.css", "styles/section-header.css", "styles/pages.css"],
    scripts: ["scripts/js/utils/constants.js", "scripts/js/utils/helpers.js", "scripts/js/utils/auth.js", "scripts/js/api/apiClient.js", "scripts/js/api/authAPI.js", "scripts/js/components/header.js", "scripts/js/pages/ranking.js", "scripts/js/components/footerNav.js"]
  },
  'alcohol': {
    template: `<header class="header">
        <div class="header-container">
            <a href="index.html" class="logo"><h1>미드나잇 맨즈</h1></a>
            <nav class="nav" id="navigation">
                <div class="nav-guest" id="nav-guest">
                    <a href="/login" class="btn btn-outline btn-sm">로그인</a>
                    <a href="/register" class="btn btn-outline btn-sm">회원가입</a>
                </div>
                <div class="nav-user hidden" id="nav-user">
                    <span class="user-nickname" id="user-nickname"></span>
                    <a href="/admin" class="btn btn-secondary btn-sm hidden" id="admin-link">관리자</a>
                    <button class="btn btn-outline btn-sm" id="logout-btn">로그아웃</button>
                </div>
            </nav>
        </div>
    </header>

    <main class="main-content">
      <div class="container">
        <header class="community-section-header">
          <div class="community-header-left">
            <a href="/play" class="community-back-link icon-btn icon-btn-square" aria-label="PLAY로 이동"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m15 18-6-6 6-6"></path></svg></a>
            <span class="community-board-name">음주 측정기</span>
          </div>
        </header>
        <div class="play-tool-content"><section class="alcohol-calculator card-enter">
          <div style="padding: 22px;">
            <h2 class="alcohol-title">🍺 음주 측정기</h2>
            <p class="alcohol-description">음주량과 시간을 입력하면 예상 혈중알코올농도(BAC)를 계산합니다.</p>

            <div class="alcohol-grid alcohol-grid--top">
                <label class="alcohol-field">
                <span>성별</span>
                <input id="alcohol-gender" type="hidden" value="0.68" />
                <div class="alcohol-gender-buttons" id="alcohol-gender-buttons">
                    <button type="button" class="alcohol-gender-btn alcohol-gender-btn--active" data-gender-value="0.68">남성</button>
                    <button type="button" class="alcohol-gender-btn" data-gender-value="0.55">여성</button>
                </div>
                </label>
                <label class="alcohol-field">
                <span>체중</span>
                <div class="alcohol-input-wrap">
                  <input id="alcohol-weight" class="alcohol-input" type="number" min="30" max="200" placeholder="70" />
                  <span class="alcohol-input-unit">kg</span>
                </div>
                </label>
            </div>

            <label class="alcohol-field">
              <span>음주량</span>
              <div class="alcohol-drink-list">
                <div class="alcohol-drink-row"><span>소주 (1잔 50ml)</span><input id="alcohol-soju" type="hidden" value="0" /><div class="alcohol-stepper" data-stepper-target="alcohol-soju"><button type="button" class="alcohol-stepper-btn" data-step="-1">−</button><span data-stepper-display>0</span><button type="button" class="alcohol-stepper-btn" data-step="1">+</button></div></div>
                <div class="alcohol-drink-row"><span>맥주 (1잔 500ml)</span><input id="alcohol-beer" type="hidden" value="0" /><div class="alcohol-stepper" data-stepper-target="alcohol-beer"><button type="button" class="alcohol-stepper-btn" data-step="-1">−</button><span data-stepper-display>0</span><button type="button" class="alcohol-stepper-btn" data-step="1">+</button></div></div>
                <div class="alcohol-drink-row"><span>와인 (1잔 150ml)</span><input id="alcohol-wine" type="hidden" value="0" /><div class="alcohol-stepper" data-stepper-target="alcohol-wine"><button type="button" class="alcohol-stepper-btn" data-step="-1">−</button><span data-stepper-display>0</span><button type="button" class="alcohol-stepper-btn" data-step="1">+</button></div></div>
                <div class="alcohol-drink-row"><span>양주 (1잔 30ml)</span><input id="alcohol-whiskey" type="hidden" value="0" /><div class="alcohol-stepper" data-stepper-target="alcohol-whiskey"><button type="button" class="alcohol-stepper-btn" data-step="-1">−</button><span data-stepper-display>0</span><button type="button" class="alcohol-stepper-btn" data-step="1">+</button></div></div>
                <div class="alcohol-drink-row"><span>막걸리 (1사발 300ml)</span><input id="alcohol-makgeolli" type="hidden" value="0" /><div class="alcohol-stepper" data-stepper-target="alcohol-makgeolli"><button type="button" class="alcohol-stepper-btn" data-step="-1">−</button><span data-stepper-display>0</span><button type="button" class="alcohol-stepper-btn" data-step="1">+</button></div></div>
              </div>
            </label>

            <label class="alcohol-field">
                <span>음주 후 경과 시간</span>
                <div class="alcohol-input-wrap">
                  <input id="alcohol-hours" class="alcohol-input" type="number" min="0" step="1" placeholder="0" value="0" />
                  <span class="alcohol-input-unit">시간</span>
                </div>
            </label></div>

            <div class="alcohol-actions">
                <button id="alcohol-reset" class="alcohol-gender-btn" type="button">초기화</button>
            </div>

            <div id="alcohol-result" class="alcohol-result" aria-live="polite">값을 입력하고 계산해보세요.</div>
        </section>

        <section class="alcohol-info">
            <div>
              <h2 class="text-xl font-semibold text-gray-900 mb-4">음주 운전 처벌 기준</h2>
              <p class="text-gray-600 leading-relaxed">2019년 6월 25일부터 시행된 <strong>윤창호법</strong>(도로교통법 개정)으로 음주운전 처벌 기준이 대폭 강화되었습니다. 기존 0.05%였던 면허정지 기준이 0.03%로 낮아졌습니다.</p>
              <ul class="text-gray-600 space-y-2 mt-3">
                <div><strong>혈중알코올농도 0.03% 이상 ~ 0.08% 미만:</strong> 1년 이하 징역 또는 500만원 이하 벌금, 면허정지 (100일)</div>
                <div><strong>혈중알코올농도 0.08% 이상 ~ 0.2% 미만:</strong> 1~2년 이하 징역 또는 500~1,000만원 이하 벌금, 면허취소</div>
                <div><strong>혈중알코올농도 0.2% 이상:</strong> 2~5년 이하 징역 또는 1,000~2,000만원 이하 벌금, 면허취소</div>
                <div><strong>음주운전 2회 이상 적발:</strong> 2~5년 이하 징역 또는 1,000~2,000만원 이하 벌금</div>
                <div><strong>음주 사고 사망:</strong> 무기 또는 3년 이상 징역 (위험운전치사)</div>
              </ul>
              <p class="text-gray-600 leading-relaxed mt-3 text-sm">음주 측정 거부 시에도 1~5년 이하 징역 또는 500~2,000만원 이하 벌금이 부과됩니다. 절대로 음주 후에는 운전하지 마세요.</p>
            </div>
            <div>
              <h2 class="text-xl font-semibold text-gray-900 mb-4">혈중알코올농도(BAC)란?</h2>
              <p class="text-gray-600 leading-relaxed">혈중알코올농도(Blood Alcohol Concentration, BAC)는 혈액 100ml 중에 포함된 알코올의 양(g)을 백분율로 나타낸 수치입니다. BAC 0.03%는 혈액 100ml에 알코올 0.03g이 포함되어 있다는 뜻입니다.</p>
              <p class="text-gray-600 leading-relaxed mt-3">본 계산기는 <strong>Widmark 공식</strong>을 사용합니다. 이 공식은 스웨덴의 법의학자 Erik Widmark가 개발한 것으로, 섭취한 알코올의 양, 체중, 성별에 따른 체내 수분 비율, 경과 시간을 고려하여 BAC를 추정합니다.</p>
              <div class="bg-gray-50 rounded-lg p-4 mt-3">
                <p class="text-sm text-gray-700 font-mono">BAC(%) = (섭취 알코올량(g) / (체중(kg) x 성별계수)) - (0.015 x 경과시간)</p>
                <p class="text-sm text-gray-500 mt-2">성별계수: 남성 0.68, 여성 0.55 (체내 수분 비율 차이)</p>
              </div>
              <p class="text-gray-600 leading-relaxed mt-3 text-sm">이 공식은 추정치이며, 실제 BAC는 개인의 체질, 유전적 요인, 식사 여부, 간 기능 상태 등에 따라 달라질 수 있습니다.</p>
            </div>
            <div>
              <h2 class="text-xl font-semibold text-gray-900 mb-4">알코올 분해에 영향을 주는 요인</h2>
              <ul class="text-gray-600 space-y-2">
                <div><strong>체중:</strong> 체중이 많을수록 체내 수분량이 많아 같은 양의 알코올을 섭취해도 BAC가 낮게 나타납니다.</div>
                <div><strong>성별:</strong> 일반적으로 여성은 남성보다 체내 수분 비율이 낮아 같은 양을 마셔도 BAC가 더 높게 올라갑니다.</div>
                <div><strong>식사 여부:</strong> 빈속에 마시면 알코올 흡수가 빨라 BAC가 급격히 상승합니다. 식사 후 음주하면 흡수 속도가 느려집니다.</div>
                <div><strong>간 기능:</strong> 알코올의 90% 이상은 간에서 분해됩니다. 간 기능이 저하된 경우 분해 속도가 느려집니다.</div>
                <div><strong>음주 속도:</strong> 짧은 시간에 많이 마시면 간의 분해 능력을 초과하여 BAC가 급격히 상승합니다.</div>
                <div><strong>유전적 요인:</strong> 알코올 분해 효소(ADH, ALDH)의 활성도는 개인마다 다릅니다. 동양인의 약 40%는 ALDH2 유전자 변이로 알코올 분해가 느립니다.</div>
                <div><strong>나이:</strong> 나이가 들수록 체내 수분량이 줄고 간의 대사 기능이 저하되어 같은 양을 마셔도 더 취하기 쉽습니다.</div>
              </ul>
            </div>
            <div>
              <h2 class="text-xl font-semibold text-gray-900 mb-4">숙취 해소 팁</h2>
              <ul class="text-gray-600 space-y-2">
                <div><strong>수분 섭취:</strong> 알코올은 이뇨 작용을 해 탈수를 유발합니다. 음주 중과 음주 후에 충분한 물을 마셔주세요.</div>
                <div><strong>해장국/꿀물:</strong> 콩나물국, 북어국 등 해장국은 아세트알데히드 분해를 돕는 아스파라긴산이 풍부합니다. 꿀물의 과당은 알코올 대사를 촉진합니다.</div>
                <div><strong>충분한 수면:</strong> 수면 중 간이 알코올을 분해합니다. 가능하면 충분히 쉬어주세요.</div>
                <div><strong>가벼운 식사:</strong> 빈속보다는 소화가 잘 되는 음식을 섭취하면 위장 부담을 줄일 수 있습니다.</div>
                <div><strong>숙취해소제:</strong> 음주 전후에 복용하면 도움이 될 수 있지만, 과학적으로 확실히 검증된 제품은 제한적입니다.</div>
              </ul>
              <p class="text-gray-600 leading-relaxed mt-3 text-sm">가장 효과적인 숙취 예방법은 적당히 마시거나 마시지 않는 것입니다. 시간당 평균 0.015% 정도의 알코올이 분해되며, 이를 빠르게 하는 확실한 방법은 없습니다.</p>
            </div>
            <div>
              <h2 class="text-xl font-semibold text-gray-900 mb-4">자주 묻는 질문 (FAQ)</h2>
              <div class="space-y-4">
                <div>
                  <h3 class="text-base font-medium text-gray-800">소주 1병을 마시면 몇 시간 후에 운전할 수 있나요?</h3>
                  <p class="text-gray-600 leading-relaxed mt-1 mb-1">소주 1병(360ml, 약 7잔)을 마신 70kg 남성의 경우, 예상 BAC는 약 0.08~0.10%입니다. 시간당 약 0.015%씩 분해되므로 완전히 분해되기까지 약 6~7시간이 걸립니다. 다만 개인차가 크므로, 안전을 위해 최소 8시간 이상 기다리는 것을 권장합니다.</p>
                </div>
                <div>
                  <h3 class="text-base font-medium text-gray-800">대리운전 vs 택시, 어느 쪽이 비용이 적게 드나요?</h3>
                  <p class="text-gray-600 leading-relaxed mt-1 mb-1">대리운전은 보통 기본 1~1.5만원에 거리별 추가 요금이 붙어 서울 시내 기준 1.5~3만원 정도입니다. 택시는 기본 4,800원에 거리/시간 요금이 추가됩니다. 10km 이내라면 택시가 저렴하고, 장거리라면 대리운전이 유리할 수 있습니다. 어느 쪽이든 음주운전 벌금(500만원~)이나 사고 비용에 비하면 훨씬 저렴합니다.</p>
                </div>
                <div>
                  <h3 class="text-base font-medium text-gray-800">맥주와 소주를 섞어 마시면 더 빨리 취하나요?</h3>
                  <p class="text-gray-600 leading-relaxed mt-1 mb-1">과학적으로 섞어 마시는 것 자체가 BAC를 높이지는 않습니다. 다만 폭탄주 등으로 섞어 마시면 음주 속도가 빨라지고, 탄산(맥주)이 알코올 흡수를 촉진하여 실제로 더 빨리 취할 수 있습니다. 총 알코올 섭취량이 같다면 BAC도 비슷합니다.</p>
                </div>
                <div>
                  <h3 class="text-base font-medium text-gray-800">다음 날 아침에도 음주 단속에 걸릴 수 있나요?</h3>
                  <p class="text-gray-600 leading-relaxed mt-1 mb-1">네, 가능합니다. 이른바 "숙취 운전"으로, 전날 과음 후 다음 날 아침에도 혈중알코올농도가 0.03%를 넘을 수 있습니다. 소주 2병 이상 마셨다면 다음 날 오전까지도 기준치를 초과할 수 있으므로, 충분한 시간이 지난 후 운전하세요.</p>
                </div>
              </div>
            </div>
        </section>
      </div>
    </main>

    <script src="scripts/js/utils/constants.js"></script>
    <script src="scripts/js/utils/helpers.js"></script>
    <script src="scripts/js/utils/auth.js"></script>
    <script src="scripts/js/api/apiClient.js"></script>
    <script src="scripts/js/api/authAPI.js"></script>
    <script src="scripts/js/components/header.js"></script>
    <script src="scripts/js/pages/alcohol.js"></script>
    <script src="scripts/js/components/footerNav.js"></script>`,
    styles: ["styles/common.css", "styles/layout.css", "styles/components.css", "styles/section-header.css", "styles/pages.css", "styles/alcohol.css"],
    scripts: ["scripts/js/utils/constants.js", "scripts/js/utils/helpers.js", "scripts/js/utils/auth.js", "scripts/js/api/apiClient.js", "scripts/js/api/authAPI.js", "scripts/js/components/header.js", "scripts/js/pages/alcohol.js", "scripts/js/components/footerNav.js"]
  },

  'register': {
    template: `<header class="header">
        <div class="header-container">
            <a href="index.html" class="logo">
                <h1>미드나잇 맨즈</h1>
            </a>
            <nav class="nav" id="navigation">
                <div class="nav-guest" id="nav-guest">
                    <a href="login.html" class="btn btn-outline btn-sm">로그인</a>
                </div>
                <div class="nav-user hidden" id="nav-user">
                    <span class="user-nickname" id="user-nickname"></span>
                    <a href="admin.html" class="btn btn-secondary btn-sm hidden" id="admin-link">관리자</a>
                    <button class="btn btn-outline btn-sm" id="logout-btn">로그아웃</button>
                </div>
            </nav>
        </div>
    </header>

    <main class="main-content">
        <div class="container auth-container">
            <div class="community-section-header">
                <h1>회원가입</h1>
                <p>미드나잇 맨즈에 가입하여 다양한 사람들과 소통하세요</p>
            </div>

            <div class="card">
                <form id="register-form">
                    <div id="register-step-terms" class="legacy-terms-panel">
                        <div class="legacy-terms-section">
                            <p class="legacy-terms-title">[필수] 이용약관</p>
                            <div class="legacy-terms-scroll">
                                <h3>제1장 총칙</h3>
                                <p>본 약관은 미드나잇 맨즈가 제공하는 서비스 이용과 관련한 회사와 회원의 권리·의무 및 책임사항을 규정함을 목적으로 합니다.</p>
                                <p>회원가입 시 본 약관에 동의한 것으로 간주되며, 관련 법령 및 서비스 운영 정책에 따라 약관이 변경될 수 있습니다.</p>
                                <p>회사는 서비스 운영상 필요한 경우 공지사항을 통해 변경 내용을 안내하며, 회원은 변경된 약관에 동의하지 않을 경우 이용을 중단할 수 있습니다.</p>
                                <p>회원은 정확한 정보를 입력해야 하며, 타인의 정보를 도용하거나 허위 정보를 입력한 경우 서비스 이용이 제한될 수 있습니다.</p>
                                <p>회사는 안정적인 서비스 제공을 위해 최선을 다하며, 시스템 점검이나 불가항력적 사유에 따라 일시적으로 서비스가 중단될 수 있습니다.</p>
                            </div>
                            <label class="legacy-consent-item" for="termsConsent">
                                <input type="checkbox" id="termsConsent" name="termsConsent" required>
                                <span>[필수] 이용약관에 동의합니다.</span>
                            </label>
                        </div>

                        <div class="legacy-terms-section">
                            <p class="legacy-terms-title">[필수] 개인정보처리방침</p>
                            <div class="legacy-terms-scroll">
                                <p>회사는 회원의 개인정보를 중요하게 생각하며 관련 법령을 준수합니다.</p>
                                <p>수집된 개인정보는 회원관리, 서비스 제공, 본인확인, 고객 문의 대응 등의 목적에 한해 이용됩니다.</p>
                                <p>회원의 개인정보는 목적 달성 후 지체 없이 파기하며, 법령에 따라 보관이 필요한 경우 해당 기간 동안 안전하게 보관합니다.</p>
                                <p>개인정보 처리 방침이 변경되는 경우 서비스 내 공지사항을 통해 사전 안내합니다.</p>
                                <p>자세한 내용은 <a href="/board/terms" target="_blank" rel="noopener noreferrer">이용약관/정책 페이지</a>에서 확인할 수 있습니다.</p>
                            </div>
                            <label class="legacy-consent-item" for="privacyConsent">
                                <input type="checkbox" id="privacyConsent" name="privacyConsent">
                                <span>[필수] 개인정보처리방침에 동의합니다.</span>
                            </label>
                        </div>

                        <div class="legacy-terms-section">
                            <p class="legacy-terms-title">[선택] 마케팅 정보 수신 동의</p>
                            <div class="legacy-terms-scroll">
                                <p>이벤트, 혜택, 신규 서비스 안내 등 마케팅 정보를 문자(SMS)로 받아보실 수 있습니다.</p>
                                <p>본 동의는 선택사항이며, 동의하지 않아도 회원가입 및 서비스 이용이 가능합니다.</p>
                                <p>수신 동의 후에도 마이페이지 또는 수신 거부 안내를 통해 언제든지 변경할 수 있습니다.</p>
                            </div>
                            <label class="legacy-consent-item" for="marketingConsent">
                                <input type="checkbox" id="marketingConsent" name="marketingConsent">
                                <span>[선택] 마케팅 정보 수신에 동의합니다.</span>
                            </label>
                        </div>

                        <div class="legacy-terms-section">
                            <div class="error-message hidden" id="termsConsent-error">약관 및 정책 동의가 필요합니다.</div>
                            <button type="button" class="btn btn-secondary w-full" id="select-all-consent-btn">모두 동의</button>
                            <button type="button" class="btn btn-outline w-full" id="agree-terms-btn">본인(성인)인증하고 회원가입</button>
                        </div>
                    </div>

                    <div id="register-step-detail" class="hidden">
                        <div class="form-group">
                            <label for="loginId" class="form-label">아이디</label>
                            <input type="text" id="loginId" name="loginId" class="form-control" placeholder="아이디를 입력하세요" minlength="4" maxlength="20" pattern="[A-Za-z0-9]+" autocomplete="username" required>
                            <div class="error-message hidden" id="loginId-error"></div>
                            <small class="text-muted">4~20자의 영문 대소문자와 숫자만 입력해주세요</small>
                        </div>

                        <div class="form-group">
                            <label for="password" class="form-label">비밀번호</label>
                            <input type="password" id="password" name="password" class="form-control" placeholder="비밀번호를 입력하세요" required>
                            <div class="error-message hidden" id="password-error"></div>
                            <small class="text-muted">8자 이상, 영문/숫자를 포함하고 특수문자를 사용할 수 있습니다</small>
                        </div>

                        <div class="form-group">
                            <label for="confirmPassword" class="form-label">비밀번호 확인</label>
                            <input type="password" id="confirmPassword" name="confirmPassword" class="form-control" placeholder="비밀번호를 다시 입력하세요" required>
                            <div class="error-message hidden" id="confirmPassword-error"></div>
                        </div>

                        <div class="form-group">
                            <label class="form-label">이름</label>
                            <p class="form-control-static" id="name-display">본인인증 후 자동 입력됩니다.</p>
                            <input type="hidden" id="name" name="name" value="">
                        </div>

                        <div class="form-group">
                            <label for="nickname" class="form-label">닉네임</label>
                            <div class="grid grid-2 register-nickname-inline">
                                <input type="text" id="nickname" name="nickname" class="form-control" placeholder="사용할 닉네임을 입력하세요" minlength="2" maxlength="20" required>
                                <button type="button" class="btn btn-outline btn-sm" id="check-nickname-btn">중복 확인</button>
                            </div>
                            <small class="text-muted" id="nickname-status">닉네임 중복 확인이 필요합니다.</small>
                        </div>

                        <div class="form-group">
                            <label class="form-label">생년월일</label>
                            <p class="form-control-static" id="birthDate-display">본인인증 후 자동 입력됩니다.</p>
                            <input type="hidden" id="birthDate" name="birthDate" value="">
                        </div>

                        <div class="form-group">
                            <label class="form-label">연락처</label>
                            <p class="form-control-static" id="phone-display">본인인증 후 자동 입력됩니다.</p>
                            <input type="hidden" id="phone" name="phone" value="">
                            <div class="error-message hidden" id="phone-error"></div>
                        </div>

                        <div class="form-group">
                            <label class="register-consent-item" for="smsConsent">
                                <input type="checkbox" id="smsConsent" name="smsConsent" checked>
                                <span>SMS 수신 동의</span>
                            </label>
                        </div>

                        <input type="hidden" id="genderDigit" name="genderDigit" value="">
                        <input type="hidden" id="identityCi" name="identityCi" value="">
                        <input type="hidden" id="identityDi" name="identityDi" value="">
                        <input type="hidden" id="identityVerificationId" name="identityVerificationId" value="">
                        <input type="hidden" id="phoneVerified" name="phoneVerified" value="false">
                        <input type="hidden" id="identityVerified" name="identityVerified" value="false">
                        <input type="hidden" id="nicknameChecked" name="nicknameChecked" value="false">
                        <input type="hidden" id="nicknameAvailable" name="nicknameAvailable" value="false">

                        <button type="submit" class="btn btn-outline w-full" id="submit-btn">회원가입 완료</button>
                    </div>
                </form>

                <div class="text-center mt-3">
                    <p>이미 계정이 있으신가요? <a href="login.html">로그인</a></p>
                </div>
            </div>
        </div>

    </main>

    <script src="scripts/js/utils/constants.js"></script>
    <script src="scripts/js/utils/helpers.js"></script>
    <script src="scripts/js/utils/validation.js"></script>
    <script src="scripts/js/utils/auth.js"></script>
    <script src="scripts/js/api/apiClient.js"></script>
    <script src="scripts/js/api/authAPI.js"></script>
    <script src="scripts/js/pages/register.js"></script>
    <script src="scripts/js/components/footerNav.js"></script>`,
    styles: ["styles/common.css", "styles/layout.css", "styles/components.css", "styles/pages.css"],
    scripts: ["scripts/js/utils/constants.js", "scripts/js/libs/koProfanityFilter.js", "scripts/js/utils/helpers.js", "scripts/js/utils/validation.js", "scripts/js/utils/auth.js", "scripts/js/api/apiClient.js", "scripts/js/api/authAPI.js", "scripts/js/components/header.js", "scripts/js/pages/register.js", "scripts/js/components/footerNav.js"]
  },
  'terms-policy': {
    template: `<header class="header"><div class="header-container"><a href="/" class="logo"><h1>미드나잇 맨즈</h1></a><nav class="nav" id="navigation"><div class="nav-user"><span class="user-nickname" id="user-nickname"></span><a href="/admin" class="btn btn-secondary btn-sm hidden" id="admin-link">관리자</a><button class="btn btn-outline btn-sm" id="logout-btn">로그아웃</button></div></nav></div></header>
    <main class="main-content terms-policy-page"><div class="container customer-service-page mypage-linked-container"><header class="community-section-header"><div class="community-header-left"><a href="/my-page" class="community-back-link icon-btn icon-btn-square" aria-label="마이페이지로 이동"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m15 18-6-6 6-6"></path></svg></a><span class="community-board-name">약관 및 정책</span></div></header>
    <div class="mypage-linked-content"><section class="terms-policy-card" aria-labelledby="terms-title">
      <div class="terms-hero"><span class="terms-eyebrow">TERMS &amp; POLICIES</span><h2 id="terms-title">미드나잇 맨즈 이용약관</h2><p>회원 유형에 맞는 약관과 모든 회원에게 적용되는 공통 정책을 구분해 안내합니다.</p><div class="terms-meta"><span>시행일 2026. 07. 27.</span><span>최종 업데이트 2026. 12. 23.</span></div></div>
      <nav class="terms-quick-nav" aria-label="약관 바로가기"><a href="#common-terms"><strong>공통</strong><span>모든 회원</span></a><a href="#personal-terms"><strong>일반회원</strong><span>커뮤니티 이용</span></a><a href="#business-terms"><strong>기업회원</strong><span>광고·업체 운영</span></a><a href="#privacy-policy"><strong>개인정보</strong><span>수집·보호</span></a></nav>
      <aside class="terms-summary" aria-label="주요 내용 요약"><div><span class="terms-summary-icon" aria-hidden="true">✓</span><p><strong>가입 및 탈퇴</strong>회원은 언제든 탈퇴를 요청할 수 있습니다.</p></div><div><span class="terms-summary-icon" aria-hidden="true">↻</span><p><strong>스탬프 환불</strong>미사용 구매 건은 결제일부터 7일 이내 신청할 수 있습니다.</p></div><div><span class="terms-summary-icon" aria-hidden="true">!</span><p><strong>이용 제한</strong>법령·권리 침해 또는 운영 방해 시 콘텐츠와 계정이 제한될 수 있습니다.</p></div></aside>

      <section class="terms-group" id="common-terms"><div class="terms-group-heading"><span class="terms-group-number">01</span><div><span class="terms-scope-badge terms-scope-badge--common">공통 적용</span><h2>모든 회원 공통 약관</h2><p>일반회원과 기업회원 모두에게 적용됩니다.</p></div></div>
        <details class="terms-accordion" open><summary><span><b>제1조</b> 목적 및 약관의 적용</span><i aria-hidden="true"></i></summary><div class="terms-accordion-body"><p>본 약관은 MN컴퍼니(이하 “회사”)가 운영하는 미드나잇 맨즈 서비스(이하 “서비스”) 이용과 관련하여 회사와 회원의 권리·의무 및 책임사항을 정함을 목적으로 합니다.</p><p>회원 유형별 약관과 공통 약관이 충돌하는 경우에는 해당 회원 유형에 관한 별도 조항을 우선 적용합니다.</p></div></details>
        <details class="terms-accordion"><summary><span><b>제2조</b> 계정과 회원의 의무</span><i aria-hidden="true"></i></summary><div class="terms-accordion-body"><ul><li>회원은 정확한 정보로 가입하고 계정 공유, 도용 또는 명의 도용을 해서는 안 됩니다.</li><li>아이디와 비밀번호 등 계정 보안을 관리할 책임이 있으며 부정 사용을 발견하면 즉시 회사에 알려야 합니다.</li><li>관계 법령, 본 약관과 운영정책을 준수하고 타인의 권리를 침해하거나 서비스 운영을 방해해서는 안 됩니다.</li></ul></div></details>
        <details class="terms-accordion"><summary><span><b>제3조</b> 서비스 변경 및 이용 제한</span><i aria-hidden="true"></i></summary><div class="terms-accordion-body"><p>회사는 운영상 필요한 경우 기능을 추가·변경·중단할 수 있으며 원칙적으로 사전에 안내합니다. 긴급 장애, 보안 문제 등 불가피한 사유가 있으면 사후 안내할 수 있습니다.</p><p>법령 위반, 권리 침해, 스팸·사기, 반복적인 운영 방해가 확인되면 게시물 삭제, 기능 제한, 일시 또는 영구 이용 제한 등의 조치를 할 수 있습니다. 회사는 가능한 범위에서 사유와 이의제기 방법을 안내합니다.</p></div></details>
        <details class="terms-accordion"><summary><span><b>제4조</b> 탈퇴, 책임 및 분쟁 해결</span><i aria-hidden="true"></i></summary><div class="terms-accordion-body"><ul><li>회원은 언제든 회원 탈퇴를 요청할 수 있으며 회사는 관계 법령과 서비스 정책에 따라 처리합니다.</li><li>천재지변, 외부 연동 장애 등 합리적으로 통제하기 어려운 사유로 발생한 손해에 대해서는 회사의 책임이 제한될 수 있습니다. 회사의 고의 또는 중대한 과실이 있는 경우는 제외합니다.</li><li>분쟁 발생 시 상호 협의를 우선하며 해결되지 않는 경우 대한민국 법령과 관계 법령상 관할 법원에 따릅니다.</li></ul></div></details>
        <details class="terms-accordion"><summary><span><b>제5조</b> 약관의 변경</span><i aria-hidden="true"></i></summary><div class="terms-accordion-body"><p>회사는 관계 법령을 위반하지 않는 범위에서 약관을 변경할 수 있습니다. 변경 사유, 적용일과 주요 내용을 서비스 공지사항 등에 적용일 전에 안내하며, 회원에게 불리한 중요한 변경은 합리적인 기간을 두고 안내합니다.</p><p>회원은 변경 약관에 동의하지 않을 경우 서비스 이용을 중단하고 탈퇴할 수 있습니다.</p></div></details>
      </section>

      <section class="terms-group" id="personal-terms"><div class="terms-group-heading"><span class="terms-group-number">02</span><div><span class="terms-scope-badge terms-scope-badge--personal">일반회원 전용</span><h2>일반회원 이용약관</h2><p>커뮤니티 참여와 콘텐츠 이용에 적용됩니다.</p></div></div>
        <details class="terms-accordion"><summary><span><b>제1조</b> 커뮤니티 이용</span><i aria-hidden="true"></i></summary><div class="terms-accordion-body"><ul><li>회원은 게시글, 댓글 등 자신이 등록한 콘텐츠에 필요한 권리를 보유해야 합니다.</li><li>불법 정보, 혐오·차별·비방, 음란물, 사칭, 사기 유도, 저작권·초상권 침해 콘텐츠를 게시할 수 없습니다.</li><li>신고된 콘텐츠는 내부 기준에 따라 검토하며 필요한 경우 작성자에게 소명 자료를 요청할 수 있습니다.</li></ul></div></details>
        <details class="terms-accordion"><summary><span><b>제2조</b> 콘텐츠의 이용과 관리</span><i aria-hidden="true"></i></summary><div class="terms-accordion-body"><p>회원이 작성한 콘텐츠의 권리는 회원에게 있습니다. 회원은 서비스 운영·노출에 필요한 범위에서 회사가 콘텐츠를 저장, 복제, 표시할 수 있도록 허용합니다.</p><p>회원은 서비스를 통해 얻은 정보를 회사 또는 권리자의 사전 허락 없이 상업적으로 이용하거나 제3자에게 제공할 수 없습니다.</p></div></details>
        <details class="terms-accordion"><summary><span><b>제3조</b> 신고 및 제재</span><i aria-hidden="true"></i></summary><div class="terms-accordion-body"><p>회사는 위반의 내용과 반복 정도를 고려해 안내·경고, 콘텐츠 제한, 임시 이용 제한, 영구 이용 제한을 적용할 수 있습니다. 긴급한 권리 침해나 이용자 보호가 필요한 경우 사전 통지 없이 우선 조치할 수 있습니다.</p></div></details>
      </section>

      <section class="terms-group" id="business-terms"><div class="terms-group-heading"><span class="terms-group-number">03</span><div><span class="terms-scope-badge terms-scope-badge--business">기업회원 전용</span><h2>기업회원 이용약관</h2><p>사업자 인증, 업체정보, 광고와 유료서비스에 적용됩니다.</p></div></div>
        <details class="terms-accordion"><summary><span><b>제1조</b> 기업회원 등록과 정보 관리</span><i aria-hidden="true"></i></summary><div class="terms-accordion-body"><ul><li>기업회원은 사업자등록증, 영업 관련 증빙 등 회사가 요청하는 자료를 정확하게 제출해야 합니다.</li><li>상호, 대표자, 연락처, 영업 상태 등 등록 정보가 변경되면 지체 없이 수정하거나 회사에 알려야 합니다.</li><li>허위·도용 자료 제출, 휴·폐업 사실 미고지 또는 관련 법령상 필요한 자격 미비가 확인되면 기업회원 승인이나 업체 노출이 제한될 수 있습니다.</li></ul></div></details>
        <details class="terms-accordion"><summary><span><b>제2조</b> 업체정보와 광고 운영</span><i aria-hidden="true"></i></summary><div class="terms-accordion-body"><ul><li>광고 소재와 업체정보는 사실에 부합해야 하며 거짓·과장 표시, 제3자의 권리 침해 또는 불법 영업을 포함해서는 안 됩니다.</li><li>회사는 광고 규격, 노출 위치, 심사 기준을 운영정책에 따라 정할 수 있으며 위반 소재는 수정 요청, 노출 보류 또는 중단할 수 있습니다.</li><li>노출 순서와 효과는 이용 환경과 상품 조건에 따라 달라질 수 있으며 회사는 별도로 명시한 경우를 제외하고 특정 성과를 보장하지 않습니다.</li></ul></div></details>
        <details class="terms-accordion" id="stamp-purchase-refund-policy"><summary><span><b>제3조</b> 스탬프 구매·사용 및 환불</span><i aria-hidden="true"></i></summary><div class="terms-accordion-body"><h3>스탬프의 구분과 사용</h3><ul><li>스탬프는 광고와 관련 유료서비스에 사용하는 전자적 이용권으로, 유상 스탬프와 프로모션으로 지급된 보너스 스탬프로 구분합니다.</li><li>회사는 구매 전에 유상·보너스 수량, 공급가액, 부가가치세, 총 결제금액, 사용조건과 환불조건을 안내합니다.</li><li>스탬프는 유상 스탬프부터 사용된 후 보너스 스탬프가 사용됩니다.</li></ul><h3>청약철회와 환불</h3><ul><li>결제내용을 제공받은 날부터 7일 이내에 청약철회를 신청할 수 있습니다. 스탬프를 사용하지 않았다면 결제금액 전액을 기준으로 환불하며, 가상계좌 결제는 아래의 환불 비용을 공제합니다.</li><li>일부 사용한 경우 총 결제금액에 ‘잔여 유상 스탬프 ÷ 구매한 전체 유상 스탬프’를 곱해 잔여 유상분을 산정합니다.</li><li>환불 시 남은 보너스 스탬프는 회수하며 이미 사용한 보너스 상당액은 환불 가능 금액 내에서 공제할 수 있습니다. 추가 금액은 청구하지 않습니다.</li><li>표시·광고나 계약내용과 다르게 제공된 경우 관계 법령에서 정한 기간과 방법에 따라 청약철회할 수 있습니다.</li></ul><h3>환불 신청과 처리</h3><ul><li><a href="/ad-order-history">스탬프 결제 내역</a>에서 직접 신청하거나 <a href="/customer-service">1:1 고객센터</a>에 주문번호와 환불 사유를 제출해 신청할 수 있습니다.</li><li>가상계좌 결제는 결제사를 통한 취소가 불가능하여 회원이 입력한 계좌로 환불합니다. 신청하면 남은 스탬프를 먼저 회수하며, 신청이 거절되면 되돌려드립니다.</li><li>가상계좌 결제를 계좌이체로 환불할 때는 결제 시 발생한 가상계좌 수수료와 이체 비용으로 건당 500원을 공제합니다. 회사의 귀책사유로 환불하거나 관계 법령에서 공제를 제한하는 경우에는 공제하지 않습니다. 이 공제는 결제 전에 안내받은 주문에만 적용합니다.</li><li>가상계좌 결제는 입금과 정산 확인이 필요하여 결제 후 3일이 지나지 않으면 즉시 환불이 어렵습니다. 그 전에 신청한 환불금은 결제일부터 3일이 지난 뒤 순차적으로 보내드립니다.</li><li>회사는 환불 사유와 사용 여부를 확인한 날부터 3영업일 이내 원결제수단으로 취소 또는 환급 절차를 진행합니다. 가상계좌 결제는 확인한 날과 결제일부터 3일이 지난 날 중 늦은 날부터 계산합니다.</li><li>중복 결제는 정상 결제 1건을 제외한 중복분 전액을 환불합니다. 시스템 오류로 스탬프나 광고가 제공되지 않으면 정상 제공, 스탬프 복구 또는 미제공분 환불 중 합리적인 방법으로 조치합니다.</li></ul></div></details>
        <details class="terms-accordion"><summary><span><b>제4조</b> 광고 종료 및 기업회원 탈퇴</span><i aria-hidden="true"></i></summary><div class="terms-accordion-body"><ul><li>정상적으로 광고 노출이 시작된 뒤 해당 광고에 사용된 스탬프는 단순 변심으로 환불하거나 복구하지 않습니다.</li><li>탈퇴 시 보너스 스탬프는 소멸합니다. 유상 스탬프는 탈퇴 전에 사용하거나 환불을 신청해야 하며 회사는 탈퇴 전에 잔여 수량과 환불 가능 여부를 안내합니다.</li><li>환불 분쟁이나 진행 중인 거래가 있다면 해당 절차가 끝난 뒤 탈퇴를 처리할 수 있습니다.</li></ul></div></details>
      </section>

      <section class="terms-group" id="privacy-policy"><div class="terms-group-heading"><span class="terms-group-number">04</span><div><span class="terms-scope-badge terms-scope-badge--policy">별도 정책</span><h2>개인정보 및 운영정책</h2><p>회원 유형과 관계없이 함께 확인해 주세요.</p></div></div>
        <details class="terms-accordion"><summary><span><b>정책 1</b> 개인정보처리방침</span><i aria-hidden="true"></i></summary><div class="terms-accordion-body"><p>회사는 「개인정보 보호법」에 따라 서비스 제공에 필요한 범위에서 개인정보를 처리합니다.</p><div class="terms-data-grid"><div><strong>처리 목적</strong><span>가입의사 확인, 본인 인증, 계정 관리, 고객 문의, 부정 이용 방지, 공지 전달, 유료서비스 결제·취소·환불 처리</span></div><div><strong>일반회원 항목</strong><span>아이디, 비밀번호, 휴대폰 번호, 닉네임</span></div><div><strong>기업회원 추가 항목</strong><span>상호, 사업자등록번호, 대표자 및 담당자 정보, 사업자·영업 증빙</span></div><div><strong>유료 결제 항목</strong><span>휴대폰 번호, 구매 상품, 결제금액, 주문번호, 결제요청번호, 입금용 가상계좌, 결제·취소 상태와 일시</span></div><div><strong>환불 신청 항목</strong><span>환불 사유, 은행명, 계좌번호, 예금주. 계좌번호는 암호화해 보관하고 환불 처리가 끝나면 끝 4자리만 남기고 파기</span></div><div><strong>자동 수집 항목</strong><span>IP주소, 쿠키, 접속일시, 이용기록, 기기정보</span></div><div><strong>보유 기간</strong><span>회원 탈퇴 시까지. 법령상 보존이 필요한 정보는 해당 기간 별도 보관</span></div><div><strong>거래 기록 보존</strong><span>「전자상거래 등에서의 소비자보호에 관한 법률」에 따라 계약·청약철회 기록과 대금결제·재화 등의 공급 기록 5년, 소비자 불만·분쟁처리 기록 3년</span></div><div><strong>수정 로그</strong><span>일반 게시글·댓글 수정 로그 3개월, 신고 접수 건의 수정 로그 1년</span></div></div><p>회사는 동의 또는 법적 근거 없이 개인정보를 제3자에게 제공하지 않습니다. 처리 위탁 시 수탁자와 위탁업무를 공개하고 관리·감독합니다.</p><h3>개인정보 처리 위탁</h3><ul><li><strong>수탁자:</strong> (주)유디아이디 (페이앱)</li><li><strong>위탁업무:</strong> 스탬프 구매 대금의 결제, 결제 취소와 환불 처리</li><li><strong>전달 항목:</strong> 휴대폰 번호, 상품명, 결제금액, 주문번호</li><li><strong>보유 기간:</strong> 위탁업무 종료 시까지. 관계 법령에 따라 보존이 필요한 경우 해당 기간까지</li></ul><p>카드번호 등 결제수단 정보는 페이앱 결제창에서 직접 입력되며 회사는 이를 저장하지 않습니다. 환불 신청 시 입력한 계좌정보는 회사가 환불 처리에만 사용합니다.</p></div></details>
        <details class="terms-accordion"><summary><span><b>정책 2</b> 정보주체의 권리와 보호조치</span><i aria-hidden="true"></i></summary><div class="terms-accordion-body"><ul><li>정보주체는 개인정보의 열람, 정정, 삭제와 처리정지를 요구할 수 있습니다. 법령상 보관 의무가 있는 정보는 삭제가 제한될 수 있습니다.</li><li>회사는 접근권한 관리, 주요 정보 암호화, 접속기록 보호, 보안 프로그램 운영 등 안전성 확보조치를 시행합니다.</li><li>쿠키 저장은 브라우저 설정에서 거부할 수 있으며 일부 맞춤형 기능 이용이 제한될 수 있습니다.</li><li>개인정보 문의는 <a href="/customer-service">1:1 고객센터</a>, 침해 상담은 개인정보침해신고센터(118) 또는 개인정보분쟁조정위원회(1833-6972)를 이용할 수 있습니다.</li></ul></div></details>
        <details class="terms-accordion"><summary><span><b>정책 3</b> 커뮤니티 운영정책</span><i aria-hidden="true"></i></summary><div class="terms-accordion-body"><ul><li><strong>금지 콘텐츠:</strong> 불법 정보, 혐오·차별·비방, 음란물, 사칭, 사기 유도, 저작권·초상권 침해 게시물</li><li><strong>제재 절차:</strong> 안내·경고 → 콘텐츠 제한 또는 임시 이용 제한 → 영구 이용 제한</li><li><strong>신고 처리:</strong> 내부 기준에 따라 검토하고 필요한 경우 추가 소명 자료를 요청합니다.</li></ul></div></details>
      </section>
      <div class="terms-contact"><div><strong>약관에 대해 궁금한 점이 있나요?</strong><span>고객센터에서 문의를 남겨주시면 확인 후 답변해 드립니다.</span></div><a href="/customer-service" class="btn btn-primary">1:1 문의하기</a></div>
    </section></div></div></main>
    <script src="scripts/js/utils/constants.js"></script><script src="scripts/js/utils/helpers.js"></script><script src="scripts/js/utils/auth.js"></script><script src="scripts/js/api/apiClient.js"></script><script src="scripts/js/components/sectionHeader.js"></script><script src="scripts/js/components/footerNav.js"></script>`,
    styles: ["styles/common.css", "styles/layout.css", "styles/components.css", "styles/section-header.css", "styles/pages.css"],
    scripts: ["scripts/js/utils/constants.js", "scripts/js/utils/helpers.js", "scripts/js/utils/auth.js", "scripts/js/api/apiClient.js", "scripts/js/components/sectionHeader.js", "scripts/js/components/footerNav.js"]
  },
  'not-found': {
    template: `<main class="main-content not-found-page">
        <div class="container">
            <section class="not-found-card">
                <img src="/src/assets/image/404.png" alt="404 페이지" class="not-found-image">
                <h1>페이지를 찾을 수 없어요</h1>
                <p>요청하신 페이지가 삭제되었거나 주소가 변경되었을 수 있습니다.</p>
                <a href="/" class="btn btn-primary">홈으로 이동</a>
            </section>
        </div>
    </main>`,
    styles: ["styles/common.css", "styles/layout.css", "styles/components.css", "styles/pages.css"],
    scripts: []
  },
};

export { pageRegistry };

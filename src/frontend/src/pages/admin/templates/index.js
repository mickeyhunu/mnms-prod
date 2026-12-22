/**
 * 파일 역할: 관리자 페이지 메인 템플릿을 섹션/모달 조합으로 구성하는 파일.
 */
import { userEditPanelTemplate } from './sections.js';
import { adminModalTemplates } from './modals.js';

export const adminTemplate = `
<div id="admin-page-shell" class="hidden">
<header class="header">
        <div class="header-container">
            <a href="index.html" class="logo">
                <h1>미드나잇 맨즈</h1>
            </a>
            <nav class="nav" id="navigation">
                <div class="nav-user">
                    <span class="user-nickname" id="user-nickname">관리자</span>
                    <button class="btn btn-outline btn-sm" id="logout-btn">로그아웃</button>
                </div>
            </nav>
        </div>
    </header>

    <main class="main-content">
        <div class="container">
            <header class="community-section-header" style="padding: 12px;">
                <div class="community-header-left">
                    <button class="admin-sidebar-toggle admin-sidebar-toggle--header icon-btn icon-btn-square" id="admin-sidebar-toggle" type="button" aria-label="관리 메뉴 펼치기" aria-expanded="false" aria-controls="admin-tabs">
                        <svg class="admin-sidebar-toggle__icon" viewBox="0 0 24 24" aria-hidden="true"><path d="m15 18-6-6 6-6"></path></svg>
                    </button>
                    <span class="community-board-name">관리자 페이지</span>
                </div>
            </header>


            <div class="admin-workspace" id="admin-workspace">
                <aside class="admin-sidebar" id="admin-sidebar" aria-label="관리자 메뉴">
                    <div class="admin-sidebar-header">
                        <div class="admin-sidebar-title">
                            <span class="admin-sidebar-title__eyebrow">Admin</span>
                            <strong class="admin-sidebar-title__text">관리 메뉴</strong>
                        </div>
                    </div>
                    <nav class="admin-tabs" id="admin-tabs" aria-label="관리자 메뉴 목록">
                        <div class="admin-tab-group" role="group" aria-labelledby="admin-tab-group-dashboard-title">
                            <p class="admin-tab-group__title" id="admin-tab-group-dashboard-title">대시보드</p>
                            <button class="admin-tab active" data-tab="stats" title="통계 대시보드"><span class="admin-tab__label">통계 대시보드</span></button>
                        </div>
                        <div class="admin-tab-group" role="group" aria-labelledby="admin-tab-group-members-title">
                            <p class="admin-tab-group__title" id="admin-tab-group-members-title">회원 관리</p>
                            <button class="admin-tab" data-tab="users" title="일반 회원관리"><span class="admin-tab__label">일반 회원관리</span></button>
                            <button class="admin-tab" data-tab="business-users" title="기업 회원관리"><span class="admin-tab__label">기업 회원관리</span></button>
                            <button class="admin-tab" data-tab="business-applications" title="기업회원 신청/변경 검토"><span class="admin-tab__label">기업회원 신청/변경 검토</span><span class="admin-tab__badge hidden" id="business-applications-tab-badge">0</span></button>
                            <button class="admin-tab" data-tab="admins" title="관리자 관리"><span class="admin-tab__label">관리자 관리</span></button>
                        </div>
                        <div class="admin-tab-group" role="group" aria-labelledby="admin-tab-group-contents-title">
                            <p class="admin-tab-group__title" id="admin-tab-group-contents-title">콘텐츠 관리</p>
                            <button class="admin-tab" data-tab="posts" title="게시글 관리"><span class="admin-tab__label">게시글 관리</span></button>
                            <button class="admin-tab" data-tab="comments" title="댓글 관리"><span class="admin-tab__label">댓글 관리</span></button>
                            <button class="admin-tab" data-tab="support" title="공지/FAQ 관리"><span class="admin-tab__label">공지/FAQ 관리</span></button>
                            <button class="admin-tab" data-tab="posters" title="홈 포스터 관리"><span class="admin-tab__label">홈 포스터 관리</span></button>
                        </div>
                        <div class="admin-tab-group" role="group" aria-labelledby="admin-tab-group-ads-title">
                            <p class="admin-tab-group__title" id="admin-tab-group-ads-title">광고 관리</p>
                            <button class="admin-tab" data-tab="business-ads" title="업체광고관리"><span class="admin-tab__label">업체광고관리</span></button>
                            <button class="admin-tab" data-tab="banner-ads" title="배너광고관리"><span class="admin-tab__label">배너광고관리</span></button>
                            <button class="admin-tab" data-tab="stamp-payments" title="스탬프 결제관리"><span class="admin-tab__label">스탬프 결제관리</span><span class="admin-tab__badge hidden" id="stamp-payments-tab-badge">0</span></button>
                        </div>
                        <div class="admin-tab-group" role="group" aria-labelledby="admin-tab-group-live-title">
                            <p class="admin-tab-group__title" id="admin-tab-group-live-title">LIVE 관리</p>
                            <button class="admin-tab" data-tab="entries" title="엔트리 관리"><span class="admin-tab__label">엔트리 관리</span></button>
                            <button class="admin-tab" data-tab="attendance-comments" title="출근자 코멘트"><span class="admin-tab__label">출근자 코멘트</span><span class="admin-tab__badge hidden" id="attendance-comments-tab-badge">0</span></button>
                        </div>
                        <div class="admin-tab-group" role="group" aria-labelledby="admin-tab-group-support-title">
                            <p class="admin-tab-group__title" id="admin-tab-group-support-title">고객 지원</p>
                            <button class="admin-tab" data-tab="inquiries" title="1:1 문의 관리"><span class="admin-tab__label">1:1 문의 관리</span><span class="admin-tab__badge hidden" id="inquiries-tab-badge">0</span></button>
                        </div>
                    </nav>
                </aside>

                <div class="tab-content">
                <div id="stats-section" class="tab-pane active">
                    <div class="loading" id="stats-loading"><div class="spinner"></div><p>통계를 불러오는 중...</p></div>
                    <div class="error-banner hidden" id="stats-error"><p id="stats-error-message"></p><button class="btn btn-sm btn-primary" id="stats-retry-btn">다시 시도</button></div>
                    <div class="admin-table-container hidden admin-stats-content" id="stats-content">
                        <section class="admin-stats-summary" id="stats-summary-cards"></section>
                        <section class="admin-stats-grid">
                            <article class="admin-stats-panel">
                                <div class="admin-stats-panel__header">
                                    <div>
                                        <p class="admin-user-detail-eyebrow" id="stats-period-caption">최근 14일 추이</p>
                                        <h3 id="stats-period-title">방문/게시글/댓글/접속량</h3>
                                    </div>
                                    <select id="stats-period-select" class="form-control admin-list-toolbar__filter" aria-label="통계 기간 선택">
                                        <option value="daily">일별</option>
                                        <option value="weekly">주별</option>
                                        <option value="monthly">월별</option>
                                        <option value="yearly">연도별</option>
                                    </select>
                                </div>
                                <div class="admin-stats-chart" id="stats-chart"></div>
                            </article>
                            <article class="admin-stats-panel">
                                <div class="admin-stats-panel__header">
                                    <div>
                                        <p class="admin-user-detail-eyebrow">게시판 현황</p>
                                        <h3>게시판별 게시글 수</h3>
                                    </div>
                                </div>
                                <div class="admin-stats-board-list" id="stats-board-list"></div>
                            </article>
                        </section>
                        <section class="admin-stats-panel">
                            <div class="admin-stats-panel__header">
                                <div>
                                    <p class="admin-user-detail-eyebrow" id="stats-table-caption">일별 상세</p>
                                    <h3 id="stats-table-title">최근 14일 통계 테이블</h3>
                                </div>
                            </div>
                            <div class="admin-table-container">
                                <table class="admin-table">
                                    <thead><tr><th>날짜</th><th>지표 값</th></tr></thead>
                                    <tbody id="stats-daily-tbody"></tbody>
                                </table>
                            </div>
                        </section>
                    </div>
                </div>

                <div id="posts-section" class="tab-pane hidden">
                    <div class="loading" id="posts-loading"><div class="spinner"></div><p>게시글을 불러오는 중...</p></div>
                    <div class="error-banner hidden" id="posts-error"><p id="posts-error-message"></p><button class="btn btn-sm btn-primary" id="posts-retry-btn">다시 시도</button></div>
                    <div class="admin-list-toolbar">
                        <p class="admin-list-toolbar__meta">총 <strong id="posts-total">0</strong>건</p>
                        <div class="admin-list-toolbar__search-group">
                            <select id="posts-search-type" class="form-control admin-list-toolbar__filter" aria-label="게시글 관리 검색 구분">
                                <option value="post">게시글검색</option>
                                <option value="author">작성자검색</option>
                            </select>
                            <input type="search" id="posts-search-input" class="form-control admin-list-toolbar__search" placeholder="게시글 검색" aria-label="게시글 관리 검색어">
                        </div>
                    </div>
                    <div class="admin-table-container hidden" id="posts-content">
                        <table class="admin-table"><thead><tr><th>ID</th><th>제목</th><th>작성자</th><th>작성일</th><th>좋아요</th><th>댓글</th><th>관리</th></tr></thead><tbody id="posts-tbody"></tbody></table>
                    </div>
                    <div class="admin-pagination hidden" id="posts-pagination"></div>
                </div>

                <div id="comments-section" class="tab-pane hidden">
                    <div class="loading" id="comments-loading"><div class="spinner"></div><p>댓글을 불러오는 중...</p></div>
                    <div class="error-banner hidden" id="comments-error"><p id="comments-error-message"></p><button class="btn btn-sm btn-primary" id="comments-retry-btn">다시 시도</button></div>
                    <div class="admin-list-toolbar">
                        <p class="admin-list-toolbar__meta">총 <strong id="comments-total">0</strong>건</p>
                        <div class="admin-list-toolbar__search-group">
                            <select id="comments-search-type" class="form-control admin-list-toolbar__filter" aria-label="댓글 관리 검색 구분">
                                <option value="post">게시글검색</option>
                                <option value="author">작성자검색</option>
                            </select>
                            <input type="search" id="comments-search-input" class="form-control admin-list-toolbar__search" placeholder="게시글 검색" aria-label="댓글 관리 검색어">
                        </div>
                    </div>
                    <div class="admin-table-container hidden" id="comments-content">
                        <table class="admin-table"><thead><tr><th>ID</th><th>내용</th><th>게시글</th><th>작성자</th><th>작성일</th><th>관리</th></tr></thead><tbody id="comments-tbody"></tbody></table>
                    </div>
                    <div class="admin-pagination hidden" id="comments-pagination"></div>
                </div>

                <div id="attendance-comments-section" class="tab-pane hidden">
                    <div class="loading" id="attendance-comments-loading"><div class="spinner"></div><p>출근자 코멘트를 불러오는 중...</p></div>
                    <div class="error-banner hidden" id="attendance-comments-error"><p id="attendance-comments-error-message"></p><button class="btn btn-sm btn-primary" id="attendance-comments-retry-btn">다시 시도</button></div>
                    <div class="admin-list-toolbar"><p class="admin-list-toolbar__meta">총 <strong id="attendance-comments-total">0</strong>명</p><input type="search" id="attendance-comments-search-input" class="form-control admin-list-toolbar__search" placeholder="이름·작성자·내용 검색" aria-label="출근자 코멘트 검색"></div>
                    <div class="admin-table-container hidden" id="attendance-comments-content"><table class="admin-table admin-attendance-comments-table"><thead><tr><th>출근자</th><th>코멘트</th><th>최근 작성일</th><th>신고</th><th>확인</th></tr></thead><tbody id="attendance-comments-tbody"></tbody></table></div>
                    <div class="admin-pagination hidden" id="attendance-comments-pagination"></div>
                </div>

                <div id="users-section" class="tab-pane hidden">
                    ${userEditPanelTemplate}
                    <div class="loading" id="users-loading"><div class="spinner"></div><p>회원 정보를 불러오는 중...</p></div>
                    <div class="error-banner hidden" id="users-error"><p id="users-error-message"></p><button class="btn btn-sm btn-primary" id="users-retry-btn">다시 시도</button></div>
                    <div class="admin-list-toolbar">
                        <p class="admin-list-toolbar__meta">총 <strong id="users-total">0</strong>건</p>
                        <input type="search" id="users-search-input" class="form-control admin-list-toolbar__search" placeholder="일반 회원 검색" aria-label="일반 회원 검색">
                    </div>
                    <div class="admin-table-container hidden" id="users-content">
                        <table class="admin-table"><thead id="users-thead"><tr><th id="users-id-header" class="admin-sortable-th" data-user-column="first">ID</th><th id="users-login-id-header" class="admin-sortable-th" data-user-column="second">아이디</th><th>이름</th><th id="users-gender-header" class="admin-sortable-th" data-user-column="gender">성별</th><th>닉네임</th><th>연락처</th><th id="users-status-header" class="admin-sortable-th" data-user-column="status">계정상태</th><th id="users-balance-header" class="admin-sortable-th" data-user-column="balance">포인트</th><th id="users-created-header" class="admin-sortable-th" data-user-column="created">가입일</th><th>권한</th><th>회원구분</th><th>관리</th></tr></thead><tbody id="users-tbody"></tbody></table>
                    </div>
                    <div class="admin-pagination hidden" id="users-pagination"></div>
                </div>


                <div id="business-applications-section" class="tab-pane hidden">
                    <div class="loading" id="business-applications-loading"><div class="spinner"></div><p>기업회원 신청서를 불러오는 중...</p></div>
                    <div class="error-banner hidden" id="business-applications-error"><p id="business-applications-error-message"></p><button class="btn btn-sm btn-primary" id="business-applications-retry-btn">다시 시도</button></div>
                    <div class="admin-list-toolbar">
                        <p class="admin-list-toolbar__meta">총 <strong id="business-applications-total">0</strong>건</p>
                        <input type="search" id="business-applications-search-input" class="form-control admin-list-toolbar__search" placeholder="기업회원 신청/변경 검색" aria-label="기업회원 신청/변경 검색">
                    </div>
                    <div class="admin-table-container hidden" id="business-applications-content">
                        <table class="admin-table"><thead><tr><th>회원</th><th>사업자 상세정보</th><th>담당자</th><th>첨부 서류</th><th>신청 구분</th><th>검토 상태</th><th>변경 내역</th><th>신청/수정일</th><th>반려 이력</th><th>관리</th></tr></thead><tbody id="business-applications-tbody"></tbody></table>
                    </div>
                    <div class="admin-pagination hidden" id="business-applications-pagination"></div>
                </div>

                <div id="admins-section" class="tab-pane hidden">
                    <div class="loading" id="admins-loading"><div class="spinner"></div><p>관리자 목록을 불러오는 중...</p></div>
                    <div class="error-banner hidden" id="admins-error"><p id="admins-error-message"></p><button class="btn btn-sm btn-primary" id="admins-retry-btn">다시 시도</button></div>
                    <div class="admin-list-toolbar">
                        <p class="admin-list-toolbar__meta">총 <strong id="admins-total">0</strong>명</p>
                        <input type="search" id="admins-search-input" class="form-control admin-list-toolbar__search" placeholder="관리자 검색" aria-label="관리자 검색">
                    </div>
                    <div class="admin-table-container hidden" id="admins-content">
                        <table class="admin-table"><thead><tr><th>ID</th><th>로그인 아이디</th><th>닉네임</th><th>권한</th><th>가입일</th><th>관리</th></tr></thead><tbody id="admins-tbody"></tbody></table>
                    </div>
                    <div class="admin-pagination hidden" id="admins-pagination"></div>
                </div>

                <div id="entries-section" class="tab-pane hidden">
                    <div class="admin-entry-toolbar">
                        <div class="admin-entry-toolbar__group">
                            <label class="admin-entry-toolbar__label" for="entry-store-select">매장 선택</label>
                            <select id="entry-store-select" class="form-control"></select>
                        </div>
                        <button class="btn btn-outline btn-sm" id="entries-retry-btn" type="button">새로고침</button>
                    </div>
                    <section class="admin-entry-editor">
                        <div>
                            <p class="admin-user-detail-eyebrow">엔트리 항목 관리</p>
                            <h3 id="entry-editor-title">새 엔트리 추가</h3>
                            <p class="admin-user-detail-description">선택한 매장의 엔트리 이름을 추가하거나 수정할 수 있습니다.</p>
                        </div>
                        <div class="admin-entry-editor__form">
                            <input type="text" id="entry-name-input" class="form-control" maxlength="100" placeholder="엔트리 이름을 입력하세요">
                            <div class="admin-entry-editor__actions">
                                <button class="btn btn-secondary hidden" id="entry-cancel-btn" type="button">취소</button>
                                <button class="btn btn-primary" id="entry-save-btn" type="button">추가</button>
                            </div>
                        </div>
                        <p id="entry-form-help" class="help-text admin-user-save-result" role="status"></p>
                    </section>
                    <div class="loading" id="entries-loading"><div class="spinner"></div><p>엔트리 목록을 불러오는 중...</p></div>
                    <div class="error-banner hidden" id="entries-error"><p id="entries-error-message"></p><button class="btn btn-sm btn-primary" id="entries-retry-btn-secondary">다시 시도</button></div>
                    <div class="admin-list-toolbar">
                        <p class="admin-list-toolbar__meta">총 <strong id="entries-total">0</strong>건</p>
                        <input type="search" id="entries-search-input" class="form-control admin-list-toolbar__search" placeholder="엔트리 검색" aria-label="엔트리 검색">
                    </div>
                    <div class="admin-table-container hidden" id="entries-content">
                        <table class="admin-table"><thead><tr><th>이름</th><th>언급수</th><th>가산점</th><th>등록일</th><th>관리</th></tr></thead><tbody id="entries-tbody"></tbody></table>
                    </div>
                    <div class="admin-pagination hidden" id="entries-pagination"></div>
                </div>

                <div id="posters-section" class="tab-pane hidden">
                    <section class="admin-entry-editor">
                        <div><p class="admin-user-detail-eyebrow">홈 팝업 관리</p><h3 id="posters-editor-title">새 포스터 등록</h3><p class="admin-user-detail-description">첨부 이미지만 홈 팝업에 표시되며, 노출 여부와 순서를 지정할 수 있습니다.</p></div>
                        <div class="admin-user-form-grid admin-poster-form">
                            <div class="form-group"><label class="form-label" for="posters-form-title">관리용 이름</label><input id="posters-form-title" class="form-control" maxlength="255" placeholder="포스터 이름"></div>
                            <div class="form-group"><label class="form-label" for="posters-form-display-order">노출 순서</label><input id="posters-form-display-order" class="form-control" type="number" value="0"><small class="help-text">숫자가 작을수록 먼저 표시됩니다.</small></div>
                            <div class="form-group"><label class="form-label" for="posters-form-is-active">노출 여부</label><select id="posters-form-is-active" class="form-control"><option value="true">노출</option><option value="false">비노출</option></select></div>
                            <div class="form-group"><label class="form-label" for="posters-form-target-url">클릭 이동 URL</label><input id="posters-form-target-url" class="form-control" type="url" maxlength="2048" placeholder="https://example.com"><small class="help-text">입력하지 않으면 포스터를 클릭해도 이동하지 않습니다.</small></div>
                            <div class="form-group"><label class="form-label" for="posters-form-image-file">포스터 이미지</label><input id="posters-form-image-file" class="form-control" type="file" accept="image/*"><input id="posters-form-image-url" type="hidden"><small id="posters-form-image-help" class="help-text">포스터를 저장할 때 이미지가 함께 업로드됩니다.</small></div>
                        </div>
                        <div class="admin-entry-editor__actions"><button id="posters-cancel-btn" class="btn btn-secondary hidden" type="button">취소</button><button id="posters-save-btn" class="btn btn-primary" type="button">포스터 등록</button></div>
                        <p id="posters-form-help" class="help-text" role="status"></p>
                    </section>
                    <div class="loading" id="posters-loading"><div class="spinner"></div><p>포스터 목록을 불러오는 중...</p></div>
                    <div class="error-banner hidden" id="posters-error"><p id="posters-error-message"></p><button class="btn btn-sm btn-primary" id="posters-retry-btn">다시 시도</button></div>
                    <div class="admin-table-container hidden" id="posters-content"><table class="admin-table"><thead><tr><th>순서</th><th>미리보기</th><th>이름</th><th>노출 상태</th><th>수정일</th><th>관리</th></tr></thead><tbody id="posters-tbody"></tbody></table></div>
                </div>

                <div id="business-ads-section" class="tab-pane hidden">
                    <section class="admin-entry-editor hidden" id="business-ads-editor">
                        <div>
                            <p class="admin-user-detail-eyebrow">업체 광고 등록/수정</p>
                            <h3 id="business-ads-editor-title">업체 광고 정보 수정</h3>
                            <p class="admin-user-detail-description">기업회원이 작성한 업체광고 프로필의 전체 입력값을 관리자에서 확인하고 수정합니다.</p>
                        </div>
                        <div class="admin-user-form-grid" style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px;margin-top:12px;">
                            <div class="form-group"><label class="form-label" for="business-ads-form-owner-user-id">소유 회원 ID</label><input type="number" id="business-ads-form-owner-user-id" class="form-control" min="1" placeholder="기업회원 ID"></div>
                            <div class="form-group"><label class="form-label" for="business-ads-form-plan-type">광고 등급</label><select id="business-ads-form-plan-type" class="form-control"><option value="BASIC">BASIC</option><option value="PLUS">PLUS</option><option value="PREMIUM">PREMIUM</option></select></div>
                            <div class="form-group"><label class="form-label" for="business-ads-form-business-name">업체명</label><input type="text" id="business-ads-form-business-name" class="form-control" maxlength="255"></div>
                            <div class="form-group"><label class="form-label" for="business-ads-form-title">광고 제목</label><input type="text" id="business-ads-form-title" class="form-control" maxlength="255"></div>
                            <div class="form-group"><label class="form-label" for="business-ads-form-manager-name">담당자명</label><input type="text" id="business-ads-form-manager-name" class="form-control" maxlength="100"></div>
                            <div class="form-group"><label class="form-label" for="business-ads-form-manager-contact">담당자 연락처</label><input type="text" id="business-ads-form-manager-contact" class="form-control" maxlength="30"></div>
                            <div class="form-group"><label class="form-label" for="business-ads-form-region">지역</label><input type="text" id="business-ads-form-region" class="form-control" maxlength="50" placeholder="예: 서울"></div>
                            <div class="form-group"><label class="form-label" for="business-ads-form-district">상세 지역</label><input type="text" id="business-ads-form-district" class="form-control" maxlength="50" placeholder="예: 강남구"></div>
                            <div class="form-group"><label class="form-label" for="business-ads-form-category">업종</label><input type="text" id="business-ads-form-category" class="form-control" maxlength="50"></div>
                            <div class="form-group"><label class="form-label" for="business-ads-form-link-url">광고 링크 URL</label><input type="url" id="business-ads-form-link-url" class="form-control" placeholder="https:// 또는 #"></div>
                            <div class="form-group"><label class="form-label" for="business-ads-form-open-hour">오픈 시간</label><input type="text" id="business-ads-form-open-hour" class="form-control" maxlength="20" placeholder="예: 10:00"></div>
                            <div class="form-group"><label class="form-label" for="business-ads-form-close-hour">마감 시간</label><input type="text" id="business-ads-form-close-hour" class="form-control" maxlength="20" placeholder="예: 22:00"></div>
                            <div class="form-group"><label class="form-label" for="business-ads-form-kakao-talk-id">카카오톡 ID</label><input type="text" id="business-ads-form-kakao-talk-id" class="form-control" maxlength="100"></div>
                            <div class="form-group"><label class="form-label" for="business-ads-form-telegram-id">텔레그램 ID</label><input type="text" id="business-ads-form-telegram-id" class="form-control" maxlength="100"></div>
                            <div class="form-group"><label class="form-label" for="business-ads-form-image-file">대표 이미지 첨부</label><input type="file" id="business-ads-form-image-file" class="form-control" accept="image/*"><p class="help-text text-muted" id="business-ads-form-image-help">이미지를 선택하고 업로드 버튼을 누르세요.</p><button class="btn btn-outline btn-sm" id="business-ads-image-upload-btn" type="button">이미지 업로드</button></div>
                            <div class="form-group"><label class="form-label" for="business-ads-form-image-url">대표 이미지 URL</label><input type="text" id="business-ads-form-image-url" class="form-control"></div>
                            <div class="form-group"><label class="form-label" for="business-ads-form-stamp-event-description">스탬프 이벤트 설명</label><input type="text" id="business-ads-form-stamp-event-description" class="form-control" maxlength="255"></div>
                            <div class="form-group"><label class="form-label" for="business-ads-form-stamp-event-count">스탬프 사용 개수</label><input type="number" id="business-ads-form-stamp-event-count" class="form-control" min="0" value="0"></div>
                            <div class="form-group"><label class="form-label" for="business-ads-form-registration-status">등록 상태</label><select id="business-ads-form-registration-status" class="form-control"><option value="UNREGISTERED">미등록</option><option value="DRAFT">임시저장</option><option value="REGISTERED">등록완료</option></select></div>
                            <div class="form-group"><label class="form-label" for="business-ads-form-is-active">노출 여부</label><select id="business-ads-form-is-active" class="form-control"><option value="true">노출</option><option value="false">숨김</option></select></div>
                            <div class="form-group"><label class="form-label" for="business-ads-form-display-order">노출 순서</label><input type="number" id="business-ads-form-display-order" class="form-control" value="0"></div>
                            <div class="form-group" style="display:flex;gap:16px;align-items:center;"><label><input type="checkbox" id="business-ads-form-show-business-address-map"> 사업장 지도 표시</label><label><input type="checkbox" id="business-ads-form-use-stamp-event"> 스탬프 이벤트 사용</label></div>
                            <div class="form-group" style="grid-column:1 / -1;"><label class="form-label" for="business-ads-form-description">상세 설명</label><textarea id="business-ads-form-description" class="form-control" rows="6"></textarea></div>
                        </div>
                        <div class="admin-entry-editor__actions" style="margin-top:12px;"><button class="btn btn-secondary hidden" id="business-ads-cancel-btn" type="button">수정 취소</button><button class="btn btn-primary" id="business-ads-save-btn" type="button">업체 광고 등록</button></div>
                        <p id="business-ads-form-help" class="help-text admin-user-save-result" role="status"></p>
                    </section>
                    <div class="loading" id="business-ads-loading"><div class="spinner"></div><p>업체 광고를 불러오는 중...</p></div>
                    <div class="error-banner hidden" id="business-ads-error"><p id="business-ads-error-message"></p><button class="btn btn-sm btn-primary" id="business-ads-retry-btn">다시 시도</button></div>
                    <div class="admin-list-toolbar"><p class="admin-list-toolbar__meta">총 <strong id="business-ads-total">0</strong>건</p><input type="search" id="business-ads-search-input" class="form-control admin-list-toolbar__search" placeholder="업체명/제목/소유자 검색" aria-label="업체광고 검색"></div>
                    <div class="admin-table-container hidden" id="business-ads-content"><table class="admin-table"><thead><tr><th>ID</th><th>소유자</th><th>업체명</th><th>제목</th><th>지역</th><th>등급</th><th>상태</th><th>노출</th><th>조회</th><th>관리</th></tr></thead><tbody id="business-ads-tbody"></tbody></table></div>
                    <div class="admin-pagination hidden" id="business-ads-pagination"></div>
                </div>

                <div id="banner-ads-section" class="tab-pane hidden">
                    <div class="loading" id="banner-auction-loading"><div class="spinner"></div><p>배너광고를 불러오는 중...</p></div>
                    <div class="error-banner hidden" id="banner-auction-error"><p id="banner-auction-error-message"></p><button class="btn btn-sm btn-primary" id="banner-auction-retry-btn">다시 시도</button></div>
                    <div class="admin-list-toolbar banner-auction-toolbar">
                        <p class="admin-list-toolbar__meta">총 <strong id="banner-auction-total">0</strong>건 <span class="banner-auction-phase" id="banner-auction-phase"></span></p>
                        <div class="banner-auction-filters">
                            <select id="banner-auction-month" class="form-control" aria-label="대상 기간"></select>
                            <select id="banner-auction-placement" class="form-control" aria-label="위치">
                                <option value="">전체 위치</option>
                                <option value="HOME">홈 상단</option>
                                <option value="COMMUNITY">커뮤니티 상단</option>
                                <option value="LIVE">LIVE 하단</option>
                            </select>
                            <select id="banner-auction-store" class="form-control hidden" aria-label="매장"><option value="">전체 매장</option></select>
                            <select id="banner-auction-status" class="form-control" aria-label="상태">
                                <option value="">전체 상태</option>
                                <option value="BIDDING">입찰중</option>
                                <option value="WON">낙찰</option>
                                <option value="LOST">미낙찰</option>
                                <option value="CANCELED">취소</option>
                            </select>
                        </div>
                        <input type="search" id="banner-auction-search-input" class="form-control admin-list-toolbar__search" placeholder="업체명/아이디/매장 검색" aria-label="배너광고 검색">
                    </div>
                    <div class="admin-table-container hidden" id="banner-auction-content"><table class="admin-table"><thead><tr><th>ID</th><th>소유자</th><th>업체명</th><th>위치</th><th>순위</th><th>입찰 스탬프</th><th>상태</th><th>노출</th><th>배너</th><th>관리</th></tr></thead><tbody id="banner-auction-tbody"></tbody></table></div>
                    <div class="admin-pagination hidden" id="banner-auction-pagination"></div>
                </div>

                <div id="stamp-payments-section" class="tab-pane hidden">
                    <div class="loading" id="stamp-payments-loading"><div class="spinner"></div><p>스탬프 결제를 불러오는 중...</p></div>
                    <div class="error-banner hidden" id="stamp-payments-error"><p id="stamp-payments-error-message"></p><button class="btn btn-sm btn-primary" id="stamp-payments-retry-btn">다시 시도</button></div>
                    <div class="admin-list-toolbar banner-auction-toolbar">
                        <p class="admin-list-toolbar__meta">총 <strong id="stamp-payments-total">0</strong>건 (최근 500건)</p>
                        <div class="banner-auction-filters">
                            <select id="stamp-payments-status" class="form-control" aria-label="결제 상태">
                                <option value="">전체 상태</option>
                                <option value="PAID">결제완료</option>
                                <option value="WAITING">입금 대기</option>
                                <option value="REFUND_REQUESTED">환불 신청</option>
                                <option value="REFUNDED">환불완료</option>
                                <option value="CANCELING">취소 확인 중</option>
                                <option value="CANCELED">결제취소</option>
                                <option value="READY">결제 전</option>
                                <option value="FAILED">실패·요청취소</option>
                            </select>
                        </div>
                        <input type="search" id="stamp-payments-search-input" class="form-control admin-list-toolbar__search" placeholder="아이디/닉네임/주문번호 검색" aria-label="스탬프 결제 검색">
                    </div>
                    <div class="admin-table-container hidden" id="stamp-payments-content"><table class="admin-table"><thead><tr><th>주문번호</th><th>회원</th><th>상품</th><th>금액</th><th>결제수단</th><th>상태</th><th>주문/결제일시</th><th>환불 정보</th><th>관리</th></tr></thead><tbody id="stamp-payments-tbody"></tbody></table></div>
                    <div class="admin-pagination hidden" id="stamp-payments-pagination"></div>
                </div>

                <div id="support-section" class="tab-pane hidden">
                    <div class="admin-support-toolbar admin-support-toolbar-split"><div class="admin-support-toolbar-start"><select id="support-category" class="form-control"><option value="NOTICE">공지사항</option><option value="FAQ">FAQ</option></select></div><div class="admin-support-toolbar-end"><button class="btn btn-primary btn-sm" id="support-new-btn">새 글 작성</button></div></div>
                    <div class="loading" id="support-loading"><div class="spinner"></div><p>글을 불러오는 중...</p></div>
                    <div class="error-banner hidden" id="support-error"><p id="support-error-message"></p><button class="btn btn-sm btn-primary" id="support-retry-btn">다시 시도</button></div>
                    <div class="admin-list-toolbar">
                        <p class="admin-list-toolbar__meta">총 <strong id="support-total">0</strong>건</p>
                        <input type="search" id="support-search-input" class="form-control admin-list-toolbar__search" placeholder="공지/FAQ 검색" aria-label="공지/FAQ 검색">
                    </div>
                    <div class="admin-table-container hidden" id="support-content">
                        <table class="admin-table"><thead><tr><th>ID</th><th>구분</th><th>보드타입</th><th>제목</th><th>작성일</th><th>관리</th></tr></thead><tbody id="support-tbody"></tbody></table>
                    </div>
                    <div class="admin-pagination hidden" id="support-pagination"></div>
                </div>

                <div id="inquiries-section" class="tab-pane hidden">
                    <div class="admin-support-toolbar"><select id="inquiries-status" class="form-control"><option value="">전체</option><option value="PENDING">대기</option><option value="ANSWERED">답변완료</option></select></div>
                    <div class="loading" id="inquiries-loading"><div class="spinner"></div><p>문의를 불러오는 중...</p></div>
                    <div class="error-banner hidden" id="inquiries-error"><p id="inquiries-error-message"></p><button class="btn btn-sm btn-primary" id="inquiries-retry-btn">다시 시도</button></div>
                    <div class="admin-list-toolbar">
                        <p class="admin-list-toolbar__meta">총 <strong id="inquiries-total">0</strong>건</p>
                        <input type="search" id="inquiries-search-input" class="form-control admin-list-toolbar__search" placeholder="1:1 문의 검색" aria-label="1:1 문의 검색">
                    </div>
                    <div class="admin-table-container hidden" id="inquiries-content">
                        <table class="admin-table"><thead><tr><th>ID</th><th>회원</th><th>유형</th><th>제목</th><th>상태</th><th>접수일</th><th>관리</th></tr></thead><tbody id="inquiries-tbody"></tbody></table>
                    </div>
                    <div class="admin-pagination hidden" id="inquiries-pagination"></div>
                </div>
                </div>
            </div>
        </div>
    </main>

    ${adminModalTemplates}
</div>
`;

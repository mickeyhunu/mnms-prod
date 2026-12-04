/**
 * 파일 역할: 관리자 페이지의 주요 섹션 템플릿을 분리해 관리하는 파일.
 */
export const userEditPanelTemplate = `
<section class="admin-user-detail-panel hidden" id="user-edit-modal">
                        <div class="admin-user-detail-header">
                            <div>
                                <p class="admin-user-detail-eyebrow">회원 관리</p>
                                <h3 id="user-edit-modal-title">회원 정보 수정</h3>
                                <p class="admin-user-detail-description">선택한 회원의 정보를 확인하고 수정할 수 있습니다.</p>
                            </div>
                            <div class="admin-user-detail-header-actions">
                                <button type="button" class="btn btn-sm btn-primary" id="user-edit-message-btn" data-admin-action="message-user">쪽지 보내기</button>
                                <button type="button" class="btn btn-sm btn-secondary" id="admin-sent-messages-btn" data-admin-action="sent-messages">보낸 쪽지</button>
                                <button class="btn btn-outline btn-sm" id="user-edit-cancel-btn" type="button">닫기</button>
                            </div>
                        </div>
                        <form id="user-edit-form" class="admin-user-detail-form">
                            <div class="profile-form-grid admin-user-form-grid">
                                <label>아이디
                                    <input type="text" id="admin-user-login-id" name="loginId" readonly>
                                </label>
                                <label>비밀번호
                                    <input type="password" id="admin-user-password" name="password" minlength="4" placeholder="변경 시 입력">
                                </label>
                                <label>비밀번호 확인
                                    <input type="password" id="admin-user-password-confirm" name="passwordConfirm" minlength="4" placeholder="비밀번호 재입력">
                                    <small id="admin-user-password-match-result" class="help-text" role="status"></small>
                                </label>
                                <label>이름
                                    <input type="text" id="admin-user-name" name="name" readonly>
                                </label>
                                <label>
                                    <span class="profile-field-title">닉네임</span>
                                    <input type="text" id="admin-user-nickname" name="nickname" minlength="2" maxlength="20" required>
                                </label>
                                <label>생년월일
                                    <input type="text" id="admin-user-birth" name="birthDate" readonly>
                                </label>
                                <label>성별
                                    <input type="text" id="admin-user-gender" readonly>
                                </label>
                                <label>연락처
                                    <input type="text" id="admin-user-phone" name="phone" placeholder="010-0000-0000">
                                    <span class="profile-consent-inline"><input type="checkbox" id="admin-user-sms-consent" name="smsConsent"><span class="profile-consent-text">SMS 수신 동의</span></span>
                                </label>
                                <div class="admin-user-point-adjustment" id="admin-user-point-adjustment">
                                    <strong>포인트 수동 지급/차감</strong>
                                    <label>현재 포인트
                                        <input type="number" id="admin-user-total-points" name="totalPoints" min="0" step="1" readonly>
                                    </label>
                                    <label>포인트 처리
                                        <select id="admin-user-point-adjustment-type" name="pointAdjustmentType" class="form-control">
                                            <option value="NONE">변경 없음</option>
                                            <option value="ADD">지급</option>
                                            <option value="DEDUCT">차감</option>
                                        </select>
                                    </label>
                                    <label>포인트 수량
                                        <input type="number" id="admin-user-point-adjustment-amount" name="pointAdjustmentAmount" min="1" step="1" value="1">
                                    </label>
                                    <label>지급/차감 사유
                                        <input type="text" id="admin-user-point-adjustment-reason" name="pointAdjustmentReason" maxlength="255" placeholder="적립/차감 사유 입력">
                                    </label>
                                    <button class="btn btn-primary btn-sm" id="admin-user-point-adjustment-btn" type="button">포인트 처리</button>
                                </div>
                                <div class="admin-user-stamp-adjustment hidden" id="admin-user-stamp-adjustment">
                                    <strong>스탬프 수동 지급/차감 (마스터 전용)</strong>
                                    <label>현재 스탬프
                                        <input type="number" id="admin-user-stamp-balance" min="0" step="1" readonly>
                                    </label>
                                    <label>스탬프 처리
                                        <select id="admin-user-stamp-adjustment-type" class="form-control">
                                            <option value="NONE">변경 없음</option>
                                            <option value="ADD">지급</option>
                                            <option value="DEDUCT">차감</option>
                                        </select>
                                    </label>
                                    <label>스탬프 수량
                                        <input type="number" id="admin-user-stamp-adjustment-amount" min="1" step="1" value="1">
                                    </label>
                                    <label>지급/차감 사유
                                        <input type="text" id="admin-user-stamp-adjustment-reason" maxlength="255" placeholder="지급/차감 사유 입력">
                                    </label>
                                    <button class="btn btn-primary btn-sm" id="admin-user-stamp-adjustment-btn" type="button">스탬프 처리</button>
                                </div>
                                <label>권한
                                    <select id="admin-user-role" name="role" class="form-control">
                                        <option value="MEMBER">MEMBER</option>
                                        <option value="BUSINESS">BUSINESS</option>
                                        <option value="ADMIN">ADMIN</option>
                                    </select>
                                </label>
                                <label>회원 구분
                                    <select id="admin-user-member-type" name="memberType" class="form-control">
                                        <option value="MEMBER">일반 회원</option>
                                        <option value="BUSINESS">기업 회원</option>
                                    </select>
                                </label>
                                <label>기업회원 신청 상태
                                    <select id="admin-user-business-approval-status" name="businessApprovalStatus" class="form-control">
                                        <option value="">신청 정보 없음</option>
                                        <option value="PENDING">검토중</option>
                                        <option value="APPROVED">승인</option>
                                        <option value="REJECTED">반려</option>
                                    </select>
                                </label>
                                <label class="admin-user-business-rejection-reason-field">반려 사유
                                    <textarea id="admin-user-business-rejection-reason" name="businessRejectionReason" maxlength="500" rows="3" placeholder="반려 시 사용자에게 표시할 사유를 입력하세요."></textarea>
                                </label>
                                <div class="admin-user-business-rejection-history-field">
                                    <strong>반려 사유 히스토리</strong>
                                    <div id="admin-user-business-rejection-history" class="admin-user-business-rejection-history"></div>
                                </div>
                                <label>계정 상태
                                    <select id="admin-user-account-status" name="accountStatus" class="form-control">
                                        <option value="ACTIVE">정상</option>
                                        <option value="SUSPENDED">정지</option>
                                    </select>
                                </label>
                                <label>로그인 제한 일수
                                    <input type="number" id="admin-user-login-restriction-days" name="loginRestrictionDays" min="1" step="1" placeholder="예: 1, 7, 30">
                                    <span class="profile-consent-inline"><input type="checkbox" id="admin-user-login-restriction-permanent" name="isLoginRestrictionPermanent"><span class="profile-consent-text">영구 제한</span></span>
                                </label>
                                <label>제한 만료일
                                    <input type="text" id="admin-user-login-restricted-until" name="loginRestrictedUntil" readonly>
                                </label>
                                <label class="admin-user-withdrawal-reason-field hidden">탈퇴 사유
                                    <textarea id="admin-user-withdrawal-reason" name="withdrawalReason" rows="3" readonly></textarea>
                                </label>
                                <label>가입일
                                    <input type="text" id="admin-user-created-at" name="createdAt" readonly>
                                </label>
                            </div>
                            <section class="admin-user-activity" aria-labelledby="admin-user-activity-title">
                                <div class="admin-user-activity__header">
                                    <div>
                                        <p class="admin-user-detail-eyebrow">회원 활동 내역</p>
                                        <h4 id="admin-user-activity-title">최근 활동 및 접속 기록</h4>
                                    </div>
                                    <p class="admin-user-activity__caption">항목을 펼치면 최근 5건을 먼저 표시하며, 모두 보기로 전체 내역을 확인할 수 있습니다.</p>
                                </div>
                                <div class="admin-user-activity-stats" id="admin-user-activity-stats">
                                    <div class="admin-user-activity-empty">회원 활동 데이터를 불러오는 중...</div>
                                </div>
                                <div class="admin-user-activity-grid">
                                    <details class="admin-user-activity-card">
                                        <summary>최근 게시글</summary>
                                        <div id="admin-user-activity-posts" class="admin-user-activity-list"></div>
                                    </details>
                                    <details class="admin-user-activity-card">
                                        <summary>최근 댓글</summary>
                                        <div id="admin-user-activity-comments" class="admin-user-activity-list"></div>
                                    </details>
                                    <details class="admin-user-activity-card">
                                        <summary>최근 좋아요</summary>
                                        <div id="admin-user-activity-likes" class="admin-user-activity-list"></div>
                                    </details>
                                    <details class="admin-user-activity-card">
                                        <summary>접속 IP 기록</summary>
                                        <div id="admin-user-top-login-ips" class="admin-user-top-login-ips"></div>
                                        <div id="admin-user-login-history" class="admin-user-activity-list"></div>
                                    </details>
                                </div>
                            </section>
                            <p id="admin-user-save-result" class="help-text admin-user-save-result" role="status"></p>
                            <div class="admin-user-detail-actions">
                                <button class="btn btn-secondary" id="user-edit-cancel-btn-secondary" type="button">취소</button>
                                <button class="btn btn-primary" id="user-edit-save-btn" type="button">저장</button>
                            </div>
                        </form>
                    </section>

`;

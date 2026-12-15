/**
 * 파일 역할: auth에서 사용하는 공통 보조 함수/상수를 제공하는 유틸리티 파일.
 */
const Auth = {
    currentUser: null,
    tokenInMemory: '',
    resolveNicknameDisplayElement() {
        const label = document.getElementById('user-nickname-label');
        if (label) return label;

        const legacy = document.getElementById('user-nickname');
        if (!legacy) return null;

        if (legacy.querySelector && legacy.querySelector('#user-nickname-label')) {
            return legacy.querySelector('#user-nickname-label');
        }

        return legacy;
    },
    isBusinessAccount(user) {
        if (!user) return false;

        if (typeof user.isBusiness === 'boolean') return user.isBusiness;
        if (typeof user.isAdvertiser === 'boolean') return user.isAdvertiser;

        const role = String(user.role || '').toUpperCase();
        const memberType = String(user.memberType || user.member_type || user.accountType || '').toUpperCase();

        return role === 'BUSINESS' || memberType === 'BUSINESS';
    },
    isAdminAccount(user) {
        if (!user) return false;
        const role = String(user.role || '').toUpperCase();
        return role === 'ADMIN' || user.isAdmin === true;
    },
    normalizeBusinessAdPlan(plan) {
        const normalized = String(plan || '').trim().toLowerCase();
        if (['basic', 'plus', 'premium', 'banner'].includes(normalized)) {
            return normalized;
        }

        return '';
    },
    isBusinessAdActive(user) {
        if (!user) return false;

        const activeFlagCandidates = [
            user?.hasActiveBusinessAd,
            user?.businessAdActive,
            user?.isBusinessAdActive,
            user?.isAdvertising,
            user?.adActive
        ];

        const explicitFlag = activeFlagCandidates.find((value) => typeof value === 'boolean');
        if (typeof explicitFlag === 'boolean') return explicitFlag;

        return false;
    },
    resolveAdvertiserLevelEmoji(label) {
        const normalizedLabel = String(label || '').trim();
        if (!normalizedLabel) return '';

        const levels = [
            { emoji: '🌱', title: '미광고' },
            { emoji: '🥉', title: '브론즈' },
            { emoji: '🥈', title: '실버' },
            { emoji: '🥇', title: '골드' },
            { emoji: '💠', title: '플래티넘' },
            { emoji: '💎', title: '다이아' },
            { emoji: '👑', title: '레전드' }
        ];
        const level = levels.find((item) => normalizedLabel.includes(item.emoji) || normalizedLabel.includes(item.title));
        return level?.emoji || '';
    },
    resolveBusinessBadge(user) {
        if (!this.isBusinessAccount(user)) {
            return { image: '', label: '' };
        }

        const advertiserLevelLabel = String(user?.advertiserLevelLabel || '').trim();
        if (advertiserLevelLabel) {
            const advertiserLevelBadge = this.resolveAdvertiserLevelEmoji(advertiserLevelLabel);
            return { image: '', label: advertiserLevelBadge || advertiserLevelLabel };
        }

        const rawPlan = user?.adPlan
            || user?.plan
            || user?.businessAdPlan
            || user?.businessPlan
            || user?.ad_plan
            || user?.business_ad_plan;
        const adPlan = this.normalizeBusinessAdPlan(rawPlan);

        if (adPlan) {
            const labelMap = {
                basic: '베이직',
                plus: '플러스',
                premium: '프리미엄',
                banner: '배너'
            };
            return {
                image: `/src/assets/ad-plan-badges/${adPlan}-badge.png`,
                label: labelMap[adPlan] || adPlan
            };
        }

        if (this.isBusinessAdActive(user)) {
            return {
                image: '/src/assets/ad-plan-badges/premium-badge.png',
                label: '프리미엄'
            };
        }

        return {
            image: '/src/assets/ad-plan-badges/none-badge.png',
            label: '미광고'
        };
    },
    resolveBusinessBadgeImage(user) {
        return this.resolveBusinessBadge(user).image;
    },
    resolveBusinessBadgeLabel(user) {
        return this.resolveBusinessBadge(user).label;
    },
    resolveAdminBadgeImage(user) {
        return this.isAdminAccount(user) ? '/src/assets/lv-badges/admin.png' : '';
    },
    formatNicknameWithLevel(user) {
        if (!user) return '';

        const nickname = user.nickname || user.loginId || '';
        const levelEmoji = this.isBusinessAccount(user) || this.isAdminAccount(user) ? '' : (user.levelEmoji || '');

        return levelEmoji ? `${nickname} ${levelEmoji}` : nickname;
    },
    parseLevelBadgeImage(levelEmoji) {
        const rawLevelEmoji = String(levelEmoji || '').trim();
        if (!rawLevelEmoji) return '';

        const normalized = rawLevelEmoji.replace(/\\/g, '/');
        const match = normalized.match(/(?:^|\/)lv(\d+)\.png(?:$|\s)/i);
        if (!match) return '';

        const levelNumber = Number(match[1]);
        if (!Number.isFinite(levelNumber) || levelNumber <= 0) return '';

        return `/src/assets/lv-badges/lv${levelNumber}.png`;
    },
    applyNicknameDisplay(element, user) {
        if (!element) return;

        const nickname = user?.nickname || user?.loginId || '';
        element.textContent = nickname;

        const adminBadgeImage = this.resolveAdminBadgeImage(user);
        const levelBadgeImage = this.isBusinessAccount(user) || adminBadgeImage
            ? ''
            : this.parseLevelBadgeImage(user?.levelEmoji);
        if (levelBadgeImage) {
            const levelBadge = document.createElement('img');
            levelBadge.className = 'user-level-badge';
            levelBadge.src = levelBadgeImage;
            levelBadge.alt = '회원 등급 배지';
            levelBadge.loading = 'lazy';
            element.appendChild(document.createTextNode(' '));
            element.appendChild(levelBadge);
        }

        if (adminBadgeImage) {
            const adminBadge = document.createElement('img');
            adminBadge.className = 'user-level-badge';
            adminBadge.src = adminBadgeImage;
            adminBadge.alt = '관리자 배지';
            adminBadge.loading = 'lazy';
            element.appendChild(document.createTextNode(' '));
            element.appendChild(adminBadge);
        }

        const businessBadge = this.resolveBusinessBadge(user);
        if (!businessBadge.image && !businessBadge.label) return;

        element.appendChild(document.createTextNode(' '));
        if (businessBadge.image) {
            const badge = document.createElement('img');
            badge.className = 'user-business-badge';
            badge.src = businessBadge.image;
            badge.alt = '기업회원 광고 등급 배지';
            badge.loading = 'lazy';
            element.appendChild(badge);
            return;
        }

        const badge = document.createElement('span');
        badge.className = 'user-level-badge';
        badge.textContent = businessBadge.label;
        element.appendChild(badge);
    },
    getToken() {
        if (this.tokenInMemory) {
            return this.tokenInMemory;
        }

        const sessionToken = sessionStorage.getItem(STORAGE_KEYS.TOKEN);
        if (sessionToken) {
            this.tokenInMemory = sessionToken;
            return sessionToken;
        }

        const legacyLocalToken = localStorage.getItem(STORAGE_KEYS.TOKEN);
        if (!legacyLocalToken) {
            return '';
        }

        sessionStorage.setItem(STORAGE_KEYS.TOKEN, legacyLocalToken);
        localStorage.removeItem(STORAGE_KEYS.TOKEN);
        this.tokenInMemory = legacyLocalToken;
        return legacyLocalToken;
    },
    setToken(token) {
        const normalizedToken = String(token || '').trim();
        this.tokenInMemory = normalizedToken;

        if (normalizedToken) {
            sessionStorage.setItem(STORAGE_KEYS.TOKEN, normalizedToken);
        } else {
            sessionStorage.removeItem(STORAGE_KEYS.TOKEN);
        }

        localStorage.removeItem(STORAGE_KEYS.TOKEN);
    },
    getUser() {
        localStorage.removeItem(STORAGE_KEYS.USER);

        if (!this.isAuthenticated()) {
            this.currentUser = null;
            return null;
        }

        if (this.currentUser) return this.currentUser;

        const userData = sessionStorage.getItem(STORAGE_KEYS.USER);
        if (!userData) return null;

        try {
            const parsed = JSON.parse(userData);
            this.currentUser = parsed;

            return parsed;
        } catch (_error) {
            sessionStorage.removeItem(STORAGE_KEYS.USER);
            return null;
        }
    },
    setUser(user) {
        const persistedUser = user ? {
            id: user.id,
            loginId: user.loginId,
            nickname: user.nickname,
            role: user.role,
            memberType: user.memberType,
            accountType: user.accountType,
            isAdmin: user.isAdmin,
            isAdvertiser: user.isAdvertiser,
            isBusiness: user.isBusiness,
            requiresBusinessApproval: Boolean(user.requiresBusinessApproval),
            totalPoints: user.totalPoints,
            level: user.level,
            levelEmoji: user.levelEmoji,
            levelTitle: user.levelTitle,
            levelLabel: user.levelLabel,
            adPlan: user.adPlan,
            businessAdPlan: user.businessAdPlan,
            hasActiveBusinessAd: user.hasActiveBusinessAd,
            cumulativeAdDays: user.cumulativeAdDays,
            advertiserLevel: user.advertiserLevel,
            advertiserLevelEmoji: user.advertiserLevelEmoji,
            advertiserLevelTitle: user.advertiserLevelTitle,
            advertiserLevelLabel: user.advertiserLevelLabel,
            profileImageUrl: user.profileImageUrl,
            profileIntroduction: user.profileIntroduction || user.profile_introduction || user.introduction || '',
            accountStatus: user.accountStatus,
            isLoginRestricted: user.isLoginRestricted,
            loginRestrictedUntil: user.loginRestrictedUntil,
            isLoginRestrictionPermanent: user.isLoginRestrictionPermanent
        } : null;

        this.currentUser = persistedUser;

        if (persistedUser) {
            sessionStorage.setItem(STORAGE_KEYS.USER, JSON.stringify(persistedUser));
        } else {
            sessionStorage.removeItem(STORAGE_KEYS.USER);
        }

        this.updateHeaderUI();
    },

    async restoreSessionIfNeeded() {
        if (!this.isAuthenticated() || this.getUser()) {
            return;
        }

        if (typeof AuthAPI === 'undefined') {
            return;
        }

        try {
            if (typeof AuthAPI.getCurrentUser === 'function') {
                await AuthAPI.getCurrentUser();
                return;
            }

            if (typeof AuthAPI.refresh === 'function') {
                await AuthAPI.refresh();
            }
        } catch (_error) {
            // AuthAPI 내부에서 만료 세션을 정리하므로 여기서는 별도 처리하지 않습니다.
        }
    },
    isAuthenticated() {
        return !!this.getToken();
    },
    // 기업회원 전환(승인) 전까지 이용이 제한되는 회원(여성 가입자) 여부
    requiresBusinessApproval() {
        return this.isAuthenticated() && Boolean(this.getUser()?.requiresBusinessApproval);
    },
    // 게시글/업체정보 등 열람 전 확인: 비로그인 -> 로그인 안내, 기업회원 미전환 -> 전환 안내
    guardContentAccess(targetLabel = '내용') {
        const label = String(targetLabel || '내용');
        const lastCode = label.charCodeAt(label.length - 1);
        const hasFinalConsonant = lastCode >= 0xAC00 && lastCode <= 0xD7A3 && (lastCode - 0xAC00) % 28 !== 0;
        const objectLabel = `${label}${hasFinalConsonant ? '을' : '를'}`;

        if (!this.isAuthenticated()) {
            alert(`로그인 후 ${objectLabel} 볼 수 있습니다.`);
            window.location.href = '/login';
            return false;
        }
        if (this.requiresBusinessApproval()) {
            alert(`기업회원 전환 후 ${objectLabel} 볼 수 있습니다.`);
            window.location.href = '/business-apply';
            return false;
        }
        return true;
    },
    requireAuth() {
        if (!this.isAuthenticated()) {
            showNotification('로그인이 필요합니다.', 'warning');
            window.location.href = '/login';
            return false;
        }
        return true;
    },
    logout() {
        this.tokenInMemory = '';
        sessionStorage.removeItem(STORAGE_KEYS.TOKEN);
        localStorage.removeItem(STORAGE_KEYS.TOKEN);
        sessionStorage.removeItem(STORAGE_KEYS.USER);
        localStorage.removeItem(STORAGE_KEYS.USER);
        this.currentUser = null;
        this.updateHeaderUI();
        window.location.href = '/';
    },
    redirectIfAuthenticated() {
        if (this.isAuthenticated()) {
            window.location.href = '/';
            return true;
        }
        return false;
    },
    redirectIfNotAuthenticated() {
        if (!this.isAuthenticated()) {
            window.location.href = '/login';
            return true;
        }
        return false;
    },
    handleAuthError(error) {
        if (error && (error.status === 401 || error.message?.includes('401'))) {
            this.logout();
            showNotification('세션이 만료되었습니다. 다시 로그인해주세요.', 'warning');
        } else if (error && error.status === 403) {
            showNotification('권한이 없습니다.', 'error');
        } else {
            showNotification('오류가 발생했습니다. 잠시 후 다시 시도해주세요.', 'error');
        }
    },
    syncAdminOnlyElements(user = this.getUser()) {
        const isAdmin = user && this.isAuthenticated() && this.isAdminAccount(user);

        document.querySelectorAll('[data-admin-only]').forEach((element) => {
            element.classList.toggle('hidden', !isAdmin);
        });
    },
    updateHeaderUI() {
        const user = this.getUser();
        this.syncAdminOnlyElements(user);
        const navGuest = document.getElementById('nav-guest');
        const navUser = document.getElementById('nav-user');
        const userNickname = this.resolveNicknameDisplayElement();
        const adminLink = document.getElementById('admin-link');

        if (typeof HeaderUserMenu !== 'undefined') {
            HeaderUserMenu.setOpenState(false);
        }

        if (user && this.isAuthenticated()) {
            if (navGuest) navGuest.classList.add('hidden');
            if (navUser) navUser.classList.remove('hidden');
            if (userNickname) this.applyNicknameDisplay(userNickname, user);
            if (adminLink && this.isAdminAccount(user)) {
                adminLink.classList.remove('hidden');
            } else if (adminLink) {
                adminLink.classList.add('hidden');
            }
        } else {
            if (navGuest) navGuest.classList.remove('hidden');
            if (navUser) navUser.classList.add('hidden');
            if (userNickname) {
                userNickname.textContent = '';
            }
            if (adminLink) {
                adminLink.classList.add('hidden');
            }
            if (typeof HeaderNotificationCenter !== 'undefined' && typeof HeaderNotificationCenter.teardown === 'function') {
                HeaderNotificationCenter.teardown();
            }
        }

        this.bindLogoutButton();
    },
    bindLogoutButton() {
        const logoutBtn = document.getElementById('logout-btn');
        if (!logoutBtn || logoutBtn.dataset.boundLogout === 'true') {
            return;
        }

        logoutBtn.dataset.boundLogout = 'true';
        logoutBtn.addEventListener('click', async (e) => {
            e.preventDefault();

            if (!confirm('로그아웃 하시겠습니까?')) {
                return;
            }

            if (typeof AuthAPI !== 'undefined' && AuthAPI.logout) {
                await AuthAPI.logout();
                return;
            }

            Auth.logout();
        });
    }
};

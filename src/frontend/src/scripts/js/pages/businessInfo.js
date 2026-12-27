/**
 * 파일 역할: business-info 페이지의 업체 광고 프로필 목록/지역 필터 렌더링을 담당하는 스크립트 파일.
 */
const BUSINESS_IMAGE_PLACEHOLDER = '등록할 이미지를 선택해주세요.';
const BUSINESS_DIRECTORY_DEFAULT_IMAGE_URL = '/src/assets/image/ad-profile-default.webp';
const BUSINESS_DIRECTORY_NEW_BADGE_IMAGE_URL = '/src/assets/image/business-directory-new-badge.webp';
const BUSINESS_DIRECTORY_STAMP_EVENT_BADGE_IMAGE_URL = '/src/assets/image/business-directory-stamp-event-badge.webp';
let businessDirectoryAds = [];
const REGION_DISTRICT_MAP = {
    서울: ['강남구', '강동구', '강북구', '강서구', '관악구', '광진구', '구로구', '금천구', '노원구', '도봉구', '동대문구', '동작구', '마포구', '서대문구', '서초구', '성동구', '성북구', '송파구', '양천구', '영등포구', '용산구', '은평구', '종로구', '중구', '중랑구'],
    경기: ['가평군', '고양시', '과천시', '광명시', '광주시', '구리시', '군포시', '김포시', '남양주시', '동두천시', '부천시', '성남시', '수원시', '시흥시', '안산시', '안성시', '안양시', '양주시', '양평군', '여주시', '연천군', '오산시', '용인시', '의왕시', '의정부시', '이천시', '파주시', '평택시', '포천시', '하남시', '화성시'],
    인천: ['강화군', '계양구', '남동구', '동구', '미추홀구', '부평구', '서구', '연수구', '옹진군', '중구'],
    부산: ['강서구', '금정구', '기장군', '남구', '동구', '동래구', '부산진구', '북구', '사상구', '사하구', '서구', '수영구', '연제구', '영도구', '중구', '해운대구'],
    대구: ['남구', '달서구', '달성군', '동구', '북구', '서구', '수성구', '중구'],
    광주: ['광산구', '남구', '동구', '북구', '서구'],
    대전: ['대덕구', '동구', '서구', '유성구', '중구'],
    울산: ['남구', '동구', '북구', '울주군', '중구'],
    강원: ['강릉시', '고성군', '동해시', '삼척시', '속초시', '양구군', '양양군', '영월군', '원주시', '인제군', '정선군', '철원군', '춘천시', '태백시', '평창군', '홍천군', '화천군', '횡성군'],
    경남: ['거제시', '거창군', '고성군', '김해시', '남해군', '밀양시', '사천시', '산청군', '양산시', '의령군', '진주시', '창녕군', '창원시', '통영시', '하동군', '함안군', '함양군', '합천군'],
    경북: ['경산시', '경주시', '고령군', '구미시', '군위군', '김천시', '문경시', '봉화군', '상주시', '성주군', '안동시', '영덕군', '영양군', '영주시', '영천시', '예천군', '울릉군', '울진군', '의성군', '청도군', '청송군', '칠곡군', '포항시'],
    전남: ['강진군', '고흥군', '곡성군', '광양시', '구례군', '나주시', '담양군', '목포시', '무안군', '보성군', '순천시', '신안군', '여수시', '영광군', '영암군', '완도군', '장성군', '장흥군', '진도군', '함평군', '해남군', '화순군'],
    전북: ['고창군', '군산시', '김제시', '남원시', '무주군', '부안군', '순창군', '완주군', '익산시', '임실군', '장수군', '전주시', '정읍시', '진안군'],
    충남: ['계룡시', '공주시', '금산군', '논산시', '당진시', '보령시', '부여군', '서산시', '서천군', '아산시', '예산군', '천안시', '청양군', '태안군', '홍성군'],
    충북: ['괴산군', '단양군', '보은군', '영동군', '옥천군', '음성군', '제천시', '증평군', '진천군', '청원군', '청주시', '충주시'],
    세종: ['세종시'],
    제주: ['서귀포시', '제주시']
};

const BUSINESS_CATEGORIES = ['룸', '바', '클럽', '기타'];
const BUSINESS_AD_AREA_FALLBACK = {
    regions: Object.keys(REGION_DISTRICT_MAP),
    districtsByRegion: { ...REGION_DISTRICT_MAP }
};
let businessAdAreaAvailability = BUSINESS_AD_AREA_FALLBACK;
const KAKAO_POSTCODE_SCRIPT_URL = 'https://t1.kakaocdn.net/mapjsapi/bundle/postcode/prod/postcode.v2.js';
const KAKAO_MAP_SDK_URL = 'https://dapi.kakao.com/v2/maps/sdk.js';
const KAKAO_MAP_SEARCH_URL = 'https://map.kakao.com/link/search/';
const BUSINESS_APPLY_AGREEMENT_KEY = 'mnmsBusinessApplyAgreedAt';
const BUSINESS_OCR_SCRIPT_URL = 'https://cdn.jsdelivr.net/npm/tesseract.js@5/dist/tesseract.min.js';
const BUSINESS_OCR_LANGUAGE = 'kor+eng';
const BUSINESS_OCR_STATUS = {
    IDLE: 'idle',
    CHECKING: 'checking',
    VALID: 'valid',
    REVIEW_REQUESTED: 'review_requested',
    INVALID: 'invalid'
};
let kakaoPostcodeLoader = null;
let kakaoMapLoader = null;
const BUSINESS_MAP_DEFAULT_CENTER = { lat: 37.5665, lng: 126.978 };
const BUSINESS_MAP_DEFAULT_LEVEL = 8;
const BUSINESS_MAP_CLUSTER_MIN_LEVEL = 5;
// 등급이 높을수록 우선 노출: 프리미엄은 묶지 않고 항상 개별 마커, 플러스는 더 축소해야 묶이고, 베이직(등급 없음 포함)은 기본 레벨부터 묶인다.
const BUSINESS_MAP_CLUSTER_MIN_LEVEL_BY_PLAN = { premium: null, plus: 7, basic: BUSINESS_MAP_CLUSTER_MIN_LEVEL };
const BUSINESS_MAP_STATUS_DURATION = 2500;
let businessMapStatusTimer = null;
const businessMapGeocodeCache = new Map();
const businessMapState = { isOpen: false, map: null, markers: [], clusterers: {}, selectedMarker: null, myLocationOverlay: null, renderId: 0 };
let businessOcrLoader = null;
let businessOcrRequestId = 0;
let currentBusinessProfileAd = null;
const BUSINESS_PROFILE_VISIT_LIMIT_GUIDE = '방문인증 스탬프는 동일 광고 기준 하루 최대 1회, 회원당 하루 최대 3개까지 지급됩니다.';
const BUSINESS_PROFILE_STAMP_GUIDE_MESSAGES = {
    visit: `하단 이벤트버튼 -> 방문 인증 버튼을 클릭하면 방문인증이 신청되며\n광고담당자가 확인 후 승인시 스탬프가 지급됩니다.\n${BUSINESS_PROFILE_VISIT_LIMIT_GUIDE}`,
    stamp: '하단 이벤트버튼 -> 스탬프 사용 버튼을 클릭하면 스탬프사용이 신청되며\n광고담당자가 확인 후 승인시 보유한 스탬프가 차감됩니다.'
};

function isBusinessApplicationMode() {
    const searchParams = new URLSearchParams(window.location.search || '');
    return searchParams.get('apply') === '1' || Boolean(window.sessionStorage?.getItem(BUSINESS_APPLY_AGREEMENT_KEY));
}

function normalizeBusinessManagementRegistrationStatus(status) {
    const value = String(status || '').trim().toLowerCase();
    if (value === 'registered') return 'registered';
    if (value === 'draft') return 'draft';
    return 'unregistered';
}

function normalizeBusinessManagementApprovalStatus(status) {
    const value = String(status || '').trim().toLowerCase();
    if (value === 'approved') return 'approved';
    if (value === 'rejected') return 'rejected';
    return 'pending';
}

function isBusinessManagementPendingReview(profile, user) {
    const registrationStatus = normalizeBusinessManagementRegistrationStatus(profile?.registrationStatus);
    const approvalStatus = normalizeBusinessManagementApprovalStatus(profile?.approvalStatus);
    const isBusinessMember = typeof Auth !== 'undefined'
        && typeof Auth.isBusinessAccount === 'function'
        && Auth.isBusinessAccount(user);

    return !isBusinessMember && registrationStatus === 'registered' && approvalStatus === 'pending';
}

function notifyPendingBusinessManagementReview() {
    const message = '이미 접수된 기업회원 신청이 검토중입니다. 검토 완료 후 다시 이용해주세요.';
    if (typeof showNotification === 'function') {
        showNotification(message, 'warning');
        return;
    }

    alert(message);
}

function renderBusinessManagementReviewNotice(profile) {
    const notice = document.getElementById('business-management-review-notice');
    if (!notice) return;

    const approvalStatus = normalizeBusinessManagementApprovalStatus(profile?.approvalStatus);
    const wasReverted = Boolean(profile?.revertedToLastApprovedBusinessInfo);
    if (approvalStatus !== 'rejected' || !wasReverted) {
        notice.textContent = '';
        notice.classList.add('hidden');
        return;
    }

    const rejectionReason = String(profile?.rejectionReason || '').trim();
    notice.textContent = rejectionReason
        ? `사업자정보 수정 요청이 반려되어 기존 승인된 사업자등록증 정보로 자동 복구되었습니다. 반려 사유: ${rejectionReason}`
        : '사업자정보 수정 요청이 반려되어 기존 승인된 사업자등록증 정보로 자동 복구되었습니다.';
    notice.classList.remove('hidden');
}

function redirectBusinessManagementPendingReview(profile, user) {
    if (!isBusinessApplicationMode() || !isBusinessManagementPendingReview(profile, user)) {
        return false;
    }

    notifyPendingBusinessManagementReview();
    window.location.replace('/my-page');
    return true;
}

function syncBusinessManagementModeLabels() {
    const isApplyMode = isBusinessApplicationMode();
    const pageTitle = document.getElementById('business-management-page-title');
    const formSection = document.getElementById('business-management-form');
    const saveButton = document.getElementById('business-info-save-btn');

    if (pageTitle) pageTitle.textContent = isApplyMode ? '기업회원 신청' : '사업자정보 관리';
    if (formSection) {
        formSection.setAttribute('aria-label', isApplyMode ? '기업회원 신청용 사업자 정보 제출 폼' : '사업자 정보 관리 폼');
    }
    if (saveButton) saveButton.textContent = isApplyMode ? '기업회원 신청' : '사업자정보 저장';
}

function normalizeAreaLabel(value) {
    const raw = String(value || '').trim();
    if (!raw) return '';

    if ([...raw].length <= 2) return raw;

    return raw.replace(/(특별시|광역시|자치시|자치도|도|시|군|구)$/u, '').trim() || raw;
}

function loadKakaoPostcodeScript() {
    if (window.daum?.Postcode) {
        return Promise.resolve();
    }

    if (kakaoPostcodeLoader) {
        return kakaoPostcodeLoader;
    }

    kakaoPostcodeLoader = new Promise((resolve, reject) => {
        const script = document.createElement('script');
        script.src = KAKAO_POSTCODE_SCRIPT_URL;
        script.async = true;
        script.onload = () => resolve();
        script.onerror = () => reject(new Error('주소 검색 서비스를 불러오지 못했습니다.'));
        document.head.appendChild(script);
    });

    return kakaoPostcodeLoader;
}

function getKakaoJavascriptKey() {
    const configKey = String(window.MNMS_PUBLIC_CONFIG?.kakaoJavascriptKey || '').trim();
    if (configKey) return configKey;

    return String(document.querySelector('meta[name="kakao-javascript-key"]')?.content || '').trim();
}

function buildKakaoMapSearchUrl(address) {
    return `${KAKAO_MAP_SEARCH_URL}${encodeURIComponent(address)}`;
}

function buildKakaoMapFallbackMarkup(address, message = '카카오맵에서 위치를 확인해주세요.') {
    const mapUrl = buildKakaoMapSearchUrl(address);
    return `
        <a class="business-profile-mini-map-fallback" href="${mapUrl}" target="_blank" rel="noopener noreferrer">
            <span class="business-profile-mini-map-fallback__badge">KakaoMap</span>
            <strong>${sanitizeHTML(address)}</strong>
            <span>${sanitizeHTML(message)}</span>
        </a>
    `;
}

function loadKakaoMapScript() {
    const appKey = getKakaoJavascriptKey();
    if (!appKey) {
        return Promise.reject(new Error('KAKAO_JAVASCRIPT_KEY가 설정되지 않았습니다.'));
    }

    if (window.kakao?.maps?.services) {
        return Promise.resolve(window.kakao.maps);
    }

    if (kakaoMapLoader) return kakaoMapLoader;

    kakaoMapLoader = new Promise((resolve, reject) => {
        const existingScript = document.querySelector('script[data-kakao-map-sdk="true"]');
        const script = existingScript || document.createElement('script');

        const handleLoad = () => {
            if (!window.kakao?.maps?.load) {
                reject(new Error('카카오맵 서비스를 초기화하지 못했습니다.'));
                return;
            }

            window.kakao.maps.load(() => resolve(window.kakao.maps));
        };

        script.addEventListener('load', handleLoad, { once: true });
        script.addEventListener('error', () => reject(new Error('카카오맵 서비스를 불러오지 못했습니다.')), { once: true });

        if (!existingScript) {
            // libraries의 쉼표가 %2C로 인코딩되면 카카오 SDK가 라이브러리를 인식하지 못해 load가 끝나지 않는다.
            const params = new URLSearchParams({ appkey: appKey, autoload: 'false' });
            script.src = `${KAKAO_MAP_SDK_URL}?${params.toString()}&libraries=services,clusterer`;
            script.async = true;
            script.dataset.kakaoMapSdk = 'true';
            document.head.appendChild(script);
        }
    });

    return kakaoMapLoader;
}

function hideKakaoMapChrome(container) {
    const hideChrome = () => {
        const chromeNodes = container.querySelectorAll('[style*="bottom: 0px"][style*="height: 19px"]');
        chromeNodes.forEach((node) => {
            node.style.display = 'none';
        });
    };

    hideChrome();
    if (container.dataset.kakaoMapChromeHidden) return;

    const observer = new MutationObserver(hideChrome);
    observer.observe(container, { childList: true, subtree: true });
    container.dataset.kakaoMapChromeHidden = 'true';
}

function renderKakaoMap(container, maps, address, displayAddress = address) {
    const geocoder = new maps.services.Geocoder();
    geocoder.addressSearch(address, (result, status) => {
        if (status !== maps.services.Status.OK || !result?.[0]) {
            container.innerHTML = buildKakaoMapFallbackMarkup(displayAddress, '주소 좌표를 찾지 못했습니다. 카카오맵 검색으로 이동합니다.');
            return;
        }

        const coords = new maps.LatLng(Number(result[0].y), Number(result[0].x));
        const map = new maps.Map(container, {
            center: coords,
            level: 3
        });
        new maps.Marker({
            map,
            position: coords
        });
        hideKakaoMapChrome(container);
        setTimeout(() => {
            map.relayout();
            hideKakaoMapChrome(container);
        }, 0);
    });
}

async function initializeBusinessProfileKakaoMaps(root = document) {
    const mapNodes = [...root.querySelectorAll('[data-kakao-map-address]')];
    if (!mapNodes.length) return;

    const maps = await loadKakaoMapScript().catch(() => null);
    mapNodes.forEach((container) => {
        const address = String(container.dataset.kakaoMapAddress || '').trim();
        const displayAddress = String(container.dataset.kakaoMapDisplayAddress || address).trim();
        if (!address) return;

        if (!maps) {
            container.innerHTML = buildKakaoMapFallbackMarkup(displayAddress, '카카오맵 앱 키 설정 후 미니맵이 표시됩니다.');
            return;
        }

        renderKakaoMap(container, maps, address, displayAddress);
    });
}

// 안내 문구는 페이드인 후 잠시 보였다가 페이드아웃된다. persist면 다음 문구가 올 때까지 유지한다.
function setBusinessMapStatus(message = '', { persist = false } = {}) {
    const status = document.getElementById('business-map-status');
    if (!status) return;

    window.clearTimeout(businessMapStatusTimer);
    if (!message) {
        status.classList.remove('is-visible');
        return;
    }

    status.textContent = message;
    status.title = message;
    status.classList.add('is-visible');
    if (!persist) {
        businessMapStatusTimer = window.setTimeout(() => status.classList.remove('is-visible'), BUSINESS_MAP_STATUS_DURATION);
    }
}

// 목록에 보이는 업체는 위치정보 노출 설정과 관계없이 주소가 있으면 모두 지도에 표시한다.
function getBusinessMapAds(ads) {
    return (Array.isArray(ads) ? ads : []).filter((ad) => String(ad?.businessAddress || '').trim());
}

function geocodeBusinessMapAddress(maps, address) {
    if (businessMapGeocodeCache.has(address)) return businessMapGeocodeCache.get(address);

    const geocoder = new maps.services.Geocoder();
    const request = new Promise((resolve) => {
        geocoder.addressSearch(address, (result, status) => {
            if (status !== maps.services.Status.OK || !result?.[0]) {
                resolve(null);
                return;
            }
            resolve({ lat: Number(result[0].y), lng: Number(result[0].x) });
        });
    });
    businessMapGeocodeCache.set(address, request);
    return request;
}

function closeBusinessMapOverlay() {
    businessMapState.selectedMarker?.classList.remove('is-selected');
    businessMapState.selectedMarker = null;
    // 내용은 그대로 두고 클래스만 빼서 아래로 내려가며 사라지게 한다.
    const sheet = document.getElementById('business-map-sheet');
    if (sheet) {
        sheet.classList.remove('is-open');
        sheet.inert = true;
    }
}

function clearBusinessMapMarkers() {
    closeBusinessMapOverlay();
    Object.values(businessMapState.clusterers).forEach((clusterer) => clusterer?.clear());
    businessMapState.markers.forEach((marker) => marker.setMap(null));
    businessMapState.markers = [];
}

function buildBusinessMapClusterStyle(size) {
    return {
        width: `${size}px`,
        height: `${size}px`,
        lineHeight: `${size - 4}px`,
        borderRadius: '50%',
        border: '2px solid #fff',
        background: '#171a1f',
        color: '#facc15',
        textAlign: 'center',
        fontSize: '13px',
        fontWeight: '700',
        boxShadow: '0 2px 8px rgba(17, 24, 39, 0.35)'
    };
}

// 가까운 업체 핀은 숫자 원으로 묶고, 원을 누르면 확대되며 다시 풀린다.
function createBusinessMapClusterer(maps, minLevel = BUSINESS_MAP_CLUSTER_MIN_LEVEL) {
    if (!maps.MarkerClusterer || minLevel == null) return null;

    return new maps.MarkerClusterer({
        map: businessMapState.map,
        averageCenter: true,
        minLevel,
        gridSize: 60,
        minClusterSize: 2,
        disableClickZoom: false,
        calculator: [10, 30],
        styles: [40, 48, 56].map(buildBusinessMapClusterStyle)
    });
}

function createBusinessMapClusterers(maps) {
    return Object.fromEntries(Object.entries(BUSINESS_MAP_CLUSTER_MIN_LEVEL_BY_PLAN)
        .map(([plan, minLevel]) => [plan, createBusinessMapClusterer(maps, minLevel)]));
}

function getBusinessMapClusterPlan(ads) {
    const planType = getBusinessMapAdPlanType(getBusinessMapTopAd(ads));
    return planType === 'premium' || planType === 'plus' ? planType : 'basic';
}

function resizeBusinessMap() {
    businessMapState.map?.relayout();
}

function getBusinessMapAdName(ad) {
    return String(ad?.businessName || ad?.companyName || ad?.title || '업체').trim() || '업체';
}

function getBusinessMapAdPlanType(ad) {
    return normalizeBusinessDirectoryAdPlan(ad?.planType || ad?.adPlan || ad?.plan || ad?.businessAdPlan || ad?.businessPlan);
}

// 같은 좌표에 여러 업체가 묶이면 가장 높은 등급 업체를 대표로 쓴다.
function getBusinessMapTopAd(ads) {
    return ads.reduce((top, ad) => (getBusinessDirectoryPlanRank(ad) < getBusinessDirectoryPlanRank(top) ? ad : top), ads[0]);
}

function buildBusinessMapMarkerElement(ads, onClick) {
    const element = document.createElement('div');
    const topAd = getBusinessMapTopAd(ads);
    const planType = getBusinessMapAdPlanType(topAd);
    element.className = `business-map-marker${planType ? ` business-map-marker--${planType}` : ''}`;
    const firstName = getBusinessMapAdName(topAd);
    const labelText = ads.length > 1 ? `${firstName} 외 ${ads.length - 1}곳` : firstName;
    element.innerHTML = `
        <span class="business-map-marker__label">${sanitizeHTML(labelText)}</span>
        <svg class="business-map-marker__pin" viewBox="0 0 24 24" aria-hidden="true"><path d="M20 10c0 4.993-5.539 10.193-7.399 11.799a1 1 0 0 1-1.202 0C9.539 20.193 4 14.993 4 10a8 8 0 0 1 16 0"></path><circle cx="12" cy="10" r="3"></circle></svg>
    `;
    element.addEventListener('click', (event) => {
        event.stopPropagation();
        onClick();
    });
    return element;
}

function buildBusinessMapSheetItemMarkup(ad) {
    const areaLabel = [ad.region, ad.district].map((value) => normalizeAreaLabel(value)).filter(Boolean).join(' ');
    const metaLabel = [ad.category, areaLabel].filter(Boolean).join(' · ');
    const address = [ad.businessAddress, ad.businessAddressDetail].map((value) => String(value || '').trim()).filter(Boolean).join(' ');
    const hours = ad.openHour && ad.closeHour ? `${ad.openHour} ~ ${ad.closeHour}` : '';
    const imageUrl = String(ad.imageUrl || '').trim() || BUSINESS_DIRECTORY_DEFAULT_IMAGE_URL;
    const telHref = getBusinessProfileTelHref(ad.managerContact);
    const planType = getBusinessMapAdPlanType(ad);

    return `
        <li class="business-map-sheet__item${planType ? ` business-map-sheet__item--${planType}` : ''}">
            <div class="business-map-sheet__body">
                <img class="business-map-sheet__thumb" src="${sanitizeHTML(imageUrl)}" alt="" loading="lazy">
                <div class="business-map-sheet__info">
                    <p class="business-map-sheet__name">${sanitizeHTML(getBusinessMapAdName(ad))}${metaLabel ? ` <span>${sanitizeHTML(metaLabel)}</span>` : ''}</p>
                    <p class="business-map-sheet__title">${sanitizeHTML(ad.title || '')}</p>
                    ${address ? `<p class="business-map-sheet__meta">${sanitizeHTML(address)}</p>` : ''}
                    ${hours ? `<p class="business-map-sheet__meta">영업시간 ${sanitizeHTML(hours)}</p>` : ''}
                </div>
            </div>
            <div class="business-map-sheet__actions">
                ${telHref ? `<button type="button" class="business-map-sheet__button" data-business-map-call="${sanitizeHTML(telHref)}">전화</button>` : ''}
                <button type="button" class="business-map-sheet__button business-map-sheet__button--primary" data-business-ad-id="${sanitizeHTML(ad.id || '')}" data-business-ad-url="${sanitizeHTML(createBusinessInfoDetailPath(ad))}">상세보기</button>
            </div>
        </li>
    `;
}

function openBusinessMapOverlay(ads, position, markerElement) {
    const sheet = document.getElementById('business-map-sheet');
    if (!sheet) return;

    businessMapState.selectedMarker?.classList.remove('is-selected');
    markerElement.classList.add('is-selected');
    businessMapState.selectedMarker = markerElement;

    sheet.innerHTML = `
        <button type="button" class="business-map-sheet__close" data-business-map-sheet-close aria-label="업체 정보 닫기">×</button>
        <ul class="business-map-sheet__list">${sortBusinessDirectoryAds(ads).map(buildBusinessMapSheetItemMarkup).join('')}</ul>
    `;
    sheet.inert = false;
    sheet.classList.add('is-open');
    businessMapState.map.panTo(position);
}

function getBusinessMapGeolocationErrorMessage(error) {
    if (error?.code === 1) return '위치 권한이 거부되었습니다. 브라우저 설정에서 위치 권한을 허용해주세요.';
    if (error?.code === 3) return '현재 위치를 확인하는 데 시간이 너무 오래 걸립니다. 다시 시도해주세요.';
    return '현재 위치를 확인하지 못했습니다. 잠시 후 다시 시도해주세요.';
}

function moveBusinessMapToMyLocation() {
    const button = document.getElementById('business-map-locate');
    if (!navigator.geolocation) {
        alert('이 브라우저에서는 현재 위치 기능을 지원하지 않습니다.');
        return;
    }
    if (!businessMapState.map || !window.kakao?.maps) return;

    button?.classList.add('is-loading');
    navigator.geolocation.getCurrentPosition((result) => {
        button?.classList.remove('is-loading');
        const maps = window.kakao.maps;
        const position = new maps.LatLng(result.coords.latitude, result.coords.longitude);

        if (!businessMapState.myLocationOverlay) {
            const dot = document.createElement('div');
            dot.className = 'business-map-my-location';
            businessMapState.myLocationOverlay = new maps.CustomOverlay({
                position,
                content: dot,
                xAnchor: 0.5,
                yAnchor: 0.5,
                zIndex: 1
            });
        }
        businessMapState.myLocationOverlay.setPosition(position);
        businessMapState.myLocationOverlay.setMap(businessMapState.map);
        businessMapState.map.setLevel(5);
        businessMapState.map.panTo(position);
    }, (error) => {
        button?.classList.remove('is-loading');
        alert(getBusinessMapGeolocationErrorMessage(error));
    }, { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 });
}

function bindBusinessMapSheetEvents() {
    document.getElementById('business-map-locate')?.addEventListener('click', moveBusinessMapToMyLocation);

    const sheet = document.getElementById('business-map-sheet');
    sheet?.addEventListener('click', (event) => {
        if (event.target.closest('[data-business-map-sheet-close]')) {
            closeBusinessMapOverlay();
            return;
        }

        const callButton = event.target.closest('[data-business-map-call]');
        if (callButton) {
            // 전화번호는 상세페이지와 동일하게 로그인 회원에게만 연결한다.
            if (!requireBusinessInfoListClickAuth()) return;
            window.location.href = callButton.dataset.businessMapCall;
            return;
        }

        navigateToBusinessInfoDetail(event.target.closest('[data-business-ad-id]'));
    });
}

async function renderBusinessDirectoryMap() {
    const canvas = document.getElementById('business-map-canvas');
    if (!canvas || !businessMapState.isOpen) return;

    const renderId = ++businessMapState.renderId;
    const maps = await loadKakaoMapScript().catch(() => null);
    if (renderId !== businessMapState.renderId) return;

    if (!maps) {
        setBusinessMapStatus('지도를 불러오지 못했습니다. 다시 시도해주세요.');
        return;
    }

    if (!businessMapState.map) {
        businessMapState.map = new maps.Map(canvas, {
            center: new maps.LatLng(BUSINESS_MAP_DEFAULT_CENTER.lat, BUSINESS_MAP_DEFAULT_CENTER.lng),
            level: BUSINESS_MAP_DEFAULT_LEVEL
        });
        maps.event.addListener(businessMapState.map, 'click', closeBusinessMapOverlay);
        hideKakaoMapChrome(canvas);
        businessMapState.clusterers = createBusinessMapClusterers(maps);
    }
    resizeBusinessMap();

    const mapAds = getBusinessMapAds(businessDirectoryAds);
    setBusinessMapStatus(mapAds.length ? '업체 위치를 불러오는 중입니다.' : '', { persist: true });

    const points = await Promise.all(mapAds.map(async (ad) => ({
        ad,
        coords: await geocodeBusinessMapAddress(maps, String(ad.businessAddress).trim())
    })));
    if (renderId !== businessMapState.renderId) return;

    clearBusinessMapMarkers();

    // 같은 주소(좌표)의 업체는 마커 하나로 묶어 하단 카드에서 함께 보여준다.
    const groups = new Map();
    points.forEach(({ ad, coords }) => {
        if (!coords) return;
        const key = `${coords.lat},${coords.lng}`;
        if (!groups.has(key)) groups.set(key, { coords, ads: [] });
        groups.get(key).ads.push(ad);
    });

    if (!groups.size) {
        setBusinessMapStatus('지도에 표시할 업체가 없습니다.');
        return;
    }

    const bounds = new maps.LatLngBounds();
    groups.forEach(({ coords, ads }) => {
        const position = new maps.LatLng(coords.lat, coords.lng);
        const markerElement = buildBusinessMapMarkerElement(ads, () => openBusinessMapOverlay(ads, position, markerElement));
        const clusterer = businessMapState.clusterers[getBusinessMapClusterPlan(ads)] || null;
        const marker = new maps.CustomOverlay({
            map: clusterer ? null : businessMapState.map,
            position,
            content: markerElement,
            xAnchor: 0.5,
            yAnchor: 1,
            // 겹칠 때 프리미엄 > 플러스 > 베이직 순으로 위에 보이게 한다.
            zIndex: 4 - getBusinessDirectoryPlanRank(getBusinessMapTopAd(ads)),
            clickable: true
        });
        businessMapState.markers.push(marker);
        clusterer?.addMarker(marker, true);
        bounds.extend(position);
    });
    Object.values(businessMapState.clusterers).forEach((clusterer) => clusterer?.redraw());

    if (groups.size === 1) {
        businessMapState.map.setLevel(4);
        businessMapState.map.setCenter(bounds.getSouthWest());
    } else {
        businessMapState.map.setBounds(bounds, 60, 40, 40, 40);
    }

    setBusinessMapStatus('');
}

function bindBusinessMapToggle() {
    const toggle = document.getElementById('business-map-toggle');
    const panel = document.getElementById('business-map-panel');
    const label = document.getElementById('business-map-toggle-label');
    if (!toggle || !panel) return;

    const card = panel.closest('.business-directory-card');
    const canvas = document.getElementById('business-map-canvas');

    // 지도 시작 위치부터 하단 메뉴 바로 위까지 남은 화면을 모두 채운다.
    const syncMapHeight = () => {
        if (!canvas) return;
        const bottomNav = document.querySelector('.bottom-nav-footer:not(.hidden)');
        const bottomNavHeight = bottomNav ? bottomNav.getBoundingClientRect().height : 0;
        const panelTop = panel.getBoundingClientRect().top + window.scrollY;
        const height = Math.max(320, Math.floor(window.innerHeight - panelTop - bottomNavHeight));
        canvas.style.height = `${height}px`;
        resizeBusinessMap();
    };

    window.addEventListener('resize', () => {
        if (businessMapState.isOpen) syncMapHeight();
    });

    toggle.addEventListener('click', () => {
        businessMapState.isOpen = !businessMapState.isOpen;
        panel.classList.toggle('hidden', !businessMapState.isOpen);
        // 지도 보기 중에는 필터는 유지하고 업체 목록 영역만 지도로 바꾼다.
        card?.classList.toggle('is-map-view', businessMapState.isOpen);
        if (businessMapState.isOpen) {
            window.scrollTo(0, 0);
            syncMapHeight();
        }
        toggle.classList.toggle('is-active', businessMapState.isOpen);
        toggle.setAttribute('aria-expanded', String(businessMapState.isOpen));
        toggle.setAttribute('aria-label', businessMapState.isOpen ? '업체 목록으로 보기' : '지도로 보기');
        if (label) label.textContent = businessMapState.isOpen ? '목록' : '지도';

        if (businessMapState.isOpen) {
            renderBusinessDirectoryMap();
        } else {
            businessMapState.renderId += 1;
            closeBusinessMapOverlay();
        }
    });
}

function buildBusinessAddress(postcodeResult) {
    const roadAddress = String(postcodeResult?.roadAddress || '').trim();
    const jibunAddress = String(postcodeResult?.jibunAddress || '').trim();
    const extraAddress = [
        String(postcodeResult?.bname || '').trim(),
        String(postcodeResult?.buildingName || '').trim()
    ].filter(Boolean).join(', ');

    if (roadAddress) {
        return extraAddress ? `${roadAddress} (${extraAddress})` : roadAddress;
    }

    return jibunAddress;
}

async function openBusinessAddressSearch() {
    await loadKakaoPostcodeScript();

    const addressInput = document.getElementById('business-address');
    const addressDetailInput = document.getElementById('business-address-detail');
    if (!addressInput) return;

    new window.daum.Postcode({
        oncomplete(data) {
            const selectedAddress = buildBusinessAddress(data);
            if (!selectedAddress) return;
            addressInput.value = selectedAddress;
            addressDetailInput?.focus();
            updateBusinessActionButtons();
        }
    }).open();
}

function normalizeBusinessDirectoryAdPlan(plan) {
    const normalized = String(plan || '').trim().toLowerCase();
    if (['basic', 'plus', 'premium'].includes(normalized)) return normalized;
    if (normalized === 'normal') return 'basic';
    return '';
}


function getBusinessDirectoryCumulativeAdDays(ad) {
    const explicitDays = Number(ad?.cumulativeAdDays ?? ad?.cumulative_ad_days ?? ad?.authorAdvertiserAdDays ?? 0);
    if (Number.isFinite(explicitDays) && explicitDays > 0) return Math.floor(explicitDays);

    const activatedAt = new Date(ad?.activatedAt || ad?.activated_at || 0).getTime();
    const isActive = Boolean(ad?.isCurrentlyVisible || ad?.isActive || ad?.activatedUntil || ad?.activated_until);
    if (!isActive || !Number.isFinite(activatedAt) || activatedAt <= 0) return 0;

    const elapsedDays = Math.floor((Date.now() - activatedAt) / (24 * 60 * 60 * 1000)) + 1;
    return Number.isFinite(elapsedDays) && elapsedDays > 0 ? elapsedDays : 1;
}


function resolveBusinessDirectoryAdvertiserRankLabel(ad = {}) {
    const levels = [
        { emoji: '🌱', title: '미광고', minDays: 0 },
        { emoji: '🥉', title: '브론즈', minDays: 1 },
        { emoji: '🥈', title: '실버', minDays: 91 },
        { emoji: '🥇', title: '골드', minDays: 181 },
        { emoji: '💠', title: '플래티넘', minDays: 361 },
        { emoji: '💎', title: '다이아', minDays: 721 },
        { emoji: '👑', title: '레전드', minDays: 1441 }
    ];

    const explicit = String(ad?.authorAdvertiserLevelLabel || ad?.advertiserLevelLabel || '').trim();
    const explicitLevel = levels.find((level) => explicit.includes(level.emoji) || explicit.includes(level.title));
    if (explicitLevel) return explicitLevel.emoji;

    const cumulativeAdDays = getBusinessDirectoryCumulativeAdDays(ad);
    return levels.reduce((current, level) => (cumulativeAdDays >= level.minDays ? level : current), levels[0]).emoji;
}

function getBusinessDirectoryManagerDisplayName(ad = {}) {
    return String(ad.managerName || ad.profileManagerName || ad.ownerNickname || ad.authorNickname || ad.nickname || '담당자').trim() || '담당자';
}

function buildBusinessDirectoryAdvertiserMeta(ad = {}) {
    const rankLabel = resolveBusinessDirectoryAdvertiserRankLabel(ad);
    const managerName = sanitizeHTML(getBusinessDirectoryManagerDisplayName(ad));
    const cumulativeAdDays = getBusinessDirectoryCumulativeAdDays(ad).toLocaleString('ko-KR');
    return `${rankLabel} <strong class="business-directory-manager-nickname">${managerName}</strong> · ${cumulativeAdDays}일째 광고중`;
}

function isBusinessDirectoryNewAd(ad) {
    return getBusinessDirectoryCumulativeAdDays(ad) < 30;
}

function getBusinessDirectoryPlanRank(ad) {
    const planType = normalizeBusinessDirectoryAdPlan(ad?.planType || ad?.adPlan || ad?.plan || ad?.businessAdPlan || ad?.businessPlan);
    if (planType === 'premium') return 0;
    if (planType === 'plus') return 1;
    return 2;
}

function getBusinessDirectoryTimestamp(value) {
    const timestamp = new Date(value || 0).getTime();
    return Number.isFinite(timestamp) ? timestamp : 0;
}

function sortBusinessDirectoryAds(ads) {
    return [...ads].sort((left, right) => {
        const planDiff = getBusinessDirectoryPlanRank(left) - getBusinessDirectoryPlanRank(right);
        if (planDiff !== 0) return planDiff;

        const jumpedDiff = getBusinessDirectoryTimestamp(right?.jumpedAt || right?.jumped_at) - getBusinessDirectoryTimestamp(left?.jumpedAt || left?.jumped_at);
        if (jumpedDiff !== 0) return jumpedDiff;

        return Number(right?.id || 0) - Number(left?.id || 0);
    });
}

function renderBusinessAds(ads) {
    const list = document.getElementById('business-directory-list');
    const empty = document.getElementById('business-directory-empty');
    if (!list || !empty) return;

    businessDirectoryAds = Array.isArray(ads) ? sortBusinessDirectoryAds(ads) : [];
    closeBusinessProfileModal();

    if (!businessDirectoryAds.length) {
        list.innerHTML = '';
        empty.classList.remove('hidden');
        return;
    }

    empty.classList.add('hidden');
    list.innerHTML = businessDirectoryAds.map((ad, index) => {
        const detailUrl = sanitizeHTML(createBusinessInfoDetailPath(ad));
        return BusinessDirectoryItem.render(ad, {
            index,
            attributes: (item) => `data-business-ad-id="${sanitizeHTML(item.id || '')}" data-business-ad-url="${detailUrl}" data-business-ad-view-count="${Number(item.viewCount || 0)}"`
        });
    }).join('');
}

function normalizeBusinessProfileLinkUrl(value) {
    const rawValue = String(value || '').trim();
    if (!rawValue || rawValue === '#') return '';

    try {
        const url = new URL(rawValue, window.location.origin);
        if (!['http:', 'https:'].includes(url.protocol)) return '';
        return url.href;
    } catch (error) {
        return '';
    }
}

function sanitizeBusinessRichText(value) {
    const rawValue = String(value || '').trim();
    if (!rawValue) return '';

    if (!/<[a-z][\s\S]*>/i.test(rawValue)) {
        return sanitizeHTML(rawValue).replace(/\n/g, '<br>');
    }

    const template = document.createElement('template');
    template.innerHTML = rawValue;
    const allowedTags = new Set(['P', 'BR', 'STRONG', 'B', 'EM', 'I', 'U', 'S', 'UL', 'OL', 'LI', 'BLOCKQUOTE', 'H1', 'H2', 'H3', 'SPAN', 'A', 'IMG']);
    const allowedClasses = new Set([
        'ql-align-center',
        'ql-align-right',
        'ql-align-justify',
        'ql-size-small',
        'ql-size-large',
        'ql-size-huge'
    ]);
    const allowedStyleProperties = new Set(['color', 'background-color', 'text-align', 'width', 'max-width', 'height', 'display']);

    const normalizeSafeStyleValue = (property, value) => {
        const normalizedValue = String(value || '').trim();
        if (!normalizedValue || /url\s*\(|expression\s*\(|javascript:/i.test(normalizedValue)) return '';

        if (['width', 'max-width'].includes(property)) {
            const percentMatch = normalizedValue.match(/^(\d{1,3})(?:\.\d+)?%$/u);
            if (!percentMatch) return '';
            const width = Number(percentMatch[1]);
            return Number.isFinite(width) && width >= 20 && width <= 100 ? `${width}%` : '';
        }
        if (property === 'height') return normalizedValue.toLowerCase() === 'auto' ? 'auto' : '';
        if (property === 'display') return ['block', 'inline-block'].includes(normalizedValue.toLowerCase()) ? normalizedValue.toLowerCase() : '';
        if (property === 'text-align') {
            return ['left', 'center', 'right', 'justify'].includes(normalizedValue.toLowerCase()) ? normalizedValue.toLowerCase() : '';
        }

        const isSafeColorValue = /^#[0-9a-f]{3,8}$/i.test(normalizedValue)
            || /^rgba?\(\s*\d{1,3}\s*,\s*\d{1,3}\s*,\s*\d{1,3}(?:\s*,\s*(?:0|1|0?\.\d+))?\s*\)$/i.test(normalizedValue)
            || /^hsla?\(\s*\d{1,3}(?:deg)?\s*,\s*\d{1,3}%\s*,\s*\d{1,3}%(?:\s*,\s*(?:0|1|0?\.\d+))?\s*\)$/i.test(normalizedValue)
            || /^[a-z]+$/i.test(normalizedValue);

        return isSafeColorValue ? normalizedValue : '';
    };

    const applySafeRichTextAttributes = (sourceNode, targetElement) => {
        const safeClasses = String(sourceNode.getAttribute('class') || '')
            .split(/\s+/)
            .filter((className) => allowedClasses.has(className));
        if (safeClasses.length) targetElement.setAttribute('class', safeClasses.join(' '));

        const style = String(sourceNode.getAttribute('style') || '');
        const safeStyles = style.split(';').reduce((styles, declaration) => {
            const separatorIndex = declaration.indexOf(':');
            if (separatorIndex === -1) return styles;

            const property = declaration.slice(0, separatorIndex).trim().toLowerCase();
            if (!allowedStyleProperties.has(property)) return styles;

            const value = normalizeSafeStyleValue(property, declaration.slice(separatorIndex + 1));
            if (value) styles.push(`${property}: ${value}`);
            return styles;
        }, []);
        if (safeStyles.length) targetElement.setAttribute('style', safeStyles.join('; '));
    };

    const sanitizeNode = (node) => {
        if (node.nodeType === Node.TEXT_NODE) {
            return document.createTextNode(node.textContent || '');
        }

        if (node.nodeType !== Node.ELEMENT_NODE) {
            return document.createDocumentFragment();
        }

        const tagName = node.tagName.toUpperCase();
        if (!allowedTags.has(tagName)) {
            const fragment = document.createDocumentFragment();
            node.childNodes.forEach((child) => fragment.appendChild(sanitizeNode(child)));
            return fragment;
        }

        const element = document.createElement(tagName.toLowerCase());
        applySafeRichTextAttributes(node, element);
        if (tagName === 'A') {
            const href = normalizeBusinessProfileLinkUrl(node.getAttribute('href') || '');
            if (href) {
                element.setAttribute('href', href);
                element.setAttribute('target', '_blank');
                element.setAttribute('rel', 'noopener noreferrer');
            }
        }
        if (tagName === 'IMG') {
            const src = String(node.getAttribute('src') || '').trim();
            const isSafeImage = /^https?:\/\//i.test(src) || /^data:image\//i.test(src) || src.startsWith('/');
            if (!isSafeImage) return document.createDocumentFragment();
            element.setAttribute('src', src);
            element.setAttribute('alt', node.getAttribute('alt') || '업체프로필 상세 이미지');
            element.setAttribute('loading', 'lazy');
        }

        node.childNodes.forEach((child) => element.appendChild(sanitizeNode(child)));
        return element;
    };

    const fragment = document.createDocumentFragment();
    template.content.childNodes.forEach((child) => fragment.appendChild(sanitizeNode(child)));

    const container = document.createElement('div');
    container.appendChild(fragment);
    const sanitized = container.innerHTML.trim();
    if (sanitized) return sanitized;

    return sanitizeHTML(rawValue).replace(/\n/g, '<br>');
}

function getBusinessProfileTitle(ad) {
    const regionLabel = sanitizeHTML(ad?.region || '지역미지정');
    const businessName = sanitizeHTML(ad?.businessName || ad?.companyName || ad?.ownerNickname || '업소');
    const title = sanitizeHTML(ad?.title || '업체정보');
    return `[${regionLabel}-${businessName}] ${title}`;
}

function getBusinessProfileTelHref(contact) {
    const digits = String(contact || '').replace(/[^0-9+]/g, '');
    if (!digits || digits.length < 8) return '';
    return `tel:${digits}`;
}

function getBusinessProfileTelegramHref(telegramId) {
    const username = String(telegramId || '').trim().replace(/^@+/, '');
    if (!username) return '';
    return `https://t.me/${encodeURIComponent(username)}`;
}

function normalizeBooleanFlag(value) {
    if (typeof value === 'boolean') return value;
    if (typeof value === 'number') return value === 1;
    return ['1', 'true', 'y', 'yes', 'on'].includes(String(value || '').trim().toLowerCase());
}

function buildBusinessProfileInfoRow(label, value, icon, className = '') {
    const rowClass = ['business-profile-info-item', className].filter(Boolean).join(' ');
    return `<div class="${rowClass}"><dt><span aria-hidden="true">${icon}</span>${label}</dt><dd>${value}</dd></div>`;
}

function buildBusinessProfileInfoPair(firstRow, secondRow) {
    return `<div class="business-profile-info-pair">${firstRow}${secondRow}</div>`;
}

function buildBusinessProfileContactInfoGroup(managerContact, ad) {
    const managerContactHref = getBusinessProfileTelHref(ad?.managerContact);
    const contactItems = [
        {
            label: '연락처',
            value: managerContactHref
                ? `<a href="${managerContactHref}" aria-label="${managerContact} 전화하기">${managerContact}</a>`
                : managerContact,
            icon: '📞'
        }
    ];
    const kakaoTalkId = String(ad?.kakaoTalkId || '').trim();
    const telegramId = String(ad?.telegramId || '').trim();
    const telegramHref = getBusinessProfileTelegramHref(telegramId);

    if (kakaoTalkId) {
        contactItems.push({ label: '카카오톡', value: sanitizeHTML(kakaoTalkId), icon: '💬' });
    }
    if (telegramHref) {
        contactItems.push({
            label: '텔레그램',
            value: `<a href="${telegramHref}" target="_blank" rel="noopener noreferrer">${sanitizeHTML(telegramId)}</a>`,
            icon: '✈️'
        });
    }

    const contactMarkup = contactItems.map((item) => `
        <span class="business-profile-contact-item">
            <span class="business-profile-contact-label"><span aria-hidden="true">${item.icon}</span>${item.label}</span>
            <span class="business-profile-contact-value">${item.value}</span>
        </span>
    `).join('');

    return `<div class="business-profile-info-item business-profile-info-item--contact"><dd>${contactMarkup}</dd></div>`;
}

function buildBusinessProfileMapMarkup(ad) {
    const businessAddress = String(ad?.businessAddress || '').trim();
    const businessAddressDetail = String(ad?.businessAddressDetail || '').trim();
    const shouldShowMap = normalizeBooleanFlag(ad?.showBusinessAddressMap) && businessAddress;

    if (!shouldShowMap) return '';

    const fullAddress = [businessAddress, businessAddressDetail].filter(Boolean).join(' ');

    return `
        <section class="business-profile-location-section" aria-label="위치정보">
            <h3>위치정보</h3>
            <div class="business-profile-location">
                <div class="business-profile-mini-map" title="${sanitizeHTML(fullAddress)} 카카오맵 미니맵" data-kakao-map-address="${sanitizeHTML(businessAddress)}" data-kakao-map-display-address="${sanitizeHTML(fullAddress)}">${buildKakaoMapFallbackMarkup(fullAddress, '카카오맵 미니맵을 불러오는 중입니다.')}</div>
                <p class="business-profile-map-address">${sanitizeHTML(fullAddress)}</p>
            </div>
        </section>
    `;
}

function hasBusinessProfileVisitVerification(ad) {
    return normalizeBooleanFlag(ad?.useVisitVerification);
}

function hasBusinessProfileStampUseEvent(ad) {
    return normalizeBooleanFlag(ad?.useStampEvent) && getBusinessProfileStampEventCount(ad) > 0;
}

function hasBusinessProfileStampEvent(ad) {
    return hasBusinessProfileVisitVerification(ad) || hasBusinessProfileStampUseEvent(ad);
}

function isRegularMemberForBusinessEvent(user) {
    if (!user) return false;
    const role = String(user.role || '').toUpperCase();
    const memberType = String(user.memberType || user.member_type || user.accountType || '').toUpperCase();
    return role === 'MEMBER' && memberType === 'MEMBER';
}

function getBusinessProfileStampEventCount(ad) {
    return Math.max(0, Number(ad?.stampEventCount || 0));
}

function buildBusinessProfileAdditionalInfoMarkup(ad) {
    const useVisitVerification = hasBusinessProfileVisitVerification(ad);
    const useStampUseEvent = hasBusinessProfileStampUseEvent(ad);
    const stampEventDescription = sanitizeHTML(String(ad?.stampEventDescription || '').trim());
    const stampEventCount = getBusinessProfileStampEventCount(ad);
    const stampEventCountLabel = stampEventCount.toLocaleString('ko-KR');
    const stampRows = [];
    const infoRows = [];

    if (useVisitVerification) {
        stampRows.push(`
                <div class="business-profile-stamp-summary-row">
                    <button type="button" class="business-profile-stamp-summary-label" data-business-profile-stamp-guide="visit" aria-label="방문 인증 안내 보기">방문 인증시</button>
                    <span class="business-profile-stamp-summary-value">스탬프 1개 지급</span>
                </div>`);
    }
    if (useStampUseEvent && stampEventDescription) {
        stampRows.push(`
                <div class="business-profile-stamp-summary-row">
                    <button type="button" class="business-profile-stamp-summary-label" data-business-profile-stamp-guide="stamp" aria-label="스탬프 ${stampEventCountLabel}개 사용 안내 보기">스탬프 ${stampEventCountLabel}개 사용시</button>
                    <span class="business-profile-stamp-summary-value">${stampEventDescription}</span>
                </div>`);
    }
    if (stampRows.length) {
        infoRows.push(buildBusinessProfileInfoRow(
            '스탬프 이벤트',
            `<div class="business-profile-stamp-summary">${stampRows.join('')}
            </div>`,
            '🎟️',
            'business-profile-info-item--stamp'
        ));
    }
    if (!infoRows.length) return '';

    return infoRows.join('');
}

function openBusinessProfileEventModal(ad) {
    const modal = document.getElementById('business-profile-event-modal');
    const title = document.getElementById('business-profile-event-modal-title');
    const description = document.getElementById('business-profile-event-modal-description');
    const actions = document.getElementById('business-profile-event-modal-actions');
    const stampUseButton = document.getElementById('business-profile-stamp-use-button');
    const visitVerificationButton = document.getElementById('business-profile-visit-verification-button');
    if (!modal) return;

    const stampEventCount = getBusinessProfileStampEventCount(ad);
    if (title) title.textContent = '스탬프 이벤트';
    if (description) {
        description.textContent = `광고담당자 승인시\n방문인증 = 스탬프 1개 지급\n스탬프 사용 = 설정 갯수만큼 차감됩니다.\n${BUSINESS_PROFILE_VISIT_LIMIT_GUIDE}`;
    }
    actions?.classList.remove('hidden');
    visitVerificationButton?.classList.toggle('hidden', !hasBusinessProfileVisitVerification(ad));
    stampUseButton?.classList.toggle('hidden', !hasBusinessProfileStampUseEvent(ad));
    if (stampUseButton) {
        stampUseButton.textContent = `스탬프 사용 ${stampEventCount.toLocaleString('ko-KR')}개`;
        stampUseButton.setAttribute('aria-label', `스탬프 ${stampEventCount.toLocaleString('ko-KR')}개 사용`);
    }

    modal.classList.remove('hidden');
    document.body.classList.add('business-profile-modal-open');
}

function openBusinessProfileStampGuideModal(guideType) {
    const modal = document.getElementById('business-profile-event-modal');
    const title = document.getElementById('business-profile-event-modal-title');
    const description = document.getElementById('business-profile-event-modal-description');
    const actions = document.getElementById('business-profile-event-modal-actions');
    const guideMessage = BUSINESS_PROFILE_STAMP_GUIDE_MESSAGES[guideType];
    if (!modal || !guideMessage) return;

    if (title) title.textContent = '스탬프 이벤트 안내';
    if (description) description.textContent = guideMessage;
    actions?.classList.add('hidden');

    modal.classList.remove('hidden');
    document.body.classList.add('business-profile-modal-open');
}

async function submitBusinessProfileStampEventRequest(requestType) {
    if (!Auth.isAuthenticated()) {
        alert('로그인 후 신청할 수 있습니다.');
        window.location.href = '/login';
        return;
    }

    const ad = currentBusinessProfileAd;
    if (!ad?.id) {
        alert('업체정보를 확인할 수 없습니다.');
        return;
    }

    const currentUser = Auth.getUser();
    if (currentUser && !isRegularMemberForBusinessEvent(currentUser)) {
        alert('광고 이벤트는 일반 회원만 참여할 수 있습니다.');
        return;
    }

    const label = requestType === 'VISIT_VERIFICATION' ? '방문인증' : '스탬프사용';
    const requiredStamps = getBusinessProfileStampEventCount(ad);
    if (requestType === 'STAMP_USE') {
        try {
            const stampResponse = await APIClient.get('/users/me/stamps', { limit: 1 });
            const totalStamps = Number(stampResponse?.totalStamps || 0);
            if (totalStamps < requiredStamps) {
                alert(`보유 스탬프가 부족합니다. 필요 스탬프: ${requiredStamps.toLocaleString('ko-KR')}개 / 보유 스탬프: ${totalStamps.toLocaleString('ko-KR')}개`);
                return;
            }
        } catch (error) {
            alert(error.message || '보유 스탬프를 확인하지 못했습니다.');
            return;
        }
    }
    if (!window.confirm(`${label}을 신청하시겠습니까?`)) return;

    try {
        await APIClient.post(`/users/me/business-ads/${encodeURIComponent(ad.id)}/stamp-event-requests`, { requestType });
        alert(`${label} 신청이 접수되었습니다. 광고담당자 승인 후 반영됩니다.`);
        closeBusinessProfileEventModal();
    } catch (error) {
        alert(error.message || `${label} 신청에 실패했습니다.`);
    }
}

function closeBusinessProfileEventModal() {
    const modal = document.getElementById('business-profile-event-modal');
    modal?.classList.add('hidden');
    document.body.classList.remove('business-profile-modal-open');
}

function closeBusinessProfileModal() {
    document.body.classList.remove('business-profile-modal-open');
}

function getBusinessProfileDisclosureItems(ad) {
    const registeredBusinessName = String(ad?.businessDisclosureName || ad?.companyName || '').trim();
    const registeredBusinessOwner = String(ad?.businessDisclosureOwner || ad?.profileManagerName || '').trim();
    const registeredBusinessAddress = String(ad?.businessAddress || '').trim();
    const registeredBusinessAddressDetail = String(ad?.businessAddressDetail || '').trim();

    return [
        ['사업자상호', registeredBusinessName],
        ['사업자주소', registeredBusinessAddress],
        ['상세주소', registeredBusinessAddressDetail],
        ['사업자대표', registeredBusinessOwner]
    ].filter(([, value]) => value);
}

function buildBusinessProfileDisclosureMarkup(ad) {
    const disclosureItems = getBusinessProfileDisclosureItems(ad);
    if (!disclosureItems.length) return '';

    return `
        <figure class="business-profile-welcome-banner">
            <div class="business-profile-welcome-banner-frame">
                <img src="/src/assets/image/business-profile-welcome-banner.png" alt="안녕하세요 미드나잇맨즈보고 전화드렸어요" loading="lazy" decoding="async">
            </div>
        </figure>
        <section class="business-profile-disclosure" aria-label="사업자정보">
            <dl>
                ${disclosureItems.map(([label, value]) => `
                    <div class="business-profile-disclosure-row">
                        <dt>${sanitizeHTML(label)}</dt>
                        <dd>${sanitizeHTML(value)}</dd>
                    </div>
                `).join('')}
            </dl>
        </section>
    `;
}

function buildBusinessProfileDetailMarkup(ad) {
    const regionLabel = sanitizeHTML(ad.region || '지역미지정');
    const district = sanitizeHTML(ad.district || '선택');
    const category = sanitizeHTML(ad.category || '선택');
    const businessName = sanitizeHTML(ad.businessName || ad.companyName || ad.ownerNickname || '업소');
    const managerName = sanitizeHTML(ad.managerName || ad.profileManagerName || ad.ownerNickname || '담당자');
    const managerContact = sanitizeHTML(ad.managerContact || '연락처');
    const openHour = sanitizeHTML(ad.openHour || '시간선택');
    const closeHour = sanitizeHTML(ad.closeHour || '시간선택');
    const viewCount = Number(ad.viewCount || 0).toLocaleString('ko-KR');
    const imageUrl = sanitizeHTML(ad.imageUrl || BUSINESS_DIRECTORY_DEFAULT_IMAGE_URL);
    const description = sanitizeBusinessRichText(ad.description || '');
    const contactInfoGroup = buildBusinessProfileContactInfoGroup(managerContact, ad);
    const mapMarkup = buildBusinessProfileMapMarkup(ad);
    const additionalInfoMarkup = buildBusinessProfileAdditionalInfoMarkup(ad);
    const externalUrl = normalizeBusinessProfileLinkUrl(ad.linkUrl || '');
    const profileTitle = getBusinessProfileTitle(ad);

    return `
        <article class="business-profile-standalone">
            <div class="business-profile-hero">
                <div class="business-profile-image-frame">
                    <img class="business-profile-image-blur" src="${imageUrl}" alt="" aria-hidden="true" loading="eager" decoding="async" onerror="this.onerror=null;this.src='${BUSINESS_DIRECTORY_DEFAULT_IMAGE_URL}';">
                    <img class="business-profile-image" src="${imageUrl}" alt="${profileTitle} 대표이미지" onerror="this.onerror=null;this.src='${BUSINESS_DIRECTORY_DEFAULT_IMAGE_URL}';">
                </div>
                <div class="business-profile-summary">
                    <p class="business-profile-eyebrow">${regionLabel} ${district} · ${category}</p>
                    <h2>${profileTitle}</h2>
                    <div class="business-profile-stats">
                        <span>영업시간 ${openHour} ~ ${closeHour}</span>
                        <span>조회수 ${viewCount}</span>
                    </div>
                </div>
            </div>
            <dl class="business-profile-info">
                ${buildBusinessProfileInfoPair(
                    buildBusinessProfileInfoRow('업체명', businessName, '🏢'),
                    buildBusinessProfileInfoRow('담당자', managerName, '👤')
                )}
                ${buildBusinessProfileInfoPair(
                    buildBusinessProfileInfoRow('지역', `${regionLabel} ${district}`, '📍'),
                    buildBusinessProfileInfoRow('업종', category, '🏷️')
                )}
                ${contactInfoGroup}
                ${additionalInfoMarkup}
            </dl>
            ${mapMarkup}
            <section class="business-profile-description" aria-label="업체 상세정보">
                <h3>상세정보</h3>
                <div class="business-profile-description-content">${description || '<p>등록된 상세정보가 없습니다.</p>'}</div>
            </section>
            ${externalUrl ? `<a class="business-profile-link btn btn-primary" href="${sanitizeHTML(externalUrl)}" target="_blank" rel="noopener noreferrer">업체 링크 열기</a>` : ''}
            ${buildBusinessProfileDisclosureMarkup(ad)}
        </article>
    `;
}


function upsertBusinessHeadMeta(selector, attributes) {
    let element = document.head.querySelector(selector);
    if (!element) {
        element = document.createElement('meta');
        document.head.appendChild(element);
    }
    Object.entries(attributes).forEach(([key, value]) => element.setAttribute(key, value));
}

function upsertBusinessCanonical(href) {
    let canonical = document.head.querySelector('link[rel="canonical"]');
    if (!canonical) {
        canonical = document.createElement('link');
        canonical.setAttribute('rel', 'canonical');
        document.head.appendChild(canonical);
    }
    canonical.setAttribute('href', href);
}

function updateBusinessProfileSeo(ad) {
    // 직접 진입한 페이지는 서버가 만든 검색용 제목·설명을 유지합니다. (사이트 안에서 이동하면 라우터가 이 표시를 지웁니다)
    if (document.head.querySelector('script[data-seo-jsonld="server"]')) return;

    const title = getBusinessProfileTitle(ad);
    const descriptionSource = String(ad?.description || '').replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
    const description = descriptionSource.slice(0, 140) || `${[ad?.region, ad?.district, ad?.category].filter(Boolean).join(' ')} ${title} 업체정보를 확인하세요.`.trim();
    const pageTitle = `${title} | 미드나잇 맨즈`;
    const canonicalUrl = new URL(createBusinessInfoDetailPath(ad), window.location.origin);

    document.title = pageTitle;
    upsertBusinessHeadMeta('meta[name="description"]', { name: 'description', content: description });
    upsertBusinessHeadMeta('meta[property="og:title"]', { property: 'og:title', content: pageTitle });
    upsertBusinessHeadMeta('meta[property="og:description"]', { property: 'og:description', content: description });
    upsertBusinessHeadMeta('meta[property="og:url"]', { property: 'og:url', content: canonicalUrl.toString() });
    upsertBusinessHeadMeta('meta[name="twitter:title"]', { name: 'twitter:title', content: pageTitle });
    upsertBusinessHeadMeta('meta[name="twitter:description"]', { name: 'twitter:description', content: description });
    upsertBusinessCanonical(canonicalUrl.toString());
}

function syncBusinessProfileUrl(ad) {
    if (!ad?.id || !ad?.title) return;
    const canonicalPath = createBusinessInfoDetailPath(ad);
    if (window.location.pathname !== canonicalPath) {
        window.history.replaceState(window.history.state, '', canonicalPath);
    }
}

function openBusinessProfileModal(ad) {
    if (!ad?.id) return;
    window.location.href = createBusinessInfoDetailPath(ad);
}

async function initBusinessProfileDetailPage() {
    const detail = document.getElementById('business-profile-detail');
    const callFooter = document.getElementById('business-profile-call-footer');
    const callBar = document.getElementById('business-profile-call-bar');
    const visitButton = document.getElementById('business-profile-visit-button');
    const callButton = document.getElementById('business-profile-call-button');
    if (!detail) return;

    const adId = window.location.pathname.split('/').filter(Boolean).pop();
    if (!adId || adId === 'business-info') {
        detail.innerHTML = '<p class="text-muted">유효하지 않은 업체정보입니다.</p>';
        return;
    }

    try {
        const response = await APIClient.get(`/live/business-ads/${encodeURIComponent(adId)}`);
        const ad = response?.content;
        if (!ad) throw new Error('업체정보를 찾을 수 없습니다.');
        currentBusinessProfileAd = ad;
        syncBusinessProfileUrl(ad);
        updateBusinessProfileSeo(ad);

        detail.innerHTML = buildBusinessProfileDetailMarkup(ad);
        detail.querySelectorAll('[data-business-profile-stamp-guide]').forEach((button) => {
            button.addEventListener('click', (event) => {
                event.preventDefault();
                openBusinessProfileStampGuideModal(button.dataset.businessProfileStampGuide);
            });
        });
        initializeBusinessProfileKakaoMaps(detail);
        const telHref = getBusinessProfileTelHref(ad.managerContact);
        const useStampEvent = hasBusinessProfileStampEvent(ad);
        if (telHref && callButton && visitButton && callBar) {
            visitButton.textContent = '이벤트';
            visitButton.setAttribute('aria-label', `${getBusinessProfileTitle(ad)} 이벤트`);
            visitButton.classList.toggle('hidden', !useStampEvent);
            visitButton.onclick = (event) => {
                event.preventDefault();
                openBusinessProfileEventModal(ad);
            };

            callButton.setAttribute('href', telHref);
            callButton.textContent = '전화하기';
            callButton.setAttribute('aria-label', `${getBusinessProfileTitle(ad)} 전화하기`);
            callBar.classList.remove('hidden');
            callFooter?.classList.remove('hidden');
        } else if (callBar) {
            callBar.classList.add('hidden');
            callFooter?.classList.add('hidden');
        }
    } catch (error) {
        detail.innerHTML = `<p class="text-muted">${sanitizeHTML(error.message || '업체정보를 불러오지 못했습니다.')}</p>`;
        callBar?.classList.add('hidden');
        callFooter?.classList.add('hidden');
    }
}


function requireBusinessInfoListClickAuth() {
    if (typeof Auth === 'undefined' || typeof Auth.isAuthenticated !== 'function') {
        return true;
    }

    return Auth.guardContentAccess('업체정보');
}

function navigateToBusinessInfoDetail(item) {
    if (!item || !requireBusinessInfoListClickAuth()) return;

    window.location.href = item.dataset.businessAdUrl || createBusinessInfoDetailPath(item.dataset.businessAdId);
}

function bindBusinessProfileModalEvents() {
    const list = document.getElementById('business-directory-list');
    const modal = document.getElementById('business-profile-modal');

    list?.addEventListener('click', (event) => {
        const item = event.target.closest('[data-business-ad-id]');
        if (!item) return;
        navigateToBusinessInfoDetail(item);
    });

    list?.addEventListener('keydown', (event) => {
        if (!['Enter', ' '].includes(event.key)) return;
        const item = event.target.closest('[data-business-ad-id]');
        if (!item) return;
        event.preventDefault();
        navigateToBusinessInfoDetail(item);
    });

    modal?.addEventListener('click', (event) => {
        if (event.target.closest('[data-business-profile-close]')) {
            closeBusinessProfileModal();
        }
    });

    const eventModal = document.getElementById('business-profile-event-modal');
    eventModal?.addEventListener('click', (event) => {
        if (event.target.closest('[data-business-profile-event-close]')) {
            closeBusinessProfileEventModal();
        }
    });

    document.getElementById('business-profile-visit-verification-button')?.addEventListener('click', () => {
        submitBusinessProfileStampEventRequest('VISIT_VERIFICATION');
    });

    document.getElementById('business-profile-stamp-use-button')?.addEventListener('click', () => {
        submitBusinessProfileStampEventRequest('STAMP_USE');
    });

    document.addEventListener('keydown', (event) => {
        if (event.key === 'Escape' && !modal?.classList.contains('hidden')) {
            closeBusinessProfileModal();
        }
        if (event.key === 'Escape' && !eventModal?.classList.contains('hidden')) {
            closeBusinessProfileEventModal();
        }
    });
}

function readBusinessFilters() {
    return {
        region: String(document.getElementById('business-region-filter')?.value || '').trim(),
        district: String(document.getElementById('business-district-filter')?.value || '').trim(),
        category: String(document.getElementById('business-category-filter')?.value || '').trim(),
        keyword: String(document.getElementById('business-keyword-filter')?.value || '').trim()
    };
}

function sortBusinessAreasByDefinedOrder(values, definedOrder = []) {
    const order = new Map(definedOrder.map((value, index) => [value, index]));

    return [...new Set(values.map((value) => String(value || '').trim()).filter(Boolean))]
        .sort((left, right) => {
            const leftOrder = order.has(left) ? order.get(left) : Number.MAX_SAFE_INTEGER;
            const rightOrder = order.has(right) ? order.get(right) : Number.MAX_SAFE_INTEGER;
            if (leftOrder !== rightOrder) return leftOrder - rightOrder;
            return left.localeCompare(right, 'ko-KR');
        });
}

function normalizeBusinessAdAreaAvailability(response) {
    const content = Array.isArray(response?.content) ? response.content : [];
    const districtsByRegion = {};

    content.forEach((item) => {
        const region = String(item?.region || '').trim();
        if (!region) return;

        const knownDistricts = REGION_DISTRICT_MAP[region] || [];
        const districts = Array.isArray(item?.districts)
            ? item.districts.map((district) => String(district || '').trim()).filter(Boolean)
            : [];
        districtsByRegion[region] = sortBusinessAreasByDefinedOrder(districts, knownDistricts);
    });

    const regions = sortBusinessAreasByDefinedOrder(Object.keys(districtsByRegion), Object.keys(REGION_DISTRICT_MAP));
    return { regions, districtsByRegion };
}

async function loadBusinessAdAreaAvailability() {
    try {
        const response = await APIClient.get('/live/business-ads/areas');
        businessAdAreaAvailability = normalizeBusinessAdAreaAvailability(response);
    } catch (error) {
        businessAdAreaAvailability = BUSINESS_AD_AREA_FALLBACK;
    }
}

function syncBadgeLabels() {
    const { region, district, category } = readBusinessFilters();
    const regionBadge = document.getElementById('business-region-badge-label');
    const districtBadge = document.getElementById('business-district-badge-label');
    const districtTrigger = document.getElementById('business-district-trigger');
    const categoryBadge = document.getElementById('business-category-badge-label');

    if (regionBadge) regionBadge.textContent = region ? normalizeAreaLabel(region) : '지역 전체';
    if (districtBadge) districtBadge.textContent = district ? normalizeAreaLabel(district) : '세부 지역';
    if (districtTrigger) districtTrigger.classList.toggle('hidden', !region);
    if (categoryBadge) categoryBadge.textContent = category || '업종 전체';
}

async function loadBusinessAds() {
    const { region, district, category, keyword } = readBusinessFilters();

    try {
        const response = await APIClient.get('/live/business-ads', { region, district, category, keyword });
        renderBusinessAds(Array.isArray(response?.content) ? response.content : []);
    } catch (error) {
        renderBusinessAds([]);
    }

    renderBusinessDirectoryMap();
}

function openFilterPanel(target) {
    document.querySelectorAll('.business-filter-menu').forEach((menu) => {
        menu.classList.toggle('is-open', menu.id === `business-menu-${target}`);
    });
}

function closeFilterPanels() {
    document.querySelectorAll('.business-filter-menu').forEach((menu) => menu.classList.remove('is-open'));
}

function renderFilterButtonList(container, options, selectedValue, onSelect, allLabel = '전체') {
    if (!container) return;
    container.innerHTML = [
        `<button type="button" class="business-filter-option ${selectedValue ? '' : 'is-active'}" data-value="">${allLabel}</button>`,
        ...options.map((option) => {
            const isActive = String(selectedValue) === String(option.value);
            return `<button type="button" class="business-filter-option ${isActive ? 'is-active' : ''}" data-value="${sanitizeHTML(option.value)}">${sanitizeHTML(option.label)}</button>`;
        })
    ].join('');

    container.querySelectorAll('.business-filter-option').forEach((button) => {
        button.addEventListener('click', () => onSelect(button.dataset.value || ''));
    });
}

async function bindBusinessFilterEvents() {
    const regionSelect = document.getElementById('business-region-filter');
    const districtSelect = document.getElementById('business-district-filter');
    const categorySelect = document.getElementById('business-category-filter');
    const sortSelect = document.getElementById('business-sort-filter');
    const keywordInput = document.getElementById('business-keyword-filter');
    const searchButton = document.getElementById('business-search-btn');

    const regionMenu = document.getElementById('business-menu-region-items');
    const districtMenu = document.getElementById('business-menu-district-items');
    const categoryMenu = document.getElementById('business-menu-category-items');

    let keywordDebounceTimer = null;

    await loadBusinessAdAreaAvailability();

    const requestBusinessAds = () => {
        if (keywordDebounceTimer) {
            window.clearTimeout(keywordDebounceTimer);
            keywordDebounceTimer = null;
        }
        syncBadgeLabels();
        loadBusinessAds();
    };

    const rerenderRegionMenu = () => {
        renderFilterButtonList(
            regionMenu,
            businessAdAreaAvailability.regions.map((region) => ({ value: region, label: normalizeAreaLabel(region) })),
            regionSelect?.value || '',
            (selected) => {
                if (!regionSelect) return;
                regionSelect.value = selected;
                districtSelect.value = '';
                rerenderDistrictMenu();
                closeFilterPanels();
                requestBusinessAds();
            }
        );
    };

    const rerenderDistrictMenu = () => {
        const districts = businessAdAreaAvailability.districtsByRegion[regionSelect?.value || ''] || [];
        renderFilterButtonList(
            districtMenu,
            districts.map((district) => ({ value: district, label: normalizeAreaLabel(district) })),
            districtSelect?.value || '',
            (selected) => {
                if (!districtSelect) return;
                districtSelect.value = selected;
                closeFilterPanels();
                requestBusinessAds();
            }
        );
    };

    const rerenderCategoryMenu = () => {
        renderFilterButtonList(
            categoryMenu,
            BUSINESS_CATEGORIES.map((category) => ({ value: category, label: category })),
            categorySelect?.value || '',
            (selected) => {
                if (!categorySelect) return;
                categorySelect.value = selected;
                closeFilterPanels();
                requestBusinessAds();
            },
            '업종 전체'
        );
    };

    document.querySelectorAll('[data-filter-toggle]').forEach((button) => {
        button.addEventListener('click', (event) => {
            event.preventDefault();
            const target = button.getAttribute('data-filter-toggle');
            if (target === 'district' && !String(regionSelect?.value || '').trim()) return;
            const menu = document.getElementById(`business-menu-${target}`);
            if (!menu) return;
            const willOpen = !menu.classList.contains('is-open');
            closeFilterPanels();
            if (willOpen) openFilterPanel(target);
        });
    });

    document.addEventListener('click', (event) => {
        if (!event.target.closest('.business-directory-filter-v2')) {
            closeFilterPanels();
        }
    });

    sortSelect?.addEventListener('change', requestBusinessAds);

    keywordInput?.addEventListener('input', () => {
        if (keywordDebounceTimer) {
            window.clearTimeout(keywordDebounceTimer);
        }
        keywordDebounceTimer = window.setTimeout(() => {
            syncBadgeLabels();
            loadBusinessAds();
            keywordDebounceTimer = null;
        }, 300);
    });

    keywordInput?.addEventListener('keydown', (event) => {
        if (event.key === 'Enter') {
            event.preventDefault();
            requestBusinessAds();
        }
    });

    searchButton?.addEventListener('click', requestBusinessAds);

    rerenderRegionMenu();
    rerenderDistrictMenu();
    rerenderCategoryMenu();
    syncBadgeLabels();
}


function getBusinessNumberDigits(value) {
    return String(value || '').replace(/\D/g, '').slice(0, 10);
}

function formatBusinessRegistrationNumber(value) {
    const digits = getBusinessNumberDigits(value);
    const first = digits.slice(0, 3);
    const second = digits.slice(3, 5);
    const third = digits.slice(5, 10);

    return [first, second, third].filter(Boolean).join('-');
}

function updateBusinessVerificationStatus(message = '', state = 'idle') {
    const businessNumberInput = document.getElementById('business-number');
    if (!businessNumberInput) return;

    businessNumberInput.classList.remove('is-verification-checking', 'is-verification-valid', 'is-verification-invalid');
    businessNumberInput.removeAttribute('aria-invalid');
    delete businessNumberInput.dataset.verifiedBusinessNumber;
    delete businessNumberInput.dataset.businessVerificationStatus;

    if (state === 'valid') {
        businessNumberInput.classList.add('is-verification-valid');
        businessNumberInput.dataset.verifiedBusinessNumber = getBusinessNumberDigits(businessNumberInput.value);
        businessNumberInput.dataset.businessVerificationStatus = 'valid';
    } else if (state === 'invalid') {
        businessNumberInput.classList.add('is-verification-invalid');
        businessNumberInput.dataset.businessVerificationStatus = 'invalid';
        businessNumberInput.setAttribute('aria-invalid', 'true');
    } else if (state === 'checking') {
        businessNumberInput.classList.add('is-verification-checking');
    }

    if (message) {
        businessNumberInput.title = message;
        businessNumberInput.setAttribute('aria-label', message);
    } else {
        businessNumberInput.removeAttribute('title');
        businessNumberInput.removeAttribute('aria-label');
    }
}

function syncBusinessNumberVerificationControls({ resetStatus = false } = {}) {
    const businessNumberInput = document.getElementById('business-number');
    const verifyButton = document.getElementById('business-verify-btn');
    if (!businessNumberInput) return;

    const formatted = formatBusinessRegistrationNumber(businessNumberInput.value);
    if (businessNumberInput.value !== formatted) {
        businessNumberInput.value = formatted;
    }

    const digits = getBusinessNumberDigits(formatted);
    if (verifyButton) verifyButton.disabled = digits.length !== 10;

    if (resetStatus) {
        updateBusinessVerificationStatus('', 'idle');
    }
}

async function verifyBusinessRegistrationNumber() {
    const businessNumberInput = document.getElementById('business-number');
    const verifyButton = document.getElementById('business-verify-btn');
    const businessNumber = getBusinessNumberDigits(businessNumberInput?.value);

    if (businessNumber.length !== 10) {
        updateBusinessVerificationStatus('사업자등록번호 숫자 10자리를 입력해주세요.', 'invalid');
        syncBusinessNumberVerificationControls();
        return;
    }

    const originalLabel = verifyButton?.textContent || '검증';
    if (verifyButton) {
        verifyButton.disabled = true;
        verifyButton.textContent = '검증중';
    }
    updateBusinessVerificationStatus('사업자등록번호를 조회하고 있습니다.', 'checking');

    try {
        const result = await APIClient.post('/users/me/business-profile/verify-registration', { businessNumber });
        if (result?.valid) {
            updateBusinessVerificationStatus(result.message || '유효한 사업자등록번호입니다.', 'valid');
        } else {
            updateBusinessVerificationStatus(result?.message || '유효하지 않은 사업자등록번호입니다.', 'invalid');
        }
    } catch (error) {
        updateBusinessVerificationStatus(error.message || '사업자등록번호 검증에 실패했습니다.', 'invalid');
    } finally {
        if (verifyButton) {
            verifyButton.textContent = originalLabel;
        }
        syncBusinessNumberVerificationControls();
        updateBusinessActionButtons();
    }
}

function collectBusinessManagementFormData() {
    const licenseButton = document.getElementById('business-license-upload-btn');
    const permitButton = document.getElementById('business-permit-upload-btn');
    const licensePreview = document.getElementById('business-license-preview');
    const permitPreview = document.getElementById('business-permit-preview');

    return {
        licenseImageName: String(licenseButton?.dataset.fileName || '').trim(),
        licenseImageDataUrl: String(licensePreview?.getAttribute('src') || '').trim(),
        permitImageName: String(permitButton?.dataset.fileName || '').trim(),
        permitImageDataUrl: String(permitPreview?.getAttribute('src') || '').trim(),
        licenseImageOcrStatus: String(licenseButton?.dataset.ocrState || '').trim(),
        permitImageOcrStatus: String(permitButton?.dataset.ocrState || '').trim(),
        businessNumber: formatBusinessRegistrationNumber(document.getElementById('business-number')?.value || ''),
        businessName: String(document.getElementById('business-name')?.value || '').trim(),
        businessOwner: String(document.getElementById('business-owner')?.value || '').trim(),
        businessAddress: String(document.getElementById('business-address')?.value || '').trim(),
        businessAddressDetail: String(document.getElementById('business-address-detail')?.value || '').trim()
    };
}

function isBusinessPreviewImageUrl(value) {
    const normalized = String(value || '').trim();
    return /^data:image\//u.test(normalized) || /^https?:\/\//iu.test(normalized);
}

function getBusinessUploadConfig(button) {
    const isPermit = button?.id === 'business-permit-upload-btn';
    return {
        inputId: isPermit ? 'business-permit-input' : 'business-license-input',
        previewId: isPermit ? 'business-permit-preview' : 'business-license-preview',
        clearLabel: isPermit ? '영업허가증 첨부 이미지 삭제' : '사업자등록증 첨부 이미지 삭제'
    };
}

function ensureBusinessUploadClearButton(button) {
    if (!button) return null;

    const { clearLabel } = getBusinessUploadConfig(button);
    let clearButton = button.parentElement?.querySelector(`[data-business-upload-clear-for="${button.id}"]`);

    if (!clearButton) {
        clearButton = document.createElement('button');
        clearButton.type = 'button';
        clearButton.className = 'business-license-clear-btn hidden';
        clearButton.dataset.businessUploadClearFor = button.id;
        clearButton.setAttribute('aria-label', clearLabel);
        clearButton.innerHTML = '<span aria-hidden="true">×</span>';
        button.insertAdjacentElement('afterend', clearButton);

        clearButton.addEventListener('click', (event) => {
            event.preventDefault();
            event.stopPropagation();
            clearBusinessUpload(button);
        });
    }

    return clearButton;
}

function clearBusinessUpload(button) {
    if (!button) return;

    const { inputId } = getBusinessUploadConfig(button);
    const input = document.getElementById(inputId);
    if (input) input.value = '';

    updateBusinessUploadPreview(button);
    updateBusinessActionButtons();
}

function updateBusinessUploadPreview(button, { fileName = '', imageUrl = '' } = {}) {
    if (!button) return;

    const normalizedFileName = String(fileName || '').trim();
    const normalizedImageUrl = String(imageUrl || '').trim();
    const { previewId } = getBusinessUploadConfig(button);
    if (!button.dataset.defaultLabel) {
        button.dataset.defaultLabel = button.getAttribute('aria-label') || '이미지 업로드';
    }
    const defaultLabel = button.dataset.defaultLabel;
    const clearButton = ensureBusinessUploadClearButton(button);
    let preview = button.querySelector('.business-license-preview');

    if (!preview) {
        preview = document.createElement('img');
        preview.id = previewId;
        preview.className = 'business-license-preview hidden';
        preview.alt = '';
        button.appendChild(preview);
    }

    button.dataset.fileName = normalizedFileName;
    updateBusinessOcrVisualState(button);
    if (isBusinessPreviewImageUrl(normalizedImageUrl)) {
        preview.src = normalizedImageUrl;
        preview.alt = normalizedFileName || defaultLabel;
        preview.classList.remove('hidden');
        button.classList.add('has-preview');
        button.setAttribute('aria-label', normalizedFileName ? `${normalizedFileName} 변경` : defaultLabel);
        clearButton?.classList.remove('hidden');
        return;
    }

    preview.removeAttribute('src');
    preview.alt = '';
    preview.classList.add('hidden');
    button.classList.remove('has-preview');
    button.setAttribute('aria-label', defaultLabel);
    clearButton?.classList.add('hidden');
}

function readBusinessImageFile(file) {
    return new Promise((resolve, reject) => {
        if (!file) {
            resolve('');
            return;
        }

        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result || ''));
        reader.onerror = () => reject(new Error('이미지를 불러오지 못했습니다.'));
        reader.readAsDataURL(file);
    });
}

function loadBusinessOcrScript() {
    if (window.Tesseract?.recognize) {
        return Promise.resolve(window.Tesseract);
    }

    if (businessOcrLoader) {
        return businessOcrLoader;
    }

    businessOcrLoader = new Promise((resolve, reject) => {
        const existingScript = document.querySelector(`script[src="${BUSINESS_OCR_SCRIPT_URL}"]`);
        const script = existingScript || document.createElement('script');

        script.src = BUSINESS_OCR_SCRIPT_URL;
        script.async = true;
        script.onload = () => {
            if (window.Tesseract?.recognize) {
                resolve(window.Tesseract);
                return;
            }
            reject(new Error('OCR 라이브러리를 초기화하지 못했습니다.'));
        };
        script.onerror = () => reject(new Error('OCR 라이브러리를 불러오지 못했습니다.'));

        if (!existingScript) {
            document.head.appendChild(script);
        }
    }).catch((error) => {
        businessOcrLoader = null;
        throw error;
    });

    return businessOcrLoader;
}

function normalizeBusinessOcrText(value) {
    return String(value || '')
        .replace(/\r/g, '\n')
        .replace(/[ \t]+/g, ' ')
        .replace(/\n{2,}/g, '\n')
        .trim();
}

function resolveExpectedBusinessDocumentType(documentLabel = '') {
    return /영업/u.test(String(documentLabel || '')) ? 'business_permit_certificate' : 'business_registration_certificate';
}

function detectBusinessDocumentType(text) {
    const normalizedText = normalizeBusinessOcrText(text);
    const compactText = normalizedText.replace(/\s/g, '');

    if (/사업자등록증|사업자등록번호|사업자등록번호증/u.test(compactText)) {
        return 'business_registration_certificate';
    }

    if (/영업(허가|신고|등록)증|영업(허가|신고|등록)번호|식품접객업영업(허가|신고)증|허가증|신고증/u.test(compactText)) {
        return 'business_permit_certificate';
    }

    return 'unknown';
}

function hasLenientBusinessRegistrationSignals(text) {
    const normalizedText = normalizeBusinessOcrText(text);
    const compactText = normalizedText.replace(/\s/g, '');

    if (!compactText) return false;

    const strongRegistrationSignals = [
        /사업자/u,
        /등록번호/u,
        /사업자등록/u
    ];
    if (strongRegistrationSignals.some((pattern) => pattern.test(compactText))) return true;

    const supportingRegistrationSignals = [
        /등록/u,
        /상호|법인명/u,
        /성명|대표자/u,
        /사업장|소재지/u,
        /개업/u,
        /업태|종목/u
    ];
    const signalCount = supportingRegistrationSignals.reduce((count, pattern) => count + (pattern.test(compactText) ? 1 : 0), 0);

    return signalCount >= 2;
}

function hasLenientBusinessPermitSignals(text) {
    const normalizedText = normalizeBusinessOcrText(text);
    const compactText = normalizedText.replace(/\s/g, '');

    if (!compactText) return false;

    const permitSignals = [
        /영업/u,
        /허가|신고|등록/u,
        /식품접객/u,
        /제\d+호/u
    ];
    const signalCount = permitSignals.reduce((count, pattern) => count + (pattern.test(compactText) ? 1 : 0), 0);

    return signalCount >= 1;
}

function isBusinessOcrDocumentValid({ text, expectedDocumentType, detectedDocumentType }) {
    if (detectedDocumentType === expectedDocumentType) return true;

    if (expectedDocumentType === 'business_registration_certificate' && detectedDocumentType === 'unknown') {
        return hasLenientBusinessRegistrationSignals(text);
    }

    if (expectedDocumentType === 'business_permit_certificate' && detectedDocumentType === 'unknown') {
        return hasLenientBusinessPermitSignals(text);
    }

    return false;
}

function parseBusinessOcrText(text, { documentLabel = '', fileName = '', confidence = 0 } = {}) {
    const expectedDocumentType = resolveExpectedBusinessDocumentType(documentLabel);
    const detectedDocumentType = detectBusinessDocumentType(text);

    return {
        documentLabel,
        fileName,
        expectedDocumentType,
        detectedDocumentType,
        isValidDocument: isBusinessOcrDocumentValid({ text, expectedDocumentType, detectedDocumentType }),
        confidence: Number.isFinite(Number(confidence)) ? Math.round(Number(confidence) * 100) / 100 : 0
    };
}

function updateBusinessOcrVisualState(button, state = BUSINESS_OCR_STATUS.IDLE) {
    if (!button) return;

    button.classList.remove('is-ocr-checking', 'is-ocr-valid', 'is-ocr-invalid', 'is-ocr-review');
    delete button.dataset.ocrStatus;
    delete button.dataset.ocrState;

    if (state === BUSINESS_OCR_STATUS.CHECKING) {
        button.classList.add('is-ocr-checking');
        button.dataset.ocrState = BUSINESS_OCR_STATUS.CHECKING;
        button.dataset.ocrStatus = '이미지 검사 중';
    } else if (state === BUSINESS_OCR_STATUS.VALID) {
        button.classList.add('is-ocr-valid');
        button.dataset.ocrState = BUSINESS_OCR_STATUS.VALID;
        button.dataset.ocrStatus = '통과';
    } else if (state === BUSINESS_OCR_STATUS.REVIEW_REQUESTED) {
        button.classList.add('is-ocr-valid', 'is-ocr-review');
        button.dataset.ocrState = BUSINESS_OCR_STATUS.REVIEW_REQUESTED;
        button.dataset.ocrStatus = '관리자검토 요청';
    } else if (state === BUSINESS_OCR_STATUS.INVALID) {
        button.classList.add('is-ocr-invalid');
        button.dataset.ocrState = BUSINESS_OCR_STATUS.INVALID;
        button.dataset.ocrStatus = '불통과';
    }
}

async function recognizeBusinessImageFile({ file, imageUrl, documentLabel, uploadButton }) {
    const requestId = String(++businessOcrRequestId);
    const fileName = String(file?.name || '').trim();
    if (uploadButton) {
        uploadButton.dataset.ocrRequestId = requestId;
        updateBusinessOcrVisualState(uploadButton, BUSINESS_OCR_STATUS.CHECKING);
    }

    try {
        const Tesseract = await loadBusinessOcrScript();
        const recognized = await Tesseract.recognize(imageUrl, BUSINESS_OCR_LANGUAGE);

        if (uploadButton?.dataset.ocrRequestId !== requestId) {
            return null;
        }

        const result = parseBusinessOcrText(recognized?.data?.text || '', {
            documentLabel,
            fileName,
            confidence: recognized?.data?.confidence
        });
        updateBusinessOcrVisualState(uploadButton, result.isValidDocument ? BUSINESS_OCR_STATUS.VALID : BUSINESS_OCR_STATUS.REVIEW_REQUESTED);
        return result;
    } catch (error) {
        if (uploadButton?.dataset.ocrRequestId === requestId) {
            updateBusinessOcrVisualState(uploadButton, BUSINESS_OCR_STATUS.REVIEW_REQUESTED);
        }
        return null;
    }
}

async function handleBusinessImageSelection({ file, uploadButton, documentLabel }) {
    if (!file) return;

    try {
        const imageUrl = await readBusinessImageFile(file);
        updateBusinessUploadPreview(uploadButton, {
            fileName: file.name,
            imageUrl
        });
        await recognizeBusinessImageFile({ file, imageUrl, documentLabel, uploadButton });
        updateBusinessActionButtons();
    } catch (error) {
        alert(error.message || '이미지를 불러오지 못했습니다.');
    }
}

function hasBusinessImageInspectionPassed(data, imageType = 'license') {
    if (!data) return false;

    const imageNameKey = imageType === 'permit' ? 'permitImageName' : 'licenseImageName';
    const statusKey = imageType === 'permit' ? 'permitImageOcrStatus' : 'licenseImageOcrStatus';
    const hasImage = data[imageNameKey] && data[imageNameKey] !== BUSINESS_IMAGE_PLACEHOLDER;

    if (!hasImage) return false;
    return data[statusKey] === BUSINESS_OCR_STATUS.VALID || data[statusKey] === BUSINESS_OCR_STATUS.REVIEW_REQUESTED;
}

function hasBusinessRegistrationVerificationPassed(data) {
    const businessNumberInput = document.getElementById('business-number');
    const currentDigits = getBusinessNumberDigits(data?.businessNumber || businessNumberInput?.value);
    const verifiedDigits = String(businessNumberInput?.dataset.verifiedBusinessNumber || '').trim();
    return Boolean(
        currentDigits.length === 10
        && businessNumberInput?.dataset.businessVerificationStatus === 'valid'
        && verifiedDigits === currentDigits
    );
}

function isBusinessInfoComplete(data) {
    if (!data) return false;
    return Boolean(
        hasBusinessImageInspectionPassed(data, 'license')
        && hasBusinessImageInspectionPassed(data, 'permit')
        && hasBusinessRegistrationVerificationPassed(data)
        && data.businessName
        && data.businessOwner
        && data.businessAddress
    );
}

function updateBusinessActionButtons() {
    const saveButton = document.getElementById('business-info-save-btn');
    const formData = collectBusinessManagementFormData();
    const isComplete = isBusinessInfoComplete(formData);

    if (saveButton) saveButton.disabled = !isComplete;
}

function applyBusinessFormData(savedData) {
    if (!savedData || typeof savedData !== 'object') return;

    const setValue = (id, value) => {
        const element = document.getElementById(id);
        if (element && value) element.value = value;
    };

    setValue('business-number', formatBusinessRegistrationNumber(savedData.businessNumber));
    syncBusinessNumberVerificationControls();
    if (savedData.businessNumberVerificationStatus === 'valid') {
        updateBusinessVerificationStatus('저장된 사업자등록번호 검증 통과 이력이 있습니다. 번호를 변경하면 다시 검증해주세요.', 'valid');
    }
    setValue('business-name', savedData.businessName);
    setValue('business-owner', savedData.businessOwner);
    setValue('business-address', savedData.businessAddress);
    setValue('business-address-detail', savedData.businessAddressDetail);

    const licenseUploadButton = document.getElementById('business-license-upload-btn');
    const permitUploadButton = document.getElementById('business-permit-upload-btn');

    updateBusinessUploadPreview(licenseUploadButton, {
        fileName: savedData.licenseImageName,
        imageUrl: savedData.licenseImageDataUrl
    });
    if (savedData.licenseImageOcrStatus === BUSINESS_OCR_STATUS.VALID) {
        updateBusinessOcrVisualState(licenseUploadButton, BUSINESS_OCR_STATUS.VALID);
    } else if (savedData.licenseImageOcrStatus === BUSINESS_OCR_STATUS.REVIEW_REQUESTED) {
        updateBusinessOcrVisualState(licenseUploadButton, BUSINESS_OCR_STATUS.REVIEW_REQUESTED);
    }

    updateBusinessUploadPreview(permitUploadButton, {
        fileName: savedData.permitImageName,
        imageUrl: savedData.permitImageDataUrl
    });
    if (savedData.permitImageOcrStatus === BUSINESS_OCR_STATUS.VALID) {
        updateBusinessOcrVisualState(permitUploadButton, BUSINESS_OCR_STATUS.VALID);
    } else if (savedData.permitImageOcrStatus === BUSINESS_OCR_STATUS.REVIEW_REQUESTED) {
        updateBusinessOcrVisualState(permitUploadButton, BUSINESS_OCR_STATUS.REVIEW_REQUESTED);
    }

    updateBusinessActionButtons();
}

function bindBusinessManagementEvents() {
    const licenseInput = document.getElementById('business-license-input');
    const permitInput = document.getElementById('business-permit-input');
    const uploadButton = document.getElementById('business-license-upload-btn');
    const permitUploadButton = document.getElementById('business-permit-upload-btn');
    const saveButton = document.getElementById('business-info-save-btn');
    const addressSearchButton = document.getElementById('business-address-search-btn');
    const addressInput = document.getElementById('business-address');
    const businessNumberInput = document.getElementById('business-number');
    const verifyButton = document.getElementById('business-verify-btn');
    const fields = ['business-number', 'business-name', 'business-owner', 'business-address', 'business-address-detail'];

    uploadButton?.addEventListener('click', () => licenseInput?.click());
    licenseInput?.addEventListener('change', async () => {
        await handleBusinessImageSelection({
            file: licenseInput.files?.[0],
            uploadButton,
            documentLabel: '사업자등록증'
        });
        updateBusinessActionButtons();
    });

    permitUploadButton?.addEventListener('click', () => permitInput?.click());
    permitInput?.addEventListener('change', async () => {
        await handleBusinessImageSelection({
            file: permitInput.files?.[0],
            uploadButton: permitUploadButton,
            documentLabel: '영업허가증'
        });
        updateBusinessActionButtons();
    });

    fields.forEach((id) => {
        const input = document.getElementById(id);
        if (id === 'business-number') {
            input?.addEventListener('input', () => {
                syncBusinessNumberVerificationControls({ resetStatus: true });
                updateBusinessActionButtons();
            });
            input?.addEventListener('change', () => {
                syncBusinessNumberVerificationControls({ resetStatus: true });
                updateBusinessActionButtons();
            });
            return;
        }
        input?.addEventListener('input', updateBusinessActionButtons);
        input?.addEventListener('change', updateBusinessActionButtons);
    });

    syncBusinessNumberVerificationControls();
    businessNumberInput?.setAttribute('inputmode', 'numeric');
    businessNumberInput?.setAttribute('autocomplete', 'off');
    verifyButton?.addEventListener('click', verifyBusinessRegistrationNumber);

    const handleAddressSearch = async () => {
        try {
            await openBusinessAddressSearch();
        } catch (error) {
            alert(error.message || '주소 검색을 실행할 수 없습니다. 잠시 후 다시 시도해주세요.');
        }
    };
    addressSearchButton?.addEventListener('click', handleAddressSearch);
    addressInput?.addEventListener('click', handleAddressSearch);

    saveButton?.addEventListener('click', async () => {
        try {
            const formData = collectBusinessManagementFormData();
            if (!isBusinessInfoComplete(formData)) {
                alert('사업자등록증과 영업허가증 이미지를 모두 첨부하고 이미지 검사 통과 또는 관리자검토 요청 상태에서 필수 항목을 모두 입력해야 신청/저장할 수 있습니다.');
                updateBusinessActionButtons();
                return;
            }

            const isApplyMode = isBusinessApplicationMode();
            const response = await APIClient.put('/users/me/business-profile', {
                registrationStatus: 'REGISTERED',
                businessInfo: {
                    ...formData,
                    businessNumberVerificationStatus: 'valid'
                }
            });
            if (isApplyMode) {
                window.sessionStorage?.removeItem(BUSINESS_APPLY_AGREEMENT_KEY);
            }
            const message = isApplyMode
                ? '기업회원 신청 접수가 완료되었습니다. 관리자가 신청서를 검토한 뒤 최종 승인하면 기업회원으로 전환됩니다.'
                : (response?.requiresAdminReview
                    ? '사업자정보 변경 내역이 접수되었습니다. 관리자가 검토한 뒤 최종 반영됩니다.'
                    : '사업자정보가 저장되었습니다.');
            alert(message);
            window.location.href = '/my-page';
        } catch (error) {
            alert(error.message || '사업자정보 저장에 실패했습니다.');
        }
    });

    updateBusinessActionButtons();
}

async function initBusinessManagementPage() {
    if (!Auth.isAuthenticated()) {
        window.location.href = '/login';
        return;
    }

    const me = await APIClient.get('/auth/me');
    const nickname = Auth.resolveNicknameDisplayElement();
    if (nickname) Auth.applyNicknameDisplay(nickname, me);

    if (typeof initHeader === 'function') initHeader();
    Auth.bindLogoutButton();
    syncBusinessManagementModeLabels();

    const profile = await APIClient.get('/users/me/business-profile');
    if (redirectBusinessManagementPendingReview(profile, me)) return;

    renderBusinessManagementReviewNotice(profile);
    applyBusinessFormData(profile?.businessInfo || {});
    bindBusinessManagementEvents();
    updateBusinessActionButtons();
}

async function initBusinessInfoPage() {
    Auth.updateHeaderUI();

    if (typeof initHeader === 'function') initHeader();
    Auth.bindLogoutButton();

    bindBusinessProfileModalEvents();

    if (document.getElementById('business-profile-detail')) {
        await initBusinessProfileDetailPage();
        return;
    }

    bindBusinessMapToggle();
    bindBusinessMapSheetEvents();
    await bindBusinessFilterEvents();
    await loadBusinessAds();
}

async function initBusinessPage() {
    if (window.location.pathname === '/business-management') {
        await initBusinessManagementPage();
        return;
    }
    await initBusinessInfoPage();
}

if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initBusinessPage, { once: true });
} else {
    initBusinessPage();
}

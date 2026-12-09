/**
 * 파일 역할: createPost 페이지의 이벤트/데이터 흐름을 초기화하는 페이지 스크립트 파일.
 */
let isSubmitting = false;
let isEditMode = false;
let editingPostId = null;
let existingImageUrls = [];
let isBusinessUser = false;

const MAX_POST_IMAGE_COUNT = 5;
const MAX_POST_IMAGE_UPLOAD_BYTES = 8 * 1024 * 1024;
const IMAGE_COMPRESSION_TARGET_BYTES = 3 * 1024 * 1024;
const IMAGE_RESIZE_MAX_DIMENSION = 1920;
const COMPRESSIBLE_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/heic', 'image/heif'];
const DIRECT_UPLOAD_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/gif', 'image/webp', 'image/heic', 'image/heif'];
const PIECE_TEMPLATE_START = '<!-- PIECE_TEMPLATE_START -->';
const PIECE_TEMPLATE_END = '<!-- PIECE_TEMPLATE_END -->';
const WRITABLE_BOARD_TYPES = new Set(['FREE', 'ANON', 'REVIEW', 'STORY', 'PIECE', 'ATTENDANCE', 'QUESTION', 'EVENT', 'NEWS', 'PROMOTION']);
const PIECE_MINIMUM_MEMBER_LEVEL = 3;
const PIECE_MINIMUM_TOTAL_POINTS = 400;

const PIECE_LOCATION_FALLBACK_CITY = '서울';
const PIECE_LOCATION_FALLBACK_DISTRICT = '강남구';
const PIECE_DEFAULT_CAPACITY_MIN = '1명';
const PIECE_DEFAULT_CAPACITY_MAX = '4명';
const PIECE_DEFAULT_AGE_MIN = '20대 초반 이상';
const PIECE_DEFAULT_AGE_MAX = '40대 후반 이하';
const PIECE_DEFAULT_DRINKING = '상관없음';
const PIECE_AD_CATEGORIES = ['룸', '바', '클럽', '기타'];

let pieceBusinessAds = [];
let selectedPieceBusinessAdId = '';
let pieceAdKeywordDebounceTimer = null;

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

let pieceAdAreaAvailability = {
    regions: Object.keys(REGION_DISTRICT_MAP),
    districtsByRegion: { ...REGION_DISTRICT_MAP }
};

function getSelectedBoardType() {
    const boardTypeSelect = document.getElementById('board-type');
    const selectedValue = String(boardTypeSelect?.selectedOptions?.[0]?.value || boardTypeSelect?.value || '').trim().toUpperCase();
    return WRITABLE_BOARD_TYPES.has(selectedValue) ? selectedValue : '';
}

function isPieceBoardSelected() {
    return getSelectedBoardType() === 'PIECE';
}

function canCurrentUserUsePieceBoard() {
    const currentUser = Auth.getUser();
    const totalPoints = Number(currentUser?.totalPoints ?? currentUser?.total_points ?? 0);
    const level = Number(currentUser?.level || 0);
    return totalPoints >= PIECE_MINIMUM_TOTAL_POINTS || level >= PIECE_MINIMUM_MEMBER_LEVEL;
}


function sortPieceAreasByDefinedOrder(values, definedOrder = []) {
    const order = new Map(definedOrder.map((value, index) => [value, index]));

    return [...new Set(values.map((value) => String(value || '').trim()).filter(Boolean))]
        .sort((left, right) => {
            const leftOrder = order.has(left) ? order.get(left) : Number.MAX_SAFE_INTEGER;
            const rightOrder = order.has(right) ? order.get(right) : Number.MAX_SAFE_INTEGER;
            if (leftOrder !== rightOrder) return leftOrder - rightOrder;
            return left.localeCompare(right, 'ko-KR');
        });
}

function normalizePieceAdAreaAvailability(response) {
    const content = Array.isArray(response?.content) ? response.content : [];
    const districtsByRegion = {};

    content.forEach((item) => {
        const region = String(item?.region || '').trim();
        if (!region) return;

        const knownDistricts = REGION_DISTRICT_MAP[region] || [];
        const districts = Array.isArray(item?.districts)
            ? item.districts.map((district) => String(district || '').trim()).filter(Boolean)
            : [];
        districtsByRegion[region] = sortPieceAreasByDefinedOrder(districts, knownDistricts);
    });

    const regions = sortPieceAreasByDefinedOrder(Object.keys(districtsByRegion), Object.keys(REGION_DISTRICT_MAP));
    return { regions, districtsByRegion };
}

async function loadPieceAdAreaAvailability() {
    try {
        const response = await APIClient.get('/live/business-ads/piece-areas');
        pieceAdAreaAvailability = normalizePieceAdAreaAvailability(response);
    } catch (error) {
        pieceAdAreaAvailability = {
            regions: Object.keys(REGION_DISTRICT_MAP),
            districtsByRegion: { ...REGION_DISTRICT_MAP }
        };
    }
}


function normalizePieceAreaLabel(value) {
    const raw = String(value || '').trim();
    if (!raw) return '';
    if ([...raw].length <= 2) return raw;
    return raw.replace(/(특별시|광역시|자치시|자치도|도|시|군|구)$/u, '').trim() || raw;
}

function readPieceAdFilters() {
    return {
        region: String(document.getElementById('piece-ad-region-filter')?.value || '').trim(),
        district: String(document.getElementById('piece-ad-district-filter')?.value || '').trim(),
        category: String(document.getElementById('piece-ad-category-filter')?.value || '').trim(),
        keyword: String(document.getElementById('piece-ad-keyword-filter')?.value || '').trim()
    };
}

function syncPieceAdFilterBadgeLabels() {
    const { region, district, category } = readPieceAdFilters();
    const regionBadge = document.getElementById('piece-ad-region-badge-label');
    const districtBadge = document.getElementById('piece-ad-district-badge-label');
    const districtTrigger = document.getElementById('piece-ad-district-trigger');
    const categoryBadge = document.getElementById('piece-ad-category-badge-label');

    if (regionBadge) regionBadge.textContent = region ? normalizePieceAreaLabel(region) : '지역 전체';
    if (districtBadge) districtBadge.textContent = district ? normalizePieceAreaLabel(district) : '세부 지역';
    if (districtTrigger) districtTrigger.classList.toggle('hidden', !region);
    if (categoryBadge) categoryBadge.textContent = category || '업종 전체';
}

function closePieceAdFilterPanels() {
    document.querySelectorAll('.piece-filter-menu').forEach((menu) => menu.classList.remove('is-open'));
}

function openPieceAdSelector() {
    const selector = document.getElementById('piece-ad-selector');
    if (!selector) return;

    selector.classList.remove('hidden');
    document.body.classList.add('piece-ad-selector-modal-open');
    window.setTimeout(() => document.getElementById('piece-ad-keyword-filter')?.focus(), 0);
}

function closePieceAdSelector() {
    document.getElementById('piece-ad-selector')?.classList.add('hidden');
    document.body.classList.remove('piece-ad-selector-modal-open');
    closePieceAdFilterPanels();
}

function renderPieceAdFilterButtonList(container, options, selectedValue, onSelect, allLabel = '전체') {
    if (!container) return;
    container.innerHTML = [
        `<button type="button" class="business-filter-option ${selectedValue ? '' : 'is-active'}" data-value="">${allLabel}</button>`,
        ...options.map((option) => `<button type="button" class="business-filter-option ${String(selectedValue) === String(option.value) ? 'is-active' : ''}" data-value="${sanitizeHTML(option.value)}">${sanitizeHTML(option.label)}</button>`)
    ].join('');
    container.querySelectorAll('.business-filter-option').forEach((button) => button.addEventListener('click', () => onSelect(button.dataset.value || '')));
}

function getPieceLocationOptionValue(city, district) {
    return `${String(city || '').trim()}|${String(district || '').trim()}`;
}

function parsePieceLocationOptionValue(value) {
    const [city = '', district = ''] = String(value || '').split('|');
    return { city: city.trim(), district: district.trim() };
}

function populatePieceLocationOptions(selectedCity = '', selectedDistrict = '') {
    const locationSelect = document.getElementById('piece-location-city');
    if (!locationSelect) return;

    const cities = pieceAdAreaAvailability.regions;
    const cityValue = cities.includes(selectedCity) ? selectedCity : '';
    const districts = pieceAdAreaAvailability.districtsByRegion[cityValue] || [];
    const districtValue = districts.includes(selectedDistrict) ? selectedDistrict : '';
    const selectedValue = cityValue && districtValue ? getPieceLocationOptionValue(cityValue, districtValue) : '';

    locationSelect.innerHTML = [
        '<option value="">선택</option>',
        ...cities.flatMap((city) => {
            const cityDistricts = pieceAdAreaAvailability.districtsByRegion[city] || [];
            return cityDistricts.map((district) => {
                const value = getPieceLocationOptionValue(city, district);
                return `<option value="${sanitizeHTML(value)}">${sanitizeHTML(formatPieceLocationValue(city, district))}</option>`;
            });
        })
    ].join('');
    locationSelect.value = selectedValue;
}

async function setupPieceLocationOptions() {
    const locationSelect = document.getElementById('piece-location-city');
    if (!locationSelect) return;

    const initialLocation = parsePieceLocationOptionValue(locationSelect.value);
    await loadPieceAdAreaAvailability();
    populatePieceLocationOptions(initialLocation.city, initialLocation.district);
    locationSelect.addEventListener('change', validateForm);
}

function normalizePieceBooleanFlag(value) {
    return value === true || value === 1 || value === '1' || String(value || '').toLowerCase() === 'true';
}

function hasOwnPieceValue(object, key) {
    return Object.prototype.hasOwnProperty.call(object || {}, key) && object[key] !== null && object[key] !== undefined;
}

function isPieceBusinessAdVisible(ad) {
    const currentVisibilityKeys = ['isPieceCurrentlyVisible', 'pieceIsCurrentlyVisible', 'piece_is_currently_visible'];
    const currentVisibilityKey = currentVisibilityKeys.find((key) => hasOwnPieceValue(ad, key));

    if (currentVisibilityKey) {
        return normalizePieceBooleanFlag(ad[currentVisibilityKey]);
    }

    return normalizePieceBooleanFlag(ad?.isPieceActive || ad?.pieceIsActive || ad?.piece_is_active);
}

function getFilteredPieceBusinessAds() {
    const { region, district, category, keyword } = readPieceAdFilters();
    const normalizedKeyword = keyword.toLowerCase();

    return pieceBusinessAds.filter((ad) => {
        const matchesRegion = !region || String(ad?.region || '').trim() === region;
        const matchesDistrict = !district || String(ad?.district || '').trim() === district;
        const matchesCategory = !category || String(ad?.category || '').trim() === category;
        const searchableText = [ad?.title, ad?.ownerNickname, ad?.authorNickname, ad?.nickname, ad?.managerName, ad?.profileManagerName]
            .map((value) => String(value || '').toLowerCase())
            .join(' ');
        const matchesKeyword = !normalizedKeyword || searchableText.includes(normalizedKeyword);
        return matchesRegion && matchesDistrict && matchesCategory && matchesKeyword;
    });
}

function renderSelectedPieceBusinessAdPreview() {
    const preview = document.getElementById('piece-selected-ad-preview');
    const list = document.getElementById('piece-selected-ad-preview-list');
    const ad = pieceBusinessAds.find((item) => String(item.id || '') === String(selectedPieceBusinessAdId || ''));
    if (!preview || !list) return;

    if (!ad) {
        preview.classList.add('hidden');
        list.innerHTML = '';
        return;
    }

    preview.classList.remove('hidden');
    list.innerHTML = BusinessDirectoryItem.render(ad, {
        index: 0,
        role: 'button',
        ariaLabel: `${String(ad?.title || '업체정보')} 선택됨`,
        attributes: (item) => `data-piece-selected-business-ad-id="${sanitizeHTML(item.id || '')}" aria-pressed="true"`
    });
}

function renderPieceBusinessAdSelector() {
    const list = document.getElementById('piece-ad-selector-list');
    const empty = document.getElementById('piece-ad-selector-empty');
    const loading = document.getElementById('piece-ad-selector-loading');
    if (!list) return;

    loading?.classList.add('hidden');
    const filteredAds = getFilteredPieceBusinessAds();
    if (!filteredAds.length) {
        list.innerHTML = '';
        empty?.classList.remove('hidden');
        renderSelectedPieceBusinessAdPreview();
        return;
    }

    empty?.classList.add('hidden');
    list.innerHTML = filteredAds.map((ad, index) => BusinessDirectoryItem.render(ad, {
        index,
        role: 'button',
        ariaLabel: `${String(ad?.title || '업체정보')} 선택`,
        attributes: (item) => `data-piece-business-ad-id="${sanitizeHTML(item.id || '')}" aria-pressed="${String(item.id || '') === String(selectedPieceBusinessAdId) ? 'true' : 'false'}"`
    })).join('');
    renderSelectedPieceBusinessAdPreview();
}

function selectPieceBusinessAd(adId) {
    const ad = pieceBusinessAds.find((item) => String(item.id || '') === String(adId || ''));
    if (!ad) return;

    selectedPieceBusinessAdId = String(ad.id || '');
    populatePieceLocationOptions(ad.region || PIECE_LOCATION_FALLBACK_CITY, ad.district || PIECE_LOCATION_FALLBACK_DISTRICT);
    closePieceAdSelector();
    validateForm();
    renderPieceBusinessAdSelector();
    renderSelectedPieceBusinessAdPreview();
}

function setupPieceAdSelectorFilters() {
    const regionInput = document.getElementById('piece-ad-region-filter');
    const districtInput = document.getElementById('piece-ad-district-filter');
    const categoryInput = document.getElementById('piece-ad-category-filter');
    const keywordInput = document.getElementById('piece-ad-keyword-filter');
    const searchButton = document.getElementById('piece-ad-search-btn');

    const rerenderDistrictMenu = () => {
        const districts = pieceAdAreaAvailability.districtsByRegion[regionInput?.value || ''] || [];
        renderPieceAdFilterButtonList(document.getElementById('piece-ad-menu-district-items'), districts.map((district) => ({ value: district, label: normalizePieceAreaLabel(district) })), districtInput?.value || '', (selected) => {
            districtInput.value = selected;
            closePieceAdFilterPanels();
            syncPieceAdFilterBadgeLabels();
            renderPieceBusinessAdSelector();
        });
    };

    renderPieceAdFilterButtonList(document.getElementById('piece-ad-menu-region-items'), pieceAdAreaAvailability.regions.map((region) => ({ value: region, label: normalizePieceAreaLabel(region) })), regionInput?.value || '', (selected) => {
        regionInput.value = selected;
        districtInput.value = '';
        rerenderDistrictMenu();
        closePieceAdFilterPanels();
        syncPieceAdFilterBadgeLabels();
        renderPieceBusinessAdSelector();
    });
    rerenderDistrictMenu();
    renderPieceAdFilterButtonList(document.getElementById('piece-ad-menu-category-items'), PIECE_AD_CATEGORIES.map((category) => ({ value: category, label: category })), categoryInput?.value || '', (selected) => {
        categoryInput.value = selected;
        closePieceAdFilterPanels();
        syncPieceAdFilterBadgeLabels();
        renderPieceBusinessAdSelector();
    }, '업종 전체');

    document.querySelectorAll('[data-piece-filter-toggle]').forEach((button) => {
        button.addEventListener('click', (event) => {
            event.preventDefault();
            const target = button.getAttribute('data-piece-filter-toggle');
            if (target === 'district' && !String(regionInput?.value || '').trim()) return;
            const menu = document.getElementById(`piece-ad-menu-${target}`);
            const willOpen = menu && !menu.classList.contains('is-open');
            closePieceAdFilterPanels();
            if (willOpen) menu.classList.add('is-open');
        });
    });

    keywordInput?.addEventListener('input', () => {
        if (pieceAdKeywordDebounceTimer) window.clearTimeout(pieceAdKeywordDebounceTimer);
        pieceAdKeywordDebounceTimer = window.setTimeout(() => renderPieceBusinessAdSelector(), 300);
    });
    keywordInput?.addEventListener('keydown', (event) => {
        if (event.key === 'Enter') {
            event.preventDefault();
            renderPieceBusinessAdSelector();
        }
    });
    searchButton?.addEventListener('click', renderPieceBusinessAdSelector);
    document.addEventListener('click', (event) => {
        if (!event.target.closest('.piece-ad-selector-filter')) closePieceAdFilterPanels();
    });
    syncPieceAdFilterBadgeLabels();
}

async function setupPieceBusinessAdSelector() {
    const selector = document.getElementById('piece-ad-selector');
    const list = document.getElementById('piece-ad-selector-list');
    const locationSelect = document.getElementById('piece-location-city');
    if (!selector || !list) return;

    const openSelectorFromLocation = (event) => {
        event.preventDefault();
        locationSelect?.blur();
        openPieceAdSelector();
    };

    locationSelect?.addEventListener('pointerdown', openSelectorFromLocation);
    locationSelect?.addEventListener('click', openSelectorFromLocation);
    locationSelect?.addEventListener('keydown', (event) => {
        if (!['Enter', ' '].includes(event.key)) return;
        openSelectorFromLocation(event);
    });
    selector.querySelectorAll('[data-piece-ad-selector-close]').forEach((button) => button.addEventListener('click', closePieceAdSelector));
    document.addEventListener('keydown', (event) => {
        if (event.key === 'Escape' && !selector.classList.contains('hidden')) closePieceAdSelector();
    });

    list.addEventListener('click', (event) => selectPieceBusinessAd(event.target.closest('[data-piece-business-ad-id]')?.dataset.pieceBusinessAdId));
    list.addEventListener('keydown', (event) => {
        if (event.key !== 'Enter' && event.key !== ' ') return;
        const item = event.target.closest('[data-piece-business-ad-id]');
        if (!item) return;
        event.preventDefault();
        selectPieceBusinessAd(item.dataset.pieceBusinessAdId);
    });

    setupPieceAdSelectorFilters();

    try {
        const response = await APIClient.get('/live/business-ads');
        const content = Array.isArray(response?.content) ? response.content : [];
        pieceBusinessAds = content.filter(isPieceBusinessAdVisible);
    } catch (error) {
        pieceBusinessAds = [];
        document.getElementById('piece-ad-selector-empty')?.classList.remove('hidden');
    }
    renderPieceBusinessAdSelector();
}


function formatPieceLocationValue(city, district) {
    const normalizedCity = String(city || '').trim();
    const normalizedDistrict = String(district || '').trim();
    const displayCity = normalizedCity && !/[시도]$/.test(normalizedCity) ? `${normalizedCity}시` : normalizedCity;
    return [displayCity, normalizedDistrict].filter(Boolean).join(' ');
}

function formatPieceDateTimeOffset(date) {
    const offsetMinutes = -date.getTimezoneOffset();
    const sign = offsetMinutes >= 0 ? '+' : '-';
    const absoluteMinutes = Math.abs(offsetMinutes);
    const hours = String(Math.floor(absoluteMinutes / 60)).padStart(2, '0');
    const minutes = String(absoluteMinutes % 60).padStart(2, '0');
    return `UTC${sign}${hours}:${minutes}`;
}

function parsePieceDateTimeInputValue(value) {
    const [datePart, timePart = '00:00'] = String(value || '').split('T');
    const [year, month, day] = datePart.split('-').map((item) => Number(item));
    const [hour = 0, minute = 0] = timePart.split(':').map((item) => Number(item));
    if (!year || !month || !day || Number.isNaN(hour) || Number.isNaN(minute)) return null;

    const date = new Date(year, month - 1, day, hour, minute);
    return Number.isNaN(date.getTime()) ? null : date;
}


function getDefaultPieceDateTimeInputValue() {
    const date = new Date(Date.now() + 60 * 60 * 1000);
    date.setMinutes(0, 0, 0);
    return formatPieceDateTimeInputValue(
        date.getFullYear(),
        date.getMonth() + 1,
        date.getDate(),
        date.getHours(),
        date.getMinutes()
    );
}

function formatPieceDateTimeInputValue(year, month, day, hour = 0, minute = 0) {
    return [
        String(year).padStart(4, '0'),
        String(month).padStart(2, '0'),
        String(day).padStart(2, '0')
    ].join('-') + `T${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`;
}

function normalizePieceDateTimeForInput(value) {
    const normalizedValue = String(value || '').trim();
    if (!normalizedValue) return '';

    const inputValueMatch = normalizedValue.match(/^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/);
    if (inputValueMatch) {
        return `${inputValueMatch[1]}-${inputValueMatch[2]}-${inputValueMatch[3]}T${inputValueMatch[4]}:${inputValueMatch[5]}`;
    }

    const displayValueMatch = normalizedValue.match(/(\d{4})년\s*(\d{1,2})월\s*(\d{1,2})일(?:\s+(\d{1,2}):(\d{1,2}))?/);
    if (displayValueMatch) {
        return formatPieceDateTimeInputValue(
            Number(displayValueMatch[1]),
            Number(displayValueMatch[2]),
            Number(displayValueMatch[3]),
            Number(displayValueMatch[4] || 0),
            Number(displayValueMatch[5] || 0)
        );
    }

    const parsedDate = new Date(normalizedValue);
    if (!Number.isNaN(parsedDate.getTime())) {
        return formatPieceDateTimeInputValue(
            parsedDate.getFullYear(),
            parsedDate.getMonth() + 1,
            parsedDate.getDate(),
            parsedDate.getHours(),
            parsedDate.getMinutes()
        );
    }

    return '';
}

function formatPieceDateTimeValue(value) {
    if (!value) return '';
    const date = parsePieceDateTimeInputValue(value);
    const [datePart, timePart = ''] = String(value).split('T');
    const [year, month, day] = datePart.split('-').map((item) => Number(item));
    if (!year || !month || !day) return String(value);
    const displayValue = `${year}년 ${month}월 ${day}일${timePart ? ` ${timePart}` : ''}`;
    return date ? `${displayValue} (${formatPieceDateTimeOffset(date)})` : displayValue;
}

function formatPieceRangeValue(minValue, maxValue, prefixLabel, separator = ' / ') {
    const minText = String(minValue || '').trim();
    const maxText = String(maxValue || '').trim();
    if (minText && maxText) return `${prefixLabel} ${minText}${separator}최대 ${maxText}`;
    if (minText) return `${prefixLabel} ${minText}`;
    if (maxText) return `최대 ${maxText}`;
    return '';
}

function getSelectedPieceBusinessAd() {
    return pieceBusinessAds.find((item) => String(item.id || '') === String(selectedPieceBusinessAdId || '')) || null;
}

function formatSelectedPieceBusinessAdValue(ad) {
    if (!ad) return '';

    const title = String(ad.title || ad.businessName || '선택한 광고').trim();
    const area = [ad.region, ad.district].map((value) => String(value || '').trim()).filter(Boolean).join(' ');
    const category = String(ad.category || '').trim();
    const detailPath = typeof createBusinessInfoDetailPath === 'function'
        ? createBusinessInfoDetailPath(ad)
        : `/business-info/${encodeURIComponent(String(ad.id || ''))}`;
    const metadata = [area, category].filter(Boolean).join(' · ');

    return `${title}${metadata ? ` (${metadata})` : ''} - ${detailPath}`;
}

function buildPieceTemplateRows() {
    const selectedLocation = parsePieceLocationOptionValue(getPieceInputValue(document.getElementById('piece-location-city')));
    const city = selectedLocation.city;
    const district = selectedLocation.district;
    const dateTime = getPieceInputValue(document.getElementById('piece-datetime'));
    const capacityMin = getPieceInputValue(document.getElementById('piece-capacity-min'));
    const capacityMax = getPieceInputValue(document.getElementById('piece-capacity-max'));
    const ageMin = getPieceInputValue(document.getElementById('piece-age-min'));
    const ageMax = getPieceInputValue(document.getElementById('piece-age-max'));
    const cost = getPieceInputValue(document.getElementById('piece-cost'));
    const drinking = getPieceInputValue(document.getElementById('piece-drinking'));
    const selectedAd = getSelectedPieceBusinessAd();

    return [
        { label: '🏷️ 선택 광고', value: formatSelectedPieceBusinessAdValue(selectedAd) },
        { label: '📍 장소', value: formatPieceLocationValue(city, district) },
        { label: '🕘 시간', value: formatPieceDateTimeValue(dateTime) },
        { label: '👥 인원', value: formatPieceRangeValue(capacityMin, capacityMax, '최소') },
        { label: '🎂 연령대', value: ageMin && ageMax ? `${ageMin}~${ageMax}` : (ageMin || ageMax) },
        { label: '💰 1인 예상 비용', value: cost },
        { label: '🍻 주량', value: drinking }
    ].filter((item) => item.value);
}

function getPieceInputs() {
    return Array.from(document.querySelectorAll('.piece-input'));
}

function getPieceInputValue(input) {
    if (input?.tagName === 'SELECT' && input.multiple) {
        return Array.from(input.selectedOptions)
            .map((option) => option.value.trim())
            .filter(Boolean)
            .join(', ');
    }

    return String(input?.value || '').trim();
}

function setMinimumPieceDateTime() {
    const dateTimeInput = document.getElementById('piece-datetime');
    if (!dateTimeInput) return;

    const now = new Date();
    now.setMinutes(now.getMinutes() - now.getTimezoneOffset());
    dateTimeInput.min = now.toISOString().slice(0, 16);
}

function togglePieceFields() {
    const pieceFields = document.getElementById('piece-fields');
    if (!pieceFields) return;
    const isPiece = isPieceBoardSelected();
    pieceFields.classList.toggle('hidden', !isPiece);
    getPieceInputs().forEach((input) => {
        input.required = isPiece && input.dataset.pieceRequired === 'true';
    });
}

function parsePieceOrderedNumber(value) {
    const match = String(value || '').match(/\d+/);
    return match ? Number(match[0]) : null;
}

function parsePieceAgeOrder(value) {
    const rawValue = String(value || '');
    const decadeMatch = rawValue.match(/(\d+)대/);
    if (!decadeMatch) return null;

    const phaseOffsetMap = { 초반: 0, 중반: 1, 후반: 2 };
    const phaseMatch = rawValue.match(/(초반|중반|후반)/);
    const phaseOffset = phaseOffsetMap[phaseMatch?.[1]] ?? 0;
    return Number(decadeMatch[1]) * 10 + phaseOffset;
}

function updatePieceRangeOptions() {
    const capacityMin = parsePieceOrderedNumber(document.getElementById('piece-capacity-min')?.value);
    const ageMin = parsePieceAgeOrder(document.getElementById('piece-age-min')?.value);

    document.querySelectorAll('#piece-capacity-max option').forEach((option) => {
        const optionValue = parsePieceOrderedNumber(option.value);
        option.disabled = capacityMin !== null && optionValue !== null && optionValue < capacityMin;
    });

    document.querySelectorAll('#piece-age-max option').forEach((option) => {
        const optionValue = parsePieceAgeOrder(option.value);
        option.disabled = ageMin !== null && optionValue !== null && optionValue < ageMin;
    });
}

function getPieceValidationError() {
    if (!isPieceBoardSelected()) return '';

    const requiredEmptyInput = getPieceInputs()
        .filter((input) => input.dataset.pieceRequired === 'true')
        .find((input) => getPieceInputValue(input).length === 0);
    if (requiredEmptyInput) return '조각게시판 필수 작성 양식을 모두 입력해주세요.';

    const dateTimeInput = document.getElementById('piece-datetime');
    if (dateTimeInput?.value) {
        const selectedDateTime = parsePieceDateTimeInputValue(dateTimeInput.value);
        if (!selectedDateTime || selectedDateTime.getTime() <= Date.now()) {
            setMinimumPieceDateTime();
            return '조각 날짜/시간은 현재 이후로 선택해주세요.';
        }
        setMinimumPieceDateTime();
    }

    const capacityMin = parsePieceOrderedNumber(document.getElementById('piece-capacity-min')?.value);
    const capacityMax = parsePieceOrderedNumber(document.getElementById('piece-capacity-max')?.value);
    if (capacityMin !== null && capacityMax !== null && capacityMin > capacityMax) {
        return '모집 인원은 최소 인원이 최대 인원보다 많을 수 없습니다.';
    }

    const ageMin = parsePieceAgeOrder(document.getElementById('piece-age-min')?.value);
    const ageMax = parsePieceAgeOrder(document.getElementById('piece-age-max')?.value);
    if (ageMin !== null && ageMax !== null && ageMin > ageMax) {
        return '모집 연령은 최소 연령이 최대 연령보다 높을 수 없습니다.';
    }

    return '';
}

function areRequiredPieceFieldsFilled() {
    return !getPieceValidationError();
}

function stripPieceTemplate(content) {
    const rawContent = String(content || '');
    const startIndex = rawContent.indexOf(PIECE_TEMPLATE_START);
    const endIndex = rawContent.indexOf(PIECE_TEMPLATE_END);

    if (startIndex === -1 || endIndex === -1 || endIndex < startIndex) {
        return rawContent.trim();
    }

    return `${rawContent.slice(0, startIndex)}${rawContent.slice(endIndex + PIECE_TEMPLATE_END.length)}`.trim();
}

function buildPieceTemplateContent(content) {
    if (!isPieceBoardSelected()) return stripPieceTemplate(content);

    const templateLines = buildPieceTemplateRows().map((item) => `${item.label}: ${item.value}`).join('\n');
    const cleanContent = stripPieceTemplate(content);

    return `${PIECE_TEMPLATE_START}\n[조각 모집 정보]\n${templateLines}\n${PIECE_TEMPLATE_END}${cleanContent ? `\n\n${cleanContent}` : ''}`;
}

function parsePieceTemplateContent(templateContent) {
    return String(templateContent || '').split('\n').reduce((result, line) => {
        const separatorIndex = line.indexOf(':');
        if (separatorIndex === -1) return result;

        const label = line.slice(0, separatorIndex).trim();
        const value = line.slice(separatorIndex + 1).trim();
        if (label && value) result[label] = value;
        return result;
    }, {});
}

function setPieceSelectValue(input, value) {
    if (!input) return false;
    const normalizedValue = String(value || '').trim();
    const option = Array.from(input.options || []).find((item) => item.value === normalizedValue);
    if (!option) return false;

    input.value = normalizedValue;
    return true;
}


function setPieceSelectDefaultValue(input, value) {
    if (!input || String(input.value || '').trim()) return false;
    return setPieceSelectValue(input, value);
}

function applyPieceFieldDefaults({ includeDateTime = false, replacePastDateTime = false } = {}) {
    setPieceSelectDefaultValue(document.getElementById('piece-capacity-min'), PIECE_DEFAULT_CAPACITY_MIN);
    setPieceSelectDefaultValue(document.getElementById('piece-capacity-max'), PIECE_DEFAULT_CAPACITY_MAX);
    setPieceSelectDefaultValue(document.getElementById('piece-age-min'), PIECE_DEFAULT_AGE_MIN);
    setPieceSelectDefaultValue(document.getElementById('piece-age-max'), PIECE_DEFAULT_AGE_MAX);
    setPieceSelectDefaultValue(document.getElementById('piece-cost'), '30만원 이하');
    setPieceSelectDefaultValue(document.getElementById('piece-drinking'), PIECE_DEFAULT_DRINKING);

    const dateTimeInput = document.getElementById('piece-datetime');
    if (dateTimeInput && includeDateTime) {
        const selectedDateTime = parsePieceDateTimeInputValue(dateTimeInput.value);
        if (!dateTimeInput.value || (replacePastDateTime && (!selectedDateTime || selectedDateTime.getTime() <= Date.now()))) {
            dateTimeInput.value = getDefaultPieceDateTimeInputValue();
        }
    }

    updatePieceRangeOptions();
}

function hydratePieceLocationFields(locationValue) {
    const locationSelect = document.getElementById('piece-location-city');
    if (!locationSelect) return;

    const normalizedLocation = String(locationValue || '').trim();
    const city = pieceAdAreaAvailability.regions.find((region) => {
        const cityLabel = region.endsWith('시') || region.endsWith('도') ? region : `${region}시`;
        return normalizedLocation === region
            || normalizedLocation === cityLabel
            || normalizedLocation.startsWith(`${region} `)
            || normalizedLocation.startsWith(`${cityLabel} `);
    });
    const districts = pieceAdAreaAvailability.districtsByRegion[city || PIECE_LOCATION_FALLBACK_CITY] || [];
    const district = districts.find((item) => normalizedLocation.endsWith(item))
        || normalizedLocation.split(/\s+/).find((item) => districts.includes(item));

    populatePieceLocationOptions(city || PIECE_LOCATION_FALLBACK_CITY, district || PIECE_LOCATION_FALLBACK_DISTRICT);
}

function hydratePieceRangeFields(value, minInputId, maxInputId) {
    const minInput = document.getElementById(minInputId);
    const maxInput = document.getElementById(maxInputId);
    const normalizedValue = String(value || '').trim();
    if (!normalizedValue || !minInput || !maxInput) return;

    const [minValue = '', maxValue = ''] = normalizedValue.split('~').map((item) => item.trim());
    if (minValue) setPieceSelectValue(minInput, minValue);
    if (maxValue) setPieceSelectValue(maxInput, maxValue);
}

function hydratePieceCapacityFields(value) {
    const normalizedValue = String(value || '').trim();
    const minValue = normalizedValue.match(/최소\s*([^/]+)/)?.[1]?.trim();
    const maxValue = normalizedValue.match(/최대\s*(.+)$/)?.[1]?.trim();

    if (minValue) setPieceSelectValue(document.getElementById('piece-capacity-min'), minValue);
    if (maxValue) setPieceSelectValue(document.getElementById('piece-capacity-max'), maxValue);
}

function hydrateSelectedPieceBusinessAd(value) {
    const selectedAdValue = String(value || '').trim();
    const selectedAdPath = selectedAdValue.match(/(?:^|\s-\s)(\/business-info\/[^\s]+)\s*$/)?.[1] || '';
    if (!selectedAdPath) return;

    const selectedAdSlug = decodeURIComponent(selectedAdPath.split('/').filter(Boolean).pop() || '');
    const selectedAdId = selectedAdSlug.match(/(?:^|-)business-(\d+)$|-(\d+)$|^(\d+)$/)?.slice(1).find(Boolean) || '';

    const selectedAd = pieceBusinessAds.find((ad) => {
        const detailPath = typeof createBusinessInfoDetailPath === 'function'
            ? createBusinessInfoDetailPath(ad)
            : `/business-info/${encodeURIComponent(String(ad.id || ''))}`;
        return detailPath === selectedAdPath || (selectedAdId && String(ad.id || '') === selectedAdId);
    });
    if (!selectedAd) return;

    selectedPieceBusinessAdId = String(selectedAd.id || '');
    renderPieceBusinessAdSelector();
}

function hydratePieceFieldsFromContent(content) {
    const rawContent = String(content || '');
    const startIndex = rawContent.indexOf(PIECE_TEMPLATE_START);
    const endIndex = rawContent.indexOf(PIECE_TEMPLATE_END);
    if (startIndex === -1 || endIndex === -1 || endIndex < startIndex) return rawContent;

    const templateContent = rawContent.slice(startIndex + PIECE_TEMPLATE_START.length, endIndex);
    const pieceTemplateValues = parsePieceTemplateContent(templateContent);

    hydrateSelectedPieceBusinessAd(pieceTemplateValues['🏷️ 선택 광고']);
    hydratePieceLocationFields(pieceTemplateValues['📍 장소']);

    const dateTimeInput = document.getElementById('piece-datetime');
    const dateTimeValue = normalizePieceDateTimeForInput(pieceTemplateValues['🕘 시간']);
    if (dateTimeInput && dateTimeValue) dateTimeInput.value = dateTimeValue;

    hydratePieceCapacityFields(pieceTemplateValues['👥 인원']);
    hydratePieceRangeFields(pieceTemplateValues['🎂 연령대'], 'piece-age-min', 'piece-age-max');
    setPieceSelectValue(document.getElementById('piece-cost'), pieceTemplateValues['💰 1인 예상 비용']);
    setPieceSelectValue(document.getElementById('piece-drinking'), pieceTemplateValues['🍻 주량']);

    updatePieceRangeOptions();
    return stripPieceTemplate(rawContent);
}

function getFileMimeType(file) {
    const type = String(file?.type || '').toLowerCase();
    const name = String(file?.name || '').toLowerCase();

    if (/\.jpe?g$/.test(name)) return 'image/jpeg';
    if (/\.png$/.test(name)) return 'image/png';
    if (/\.gif$/.test(name)) return 'image/gif';
    if (/\.webp$/.test(name)) return 'image/webp';
    if (/\.heic$/.test(name)) return 'image/heic';
    if (/\.heif$/.test(name)) return 'image/heif';

    if (type && type !== 'application/octet-stream') return type;

    // 일부 모바일 브라우저는 갤러리 사진명을 `image:...` 또는 `image%3A...`처럼 주고 MIME 타입을 비워둡니다.
    if (/^image(?::|%3a)/i.test(name)) return 'image/jpeg';

    return '';
}

function hasKnownNonImageExtension(file) {
    const name = String(file?.name || '').toLowerCase();
    if (!/\.[a-z0-9]{2,10}$/.test(name)) return false;
    return !/\.(jpe?g|png|gif|webp|heic|heif)$/i.test(name);
}

function isImageFile(file) {
    const mimeType = getFileMimeType(file);
    if (mimeType) return mimeType.startsWith('image/');

    // accept="image/*"로 열린 모바일 선택기는 실제 이미지여도 type/name이 비어 있을 수 있어 우선 허용하고, 제출 직전에 헤더로 재검증합니다.
    return !hasKnownNonImageExtension(file);
}

async function detectImageMimeTypeFromHeader(file) {
    try {
        const headerBuffer = await file.slice(0, 16).arrayBuffer();
        const bytes = new Uint8Array(headerBuffer);
        const ascii = Array.from(bytes).map((byte) => String.fromCharCode(byte)).join('');

        if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return 'image/jpeg';
        if (bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47) return 'image/png';
        if (ascii.startsWith('GIF87a') || ascii.startsWith('GIF89a')) return 'image/gif';
        if (ascii.startsWith('RIFF') && ascii.slice(8, 12) === 'WEBP') return 'image/webp';
        if (ascii.slice(4, 8) === 'ftyp' && /(heic|heix|hevc|hevx|mif1|msf1)/i.test(ascii.slice(8, 16))) {
            return 'image/heic';
        }
    } catch (_error) {
        return '';
    }

    return '';
}

function normalizeDataUrlMimeType(dataUrl, mimeType) {
    const normalizedMimeType = String(mimeType || '').toLowerCase();
    if (!normalizedMimeType.startsWith('image/')) return dataUrl;

    return String(dataUrl || '').replace(/^data:[^;,]*;base64,/i, `data:${normalizedMimeType};base64,`);
}

function estimateDataUrlBytes(dataUrl) {
    const base64Body = String(dataUrl || '').split(',')[1] || '';
    if (!base64Body) return 0;
    const padding = base64Body.endsWith('==') ? 2 : (base64Body.endsWith('=') ? 1 : 0);
    return Math.floor((base64Body.length * 3) / 4) - padding;
}

function readFileAsDataUrl(file) {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result);
        reader.onerror = () => reject(new Error('이미지 읽기에 실패했습니다.'));
        reader.readAsDataURL(file);
    });
}

function loadImageFromFile(file) {
    return new Promise((resolve, reject) => {
        const imageUrl = URL.createObjectURL(file);
        const image = new Image();
        image.onload = () => {
            URL.revokeObjectURL(imageUrl);
            resolve(image);
        };
        image.onerror = () => {
            URL.revokeObjectURL(imageUrl);
            reject(new Error('이미지 미리보기 변환에 실패했습니다.'));
        };
        image.src = imageUrl;
    });
}

function canvasToBlob(canvas, type, quality) {
    return new Promise((resolve, reject) => {
        canvas.toBlob((blob) => {
            if (blob) resolve(blob);
            else reject(new Error('이미지 압축에 실패했습니다.'));
        }, type, quality);
    });
}

async function compressImageFile(file) {
    const image = await loadImageFromFile(file);
    const originalWidth = image.naturalWidth || image.width;
    const originalHeight = image.naturalHeight || image.height;
    const scale = Math.min(1, IMAGE_RESIZE_MAX_DIMENSION / Math.max(originalWidth, originalHeight));
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(originalWidth * scale));
    canvas.height = Math.max(1, Math.round(originalHeight * scale));

    const context = canvas.getContext('2d');
    context.drawImage(image, 0, 0, canvas.width, canvas.height);

    let quality = 0.85;
    let blob = await canvasToBlob(canvas, 'image/jpeg', quality);
    while (blob.size > IMAGE_COMPRESSION_TARGET_BYTES && quality > 0.45) {
        quality -= 0.1;
        blob = await canvasToBlob(canvas, 'image/jpeg', quality);
    }

    if (blob.size > IMAGE_COMPRESSION_TARGET_BYTES) {
        const reducedCanvas = document.createElement('canvas');
        reducedCanvas.width = Math.max(1, Math.round(canvas.width * 0.75));
        reducedCanvas.height = Math.max(1, Math.round(canvas.height * 0.75));
        reducedCanvas.getContext('2d').drawImage(canvas, 0, 0, reducedCanvas.width, reducedCanvas.height);
        blob = await canvasToBlob(reducedCanvas, 'image/jpeg', 0.65);
    }

    if (blob.size > MAX_POST_IMAGE_UPLOAD_BYTES) {
        throw new Error('이미지 용량이 너무 큽니다. 8MB 이하의 사진을 선택해주세요.');
    }

    return readFileAsDataUrl(blob);
}

async function prepareImageForUpload(file) {
    const declaredMimeType = getFileMimeType(file);
    const headerMimeType = await detectImageMimeTypeFromHeader(file);
    const mimeType = headerMimeType || declaredMimeType;

    if (!DIRECT_UPLOAD_IMAGE_TYPES.includes(mimeType)) {
        throw new Error('JPG, PNG, GIF, WEBP, HEIC 이미지만 업로드할 수 있습니다.');
    }

    if (file.size > MAX_POST_IMAGE_UPLOAD_BYTES) {
        throw new Error('이미지 용량이 너무 큽니다. 8MB 이하의 사진을 선택해주세요.');
    }

    if (mimeType === 'image/gif') {
        return normalizeDataUrlMimeType(await readFileAsDataUrl(file), mimeType);
    }

    if (COMPRESSIBLE_IMAGE_TYPES.includes(mimeType)) {
        try {
            return await compressImageFile(file);
        } catch (error) {
            // iOS/Android 일부 브라우저는 HEIC 또는 content URI 이미지를 canvas로 열지 못할 수 있습니다.
            // 서버 허용 용량(8MB) 이내라면 원본 data URL로 폴백해 모바일 업로드 실패를 방지합니다.
            console.warn('이미지 압축 실패, 원본 업로드로 전환:', error);
        }
    }

    const dataUrl = normalizeDataUrlMimeType(await readFileAsDataUrl(file), mimeType);
    if (estimateDataUrlBytes(dataUrl) > MAX_POST_IMAGE_UPLOAD_BYTES) {
        throw new Error('이미지 용량이 너무 큽니다. 8MB 이하의 사진을 선택해주세요.');
    }
    return dataUrl;
}

// ---------------------------------------------------------------------------
// 게시글 본문 웹 에디터 (광고프로필 상세정보와 동일한 Quill 에디터)
// ---------------------------------------------------------------------------
let postContentEditor = null;
let selectedPostEditorImage = null;

function isPostEditorReady() {
    return Boolean(postContentEditor);
}

function getPostEditorPlainText() {
    if (!postContentEditor) {
        return String(document.getElementById('content')?.value || '').trim();
    }
    return String(postContentEditor.getText() || '').replace(/\s+$/g, '').trim();
}

function getPostEditorImages() {
    return postContentEditor ? Array.from(postContentEditor.root.querySelectorAll('img')) : [];
}

function getPostEditorHtml() {
    if (!postContentEditor?.root) return '';
    const hasContent = Boolean(getPostEditorPlainText()) || getPostEditorImages().length > 0;
    if (!hasContent) return '';

    // 이미지 선택 표시(편집용 클래스)는 저장 본문에 남기지 않습니다.
    const clone = postContentEditor.root.cloneNode(true);
    clone.querySelectorAll('.post-editor-image-selected').forEach((image) => {
        image.classList.remove('post-editor-image-selected');
        if (!image.getAttribute('class')) image.removeAttribute('class');
    });
    return clone.innerHTML.trim();
}

/**
 * 저장할 본문(템플릿 제외) 값을 반환합니다. 에디터를 쓰면 리치 마커가 붙은 HTML, 아니면 평문입니다.
 */
function getPostBodyValueForSubmit() {
    if (!postContentEditor) {
        return String(document.getElementById('content')?.value || '').trim();
    }
    const html = getPostEditorHtml();
    return html ? `${POST_RICH_CONTENT_MARKER}${html}` : '';
}

function syncContentInputFromEditor() {
    const contentInput = document.getElementById('content');
    if (contentInput && postContentEditor) contentInput.value = getPostEditorHtml();
}

function getPostEditorImageWidthPercent(imageElement) {
    const rawWidth = String(imageElement?.style?.width || imageElement?.getAttribute('width') || '100%').trim();
    const percentMatch = rawWidth.match(/^(\d{1,3})(?:\.\d+)?%$/u);
    const numericWidth = percentMatch ? Number(percentMatch[1]) : Number.parseInt(rawWidth, 10);
    if (Number.isFinite(numericWidth)) return Math.min(100, Math.max(20, Math.round(numericWidth / 5) * 5));
    return 100;
}

function applyPostEditorImageWidth(imageElement, widthPercent) {
    if (!imageElement) return;
    const normalizedWidth = Math.min(100, Math.max(20, Number.parseInt(widthPercent, 10) || 100));
    imageElement.style.width = `${normalizedWidth}%`;
    imageElement.style.maxWidth = '100%';
    imageElement.style.height = 'auto';
    imageElement.style.display = normalizedWidth >= 100 ? 'block' : 'inline-block';
}

function restorePostEditorImageWidthsFromHtml(sourceHtml) {
    if (!sourceHtml || !postContentEditor) return;
    const template = document.createElement('template');
    template.innerHTML = String(sourceHtml || '');
    const sourceImages = Array.from(template.content.querySelectorAll('img'));
    getPostEditorImages().forEach((editorImage, index) => {
        const sourceImage = sourceImages[index];
        if (sourceImage) applyPostEditorImageWidth(editorImage, getPostEditorImageWidthPercent(sourceImage));
    });
}

function setSelectedPostEditorImage(imageElement) {
    const resizeControl = document.getElementById('post-editor-image-resize');
    const sizeInput = document.getElementById('post-editor-image-size');
    const sizeValue = document.getElementById('post-editor-image-size-value');

    if (selectedPostEditorImage && selectedPostEditorImage !== imageElement) {
        selectedPostEditorImage.classList.remove('post-editor-image-selected');
    }
    selectedPostEditorImage = imageElement || null;
    resizeControl?.classList.toggle('hidden', !imageElement);
    if (!imageElement) return;

    imageElement.classList.add('post-editor-image-selected');
    const widthPercent = getPostEditorImageWidthPercent(imageElement);
    if (sizeInput) sizeInput.value = String(widthPercent);
    if (sizeValue) sizeValue.textContent = `${widthPercent}%`;
    positionPostEditorImageResize();
}

/**
 * 이미지 크기 조절 바를 선택한 이미지 바로 위에 띄웁니다.
 * 크기를 바꿔도 이미지 윗변은 그대로라 바와 이미지가 계속 붙어 있습니다.
 * (에디터 래퍼 .post-editor 기준 절대 위치)
 */
function positionPostEditorImageResize() {
    const resizeControl = document.getElementById('post-editor-image-resize');
    const editorWrapper = resizeControl?.closest('.post-editor');
    const image = selectedPostEditorImage;
    if (!resizeControl || !editorWrapper || !image || resizeControl.classList.contains('hidden')) return;

    const wrapperRect = editorWrapper.getBoundingClientRect();
    const imageRect = image.getBoundingClientRect();
    const gap = 8;
    // 라벨 + 슬라이더 + % 표시가 편하게 들어가는 최소 너비
    const minControlWidth = 280;
    const controlWidth = Math.min(Math.max(imageRect.width, minControlWidth), wrapperRect.width - gap * 2);
    const maxLeft = wrapperRect.width - controlWidth - gap;
    const left = Math.min(Math.max(imageRect.left - wrapperRect.left, gap), Math.max(gap, maxLeft));

    resizeControl.style.width = `${controlWidth}px`;
    resizeControl.style.left = `${left}px`;
    // 맨 위 이미지라 위쪽 공간이 없으면 툴바 위에 겹쳐서라도 에디터 안에 둡니다.
    const top = imageRect.top - wrapperRect.top - resizeControl.offsetHeight - gap;
    resizeControl.style.top = `${Math.max(gap, top)}px`;
}

/**
 * 에디터 본문을 HTML로 채웁니다. (수정 모드 로드용)
 */
function setPostEditorHtml(html) {
    const normalizedHtml = String(html || '').trim();
    if (!postContentEditor?.clipboard) {
        const contentInput = document.getElementById('content');
        if (contentInput) contentInput.value = normalizedHtml;
        return;
    }

    postContentEditor.setContents([], 'silent');
    if (normalizedHtml) {
        postContentEditor.clipboard.dangerouslyPasteHTML(normalizedHtml, 'silent');
        restorePostEditorImageWidthsFromHtml(normalizedHtml);
    }
    postContentEditor.setSelection(null, 'silent');
    syncContentInputFromEditor();
}

/**
 * 기존 평문 게시글(+하단 첨부 이미지)을 에디터용 HTML로 변환합니다.
 */
function convertLegacyPostToEditorHtml(plainText, imageUrls = []) {
    const paragraphs = String(plainText || '').split(/\r?\n/).map((line) => (line ? `<p>${sanitizeHTML(line)}</p>` : '<p><br></p>'));
    const images = imageUrls.map((url) => `<p><img src="${sanitizeHTML(url)}" style="width: 100%; max-width: 100%; height: auto; display: block;"></p>`);
    return [...paragraphs, ...images].join('');
}

async function insertImagesIntoPostEditor(files = []) {
    if (!postContentEditor) return;
    const imageFiles = Array.from(files || []).filter(Boolean);
    if (!imageFiles.length) return;

    if (imageFiles.some((file) => !isImageFile(file))) {
        alert('이미지 파일만 업로드할 수 있습니다.');
        return;
    }

    const availableCount = MAX_POST_IMAGE_COUNT - getPostEditorImages().length;
    if (availableCount <= 0 || imageFiles.length > availableCount) {
        alert(`이미지는 최대 ${MAX_POST_IMAGE_COUNT}개까지 첨부할 수 있습니다. (추가 가능: ${Math.max(0, availableCount)}개)`);
        return;
    }

    const imageButton = document.querySelector('#post-content-toolbar .ql-image');
    if (imageButton) imageButton.disabled = true;

    try {
        for (const file of imageFiles) {
            const imageUrl = await prepareImageForUpload(file);
            // 같은 문단에 이미지가 이어 붙으면 크기를 줄였을 때 옆으로 이동해 편집이 어려우므로 별도 줄로 넣습니다.
            const selection = postContentEditor.getSelection(true);
            let insertIndex = selection ? selection.index : Math.max(0, postContentEditor.getLength() - 1);
            const [, offsetInLine] = postContentEditor.getLine(insertIndex);
            if (offsetInLine > 0) {
                postContentEditor.insertText(insertIndex, '\n', 'user');
                insertIndex += 1;
            }
            postContentEditor.insertEmbed(insertIndex, 'image', imageUrl, 'user');
            postContentEditor.insertText(insertIndex + 1, '\n', 'user');
            postContentEditor.setSelection(insertIndex + 2, 0, 'silent');

            const insertedImage = getPostEditorImages().find((image) => image.getAttribute('src') === imageUrl && !image.style.width);
            applyPostEditorImageWidth(insertedImage, 100);
            setSelectedPostEditorImage(insertedImage || null);
        }
        handlePostEditorChanged();
    } catch (error) {
        alert(error.message || '이미지 첨부에 실패했습니다.');
    } finally {
        if (imageButton) imageButton.disabled = false;
    }
}

function handlePostEditorChanged() {
    syncContentInputFromEditor();
    updateCharCount('content', 1000);
    validateForm();
}

function setupPostContentEditor() {
    const editorElement = document.getElementById('post-content-editor');
    const contentInput = document.getElementById('content');
    const imageInput = document.getElementById('post-editor-image-input');
    const sizeInput = document.getElementById('post-editor-image-size');
    const sizeValue = document.getElementById('post-editor-image-size-value');

    if (!editorElement || !contentInput) return;

    if (!window.Quill) {
        // 에디터 스크립트를 불러오지 못하면 기존 텍스트 입력으로 대체합니다.
        contentInput.classList.remove('hidden');
        contentInput.addEventListener('input', () => {
            updateCharCount('content', 1000);
            validateForm();
        });
        editorElement.closest('.post-editor')?.classList.add('hidden');
        return;
    }

    postContentEditor = new window.Quill(editorElement, {
        theme: 'snow',
        placeholder: '내용을 입력하세요',
        modules: {
            toolbar: {
                container: '#post-content-toolbar',
                handlers: {
                    image() {
                        imageInput?.click();
                    }
                }
            }
        }
    });

    if (typeof keepQuillCaretAboveStickyToolbar === 'function') keepQuillCaretAboveStickyToolbar(postContentEditor);

    postContentEditor.on('text-change', () => {
        if (selectedPostEditorImage && !postContentEditor.root.contains(selectedPostEditorImage)) {
            setSelectedPostEditorImage(null);
        }
        handlePostEditorChanged();
        // 슬라이더 조작 중 생기는 본문 변경으로는 바 위치를 옮기지 않습니다.
        if (document.activeElement !== sizeInput) positionPostEditorImageResize();
    });

    postContentEditor.root.addEventListener('click', (event) => {
        setSelectedPostEditorImage(event.target?.closest?.('img') || null);
    });

    // 이미지가 로드되며 높이가 바뀌거나, 화면 크기/에디터 스크롤이 바뀌면 위치를 다시 맞춥니다.
    postContentEditor.root.addEventListener('load', positionPostEditorImageResize, true);
    postContentEditor.root.addEventListener('scroll', positionPostEditorImageResize);
    window.addEventListener('resize', positionPostEditorImageResize);

    // 에디터 밖을 누르면 크기 조절 바를 닫습니다.
    document.addEventListener('mousedown', (event) => {
        if (!selectedPostEditorImage) return;
        const editorWrapper = editorElement.closest('.post-editor');
        if (editorWrapper && !editorWrapper.contains(event.target)) setSelectedPostEditorImage(null);
    });

    // 붙여넣기/끌어놓기한 이미지 파일도 압축·개수 제한을 거쳐 에디터 안에 삽입합니다.
    const handleImageTransfer = (event, dataTransfer) => {
        const files = Array.from(dataTransfer?.files || []).filter((file) => isImageFile(file));
        if (!files.length) return;
        event.preventDefault();
        event.stopPropagation();
        insertImagesIntoPostEditor(files);
    };
    postContentEditor.root.addEventListener('paste', (event) => handleImageTransfer(event, event.clipboardData), true);
    postContentEditor.root.addEventListener('drop', (event) => handleImageTransfer(event, event.dataTransfer), true);

    imageInput?.addEventListener('change', async () => {
        const files = Array.from(imageInput.files || []);
        imageInput.value = '';
        await insertImagesIntoPostEditor(files);
    });

    // 슬라이더를 놓았을 때 이미지 위치가 바뀌었으면(옆 이미지와 한 줄이 되는 등) 바를 다시 맞춥니다.
    sizeInput?.addEventListener('change', positionPostEditorImageResize);

    sizeInput?.addEventListener('input', () => {
        if (!selectedPostEditorImage || !postContentEditor.root.contains(selectedPostEditorImage)) {
            setSelectedPostEditorImage(null);
            return;
        }
        applyPostEditorImageWidth(selectedPostEditorImage, sizeInput.value);
        if (sizeValue) sizeValue.textContent = `${sizeInput.value}%`;
        // 크기를 바꾸는 동안 바가 따라 움직이면 조작이 어려우므로 위치는 이미지를 클릭한 시점에 고정합니다.
        handlePostEditorChanged();
    });
}

function getModeFromQuery() {
    const params = new URLSearchParams(window.location.search);
    const mode = params.get('mode');
    const postId = params.get('postId') || params.get('id');

    isEditMode = mode === 'edit' && Boolean(postId);
    editingPostId = isEditMode ? postId : null;
}

async function initCreatePost() {
    getModeFromQuery();
    setMinimumPieceDateTime();
    await setupPieceLocationOptions();
    await setupPieceBusinessAdSelector();
    setupPostContentEditor();
    setupEventListeners();
    await setupBoardOptions();
    setupModeUI();
    validateForm();

    if (isEditMode) {
        await loadPostForEdit();
    }
}

function setupModeUI() {
    const submitBtn = document.getElementById('submit-btn');
    const boardName = document.querySelector('.community-board-name');
    const description = document.querySelector('.main-content .text-muted');

    if (boardName) {
        boardName.textContent = isEditMode ? '게시글 수정' : '새 글 작성';
    }

    if (description) {
        description.textContent = isEditMode
            ? '기존 게시글 내용을 수정해보세요'
            : '미드나잇 맨즈에 새로운 이야기를 공유해보세요';
    }

    if (submitBtn) {
        submitBtn.textContent = isEditMode ? '수정' : '등록';
    }
}

async function setupBoardOptions() {
    const boardTypeSelect = document.getElementById('board-type');
    if (!boardTypeSelect) return;

    let me = Auth.getUser();
    if (!me) {
        try {
            me = await APIClient.get('/auth/me');
        } catch (_error) {
            me = null;
        }
    }

    isBusinessUser = Boolean(me?.isBusiness || me?.isAdvertiser || String(me?.role || '').toUpperCase() === 'BUSINESS');
    const isAdmin = Boolean(me?.isAdmin || String(me?.role || '').toUpperCase() === 'ADMIN');

    if (!isAdmin) {
        const adminOnlyBoardTypes = new Set(['EVENT', 'NEWS']);
        Array.from(boardTypeSelect.options)
            .filter((option) => adminOnlyBoardTypes.has(option.value))
            .forEach((option) => option.remove());
    }

    if (!isBusinessUser && !isAdmin) {
        const promotionOption = Array.from(boardTypeSelect.options).find((option) => option.value === 'PROMOTION');
        if (promotionOption) {
            promotionOption.remove();
        }
        if (boardTypeSelect.value === 'PROMOTION') {
            boardTypeSelect.value = 'FREE';
        }
        return;
    }

    if (!isBusinessUser) return;

    boardTypeSelect.value = 'PROMOTION';
    Array.from(boardTypeSelect.options)
        .filter((option) => option.value !== 'PROMOTION')
        .forEach((option) => option.remove());
}

function setupEventListeners() {
    const postForm = document.getElementById('post-form');
    const titleInput = document.getElementById('title');
    const boardTypeSelect = document.getElementById('board-type');

    if (postForm) {
        postForm.addEventListener('submit', handleSubmit);
    }

    if (titleInput) {
        titleInput.addEventListener('input', function() {
            updateCharCount('title', 255);
            validateForm();
        });
    }


    if (boardTypeSelect) {
        boardTypeSelect.addEventListener('change', function() {
            togglePieceFields();
            validateForm();
        });
    }

    getPieceInputs().forEach((input) => {
        const handlePieceInputChange = () => {
            setMinimumPieceDateTime();
            updatePieceRangeOptions();
            validateForm();
        };
        input.addEventListener('input', handlePieceInputChange);
        input.addEventListener('change', handlePieceInputChange);
    });
    updatePieceRangeOptions();
    togglePieceFields();
}

function navigateToPostDetail(postOrId, fallbackTitle = '') {
    window.location.href = createPostDetailPath(postOrId, fallbackTitle);
}

function handlePostSubmitSuccess(post) {
    navigateToPostDetail(post || editingPostId, document.getElementById('title')?.value.trim() || '');
}

function updateCharCount(fieldId, maxLength) {
    const field = document.getElementById(fieldId);
    const counter = document.getElementById(`${fieldId}-count`);

    if (!field || !counter) return;

    const currentLength = fieldId === 'content' ? getPostEditorPlainText().length : field.value.length;
    counter.textContent = `${currentLength}/${maxLength}`;
    counter.style.color = currentLength > maxLength ? '#dc3545' : '#6c757d';
}

function validateForm() {
    const title = document.getElementById('title');
    const submitBtn = document.getElementById('submit-btn');
    if (!title || !submitBtn) return;

    const plainContent = getPostEditorPlainText();
    const hasSelectedBoard = isBusinessUser || Boolean(getSelectedBoardType());
    const isValid = hasSelectedBoard &&
        title.value.trim().length > 0 &&
        plainContent.length >= 6 &&
        title.value.length <= 255 &&
        buildPieceTemplateContent(plainContent).length <= 1000 &&
        getPostEditorImages().length <= MAX_POST_IMAGE_COUNT &&
        areRequiredPieceFieldsFilled();

    submitBtn.disabled = !isValid || isSubmitting;
}

async function loadPostForEdit() {
    try {
        const response = await APIClient.get(`/posts/${editingPostId}`);
        const post = response.post || response;

        const titleInput = document.getElementById('title');

        if (titleInput) titleInput.value = post.title || '';

        const boardTypeSelect = document.getElementById('board-type');
        const editingBoardType = String(post.boardType || post.board_type || '').toUpperCase();
        if (boardTypeSelect && editingBoardType) {
            boardTypeSelect.value = editingBoardType;
            togglePieceFields();
        }

        if (editingBoardType === 'PIECE') {
            applyPieceFieldDefaults({ includeDateTime: false, replacePastDateTime: false });
        }

        const editingBody = hydratePieceFieldsFromContent(post.content || '');

        if (editingBoardType === 'PIECE') {
            const hasExistingPieceDateTime = Boolean(document.getElementById('piece-datetime')?.value);
            applyPieceFieldDefaults({ includeDateTime: !hasExistingPieceDateTime, replacePastDateTime: false });
        }

        const normalizedImageUrls = Array.isArray(post.imageUrls)
            ? post.imageUrls
            : Array.isArray(post.images)
                ? post.images
                : (post.imageUrl ? [post.imageUrl] : []);

        existingImageUrls = normalizedImageUrls
            .map((url) => String(url || '').trim())
            .filter((url) => url.length > 0)
            .slice(0, MAX_POST_IMAGE_COUNT);

        if (isRichPostContent(editingBody)) {
            setPostEditorHtml(stripRichPostContentMarker(editingBody));
            // 에디터 도입 전 첨부 이미지 중 본문에 없는 것은 본문 끝에 이어 붙여 함께 관리합니다.
            const inlineImageSources = new Set(getPostEditorImages().map((image) => image.getAttribute('src')));
            const missingImageUrls = existingImageUrls.filter((url) => !inlineImageSources.has(url));
            if (missingImageUrls.length && isPostEditorReady()) {
                setPostEditorHtml(`${stripRichPostContentMarker(editingBody)}${convertLegacyPostToEditorHtml('', missingImageUrls)}`);
            }
        } else if (isPostEditorReady()) {
            // 기존 평문 게시글은 본문 텍스트와 하단 첨부 이미지를 에디터 안으로 옮겨 수정합니다.
            setPostEditorHtml(convertLegacyPostToEditorHtml(editingBody, existingImageUrls));
        } else {
            const contentInput = document.getElementById('content');
            if (contentInput) contentInput.value = editingBody;
        }

        updateCharCount('title', 255);
        updateCharCount('content', 1000);

        validateForm();
    } catch (error) {
        console.error('수정할 게시글 로드 실패:', error);
        alert('수정할 게시글을 불러오지 못했습니다.');
        navigateToPostDetail(editingPostId);
    }
}

async function handleSubmit(event) {
    event.preventDefault();

    if (isSubmitting) return;

    const titleValue = document.getElementById('title')?.value.trim() || '';
    const plainContentValue = getPostEditorPlainText();
    const bodyValue = getPostBodyValueForSubmit();
    const contentValue = buildPieceTemplateContent(bodyValue);
    const plainContentLength = buildPieceTemplateContent(plainContentValue).length;
    const submitBtn = document.getElementById('submit-btn');
    const boardTypeSelect = document.getElementById('board-type');
    const boardType = isBusinessUser
        ? 'PROMOTION'
        : getSelectedBoardType();
    const isNotice = false;
    const noticeTargetBoards = [];

    if (!boardType) {
        alert('게시판을 선택해주세요.');
        boardTypeSelect?.focus();
        return;
    }

    if (boardType === 'PIECE' && !canCurrentUserUsePieceBoard()) {
        alert('조각 게시글 작성은 3레벨(단골) 이상 회원만 이용할 수 있습니다.');
        return;
    }

    if (!titleValue || !plainContentValue) {
        alert('제목과 내용을 모두 입력해주세요.');
        return;
    }

    if (plainContentValue.length < 6) {
        alert('내용은 최소 6자 이상 입력해주세요.');
        return;
    }

    if (plainContentLength > 1000) {
        alert('조각게시판 작성 양식을 포함해 내용은 1000자 이하로 입력해주세요.');
        return;
    }

    if (!validateNoBlockedExpression(titleValue, '게시글 제목')) {
        return;
    }

    const pieceValidationError = getPieceValidationError();
    if (pieceValidationError) {
        alert(pieceValidationError);
        const invalidPieceInput = getPieceInputs().find((input) => input.dataset.pieceRequired === 'true' && !input.value.trim())
            || document.getElementById('piece-datetime')
            || document.getElementById('piece-capacity-min')
            || document.getElementById('piece-age-min');
        invalidPieceInput?.focus();
        return;
    }

    if (getPostEditorImages().length > MAX_POST_IMAGE_COUNT) {
        alert(`이미지는 최대 ${MAX_POST_IMAGE_COUNT}개까지 첨부할 수 있습니다.`);
        return;
    }

    if (!validateNoBlockedExpression(buildPieceTemplateContent(plainContentValue), '게시글 내용')) {
        return;
    }

    isSubmitting = true;
    if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.textContent = '등록 중...';
    }

    try {
        // 웹 에디터 사용 시 이미지는 본문 HTML 안에 들어 있고, 서버가 S3 업로드 후 imageUrls를 본문 기준으로 다시 계산합니다.
        const imageUrls = isPostEditorReady() ? [] : existingImageUrls;
        const payload = {
            title: titleValue,
            content: contentValue,
            boardType,
            board_type: boardType,
            isNotice,
            noticeType: isNotice ? 'IMPORTANT' : null,
            noticeTargetBoards,
            imageUrls: imageUrls.slice(0, MAX_POST_IMAGE_COUNT)
        };

        const response = isEditMode
            ? await APIClient.put(`/posts/${editingPostId}`, payload)
            : await APIClient.post('/posts', payload);

        alert(isEditMode ? '글이 수정되었습니다!' : '글이 작성되었습니다!');
        handlePostSubmitSuccess(response?.post || { id: editingPostId, title: titleValue });
    } catch (error) {
        console.error('글 작성 에러:', error);
        if (error.status === 401) {
            alert('로그인이 필요합니다. 다시 로그인해주세요.');
            window.location.href = '/login';
            return;
        }

        alert(error.message || '글 작성 중 오류가 발생했습니다.');
    } finally {
        isSubmitting = false;
        if (submitBtn) {
            submitBtn.disabled = false;
            submitBtn.textContent = isEditMode ? '수정' : '등록';
        }
        validateForm();
    }
}

if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initCreatePost);
} else {
    initCreatePost();
}

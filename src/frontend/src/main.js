/**
 * 파일 역할: 프론트엔드 애플리케이션을 초기화하고 루트 컴포넌트를 마운트하는 진입점 파일.
 */
import { createApp } from 'vue';
import router from './router/index.js';
import App from './App.js';

// 작성 에디터(게시글/광고프로필 등)는 드래그·전체선택·복사·붙여넣기가 가능해야 하므로 전역 차단에서 제외합니다.
const INTERACTION_ALLOWED_SELECTOR = 'input, textarea, select, [contenteditable]:not([contenteditable="false"]), [role="textbox"], .ql-container, .ql-editor, .ad-profile-editor--quill, .post-editor--quill, #post-content, #post-content *';
const ADMIN_INTERACTION_ALLOWED_PATH_PREFIX = '/admin';
// 크리스마스 UI 이벤트 노출 기간(한국 시간). 기간이 지나면 관련 파일을 아예 받지 않습니다.
const CHRISTMAS_EVENT_PERIOD = { start: '2026-12-01T00:00:00+09:00', end: '2027-01-01T00:00:00+09:00' };
let isDevToolsBlocked = false;

const isLocalEnvironment = () => window.MNMS_PUBLIC_CONFIG?.isLocalEnv === true;
const isDevToolsBypassAllowed = () => window.MNMS_PUBLIC_CONFIG?.allowDevtools === true;
// 검색엔진 렌더러(Googlebot 등)는 콘솔을 수집하는 자동화 브라우저라 devtools-detector의 performanceChecker가
// "개발자 도구 열림"으로 오탐합니다. 그러면 화면 전체가 차단 화면으로 바뀌어 색인할 본문이 사라지므로 크롤러는 제외합니다.
const SEARCH_CRAWLER_USER_AGENT_PATTERN = /bot\b|bot\/|crawler|spider|slurp|google-inspectiontool|googleother|google-extended|mediapartners-google|adsbot|apis-google|feedfetcher|lighthouse|yeti\/|daum\/|daumoa|bingpreview|facebookexternalhit|kakaotalk-scrap/i;
const isSearchCrawler = () => SEARCH_CRAWLER_USER_AGENT_PATTERN.test(String(window.navigator?.userAgent || ''));
const shouldBypassDevToolsProtection = () => isLocalEnvironment() || isDevToolsBypassAllowed() || isSearchCrawler();

const isAdminPage = () => {
  const { pathname } = window.location;
  return pathname === ADMIN_INTERACTION_ALLOWED_PATH_PREFIX || pathname.startsWith(`${ADMIN_INTERACTION_ALLOWED_PATH_PREFIX}/`);
};

const showDevToolsBlockedScreen = () => {
  if (shouldBypassDevToolsProtection() || isAdminPage() || document.getElementById('devtools-blocked-screen')) {
    return;
  }

  isDevToolsBlocked = true;

  const blockedScreen = document.createElement('div');
  blockedScreen.id = 'devtools-blocked-screen';
  blockedScreen.setAttribute('role', 'alert');
  blockedScreen.setAttribute('aria-live', 'assertive');
  blockedScreen.style.cssText = [
    'position:fixed',
    'inset:0',
    'z-index:2147483647',
    'display:flex',
    'align-items:center',
    'justify-content:center',
    'padding:24px',
    'background:#0f172a',
    'color:#ffffff',
    'font-family:system-ui,-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif',
    'text-align:center'
  ].join(';');
  blockedScreen.innerHTML = `
    <div style="max-width:420px;line-height:1.6;">
      <strong style="display:block;font-size:22px;margin-bottom:12px;">접근이 제한되었습니다</strong>
      <span style="display:block;font-size:15px;color:#cbd5e1;">개발자 도구 사용이 감지되어 화면을 보호합니다.<br>개발자 도구를 닫은 뒤 새로고침해 주세요.</span>
    </div>
  `;

  if (document.body) {
    document.body.replaceChildren(blockedScreen);
  } else {
    document.documentElement.replaceChildren(document.head, blockedScreen);
  }
};

const bindDevToolsDetector = () => {
  if (shouldBypassDevToolsProtection()) {
    return;
  }

  const detector = window.devtoolsDetector;

  if (!detector || typeof detector.addListener !== 'function' || typeof detector.launch !== 'function') {
    return;
  }

  detector.addListener((isOpen) => {
    if (isOpen) {
      showDevToolsBlockedScreen();
    }
  });

  detector.launch();
};

bindDevToolsDetector();

// selectstart/selectionchange 등은 텍스트 노드를 target으로 넘기는 경우가 많아(특히 contenteditable 에디터)
// 부모 요소로 정규화하지 않으면 에디터 안에서도 선택이 막힙니다.
const resolveEventElement = (target) => {
  if (target instanceof Element) {
    return target;
  }

  if (target && target.nodeType === Node.TEXT_NODE) {
    return target.parentElement;
  }

  return null;
};

const isInteractionAllowedTarget = (target) => {
  const element = resolveEventElement(target);
  if (!element) {
    return false;
  }

  return Boolean(element.closest(INTERACTION_ALLOWED_SELECTOR));
};

const isSelectionInAllowedTarget = () => {
  if (!window.getSelection) {
    return false;
  }

  const selection = window.getSelection();
  const anchorNode = selection?.anchorNode;
  const focusNode = selection?.focusNode;
  if (!anchorNode && !focusNode) {
    return false;
  }

  // 선택 범위의 시작과 끝이 모두 허용 영역 안에 있어야 합니다. (에디터 밖 본문까지 끌어서 복사하는 것은 계속 차단)
  return (!anchorNode || isInteractionAllowedTarget(anchorNode)) && (!focusNode || isInteractionAllowedTarget(focusNode));
};

const preventDefault = (event) => {
  if (isLocalEnvironment() || isAdminPage() || isInteractionAllowedTarget(event.target)) {
    return;
  }

  event.preventDefault();
};

document.addEventListener('contextmenu', preventDefault, true);
document.addEventListener('dragstart', preventDefault, true);
document.addEventListener('drop', preventDefault, true);
document.addEventListener('selectstart', preventDefault, true);
document.addEventListener('mousedown', (event) => {
  if (isLocalEnvironment() || isAdminPage() || isInteractionAllowedTarget(event.target)) {
    return;
  }

  if (event.detail > 1) {
    event.preventDefault();
  }
}, true);
document.addEventListener('selectionchange', (event) => {
  if (isLocalEnvironment() || isAdminPage() || isInteractionAllowedTarget(document.activeElement) || isSelectionInAllowedTarget()) {
    return;
  }

  if (window.getSelection) {
    const selection = window.getSelection();
    if (selection && selection.type === 'Range') {
      selection.removeAllRanges();
    }
  }
}, true);

if (!isDevToolsBlocked && document.getElementById('app')) {
  createApp(App).use(router).mount('#app');

  const now = Date.now();
  if (now >= Date.parse(CHRISTMAS_EVENT_PERIOD.start) && now < Date.parse(CHRISTMAS_EVENT_PERIOD.end)) {
    import('./seasonal/christmas.js')
      .then(({ startChristmasEvent }) => startChristmasEvent(router))
      .catch((error) => console.error('christmas event load failed:', error));
  }
}

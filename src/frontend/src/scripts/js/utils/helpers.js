/**
 * 파일 역할: helpers에서 사용하는 공통 보조 함수/상수를 제공하는 유틸리티 파일.
 */
function showElement(element) {
   if (element) {
       element.classList.remove('hidden');
   }
}

function hideElement(element) {
   if (element) {
       element.classList.add('hidden');
   }
}

/**
 * Removes the generated recruitment fields from a piece post and returns the
 * first user-authored line for list previews.
 */
function getCommunityPostPreviewText(post = {}, maxLength = 140) {
   const pieceTemplateStart = '<!-- PIECE_TEMPLATE_START -->';
   const pieceTemplateEnd = '<!-- PIECE_TEMPLATE_END -->';
   const isPiecePost = String(post.boardType || post.board_type || '').toUpperCase() === 'PIECE';
   const rawContent = String(isPiecePost
      ? (post.content || post.body || post.preview || post.previewText || post.contentPreview || '')
      : (post.preview || post.previewText || post.contentPreview || post.content || post.body || ''));
   let previewContent = rawContent;

   if (isPiecePost) {
      const startIndex = rawContent.indexOf(pieceTemplateStart);
      const endIndex = rawContent.indexOf(pieceTemplateEnd, startIndex + pieceTemplateStart.length);
      if (startIndex !== -1 && endIndex !== -1) {
         previewContent = `${rawContent.slice(0, startIndex)}${rawContent.slice(endIndex + pieceTemplateEnd.length)}`;
      } else if (startIndex !== -1) {
         // A shortened API preview can omit the closing marker. In that case,
         // generated recruitment information must not leak into the preview.
         previewContent = rawContent.slice(0, startIndex);
      }
   }

   if (isRichPostContent(previewContent)) {
      previewContent = convertRichTextToPlainText(previewContent);
   }

   const firstLine = previewContent
      .replace(/<[^>]*>/g, ' ')
      .split(/\r?\n/)
      .map((line) => line.replace(/\s+/g, ' ').trim())
      .find(Boolean);

   return firstLine?.slice(0, maxLength) || '내용 미리보기가 없습니다.';
}

function setLoading(button, loading = true) {
   if (!button) return;
   
   if (loading) {
       button.disabled = true;
       button.dataset.originalText = button.textContent;
       button.textContent = '처리 중...';
   } else {
       button.disabled = false;
       button.textContent = button.dataset.originalText || button.textContent;
   }
}

function showNotification(message, type = 'info') {
   const notification = createNotificationElement(message, type);
   document.body.appendChild(notification);
   
   setTimeout(() => {
       notification.classList.add('show');
   }, 100);
   
   setTimeout(() => {
       notification.classList.remove('show');
       setTimeout(() => {
           if (notification.parentNode) {
               notification.parentNode.removeChild(notification);
           }
       }, 300);
   }, 3000);
}

function createNotificationElement(message, type) {
   const notification = document.createElement('div');
   notification.className = `notification notification-${type}`;
   notification.innerHTML = `
       <div class="notification-content">
           <span class="notification-icon">${getNotificationIcon(type)}</span>
           <span class="notification-message">${message}</span>
       </div>
   `;
   
   notification.style.cssText = `
       position: fixed !important;
       top: 20px !important;
       right: 16px !important;
       z-index: 99999 !important;
       width: min(360px, calc(100vw - 32px)) !important;
       padding: 16px !important;
       border-radius: 8px !important;
       box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15) !important;
       transform: translateX(calc(100% + 16px)) !important;
       transition: transform 0.3s ease-in-out !important;
       font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif !important;
   `;
   
   const styles = {
       success: {
           background: '#10b981 !important',
           color: 'white !important'
       },
       error: {
           background: '#ef4444 !important',
           color: 'white !important'
       },
       warning: {
           background: '#f59e0b !important',
           color: 'white !important'
       },
       info: {
           background: '#3b82f6 !important',
           color: 'white !important'
       }
   };
   
   const style = styles[type] || styles.info;
   Object.assign(notification.style, style);
   
   notification.classList.add('notification-enter');
   
   return notification;
}

function getNotificationIcon(type) {
   const icons = {
       success: '✓',
       error: '✕',
       warning: '⚠',
       info: 'ℹ'
   };
   return icons[type] || icons.info;
}

const notificationStyles = `
   .notification.show {
       transform: translateX(0) !important;
   }
   
   .notification-content {
       display: flex !important;
       align-items: center !important;
       gap: 12px !important;
   }
   
   .notification-icon {
       font-size: 18px !important;
       font-weight: bold !important;
   }
   
   .notification-message {
       font-size: 14px !important;
       line-height: 1.4 !important;
   }
`;

if (!document.querySelector('#notification-styles')) {
   const styleSheet = document.createElement('style');
   styleSheet.id = 'notification-styles';
   styleSheet.textContent = `
${notificationStyles}
#blocked-expression-modal {
   position: fixed;
   inset: 0;
   display: none;
   align-items: center;
   justify-content: center;
   z-index: 100000;
}

.blocked-expression-modal-backdrop {
   position: absolute;
   inset: 0;
   background: rgba(0, 0, 0, 0.55);
}

.blocked-expression-modal-content {
   position: relative;
   width: min(420px, calc(100vw - 32px));
   background: #fff;
   border-radius: 12px;
   box-shadow: 0 12px 40px rgba(0, 0, 0, 0.25);
   padding: 24px 20px;
   z-index: 1;
}

.blocked-expression-modal-content h3 {
   margin: 0 0 12px;
   font-size: 18px;
}

.blocked-expression-modal-content p {
   margin: 0 0 16px;
   line-height: 1.5;
   color: #333;
}
`;
   document.head.appendChild(styleSheet);
}

function clearFormErrors(form) {
   const errorElements = form.querySelectorAll('.error-message');
   errorElements.forEach(element => {
       element.classList.add('hidden');
       element.textContent = '';
   });
   
   const inputElements = form.querySelectorAll('.form-control');
   inputElements.forEach(element => element.classList.remove('error'));
}

function addInputError(input, message) {
   input.classList.add('error');
   const errorElement = document.getElementById(`${input.name}-error`);
   if (errorElement) {
       errorElement.textContent = message;
       errorElement.classList.remove('hidden');
   }
}

function toggleElement(element, show) {
   if (!element) return;
   
   if (show) {
       element.classList.remove('hidden');
   } else {
       element.classList.add('hidden');
   }
}

function sanitizeHTML(str) {
   if (!str) return '';

   // HTML 속성값에도 쓰이므로 따옴표까지 반드시 이스케이프한다.
   return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
}


function createSeoSlug(value = '', fallback = 'detail') {
   const normalized = String(value || '')
      .normalize('NFKC')
      .trim()
      .toLowerCase()
      .replace(/[\/\\?#%]+/g, ' ')
      .replace(/[^\p{L}\p{N}\s._~-]+/gu, ' ')
      .replace(/[\s._~]+/g, '-')
      .replace(/-+/g, '-')
      .replace(/^-|-$/g, '');

   return normalized || fallback;
}

function createSeoSlugWithId(title = '', id = null, fallbackPrefix = 'detail') {
   const normalizedId = Number.parseInt(id, 10);
   const hasValidId = Number.isInteger(normalizedId) && normalizedId > 0;
   const fallback = hasValidId ? `${fallbackPrefix}-${normalizedId}` : fallbackPrefix;
   const titleSlug = createSeoSlug(title, fallback);

   if (!hasValidId) return titleSlug;
   if (titleSlug === fallback && !String(title || '').trim()) return fallback;
   return `${titleSlug}-${normalizedId}`;
}

function createPostDetailPath(postOrId, title = '') {
   const post = typeof postOrId === 'object' && postOrId !== null ? postOrId : { id: postOrId, title };
   const titleText = post.title || title;
   const slug = createSeoSlugWithId(titleText, post.id, 'post');
   return `/post-detail/${encodeURIComponent(slug)}`;
}

function createBusinessInfoDetailPath(adOrId, title = '') {
   const ad = typeof adOrId === 'object' && adOrId !== null ? adOrId : { id: adOrId, title };
   const titleText = ad.title || title || ad.businessName;
   const slug = createSeoSlugWithId(titleText, ad.id, 'business');
   return `/business-info/${encodeURIComponent(slug)}`;
}

function splitTrailingUrlPunctuation(rawUrl) {
   let url = String(rawUrl || '');
   let trailingText = '';

   while (/[.,!?;:)\]\}，。！？；：）］｝]$/.test(url)) {
      trailingText = url.slice(-1) + trailingText;
      url = url.slice(0, -1);
   }

   return { url, trailingText };
}

function renderExternalTextLink(rawUrl) {
   const displayUrl = String(rawUrl || '');
   const href = /^www\./i.test(displayUrl) ? `https://${displayUrl}` : displayUrl;

   try {
      const parsedUrl = new URL(href);
      if (!['http:', 'https:'].includes(parsedUrl.protocol)) {
         return sanitizeHTML(displayUrl);
      }
   } catch (error) {
      return sanitizeHTML(displayUrl);
   }

   const safeHref = sanitizeHTML(href);
   const safeDisplayUrl = sanitizeHTML(displayUrl);
   return `<a class="post-content-link" href="${safeHref}" target="_blank" rel="noopener noreferrer">${safeDisplayUrl}</a>`;
}

function renderMemberProfileMentions(rawText = '') {
   const mentionPattern = /(^|[^\w가-힣])@([A-Za-z0-9가-힣_]{2,20})/g;
   let rendered = '';
   let lastIndex = 0;
   let match;

   while ((match = mentionPattern.exec(rawText)) !== null) {
      const prefix = match[1] || '';
      const nickname = match[2] || '';
      const mentionStart = match.index + prefix.length;

      rendered += sanitizeHTML(rawText.slice(lastIndex, mentionStart));
      const safeNickname = sanitizeHTML(nickname);
      rendered += `<a class="post-content-link member-profile-mention" href="/@${encodeURIComponent(nickname)}">@${safeNickname}</a>`;
      lastIndex = mentionStart + nickname.length + 1;
   }

   rendered += sanitizeHTML(rawText.slice(lastIndex));
   return rendered;
}

function renderLinkedText(value) {
   const rawText = String(value || '');
   const urlPattern = /(?:https?:\/\/|www\.)[^\s<>"']+/gi;
   let rendered = '';
   let lastIndex = 0;
   let match;

   while ((match = urlPattern.exec(rawText)) !== null) {
      const rawUrl = match[0];
      const leadingText = rawText.slice(lastIndex, match.index);
      const { url, trailingText } = splitTrailingUrlPunctuation(rawUrl);

      rendered += renderMemberProfileMentions(leadingText);
      rendered += renderExternalTextLink(url);
      rendered += renderMemberProfileMentions(trailingText);
      lastIndex = match.index + rawUrl.length;
   }

   rendered += renderMemberProfileMentions(rawText.slice(lastIndex));
   return rendered.replace(/\n/g, '<br>');
}

// ---------------------------------------------------------------------------
// 게시글 리치 본문(웹 에디터) 공통 처리
// 웹 에디터로 작성한 게시글 본문은 POST_RICH_CONTENT_MARKER로 시작하는 HTML로 저장됩니다.
// 마커가 없는 기존 게시글은 평문으로 취급해 renderLinkedText로 그대로 표시합니다.
// ---------------------------------------------------------------------------
const POST_RICH_CONTENT_MARKER = '<!-- MNMS_RICH_CONTENT -->';
const RICH_TEXT_ALLOWED_TAGS = new Set(['P', 'BR', 'STRONG', 'B', 'EM', 'I', 'U', 'S', 'SPAN', 'A', 'UL', 'OL', 'LI', 'BLOCKQUOTE', 'H1', 'H2', 'H3', 'IMG']);
const RICH_TEXT_ALLOWED_CLASSES = new Set(['ql-align-center', 'ql-align-right', 'ql-align-justify', 'ql-size-small', 'ql-size-large', 'ql-size-huge']);
const RICH_TEXT_ALLOWED_STYLE_PROPERTIES = new Set(['color', 'background-color', 'text-align', 'width', 'max-width', 'height', 'display']);

function isRichPostContent(content) {
   return String(content || '').includes(POST_RICH_CONTENT_MARKER);
}

function stripRichPostContentMarker(content) {
   return String(content || '').split(POST_RICH_CONTENT_MARKER).join('').trim();
}

function normalizeRichTextStyleValue(property, value) {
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
      || /^[a-z]+$/i.test(normalizedValue);
   return isSafeColorValue ? normalizedValue : '';
}

function normalizeRichTextLinkUrl(value) {
   const rawValue = String(value || '').trim();
   if (!rawValue) return '';
   try {
      const url = new URL(/^www\./i.test(rawValue) ? `https://${rawValue}` : rawValue, window.location.origin);
      return ['http:', 'https:'].includes(url.protocol) ? url.href : '';
   } catch (_error) {
      return '';
   }
}

function isSafeRichTextImageSource(src, { allowDataUrl = false } = {}) {
   const normalizedSrc = String(src || '').trim();
   if (/^https:\/\//i.test(normalizedSrc)) return true;
   if (normalizedSrc.startsWith('/') && !normalizedSrc.startsWith('//')) return true;
   return allowDataUrl && /^data:image\/(?:jpeg|png|gif|webp|heic|heif);base64,/i.test(normalizedSrc);
}

/**
 * 허용 목록 기반으로 웹 에디터 HTML을 정제합니다. (script/이벤트 속성/위험한 URL 제거)
 */
function sanitizeRichTextHtml(rawHtml, { imageAlt = '게시글 이미지', allowDataUrlImages = false } = {}) {
   const rawValue = String(rawHtml || '').trim();
   if (!rawValue) return '';

   const template = document.createElement('template');
   template.innerHTML = rawValue;

   const applySafeAttributes = (sourceNode, targetElement) => {
      const safeClasses = String(sourceNode.getAttribute('class') || '')
         .split(/\s+/)
         .filter((className) => RICH_TEXT_ALLOWED_CLASSES.has(className));
      if (safeClasses.length) targetElement.setAttribute('class', safeClasses.join(' '));

      const safeStyles = String(sourceNode.getAttribute('style') || '').split(';').reduce((styles, declaration) => {
         const separatorIndex = declaration.indexOf(':');
         if (separatorIndex === -1) return styles;
         const property = declaration.slice(0, separatorIndex).trim().toLowerCase();
         if (!RICH_TEXT_ALLOWED_STYLE_PROPERTIES.has(property)) return styles;
         const value = normalizeRichTextStyleValue(property, declaration.slice(separatorIndex + 1));
         if (value) styles.push(`${property}: ${value}`);
         return styles;
      }, []);
      if (safeStyles.length) targetElement.setAttribute('style', safeStyles.join('; '));
   };

   const sanitizeNode = (node) => {
      if (node.nodeType === Node.TEXT_NODE) return document.createTextNode(node.textContent || '');
      if (node.nodeType !== Node.ELEMENT_NODE) return document.createDocumentFragment();

      const tagName = node.tagName.toUpperCase();
      if (['SCRIPT', 'STYLE', 'IFRAME', 'OBJECT', 'EMBED', 'TEMPLATE', 'NOSCRIPT'].includes(tagName)) {
         return document.createDocumentFragment();
      }
      if (!RICH_TEXT_ALLOWED_TAGS.has(tagName)) {
         const fragment = document.createDocumentFragment();
         node.childNodes.forEach((child) => fragment.appendChild(sanitizeNode(child)));
         return fragment;
      }

      const element = document.createElement(tagName.toLowerCase());
      applySafeAttributes(node, element);

      if (tagName === 'A') {
         const href = normalizeRichTextLinkUrl(node.getAttribute('href'));
         if (href) {
            element.setAttribute('href', href);
            element.setAttribute('target', '_blank');
            element.setAttribute('rel', 'noopener noreferrer nofollow');
         }
      }

      if (tagName === 'IMG') {
         const src = String(node.getAttribute('src') || '').trim();
         if (!isSafeRichTextImageSource(src, { allowDataUrl: allowDataUrlImages })) return document.createDocumentFragment();
         element.setAttribute('src', src);
         element.setAttribute('alt', imageAlt);
         element.setAttribute('loading', 'lazy');
         return element;
      }

      node.childNodes.forEach((child) => element.appendChild(sanitizeNode(child)));
      return element;
   };

   const container = document.createElement('div');
   template.content.childNodes.forEach((child) => container.appendChild(sanitizeNode(child)));
   return container.innerHTML.trim();
}

/**
 * HTML 본문을 미리보기/검색/길이 계산용 평문으로 바꿉니다. 문단·줄바꿈은 개행으로 유지합니다.
 */
function convertRichTextToPlainText(html) {
   const withLineBreaks = stripRichPostContentMarker(html)
      .replace(/<!--[\s\S]*?-->/g, '')
      .replace(/<(script|style)\b[\s\S]*?<\/\1>/gi, '')
      .replace(/<br\s*\/?>/gi, '\n')
      .replace(/<\/(p|div|h[1-6]|li|blockquote)>/gi, '\n')
      .replace(/<[^>]*>/g, '')
      .replace(/<[^>]*$/, '');
   const textarea = document.createElement('textarea');
   textarea.innerHTML = withLineBreaks;
   return textarea.value.replace(/ /g, ' ').replace(/\n{3,}/g, '\n\n').trim();
}

/**
 * 게시글 본문을 목록/공유용 평문으로 변환합니다. 기존 평문 게시글은 그대로 반환합니다.
 */
function getPostContentPlainText(content) {
   const rawContent = String(content || '');
   return isRichPostContent(rawContent) ? convertRichTextToPlainText(rawContent) : rawContent;
}

/**
 * 게시글 상세 본문 렌더링. 리치 본문은 정제한 HTML, 기존 평문은 링크/멘션 변환 텍스트로 표시합니다.
 */
function renderPostBodyHtml(content) {
   const rawContent = String(content || '');
   if (!isRichPostContent(rawContent)) return renderLinkedText(rawContent);
   const sanitized = sanitizeRichTextHtml(stripRichPostContentMarker(rawContent));
   return sanitized ? `<div class="post-rich-content">${sanitized}</div>` : '';
}

/**
 * 리치 본문에 포함된 이미지 주소 목록을 반환합니다.
 */
function extractRichTextImageSources(content) {
   if (!isRichPostContent(content)) return [];
   const template = document.createElement('template');
   template.innerHTML = stripRichPostContentMarker(content);
   return Array.from(template.content.querySelectorAll('img'))
      .map((image) => String(image.getAttribute('src') || '').trim())
      .filter(Boolean);
}

// 모바일 웹 에디터 툴바 동작 (게시글 작성 에디터와 광고프로필 상세정보 에디터에서 같이 사용합니다)
// - 평소: CSS로 본문 아래에 두고 하단 풋터 위에 붙여 둡니다(position: sticky).
// - 입력 중(키보드가 열린 상태): body에 rich-editor-keyboard-open 클래스를 붙여 풋터를 숨기고,
//   툴바를 키보드 바로 위에 고정합니다(position: fixed). 아이폰처럼 키보드가 화면 크기를 줄이지 않는
//   브라우저도 있어 visualViewport로 키보드 높이를 계산해 --rich-editor-keyboard-offset에 넣습니다.
// - 입력 중인 커서가 툴바·풋터·키보드에 가려지지 않게 스크롤합니다.
const RICH_EDITOR_MOBILE_QUERY = '(max-width: 768px)';
const RICH_EDITOR_KEYBOARD_CLASS = 'rich-editor-keyboard-open';

function setupMobileQuillToolbar(quill) {
   const toolbar = quill?.getModule?.('toolbar')?.container;
   if (!toolbar) return;

   const mobileQuery = window.matchMedia(RICH_EDITOR_MOBILE_QUERY);
   const viewport = window.visualViewport;
   let caretFrameId = 0;
   let offsetFrameId = 0;
   let blurTimerId = 0;

   const isEditing = () => mobileQuery.matches && quill.root.contains(document.activeElement);

   const updateKeyboardOffset = () => {
      offsetFrameId = 0;
      if (!document.body.classList.contains(RICH_EDITOR_KEYBOARD_CLASS)) return;
      // 레이아웃 화면 아래쪽 중 키보드에 가려진 높이입니다. 안드로이드처럼 화면 자체가 줄어드는 경우 0입니다.
      const coveredHeight = viewport
         ? Math.max(0, window.innerHeight - (viewport.offsetTop + viewport.height))
         : 0;
      document.documentElement.style.setProperty('--rich-editor-keyboard-offset', `${Math.round(coveredHeight)}px`);
   };
   const scheduleKeyboardOffset = () => {
      if (!offsetFrameId) offsetFrameId = window.requestAnimationFrame(updateKeyboardOffset);
   };

   const keepCaretVisible = () => {
      caretFrameId = 0;
      const toolbarPosition = window.getComputedStyle(toolbar).position;
      if (toolbarPosition !== 'sticky' && toolbarPosition !== 'fixed') return;
      const range = quill.getSelection();
      if (!range) return;

      const caretBounds = quill.getBounds(range.index + range.length);
      const caretBottom = quill.container.getBoundingClientRect().top + caretBounds.bottom;
      const viewportBottom = viewport ? viewport.offsetTop + viewport.height : window.innerHeight;
      const visibleBottom = Math.min(toolbar.getBoundingClientRect().top, viewportBottom) - 8;
      if (caretBottom > visibleBottom) {
         window.scrollBy(0, caretBottom - visibleBottom);
      }
   };
   const scheduleCaretCheck = () => {
      if (!caretFrameId) caretFrameId = window.requestAnimationFrame(keepCaretVisible);
   };

   const setEditingState = (editing) => {
      document.body.classList.toggle(RICH_EDITOR_KEYBOARD_CLASS, editing);
      if (editing) {
         scheduleKeyboardOffset();
      } else {
         document.documentElement.style.removeProperty('--rich-editor-keyboard-offset');
      }
   };

   quill.on('editor-change', (eventName, ...args) => {
      if (eventName === 'selection-change') {
         window.clearTimeout(blurTimerId);
         if (!args[0]) {
            // 툴바 목록 선택처럼 잠깐 포커스가 빠졌다 돌아오는 경우가 있어 조금 기다린 뒤 확인합니다.
            blurTimerId = window.setTimeout(() => setEditingState(isEditing()), 200);
            return;
         }
         setEditingState(isEditing());
      }
      scheduleCaretCheck();
   });

   // 본문 밖을 눌러도 선택 영역이 그대로 남아 selection-change가 오지 않는 경우가 있어 포커스 이벤트로도 확인합니다.
   quill.root.addEventListener('focusin', () => {
      window.clearTimeout(blurTimerId);
      setEditingState(isEditing());
   });
   quill.root.addEventListener('focusout', () => {
      window.clearTimeout(blurTimerId);
      blurTimerId = window.setTimeout(() => setEditingState(isEditing()), 200);
   });

   // 툴바 버튼을 눌러도 본문 포커스가 유지되어 키보드가 닫히지 않게 합니다. (마우스·펜 입력)
   toolbar.addEventListener('mousedown', (event) => {
      if (!mobileQuery.matches) return;
      if (event.target.closest('.ql-image')) return;
      event.preventDefault();
   });

   // 터치 입력은 브라우저가 만들어 주는 click에 맡기지 않고 손을 뗄 때 직접 실행합니다.
   // 빠르게 연달아 누르면 더블탭 확대로 처리되거나, 손가락이 조금만 움직여도 click이 취소되거나,
   // 포커스가 잠깐 빠지며 툴바 위치가 바뀌어 click이 다른 곳에 떨어지는 등 "가끔 안 눌림"이 생기기 때문입니다.
   const TOOLBAR_TAP_SELECTOR = 'button, .ql-picker-label, .ql-picker-item';
   const TOOLBAR_TAP_MOVE_LIMIT = 12;
   let tapTarget = null;
   let tapStartX = 0;
   let tapStartY = 0;

   const activateToolbarControl = (control) => {
      if (control.classList.contains('ql-picker-label')) {
         // Quill 글씨 크기·색상·정렬 목록은 mousedown으로 열리고, body click으로 다른 목록이 닫힙니다.
         control.dispatchEvent(new MouseEvent('mousedown', { bubbles: true, cancelable: true }));
         control.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
         return;
      }
      control.click();
   };

   toolbar.addEventListener('touchstart', (event) => {
      tapTarget = null;
      if (!mobileQuery.matches || event.touches.length !== 1) return;
      const control = event.target.closest(TOOLBAR_TAP_SELECTOR);
      if (!control || !toolbar.contains(control)) return;
      // 기본 동작(포커스 이동·마우스 이벤트 생성·더블탭 확대)을 막아 본문 포커스와 키보드를 유지합니다.
      event.preventDefault();
      tapTarget = control;
      tapStartX = event.touches[0].clientX;
      tapStartY = event.touches[0].clientY;
   }, { passive: false });

   toolbar.addEventListener('touchmove', (event) => {
      if (!tapTarget) return;
      const touch = event.touches[0];
      if (Math.abs(touch.clientX - tapStartX) > TOOLBAR_TAP_MOVE_LIMIT || Math.abs(touch.clientY - tapStartY) > TOOLBAR_TAP_MOVE_LIMIT) {
         tapTarget = null;
      }
   }, { passive: true });

   toolbar.addEventListener('touchend', (event) => {
      const control = tapTarget;
      tapTarget = null;
      if (!control) return;
      event.preventDefault();
      activateToolbarControl(control);
   }, { passive: false });

   toolbar.addEventListener('touchcancel', () => {
      tapTarget = null;
   });

   if (viewport) {
      viewport.addEventListener('resize', () => {
         scheduleKeyboardOffset();
         if (isEditing()) scheduleCaretCheck();
      });
      viewport.addEventListener('scroll', scheduleKeyboardOffset);
   }
   const handleMediaChange = () => setEditingState(isEditing());
   if (typeof mobileQuery.addEventListener === 'function') {
      mobileQuery.addEventListener('change', handleMediaChange);
   } else if (typeof mobileQuery.addListener === 'function') {
      mobileQuery.addListener(handleMediaChange);
   }
}

function findBlockedExpression(text) {
   const profanityFilter = window.KoProfanityFilter;
   if (profanityFilter && typeof profanityFilter.findProfanity === 'function') {
      return profanityFilter.findProfanity(text);
   }

   const fallbackTerms = ['시발', '씨발', '병신', '지랄', '개새끼', '좆'];
   const normalizedText = String(text || '').toLowerCase().trim().replace(/\s+/g, '');
   if (!normalizedText) return null;
   return fallbackTerms.find(expression => normalizedText.includes(expression)) || null;
}

function showBlockedExpressionModal(fieldLabel = '입력값', expression = '') {
   let modal = document.getElementById('blocked-expression-modal');
   const displayExpression = expression === '[obscenity-dataset-match]' ? '금지어 패턴' : expression;
   const safeExpression = sanitizeHTML(displayExpression);
   const modalMessage = `${fieldLabel}에 부적절한 표현${safeExpression ? `(${safeExpression})` : ''}이 포함되어 등록할 수 없습니다.`;

   if (!modal) {
      modal = document.createElement('div');
      modal.id = 'blocked-expression-modal';
      modal.innerHTML = `
         <div class="blocked-expression-modal-backdrop"></div>
         <div class="blocked-expression-modal-content" role="dialog" aria-modal="true" aria-labelledby="blocked-expression-modal-title">
            <h3 id="blocked-expression-modal-title">부적절한 표현이 감지되었습니다</h3>
            <p id="blocked-expression-modal-message"></p>
            <button type="button" id="blocked-expression-modal-close-btn" class="btn btn-primary">확인</button>
         </div>
      `;

      document.body.appendChild(modal);

      const closeModal = () => {
         modal.style.display = 'none';
      };

      modal.querySelector('#blocked-expression-modal-close-btn')?.addEventListener('click', closeModal);
      modal.querySelector('.blocked-expression-modal-backdrop')?.addEventListener('click', closeModal);
   }

   const messageElement = modal.querySelector('#blocked-expression-modal-message');
   if (messageElement) {
      messageElement.innerHTML = modalMessage;
   }

   modal.style.display = 'flex';
}

function validateNoBlockedExpression(value, fieldLabel = '입력값') {
   const blockedExpression = findBlockedExpression(value);
   if (!blockedExpression) return true;

   showBlockedExpressionModal(fieldLabel, blockedExpression);
   return false;
}

function hasStandaloneJamo(value) {
   return /[ㄱ-ㅎㅏ-ㅣ]/.test(String(value || ''));
}

function validateNicknameComposition(value) {
   return !hasStandaloneJamo(value);
}


function generateIdentityVerificationId(prefix = 'iv') {
   const normalizedPrefix = String(prefix || 'iv').replace(/[^A-Za-z0-9]/g, '') || 'iv';
   const timestampPart = Date.now().toString(36);
   let randomPart = '';

   if (window.crypto && typeof window.crypto.randomUUID === 'function') {
      randomPart = window.crypto.randomUUID().replace(/[^A-Za-z0-9]/g, '');
   } else if (window.crypto && typeof window.crypto.getRandomValues === 'function') {
      const randomValues = new Uint32Array(2);
      window.crypto.getRandomValues(randomValues);
      randomPart = Array.from(randomValues, value => value.toString(36)).join('');
   } else {
      randomPart = Math.random().toString(36).slice(2);
   }

   return `${normalizedPrefix}${timestampPart}${randomPart}`.slice(0, 40);
}

function formatDate(dateString) {
   if (!dateString) return '';

   const date = new Date(dateString);
   if (Number.isNaN(date.getTime())) return dateString;

   const year = date.getFullYear();
   const month = String(date.getMonth() + 1).padStart(2, '0');
   const day = String(date.getDate()).padStart(2, '0');
   const hour = String(date.getHours()).padStart(2, '0');
   const minute = String(date.getMinutes()).padStart(2, '0');

   return `${year}.${month}.${day}. ${hour}:${minute}`;
}

function formatDateTime(dateString) {
   if (!dateString) return '';
   
   const date = new Date(dateString);
   return date.toLocaleString('ko-KR', {
       year: 'numeric',
       month: 'long',
       day: 'numeric',
       hour: '2-digit',
       minute: '2-digit'
   });
}

function getURLParams() {
   const params = {};
   const urlParams = new URLSearchParams(window.location.search);
   
   for (const [key, value] of urlParams.entries()) {
       params[key] = value;
   }
   
   return params;
}


function kcpIdentityMaskValue(value) {
   const normalizedValue = String(value || '').trim();
   if (!normalizedValue) {
      return '';
   }
   if (normalizedValue.length <= 8) {
      return `${normalizedValue.slice(0, 2)}***`;
   }
   return `${normalizedValue.slice(0, 4)}***${normalizedValue.slice(-4)}`;
}

function isKcpMobileViewport() {
   return window.matchMedia && window.matchMedia('(max-width: 768px)').matches;
}

function kcpIdentitySubmitAuthWindow({ callUrl, regCertKey, kcpPageSubmitYn }) {
   const pageSubmitYn = String(kcpPageSubmitYn || 'N').toUpperCase() === 'Y' ? 'Y' : 'N';
   const form = document.createElement('form');
   form.method = 'post';
   form.action = callUrl;
   form.style.display = 'none';

   const appendHiddenInput = (name, value) => {
      const input = document.createElement('input');
      input.type = 'hidden';
      input.name = name;
      input.value = value;
      form.appendChild(input);
   };

   appendHiddenInput('reg_cert_key', regCertKey);
   appendHiddenInput('kcp_page_submit_yn', pageSubmitYn);
   document.body.appendChild(form);

   if (pageSubmitYn === 'N') {
      const width = 410;
      const height = 500;
      const left = (screen.width / 2) - (width / 2);
      const top = (screen.height / 2) - (height / 2);
      const opts = `width=${width},height=${height},toolbar=no,status=no,menubar=no,scrollbars=no,resizable=no,left=${left},top=${top}`;
      const popupName = `kcp_auth_${Date.now()}`;
      const popup = window.open('', popupName, opts);
      if (!popup) {
         document.body.removeChild(form);
         throw new Error('팝업이 차단되었습니다. 팝업 허용 후 다시 시도해주세요.');
      }
      form.target = popupName;
      form.dataset.kcpPopupName = popupName;
      form._kcpPopup = popup;
   } else {
      form.target = '_self';
   }

   const popup = form._kcpPopup || null;
   form.submit();
   window.setTimeout(() => {
      if (form.parentNode) {
         form.parentNode.removeChild(form);
      }
   }, 1000);

   return {
      popup,
      pageSubmitYn,
      target: form.target
   };
}

function getKcpAllowedMessageOrigins(additionalOrigins) {
   const origins = new Set([window.location.origin]);
   (Array.isArray(additionalOrigins) ? additionalOrigins : [additionalOrigins]).forEach((origin) => {
      const normalizedOrigin = String(origin || '').trim();
      if (normalizedOrigin) {
         origins.add(normalizedOrigin);
      }
   });
   return origins;
}

function parseKcpIdentityMessageData(data) {
   if (!data) {
      return null;
   }

   if (typeof data === 'string') {
      const normalizedData = data.trim();
      if (!normalizedData) {
         return null;
      }

      try {
         return parseKcpIdentityMessageData(JSON.parse(normalizedData));
      } catch (_error) {
         const params = new URLSearchParams(normalizedData);
         const payload = {};
         for (const [key, value] of params.entries()) {
            payload[key] = value;
         }
         return Object.keys(payload).length > 0 ? parseKcpIdentityMessageData(payload) : null;
      }
   }

   if (typeof data !== 'object') {
      return null;
   }

   if (data.type === 'KCP_IDENTITY_VERIFICATION_RESULT') {
      return data.payload || null;
   }

   const regCertKey = String(data.reg_cert_key || data.regCertKey || data.identityVerificationId || '').trim();
   const resultCode = String(data.res_cd || data.result_cd || '').trim();
   if (!regCertKey && !resultCode) {
      return null;
   }

   return {
      ...data,
      success: resultCode ? resultCode === '0000' : data.success !== false,
      identityVerificationId: data.identityVerificationId || regCertKey,
      regCertKey,
      message: data.res_msg || data.result_msg || data.message || (resultCode === '0000' ? '본인인증이 완료되었습니다.' : '본인인증 결과를 수신했습니다.')
   };
}

function kcpIdentityWaitForResult(options = {}) {
   const allowedOrigins = getKcpAllowedMessageOrigins(options.allowedOrigins || options.allowedOrigin);
   const timeoutMs = Number(options.timeoutMs || 5 * 60 * 1000);
   return new Promise((resolve, reject) => {
      let settled = false;
      const cleanup = () => {
         window.clearTimeout(timeoutId);
         window.removeEventListener('message', handleMessage);
      };
      const settle = (callback, value) => {
         if (settled) {
            return;
         }
         settled = true;
         cleanup();
         callback(value);
      };
      const timeoutId = window.setTimeout(() => {
         settle(reject, new Error('본인인증 응답 대기 시간이 초과되었습니다.'));
      }, timeoutMs);

      const handleMessage = (event) => {
         if (!allowedOrigins.has(event.origin)) {
            return;
         }

         const payload = parseKcpIdentityMessageData(event?.data);
         if (!payload) {
            const data = event?.data || {};
            return;
         }

         settle(resolve, payload || null);
      };

      window.addEventListener('message', handleMessage);
   });
}

function isKcpIdentityPollableError(error) {
   const message = String(error?.message || '').trim();
   if (!message) {
      return true;
   }

   return !message.includes('환경변수') && !message.includes('거래등록키가 필요합니다');
}

function kcpIdentityWaitForPopupClose(popup, options = {}) {
   const timeoutMs = Number(options.timeoutMs || 5 * 60 * 1000);
   const intervalMs = Number(options.intervalMs || 500);
   if (!popup) {
      return null;
   }

   return new Promise((resolve, reject) => {
      const startedAt = Date.now();
      const intervalId = window.setInterval(() => {
         if (popup.closed) {
            window.clearInterval(intervalId);
            resolve(true);
            return;
         }

         if (Date.now() - startedAt >= timeoutMs) {
            window.clearInterval(intervalId);
            reject(new Error('본인인증 팝업 종료 대기 시간이 초과되었습니다.'));
         }
      }, intervalMs);
   });
}

async function kcpIdentityFetchResultAfterPopupClosed(popup, identityVerificationId, options = {}) {
   if (!popup) {
      return null;
   }

   const normalizedIdentityVerificationId = String(identityVerificationId || '').trim();
   await kcpIdentityWaitForPopupClose(popup, {
      timeoutMs: options.timeoutMs,
      intervalMs: options.popupCloseIntervalMs
   });
   await new Promise(resolve => window.setTimeout(resolve, Number(options.fetchDelayMs || 1000)));

   const result = await APIClient.get(`/auth/identity-verification/${encodeURIComponent(normalizedIdentityVerificationId)}`);
   return {
      ...result,
      success: result?.success !== false,
      identityVerificationId: result?.identityVerificationId || normalizedIdentityVerificationId,
      message: result?.message || '본인인증이 완료되었습니다.'
   };
}

async function kcpIdentityPollForResult(identityVerificationId, options = {}) {
   const normalizedIdentityVerificationId = String(identityVerificationId || '').trim();
   const cacheOnly = options.cacheOnly !== false;
   if (!normalizedIdentityVerificationId) {
      throw new Error('본인인증 거래 정보를 확인하지 못했습니다. 다시 시도해주세요.');
   }

   const timeoutMs = Number(options.timeoutMs || 5 * 60 * 1000);
   const intervalMs = Number(options.intervalMs || 2000);
   const startedAt = Date.now();
   let lastError = null;

   while (Date.now() - startedAt < timeoutMs) {
      await new Promise(resolve => window.setTimeout(resolve, intervalMs));

      try {
         const result = await APIClient.get(
            `/auth/identity-verification/${encodeURIComponent(normalizedIdentityVerificationId)}`,
            cacheOnly ? { cacheOnly: '1' } : {}
         );
         if (result?.pending) {
            continue;
         }

         return {
            ...result,
            success: result?.success !== false,
            identityVerificationId: result?.identityVerificationId || normalizedIdentityVerificationId,
            message: result?.message || '본인인증이 완료되었습니다.'
         };
      } catch (error) {
         lastError = error;
         if (!isKcpIdentityPollableError(error)) {
            throw error;
         }
      }
   }

   throw new Error(lastError?.message || '본인인증 결과를 확인하지 못했습니다. 잠시 후 다시 시도해주세요.');
}

async function kcpIdentityRequestVerification(options = {}) {

   if (typeof APIClient === 'undefined' || typeof APIClient.post !== 'function') {
      throw new Error('API 클라이언트를 찾을 수 없습니다.');
   }

   const registration = await APIClient.post('/auth/request-identity-verification', {
      ...options,
      kcpPageSubmitYn: options.kcpPageSubmitYn || 'N'
   });
   const callUrl = String(registration?.callUrl || '').trim();
   const regCertKey = String(registration?.regCertKey || registration?.identityVerificationId || '').trim();
   if (!callUrl || !regCertKey) {
      throw new Error('KCP 본인인증 호출 정보를 받지 못했습니다. 다시 시도해주세요.');
   }

   const waitForCallbackPromise = kcpIdentityWaitForResult({
      allowedOrigins: [registration?.returnOrigin],
      timeoutMs: options.timeoutMs
   });
   // KCP 결과 조회 API는 인증 완료 전 반복 호출 시 upstream 재시도 한도 초과(502)를 유발할 수 있으므로,
   // 폴백 폴링은 서버 콜백이 캐시에 저장한 결과만 확인합니다.
   const enablePollingFallback = options.enablePollingFallback !== false;
   const authWindow = kcpIdentitySubmitAuthWindow({
      callUrl,
      regCertKey,
      kcpPageSubmitYn: registration?.kcpPageSubmitYn || 'N'
   });

   const waitPromises = [waitForCallbackPromise];
   if (enablePollingFallback) {
      waitPromises.push(kcpIdentityPollForResult(regCertKey, {
         timeoutMs: options.timeoutMs,
         intervalMs: options.pollIntervalMs,
         cacheOnly: true
      }));
   }
   if (authWindow?.popup) {
      waitPromises.push(kcpIdentityFetchResultAfterPopupClosed(authWindow.popup, regCertKey, {
         timeoutMs: options.timeoutMs,
         popupCloseIntervalMs: options.popupCloseIntervalMs,
         fetchDelayMs: options.popupCloseFetchDelayMs
      }));
   }
   const resultPromise = Promise.race(waitPromises);

   const response = await resultPromise;
   if (!response?.success) {
      throw new Error(response?.message || '본인인증에 실패했습니다.');
   }

   return {
      ...response,
      identityVerificationId: response.identityVerificationId || regCertKey,
      regCertKey
   };
}

window.KcpIdentity = {
   request: kcpIdentityRequestVerification,
   submitAuthWindow: kcpIdentitySubmitAuthWindow,
   waitForResult: kcpIdentityWaitForResult,
   pollForResult: kcpIdentityPollForResult,
   maskValue: kcpIdentityMaskValue,
   isMobileViewport: isKcpMobileViewport
};

const KAKAO_SHARE_SDK_URL = 'https://t1.kakaocdn.net/kakao_js_sdk/2.7.5/kakao.min.js';
const DEFAULT_KAKAO_SHARE_IMAGE_URL = 'https://nightmens.com/src/assets/live-avatars/brand-logo3.png';
let kakaoShareSdkLoader = null;

function getKakaoJavascriptKey() {
   const configKey = String(window.MNMS_PUBLIC_CONFIG?.kakaoJavascriptKey || '').trim();
   if (configKey) return configKey;

   return String(document.querySelector('meta[name="kakao-javascript-key"]')?.content || '').trim();
}

function findKakaoShareSdkScript() {
   return document.querySelector('script[data-kakao-share-sdk="true"]')
      || [...document.scripts].find((script) => String(script.src || '').startsWith(KAKAO_SHARE_SDK_URL));
}

function resolveKakaoShareSdk(resolve, reject) {
   if (window.Kakao) {
      resolve(window.Kakao);
      return;
   }

   kakaoShareSdkLoader = null;
   reject(new Error('카카오 SDK를 불러오지 못했습니다.'));
}

function loadKakaoShareSdk() {
   if (window.Kakao) return Promise.resolve(window.Kakao);
   if (kakaoShareSdkLoader) return kakaoShareSdkLoader;

   kakaoShareSdkLoader = new Promise((resolve, reject) => {
      const existingScript = findKakaoShareSdkScript();
      if (existingScript) {
         existingScript.dataset.kakaoShareSdk = 'true';

         if (existingScript.dataset.kakaoShareSdkLoaded === 'true' || existingScript.readyState === 'complete') {
            resolveKakaoShareSdk(resolve, reject);
            return;
         }

         existingScript.addEventListener('load', () => {
            existingScript.dataset.kakaoShareSdkLoaded = 'true';
            resolveKakaoShareSdk(resolve, reject);
         }, { once: true });
         existingScript.addEventListener('error', () => {
            kakaoShareSdkLoader = null;
            reject(new Error('카카오 SDK를 불러오지 못했습니다.'));
         }, { once: true });
         return;
      }

      const script = document.createElement('script');
      script.src = KAKAO_SHARE_SDK_URL;
      script.async = true;
      script.dataset.kakaoShareSdk = 'true';
      script.addEventListener('load', () => {
         script.dataset.kakaoShareSdkLoaded = 'true';
         resolveKakaoShareSdk(resolve, reject);
      }, { once: true });
      script.addEventListener('error', () => {
         kakaoShareSdkLoader = null;
         reject(new Error('카카오 SDK를 불러오지 못했습니다.'));
      }, { once: true });
      document.head.appendChild(script);
   });

   return kakaoShareSdkLoader;
}

function resolveShareUrl(url) {
   const rawUrl = String(url || document.querySelector('link[rel="canonical"]')?.href || window.location.href || '').trim();

   try {
      return new URL(rawUrl || '/', window.location.href).toString();
   } catch (error) {
      return window.location.href;
   }
}

function createShareSheetController({
   root = document,
   onKakaoShare,
   onSmsShare,
   onCopyShare
} = {}) {
   const shareSheet = root.querySelector('#share-sheet');
   if (!shareSheet) return null;

   let isOpen = false;
   let transitionTimer = null;
   let returnFocusElement = null;

   const open = () => {
      window.clearTimeout(transitionTimer);
      shareSheet.classList.remove('hidden', 'is-open');
      shareSheet.setAttribute('aria-hidden', 'false');
      document.body.classList.add('share-sheet-open');
      isOpen = true;
      returnFocusElement = document.activeElement;
      shareSheet.querySelector('#share-sheet-close')?.focus({ preventScroll: true });

      window.requestAnimationFrame(() => {
         window.requestAnimationFrame(() => {
            if (isOpen) shareSheet.classList.add('is-open');
         });
      });
   };

   const close = () => {
      window.clearTimeout(transitionTimer);
      shareSheet.classList.remove('is-open');
      shareSheet.setAttribute('aria-hidden', 'true');
      document.body.classList.remove('share-sheet-open');
      isOpen = false;
      returnFocusElement?.focus?.({ preventScroll: true });

      transitionTimer = window.setTimeout(() => {
         if (!isOpen) shareSheet.classList.add('hidden');
      }, 300);
   };

   shareSheet.querySelector('#share-sheet-overlay')?.addEventListener('click', close);
   shareSheet.querySelector('#share-sheet-close')?.addEventListener('click', close);
   shareSheet.querySelector('#share-kakao-btn')?.addEventListener('click', onKakaoShare);
   shareSheet.querySelector('#share-sms-btn')?.addEventListener('click', onSmsShare);
   shareSheet.querySelector('#share-copy-btn')?.addEventListener('click', onCopyShare);
   shareSheet.addEventListener('keydown', (event) => {
      if (event.key === 'Escape' && isOpen) close();
   });

   return { open, close };
}

window.createShareSheetController = createShareSheetController;

function ensureKakaoShareLink(target = {}, shareUrl) {
   return {
      ...target,
      mobileWebUrl: target.mobileWebUrl || target.webUrl || shareUrl,
      webUrl: target.webUrl || target.mobileWebUrl || shareUrl
   };
}

function normalizeKakaoShareTemplate(templateObject, { title, description, imageUrl, buttonTitle, shareUrl }) {
   const resolvedImageUrl = String(imageUrl || document.querySelector('meta[property="og:image"]')?.content || DEFAULT_KAKAO_SHARE_IMAGE_URL).trim();
   const fallbackTemplate = {
      objectType: 'feed',
      content: {
         title: String(title || document.title || '미드나잇 맨즈'),
         description: String(description || '대한민국 최대 유흥 커뮤니티'),
         imageUrl: resolvedImageUrl,
         link: {
            mobileWebUrl: shareUrl,
            webUrl: shareUrl
         }
      },
      buttons: [
         {
            title: buttonTitle,
            link: {
               mobileWebUrl: shareUrl,
               webUrl: shareUrl
            }
         }
      ]
   };

   const normalizedTemplate = templateObject ? { ...templateObject } : fallbackTemplate;
   normalizedTemplate.objectType = normalizedTemplate.objectType || fallbackTemplate.objectType;
   normalizedTemplate.content = { ...(normalizedTemplate.content || fallbackTemplate.content) };
   normalizedTemplate.content.title = normalizedTemplate.content.title || fallbackTemplate.content.title;
   normalizedTemplate.content.description = normalizedTemplate.content.description || fallbackTemplate.content.description;
   normalizedTemplate.content.imageUrl = normalizedTemplate.content.imageUrl || fallbackTemplate.content.imageUrl;
   normalizedTemplate.content.link = ensureKakaoShareLink(normalizedTemplate.content.link || {}, shareUrl);

   const buttons = Array.isArray(normalizedTemplate.buttons) ? normalizedTemplate.buttons : [];
   normalizedTemplate.buttons = buttons.length > 0
      ? buttons.map((button) => ({
         ...button,
         title: button.title || buttonTitle,
         link: ensureKakaoShareLink(button.link || {}, shareUrl)
      }))
      : fallbackTemplate.buttons;

   return normalizedTemplate;
}

async function sendKakaoDefaultShare({ title, description, url, buttonTitle = '사이트 바로가기', imageUrl, templateObject } = {}) {
   const javascriptKey = getKakaoJavascriptKey();
   if (!javascriptKey) {
      throw new Error('KAKAO_JAVASCRIPT_KEY가 설정되지 않았습니다.');
   }

   const kakao = await loadKakaoShareSdk();
   if (!kakao) {
      throw new Error('카카오 SDK를 불러오지 못했습니다.');
   }

   if (typeof kakao.isInitialized !== 'function' || !kakao.isInitialized()) {
      kakao.init(javascriptKey);
   }

   if (typeof kakao.isInitialized === 'function' && !kakao.isInitialized()) {
      throw new Error('카카오 SDK 초기화에 실패했습니다. JavaScript 키와 Web 플랫폼 도메인을 확인해주세요.');
   }

   const sendDefault = kakao.Share?.sendDefault || kakao.Link?.sendDefault;
   if (typeof sendDefault !== 'function') {
      throw new Error('카카오 공유 모듈을 찾지 못했습니다. Kakao JavaScript SDK가 정상 로드됐는지 확인해주세요.');
   }

   const shareUrl = resolveShareUrl(url);
   const shareTemplateObject = normalizeKakaoShareTemplate(templateObject, {
      title,
      description,
      imageUrl,
      buttonTitle,
      shareUrl
   });

   sendDefault.call(kakao.Share || kakao.Link, shareTemplateObject);
}

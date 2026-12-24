/**
 * 파일 역할: 크리스마스 시즌 UI 이벤트(눈, 전구, 산타 썰매, 선물 상자)를 담당하는 파일.
 * 노출 기간은 main.js의 CHRISTMAS_EVENT_PERIOD에서 관리합니다.
 */
const STYLE_HREF = '/src/seasonal/christmas.css';
const DISABLED_STORAGE_KEY = 'mnms:christmas:disabled';
const SLEIGH_STORAGE_KEY = 'mnms:christmas:sleigh-at';
const SLEIGH_INTERVAL_MS = 90 * 1000;
const SLEIGH_FIRST_DELAY_MS = 2500;

// 작성·결제·채팅·관리 화면은 방해되지 않도록 효과를 모두 끕니다.
const EXCLUDED_PAGE_KEYS = new Set([
  'admin', 'support-create', 'admin-inquiry-answer', 'live', 'piece-chat', 'create-post',
  'stamp-purchase', 'ad-purchase', 'ad-order-history', 'ad-profile-management',
  'banner-ad-management', 'business-management', 'business-apply', 'customer-service'
]);

const GREETINGS = [
  '메리 크리스마스! 오늘 밤은 좋은 일만 가득하길 바랍니다.',
  '올 한 해도 수고 많으셨습니다. 따뜻한 연말 보내세요.',
  '산타가 다녀갔습니다. 오늘의 행운은 당신 편입니다.',
  '눈 오는 밤엔 좋은 사람과 함께하세요. 해피 홀리데이!',
  '새해에는 바라던 일이 모두 이루어지길 응원합니다.'
];

const GIFT_SVG = `
  <svg viewBox="0 0 64 64" aria-hidden="true">
    <rect x="10" y="28" width="44" height="30" rx="4" fill="#c8202f"/>
    <rect x="28" y="28" width="8" height="30" fill="#f6c544"/>
    <g class="xmas-gift-lid">
      <path d="M32 19C27 6 13 8 16 15c2 4 10 5 16 4Zm0 0C37 6 51 8 48 15c-2 4-10 5-16 4Z" fill="none" stroke="#f6c544" stroke-width="4" stroke-linejoin="round"/>
      <rect x="6" y="19" width="52" height="11" rx="3" fill="#e2323f"/>
      <rect x="27" y="19" width="10" height="11" fill="#ffd968"/>
    </g>
  </svg>`;

// 진행 방향은 왼쪽 → 오른쪽입니다.
const SLEIGH_SVG = `
  <svg viewBox="0 0 220 80" aria-hidden="true">
    <path d="M78 47Q105 38 132 45T186 42" fill="none" stroke="#8a5a2b" stroke-width="2"/>
    <g fill="none" stroke="#d9a11e" stroke-width="4" stroke-linecap="round">
      <path d="M10 70H78q12 0 12-11"/><path d="M26 60v10M62 60v10"/>
    </g>
    <path d="M8 28q10 2 12 14h34q4-10 26-10-2 28-20 28H24Q8 60 8 28Z" fill="#c8202f"/>
    <path d="M8 28q10 2 12 14h34q4-10 26-10" fill="none" stroke="#ffd968" stroke-width="3" stroke-linecap="round"/>
    <path d="M12 38Q6 16 24 18q14 4 8 24H18Z" fill="#8a5a2b"/>
    <path d="M36 42q0-18 11-18t11 18Z" fill="#e2323f"/>
    <circle cx="48" cy="19" r="7" fill="#ffd9bd"/>
    <path d="M42 20q0 12 7 12t7-11q-7 4-14-1Z" fill="#fff" stroke="#d8e2ee" stroke-width=".6"/>
    <path d="M40 15Q42 4 34 6q12-8 21 9Z" fill="#e2323f"/>
    <rect x="39" y="13" width="18" height="4" rx="2" fill="#fff" stroke="#d8e2ee" stroke-width=".6"/>
    <circle cx="34" cy="7" r="3" fill="#fff" stroke="#d8e2ee" stroke-width=".6"/>
    ${[112, 166].map((x, index) => `
    <g transform="translate(${x} 28)">
      <g fill="none" stroke="#7a4a22" stroke-width="4" stroke-linecap="round"><path d="M4 24l-8 12M9 25l1 13M24 24l-2 13M28 22l9 11"/></g>
      <ellipse cx="16" cy="19" rx="17" ry="8" fill="#a5672f"/>
      <path d="M24 17L31 3l8 3-8 18Z" fill="#a5672f"/>
      <ellipse cx="38" cy="4" rx="8" ry="5" fill="#a5672f"/>
      <path d="M33 0l-3-12M31-6l-7-4M37-1l3-11M39-7l6-3" fill="none" stroke="#7a4a22" stroke-width="2" stroke-linecap="round"/>
      <circle cx="39" cy="3" r="1.2" fill="#2b1a0d"/>
      <circle cx="46" cy="4" r="2.6" fill="${index === 1 ? '#ff2d3d' : '#3b2413'}"/>
    </g>`).join('')}
  </svg>`;

const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

const readStorage = (storageName, key) => {
  try {
    return window[storageName].getItem(key);
  } catch (error) {
    return null;
  }
};

const writeStorage = (storageName, key, value) => {
  try {
    window[storageName].setItem(key, value);
  } catch (error) { /* 저장 공간 부족/사생활 보호 모드는 무시 */ }
};

const randomBetween = (min, max) => min + Math.random() * (max - min);

function createSnow() {
  const canvas = document.createElement('canvas');
  canvas.className = 'xmas-snow';
  canvas.setAttribute('aria-hidden', 'true');
  const context = canvas.getContext('2d');
  let flakes = [];
  let width = 0;
  let height = 0;
  let frameId = 0;
  let previousTime = 0;

  const createFlake = (startAnywhere) => {
    const radius = randomBetween(1.4, 4);
    return {
      x: Math.random() * width,
      y: startAnywhere ? Math.random() * height : -10,
      radius,
      speed: 16 + radius * 11,
      sway: randomBetween(6, 20),
      phase: Math.random() * Math.PI * 2,
      alpha: randomBetween(0.45, 0.85)
    };
  };

  const resize = () => {
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    const nextWidth = window.innerWidth;
    const widthChanged = nextWidth !== width;
    width = nextWidth;
    height = window.innerHeight;
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);
    context.setTransform(ratio, 0, 0, ratio, 0, 0);
    // 모바일 주소창이 접힐 때는 높이만 바뀌므로 눈송이를 다시 만들지 않습니다.
    if (widthChanged) {
      const count = Math.max(24, Math.min(70, Math.round(width / 18)));
      flakes = Array.from({ length: count }, () => createFlake(true));
    }
  };

  // 가지 6개짜리 눈 결정
  const drawCrystal = (x, y, size, rotation) => {
    for (let arm = 0; arm < 6; arm += 1) {
      const angle = rotation + (Math.PI / 3) * arm;
      const point = (distance, direction) => [x + Math.cos(direction) * distance, y + Math.sin(direction) * distance];
      const joint = point(size * 0.55, angle);
      context.moveTo(x, y);
      context.lineTo(...point(size, angle));
      context.moveTo(...point(size * 0.85, angle - 0.4));
      context.lineTo(...joint);
      context.lineTo(...point(size * 0.85, angle + 0.4));
    }
  };

  const draw = (time) => {
    const elapsed = Math.min((time - previousTime) / 1000, 0.05);
    previousTime = time;
    context.clearRect(0, 0, width, height);
    // 사이트 배경이 흰색이라 흰 눈 대신 하늘색으로 그려야 보입니다.
    context.fillStyle = '#b5d6f5';
    context.strokeStyle = '#86b8e8';
    context.lineWidth = 1.2;
    context.lineCap = 'round';
    flakes.forEach((flake, index) => {
      flake.y += flake.speed * elapsed;
      flake.phase += elapsed;
      if (flake.y > height + 10) {
        flakes[index] = createFlake(false);
        return;
      }
      context.globalAlpha = flake.alpha;
      const x = flake.x + Math.sin(flake.phase) * flake.sway;
      context.beginPath();
      if (flake.radius > 2.4) {
        drawCrystal(x, flake.y, flake.radius * 2, flake.phase * 0.4);
        context.stroke();
      } else {
        context.arc(x, flake.y, flake.radius, 0, Math.PI * 2);
        context.fill();
      }
    });
    context.globalAlpha = 1;
    frameId = window.requestAnimationFrame(draw);
  };

  return {
    start() {
      if (frameId) return;
      document.body.appendChild(canvas);
      resize();
      window.addEventListener('resize', resize);
      previousTime = performance.now();
      frameId = window.requestAnimationFrame(draw);
    },
    stop() {
      if (!frameId) return;
      window.cancelAnimationFrame(frameId);
      frameId = 0;
      window.removeEventListener('resize', resize);
      canvas.remove();
    }
  };
}

function burst(container, x, y, { symbols, count, distance, duration }) {
  if (reducedMotion.matches) return;

  for (let index = 0; index < count; index += 1) {
    const particle = document.createElement('span');
    particle.className = 'xmas-particle';
    particle.setAttribute('aria-hidden', 'true');
    particle.textContent = symbols[index % symbols.length];
    particle.style.left = `${x}px`;
    particle.style.top = `${y}px`;
    particle.style.color = ['#6fb1ee', '#e2323f', '#2f9e58', '#e5a91b'][index % 4];
    container.appendChild(particle);

    const angle = (Math.PI * 2 * index) / count + randomBetween(-0.3, 0.3);
    const reach = distance * randomBetween(0.5, 1);
    const moveX = Math.cos(angle) * reach;
    const moveY = Math.sin(angle) * reach;
    const animation = particle.animate([
      { transform: 'translate(-50%, -50%) scale(0.4)', opacity: 1 },
      { transform: `translate(calc(-50% + ${moveX}px), calc(-50% + ${moveY}px)) scale(1) rotate(120deg)`, opacity: 1, offset: 0.6 },
      { transform: `translate(calc(-50% + ${moveX * 1.1}px), calc(-50% + ${moveY + distance * 0.5}px)) scale(0.7) rotate(220deg)`, opacity: 0 }
    ], { duration, easing: 'ease-out' });
    animation.onfinish = () => particle.remove();
    animation.oncancel = () => particle.remove();
  }
}

export function startChristmasEvent(router) {
  const root = document.documentElement;
  const snow = createSnow();
  let isDisabled = readStorage('localStorage', DISABLED_STORAGE_KEY) === 'true';
  let sleighTimer = 0;
  let sleigh = null;
  let isRunning = false;
  let greetingIndex = Math.floor(Math.random() * GREETINGS.length);

  const giftButton = document.createElement('button');
  giftButton.type = 'button';
  giftButton.className = 'xmas-gift-button';
  giftButton.setAttribute('aria-label', '크리스마스 선물 상자 열기');
  giftButton.innerHTML = GIFT_SVG;

  const dialog = document.createElement('dialog');
  dialog.className = 'xmas-dialog';
  dialog.setAttribute('aria-labelledby', 'xmas-dialog-title');
  dialog.innerHTML = `
    <div class="xmas-card">
      <div class="xmas-card-gift">${GIFT_SVG}</div>
      <strong class="xmas-card-title" id="xmas-dialog-title">Merry Christmas</strong>
      <p class="xmas-card-message"></p>
      <button type="button" class="xmas-card-close">닫기</button>
      <button type="button" class="xmas-card-toggle"></button>
    </div>`;
  const message = dialog.querySelector('.xmas-card-message');
  const toggle = dialog.querySelector('.xmas-card-toggle');

  const removeSleigh = () => {
    window.clearTimeout(sleighTimer);
    sleigh?.remove();
    sleigh = null;
  };

  const flySleigh = () => {
    if (!document.hidden) {
      sleigh?.remove();
      sleigh = document.createElement('div');
      sleigh.className = 'xmas-sleigh';
      sleigh.innerHTML = SLEIGH_SVG;
      sleigh.addEventListener('animationend', (event) => {
        if (event.target === event.currentTarget) event.currentTarget.remove();
      });
      document.body.appendChild(sleigh);
      writeStorage('sessionStorage', SLEIGH_STORAGE_KEY, String(Date.now()));
    }
    sleighTimer = window.setTimeout(flySleigh, SLEIGH_INTERVAL_MS);
  };

  // 하단 메뉴는 전체 새로고침으로 이동하므로, 페이지마다 썰매가 반복되지 않게 마지막 시각을 기억합니다.
  const scheduleSleigh = () => {
    const lastFlownAt = Number(readStorage('sessionStorage', SLEIGH_STORAGE_KEY)) || 0;
    const remaining = lastFlownAt + SLEIGH_INTERVAL_MS - Date.now();
    sleighTimer = window.setTimeout(flySleigh, Math.max(SLEIGH_FIRST_DELAY_MS, remaining));
  };

  const sync = () => {
    const isExcluded = EXCLUDED_PAGE_KEYS.has(router.currentRoute.value.meta?.pageKey);
    const isDecorated = !isExcluded && !isDisabled;
    const shouldRun = isDecorated && !reducedMotion.matches;

    root.classList.toggle('xmas-on', isDecorated);
    giftButton.hidden = isExcluded;
    toggle.textContent = isDisabled ? '크리스마스 효과 켜기' : '크리스마스 효과 끄기';
    if (isExcluded && dialog.open) dialog.close();

    if (shouldRun === isRunning) return;
    isRunning = shouldRun;
    if (shouldRun) {
      snow.start();
      scheduleSleigh();
    } else {
      snow.stop();
      removeSleigh();
    }
  };

  giftButton.addEventListener('click', () => {
    greetingIndex = (greetingIndex + 1) % GREETINGS.length;
    message.textContent = GREETINGS[greetingIndex];
    dialog.showModal();
    burst(dialog, window.innerWidth / 2, window.innerHeight / 2 - 60, {
      symbols: ['❄', '★', '●', '✦'], count: 36, distance: 240, duration: 1800
    });
  });

  dialog.addEventListener('click', (event) => {
    if (event.target === dialog) dialog.close();
  });
  dialog.querySelector('.xmas-card-close').addEventListener('click', () => dialog.close());
  toggle.addEventListener('click', () => {
    isDisabled = !isDisabled;
    writeStorage('localStorage', DISABLED_STORAGE_KEY, String(isDisabled));
    sync();
    dialog.close();
  });

  document.addEventListener('click', (event) => {
    // 키보드로 누른 클릭(detail 0)과 입력창, 팝업 안은 제외합니다.
    if (!isRunning || event.detail === 0 || !(event.target instanceof Element)) return;
    if (event.target.closest('input, textarea, select, [contenteditable], .xmas-dialog, .xmas-gift-button')) return;
    burst(document.body, event.clientX, event.clientY, {
      symbols: ['❄', '✦'], count: 6, distance: 34, duration: 700
    });
  });

  const mount = () => {
    document.body.append(giftButton, dialog);
    router.afterEach(sync);
    reducedMotion.addEventListener?.('change', sync);
    router.isReady().then(sync);
  };

  // 스타일이 적용되기 전에 꾸밈 요소가 그대로 노출되지 않도록 CSS를 받은 뒤 붙입니다.
  const stylesheet = document.createElement('link');
  stylesheet.rel = 'stylesheet';
  stylesheet.href = STYLE_HREF;
  stylesheet.addEventListener('load', mount, { once: true });
  document.head.appendChild(stylesheet);
}

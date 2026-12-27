/**
 * 파일 역할: 검색엔진(SEO)·생성형 AI 검색(GEO)용 유흥 키워드 사전.
 * 화면에는 렌더링되지 않고 meta keywords / description / JSON-LD / 크롤러용 초기 HTML에서만 사용합니다.
 */

// 업종(업소 유형) 키워드와 검색 시 함께 쓰이는 동의어입니다.
const NIGHTLIFE_GENRES = {
  '하이퍼블릭': ['하퍼', '하이퍼블릭룸', '강남 하이퍼블릭', '하퍼 초이스톡'],
  '쩜오': ['쩜오룸', '강남 쩜오', '점오'],
  '텐프로': ['텐프로룸', '강남 텐프로', '10프로'],
  '일프로': ['1프로', '강남 일프로'],
  '텐카페': ['텐카페룸', '강남 텐카페'],
  '가라오케': ['퍼블릭', '퍼블릭룸', '강남 가라오케', '노래클럽'],
  '셔츠룸': ['셔츠빠', '강남 셔츠룸'],
  '룸살롱': ['룸빵', '강남 룸살롱', '룸싸롱'],
  '호빠': ['호스트바', '호스트빠', '강남 호빠'],
  '레깅스룸': ['강남 레깅스룸'],
  '바': ['토킹바', '강남 바']
};

// 지역 키워드입니다. 업체 지역/구 데이터와 결합해 "지역 + 업종" 검색어를 만듭니다.
const NIGHTLIFE_REGIONS = ['강남', '역삼', '선릉', '논현', '신사', '청담', '삼성', '서초', '강서구', '마곡', '수원', '인계동', '분당', '부천', '인천', '부산', '대구'];

// 실시간 출근부/초이스 관련 기능 키워드입니다.
const LIVE_FEATURE_KEYWORDS = ['초이스톡', '초톡', '하퍼 초이스톡', '엔트리', '실시간 엔트리', '출근부', '실시간 출근부', '웨이팅', '초이스', '실시간 초이스'];

// 대표 검색어(업소명·서비스명 등 사용자가 검색창에 입력하는 표현)입니다. meta keywords에만 사용합니다.
const POPULAR_SEARCH_TERMS = ['강남 달토', '달토', '유앤미 퍼펙트', '유앤미', '퍼펙트', '미드나잇테라스', '퀸알바', '유흥 알바', '룸알바'];

// 업체명 대신 많이 검색되는 줄임말입니다. 업체 상세의 검색용 제목에 "달리는토끼(달토)"처럼 함께 표시합니다.
const BUSINESS_NAME_ALIASES = { '달리는토끼': '달토' };

const CORE_KEYWORDS = ['유흥', '강남 유흥', '유흥 커뮤니티', '유흥 정보', '유흥업소', '강남 룸', '강서구 룸', '수원 룸', '룸 추천', '화류계'];

function uniqueKeywords(list = []) {
  const seen = new Set();
  return list
    .map((item) => String(item || '').trim())
    .filter((item) => {
      if (!item || seen.has(item)) return false;
      seen.add(item);
      return true;
    });
}

const GENRE_KEYWORDS = uniqueKeywords(Object.entries(NIGHTLIFE_GENRES).flatMap(([genre, aliases]) => [genre, ...aliases]));

// 업종 문자열(예: "하이퍼블릭", "강남 쩜오")에서 사전에 있는 업종을 찾아 [업종, ...동의어] 목록으로 돌려줍니다.
// 긴 표현부터 매칭 후 지워서 "하이퍼블릭" 안의 "퍼블릭"처럼 다른 업종으로 잘못 잡히는 것을 막습니다.
const GENRE_MATCH_TERMS = Object.entries(NIGHTLIFE_GENRES)
  .flatMap(([genre, aliases]) => [genre, ...aliases.filter((alias) => !alias.startsWith('강남 ') && !alias.includes(' '))]
    .map((term) => ({ genre, term })))
  .sort((a, b) => b.term.length - a.term.length);

function findGenres(text = '') {
  let value = String(text || '');
  const found = [];
  GENRE_MATCH_TERMS.forEach(({ genre, term }) => {
    // "바" 같은 한 글자 업종은 "바빌론"처럼 다른 단어의 일부로 잡히지 않게 단독으로 쓰인 경우만 인정합니다.
    const pattern = term.length === 1 ? new RegExp(`(?<![\\p{L}\\p{N}])${term}(?![\\p{L}\\p{N}])`, 'gu') : term;
    const rest = value.split(pattern).join(' ');
    if (rest === value) return;
    value = rest;
    if (!found.includes(genre)) found.push(genre);
  });
  return found;
}

function findGenreKeywords(text = '') {
  return uniqueKeywords(findGenres(text)
    .flatMap((genre) => [genre, ...NIGHTLIFE_GENRES[genre].filter((alias) => !alias.startsWith('강남 '))]));
}

function normalizePlaceNames(value = '') {
  const place = String(value || '').replace(/(특별시|광역시|특별자치시|특별자치도)$/u, '').trim();
  if (!place) return [];
  // "강남구"는 "강남"으로도 많이 검색되므로 둘 다 만듭니다. ("강서구 룸"처럼 구 이름 그대로도 유지)
  const short = place.replace(/(구|시|군)$/u, '');
  return short.length >= 2 && short !== place ? [place, short] : [place];
}

// 업체 상세용: 지역·구·업종 데이터로 실제 검색어 조합(예: "강남 하이퍼블릭", "수원 룸")을 만듭니다.
function buildBusinessKeywords({ region = '', district = '', category = '', title = '', businessName = '' } = {}) {
  const genres = findGenres(`${category} ${title}`);
  const comboGenres = genres.length > 0 ? genres.slice(0, 3) : [String(category || '').trim()].filter(Boolean);
  const places = uniqueKeywords([...normalizePlaceNames(district), ...normalizePlaceNames(region)]);
  const placeCombos = places.flatMap((place) => [
    `${place} 유흥`,
    `${place} 룸`,
    ...comboGenres.map((genre) => `${place} ${genre}`)
  ]);

  return uniqueKeywords([
    String(businessName || '').trim(),
    String(title || '').trim(),
    ...placeCombos,
    ...findGenreKeywords(`${category} ${title}`),
    String(category || '').trim(),
    '유흥',
    '유흥업소'
  ]).slice(0, 30);
}

// 생성형 AI 검색에서 업종 정의를 인용할 수 있도록 룸빵위키 화면에 있는 정의와 같은 내용을 유지합니다.
const GENRE_DEFINITIONS = [
  { term: '룸빵', alternateName: ['룸살롱'], description: '룸살롱처럼 독립된 방에서 술자리를 갖는 업소나 그 문화를 통칭하는 화류계 은어.' },
  { term: '가라오케', alternateName: ['퍼블릭'], description: '노래·술 중심 업소.' },
  { term: '셔츠룸', description: '셔츠 환복시스템 업소.' },
  { term: '하이퍼블릭', alternateName: ['하퍼'], description: '일반 퍼블릭 등급의 상위업소.' },
  { term: '쩜오', description: '텐프로 아래 등급의 하이업소.' },
  { term: '텐프로', description: '최상급 하이업소.' },
  { term: '일프로', description: '텐프로 이상급으로 분류되는 초고가 업소.' },
  { term: '짭텐', description: '텐프로를 표방하는 업소.' },
  { term: '짭쩜', description: '정통 쩜오가 아닌 유사 쩜오 업소.' }
];

module.exports = {
  NIGHTLIFE_GENRES,
  NIGHTLIFE_REGIONS,
  LIVE_FEATURE_KEYWORDS,
  POPULAR_SEARCH_TERMS,
  BUSINESS_NAME_ALIASES,
  CORE_KEYWORDS,
  GENRE_KEYWORDS,
  GENRE_DEFINITIONS,
  uniqueKeywords,
  findGenres,
  findGenreKeywords,
  buildBusinessKeywords
};

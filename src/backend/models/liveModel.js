/**
 * 파일 역할: chatBot_DB에서 룸/웨이팅/초이스톡/엔트리 데이터를 읽어오는 LIVE 페이지 조회 모델 파일.
 */
const { getChatbotPool } = require('../config/database');

const TABLE_NAME_PATTERN = /^[A-Za-z0-9_]+$/;
const STORE_NO_CANDIDATES = ['storeNo', 'store_no', 'shopNo', 'shop_no', 'branchNo', 'branch_no'];
const STORE_NAME_CANDIDATES = ['storeName', 'store_name', 'name', 'shopName', 'shop_name', 'branchName', 'branch_name'];
const STORE_ADDRESS_CANDIDATES = ['storeAddress', 'store_address', 'address', 'addr', 'location', 'locationAddress', 'roadAddress', 'jibunAddress'];
const STORE_EMOJI_CANDIDATES = ['storeEmoji', 'store_emoji'];
const STORE_LOCATION_CANDIDATES = ['location', 'storeLocation', 'store_location', 'region'];
const STORE_INDUSTRY_CANDIDATES = ['industryCode', 'industry_code', 'industry'];
const STORE_FILTER_CANDIDATES = ['storeName', 'store_name', 'name', 'shopName', 'shop_name', 'branchName', 'branch_name', 'store', 'storeNm'];
const ORDER_CANDIDATES = ['lastAttendanceAt', 'updatedAt', 'updated_at', 'createdAt', 'created_at', 'regDate', 'reg_date', 'entryDate', 'entry_date', 'date'];
const DISPLAY_FIELD_CANDIDATES = ['title', 'subject', 'name', 'nickName', 'nickname', 'roomName', 'choiceName', 'entryName', 'message'];
const CHOICE_MESSAGE_CANDIDATES = ['choiceMsg', 'choice_msg', 'message', 'msg', 'content'];
const CHOJOONG_MESSAGE_CANDIDATES = ['chojoongMsg', 'chojoong_msg', 'message', 'msg', 'content'];
const ROOM_INFO_CANDIDATES = ['roomInfo', 'room_info'];
const WAIT_INFO_CANDIDATES = ['waitInfo', 'wait_info', 'waitingInfo', 'waiting_info'];
const ROOM_DETAIL_CANDIDATES = ['roomDetail', 'room_detail', 'detail', 'details'];
const ROOM_RAW_CANDIDATES = ['roomRaw', 'room_raw'];
// 초이스톡 히스토리에 같이 옮기는 컬럼: 결과 키 → 원본 컬럼 후보
const CHOICE_EXTRA_COLUMN_CANDIDATES = {
  matchRoom: ['matchRoom', 'match_room'],
  matchPerson: ['matchPerson', 'match_person'],
  wingRoom: ['wingRoom', 'wing_room']
};

const MYSQL_DATETIME_FORMAT = '%Y-%m-%d %H:%i:%s';
const TEMPORAL_COLUMN_CANDIDATES = new Set([
  ...ORDER_CANDIDATES,
  'snapshotAt',
  'snapshot_at',
  'sourceUpdatedAt',
  'source_updated_at',
  'capturedAt',
  'captured_at',
  'answeredAt',
  'answered_at'
].map((column) => String(column).toLowerCase()));

const LIVE_CATEGORY_MAP = {
  choice: { key: 'choice', label: '초이스톡', tableName: 'LIVE_CHOICE_HISTORY', sourceTableName: 'INFO_CHOICE' },
  chojoong: { key: 'chojoong', label: '초중', tableName: 'LIVE_CHOJOONG_HISTORY', sourceTableName: 'INFO_CHOJOONG' },
  waiting: { key: 'waiting', label: '웨이팅', tableName: 'LIVE_ROOM_HISTORY', sourceTableName: 'INFO_ROOM' },
  entry: { key: 'entry', label: '엔트리', tableName: 'ENTRY_TODAY' },
  attendance: { key: 'attendance', label: '출근자 정보', tableName: 'ENTRY_ALLDAY' }
};

function ensureTableName(tableName) {
  const normalized = String(tableName || '').trim();
  if (!TABLE_NAME_PATTERN.test(normalized)) {
    throw new Error('유효하지 않은 테이블 이름입니다.');
  }
  return normalized;
}

function normalizeLimit(limit) {
  const parsed = Number.parseInt(limit, 10);
  if (!Number.isInteger(parsed) || parsed <= 0) return 50;
  return Math.min(parsed, 300);
}

function normalizeOffset(offset) {
  const parsed = Number.parseInt(offset, 10);
  if (!Number.isInteger(parsed) || parsed < 0) return 0;
  return parsed;
}

function getCategoryConfig(categoryKey) {
  return LIVE_CATEGORY_MAP[String(categoryKey || '').trim()] || LIVE_CATEGORY_MAP.choice;
}

function findColumn(columns, candidates) {
  const normalizedMap = new Map(columns.map((column) => [String(column).toLowerCase(), column]));
  for (const candidate of candidates) {
    const match = normalizedMap.get(String(candidate).toLowerCase());
    if (match) return match;
  }
  return null;
}

function buildTemporalSelect(columnName) {
  return `DATE_FORMAT(\`${columnName}\`, '${MYSQL_DATETIME_FORMAT}') AS \`${columnName}\``;
}

function buildLiveSelectClause(columns = []) {
  return columns.map((column) => {
    if (TEMPORAL_COLUMN_CANDIDATES.has(String(column).toLowerCase())) {
      return buildTemporalSelect(column);
    }

    return `\`${column}\``;
  }).join(', ');
}

async function getTableColumns(tableName) {
  const pool = await getChatbotPool();
  const safeTableName = ensureTableName(tableName);
  const [rows] = await pool.query(`SHOW COLUMNS FROM \`${safeTableName}\``);
  return rows.map((row) => row.Field);
}

async function listStores() {
  const pool = await getChatbotPool();
  const tableName = 'INFO_STORE';
  const columns = await getTableColumns(tableName);
  const storeNoColumn = findColumn(columns, STORE_NO_CANDIDATES);
  const storeNameColumn = findColumn(columns, STORE_NAME_CANDIDATES);
  const storeAddressColumn = findColumn(columns, STORE_ADDRESS_CANDIDATES);
  const storeEmojiColumn = findColumn(columns, STORE_EMOJI_CANDIDATES);
  const storeLocationColumn = findColumn(columns, STORE_LOCATION_CANDIDATES);
  const storeIndustryColumn = findColumn(columns, STORE_INDUSTRY_CANDIDATES);

  if (!storeNameColumn) {
    throw new Error('INFO_STORE에서 매장명 컬럼을 찾을 수 없습니다.');
  }

  const selectStoreNo = storeNoColumn ? `\`${storeNoColumn}\` AS storeNo,` : 'NULL AS storeNo,';
  const selectStoreAddress = storeAddressColumn ? `\`${storeAddressColumn}\` AS storeAddress,` : "'' AS storeAddress,";
  const selectStoreEmoji = storeEmojiColumn ? `\`${storeEmojiColumn}\` AS storeEmoji,` : "'' AS storeEmoji,";
  const selectStoreLocation = storeLocationColumn ? `\`${storeLocationColumn}\` AS location,` : "'' AS location,";
  const selectStoreIndustry = storeIndustryColumn ? `\`${storeIndustryColumn}\` AS industryCode` : "'' AS industryCode";
  const orderByClause = storeNoColumn
    ? `ORDER BY \`${storeNoColumn}\` ASC, \`${storeNameColumn}\` ASC`
    : `ORDER BY \`${storeNameColumn}\` ASC`;

  const [rows] = await pool.query(
    `SELECT DISTINCT ${selectStoreNo}
            \`${storeNameColumn}\` AS storeName,
            ${selectStoreAddress}
            ${selectStoreEmoji}
            ${selectStoreLocation}
            ${selectStoreIndustry}
       FROM \`${tableName}\`
      WHERE \`${storeNameColumn}\` IS NOT NULL
        AND TRIM(\`${storeNameColumn}\`) <> ''
      ${orderByClause}`
  );

  return rows
    .map((row) => ({
      storeNo: Number.isFinite(Number(row.storeNo)) ? Number(row.storeNo) : null,
      storeName: String(row.storeName || '').trim(),
      storeAddress: String(row.storeAddress || '').trim(),
      storeEmoji: String(row.storeEmoji || '').trim(),
      location: String(row.location || '').trim(),
      industryCode: String(row.industryCode || '').trim()
    }))
    .filter((row) => row.storeName)
    .sort((a, b) => {
      if (a.storeNo === null && b.storeNo === null) return a.storeName.localeCompare(b.storeName, 'ko');
      if (a.storeNo === null) return 1;
      if (b.storeNo === null) return -1;
      return a.storeNo - b.storeNo;
    });
}

async function getStoreByNo(storeNo) {
  const normalizedStoreNo = Number.parseInt(storeNo, 10);
  if (!Number.isInteger(normalizedStoreNo) || normalizedStoreNo <= 0) {
    return null;
  }

  const stores = await listStores();
  return stores.find((store) => store.storeNo === normalizedStoreNo) || null;
}

async function buildStoreLookupMap() {
  const stores = await listStores();
  return new Map(
    stores
      .filter((store) => Number.isInteger(store.storeNo) && store.storeName)
      .map((store) => [store.storeNo, store.storeName])
  );
}

function normalizeNullableString(value = '') {
  const normalized = String(value ?? '').trim();
  return normalized || '';
}

function buildStoreFilter(columns, { storeNo = null, storeName = '' } = {}) {
  const normalizedStoreNo = Number.parseInt(storeNo, 10);
  const normalizedStoreName = String(storeName || '').trim();
  const storeNoColumn = findColumn(columns, STORE_NO_CANDIDATES);
  const storeNameColumn = findColumn(columns, STORE_FILTER_CANDIDATES);

  if (Number.isInteger(normalizedStoreNo) && normalizedStoreNo > 0 && storeNoColumn) {
    return { clause: `WHERE \`${storeNoColumn}\` = ?`, params: [normalizedStoreNo], column: storeNoColumn, type: 'storeNo' };
  }

  if (normalizedStoreName && storeNameColumn) {
    return { clause: `WHERE \`${storeNameColumn}\` = ?`, params: [normalizedStoreName], column: storeNameColumn, type: 'storeName' };
  }

  return { clause: '', params: [], column: storeNoColumn || storeNameColumn || null, type: null };
}

async function countRows(tableName, { storeNo = null, storeName = '' } = {}) {
  const pool = await getChatbotPool();
  const safeTableName = ensureTableName(tableName);
  const columns = await getTableColumns(safeTableName);
  const storeFilter = buildStoreFilter(columns, { storeNo, storeName });

  const [rows] = await pool.query(
    `SELECT COUNT(*) AS total
       FROM \`${safeTableName}\`
       ${storeFilter.clause}`,
    storeFilter.params
  );

  return Number(rows[0]?.total || 0);
}

async function listLiveEntries(categoryKey, { storeNo = null, limit = 50, offset = 0 } = {}) {
  const pool = await getChatbotPool();
  const category = getCategoryConfig(categoryKey);
  const isAttendance = category.key === 'attendance';
  const safeTableName = ensureTableName(category.tableName);
  const rowLimit = isAttendance ? null : normalizeLimit(limit);
  const rowOffset = normalizeOffset(offset);
  const columns = await getTableColumns(safeTableName);
  const orderColumn = findColumn(columns, ORDER_CANDIDATES);
  const titleColumn = findColumn(columns, DISPLAY_FIELD_CANDIDATES);
  const selectedStore = await getStoreByNo(storeNo);
  const storeFilter = buildStoreFilter(columns, {
    storeNo,
    storeName: selectedStore?.storeName || ''
  });
  const isEntryList = category.key === 'entry' || category.key === 'attendance';
  const params = isAttendance
    ? storeFilter.params
    : isEntryList
      ? [...storeFilter.params, rowLimit]
      : [...storeFilter.params, rowLimit, rowOffset];

  const selectClause = buildLiveSelectClause(columns);

  const query = orderColumn
    ? category.key === 'entry'
      ? `SELECT ${selectClause}
           FROM (
             SELECT ${selectClause}
               FROM \`${safeTableName}\`
               ${storeFilter.clause}
              ORDER BY \`${orderColumn}\` DESC
              LIMIT ?
           ) AS recent_entries
          ORDER BY \`${orderColumn}\` ASC`
      : isAttendance
        ? `SELECT ${selectClause}
             FROM \`${safeTableName}\`
             ${storeFilter.clause}
            ORDER BY \`${orderColumn}\` DESC`
      : `SELECT ${selectClause}
           FROM (
             SELECT ${selectClause}
               FROM \`${safeTableName}\`
               ${storeFilter.clause}
              ORDER BY \`${orderColumn}\` DESC
              LIMIT ? OFFSET ?
           ) AS history_entries
          ORDER BY \`${orderColumn}\` ASC`
    : isAttendance
      ? `SELECT ${selectClause}
           FROM \`${safeTableName}\`
           ${storeFilter.clause}`
    : isEntryList
      ? `SELECT ${selectClause}
           FROM \`${safeTableName}\`
           ${storeFilter.clause}
           LIMIT ?`
      : `SELECT ${selectClause}
           FROM \`${safeTableName}\`
           ${storeFilter.clause}
           LIMIT ? OFFSET ?`;

  const [rows] = await pool.query(query, params);

  return {
    category,
    selectedStore,
    storeFilterColumn: storeFilter.column,
    titleColumn,
    columns,
    rows,
    rowLimit,
    rowOffset
  };
}

async function listLiveSourceRows(categoryKey, { since = null } = {}) {
  const pool = await getChatbotPool();
  const category = getCategoryConfig(categoryKey);
  const sourceTableName = ensureTableName(category.sourceTableName || category.tableName);
  const columns = await getTableColumns(sourceTableName);
  const storeNoColumn = findColumn(columns, STORE_NO_CANDIDATES);
  const storeNameColumn = findColumn(columns, STORE_NAME_CANDIDATES);
  const orderColumn = findColumn(columns, ORDER_CANDIDATES);
  const storeLookup = await buildStoreLookupMap();

  if (category.key === 'choice' || category.key === 'chojoong') {
    const messageCandidates = category.key === 'chojoong'
      ? CHOJOONG_MESSAGE_CANDIDATES
      : CHOICE_MESSAGE_CANDIDATES;
    const choiceMessageColumn = findColumn(columns, messageCandidates);
    const messageAlias = category.key === 'chojoong' ? 'chojoongMsg' : 'choiceMsg';

    if (!choiceMessageColumn) {
      throw new Error(`${sourceTableName}에서 메시지 컬럼을 찾을 수 없습니다.`);
    }

    const extraColumns = category.key === 'choice'
      ? Object.entries(CHOICE_EXTRA_COLUMN_CANDIDATES).map(([alias, candidates]) => [alias, findColumn(columns, candidates)])
      : [];
    const extraSelectSql = extraColumns
      .map(([alias, column]) => `${column ? `\`${column}\`` : 'NULL'} AS ${alias},`)
      .join(' ');

    const whereClauses = [`\`${choiceMessageColumn}\` IS NOT NULL`, `TRIM(\`${choiceMessageColumn}\`) <> ''`];
    const params = [];

    // 같은 초에 등록된 다른 가게 메시지를 놓치지 않도록 >= 로 비교한다. (중복은 내용 비교·dedupeKey 로 걸러짐)
    if (since && orderColumn) {
      whereClauses.push(`\`${orderColumn}\` >= ?`);
      params.push(since);
    }

    const [rows] = await pool.query(
      `SELECT ${storeNoColumn ? `\`${storeNoColumn}\`` : 'NULL'} AS storeNo,
              ${storeNameColumn ? `\`${storeNameColumn}\`` : "''"} AS storeName,
              \`${choiceMessageColumn}\` AS ${messageAlias},
              ${extraSelectSql}
              ${orderColumn ? `DATE_FORMAT(\`${orderColumn}\`, '${MYSQL_DATETIME_FORMAT}')` : 'NULL'} AS createdAt
         FROM \`${sourceTableName}\`
        WHERE ${whereClauses.join(' AND ')}
        ${orderColumn ? `ORDER BY \`${orderColumn}\` ASC` : ''}`,
      params
    );

    return rows.map((row) => {
      const normalizedStoreNo = Number.isInteger(Number(row.storeNo)) ? Number(row.storeNo) : null;
      return {
        storeNo: normalizedStoreNo,
        storeName: normalizeNullableString(row.storeName) || storeLookup.get(normalizedStoreNo) || '',
        // 메시지는 원본 그대로 보관한다. (앞뒤 공백·들여쓰기 유지)
        [messageAlias]: row[messageAlias] == null ? '' : String(row[messageAlias]),
        ...Object.fromEntries(extraColumns.map(([alias]) => [alias, row[alias] == null ? null : String(row[alias])])),
        createdAt: row.createdAt || null
      };
    });
  }

  if (category.key === 'waiting') {
    const roomInfoColumn = findColumn(columns, ROOM_INFO_CANDIDATES);
    const waitInfoColumn = findColumn(columns, WAIT_INFO_CANDIDATES);
    const roomDetailColumn = findColumn(columns, ROOM_DETAIL_CANDIDATES);
    const roomRawColumn = findColumn(columns, ROOM_RAW_CANDIDATES);

    const [rows] = await pool.query(
      `SELECT ${storeNoColumn ? `\`${storeNoColumn}\`` : 'NULL'} AS storeNo,
              ${storeNameColumn ? `\`${storeNameColumn}\`` : "''"} AS storeName,
              ${roomInfoColumn ? `\`${roomInfoColumn}\`` : 'NULL'} AS roomInfo,
              ${waitInfoColumn ? `\`${waitInfoColumn}\`` : 'NULL'} AS waitInfo,
              ${roomDetailColumn ? `\`${roomDetailColumn}\`` : 'NULL'} AS roomDetail,
              ${roomRawColumn ? `\`${roomRawColumn}\`` : 'NULL'} AS roomRaw,
              ${orderColumn ? `DATE_FORMAT(\`${orderColumn}\`, '${MYSQL_DATETIME_FORMAT}')` : 'NULL'} AS sourceUpdatedAt
         FROM \`${sourceTableName}\`
        ${storeNoColumn ? `ORDER BY \`${storeNoColumn}\` ASC` : storeNameColumn ? `ORDER BY \`${storeNameColumn}\` ASC` : ''}`
    );

    return rows.map((row) => {
      const normalizedStoreNo = Number.isInteger(Number(row.storeNo)) ? Number(row.storeNo) : null;
      return {
        storeNo: normalizedStoreNo,
        storeName: normalizeNullableString(row.storeName) || storeLookup.get(normalizedStoreNo) || '',
        roomInfo: row.roomInfo ?? null,
        waitInfo: row.waitInfo ?? null,
        roomDetail: row.roomDetail ?? null,
        // roomRaw 는 원본 그대로 보관한다. (공백·줄바꿈 유지)
        roomRaw: row.roomRaw == null ? null : String(row.roomRaw),
        sourceUpdatedAt: row.sourceUpdatedAt || null
      };
    });
  }

  return [];
}


async function listSeoRssLiveItems(limit = 20) {
  const pool = await getChatbotPool();
  const safeLimit = Math.min(Math.max(Number(limit) || 20, 1), 50);
  const items = [];
  const storeLookup = await buildStoreLookupMap();

  async function appendMessageItems(categoryKey) {
    const category = getCategoryConfig(categoryKey);
    const sourceTableName = ensureTableName(category.sourceTableName || category.tableName);
    const columns = await getTableColumns(sourceTableName);
    const storeNoColumn = findColumn(columns, STORE_NO_CANDIDATES);
    const storeNameColumn = findColumn(columns, STORE_NAME_CANDIDATES);
    const orderColumn = findColumn(columns, ORDER_CANDIDATES);
    const messageColumn = findColumn(columns, category.key === 'chojoong' ? CHOJOONG_MESSAGE_CANDIDATES : CHOICE_MESSAGE_CANDIDATES);

    if (!messageColumn) return;

    const [rows] = await pool.query(
      `SELECT ${storeNoColumn ? `\`${storeNoColumn}\`` : 'NULL'} AS storeNo,
              ${storeNameColumn ? `\`${storeNameColumn}\`` : "''"} AS storeName,
              \`${messageColumn}\` AS message,
              ${orderColumn ? `DATE_FORMAT(\`${orderColumn}\`, '${MYSQL_DATETIME_FORMAT}')` : 'NULL'} AS createdAt
         FROM \`${sourceTableName}\`
        WHERE \`${messageColumn}\` IS NOT NULL
          AND TRIM(\`${messageColumn}\`) <> ''
        ${orderColumn ? `ORDER BY \`${orderColumn}\` DESC` : ''}
        LIMIT ?`,
      [safeLimit]
    );

    rows.forEach((row) => {
      const storeNo = Number.isInteger(Number(row.storeNo)) ? Number(row.storeNo) : null;
      const storeName = normalizeNullableString(row.storeName) || storeLookup.get(storeNo) || 'LIVE';
      const message = normalizeNullableString(row.message);
      items.push({
        source: 'live',
        type: category.key,
        category: category.label,
        title: `[${category.label}] ${storeName}`,
        description: message,
        createdAt: row.createdAt || null,
        guid: `live-${category.key}-${storeNo || storeName}-${row.createdAt || message}`
      });
    });
  }

  async function appendWaitingItems() {
    const category = getCategoryConfig('waiting');
    const sourceTableName = ensureTableName(category.sourceTableName || category.tableName);
    const columns = await getTableColumns(sourceTableName);
    const storeNoColumn = findColumn(columns, STORE_NO_CANDIDATES);
    const storeNameColumn = findColumn(columns, STORE_NAME_CANDIDATES);
    const orderColumn = findColumn(columns, ORDER_CANDIDATES);
    const roomInfoColumn = findColumn(columns, ROOM_INFO_CANDIDATES);
    const waitInfoColumn = findColumn(columns, WAIT_INFO_CANDIDATES);
    const roomDetailColumn = findColumn(columns, ROOM_DETAIL_CANDIDATES);

    const [rows] = await pool.query(
      `SELECT ${storeNoColumn ? `\`${storeNoColumn}\`` : 'NULL'} AS storeNo,
              ${storeNameColumn ? `\`${storeNameColumn}\`` : "''"} AS storeName,
              ${roomInfoColumn ? `\`${roomInfoColumn}\`` : 'NULL'} AS roomInfo,
              ${waitInfoColumn ? `\`${waitInfoColumn}\`` : 'NULL'} AS waitInfo,
              ${roomDetailColumn ? `\`${roomDetailColumn}\`` : 'NULL'} AS roomDetail,
              ${orderColumn ? `DATE_FORMAT(\`${orderColumn}\`, '${MYSQL_DATETIME_FORMAT}')` : 'NULL'} AS createdAt
         FROM \`${sourceTableName}\`
        ${orderColumn ? `ORDER BY \`${orderColumn}\` DESC` : storeNoColumn ? `ORDER BY \`${storeNoColumn}\` ASC` : ''}
        LIMIT ?`,
      [safeLimit]
    );

    rows.forEach((row) => {
      const storeNo = Number.isInteger(Number(row.storeNo)) ? Number(row.storeNo) : null;
      const storeName = normalizeNullableString(row.storeName) || storeLookup.get(storeNo) || 'LIVE';
      const description = [row.roomInfo, row.waitInfo, row.roomDetail]
        .map((value) => normalizeNullableString(value))
        .filter(Boolean)
        .join(' / ');
      if (!description) return;

      items.push({
        source: 'live',
        type: category.key,
        category: category.label,
        title: `[${category.label}] ${storeName}`,
        description,
        createdAt: row.createdAt || null,
        guid: `live-${category.key}-${storeNo || storeName}-${row.createdAt || description}`
      });
    });
  }

  async function appendEntryItems() {
    const columns = await getTableColumns('ENTRY_TODAY');
    const storeNoColumn = findColumn(columns, STORE_NO_CANDIDATES) || 'storeNo';
    const workerNameColumn = findColumn(columns, ['workerName', 'worker_name', 'name']);
    const createdAtColumn = findColumn(columns, ORDER_CANDIDATES) || 'createdAt';

    if (!workerNameColumn || !columns.includes(storeNoColumn) || !columns.includes(createdAtColumn)) return;

    const [rows] = await pool.query(
      `SELECT \`${storeNoColumn}\` AS storeNo,
              \`${workerNameColumn}\` AS workerName,
              ${columns.includes('mentionCount') ? '`mentionCount`' : '0'} AS mentionCount,
              ${columns.includes('insertCount') ? '`insertCount`' : '0'} AS insertCount,
              DATE_FORMAT(\`${createdAtColumn}\`, '${MYSQL_DATETIME_FORMAT}') AS createdAt
         FROM \`ENTRY_TODAY\`
        WHERE \`${workerNameColumn}\` IS NOT NULL
          AND TRIM(\`${workerNameColumn}\`) <> ''
        ORDER BY \`${createdAtColumn}\` DESC
        LIMIT ?`,
      [safeLimit]
    );

    rows.forEach((row) => {
      const storeNo = Number.isInteger(Number(row.storeNo)) ? Number(row.storeNo) : null;
      const storeName = storeLookup.get(storeNo) || 'LIVE';
      const workerName = normalizeNullableString(row.workerName);
      items.push({
        source: 'live',
        type: 'entry',
        category: LIVE_CATEGORY_MAP.entry.label,
        title: `[${LIVE_CATEGORY_MAP.entry.label}] ${storeName}`,
        description: `${workerName} 출근 정보가 업데이트되었습니다.`,
        createdAt: row.createdAt || null,
        guid: `live-entry-${storeNo || storeName}-${row.createdAt || workerName}`
      });
    });
  }

  await Promise.all([
    appendMessageItems('choice'),
    appendMessageItems('chojoong'),
    appendWaitingItems(),
    appendEntryItems()
  ]);

  return items
    .sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0))
    .slice(0, safeLimit);
}

const STORE_ACTIVITY_DAYS = 2;
const STORE_ACTIVITY_CATEGORY_KEYS = ['choice', 'chojoong', 'waiting', 'entry'];

// 최근 STORE_ACTIVITY_DAYS일 안에 LIVE 데이터(초톡/초중/룸·웨이팅/엔트리)가 있었던 매장 번호·이름을 모은다.
async function collectRecentlyActiveStoreKeys() {
  const pool = await getChatbotPool();
  const storeNos = new Set();
  const storeNames = new Set();

  await Promise.all(STORE_ACTIVITY_CATEGORY_KEYS.map(async (categoryKey) => {
    const safeTableName = ensureTableName(LIVE_CATEGORY_MAP[categoryKey].tableName);
    const columns = await getTableColumns(safeTableName);
    const orderColumn = findColumn(columns, ORDER_CANDIDATES);
    const storeNoColumn = findColumn(columns, STORE_NO_CANDIDATES);
    const storeNameColumn = findColumn(columns, STORE_FILTER_CANDIDATES);
    if (!orderColumn || (!storeNoColumn && !storeNameColumn)) return;

    const storeColumn = storeNoColumn || storeNameColumn;
    const [rows] = await pool.query(
      `SELECT DISTINCT \`${storeColumn}\` AS storeKey
         FROM \`${safeTableName}\`
        WHERE \`${orderColumn}\` >= NOW() - INTERVAL ? DAY`,
      [STORE_ACTIVITY_DAYS]
    );

    rows.forEach((row) => {
      if (storeNoColumn) {
        const storeNo = Number(row.storeKey);
        if (Number.isInteger(storeNo)) storeNos.add(storeNo);
      } else {
        const storeName = normalizeNullableString(row.storeKey);
        if (storeName) storeNames.add(storeName);
      }
    });
  }));

  return { storeNos, storeNames };
}

// PLAY LIVE 에 실제로 노출되는 매장(최근 활동이 있는 매장)만 반환한다.
async function listLiveVisibleStores() {
  const [allStores, activeStoreKeys] = await Promise.all([listStores(), collectRecentlyActiveStoreKeys()]);
  return allStores.filter((store) => (
    activeStoreKeys.storeNos.has(store.storeNo) || activeStoreKeys.storeNames.has(store.storeName)
  ));
}

// 가게 프로필(로고)은 INFO_STORE_IMAGE의 profile.* 행이다. (main.*, 01.* 등은 다른 사이트에서 쓰는 매장 사진)
const PROFILE_IMAGE_CONDITION = "fileName LIKE 'profile.%'";

function getImageVersion(updatedAt) {
  return new Date(updatedAt).getTime().toString(36);
}

// storeNo → 프로필 이미지 주소. 이미지가 바뀌면 v가 달라져 브라우저가 새로 받는다.
async function getStoreProfileImageUrls() {
  try {
    const pool = await getChatbotPool();
    const [rows] = await pool.query(
      `SELECT storeNo, updatedAt FROM INFO_STORE_IMAGE WHERE ${PROFILE_IMAGE_CONDITION}`
    );
    return new Map(rows.map((row) => [
      Number(row.storeNo),
      `/api/live/stores/${row.storeNo}/profile-image?v=${getImageVersion(row.updatedAt)}`
    ]));
  } catch (error) {
    // 이미지를 못 읽어도 LIVE 정보는 보여준다. (화면은 가게 이름 첫 글자로 표시)
    console.error('가게 프로필 이미지 목록 조회 실패:', error.message);
    return new Map();
  }
}

async function getStoreProfileImage(storeNo) {
  const pool = await getChatbotPool();
  const [rows] = await pool.query(
    `SELECT image, updatedAt FROM INFO_STORE_IMAGE WHERE storeNo = ? AND ${PROFILE_IMAGE_CONDITION} LIMIT 1`,
    [storeNo]
  );
  return rows[0] ? { data: rows[0].image, version: getImageVersion(rows[0].updatedAt) } : null;
}

async function getLiveFilters() {
  const [visibleStores, profileImageUrls] = await Promise.all([
    listLiveVisibleStores(),
    getStoreProfileImageUrls()
  ]);
  const stores = visibleStores.map((store) => ({
    ...store,
    profileImageUrl: profileImageUrls.get(store.storeNo) || ''
  }));
  const categories = await Promise.all(
    Object.values(LIVE_CATEGORY_MAP).map(async (category) => ({
      key: category.key,
      label: category.label,
      tableName: category.tableName,
      totalCount: await countRows(category.tableName)
    }))
  );

  return { stores, categories };
}

// 선택한 매장의 카테고리별 데이터 수 (LIVE 탭에서 데이터가 없는 카테고리를 숨기는 데 사용)
async function countCategoriesForStore(storeNo) {
  const selectedStore = await getStoreByNo(storeNo);
  if (!selectedStore) return null;
  const entries = await Promise.all(
    Object.values(LIVE_CATEGORY_MAP).map(async (category) => [
      category.key,
      await countRows(category.tableName, { storeNo: selectedStore.storeNo, storeName: selectedStore.storeName })
    ])
  );
  return Object.fromEntries(entries);
}

async function deleteLiveHistoryRow(categoryKey, rowId) {
  const pool = await getChatbotPool();
  const category = getCategoryConfig(categoryKey);
  const normalizedRowId = Number.parseInt(rowId, 10);

  if (!Number.isInteger(normalizedRowId) || normalizedRowId <= 0) {
    throw new Error('유효하지 않은 LIVE 이력 ID입니다.');
  }

  const safeTableName = ensureTableName(category.tableName);
  const [result] = await pool.query(`DELETE FROM \`${safeTableName}\` WHERE id = ?`, [normalizedRowId]);
  return Number(result?.affectedRows || 0);
}

module.exports = {
  CHOICE_MESSAGE_CANDIDATES,
  LIVE_CATEGORY_MAP,
  ORDER_CANDIDATES,
  ROOM_DETAIL_CANDIDATES,
  ROOM_INFO_CANDIDATES,
  STORE_NAME_CANDIDATES,
  STORE_NO_CANDIDATES,
  WAIT_INFO_CANDIDATES,
  countRows,
  countCategoriesForStore,
  findColumn,
  getCategoryConfig,
  getLiveFilters,
  getTableColumns,
  listLiveEntries,
  listLiveSourceRows,
  listSeoRssLiveItems,
  getStoreByNo,
  getStoreProfileImage,
  listStores,
  listLiveVisibleStores,
  normalizeLimit,
  normalizeOffset,
  deleteLiveHistoryRow
};

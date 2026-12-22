/**
 * 파일 역할: 애플리케이션의 데이터베이스 연결 설정을 담당하는 구성 파일.
 */
const mysql = require('mysql2/promise');
const { hashPassword, isHashedPassword } = require('../utils/passwordHasher');

function isEnabled(value) {
  return ['1', 'true', 'yes', 'on'].includes(String(value || '').trim().toLowerCase());
}

const useLocalDb = isEnabled(process.env.MNMS_USE_LOCAL_DB || process.env.USE_LOCAL_DB);

function readDbValue(options) {
  const { localKeys = [], remoteKeys = [], fallback } = options;
  const keys = useLocalDb ? [...localKeys, ...remoteKeys] : remoteKeys;

  for (const key of keys) {
    const value = process.env[key];

    if (value !== undefined && value !== null && String(value).trim() !== '') {
      return value;
    }
  }

  return fallback;
}

function readDbPort(options) {
  return Number(readDbValue(options));
}

const dbConfig = {
  host: readDbValue({
    localKeys: ['MNMS_LOCAL_MYSQL_HOST', 'LOCAL_MYSQL_HOST'],
    remoteKeys: ['MNMS_MYSQL_HOST', 'MYSQL_HOST', 'DB_HOST'],
    fallback: '127.0.0.1'
  }),
  port: readDbPort({
    localKeys: ['MNMS_LOCAL_MYSQL_PORT', 'LOCAL_MYSQL_PORT'],
    remoteKeys: ['MNMS_MYSQL_PORT', 'MYSQL_PORT', 'DB_PORT'],
    fallback: 3306
  }),
  user: readDbValue({
    localKeys: ['MNMS_LOCAL_MYSQL_USER', 'LOCAL_MYSQL_USER'],
    remoteKeys: ['MNMS_MYSQL_USER', 'MYSQL_USER', 'DB_USER'],
    fallback: 'root'
  }),
  password: readDbValue({
    localKeys: ['MNMS_LOCAL_MYSQL_PASSWORD', 'LOCAL_MYSQL_PASSWORD'],
    remoteKeys: ['MNMS_MYSQL_PASSWORD', 'MYSQL_PASSWORD', 'DB_PASSWORD'],
    fallback: 'root'
  }),
  database: readDbValue({
    localKeys: ['MNMS_LOCAL_MYSQL_DATABASE', 'LOCAL_MYSQL_DATABASE'],
    remoteKeys: ['MNMS_MYSQL_DATABASE', 'MYSQL_DATABASE', 'DB_NAME'],
    fallback: useLocalDb ? 'mnms_DB_local' : 'mnms_DB'
  }),
  connectionLimit: 10,
  charset: 'utf8mb4',
  timezone: 'Z'
};

const chatbotDbConfig = {
  host: readDbValue({
    localKeys: ['CHATBOT_LOCAL_MYSQL_HOST'],
    remoteKeys: ['CHATBOT_MYSQL_HOST'],
    fallback: dbConfig.host
  }),
  port: readDbPort({
    localKeys: ['CHATBOT_LOCAL_MYSQL_PORT'],
    remoteKeys: ['CHATBOT_MYSQL_PORT'],
    fallback: dbConfig.port
  }),
  user: readDbValue({
    localKeys: ['CHATBOT_LOCAL_MYSQL_USER'],
    remoteKeys: ['CHATBOT_MYSQL_USER'],
    fallback: dbConfig.user
  }),
  password: readDbValue({
    localKeys: ['CHATBOT_LOCAL_MYSQL_PASSWORD'],
    remoteKeys: ['CHATBOT_MYSQL_PASSWORD'],
    fallback: dbConfig.password
  }),
  database: readDbValue({
    localKeys: ['CHATBOT_LOCAL_MYSQL_DATABASE'],
    remoteKeys: ['CHATBOT_MYSQL_DATABASE'],
    fallback: useLocalDb ? 'chatBot_DB_local' : 'chatBot_DB'
  }),
  connectionLimit: 10,
  charset: 'utf8mb4',
  timezone: 'Z'
};

const CHATBOT_DATABASE_FALLBACKS = ['chatBot_DB', 'chatbot_db', 'chatbotdb'];

let pool;
let chatbotPool;
let chatbotPoolPromise;
let resolvedChatbotDbConfig;

function configureUtcPool(poolInstance) {
  poolInstance.on('connection', (connection) => {
    connection.query("SET SESSION time_zone = '+00:00'", (error) => {
      if (error) {
        connection.destroy();
        console.error('Failed to keep the MySQL session in UTC:', error);
      }
    });
  });
  return poolInstance;
}

async function ensureIndex(poolInstance, tableName, indexName, createQuery) {
  const [rows] = await poolInstance.query(
    `SELECT 1
     FROM INFORMATION_SCHEMA.STATISTICS
     WHERE TABLE_SCHEMA = ?
       AND TABLE_NAME = ?
       AND INDEX_NAME = ?
     LIMIT 1`,
    [dbConfig.database, tableName, indexName]
  );

  if (!rows.length) {
    await poolInstance.query(createQuery);
  }
}

async function ensureColumn(poolInstance, tableName, columnName, addColumnQuery) {
  const [rows] = await poolInstance.query(
    `SELECT 1
     FROM INFORMATION_SCHEMA.COLUMNS
     WHERE TABLE_SCHEMA = ?
       AND TABLE_NAME = ?
       AND COLUMN_NAME = ?
     LIMIT 1`,
    [dbConfig.database, tableName, columnName]
  );

  if (!rows.length) {
    await poolInstance.query(addColumnQuery);
  }
}

async function dropIndexIfExists(poolInstance, tableName, indexName) {
  const [rows] = await poolInstance.query(
    `SELECT 1
     FROM INFORMATION_SCHEMA.STATISTICS
     WHERE TABLE_SCHEMA = ?
       AND TABLE_NAME = ?
       AND INDEX_NAME = ?
     LIMIT 1`,
    [dbConfig.database, tableName, indexName]
  );

  if (rows.length) {
    await poolInstance.query(`ALTER TABLE \`${tableName}\` DROP INDEX \`${indexName}\``);
  }
}

async function dropColumnIfExists(poolInstance, tableName, columnName) {
  const [rows] = await poolInstance.query(
    `SELECT 1
     FROM INFORMATION_SCHEMA.COLUMNS
     WHERE TABLE_SCHEMA = ?
       AND TABLE_NAME = ?
       AND COLUMN_NAME = ?
     LIMIT 1`,
    [dbConfig.database, tableName, columnName]
  );

  if (rows.length) {
    await poolInstance.query(`ALTER TABLE \`${tableName}\` DROP COLUMN \`${columnName}\``);
  }
}

function getChatbotDatabaseCandidates() {
  return [...new Set([
    chatbotDbConfig.database,
    process.env.CHATBOT_MYSQL_DATABASE,
    ...CHATBOT_DATABASE_FALLBACKS
  ].map((value) => String(value || '').trim()).filter(Boolean))];
}

async function resolveChatbotDbConfig() {
  if (resolvedChatbotDbConfig) return resolvedChatbotDbConfig;

  const bootstrap = await mysql.createConnection({
    host: chatbotDbConfig.host,
    port: chatbotDbConfig.port,
    user: chatbotDbConfig.user,
    password: chatbotDbConfig.password,
    charset: chatbotDbConfig.charset
  });

  try {
    const [rows] = await bootstrap.query('SHOW DATABASES');
    const databaseNames = rows.map((row) => String(Object.values(row)[0] || '').trim()).filter(Boolean);
    const normalizedMap = new Map(databaseNames.map((databaseName) => [databaseName.toLowerCase(), databaseName]));
    const candidates = getChatbotDatabaseCandidates();

    const matchedDatabase = candidates.find((candidate) => databaseNames.includes(candidate))
      || candidates.map((candidate) => normalizedMap.get(candidate.toLowerCase())).find(Boolean)
      || chatbotDbConfig.database;

    resolvedChatbotDbConfig = {
      ...chatbotDbConfig,
      database: matchedDatabase
    };

    return resolvedChatbotDbConfig;
  } finally {
    await bootstrap.end();
  }
}

async function initDatabase() {
  const bootstrap = await mysql.createConnection({
    host: dbConfig.host,
    port: dbConfig.port,
    user: dbConfig.user,
    password: dbConfig.password,
    charset: 'utf8mb4'
  });

  await bootstrap.query(`CREATE DATABASE IF NOT EXISTS \`${dbConfig.database}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`);
  await bootstrap.end();

  pool = configureUtcPool(mysql.createPool(dbConfig));

  await pool.query(`
    CREATE TABLE IF NOT EXISTS home_posters (
      id BIGINT PRIMARY KEY AUTO_INCREMENT,
      title VARCHAR(255) NOT NULL,
      image_url VARCHAR(2048) NOT NULL,
      target_url VARCHAR(2048) NULL,
      is_active TINYINT(1) NOT NULL DEFAULT 1,
      display_order INT NOT NULL DEFAULT 0,
      created_by BIGINT NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      INDEX idx_home_posters_display (is_active, display_order, id)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
  `);

  const [homePosterTargetUrlColumns] = await pool.query(
    `SELECT COLUMN_NAME
     FROM INFORMATION_SCHEMA.COLUMNS
     WHERE TABLE_SCHEMA = ? AND TABLE_NAME = 'home_posters' AND COLUMN_NAME = 'target_url'`,
    [dbConfig.database]
  );
  if (!homePosterTargetUrlColumns.length) {
    await pool.query('ALTER TABLE home_posters ADD COLUMN target_url VARCHAR(2048) NULL AFTER image_url');
  }

  await pool.query(`
    CREATE TABLE IF NOT EXISTS users (
      id BIGINT PRIMARY KEY AUTO_INCREMENT,
      login_id VARCHAR(255) NOT NULL UNIQUE,
      password VARCHAR(255) NOT NULL,
      nickname VARCHAR(255) NOT NULL UNIQUE,
      name VARCHAR(100) NULL,
      birth_date DATE NULL,
      gender_digit CHAR(1) NULL,
      phone VARCHAR(30) NULL,
      terms_consent TINYINT(1) NOT NULL DEFAULT 0,
      privacy_consent TINYINT(1) NOT NULL DEFAULT 0,
      marketing_consent TINYINT(1) NOT NULL DEFAULT 0,
      sms_consent TINYINT(1) NOT NULL DEFAULT 0,
      last_nickname_changed_at DATETIME NULL,
      profile_introduction VARCHAR(200) NULL,
      identity_ci_hash CHAR(64) NULL,
      identity_di_hash CHAR(64) NULL,
      phone_hash CHAR(64) NULL,
      is_adult_verified TINYINT(1) NOT NULL DEFAULT 0,
      adult_verified_at DATETIME NULL,
      last_identity_verified_at DATETIME NULL,
      role ENUM('MEMBER','BUSINESS','ADMIN') NOT NULL DEFAULT 'MEMBER',
      member_type ENUM('MEMBER','BUSINESS') NOT NULL DEFAULT 'MEMBER',
      account_status ENUM('ACTIVE','SUSPENDED') NOT NULL DEFAULT 'ACTIVE',
      login_restricted_until DATETIME NULL,
      is_login_restriction_permanent TINYINT(1) NOT NULL DEFAULT 0,
      withdrawal_reason VARCHAR(500) NULL,
      total_points BIGINT NOT NULL DEFAULT 0,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
  `);

  const [loginIdColumn] = await pool.query(
    `SELECT 1
     FROM INFORMATION_SCHEMA.COLUMNS
     WHERE TABLE_SCHEMA = ?
       AND TABLE_NAME = 'users'
       AND COLUMN_NAME = 'login_id'
     LIMIT 1`,
    [dbConfig.database]
  );

  if (!loginIdColumn.length) {
    const [legacyEmailColumn] = await pool.query(
      `SELECT 1
       FROM INFORMATION_SCHEMA.COLUMNS
       WHERE TABLE_SCHEMA = ?
         AND TABLE_NAME = 'users'
         AND COLUMN_NAME = 'email'
       LIMIT 1`,
      [dbConfig.database]
    );

    if (legacyEmailColumn.length) {
      await pool.query('ALTER TABLE users CHANGE COLUMN email login_id VARCHAR(255) NOT NULL');
    } else {
      await pool.query('ALTER TABLE users ADD COLUMN login_id VARCHAR(255) NOT NULL UNIQUE AFTER id');
    }
  }

  const [legacyEmailColumnAfterLoginId] = await pool.query(
    `SELECT 1
     FROM INFORMATION_SCHEMA.COLUMNS
     WHERE TABLE_SCHEMA = ?
       AND TABLE_NAME = 'users'
       AND COLUMN_NAME = 'email'
     LIMIT 1`,
    [dbConfig.database]
  );

  if (legacyEmailColumnAfterLoginId.length) {
    await pool.query('UPDATE users SET login_id = email WHERE (login_id IS NULL OR login_id = \'\') AND email IS NOT NULL');
    await pool.query('ALTER TABLE users DROP COLUMN email');
  }

  const [totalPointsColumn] = await pool.query(
    `SELECT 1
     FROM INFORMATION_SCHEMA.COLUMNS
     WHERE TABLE_SCHEMA = ?
       AND TABLE_NAME = 'users'
       AND COLUMN_NAME = 'total_points'
     LIMIT 1`,
    [dbConfig.database]
  );

  if (!totalPointsColumn.length) {
    await pool.query('ALTER TABLE users ADD COLUMN total_points BIGINT NOT NULL DEFAULT 0 AFTER role');
  }

  const [memberTypeColumn] = await pool.query(
    `SELECT 1
     FROM INFORMATION_SCHEMA.COLUMNS
     WHERE TABLE_SCHEMA = ?
       AND TABLE_NAME = 'users'
       AND COLUMN_NAME = 'member_type'
     LIMIT 1`,
    [dbConfig.database]
  );

  if (!memberTypeColumn.length) {
    await pool.query("ALTER TABLE users ADD COLUMN member_type ENUM('MEMBER','BUSINESS') NOT NULL DEFAULT 'MEMBER' AFTER role");
  }

  await pool.query("ALTER TABLE users MODIFY COLUMN role ENUM('USER','MEMBER','BUSINESS','ADMIN') NOT NULL DEFAULT 'MEMBER'");
  await pool.query("ALTER TABLE users MODIFY COLUMN member_type ENUM('GENERAL','ADVERTISER','MEMBER','BUSINESS') NOT NULL DEFAULT 'MEMBER'");
  await pool.query("UPDATE users SET role = 'MEMBER' WHERE role = 'USER'");
  await pool.query("UPDATE users SET member_type = 'MEMBER' WHERE member_type = 'GENERAL'");
  await pool.query("UPDATE users SET member_type = 'BUSINESS' WHERE member_type = 'ADVERTISER'");
  await pool.query("UPDATE users SET role = 'BUSINESS' WHERE role = 'MEMBER' AND member_type = 'BUSINESS'");
  await pool.query("ALTER TABLE users MODIFY COLUMN role ENUM('MEMBER','BUSINESS','ADMIN') NOT NULL DEFAULT 'MEMBER'");
  await pool.query("ALTER TABLE users MODIFY COLUMN member_type ENUM('MEMBER','BUSINESS') NOT NULL DEFAULT 'MEMBER'");

  const userColumnDefinitions = [
    { name: 'name', query: "ALTER TABLE users ADD COLUMN name VARCHAR(100) NULL AFTER nickname" },
    { name: 'birth_date', query: "ALTER TABLE users ADD COLUMN birth_date DATE NULL AFTER name" },
    { name: 'gender_digit', query: "ALTER TABLE users ADD COLUMN gender_digit CHAR(1) NULL AFTER birth_date" },
    { name: 'phone', query: "ALTER TABLE users ADD COLUMN phone VARCHAR(30) NULL AFTER gender_digit" },
    { name: 'terms_consent', query: "ALTER TABLE users ADD COLUMN terms_consent TINYINT(1) NOT NULL DEFAULT 0 AFTER phone" },
    { name: 'privacy_consent', query: "ALTER TABLE users ADD COLUMN privacy_consent TINYINT(1) NOT NULL DEFAULT 0 AFTER terms_consent" },
    { name: 'marketing_consent', query: "ALTER TABLE users ADD COLUMN marketing_consent TINYINT(1) NOT NULL DEFAULT 0 AFTER privacy_consent" },
    { name: 'sms_consent', query: "ALTER TABLE users ADD COLUMN sms_consent TINYINT(1) NOT NULL DEFAULT 0 AFTER marketing_consent" },
    { name: 'last_nickname_changed_at', query: "ALTER TABLE users ADD COLUMN last_nickname_changed_at DATETIME NULL AFTER sms_consent" },
    { name: 'profile_image_url', query: "ALTER TABLE users ADD COLUMN profile_image_url VARCHAR(1024) NULL AFTER last_nickname_changed_at" },
    { name: 'profile_introduction', query: "ALTER TABLE users ADD COLUMN profile_introduction VARCHAR(200) NULL AFTER profile_image_url" },
    { name: 'account_status', query: "ALTER TABLE users ADD COLUMN account_status ENUM('ACTIVE','SUSPENDED') NOT NULL DEFAULT 'ACTIVE' AFTER member_type" },
    { name: 'login_restricted_until', query: "ALTER TABLE users ADD COLUMN login_restricted_until DATETIME NULL AFTER account_status" },
    { name: 'is_login_restriction_permanent', query: "ALTER TABLE users ADD COLUMN is_login_restriction_permanent TINYINT(1) NOT NULL DEFAULT 0 AFTER login_restricted_until" },
    { name: 'withdrawal_reason', query: "ALTER TABLE users ADD COLUMN withdrawal_reason VARCHAR(500) NULL AFTER is_login_restriction_permanent" },
    { name: 'withdrawn_at', query: "ALTER TABLE users ADD COLUMN withdrawn_at DATETIME NULL AFTER withdrawal_reason" },
    { name: 'identity_ci_hash', query: "ALTER TABLE users ADD COLUMN identity_ci_hash CHAR(64) NULL AFTER phone" },
    { name: 'identity_di_hash', query: "ALTER TABLE users ADD COLUMN identity_di_hash CHAR(64) NULL AFTER identity_ci_hash" },
    { name: 'phone_hash', query: "ALTER TABLE users ADD COLUMN phone_hash CHAR(64) NULL AFTER identity_di_hash" },
    { name: 'is_adult_verified', query: "ALTER TABLE users ADD COLUMN is_adult_verified TINYINT(1) NOT NULL DEFAULT 0 AFTER phone_hash" },
    { name: 'adult_verified_at', query: "ALTER TABLE users ADD COLUMN adult_verified_at DATETIME NULL AFTER is_adult_verified" },
    { name: 'last_identity_verified_at', query: "ALTER TABLE users ADD COLUMN last_identity_verified_at DATETIME NULL AFTER adult_verified_at" }
  ];

  for (const column of userColumnDefinitions) {
    const [rows] = await pool.query(
      `SELECT 1
       FROM INFORMATION_SCHEMA.COLUMNS
       WHERE TABLE_SCHEMA = ?
         AND TABLE_NAME = 'users'
         AND COLUMN_NAME = ?
       LIMIT 1`,
      [dbConfig.database, column.name]
    );

    if (!rows.length) {
      await pool.query(column.query);
    }
  }

  // 탈퇴 시각 컬럼 도입 전에 탈퇴한 회원도 탈퇴 회원으로 표시되도록 채워 넣습니다.
  await pool.query(
    `UPDATE users
     SET withdrawn_at = COALESCE(last_nickname_changed_at, NOW())
     WHERE withdrawn_at IS NULL
       AND withdrawal_reason IS NOT NULL
       AND account_status = 'SUSPENDED'
       AND login_id REGEXP '^withdrawn[0-9]+$'`
  );
  // 탈퇴 회원의 프로필 사진·소개글은 남기지 않습니다(이전에 탈퇴한 회원 포함).
  await pool.query(
    `UPDATE users
     SET profile_image_url = NULL,
         profile_introduction = NULL
     WHERE withdrawn_at IS NOT NULL
       AND (profile_image_url IS NOT NULL OR profile_introduction IS NOT NULL)`
  );

  const [emailConsentColumn] = await pool.query(
    `SELECT 1
     FROM INFORMATION_SCHEMA.COLUMNS
     WHERE TABLE_SCHEMA = ?
       AND TABLE_NAME = 'users'
       AND COLUMN_NAME = 'email_consent'
     LIMIT 1`,
    [dbConfig.database]
  );

  if (emailConsentColumn.length) {
    await pool.query('ALTER TABLE users DROP COLUMN email_consent');
  }

  await pool.query(`
    CREATE TABLE IF NOT EXISTS identity_verification_usages (
      identity_verification_id VARCHAR(120) PRIMARY KEY,
      ci_hash CHAR(64) NULL,
      di_hash CHAR(64) NULL,
      phone_hash CHAR(64) NULL,
      used_by_user_id BIGINT NULL,
      used_ip_address VARCHAR(255) NOT NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      INDEX idx_identity_verification_usages_ci (ci_hash),
      INDEX idx_identity_verification_usages_di (di_hash),
      INDEX idx_identity_verification_usages_phone (phone_hash),
      FOREIGN KEY (used_by_user_id) REFERENCES users(id) ON DELETE SET NULL
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
  `);

  await pool.query(`
    CREATE TABLE IF NOT EXISTS signup_restrictions (
      id BIGINT PRIMARY KEY AUTO_INCREMENT,
      ci_hash CHAR(64) NULL,
      di_hash CHAR(64) NULL,
      phone_hash CHAR(64) NULL,
      restriction_type ENUM('REJOIN_WAIT','BLACKLIST','SUSPENDED_HISTORY') NOT NULL DEFAULT 'REJOIN_WAIT',
      reason VARCHAR(255) NULL,
      restricted_until DATETIME NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      INDEX idx_signup_restrictions_ci (ci_hash),
      INDEX idx_signup_restrictions_di (di_hash),
      INDEX idx_signup_restrictions_phone (phone_hash),
      INDEX idx_signup_restrictions_until (restricted_until)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
  `);

  await pool.query(`
    CREATE TABLE IF NOT EXISTS business_profiles (
      user_id BIGINT PRIMARY KEY,
      company_name VARCHAR(255) NULL,
      business_registration_number VARCHAR(100) NULL,
      manager_name VARCHAR(100) NULL,
      contact_phone VARCHAR(30) NULL,
      has_ad_permission TINYINT(1) NOT NULL DEFAULT 0,
      approval_status ENUM('PENDING','APPROVED','REJECTED') NOT NULL DEFAULT 'PENDING',
      rejection_reason VARCHAR(500) NULL,
      registration_status ENUM('UNREGISTERED','DRAFT','REGISTERED') NOT NULL DEFAULT 'UNREGISTERED',
      business_info JSON NULL,
      last_approved_business_info JSON NULL,
      approved_at DATETIME NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      INDEX idx_business_profiles_review_queue (registration_status, approval_status, updated_at, user_id),
      INDEX idx_business_profiles_registered_updated (registration_status, updated_at, user_id),
      CONSTRAINT fk_business_profiles_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
  `);

  await pool.query(`
    CREATE TABLE IF NOT EXISTS business_profile_rejection_histories (
      id BIGINT PRIMARY KEY AUTO_INCREMENT,
      user_id BIGINT NOT NULL,
      rejection_reason VARCHAR(500) NOT NULL,
      reviewed_by BIGINT NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      INDEX idx_business_profile_rejection_histories_user (user_id, created_at),
      CONSTRAINT fk_business_profile_rejection_histories_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
      CONSTRAINT fk_business_profile_rejection_histories_reviewer FOREIGN KEY (reviewed_by) REFERENCES users(id) ON DELETE SET NULL
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
  `);

  await pool.query(`
    CREATE TABLE IF NOT EXISTS user_login_histories (
      id BIGINT PRIMARY KEY AUTO_INCREMENT,
      user_id BIGINT NOT NULL,
      ip_address VARCHAR(255) NOT NULL,
      user_agent VARCHAR(500) NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      INDEX idx_user_login_histories_user_created_at (user_id, created_at),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
  `);

  await pool.query(`
    CREATE TABLE IF NOT EXISTS auth_events (
      id BIGINT PRIMARY KEY AUTO_INCREMENT,
      event_type VARCHAR(50) NOT NULL,
      reason VARCHAR(120) NULL,
      user_id BIGINT NULL,
      login_id_hash CHAR(64) NULL,
      ip_address_masked VARCHAR(64) NOT NULL,
      user_agent VARCHAR(500) NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      INDEX idx_auth_events_created_at (created_at),
      INDEX idx_auth_events_type_created_at (event_type, created_at),
      INDEX idx_auth_events_user_created_at (user_id, created_at),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
  `);

  await pool.query(`
    CREATE TABLE IF NOT EXISTS posts (
      id BIGINT PRIMARY KEY AUTO_INCREMENT,
      user_id BIGINT NULL,
      author_nickname_snapshot VARCHAR(255) NULL,
      author_role_snapshot ENUM('MEMBER','BUSINESS','ADMIN') NULL,
      author_member_type_snapshot ENUM('MEMBER','BUSINESS') NULL,
      board_type ENUM('FREE','ANON','REVIEW','STORY','PIECE','ATTENDANCE','QUESTION','EVENT','NEWS','PROMOTION') NOT NULL DEFAULT 'FREE',
      is_notice TINYINT(1) NOT NULL DEFAULT 0,
      notice_type ENUM('NOTICE','IMPORTANT') NULL,
      is_pinned TINYINT(1) NOT NULL DEFAULT 0,
      notice_target_boards VARCHAR(50) NULL,
      title VARCHAR(255) NOT NULL,
      content TEXT NOT NULL,
      image_urls LONGTEXT NULL,
      piece_closed_at TIMESTAMP NULL,
      is_hidden TINYINT(1) NOT NULL DEFAULT 0,
      is_deleted TINYINT(1) NOT NULL DEFAULT 0,
      deleted_at TIMESTAMP NULL,
      deleted_by BIGINT NULL,
      view_count BIGINT NOT NULL DEFAULT 0,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
  `);

  await ensureIndex(
    pool,
    'posts',
    'idx_posts_listing_all',
    'CREATE INDEX idx_posts_listing_all ON posts (is_deleted, is_notice, notice_type, is_pinned, created_at, id)'
  );

  await ensureIndex(
    pool,
    'posts',
    'idx_posts_listing_board',
    'CREATE INDEX idx_posts_listing_board ON posts (is_deleted, board_type, is_notice, created_at, id)'
  );

  const [viewCountColumn] = await pool.query(
    `SELECT 1
     FROM INFORMATION_SCHEMA.COLUMNS
     WHERE TABLE_SCHEMA = ?
       AND TABLE_NAME = 'posts'
       AND COLUMN_NAME = 'view_count'
     LIMIT 1`,
    [dbConfig.database]
  );

  if (!viewCountColumn.length) {
    await pool.query('ALTER TABLE posts ADD COLUMN view_count BIGINT NOT NULL DEFAULT 0');
  }

  const [postIsDeletedColumn] = await pool.query(
    `SELECT 1
     FROM INFORMATION_SCHEMA.COLUMNS
     WHERE TABLE_SCHEMA = ?
       AND TABLE_NAME = 'posts'
       AND COLUMN_NAME = 'is_deleted'
     LIMIT 1`,
    [dbConfig.database]
  );

  if (!postIsDeletedColumn.length) {
    await pool.query('ALTER TABLE posts ADD COLUMN is_deleted TINYINT(1) NOT NULL DEFAULT 0 AFTER content');
  }

  await ensureColumn(
    pool,
    'posts',
    'deleted_at',
    'ALTER TABLE posts ADD COLUMN deleted_at TIMESTAMP NULL AFTER is_deleted'
  );

  await ensureColumn(
    pool,
    'posts',
    'deleted_by',
    'ALTER TABLE posts ADD COLUMN deleted_by BIGINT NULL AFTER deleted_at'
  );

  const [postImageUrlsColumn] = await pool.query(
    `SELECT 1
     FROM INFORMATION_SCHEMA.COLUMNS
     WHERE TABLE_SCHEMA = ?
       AND TABLE_NAME = 'posts'
       AND COLUMN_NAME = 'image_urls'
     LIMIT 1`,
    [dbConfig.database]
  );

  if (!postImageUrlsColumn.length) {
    await pool.query('ALTER TABLE posts ADD COLUMN image_urls LONGTEXT NULL AFTER content');
  }

  await ensureColumn(
    pool,
    'posts',
    'piece_closed_at',
    'ALTER TABLE posts ADD COLUMN piece_closed_at TIMESTAMP NULL AFTER image_urls'
  );

  const [postIsHiddenColumn] = await pool.query(
    `SELECT 1
     FROM INFORMATION_SCHEMA.COLUMNS
     WHERE TABLE_SCHEMA = ?
       AND TABLE_NAME = 'posts'
       AND COLUMN_NAME = 'is_hidden'
     LIMIT 1`,
    [dbConfig.database]
  );

  if (!postIsHiddenColumn.length) {
    await pool.query('ALTER TABLE posts ADD COLUMN is_hidden TINYINT(1) NOT NULL DEFAULT 0 AFTER image_urls');
  }

  const [postCreatePointAwardedColumn] = await pool.query(
    `SELECT 1
     FROM INFORMATION_SCHEMA.COLUMNS
     WHERE TABLE_SCHEMA = ?
       AND TABLE_NAME = 'posts'
       AND COLUMN_NAME = 'create_point_awarded'
     LIMIT 1`,
    [dbConfig.database]
  );

  if (!postCreatePointAwardedColumn.length) {
    await pool.query('ALTER TABLE posts ADD COLUMN create_point_awarded TINYINT(1) NOT NULL DEFAULT 0 AFTER is_deleted');
  }

  const [postReviewBonusAwardedColumn] = await pool.query(
    `SELECT 1
     FROM INFORMATION_SCHEMA.COLUMNS
     WHERE TABLE_SCHEMA = ?
       AND TABLE_NAME = 'posts'
       AND COLUMN_NAME = 'review_bonus_point_awarded'
     LIMIT 1`,
    [dbConfig.database]
  );

  if (!postReviewBonusAwardedColumn.length) {
    await pool.query('ALTER TABLE posts ADD COLUMN review_bonus_point_awarded TINYINT(1) NOT NULL DEFAULT 0 AFTER create_point_awarded');
  }

  await ensureColumn(
    pool,
    'posts',
    'author_nickname_snapshot',
    'ALTER TABLE posts ADD COLUMN author_nickname_snapshot VARCHAR(255) NULL AFTER user_id'
  );
  await ensureColumn(
    pool,
    'posts',
    'author_role_snapshot',
    "ALTER TABLE posts ADD COLUMN author_role_snapshot ENUM('MEMBER','BUSINESS','ADMIN') NULL AFTER author_nickname_snapshot"
  );
  await ensureColumn(
    pool,
    'posts',
    'author_member_type_snapshot',
    "ALTER TABLE posts ADD COLUMN author_member_type_snapshot ENUM('MEMBER','BUSINESS') NULL AFTER author_role_snapshot"
  );

  await pool.query(`
    CREATE TABLE IF NOT EXISTS banner_ads (
      id BIGINT PRIMARY KEY AUTO_INCREMENT,
      title VARCHAR(255) NOT NULL,
      image_url VARCHAR(1000) NOT NULL,
      link_url VARCHAR(1000) NOT NULL,
      ad_type VARCHAR(30) NOT NULL DEFAULT 'LIVE',
      store_no INT NULL,
      display_order INT NOT NULL DEFAULT 0,
      is_active TINYINT(1) NOT NULL DEFAULT 1,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
  `);

  await pool.query(`
    CREATE TABLE IF NOT EXISTS business_ads (
      id BIGINT PRIMARY KEY AUTO_INCREMENT,
      owner_user_id BIGINT NOT NULL,
      business_name VARCHAR(255) NOT NULL DEFAULT '',
      manager_name VARCHAR(100) NOT NULL DEFAULT '',
      manager_contact VARCHAR(30) NOT NULL DEFAULT '',
      title VARCHAR(255) NOT NULL,
      image_url VARCHAR(1000) NOT NULL,
      link_url VARCHAR(1000) NOT NULL,
      region VARCHAR(50) NOT NULL DEFAULT '',
      district VARCHAR(50) NOT NULL DEFAULT '',
      category VARCHAR(50) NOT NULL DEFAULT '',
      open_hour VARCHAR(20) NOT NULL DEFAULT '',
      close_hour VARCHAR(20) NOT NULL DEFAULT '',
      kakao_talk_id VARCHAR(100) NOT NULL DEFAULT '',
      telegram_id VARCHAR(100) NOT NULL DEFAULT '',
      piece_chat_notice VARCHAR(500) NOT NULL DEFAULT '',
      show_business_address_map TINYINT(1) NOT NULL DEFAULT 0,
      use_visit_verification TINYINT(1) NOT NULL DEFAULT 0,
      use_stamp_event TINYINT(1) NOT NULL DEFAULT 0,
      stamp_event_description VARCHAR(255) NOT NULL DEFAULT '',
      stamp_event_count INT NOT NULL DEFAULT 0,
      description TEXT NULL,
      plan_type VARCHAR(20) NOT NULL DEFAULT 'NORMAL',
      view_count BIGINT NOT NULL DEFAULT 0,
      registration_status ENUM('UNREGISTERED','DRAFT','REGISTERED') NOT NULL DEFAULT 'UNREGISTERED',
      activated_at DATETIME NULL,
      activated_until DATETIME NULL,
      piece_activated_at DATETIME NULL,
      piece_activated_until DATETIME NULL,
      piece_is_active TINYINT(1) NOT NULL DEFAULT 0,
      daily_jump_remaining INT NOT NULL DEFAULT 0,
      jump_reset_date DATE NULL,
      jumped_at DATETIME NULL,
      display_order INT NOT NULL DEFAULT 0,
      is_active TINYINT(1) NOT NULL DEFAULT 1,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      INDEX idx_business_ads_owner (owner_user_id),
      CONSTRAINT fk_business_ads_owner FOREIGN KEY (owner_user_id) REFERENCES users(id) ON DELETE CASCADE
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
  `);

  const businessAdsColumnMigrations = [
    { name: 'business_name', sql: "ALTER TABLE business_ads ADD COLUMN business_name VARCHAR(255) NOT NULL DEFAULT '' AFTER owner_user_id" },
    { name: 'manager_name', sql: "ALTER TABLE business_ads ADD COLUMN manager_name VARCHAR(100) NOT NULL DEFAULT '' AFTER business_name" },
    { name: 'manager_contact', sql: "ALTER TABLE business_ads ADD COLUMN manager_contact VARCHAR(30) NOT NULL DEFAULT '' AFTER manager_name" },
    { name: 'region', sql: "ALTER TABLE business_ads ADD COLUMN region VARCHAR(50) NOT NULL DEFAULT '' AFTER link_url" },
    { name: 'district', sql: "ALTER TABLE business_ads ADD COLUMN district VARCHAR(50) NOT NULL DEFAULT '' AFTER region" },
    { name: 'category', sql: "ALTER TABLE business_ads ADD COLUMN category VARCHAR(50) NOT NULL DEFAULT '' AFTER district" },
    { name: 'open_hour', sql: "ALTER TABLE business_ads ADD COLUMN open_hour VARCHAR(20) NOT NULL DEFAULT '' AFTER category" },
    { name: 'close_hour', sql: "ALTER TABLE business_ads ADD COLUMN close_hour VARCHAR(20) NOT NULL DEFAULT '' AFTER open_hour" },
    { name: 'kakao_talk_id', sql: "ALTER TABLE business_ads ADD COLUMN kakao_talk_id VARCHAR(100) NOT NULL DEFAULT '' AFTER close_hour" },
    { name: 'telegram_id', sql: "ALTER TABLE business_ads ADD COLUMN telegram_id VARCHAR(100) NOT NULL DEFAULT '' AFTER kakao_talk_id" },
    { name: 'piece_chat_notice', sql: "ALTER TABLE business_ads ADD COLUMN piece_chat_notice VARCHAR(500) NOT NULL DEFAULT '' AFTER telegram_id" },
    { name: 'show_business_address_map', sql: 'ALTER TABLE business_ads ADD COLUMN show_business_address_map TINYINT(1) NOT NULL DEFAULT 0 AFTER piece_chat_notice' },
    { name: 'use_visit_verification', sql: 'ALTER TABLE business_ads ADD COLUMN use_visit_verification TINYINT(1) NOT NULL DEFAULT 0 AFTER show_business_address_map' },
    { name: 'use_stamp_event', sql: 'ALTER TABLE business_ads ADD COLUMN use_stamp_event TINYINT(1) NOT NULL DEFAULT 0 AFTER use_visit_verification' },
    { name: 'stamp_event_description', sql: "ALTER TABLE business_ads ADD COLUMN stamp_event_description VARCHAR(255) NOT NULL DEFAULT '' AFTER use_stamp_event" },
    { name: 'stamp_event_count', sql: 'ALTER TABLE business_ads ADD COLUMN stamp_event_count INT NOT NULL DEFAULT 0 AFTER stamp_event_description' },
    { name: 'description', sql: 'ALTER TABLE business_ads ADD COLUMN description TEXT NULL AFTER stamp_event_count' },
    { name: 'plan_type', sql: "ALTER TABLE business_ads ADD COLUMN plan_type VARCHAR(20) NOT NULL DEFAULT 'NORMAL' AFTER description" },
    { name: 'view_count', sql: "ALTER TABLE business_ads ADD COLUMN view_count BIGINT NOT NULL DEFAULT 0 AFTER plan_type" },
    { name: 'registration_status', sql: "ALTER TABLE business_ads ADD COLUMN registration_status ENUM('UNREGISTERED','DRAFT','REGISTERED') NOT NULL DEFAULT 'UNREGISTERED' AFTER view_count" },
    { name: 'activated_at', sql: 'ALTER TABLE business_ads ADD COLUMN activated_at DATETIME NULL AFTER registration_status' },
    { name: 'activated_until', sql: 'ALTER TABLE business_ads ADD COLUMN activated_until DATETIME NULL AFTER activated_at' },
    { name: 'piece_activated_at', sql: 'ALTER TABLE business_ads ADD COLUMN piece_activated_at DATETIME NULL AFTER activated_until' },
    { name: 'piece_activated_until', sql: 'ALTER TABLE business_ads ADD COLUMN piece_activated_until DATETIME NULL AFTER piece_activated_at' },
    { name: 'piece_is_active', sql: 'ALTER TABLE business_ads ADD COLUMN piece_is_active TINYINT(1) NOT NULL DEFAULT 0 AFTER piece_activated_until' },
    { name: 'daily_jump_remaining', sql: 'ALTER TABLE business_ads ADD COLUMN daily_jump_remaining INT NOT NULL DEFAULT 0 AFTER piece_is_active' },
    { name: 'jump_reset_date', sql: 'ALTER TABLE business_ads ADD COLUMN jump_reset_date DATE NULL AFTER daily_jump_remaining' },
    { name: 'jumped_at', sql: 'ALTER TABLE business_ads ADD COLUMN jumped_at DATETIME NULL AFTER jump_reset_date' },
    { name: 'display_order', sql: 'ALTER TABLE business_ads ADD COLUMN display_order INT NOT NULL DEFAULT 0 AFTER jumped_at' },
    { name: 'is_active', sql: 'ALTER TABLE business_ads ADD COLUMN is_active TINYINT(1) NOT NULL DEFAULT 1 AFTER display_order' },
    { name: 'jump_schedule_times', sql: 'ALTER TABLE business_ads ADD COLUMN jump_schedule_times TEXT NULL AFTER is_active' },
    { name: 'jump_schedule_last_executed_at', sql: 'ALTER TABLE business_ads ADD COLUMN jump_schedule_last_executed_at DATETIME NULL AFTER jump_schedule_times' }
  ];

  for (const migration of businessAdsColumnMigrations) {
    const [columnRows] = await pool.query(
      `SELECT 1
       FROM INFORMATION_SCHEMA.COLUMNS
       WHERE TABLE_SCHEMA = ?
         AND TABLE_NAME = 'business_ads'
         AND COLUMN_NAME = ?
       LIMIT 1`,
      [dbConfig.database, migration.name]
    );

    if (!columnRows.length) {
      await pool.query(migration.sql);
    }
  }



  const [businessProfileRegistrationStatusColumn] = await pool.query(
    `SELECT 1
     FROM INFORMATION_SCHEMA.COLUMNS
     WHERE TABLE_SCHEMA = ?
       AND TABLE_NAME = 'business_profiles'
       AND COLUMN_NAME = 'registration_status'
     LIMIT 1`,
    [dbConfig.database]
  );

  if (!businessProfileRegistrationStatusColumn.length) {
    await pool.query("ALTER TABLE business_profiles ADD COLUMN registration_status ENUM('UNREGISTERED','DRAFT','REGISTERED') NOT NULL DEFAULT 'UNREGISTERED' AFTER approval_status");
  }

  const [businessProfileRejectionReasonColumn] = await pool.query(
    `SELECT 1
     FROM INFORMATION_SCHEMA.COLUMNS
     WHERE TABLE_SCHEMA = ?
       AND TABLE_NAME = 'business_profiles'
       AND COLUMN_NAME = 'rejection_reason'
     LIMIT 1`,
    [dbConfig.database]
  );

  if (!businessProfileRejectionReasonColumn.length) {
    await pool.query('ALTER TABLE business_profiles ADD COLUMN rejection_reason VARCHAR(500) NULL AFTER approval_status');
  }

  await ensureColumn(
    pool,
    'business_profiles',
    'last_approved_business_info',
    'ALTER TABLE business_profiles ADD COLUMN last_approved_business_info JSON NULL AFTER business_info'
  );

  await ensureColumn(
    pool,
    'business_profiles',
    'approved_at',
    'ALTER TABLE business_profiles ADD COLUMN approved_at DATETIME NULL AFTER last_approved_business_info'
  );

  await ensureIndex(
    pool,
    'business_profiles',
    'idx_business_profiles_review_queue',
    'CREATE INDEX idx_business_profiles_review_queue ON business_profiles (registration_status, approval_status, updated_at, user_id)'
  );

  await ensureIndex(
    pool,
    'business_profiles',
    'idx_business_profiles_registered_updated',
    'CREATE INDEX idx_business_profiles_registered_updated ON business_profiles (registration_status, updated_at, user_id)'
  );

  const [adsAdTypeColumn] = await pool.query(
    `SELECT 1
     FROM INFORMATION_SCHEMA.COLUMNS
     WHERE TABLE_SCHEMA = ?
       AND TABLE_NAME = 'banner_ads'
       AND COLUMN_NAME = 'ad_type'
     LIMIT 1`,
    [dbConfig.database]
  );

  if (!adsAdTypeColumn.length) {
    await pool.query("ALTER TABLE banner_ads ADD COLUMN ad_type VARCHAR(30) NOT NULL DEFAULT 'LIVE' AFTER link_url");
  }

  const [adsStoreNoColumn] = await pool.query(
    `SELECT 1
     FROM INFORMATION_SCHEMA.COLUMNS
     WHERE TABLE_SCHEMA = ?
       AND TABLE_NAME = 'banner_ads'
       AND COLUMN_NAME = 'store_no'
     LIMIT 1`,
    [dbConfig.database]
  );

  if (!adsStoreNoColumn.length) {
    await pool.query('ALTER TABLE banner_ads ADD COLUMN store_no INT NULL AFTER ad_type');
  }

  const [bannerAdsViewCountColumn] = await pool.query(
    `SELECT 1
     FROM INFORMATION_SCHEMA.COLUMNS
     WHERE TABLE_SCHEMA = ?
       AND TABLE_NAME = 'banner_ads'
       AND COLUMN_NAME = 'view_count'
     LIMIT 1`,
    [dbConfig.database]
  );

  if (bannerAdsViewCountColumn.length) {
    await pool.query('ALTER TABLE banner_ads DROP COLUMN view_count');
  }

  const [boardTypeColumn] = await pool.query(
    `SELECT 1
     FROM INFORMATION_SCHEMA.COLUMNS
     WHERE TABLE_SCHEMA = ?
       AND TABLE_NAME = 'posts'
       AND COLUMN_NAME = 'board_type'
     LIMIT 1`,
    [dbConfig.database]
  );

  if (!boardTypeColumn.length) {
    await pool.query("ALTER TABLE posts ADD COLUMN board_type VARCHAR(20) NOT NULL DEFAULT 'FREE' AFTER user_id");
  }

  await pool.query("UPDATE posts SET board_type = 'FREE' WHERE board_type IS NULL OR TRIM(board_type) = ''");
  await pool.query("ALTER TABLE posts MODIFY COLUMN board_type VARCHAR(20) NOT NULL DEFAULT 'FREE'");

  const [isNoticeColumn] = await pool.query(
    `SELECT 1
     FROM INFORMATION_SCHEMA.COLUMNS
     WHERE TABLE_SCHEMA = ?
       AND TABLE_NAME = 'posts'
       AND COLUMN_NAME = 'is_notice'
     LIMIT 1`,
    [dbConfig.database]
  );

  if (!isNoticeColumn.length) {
    await pool.query('ALTER TABLE posts ADD COLUMN is_notice TINYINT(1) NOT NULL DEFAULT 0 AFTER board_type');
  }

  const [noticeTargetColumn] = await pool.query(
    `SELECT 1
     FROM INFORMATION_SCHEMA.COLUMNS
     WHERE TABLE_SCHEMA = ?
       AND TABLE_NAME = 'posts'
       AND COLUMN_NAME = 'notice_target_boards'
     LIMIT 1`,
    [dbConfig.database]
  );

  if (!noticeTargetColumn.length) {
    await pool.query('ALTER TABLE posts ADD COLUMN notice_target_boards VARCHAR(50) NULL AFTER is_notice');
  }

  const [noticeTypeColumn] = await pool.query(
    `SELECT 1
     FROM INFORMATION_SCHEMA.COLUMNS
     WHERE TABLE_SCHEMA = ?
       AND TABLE_NAME = 'posts'
       AND COLUMN_NAME = 'notice_type'
     LIMIT 1`,
    [dbConfig.database]
  );

  if (!noticeTypeColumn.length) {
    await pool.query("ALTER TABLE posts ADD COLUMN notice_type ENUM('NOTICE','IMPORTANT') NULL AFTER is_notice");
  }

  const [isPinnedColumn] = await pool.query(
    `SELECT 1
     FROM INFORMATION_SCHEMA.COLUMNS
     WHERE TABLE_SCHEMA = ?
       AND TABLE_NAME = 'posts'
       AND COLUMN_NAME = 'is_pinned'
     LIMIT 1`,
    [dbConfig.database]
  );

  if (!isPinnedColumn.length) {
    await pool.query('ALTER TABLE posts ADD COLUMN is_pinned TINYINT(1) NOT NULL DEFAULT 0 AFTER notice_type');
  }

  await pool.query(`
    CREATE TABLE IF NOT EXISTS comments (
      id BIGINT PRIMARY KEY AUTO_INCREMENT,
      post_id BIGINT NOT NULL,
      user_id BIGINT NOT NULL,
      author_nickname_snapshot VARCHAR(255) NULL,
      author_role_snapshot ENUM('MEMBER','BUSINESS','ADMIN') NULL,
      author_member_type_snapshot ENUM('MEMBER','BUSINESS') NULL,
      parent_id BIGINT NULL,
      is_secret TINYINT(1) NOT NULL DEFAULT 0,
      is_hidden TINYINT(1) NOT NULL DEFAULT 0,
      is_deleted TINYINT(1) NOT NULL DEFAULT 0,
      content TEXT NOT NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (post_id) REFERENCES posts(id) ON DELETE CASCADE,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY (parent_id) REFERENCES comments(id) ON DELETE CASCADE
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
  `);

  await ensureIndex(
    pool,
    'comments',
    'idx_comments_post_deleted_created',
    'CREATE INDEX idx_comments_post_deleted_created ON comments (post_id, is_deleted, created_at)'
  );

  const [parentIdColumn] = await pool.query(
    `SELECT 1
     FROM INFORMATION_SCHEMA.COLUMNS
     WHERE TABLE_SCHEMA = ?
       AND TABLE_NAME = 'comments'
       AND COLUMN_NAME = 'parent_id'
     LIMIT 1`,
    [dbConfig.database]
  );

  if (!parentIdColumn.length) {
    await pool.query('ALTER TABLE comments ADD COLUMN parent_id BIGINT NULL AFTER user_id');
    await pool.query('ALTER TABLE comments ADD CONSTRAINT fk_comments_parent FOREIGN KEY (parent_id) REFERENCES comments(id) ON DELETE CASCADE');
  }

  const [isSecretColumn] = await pool.query(
    `SELECT 1
     FROM INFORMATION_SCHEMA.COLUMNS
     WHERE TABLE_SCHEMA = ?
       AND TABLE_NAME = 'comments'
       AND COLUMN_NAME = 'is_secret'
     LIMIT 1`,
    [dbConfig.database]
  );

  if (!isSecretColumn.length) {
    await pool.query('ALTER TABLE comments ADD COLUMN is_secret TINYINT(1) NOT NULL DEFAULT 0 AFTER parent_id');
  }

  const [isHiddenColumn] = await pool.query(
    `SELECT 1
     FROM INFORMATION_SCHEMA.COLUMNS
     WHERE TABLE_SCHEMA = ?
       AND TABLE_NAME = 'comments'
       AND COLUMN_NAME = 'is_hidden'
     LIMIT 1`,
    [dbConfig.database]
  );

  if (!isHiddenColumn.length) {
    await pool.query('ALTER TABLE comments ADD COLUMN is_hidden TINYINT(1) NOT NULL DEFAULT 0 AFTER is_secret');
  }

  const [isDeletedColumn] = await pool.query(
    `SELECT 1
     FROM INFORMATION_SCHEMA.COLUMNS
     WHERE TABLE_SCHEMA = ?
       AND TABLE_NAME = 'comments'
       AND COLUMN_NAME = 'is_deleted'
     LIMIT 1`,
    [dbConfig.database]
  );

  if (!isDeletedColumn.length) {
    await pool.query('ALTER TABLE comments ADD COLUMN is_deleted TINYINT(1) NOT NULL DEFAULT 0 AFTER is_secret');
  }

  const [commentPointAwardedColumn] = await pool.query(
    `SELECT 1
     FROM INFORMATION_SCHEMA.COLUMNS
     WHERE TABLE_SCHEMA = ?
       AND TABLE_NAME = 'comments'
       AND COLUMN_NAME = 'point_awarded'
     LIMIT 1`,
    [dbConfig.database]
  );

  if (!commentPointAwardedColumn.length) {
    await pool.query('ALTER TABLE comments ADD COLUMN point_awarded TINYINT(1) NOT NULL DEFAULT 0 AFTER is_deleted');
  }

  await ensureColumn(
    pool,
    'comments',
    'author_nickname_snapshot',
    'ALTER TABLE comments ADD COLUMN author_nickname_snapshot VARCHAR(255) NULL AFTER user_id'
  );
  await ensureColumn(
    pool,
    'comments',
    'author_role_snapshot',
    "ALTER TABLE comments ADD COLUMN author_role_snapshot ENUM('MEMBER','BUSINESS','ADMIN') NULL AFTER author_nickname_snapshot"
  );
  await ensureColumn(
    pool,
    'comments',
    'author_member_type_snapshot',
    "ALTER TABLE comments ADD COLUMN author_member_type_snapshot ENUM('MEMBER','BUSINESS') NULL AFTER author_role_snapshot"
  );

  await pool.query(`
    CREATE TABLE IF NOT EXISTS post_likes (
      post_id BIGINT NOT NULL,
      user_id BIGINT NOT NULL,
      liker_point_awarded TINYINT(1) NOT NULL DEFAULT 0,
      author_point_awarded TINYINT(1) NOT NULL DEFAULT 0,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      PRIMARY KEY (post_id, user_id),
      FOREIGN KEY (post_id) REFERENCES posts(id) ON DELETE CASCADE,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
  `);


  await pool.query(`
    CREATE TABLE IF NOT EXISTS piece_participants (
      post_id BIGINT NOT NULL,
      user_id BIGINT NOT NULL,
      attended_at TIMESTAMP NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      PRIMARY KEY (post_id, user_id),
      FOREIGN KEY (post_id) REFERENCES posts(id) ON DELETE CASCADE,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
  `);

  const pieceParticipantColumns = [
    { name: 'attendance_status', sql: "ALTER TABLE piece_participants ADD COLUMN attendance_status ENUM('PRESENT','ABSENT') NULL AFTER attended_at" },
    { name: 'removed_at', sql: 'ALTER TABLE piece_participants ADD COLUMN removed_at TIMESTAMP NULL AFTER attendance_status' },
    { name: 'expelled_at', sql: 'ALTER TABLE piece_participants ADD COLUMN expelled_at TIMESTAMP NULL AFTER removed_at' }
  ];
  for (const column of pieceParticipantColumns) {
    const [rows] = await pool.query(
      `SELECT 1 FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA = ? AND TABLE_NAME = 'piece_participants' AND COLUMN_NAME = ? LIMIT 1`,
      [dbConfig.database, column.name]
    );
    if (!rows.length) await pool.query(column.sql);
  }

  await pool.query(`
    CREATE TABLE IF NOT EXISTS piece_chat_messages (
      id BIGINT NOT NULL AUTO_INCREMENT,
      post_id BIGINT NOT NULL,
      user_id BIGINT NOT NULL,
      content VARCHAR(1000) NOT NULL,
      message_type ENUM('CHAT','SYSTEM') NOT NULL DEFAULT 'CHAT',
      is_hidden TINYINT(1) NOT NULL DEFAULT 0,
      hidden_by BIGINT NULL,
      hidden_at TIMESTAMP NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      PRIMARY KEY (id),
      INDEX idx_piece_chat_post_created (post_id, created_at),
      FOREIGN KEY (post_id) REFERENCES posts(id) ON DELETE CASCADE,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
  `);

  await ensureColumn(
    pool,
    'piece_chat_messages',
    'message_type',
    "ALTER TABLE piece_chat_messages ADD COLUMN message_type ENUM('CHAT','SYSTEM') NOT NULL DEFAULT 'CHAT' AFTER content"
  );
  await ensureColumn(pool, 'piece_chat_messages', 'is_hidden', 'ALTER TABLE piece_chat_messages ADD COLUMN is_hidden TINYINT(1) NOT NULL DEFAULT 0 AFTER message_type');
  await ensureColumn(pool, 'piece_chat_messages', 'hidden_by', 'ALTER TABLE piece_chat_messages ADD COLUMN hidden_by BIGINT NULL AFTER is_hidden');
  await ensureColumn(pool, 'piece_chat_messages', 'hidden_at', 'ALTER TABLE piece_chat_messages ADD COLUMN hidden_at TIMESTAMP NULL AFTER hidden_by');

  await pool.query(`
    CREATE TABLE IF NOT EXISTS piece_chat_reads (
      post_id BIGINT NOT NULL,
      user_id BIGINT NOT NULL,
      last_read_message_id BIGINT NOT NULL DEFAULT 0,
      read_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      PRIMARY KEY (post_id, user_id),
      INDEX idx_piece_chat_reads_message (post_id, last_read_message_id),
      FOREIGN KEY (post_id) REFERENCES posts(id) ON DELETE CASCADE,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
  `);

  const [likerPointAwardedColumn] = await pool.query(
    `SELECT 1
     FROM INFORMATION_SCHEMA.COLUMNS
     WHERE TABLE_SCHEMA = ?
       AND TABLE_NAME = 'post_likes'
       AND COLUMN_NAME = 'liker_point_awarded'
     LIMIT 1`,
    [dbConfig.database]
  );

  if (!likerPointAwardedColumn.length) {
    await pool.query('ALTER TABLE post_likes ADD COLUMN liker_point_awarded TINYINT(1) NOT NULL DEFAULT 0 AFTER user_id');
  }

  const [authorPointAwardedColumn] = await pool.query(
    `SELECT 1
     FROM INFORMATION_SCHEMA.COLUMNS
     WHERE TABLE_SCHEMA = ?
       AND TABLE_NAME = 'post_likes'
       AND COLUMN_NAME = 'author_point_awarded'
     LIMIT 1`,
    [dbConfig.database]
  );

  if (!authorPointAwardedColumn.length) {
    await pool.query('ALTER TABLE post_likes ADD COLUMN author_point_awarded TINYINT(1) NOT NULL DEFAULT 0 AFTER liker_point_awarded');
  }

  await pool.query(`
    CREATE TABLE IF NOT EXISTS point_histories (
      id BIGINT PRIMARY KEY AUTO_INCREMENT,
      user_id BIGINT NOT NULL,
      action_type ENUM('REGISTER','LOGIN_DAILY','CREATE_POST','CREATE_REVIEW_BONUS','CREATE_COMMENT','LIKE_POST','RECEIVE_POST_LIKE','REVOKE_CREATE_POST','REVOKE_CREATE_REVIEW_BONUS','REVOKE_CREATE_COMMENT','REVOKE_LIKE_POST','REVOKE_RECEIVE_POST_LIKE','ADMIN_ADJUST_ADD','ADMIN_ADJUST_DEDUCT') NOT NULL,
      points INT NOT NULL,
      reason VARCHAR(255) NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      INDEX idx_point_histories_user_action_created_at (user_id, action_type, created_at),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
  `);

  await pool.query(`
    ALTER TABLE point_histories
    MODIFY COLUMN action_type ENUM('REGISTER','LOGIN_DAILY','CREATE_POST','CREATE_REVIEW_BONUS','CREATE_COMMENT','LIKE_POST','RECEIVE_POST_LIKE','REVOKE_CREATE_POST','REVOKE_CREATE_REVIEW_BONUS','REVOKE_CREATE_COMMENT','REVOKE_LIKE_POST','REVOKE_RECEIVE_POST_LIKE','ADMIN_ADJUST_ADD','ADMIN_ADJUST_DEDUCT') NOT NULL
  `);

  const [pointHistoryReasonColumn] = await pool.query(
    `SELECT 1
     FROM INFORMATION_SCHEMA.COLUMNS
     WHERE TABLE_SCHEMA = ?
       AND TABLE_NAME = 'point_histories'
       AND COLUMN_NAME = 'reason'
     LIMIT 1`,
    [dbConfig.database]
  );

  if (!pointHistoryReasonColumn.length) {
    await pool.query('ALTER TABLE point_histories ADD COLUMN reason VARCHAR(255) NULL AFTER points');
  }

  await pool.query(`
    CREATE TABLE IF NOT EXISTS stamp_histories (
      id BIGINT PRIMARY KEY AUTO_INCREMENT,
      user_id BIGINT NOT NULL,
      stamp_type ENUM('MEMBER','BUSINESS') NOT NULL DEFAULT 'MEMBER',
      action_type ENUM('STAMP_PURCHASE','STAMP_PURCHASE_CANCEL','STAMP_REFUND','STAMP_REFUND_RESTORE','VISIT_VERIFICATION','SERVICE_BOTTLE_USE','BUSINESS_AD_BASIC','BUSINESS_AD_PLUS','BUSINESS_AD_PREMIUM','BUSINESS_AD_PIECE','BANNER_AD_BID','BANNER_AD_REFUND','ADMIN_ADJUST_ADD','ADMIN_ADJUST_DEDUCT','EXPIRED') NOT NULL,
      amount INT NOT NULL,
      reason VARCHAR(255) NULL,
      source_label VARCHAR(255) NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      INDEX idx_stamp_histories_user_type_created_at (user_id, stamp_type, created_at),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
  `);

  await pool.query(`
    CREATE TABLE IF NOT EXISTS stamp_payment_orders (
      id BIGINT PRIMARY KEY AUTO_INCREMENT,
      order_id VARCHAR(64) NOT NULL UNIQUE,
      user_id BIGINT NOT NULL,
      plan_code VARCHAR(20) NOT NULL,
      stamp_type ENUM('MEMBER','BUSINESS') NOT NULL DEFAULT 'MEMBER',
      amount INT NOT NULL,
      payment_key VARCHAR(200) NULL UNIQUE,
      status ENUM('READY','WAITING','PAID','FAILED','CANCELED','CANCELING','REFUND_REQUESTED','REFUNDED') NOT NULL DEFAULT 'READY',
      failure_code VARCHAR(100) NULL,
      failure_message VARCHAR(500) NULL,
      approved_at DATETIME NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      INDEX idx_stamp_payment_orders_user_created (user_id, created_at),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
  `);

  await pool.query(`
    ALTER TABLE stamp_payment_orders
    MODIFY COLUMN status ENUM('READY','WAITING','PAID','FAILED','CANCELED','CANCELING','REFUND_REQUESTED','REFUNDED') NOT NULL DEFAULT 'READY'
  `);

  await ensureColumn(pool, 'stamp_payment_orders', 'pay_type', 'ALTER TABLE stamp_payment_orders ADD COLUMN pay_type SMALLINT NULL AFTER payment_key');
  await ensureColumn(pool, 'stamp_payment_orders', 'vbank_name', 'ALTER TABLE stamp_payment_orders ADD COLUMN vbank_name VARCHAR(50) NULL AFTER pay_type');
  await ensureColumn(pool, 'stamp_payment_orders', 'vbank_account', 'ALTER TABLE stamp_payment_orders ADD COLUMN vbank_account VARCHAR(50) NULL AFTER vbank_name');
  await ensureColumn(pool, 'stamp_payment_orders', 'vbank_holder', 'ALTER TABLE stamp_payment_orders ADD COLUMN vbank_holder VARCHAR(100) NULL AFTER vbank_account');
  await ensureColumn(pool, 'stamp_payment_orders', 'vbank_expires_at', 'ALTER TABLE stamp_payment_orders ADD COLUMN vbank_expires_at TIMESTAMP NULL AFTER vbank_holder');
  // 주문할 때 안내한 환불 공제액. 공제 정책 이전에 만든 주문은 0원으로 남는다.
  await ensureColumn(pool, 'stamp_payment_orders', 'refund_fee', 'ALTER TABLE stamp_payment_orders ADD COLUMN refund_fee INT NOT NULL DEFAULT 0 AFTER amount');
  // 입금 기한이 없던 때 발급된 대기 주문에도 지금부터 3일의 기한을 준다.
  await pool.query(`
    UPDATE stamp_payment_orders
       SET vbank_expires_at = DATE_ADD(NOW(), INTERVAL 3 DAY)
     WHERE status = 'WAITING' AND vbank_expires_at IS NULL
  `);

  await pool.query(`
    CREATE TABLE IF NOT EXISTS stamp_refund_requests (
      id BIGINT PRIMARY KEY AUTO_INCREMENT,
      order_id VARCHAR(64) NOT NULL,
      user_id BIGINT NOT NULL,
      reason VARCHAR(500) NOT NULL,
      bank_name VARCHAR(30) NULL,
      account_number_encrypted VARCHAR(255) NULL,
      account_number_last4 CHAR(4) NULL,
      account_holder VARCHAR(50) NULL,
      stamp_count INT NOT NULL,
      refund_amount INT NOT NULL,
      status ENUM('REQUESTED','COMPLETED','REJECTED') NOT NULL DEFAULT 'REQUESTED',
      admin_note VARCHAR(500) NULL,
      processed_by BIGINT NULL,
      processed_at DATETIME NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      INDEX idx_stamp_refund_requests_order (order_id),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
  `);
  await ensureColumn(pool, 'stamp_refund_requests', 'fee_amount', 'ALTER TABLE stamp_refund_requests ADD COLUMN fee_amount INT NOT NULL DEFAULT 0 AFTER refund_amount');

  await pool.query(`
    ALTER TABLE stamp_histories
    MODIFY COLUMN action_type ENUM('STAMP_PURCHASE','STAMP_PURCHASE_CANCEL','STAMP_REFUND','STAMP_REFUND_RESTORE','VISIT_VERIFICATION','SERVICE_BOTTLE_USE','BUSINESS_AD_BASIC','BUSINESS_AD_PLUS','BUSINESS_AD_PREMIUM','BUSINESS_AD_PIECE','BANNER_AD_BID','BANNER_AD_REFUND','ADMIN_ADJUST_ADD','ADMIN_ADJUST_DEDUCT','EXPIRED') NOT NULL
  `);

  await pool.query(`
    CREATE TABLE IF NOT EXISTS banner_ad_bids (
      id BIGINT PRIMARY KEY AUTO_INCREMENT,
      owner_user_id BIGINT NOT NULL,
      business_ad_id BIGINT NULL,
      placement ENUM('HOME','COMMUNITY','LIVE') NOT NULL,
      store_no INT NOT NULL DEFAULT 0,
      target_month VARCHAR(10) NOT NULL,
      bid_stamps INT NOT NULL,
      bid_updated_at DATETIME(3) NOT NULL,
      status ENUM('BIDDING','WON','LOST','CANCELED') NOT NULL DEFAULT 'BIDDING',
      final_rank INT NULL,
      is_hidden TINYINT(1) NOT NULL DEFAULT 0,
      hidden_reason VARCHAR(255) NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      UNIQUE KEY uk_banner_ad_bids_owner_slot_month (owner_user_id, placement, store_no, target_month),
      INDEX idx_banner_ad_bids_slot_month_status (placement, store_no, target_month, status),
      CONSTRAINT fk_banner_ad_bids_owner FOREIGN KEY (owner_user_id) REFERENCES users(id) ON DELETE CASCADE
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
  `);

  // 월 경매('YYYY-MM') → 주 경매('YYYY-MM-DD', 노출 주 월요일) 전환: 기간 키 길이 확장
  await pool.query('ALTER TABLE banner_ad_bids MODIFY COLUMN target_month VARCHAR(10) NOT NULL');

  // 배너광고 자동입찰: 위치(LIVE는 매장)별로 매주 입찰이 열리면 정해둔 스탬프로 자동 입찰
  await pool.query(`
    CREATE TABLE IF NOT EXISTS banner_ad_auto_bids (
      owner_user_id BIGINT NOT NULL,
      placement ENUM('HOME','COMMUNITY','LIVE') NOT NULL,
      store_no INT NOT NULL DEFAULT 0,
      bid_stamps INT NOT NULL,
      is_enabled TINYINT(1) NOT NULL DEFAULT 1,
      enabled_at DATETIME(3) NULL,
      last_applied_week VARCHAR(10) NULL,
      last_result VARCHAR(255) NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      PRIMARY KEY (owner_user_id, placement, store_no),
      INDEX idx_banner_ad_auto_bids_enabled (is_enabled, last_applied_week),
      CONSTRAINT fk_banner_ad_auto_bids_owner FOREIGN KEY (owner_user_id) REFERENCES users(id) ON DELETE CASCADE
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
  `);
  // 자동입찰을 (다시) 켠 시각: 같은 스탬프 자동입찰끼리는 먼저 켠 업체가 앞 순서
  await ensureColumn(pool, 'banner_ad_auto_bids', 'enabled_at', 'ALTER TABLE banner_ad_auto_bids ADD COLUMN enabled_at DATETIME(3) NULL AFTER is_enabled');

  // 관리자 노출 중지 (부적절한 배너를 순위는 유지한 채 숨김)
  await ensureColumn(pool, 'banner_ad_bids', 'is_hidden', 'ALTER TABLE banner_ad_bids ADD COLUMN is_hidden TINYINT(1) NOT NULL DEFAULT 0 AFTER final_rank');
  await ensureColumn(pool, 'banner_ad_bids', 'hidden_reason', 'ALTER TABLE banner_ad_bids ADD COLUMN hidden_reason VARCHAR(255) NULL AFTER is_hidden');

  await pool.query(`
    CREATE TABLE IF NOT EXISTS banner_ad_creatives (
      owner_user_id BIGINT NOT NULL,
      placement ENUM('HOME','COMMUNITY','LIVE') NOT NULL,
      title VARCHAR(100) NOT NULL DEFAULT '',
      image_url VARCHAR(1000) NOT NULL DEFAULT '',
      link_url VARCHAR(1000) NOT NULL DEFAULT '',
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      PRIMARY KEY (owner_user_id, placement),
      CONSTRAINT fk_banner_ad_creatives_owner FOREIGN KEY (owner_user_id) REFERENCES users(id) ON DELETE CASCADE
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
  `);

  await pool.query(`
    CREATE TABLE IF NOT EXISTS stamp_event_requests (
      id BIGINT PRIMARY KEY AUTO_INCREMENT,
      business_ad_id BIGINT NOT NULL,
      owner_user_id BIGINT NOT NULL,
      applicant_user_id BIGINT NOT NULL,
      request_type ENUM('VISIT_VERIFICATION','STAMP_USE') NOT NULL,
      status ENUM('PENDING','APPROVED','REJECTED') NOT NULL DEFAULT 'PENDING',
      stamp_amount INT NOT NULL DEFAULT 1,
      rejection_reason VARCHAR(500) NOT NULL DEFAULT '',
      reviewed_by BIGINT NULL,
      reviewed_at DATETIME NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      INDEX idx_stamp_event_requests_owner_status_created (owner_user_id, status, created_at),
      INDEX idx_stamp_event_requests_applicant_status (applicant_user_id, status),
      CONSTRAINT fk_stamp_event_requests_ad FOREIGN KEY (business_ad_id) REFERENCES business_ads(id) ON DELETE CASCADE,
      CONSTRAINT fk_stamp_event_requests_owner FOREIGN KEY (owner_user_id) REFERENCES users(id) ON DELETE CASCADE,
      CONSTRAINT fk_stamp_event_requests_applicant FOREIGN KEY (applicant_user_id) REFERENCES users(id) ON DELETE CASCADE,
      CONSTRAINT fk_stamp_event_requests_reviewer FOREIGN KEY (reviewed_by) REFERENCES users(id) ON DELETE SET NULL
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
  `);

  await ensureIndex(
    pool,
    'stamp_event_requests',
    'idx_stamp_event_requests_applicant_type_created',
    'CREATE INDEX idx_stamp_event_requests_applicant_type_created ON stamp_event_requests (applicant_user_id, request_type, created_at)'
  );

  await ensureIndex(
    pool,
    'stamp_event_requests',
    'idx_stamp_event_requests_applicant_type_status_reviewed',
    'CREATE INDEX idx_stamp_event_requests_applicant_type_status_reviewed ON stamp_event_requests (applicant_user_id, request_type, status, reviewed_at)'
  );

  await ensureIndex(
    pool,
    'stamp_event_requests',
    'idx_stamp_event_requests_applicant_ad_type_created',
    'CREATE INDEX idx_stamp_event_requests_applicant_ad_type_created ON stamp_event_requests (applicant_user_id, business_ad_id, request_type, created_at)'
  );

  await ensureIndex(
    pool,
    'stamp_event_requests',
    'idx_stamp_event_requests_applicant_ad_type_status_reviewed',
    'CREATE INDEX idx_stamp_event_requests_applicant_ad_type_status_reviewed ON stamp_event_requests (applicant_user_id, business_ad_id, request_type, status, reviewed_at)'
  );

  await pool.query(`
    CREATE TABLE IF NOT EXISTS support_articles (
      id BIGINT PRIMARY KEY AUTO_INCREMENT,
      category ENUM('NOTICE','FAQ') NOT NULL,
      board_type VARCHAR(20) NOT NULL DEFAULT 'SUPPORT_ONLY',
      notice_type ENUM('NOTICE','IMPORTANT') NULL,
      is_pinned TINYINT(1) NOT NULL DEFAULT 0,
      title VARCHAR(255) NOT NULL,
      content TEXT NOT NULL,
      view_count BIGINT NOT NULL DEFAULT 0,
      is_deleted TINYINT(1) NOT NULL DEFAULT 0,
      created_by BIGINT NULL,
      updated_by BIGINT NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE SET NULL,
      FOREIGN KEY (updated_by) REFERENCES users(id) ON DELETE SET NULL
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
  `);

  const [supportBoardTypeColumn] = await pool.query(
    `SELECT 1
     FROM INFORMATION_SCHEMA.COLUMNS
     WHERE TABLE_SCHEMA = ?
       AND TABLE_NAME = 'support_articles'
       AND COLUMN_NAME = 'board_type'
     LIMIT 1`,
    [dbConfig.database]
  );

  if (!supportBoardTypeColumn.length) {
    await pool.query("ALTER TABLE support_articles ADD COLUMN board_type VARCHAR(20) NOT NULL DEFAULT 'SUPPORT_ONLY' AFTER category");
  }

  const [supportNoticeTypeColumn] = await pool.query(
    `SELECT 1
     FROM INFORMATION_SCHEMA.COLUMNS
     WHERE TABLE_SCHEMA = ?
       AND TABLE_NAME = 'support_articles'
       AND COLUMN_NAME = 'notice_type'
     LIMIT 1`,
    [dbConfig.database]
  );

  if (!supportNoticeTypeColumn.length) {
    await pool.query("ALTER TABLE support_articles ADD COLUMN notice_type ENUM('NOTICE','IMPORTANT') NULL AFTER board_type");
  }

  const [supportIsPinnedColumn] = await pool.query(
    `SELECT 1
     FROM INFORMATION_SCHEMA.COLUMNS
     WHERE TABLE_SCHEMA = ?
       AND TABLE_NAME = 'support_articles'
       AND COLUMN_NAME = 'is_pinned'
     LIMIT 1`,
    [dbConfig.database]
  );

  if (!supportIsPinnedColumn.length) {
    await pool.query('ALTER TABLE support_articles ADD COLUMN is_pinned TINYINT(1) NOT NULL DEFAULT 0 AFTER notice_type');
  }

  const [supportViewCountColumn] = await pool.query(
    `SELECT 1
     FROM INFORMATION_SCHEMA.COLUMNS
     WHERE TABLE_SCHEMA = ?
       AND TABLE_NAME = 'support_articles'
       AND COLUMN_NAME = 'view_count'
     LIMIT 1`,
    [dbConfig.database]
  );

  if (!supportViewCountColumn.length) {
    await pool.query('ALTER TABLE support_articles ADD COLUMN view_count BIGINT NOT NULL DEFAULT 0 AFTER content');
  }

  await pool.query(`
    CREATE TABLE IF NOT EXISTS support_inquiries (
      id BIGINT PRIMARY KEY AUTO_INCREMENT,
      user_id BIGINT NOT NULL,
      inquiry_type VARCHAR(50) NOT NULL,
      target_type VARCHAR(20) NULL,
      target_id BIGINT NULL,
      title VARCHAR(255) NOT NULL,
      content TEXT NOT NULL,
      attachment_urls LONGTEXT NULL,
      status ENUM('PENDING','ANSWERED') NOT NULL DEFAULT 'PENDING',
      answer_content TEXT NULL,
      answered_by BIGINT NULL,
      answered_at DATETIME NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      INDEX idx_support_inquiries_user_created (user_id, created_at),
      INDEX idx_support_inquiries_status_created (status, created_at),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY (answered_by) REFERENCES users(id) ON DELETE SET NULL
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
  `);

  await pool.query(`
    CREATE TABLE IF NOT EXISTS community_edit_logs (
      id BIGINT PRIMARY KEY AUTO_INCREMENT,
      target_type ENUM('post','comment') NOT NULL,
      target_id BIGINT NOT NULL,
      editor_user_id BIGINT NULL,
      previous_title VARCHAR(255) NULL,
      previous_content TEXT NULL,
      next_title VARCHAR(255) NULL,
      next_content TEXT NULL,
      reported_at DATETIME NULL,
      retention_until DATETIME NOT NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      INDEX idx_community_edit_logs_target (target_type, target_id, created_at),
      INDEX idx_community_edit_logs_retention (retention_until),
      FOREIGN KEY (editor_user_id) REFERENCES users(id) ON DELETE SET NULL
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
  `);

  await pool.query(`
    CREATE TABLE IF NOT EXISTS user_notification_reads (
      id BIGINT PRIMARY KEY AUTO_INCREMENT,
      user_id BIGINT NOT NULL,
      notification_key VARCHAR(191) NOT NULL,
      read_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
      UNIQUE KEY uniq_user_notification_reads_user_key (user_id, notification_key),
      INDEX idx_user_notification_reads_user_read_at (user_id, read_at),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
  `);

  await pool.query(`
    CREATE TABLE IF NOT EXISTS comment_mentions (
      comment_id BIGINT NOT NULL,
      mentioned_user_id BIGINT NOT NULL,
      created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
      PRIMARY KEY (comment_id, mentioned_user_id),
      INDEX idx_comment_mentions_user_created (mentioned_user_id, created_at),
      FOREIGN KEY (comment_id) REFERENCES comments(id) ON DELETE CASCADE,
      FOREIGN KEY (mentioned_user_id) REFERENCES users(id) ON DELETE CASCADE
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
  `);

  await pool.query(`
    CREATE TABLE IF NOT EXISTS admin_user_messages (
      id BIGINT PRIMARY KEY AUTO_INCREMENT,
      recipient_user_id BIGINT NOT NULL,
      sender_admin_id BIGINT NULL,
      title VARCHAR(120) NOT NULL,
      content TEXT NOT NULL,
      read_at TIMESTAMP NULL,
      created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
      INDEX idx_admin_user_messages_recipient (recipient_user_id, read_at, created_at),
      FOREIGN KEY (recipient_user_id) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY (sender_admin_id) REFERENCES users(id) ON DELETE SET NULL
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
  `);

  await pool.query(`
    CREATE TABLE IF NOT EXISTS attendance_comments (
      id BIGINT PRIMARY KEY AUTO_INCREMENT,
      store_no BIGINT NOT NULL,
      worker_name VARCHAR(100) NOT NULL,
      user_id BIGINT NOT NULL,
      content VARCHAR(500) NOT NULL,
      is_deleted TINYINT(1) NOT NULL DEFAULT 0,
      created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
      INDEX idx_attendance_comments_worker (store_no, worker_name, is_deleted, created_at),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
  `);

  await pool.query(`
    CREATE TABLE IF NOT EXISTS attendance_comment_reports (
      id BIGINT PRIMARY KEY AUTO_INCREMENT,
      comment_id BIGINT NOT NULL,
      reporter_user_id BIGINT NOT NULL,
      created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
      UNIQUE KEY uniq_attendance_comment_report (comment_id, reporter_user_id),
      INDEX idx_attendance_comment_reports_created (created_at),
      FOREIGN KEY (comment_id) REFERENCES attendance_comments(id) ON DELETE CASCADE,
      FOREIGN KEY (reporter_user_id) REFERENCES users(id) ON DELETE CASCADE
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
  `);

  await ensureColumn(pool, 'attendance_comments', 'is_hidden',
    'ALTER TABLE attendance_comments ADD COLUMN is_hidden TINYINT(1) NOT NULL DEFAULT 0 AFTER is_deleted');
  await ensureColumn(pool, 'attendance_comments', 'hidden_by',
    'ALTER TABLE attendance_comments ADD COLUMN hidden_by BIGINT NULL AFTER is_hidden');
  await ensureColumn(pool, 'attendance_comments', 'hidden_at',
    'ALTER TABLE attendance_comments ADD COLUMN hidden_at TIMESTAMP NULL AFTER hidden_by');
  await ensureColumn(pool, 'attendance_comments', 'deleted_at',
    'ALTER TABLE attendance_comments ADD COLUMN deleted_at TIMESTAMP NULL AFTER is_deleted');
  await ensureColumn(pool, 'attendance_comment_reports', 'resolved_at',
    'ALTER TABLE attendance_comment_reports ADD COLUMN resolved_at TIMESTAMP NULL AFTER created_at');
  await ensureColumn(pool, 'attendance_comment_reports', 'resolved_by',
    'ALTER TABLE attendance_comment_reports ADD COLUMN resolved_by BIGINT NULL AFTER resolved_at');

  await pool.query(`
    CREATE TABLE IF NOT EXISTS user_post_reads (
      id BIGINT PRIMARY KEY AUTO_INCREMENT,
      user_id BIGINT NOT NULL,
      post_id BIGINT NOT NULL,
      read_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
      UNIQUE KEY uniq_user_post_reads_user_post (user_id, post_id),
      INDEX idx_user_post_reads_user_read_at (user_id, read_at),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY (post_id) REFERENCES posts(id) ON DELETE CASCADE
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
  `);

  await pool.query(`
    CREATE TABLE IF NOT EXISTS site_visit_logs (
      id BIGINT PRIMARY KEY AUTO_INCREMENT,
      visitor_key VARCHAR(100) NOT NULL,
      path VARCHAR(255) NOT NULL,
      visit_date DATE NOT NULL,
      page_views BIGINT NOT NULL DEFAULT 1,
      first_visited_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
      last_visited_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
      UNIQUE KEY uniq_site_visit_logs_visitor_date_path (visitor_key, visit_date, path),
      INDEX idx_site_visit_logs_visit_date (visit_date),
      INDEX idx_site_visit_logs_visitor (visitor_key)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
  `);

  const [supportAttachmentUrlsColumn] = await pool.query(
    `SELECT 1
     FROM INFORMATION_SCHEMA.COLUMNS
     WHERE TABLE_SCHEMA = ?
       AND TABLE_NAME = 'support_inquiries'
       AND COLUMN_NAME = 'attachment_urls'
     LIMIT 1`,
    [dbConfig.database]
  );

  if (!supportAttachmentUrlsColumn.length) {
    await pool.query('ALTER TABLE support_inquiries ADD COLUMN attachment_urls LONGTEXT NULL AFTER content');
  }

  await pool.query(`
    CREATE TABLE IF NOT EXISTS bamcheat_comments (
      id BIGINT PRIMARY KEY AUTO_INCREMENT,
      phone_number VARCHAR(20) NOT NULL,
      author_user_id BIGINT NOT NULL,
      region VARCHAR(50) NOT NULL DEFAULT '',
      district VARCHAR(50) NOT NULL DEFAULT '',
      comment TEXT NOT NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      INDEX idx_bamcheat_comments_phone_created (phone_number, created_at),
      CONSTRAINT fk_bamcheat_comments_author FOREIGN KEY (author_user_id) REFERENCES users(id) ON DELETE CASCADE
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
  `);

  await ensureColumn(
    pool,
    'bamcheat_comments',
    'region',
    "ALTER TABLE bamcheat_comments ADD COLUMN region VARCHAR(50) NOT NULL DEFAULT '' AFTER author_user_id"
  );
  await ensureColumn(
    pool,
    'bamcheat_comments',
    'district',
    "ALTER TABLE bamcheat_comments ADD COLUMN district VARCHAR(50) NOT NULL DEFAULT '' AFTER region"
  );

  await pool.query(`
    CREATE TABLE IF NOT EXISTS bamcheat_comment_recommendations (
      id BIGINT PRIMARY KEY AUTO_INCREMENT,
      comment_id BIGINT NOT NULL,
      user_id BIGINT NOT NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      UNIQUE KEY uq_bamcheat_comment_recommendation (comment_id, user_id),
      INDEX idx_bamcheat_comment_recommendations_user (user_id),
      CONSTRAINT fk_bamcheat_comment_recommendations_comment FOREIGN KEY (comment_id) REFERENCES bamcheat_comments(id) ON DELETE CASCADE,
      CONSTRAINT fk_bamcheat_comment_recommendations_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
  `);


  await pool.query(`
    CREATE TABLE IF NOT EXISTS wiki_term_questions (
      id BIGINT PRIMARY KEY AUTO_INCREMENT,
      user_id BIGINT NULL,
      author_nickname VARCHAR(255) NOT NULL DEFAULT '익명',
      term VARCHAR(80) NOT NULL,
      content VARCHAR(500) NOT NULL,
      status ENUM('PENDING','ADDED') NOT NULL DEFAULT 'PENDING',
      reviewed_by BIGINT NULL,
      reviewed_at DATETIME NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      INDEX idx_wiki_term_questions_status (status, created_at),
      CONSTRAINT fk_wiki_term_questions_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL,
      CONSTRAINT fk_wiki_term_questions_reviewer FOREIGN KEY (reviewed_by) REFERENCES users(id) ON DELETE SET NULL
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
  `);

  await dropIndexIfExists(pool, 'wiki_term_questions', 'idx_wiki_term_questions_status');
  await dropColumnIfExists(pool, 'wiki_term_questions', 'deleted_at');
  await dropColumnIfExists(pool, 'wiki_term_questions', 'is_deleted');
  await ensureIndex(
    pool,
    'wiki_term_questions',
    'idx_wiki_term_questions_status',
    'CREATE INDEX idx_wiki_term_questions_status ON wiki_term_questions (status, created_at)'
  );

  const [adminRows] = await pool.query('SELECT id, password FROM users WHERE login_id = ?', ['master']);
  if (!adminRows.length) {
    const adminPasswordHash = await hashPassword('admin1234');
    await pool.query(
      'INSERT INTO users (login_id, password, nickname, role, member_type) VALUES (?, ?, ?, ?, ?)',
      ['master', adminPasswordHash, '관리자', 'ADMIN', 'MEMBER']
    );
  } else if (!isHashedPassword(adminRows[0].password)) {
    const adminPasswordHash = await hashPassword(adminRows[0].password);
    await pool.query('UPDATE users SET password = ? WHERE id = ?', [adminPasswordHash, adminRows[0].id]);
  }
}

function getPool() {
  if (!pool) throw new Error('Database is not initialized');
  return pool;
}

async function getChatbotPool() {
  if (chatbotPool) return chatbotPool;

  if (!chatbotPoolPromise) {
    chatbotPoolPromise = resolveChatbotDbConfig()
      .then((config) => {
        chatbotPool = configureUtcPool(mysql.createPool(config));
        return chatbotPool;
      })
      .catch((error) => {
        chatbotPoolPromise = null;
        throw error;
      });
  }

  return chatbotPoolPromise;
}

module.exports = {
  dbConfig,
  chatbotDbConfig,
  useLocalDb,
  initDatabase,
  getPool,
  getChatbotPool
};

/**
 * 파일 역할: data URL 업로드 데이터를 S3에 저장하고 URL/메타데이터를 반환하는 유틸 파일.
 */
const crypto = require('crypto');
const path = require('path');
const { DeleteObjectCommand, PutObjectCommand } = require('@aws-sdk/client-s3');
const { awsRegion, buildS3ObjectUrl, getS3Client, isS3UploadEnabled, s3BucketName } = require('../config/s3');

const EXTENSION_BY_MIME = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/gif': 'gif',
  'image/webp': 'webp',
  'image/heic': 'heic',
  'image/heif': 'heif',
  'application/pdf': 'pdf'
};

function getExtensionFromMime(mimeType) {
  return EXTENSION_BY_MIME[mimeType] || 'bin';
}

function isImageMimeType(mimeType) {
  return String(mimeType || '').toLowerCase().startsWith('image/');
}

function replaceFileExtension(fileName, extension) {
  const parsed = path.parse(String(fileName || '').trim());
  const baseName = parsed.name || parsed.base || 'file';
  return `${baseName}.${extension}`;
}

async function convertImageBufferToWebp(buffer) {
  const sharp = require('sharp');
  return sharp(buffer, { animated: true })
    .rotate()
    .webp({ quality: 82, effort: 4 })
    .toBuffer();
}

function parseDataUrl(dataUrl) {
  const matched = String(dataUrl || '').match(/^data:([^;]+);base64,(.+)$/);
  if (!matched) return null;
  return {
    mimeType: String(matched[1] || '').toLowerCase(),
    base64Body: matched[2] || ''
  };
}

function sanitizeFileName(fileName, defaultBaseName = 'upload') {
  const parsed = path.parse(String(fileName || '').trim());
  const baseName = parsed.name.replace(/[^a-zA-Z0-9가-힣._-]/g, '').slice(0, 100) || defaultBaseName;
  const ext = parsed.ext.replace('.', '').replace(/[^a-zA-Z0-9]/g, '').slice(0, 10);
  return ext ? `${baseName}.${ext}` : baseName;
}

function isAllowedExistingFileUrl(url, allowedPrefixes) {
  if (!allowedPrefixes.some((prefix) => url.startsWith(prefix))) return false;
  // HTML 속성을 벗어날 수 있는 문자가 포함된 URL은 저장하지 않는다.
  if (/[\s"'<>`\\]/.test(url)) return false;

  try {
    const { protocol } = new URL(url);
    return protocol === 'http:' || protocol === 'https:';
  } catch (_error) {
    return false;
  }
}

function normalizeExistingFileUrls(values = [], { maxCount, allowedPrefixes = ['http://', 'https://'] } = {}) {
  return values
    .map((url) => String(url || '').trim())
    .filter((url) => isAllowedExistingFileUrl(url, allowedPrefixes))
    .slice(0, maxCount);
}

function extractS3KeyFromUrl(url) {
  const targetUrl = String(url || '').trim();
  if (!targetUrl) return null;

  const managedBaseUrls = [
    buildS3ObjectUrl(''),
    `https://${s3BucketName}.s3.${awsRegion}.amazonaws.com/`,
    `https://${s3BucketName}.s3.amazonaws.com/`,
    `https://s3.${awsRegion}.amazonaws.com/${s3BucketName}/`,
    `https://s3.amazonaws.com/${s3BucketName}/`
  ].map((baseUrl) => String(baseUrl || '').replace(/\/+$/, '/') );

  const baseMatched = managedBaseUrls.find((baseUrl) => targetUrl.startsWith(baseUrl));
  if (baseMatched) {
    return decodeURIComponent(targetUrl.slice(baseMatched.length).replace(/^\/+/, '')) || null;
  }

  try {
    const parsed = new URL(targetUrl);
    const host = String(parsed.hostname || '').toLowerCase();
    const pathname = String(parsed.pathname || '');

    if (host.startsWith(`${s3BucketName.toLowerCase()}.s3`)) {
      return decodeURIComponent(pathname.replace(/^\/+/, '')) || null;
    }

    if (host === 's3.amazonaws.com' || host.startsWith('s3.')) {
      const trimmedPath = pathname.replace(/^\/+/, '');
      const [bucketInPath, ...keyParts] = trimmedPath.split('/');
      if (bucketInPath === s3BucketName && keyParts.length) {
        return decodeURIComponent(keyParts.join('/')) || null;
      }
    }

    return null;
  } catch (error) {
    return null;
  }
}

async function uploadDataUrlToS3({ dataUrl, folder = 'uploads', fileName = '', allowedMimeTypes = [], maxBytes = 10 * 1024 * 1024 }) {
  if (!isS3UploadEnabled()) {
    throw new Error('S3 업로드가 활성화되지 않았습니다. S3_BUCKET_NAME 환경변수를 설정해주세요.');
  }

  const parsed = parseDataUrl(dataUrl);
  if (!parsed) {
    throw new Error('지원하지 않는 파일 형식입니다. base64 data URL 형식만 업로드할 수 있습니다.');
  }

  if (allowedMimeTypes.length && !allowedMimeTypes.includes(parsed.mimeType)) {
    throw new Error(`허용되지 않은 MIME 타입입니다: ${parsed.mimeType}`);
  }

  const originalBuffer = Buffer.from(parsed.base64Body, 'base64');
  if (!originalBuffer.length) throw new Error('빈 파일은 업로드할 수 없습니다.');
  if (originalBuffer.length > maxBytes) throw new Error(`파일 크기 제한(${maxBytes} bytes)을 초과했습니다.`);

  const isImageUpload = isImageMimeType(parsed.mimeType);
  let bodyBuffer = originalBuffer;
  let storedMimeType = parsed.mimeType;
  let extension = getExtensionFromMime(parsed.mimeType);

  if (isImageUpload) {
    try {
      bodyBuffer = await convertImageBufferToWebp(originalBuffer);
      storedMimeType = 'image/webp';
      extension = 'webp';
    } catch (error) {
      throw new Error(`이미지를 WebP로 변환하지 못했습니다: ${error.message}`);
    }
  }

  const requestedFileName = fileName || `file.${extension}`;
  const storageFileName = isImageUpload ? replaceFileExtension(requestedFileName, 'webp') : requestedFileName;
  const safeName = sanitizeFileName(storageFileName, 'file');
  const key = `${folder.replace(/^\/+|\/+$/g, '')}/${new Date().toISOString().slice(0, 10)}/${crypto.randomUUID()}-${safeName}`;

  const client = getS3Client();

  try {
    await client.send(new PutObjectCommand({
      Bucket: s3BucketName,
      Key: key,
      Body: bodyBuffer,
      ContentType: storedMimeType,
      // 키에 UUID가 들어가 같은 주소의 내용이 바뀌지 않으므로 브라우저가 1년간 재요청 없이 캐시해도 안전합니다.
      CacheControl: 'public, max-age=31536000, immutable'
    }));
  } catch (error) {
    const statusCode = Number(error?.$metadata?.httpStatusCode || 0);
    const errorCode = String(error?.name || '').trim();

    if (statusCode === 403 || errorCode === 'AccessDenied') {
      throw new Error('S3 업로드 권한이 없습니다. IAM 정책(s3:PutObject)과 버킷 정책을 확인해주세요.');
    }

    if (errorCode === 'InvalidAccessKeyId' || errorCode === 'SignatureDoesNotMatch') {
      throw new Error('AWS 자격증명이 올바르지 않습니다. AWS_ACCESS_KEY_ID/AWS_SECRET_ACCESS_KEY/AWS_REGION 설정을 확인해주세요.');
    }

    if (errorCode === 'NoSuchBucket') {
      throw new Error(`S3 버킷(${s3BucketName})을 찾을 수 없습니다. 버킷명/리전 설정을 확인해주세요.`);
    }

    throw new Error(`S3 업로드 실패: ${error.message}`);
  }

  return {
    key,
    url: buildS3ObjectUrl(key),
    fileName: safeName,
    mimeType: storedMimeType,
    originalMimeType: parsed.mimeType,
    size: bodyBuffer.length
  };
}

async function deleteS3ObjectByUrl(url) {
  if (!isS3UploadEnabled()) return { deleted: false, skipped: 'S3 disabled' };

  const key = extractS3KeyFromUrl(url);
  if (!key) return { deleted: false, skipped: 'Not managed S3 object URL' };

  const client = getS3Client();
  await client.send(new DeleteObjectCommand({
    Bucket: s3BucketName,
    Key: key
  }));

  return { deleted: true, key };
}

async function deleteS3ObjectsByUrls(urls = []) {
  const results = [];
  for (const url of urls) {
    try {
      const result = await deleteS3ObjectByUrl(url);
      results.push({ url, ...result });
    } catch (error) {
      results.push({ url, deleted: false, error: error.message });
    }
  }

  return results;
}

module.exports = {
  deleteS3ObjectByUrl,
  deleteS3ObjectsByUrls,
  extractS3KeyFromUrl,
  normalizeExistingFileUrls,
  parseDataUrl,
  uploadDataUrlToS3
};

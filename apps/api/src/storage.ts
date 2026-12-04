/**
 * Object Storage Abstraction for Ijazah Certificates & Future Audio QA Recordings.
 * Supports Cloudflare R2 / Railway Buckets / AWS S3 via S3-compatible environment variables:
 *   S3_ENDPOINT, S3_BUCKET_NAME, S3_ACCESS_KEY_ID, S3_SECRET_ACCESS_KEY, S3_PUBLIC_BASE_URL
 * Falls back transparently to inline DB data URI storage in local development.
 */

export function isObjectStorageConfigured(): boolean {
  return Boolean(
    process.env.S3_ENDPOINT &&
      process.env.S3_BUCKET_NAME &&
      process.env.S3_ACCESS_KEY_ID &&
      process.env.S3_SECRET_ACCESS_KEY,
  );
}

export function getStorageStatus() {
  return {
    provider: isObjectStorageConfigured() ? 's3-compatible' : 'database-inline',
    bucket: process.env.S3_BUCKET_NAME || null,
    publicBaseUrl: process.env.S3_PUBLIC_BASE_URL || null,
  };
}

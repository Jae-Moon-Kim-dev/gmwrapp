import "server-only"

import {
  DeleteObjectCommand,
  GetObjectCommand,
  PutObjectCommand,
  S3Client,
} from "@aws-sdk/client-s3"
import { getSignedUrl } from "@aws-sdk/s3-request-presigner"

// Cloudflare R2 (S3 호환 API) 접근.
// 버킷은 비공개입니다. 파일은 서버에서 권한을 확인한 뒤 서명 URL(presigned URL)로만 주고받습니다.
//   업로드: createUploadUrl → 브라우저가 그 URL로 PUT (버킷 CORS에 사이트 주소 등록됨)
//   다운로드/표시: createDownloadUrl → <img src> 또는 링크로 사용
// 환경 변수는 처음 쓸 때 검사합니다 (키가 없어도 파일을 안 쓰는 화면은 정상 동작).

type R2Config = { client: S3Client; bucket: string }

let config: R2Config | null = null

function getR2(): R2Config {
  if (config) return config

  const accountId = process.env.R2_ACCOUNT_ID
  const accessKeyId = process.env.R2_ACCESS_KEY_ID
  const secretAccessKey = process.env.R2_SECRET_ACCESS_KEY
  const bucket = process.env.R2_BUCKET

  if (!accountId || !accessKeyId || !secretAccessKey || !bucket) {
    throw new Error(
      ".env.local에 R2_ACCOUNT_ID, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY, R2_BUCKET을 설정하세요."
    )
  }

  const client = new S3Client({
    region: "auto",
    endpoint: `https://${accountId}.r2.cloudflarestorage.com`,
    credentials: { accessKeyId, secretAccessKey },
    // SDK 기본값(모든 요청에 CRC32 체크섬)은 서명 URL에 브라우저가 못 보내는 헤더를 넣으므로 필요할 때만 사용
    requestChecksumCalculation: "WHEN_REQUIRED",
    responseChecksumValidation: "WHEN_REQUIRED",
  })

  config = { client, bucket }
  return config
}

/** 저장 경로 만들기: `{폴더}/{yyyy}/{mm}/{uuid}.{확장자}` (원래 파일명은 DB files.original_name에 보관) */
export function makeStorageKey(folder: string, originalName: string): string {
  const now = new Date()
  const yyyy = now.getFullYear()
  const mm = String(now.getMonth() + 1).padStart(2, "0")
  const dot = originalName.lastIndexOf(".")
  const ext = dot > 0 ? originalName.slice(dot + 1).toLowerCase().replace(/[^a-z0-9]/g, "") : ""
  return `${folder}/${yyyy}/${mm}/${crypto.randomUUID()}${ext ? `.${ext}` : ""}`
}

/** 브라우저가 직접 올릴 서명 URL. PUT 요청에 같은 Content-Type 헤더를 보내야 합니다. */
export async function createUploadUrl(key: string, contentType: string, expiresIn = 600) {
  const { client, bucket } = getR2()
  return getSignedUrl(
    client,
    new PutObjectCommand({ Bucket: bucket, Key: key, ContentType: contentType }),
    { expiresIn }
  )
}

/** 파일 보기/받기용 서명 URL. downloadName을 주면 그 이름으로 다운로드됩니다. */
export async function createDownloadUrl(key: string, options?: { expiresIn?: number; downloadName?: string }) {
  const { client, bucket } = getR2()
  const disposition = options?.downloadName
    ? `attachment; filename*=UTF-8''${encodeURIComponent(options.downloadName)}`
    : undefined
  return getSignedUrl(
    client,
    new GetObjectCommand({ Bucket: bucket, Key: key, ResponseContentDisposition: disposition }),
    { expiresIn: options?.expiresIn ?? 3600 }
  )
}

/** 서버에서 직접 올리기 (작은 파일, Server Action에서 받은 File 등) */
export async function putObject(key: string, body: Uint8Array | Buffer, contentType: string) {
  const { client, bucket } = getR2()
  await client.send(new PutObjectCommand({ Bucket: bucket, Key: key, Body: body, ContentType: contentType }))
}

export async function deleteObject(key: string) {
  const { client, bucket } = getR2()
  await client.send(new DeleteObjectCommand({ Bucket: bucket, Key: key }))
}

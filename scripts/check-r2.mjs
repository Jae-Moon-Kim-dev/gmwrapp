// R2 연결 확인: node --env-file=.env.local scripts/check-r2.mjs
// 테스트 파일을 올리고, 서명 URL로 읽고, 지웁니다.
import { S3Client, PutObjectCommand, GetObjectCommand, DeleteObjectCommand } from "@aws-sdk/client-s3"
import { getSignedUrl } from "@aws-sdk/s3-request-presigner"

const { R2_ACCOUNT_ID, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY, R2_BUCKET } = process.env
if (!R2_ACCOUNT_ID || !R2_ACCESS_KEY_ID || !R2_SECRET_ACCESS_KEY || !R2_BUCKET) {
  console.error("R2_* 환경 변수가 비어 있습니다 (.env.local 확인)")
  process.exit(1)
}

const client = new S3Client({
  region: "auto",
  endpoint: `https://${R2_ACCOUNT_ID}.r2.cloudflarestorage.com`,
  credentials: { accessKeyId: R2_ACCESS_KEY_ID, secretAccessKey: R2_SECRET_ACCESS_KEY },
  requestChecksumCalculation: "WHEN_REQUIRED",
  responseChecksumValidation: "WHEN_REQUIRED",
})

const key = `_check/${Date.now()}.txt`
await client.send(new PutObjectCommand({ Bucket: R2_BUCKET, Key: key, Body: "ok", ContentType: "text/plain" }))
console.log("업로드 OK:", key)

const url = await getSignedUrl(client, new GetObjectCommand({ Bucket: R2_BUCKET, Key: key }), { expiresIn: 60 })
const text = await (await fetch(url)).text()
console.log("서명 URL 읽기:", text === "ok" ? "OK" : `실패 (${text.slice(0, 200)})`)

await client.send(new DeleteObjectCommand({ Bucket: R2_BUCKET, Key: key }))
console.log("삭제 OK")

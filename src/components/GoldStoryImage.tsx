import { useState, type ImgHTMLAttributes } from "react";

// Match Askoxy's public CDN handling. Signed URLs must retain their host.
function resolvePhotoUrl(src: string): string {
  const url = src.trim();
  if (/X-Amz-(Signature|Algorithm)=/i.test(url)) return url;
  return url.replace(/^https?:\/\/(?:askoxy\.s3(?:\.ap-south-1)?|oxybricksv1\.s3\.ap-south-1)\.amazonaws\.com(?=\/)/i,
    "https://d15sy6qj2uhi5q.cloudfront.net");
}

// The shared file service may return a decoded presigned URL. Restore query
// escaping on retry without changing the signed host or object key.
function repairSignedUrl(src: string): string | undefined {
  const question = src.indexOf("?");
  if (question < 0 || !/X-Amz-(Signature|Algorithm)=/i.test(src)) return undefined;
  const base = src.slice(0, question);
  const query = src.slice(question + 1).split("&").map(part => {
    const equals = part.indexOf("=");
    if (equals < 0) return part;
    const key = part.slice(0, equals);
    const value = part.slice(equals + 1);
    let decoded = value;
    try { decoded = decodeURIComponent(value); } catch { /* already decoded */ }
    return `${key}=${encodeURIComponent(decoded)}`;
  }).join("&");
  const repaired = `${base}?${query}`;
  return repaired === src ? undefined : repaired;
}

export default function GoldStoryImage({ src, onError, ...props }: ImgHTMLAttributes<HTMLImageElement>) {
  const [retry, setRetry] = useState<{ original: string; url: string }>();
  const original = resolvePhotoUrl(src || "");
  return <img {...props} src={retry?.original === original ? retry.url : original || undefined} onError={event => {
    if (retry?.original !== original) {
      const repaired = repairSignedUrl(original);
      if (repaired) { setRetry({ original, url: repaired }); return; }
    }
    onError?.(event);
  }} />;
}

export interface PickerAssetInput {
  base64?: string | null;
  uri?: string | null;
  mimeType?: string | null;
}

/**
 * Checks whether an image URI is an HTTP or HTTPS remote URL.
 */
export function isRemoteHttpUrl(uri?: string | null): boolean {
  if (typeof uri !== "string") return false;
  return /^https?:\/\//i.test(uri.trim());
}

/**
 * Normalizes and validates a user-entered avatar URL.
 * Returns "" when cleared, trimmed URL when valid http/https, or null when invalid.
 */
export function validateAvatarUrl(raw: string): string | null {
  const url = raw.trim();
  if (!url) return "";
  return isRemoteHttpUrl(url) ? url : null;
}

/**
 * Converts an ImagePicker asset into a persistable image URI, preferring compressed base64.
 */
export function toPickerDataUri(asset: PickerAssetInput): string {
  if (asset.base64) {
    const mime = asset.mimeType || "image/jpeg";
    return `data:${mime};base64,${asset.base64}`;
  }
  return asset.uri || "";
}

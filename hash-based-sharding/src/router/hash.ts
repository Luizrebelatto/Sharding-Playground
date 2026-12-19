import { createHash } from "node:crypto";

export function hash(key: string): number {
  return createHash("sha256")
    .update(key)
    .digest()
    .readUInt32BE(0);
}
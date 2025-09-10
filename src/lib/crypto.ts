import crypto from "crypto";

export function randomToken(length: number = 32): string {
  return crypto.randomBytes(length).toString("hex");
}

export function sha256(input: string): string {
  return crypto.createHash("sha256").update(input).digest("hex");
}



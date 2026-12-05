import fs from "fs/promises";
import path from "path";
import crypto from "crypto";
import type {
  ClaimRecord,
  FoundItem,
  LostItem,
  NotificationRecord,
  SafeInquiry,
  UserProfile,
} from "@/types";

export interface LocalUserRecord extends UserProfile {
  password_hash: string;
}

export interface PasswordResetTokenRecord {
  token: string;
  user_id: string;
  expires_at: string;
}

export interface LocalDatabase {
  users: LocalUserRecord[];
  lost_items: LostItem[];
  found_items: FoundItem[];
  claims: ClaimRecord[];
  notifications: NotificationRecord[];
  safe_inquiries: SafeInquiry[];
  reset_tokens: PasswordResetTokenRecord[];
}

const DATA_DIR = path.join(process.cwd(), ".mirevanta-data");
const DB_FILE = path.join(DATA_DIR, "db.json");
export const LOCAL_UPLOADS_DIR = path.join(DATA_DIR, "uploads");

const EMPTY_DB: LocalDatabase = {
  users: [],
  lost_items: [],
  found_items: [],
  claims: [],
  notifications: [],
  safe_inquiries: [],
  reset_tokens: [],
};

let writeLock: Promise<unknown> = Promise.resolve();

async function ensureDirs() {
  await fs.mkdir(DATA_DIR, { recursive: true });
  await fs.mkdir(LOCAL_UPLOADS_DIR, { recursive: true });
}

export async function readLocalDb(): Promise<LocalDatabase> {
  await ensureDirs();
  try {
    const raw = await fs.readFile(DB_FILE, "utf-8");
    const parsed = JSON.parse(raw) as Partial<LocalDatabase>;
    return {
      users: Array.isArray(parsed.users) ? parsed.users : [],
      lost_items: Array.isArray(parsed.lost_items) ? parsed.lost_items : [],
      found_items: Array.isArray(parsed.found_items) ? parsed.found_items : [],
      claims: Array.isArray(parsed.claims) ? parsed.claims : [],
      notifications: Array.isArray(parsed.notifications) ? parsed.notifications : [],
      safe_inquiries: Array.isArray(parsed.safe_inquiries) ? parsed.safe_inquiries : [],
      reset_tokens: Array.isArray(parsed.reset_tokens) ? parsed.reset_tokens : [],
    };
  } catch {
    await fs.writeFile(DB_FILE, JSON.stringify(EMPTY_DB, null, 2), "utf-8");
    return structuredClone(EMPTY_DB);
  }
}

export async function updateLocalDb<T>(mutator: (db: LocalDatabase) => T | Promise<T>): Promise<T> {
  const run = writeLock.then(async () => {
    const db = await readLocalDb();
    const result = await mutator(db);
    await ensureDirs();
    const tmpFile = `${DB_FILE}.${crypto.randomUUID()}.tmp`;
    await fs.writeFile(tmpFile, JSON.stringify(db, null, 2), "utf-8");
    await fs.rename(tmpFile, DB_FILE);
    return result;
  });
  writeLock = run.catch(() => undefined);
  return run;
}

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  const derived = crypto.scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${derived}`;
}

export function verifyPassword(password: string, storedHash: string): boolean {
  const parts = storedHash.split(":");
  if (parts.length !== 2) return false;
  const [salt, keyHex] = parts;
  const derived = crypto.scryptSync(password, salt, 64);
  const storedBuf = Buffer.from(keyHex, "hex");
  if (derived.length !== storedBuf.length) return false;
  return crypto.timingSafeEqual(derived, storedBuf);
}

export function stripPasswordHash(user: LocalUserRecord): UserProfile {
  const { password_hash: _ignored, ...profile } = user;
  void _ignored;
  return profile;
}

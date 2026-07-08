// Redis-backed cache helper with in-memory fallback for Supabase Edge Functions (Deno)
import { connect } from "https://deno.land/x/redis@v0.29.3/mod.ts";

let redisClient: any = null;
let redisAvailable = false;

try {
  const url = Deno.env.get("REDIS_URL");
  if (url) {
    redisClient = await connect({ url });
    redisAvailable = true;
  }
} catch (e) {
  // eslint-disable-next-line no-console
  console.warn("Redis not available, falling back to in-memory cache", e);
}

const memoryCache = new Map<string, { value: string; expiresAt: number }>();

export async function getCache(key: string): Promise<string | null> {
  try {
    if (redisAvailable) {
      const v = await redisClient.get(key);
      return v;
    }
  } catch {}
  const entry = memoryCache.get(key);
  if (!entry) return null;
  if (Date.now() > entry.expiresAt) { memoryCache.delete(key); return null; }
  return entry.value;
}

export async function setCache(key: string, value: string, ttlSeconds = 60): Promise<void> {
  try {
    if (redisAvailable) {
      await redisClient.set(key, value);
      if (ttlSeconds > 0) await redisClient.expire(key, ttlSeconds);
      return;
    }
  } catch {}
  memoryCache.set(key, { value, expiresAt: Date.now() + ttlSeconds * 1000 });
}

export async function invalidate(key: string): Promise<void> {
  try {
    if (redisAvailable) { await redisClient.del(key); return; }
  } catch {}
  memoryCache.delete(key);
}

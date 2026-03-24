"""
Redis Service — caching, rate limiting, real-time events
"""
import json
import redis.asyncio as aioredis
from typing import Optional, Any
from datetime import timedelta
from app.config import get_settings

settings = get_settings()
_redis: Optional[aioredis.Redis] = None


async def get_redis() -> aioredis.Redis:
    global _redis
    if _redis is None:
        _redis = aioredis.from_url(
            settings.redis_url,
            encoding="utf-8",
            decode_responses=True
        )
    return _redis


# ── Cache helpers ─────────────────────────────────────────────────────────

async def cache_set(key: str, value: Any, ttl_seconds: int = 300):
    r = await get_redis()
    await r.setex(key, ttl_seconds, json.dumps(value, default=str))


async def cache_get(key: str) -> Optional[Any]:
    r = await get_redis()
    raw = await r.get(key)
    return json.loads(raw) if raw else None


async def cache_delete(key: str):
    r = await get_redis()
    await r.delete(key)


async def cache_delete_pattern(pattern: str):
    r = await get_redis()
    keys = await r.keys(pattern)
    if keys:
        await r.delete(*keys)


# ── Rate limiting for AI endpoints ───────────────────────────────────────

async def check_ai_rate_limit(user_id: int, action: str, limit: int = 50) -> bool:
    """Returns True if allowed, False if rate limited."""
    r = await get_redis()
    key = f"ratelimit:ai:{user_id}:{action}"
    count = await r.incr(key)
    if count == 1:
        await r.expire(key, 86400)   # 24h window
    return count <= limit


# ── Real-time notifications (Server-Sent Events) ──────────────────────────

async def publish_event(user_id: int, event_type: str, data: dict):
    r = await get_redis()
    payload = json.dumps({"type": event_type, "data": data}, default=str)
    await r.publish(f"user:{user_id}:events", payload)


async def get_user_notifications(user_id: int) -> list:
    r = await get_redis()
    key = f"notifications:{user_id}"
    items = await r.lrange(key, 0, 49)   # last 50
    return [json.loads(i) for i in items]


async def push_notification(user_id: int, notif: dict):
    r = await get_redis()
    key = f"notifications:{user_id}"
    await r.lpush(key, json.dumps(notif, default=str))
    await r.ltrim(key, 0, 99)  # keep last 100
    await r.expire(key, 604800)  # 7 days TTL


# ── Session / presence ────────────────────────────────────────────────────

async def set_user_online(user_id: int):
    r = await get_redis()
    await r.setex(f"online:{user_id}", 300, "1")   # 5-min TTL, refresh on activity


async def is_user_online(user_id: int) -> bool:
    r = await get_redis()
    return bool(await r.exists(f"online:{user_id}"))


# ── Task analytics cache ──────────────────────────────────────────────────

ANALYTICS_TTL = 600   # 10 minutes


async def cache_analytics(user_id: int, data: dict):
    await cache_set(f"analytics:{user_id}", data, ANALYTICS_TTL)


async def get_cached_analytics(user_id: int) -> Optional[dict]:
    return await cache_get(f"analytics:{user_id}")


async def invalidate_analytics(user_id: int):
    await cache_delete(f"analytics:{user_id}")

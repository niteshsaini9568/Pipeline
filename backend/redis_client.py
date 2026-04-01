import os
from pathlib import Path
import redis.asyncio as redis
from kombu.utils.url import safequote
from dotenv import load_dotenv

# Load env from backend/.env if present, then backend/integrations/.env.
backend_dir = Path(__file__).resolve().parent
load_dotenv(backend_dir / '.env')
load_dotenv(backend_dir / 'integrations' / '.env')

redis_host = safequote(os.environ.get('redis_host', 'localhost'))
redis_port = int(os.environ.get('redis_port', '6379'))
redis_pass = os.environ.get('redis_pass')
redis_client = redis.Redis(host=redis_host, port=redis_port, db=0, password=redis_pass)

async def add_key_value_redis(key, value, expire=None):
    await redis_client.set(key, value)
    if expire:
        await redis_client.expire(key, expire)

async def get_value_redis(key):
    return await redis_client.get(key)

async def delete_key_redis(key):
    await redis_client.delete(key)

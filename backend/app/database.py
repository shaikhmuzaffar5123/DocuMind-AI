from motor.motor_asyncio import AsyncIOMotorClient
from app.config import MONGODB_URL, DATABASE_NAME

client = AsyncIOMotorClient(MONGODB_URL)

database = client[DATABASE_NAME]

users_collection = database["users"]
documents_collection = database["documents"]
chats_collection = database["chats"]
password_resets_collection = database["password_resets"]
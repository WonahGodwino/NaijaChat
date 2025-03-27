from pymongo import MongoClient
client = MongoClient("your_mongo_uri")
print(client.list_database_names())  # Should print database names

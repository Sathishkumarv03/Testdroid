import psycopg2
from psycopg2.extensions import ISOLATION_LEVEL_AUTOCOMMIT
import os
import sys

# Add root folder to python path
sys.path.append(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))))

from app.core.config import settings

def init_db():
    db_url = settings.DATABASE_URL
    
    try:
        # Parse host, port, user, password from URI for psycopg2
        # Use fallback if parse fails
        # Format: postgresql://user:password@host:port/db
        cleaned_url = db_url.replace("postgresql://", "")
        auth, host_db = cleaned_url.split("@")
        user, password = auth.split(":")
        host_port, dbname = host_db.split("/")
        host = host_port.split(":")[0]
        port = host_port.split(":")[1] if ":" in host_port else "5432"
        
        print(f"Connecting to base PostgreSQL host: {host}:{port} as user: {user}...")
        
        # Connect to default postgres database to run CREATE DATABASE
        conn = psycopg2.connect(
            dbname="postgres",
            user=user,
            password=password,
            host=host,
            port=port
        )
        conn.set_isolation_level(ISOLATION_LEVEL_AUTOCOMMIT)
        cursor = conn.cursor()
        
        # Check if database exists
        cursor.execute("SELECT 1 FROM pg_catalog.pg_database WHERE datname = 'testdroid'")
        exists = cursor.fetchone()
        if not exists:
            print("Creating database 'testdroid'...")
            cursor.execute("CREATE DATABASE testdroid")
        else:
            print("Database 'testdroid' already exists.")
            
        cursor.close()
        conn.close()
        
        # Import and run seeder
        from app.seed.seeder import seed_data
        seed_data()
        
    except Exception as e:
        print(f"Error during DB initialization: {e}")
        print("Please verify that your database credentials are correct in backend/.env")

if __name__ == "__main__":
    init_db()

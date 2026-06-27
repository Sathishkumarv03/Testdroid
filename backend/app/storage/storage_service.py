import os
from app.core.config import settings

class LocalStorageService:
    def __init__(self, base_dir: str = settings.STORAGE_DIR):
        self.base_dir = base_dir
        # Ensure base directory exists
        os.makedirs(self.base_dir, exist_ok=True)
        self.artifacts_dir = os.path.join(self.base_dir, "artifacts")
        os.makedirs(self.artifacts_dir, exist_ok=True)

    def save_artifact(self, run_id: int, file_name: str, file_bytes: bytes) -> str:
        """
        Saves an artifact file locally in a folder organized by run_id.
        Returns the relative path to be stored in the database.
        """
        # Create run-specific directory
        run_dir = os.path.join(self.artifacts_dir, f"run_{run_id}")
        os.makedirs(run_dir, exist_ok=True)
        
        # Save file
        file_path = os.path.join(run_dir, file_name)
        with open(file_path, "wb") as f:
            f.write(file_bytes)
            
        # Return relative path for database storage (e.g., 'artifacts/run_12/login_screen.png')
        # Use forward slashes for database consistency
        rel_path = os.path.relpath(file_path, self.base_dir)
        return rel_path.replace(os.path.sep, "/")

    def get_absolute_path(self, relative_path: str) -> str:
        """
        Converts the database relative path to absolute path on the host filesystem.
        """
        return os.path.abspath(os.path.join(self.base_dir, relative_path))

    def delete_artifact(self, relative_path: str):
        """
        Deletes the file from disk if it exists.
        """
        abs_path = self.get_absolute_path(relative_path)
        if os.path.exists(abs_path):
            os.remove(abs_path)

# Singleton instance
storage_service = LocalStorageService()

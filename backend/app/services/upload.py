"""
File upload service
Handles image uploads for events
"""
import os
import uuid
from typing import Optional
from fastapi import UploadFile, HTTPException
from pathlib import Path


class UploadService:
    """Service for handling file uploads"""

    # Allowed image extensions
    ALLOWED_EXTENSIONS = {'.jpg', '.jpeg', '.png', '.gif', '.webp'}

    # Maximum file size (5MB)
    MAX_FILE_SIZE = 5 * 1024 * 1024  # 5MB in bytes

    @staticmethod
    def validate_image(file: UploadFile) -> None:
        """
        Validate uploaded image file

        Args:
            file: Uploaded file

        Raises:
            HTTPException: If file is invalid
        """
        # Check if file has a filename
        if not file.filename:
            raise HTTPException(status_code=400, detail="No filename provided")

        # Get file extension
        file_ext = Path(file.filename).suffix.lower()

        # Check if extension is allowed
        if file_ext not in UploadService.ALLOWED_EXTENSIONS:
            raise HTTPException(
                status_code=400,
                detail=f"Invalid file type. Allowed types: {', '.join(UploadService.ALLOWED_EXTENSIONS)}"
            )

    @staticmethod
    async def save_event_image(file: UploadFile) -> str:
        """
        Save event cover image to disk

        Args:
            file: Uploaded image file

        Returns:
            Relative path to saved file (e.g., '/uploads/event_covers/xxx.jpg')

        Raises:
            HTTPException: If file is invalid or save fails
        """
        # Validate file
        UploadService.validate_image(file)

        # Generate unique filename
        file_ext = Path(file.filename).suffix.lower()
        unique_filename = f"{uuid.uuid4()}{file_ext}"

        # Construct file path
        # Get the backend directory (go up from app/services)
        backend_dir = Path(__file__).parent.parent.parent
        upload_dir = backend_dir / "uploads" / "event_covers"

        # Ensure upload directory exists
        upload_dir.mkdir(parents=True, exist_ok=True)

        file_path = upload_dir / unique_filename

        # Read file content
        content = await file.read()

        # Check file size
        if len(content) > UploadService.MAX_FILE_SIZE:
            raise HTTPException(
                status_code=400,
                detail=f"File too large. Maximum size: {UploadService.MAX_FILE_SIZE / 1024 / 1024}MB"
            )

        # Save file
        try:
            with open(file_path, "wb") as f:
                f.write(content)
        except Exception as e:
            raise HTTPException(
                status_code=500,
                detail=f"Failed to save file: {str(e)}"
            )

        # Return relative URL path (not absolute file path)
        return f"/uploads/event_covers/{unique_filename}"

    @staticmethod
    def delete_event_image(image_url: Optional[str]) -> bool:
        """
        Delete event cover image from disk

        Args:
            image_url: URL path to the image (e.g., '/uploads/event_covers/xxx.jpg')

        Returns:
            True if deleted successfully, False otherwise
        """
        if not image_url or not image_url.startswith('/uploads/event_covers/'):
            return False

        try:
            # Extract filename from URL
            filename = image_url.split('/')[-1]

            # Construct file path
            backend_dir = Path(__file__).parent.parent.parent
            file_path = backend_dir / "uploads" / "event_covers" / filename

            # Delete file if it exists
            if file_path.exists():
                file_path.unlink()
                return True

            return False
        except Exception as e:
            print(f"Error deleting file: {e}")
            return False

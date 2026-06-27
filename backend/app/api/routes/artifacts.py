from fastapi import APIRouter, Depends, HTTPException, status, UploadFile, File, Form
from fastapi.responses import FileResponse
from sqlalchemy.orm import Session
from typing import Optional
import mimetypes
import os
from app.core.database import get_db
from app import schemas, models
from app.api.deps import get_current_user, RoleChecker
from app.storage.storage_service import storage_service

router = APIRouter()
write_checker = RoleChecker(allowed_roles=["Admin", "QA Engineer"])

@router.post("/upload/{run_id}", response_model=schemas.Artifact, status_code=status.HTTP_201_CREATED)
async def upload_artifact(
    run_id: int,
    artifact_type: str = Form(...),
    notes: Optional[str] = Form(None),
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
    _current_user: models.User = Depends(write_checker)
):
    run = db.query(models.TestRun).filter(models.TestRun.id == run_id).first()
    if not run:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Test Run not found")
        
    contents = await file.read()
    
    # Save file physically
    file_path = storage_service.save_artifact(run_id, file.filename, contents)
    
    # Determine MIME type
    mime_type = file.content_type or mimetypes.guess_type(file.filename)[0] or "application/octet-stream"
    
    # Write metadata to DB
    artifact = models.Artifact(
        run_id=run_id,
        artifact_type=artifact_type,
        file_name=file.filename,
        file_path=file_path,
        mime_type=mime_type,
        generated_by_simulation=False,
        notes=notes
    )
    db.add(artifact)
    db.commit()
    db.refresh(artifact)
    return artifact

@router.get("/{artifact_id}/download")
def download_artifact(
    artifact_id: int,
    db: Session = Depends(get_db),
    _current_user: models.User = Depends(get_current_user)
):
    artifact = db.query(models.Artifact).filter(models.Artifact.id == artifact_id).first()
    if not artifact:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Artifact not found")
        
    abs_path = storage_service.get_absolute_path(artifact.file_path)
    if not os.path.exists(abs_path):
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Artifact file not found on disk")
        
    return FileResponse(
        path=abs_path,
        filename=artifact.file_name,
        media_type=artifact.mime_type
    )

@router.delete("/{artifact_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_artifact(
    artifact_id: int,
    db: Session = Depends(get_db),
    _current_user: models.User = Depends(write_checker)
):
    artifact = db.query(models.Artifact).filter(models.Artifact.id == artifact_id).first()
    if not artifact:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Artifact not found")
        
    # Physically delete file
    storage_service.delete_artifact(artifact.file_path)
    
    # Delete metadata from DB
    db.delete(artifact)
    db.commit()
    return None

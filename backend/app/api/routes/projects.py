from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from typing import List
from app.core.database import get_db
from app import schemas, models
from app.api.deps import get_current_user, RoleChecker

router = APIRouter()
admin_checker = RoleChecker(allowed_roles=["Admin"])

@router.get("/", response_model=List[schemas.Project])
def list_projects(
    db: Session = Depends(get_db),
    _current_user: models.User = Depends(get_current_user)
):
    return db.query(models.Project).order_by(models.Project.app_name).all()

@router.get("/{project_id}", response_model=schemas.Project)
def get_project(
    project_id: int,
    db: Session = Depends(get_db),
    _current_user: models.User = Depends(get_current_user)
):
    project = db.query(models.Project).filter(models.Project.id == project_id).first()
    if not project:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Project not found")
    return project

@router.post("/", response_model=schemas.Project, status_code=status.HTTP_201_CREATED)
def create_project(
    request: schemas.ProjectCreate,
    db: Session = Depends(get_db),
    _current_user: models.User = Depends(admin_checker)
):
    duplicate = db.query(models.Project).filter(models.Project.package_name == request.package_name).first()
    if duplicate:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Package name already registered")
        
    project = models.Project(
        app_name=request.app_name,
        package_name=request.package_name,
        current_version=request.current_version,
        description=request.description,
        team_name=request.team_name
    )
    db.add(project)
    db.commit()
    db.refresh(project)
    return project

@router.put("/{project_id}", response_model=schemas.Project)
def update_project(
    project_id: int,
    request: schemas.ProjectUpdate,
    db: Session = Depends(get_db),
    _current_user: models.User = Depends(admin_checker)
):
    project = db.query(models.Project).filter(models.Project.id == project_id).first()
    if not project:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Project not found")
        
    if request.app_name:
        project.app_name = request.app_name
    if request.package_name:
        duplicate = db.query(models.Project).filter(
            models.Project.package_name == request.package_name,
            models.Project.id != project_id
        ).first()
        if duplicate:
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Package name already in use")
        project.package_name = request.package_name
    if request.current_version:
        project.current_version = request.current_version
    if request.description is not None:
        project.description = request.description
    if request.team_name:
        project.team_name = request.team_name
        
    db.commit()
    db.refresh(project)
    return project

@router.delete("/{project_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_project(
    project_id: int,
    db: Session = Depends(get_db),
    _current_user: models.User = Depends(admin_checker)
):
    project = db.query(models.Project).filter(models.Project.id == project_id).first()
    if not project:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Project not found")
        
    db.delete(project)
    db.commit()
    return None

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from typing import List
from app.core.database import get_db
from app.core.security import get_password_hash
from app import schemas, models
from app.api.deps import RoleChecker

router = APIRouter()
admin_checker = RoleChecker(allowed_roles=["Admin"])

@router.get("/", response_model=List[schemas.User])
def list_users(
    db: Session = Depends(get_db),
    _current_user: models.User = Depends(admin_checker)
):
    return db.query(models.User).order_by(models.User.id).all()

@router.post("/", response_model=schemas.User, status_code=status.HTTP_201_CREATED)
def create_user(
    request: schemas.UserCreate,
    db: Session = Depends(get_db),
    _current_user: models.User = Depends(admin_checker)
):
    existing_user = db.query(models.User).filter(
        (models.User.username == request.username) | (models.User.email == request.email)
    ).first()
    if existing_user:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Username or email already registered"
        )
    
    hashed_pwd = get_password_hash(request.password)
    new_user = models.User(
        username=request.username,
        email=request.email,
        hashed_password=hashed_pwd,
        full_name=request.full_name,
        role=request.role,
        is_active=request.is_active
    )
    db.add(new_user)
    db.commit()
    db.refresh(new_user)
    return new_user

@router.put("/{user_id}", response_model=schemas.User)
def update_user(
    user_id: int,
    request: schemas.UserUpdate,
    db: Session = Depends(get_db),
    _current_user: models.User = Depends(admin_checker)
):
    user = db.query(models.User).filter(models.User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="User not found")
        
    if _current_user.id == user_id:
        if request.is_active is False or (request.role and request.role != "Admin"):
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Cannot demote or deactivate your own admin account."
            )
            
    if request.email:
        duplicate = db.query(models.User).filter(models.User.email == request.email, models.User.id != user_id).first()
        if duplicate:
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Email already in use")
        user.email = request.email
        
    if request.full_name:
        user.full_name = request.full_name
    if request.role:
        user.role = request.role
    if request.is_active is not None:
        user.is_active = request.is_active
    if request.password:
        user.hashed_password = get_password_hash(request.password)
        
    db.commit()
    db.refresh(user)
    return user

@router.delete("/{user_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_user(
    user_id: int,
    db: Session = Depends(get_db),
    _current_user: models.User = Depends(admin_checker)
):
    if _current_user.id == user_id:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Cannot delete your own admin account.")
        
    user = db.query(models.User).filter(models.User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="User not found")
        
    db.delete(user)
    db.commit()
    return None

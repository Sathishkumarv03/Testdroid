from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from typing import List
from app.core.database import get_db
from app import schemas, models
from app.api.deps import get_current_user, RoleChecker

router = APIRouter()
admin_checker = RoleChecker(allowed_roles=["Admin"])

@router.get("/", response_model=List[schemas.Device])
def list_devices(
    db: Session = Depends(get_db),
    _current_user: models.User = Depends(get_current_user)
):
    return db.query(models.Device).order_by(models.Device.manufacturer, models.Device.model_name).all()

@router.get("/{device_id}", response_model=schemas.Device)
def get_device(
    device_id: int,
    db: Session = Depends(get_db),
    _current_user: models.User = Depends(get_current_user)
):
    device = db.query(models.Device).filter(models.Device.id == device_id).first()
    if not device:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Device not found")
    return device

@router.post("/", response_model=schemas.Device, status_code=status.HTTP_201_CREATED)
def create_device(
    request: schemas.DeviceCreate,
    db: Session = Depends(get_db),
    _current_user: models.User = Depends(admin_checker)
):
    duplicate = db.query(models.Device).filter(models.Device.device_code == request.device_code).first()
    if duplicate:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Device code already registered")
        
    device = models.Device(
        manufacturer=request.manufacturer,
        model_name=request.model_name,
        device_code=request.device_code,
        screen_resolution=request.screen_resolution,
        android_version_default=request.android_version_default,
        cpu_architecture=request.cpu_architecture,
        ram_gb=request.ram_gb,
        is_active=request.is_active
    )
    db.add(device)
    db.commit()
    db.refresh(device)
    return device

@router.put("/{device_id}", response_model=schemas.Device)
def update_device(
    device_id: int,
    request: schemas.DeviceUpdate,
    db: Session = Depends(get_db),
    _current_user: models.User = Depends(admin_checker)
):
    device = db.query(models.Device).filter(models.Device.id == device_id).first()
    if not device:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Device not found")
        
    if request.manufacturer:
        device.manufacturer = request.manufacturer
    if request.model_name:
        device.model_name = request.model_name
    if request.device_code:
        duplicate = db.query(models.Device).filter(
            models.Device.device_code == request.device_code,
            models.Device.id != device_id
        ).first()
        if duplicate:
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Device code already in use")
        device.device_code = request.device_code
    if request.screen_resolution:
        device.screen_resolution = request.screen_resolution
    if request.android_version_default:
        device.android_version_default = request.android_version_default
    if request.cpu_architecture:
        device.cpu_architecture = request.cpu_architecture
    if request.ram_gb:
        device.ram_gb = request.ram_gb
    if request.is_active is not None:
        device.is_active = request.is_active
        
    db.commit()
    db.refresh(device)
    return device

@router.delete("/{device_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_device(
    device_id: int,
    db: Session = Depends(get_db),
    _current_user: models.User = Depends(admin_checker)
):
    device = db.query(models.Device).filter(models.Device.id == device_id).first()
    if not device:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Device not found")
        
    db.delete(device)
    db.commit()
    return None

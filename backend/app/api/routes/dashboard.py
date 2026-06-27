from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session
from datetime import datetime
from typing import Optional
from app.core.database import get_db
from app import schemas, models
from app.api.deps import get_current_user
from app.services.dashboard_service import DashboardService

router = APIRouter()

@router.get("/", response_model=schemas.DashboardStats)
def get_dashboard_stats(
    project_id: Optional[int] = None,
    device_id: Optional[int] = None,
    android_version: Optional[str] = None,
    status: Optional[str] = None,
    start_date: Optional[datetime] = None,
    end_date: Optional[datetime] = None,
    db: Session = Depends(get_db),
    _current_user: models.User = Depends(get_current_user)
):
    return DashboardService.get_stats(
        db=db,
        project_id=project_id,
        device_id=device_id,
        android_version=android_version,
        status=status,
        start_date=start_date,
        end_date=end_date
    )

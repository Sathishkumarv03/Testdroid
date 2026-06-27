from pydantic import BaseModel, EmailStr, Field
from typing import List, Optional
from datetime import datetime

# --- Token Schemas ---
class Token(BaseModel):
    access_token: str
    token_type: str

class TokenData(BaseModel):
    username: Optional[str] = None
    role: Optional[str] = None

class LoginRequest(BaseModel):
    username: str
    password: str


# --- User Schemas ---
class UserBase(BaseModel):
    username: str
    email: EmailStr
    full_name: str
    role: str  # Admin, QA Engineer, Viewer
    is_active: Optional[bool] = True

class UserCreate(UserBase):
    password: str

class UserUpdate(BaseModel):
    email: Optional[EmailStr] = None
    full_name: Optional[str] = None
    role: Optional[str] = None
    is_active: Optional[bool] = None
    password: Optional[str] = None

class User(UserBase):
    id: int
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True


# --- Project Schemas ---
class ProjectBase(BaseModel):
    app_name: str
    package_name: str
    current_version: str
    description: Optional[str] = None
    team_name: str

class ProjectCreate(ProjectBase):
    pass

class ProjectUpdate(BaseModel):
    app_name: Optional[str] = None
    package_name: Optional[str] = None
    current_version: Optional[str] = None
    description: Optional[str] = None
    team_name: Optional[str] = None

class Project(ProjectBase):
    id: int
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True


# --- Device Schemas ---
class DeviceBase(BaseModel):
    manufacturer: str
    model_name: str
    device_code: str
    screen_resolution: str
    android_version_default: str
    cpu_architecture: str
    ram_gb: int
    is_active: Optional[bool] = True

class DeviceCreate(DeviceBase):
    pass

class DeviceUpdate(BaseModel):
    manufacturer: Optional[str] = None
    model_name: Optional[str] = None
    device_code: Optional[str] = None
    screen_resolution: Optional[str] = None
    android_version_default: Optional[str] = None
    cpu_architecture: Optional[str] = None
    ram_gb: Optional[int] = None
    is_active: Optional[bool] = None

class Device(DeviceBase):
    id: int

    class Config:
        from_attributes = True


# --- Test Case Result Schemas ---
class TestCaseResultBase(BaseModel):
    test_case_name: str
    status: str  # passed, failed, skipped
    severity: str  # low, medium, high, critical
    duration_seconds: float
    error_message: Optional[str] = None
    stack_trace_excerpt: Optional[str] = None
    execution_order: int

class TestCaseResultCreate(TestCaseResultBase):
    pass

class TestCaseResult(TestCaseResultBase):
    id: int
    run_id: int
    created_at: datetime

    class Config:
        from_attributes = True


# --- Artifact Schemas ---
class ArtifactBase(BaseModel):
    artifact_type: str  # log, screenshot, report, crash_dump
    file_name: str
    mime_type: str
    generated_by_simulation: Optional[bool] = False
    notes: Optional[str] = None

class ArtifactCreate(ArtifactBase):
    file_path: str

class Artifact(ArtifactBase):
    id: int
    run_id: int
    file_path: str
    uploaded_at: datetime

    class Config:
        from_attributes = True


# --- Test Run Schemas ---
class TestRunBase(BaseModel):
    project_id: int
    device_id: int
    run_name: str
    android_version: str
    build_number: str
    environment_name: str
    status: Optional[str] = "draft"  # draft, queued, running, completed, failed, cancelled
    trigger_type: Optional[str] = "manual"  # manual, scheduled, imported

class TestRunCreate(TestRunBase):
    pass

class TestRunUpdate(BaseModel):
    run_name: Optional[str] = None
    android_version: Optional[str] = None
    build_number: Optional[str] = None
    environment_name: Optional[str] = None
    status: Optional[str] = None
    trigger_type: Optional[str] = None

class TestRun(TestRunBase):
    id: int
    requested_by_user_id: int
    started_at: Optional[datetime] = None
    completed_at: Optional[datetime] = None
    total_test_cases: int
    passed_count: int
    failed_count: int
    skipped_count: int
    average_case_duration_seconds: float
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True

# Extended details for TestRun
class TestRunDetail(TestRun):
    project: Project
    device: Device
    requested_by_user: UserBase
    test_case_results: List[TestCaseResult] = []
    artifacts: List[Artifact] = []

    class Config:
        from_attributes = True


# --- Dashboard Widgets Schemas ---
class TopDeviceStats(BaseModel):
    device_name: str
    failed_count: int
    total_count: int
    failure_rate: float

class TopAndroidVersionStats(BaseModel):
    android_version: str
    failed_count: int
    total_count: int
    failure_rate: float

class SeverityDistribution(BaseModel):
    severity: str
    count: int

class RunsByStatus(BaseModel):
    status: str
    count: int

class RecentFailedCase(BaseModel):
    id: int
    run_id: int
    run_name: str
    test_case_name: str
    status: str
    severity: str
    error_message: Optional[str]
    created_at: datetime

class ProjectSummary(BaseModel):
    project_id: int
    app_name: str
    total_runs: int
    pass_rate: float

class DashboardStats(BaseModel):
    total_runs: int
    completed_runs: int
    passed_count: int
    failed_count: int
    pass_rate_percentage: float
    average_duration_seconds: float
    top_failing_devices: List[TopDeviceStats]
    top_failing_versions: List[TopAndroidVersionStats]
    recent_failed_cases: List[RecentFailedCase]
    runs_by_status: List[RunsByStatus]
    severity_distribution: List[SeverityDistribution]
    project_summaries: List[ProjectSummary]

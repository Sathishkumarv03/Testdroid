from sqlalchemy import Column, Integer, String, Boolean, DateTime, Float, ForeignKey, Text
from sqlalchemy.orm import relationship
from datetime import datetime
from app.core.database import Base

class User(Base):
    __tablename__ = "users"
    
    id = Column(Integer, primary_key=True, index=True)
    username = Column(String, unique=True, index=True, nullable=False)
    email = Column(String, unique=True, index=True, nullable=False)
    hashed_password = Column(String, nullable=False)
    full_name = Column(String, nullable=False)
    role = Column(String, nullable=False)  # Admin, QA Engineer, Viewer
    is_active = Column(Boolean, default=True)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    # Relationships
    runs = relationship("TestRun", back_populates="requested_by_user")


class Project(Base):
    __tablename__ = "projects"
    
    id = Column(Integer, primary_key=True, index=True)
    app_name = Column(String, nullable=False)
    package_name = Column(String, unique=True, index=True, nullable=False)
    current_version = Column(String, nullable=False)
    description = Column(Text, nullable=True)
    team_name = Column(String, nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    # Relationships
    runs = relationship("TestRun", back_populates="project", cascade="all, delete-orphan")


class Device(Base):
    __tablename__ = "devices"
    
    id = Column(Integer, primary_key=True, index=True)
    manufacturer = Column(String, nullable=False)
    model_name = Column(String, nullable=False)
    device_code = Column(String, unique=True, index=True, nullable=False)
    screen_resolution = Column(String, nullable=False)
    android_version_default = Column(String, nullable=False)
    cpu_architecture = Column(String, nullable=False)
    ram_gb = Column(Integer, nullable=False)
    is_active = Column(Boolean, default=True)

    # Relationships
    runs = relationship("TestRun", back_populates="device")


class TestRun(Base):
    __tablename__ = "test_runs"
    
    id = Column(Integer, primary_key=True, index=True)
    project_id = Column(Integer, ForeignKey("projects.id", ondelete="CASCADE"), nullable=False)
    device_id = Column(Integer, ForeignKey("devices.id"), nullable=False)
    run_name = Column(String, nullable=False)
    requested_by_user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    android_version = Column(String, nullable=False)
    build_number = Column(String, nullable=False)
    environment_name = Column(String, nullable=False)
    status = Column(String, default="draft", nullable=False)  # draft, queued, running, completed, failed, cancelled
    trigger_type = Column(String, default="manual", nullable=False)  # manual, scheduled, imported
    started_at = Column(DateTime, nullable=True)
    completed_at = Column(DateTime, nullable=True)
    total_test_cases = Column(Integer, default=0)
    passed_count = Column(Integer, default=0)
    failed_count = Column(Integer, default=0)
    skipped_count = Column(Integer, default=0)
    average_case_duration_seconds = Column(Float, default=0.0)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    # Relationships
    project = relationship("Project", back_populates="runs")
    device = relationship("Device", back_populates="runs")
    requested_by_user = relationship("User", back_populates="runs")
    test_case_results = relationship("TestCaseResult", back_populates="run", cascade="all, delete-orphan")
    artifacts = relationship("Artifact", back_populates="run", cascade="all, delete-orphan")


class TestCaseResult(Base):
    __tablename__ = "test_case_results"
    
    id = Column(Integer, primary_key=True, index=True)
    run_id = Column(Integer, ForeignKey("test_runs.id", ondelete="CASCADE"), nullable=False)
    test_case_name = Column(String, nullable=False)
    status = Column(String, nullable=False)  # passed, failed, skipped
    severity = Column(String, nullable=False)  # low, medium, high, critical
    duration_seconds = Column(Float, nullable=False)
    error_message = Column(Text, nullable=True)
    stack_trace_excerpt = Column(Text, nullable=True)
    execution_order = Column(Integer, nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow)

    # Relationships
    run = relationship("TestRun", back_populates="test_case_results")


class Artifact(Base):
    __tablename__ = "artifacts"
    
    id = Column(Integer, primary_key=True, index=True)
    run_id = Column(Integer, ForeignKey("test_runs.id", ondelete="CASCADE"), nullable=False)
    artifact_type = Column(String, nullable=False)  # log, screenshot, report, crash_dump
    file_name = Column(String, nullable=False)
    file_path = Column(String, nullable=False)
    mime_type = Column(String, nullable=False)
    uploaded_at = Column(DateTime, default=datetime.utcnow)
    generated_by_simulation = Column(Boolean, default=False)
    notes = Column(Text, nullable=True)

    # Relationships
    run = relationship("TestRun", back_populates="artifacts")

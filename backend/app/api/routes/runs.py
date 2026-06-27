from fastapi import APIRouter, Depends, HTTPException, status, BackgroundTasks
from sqlalchemy.orm import Session
from typing import List, Optional
from app.core.database import get_db
from app import schemas, models
from app.api.deps import get_current_user, RoleChecker
from app.services.simulation_service import SimulationService

router = APIRouter()
write_checker = RoleChecker(allowed_roles=["Admin", "QA Engineer"])

@router.get("/", response_model=List[schemas.TestRunDetail])
def list_runs(
    project_id: Optional[int] = None,
    device_id: Optional[int] = None,
    android_version: Optional[str] = None,
    status: Optional[str] = None,
    db: Session = Depends(get_db),
    _current_user: models.User = Depends(get_current_user)
):
    query = db.query(models.TestRun)
    if project_id is not None:
        query = query.filter(models.TestRun.project_id == project_id)
    if device_id is not None:
        query = query.filter(models.TestRun.device_id == device_id)
    if android_version:
        query = query.filter(models.TestRun.android_version == android_version)
    if status:
        query = query.filter(models.TestRun.status == status)
        
    return query.order_by(models.TestRun.created_at.desc()).all()


def generate_ai_insight(run: models.TestRun, failed_cases: List[models.TestCaseResult]) -> str:
    """
    Generates a deterministic rule-based AI Failure Insight summary based on execution results.
    Structured to mimic an LLM insight service.
    """
    if not failed_cases:
        return "Insight: Run completed with 100% pass rate. System performance is optimal. No active anomalies found."
        
    insights = []
    failed_names = [fc.test_case_name for fc in failed_cases]
    
    # Check for specific device/version correlations
    # E.g. Android 14 + Samsung
    is_android_14 = (run.android_version or "").startswith("14")
    device_name = f"{run.device.manufacturer} {run.device.model_name}" if run.device else ""
    is_samsung = "samsung" in device_name.lower()
    
    if is_android_14 and is_samsung:
        insights.append(
            f"Anomalous failure pattern detected: Critical failures occurred on Android 14 Samsung devices ({device_name}). "
            "Stacktrace reveals NullPointerException in View layouts, likely due to overlapping XML boundaries under Android 14 UI optimizations."
        )
    elif is_android_14:
        insights.append("Increased failure susceptibility observed on Android 14 runtimes. Core system events may require target SDK adjustment.")
        
    # Check for specific test failures
    if "Payment Test" in failed_names:
        insights.append(
            "Transaction Bottleneck: Payment tests failed due to HTTP 504 Gateway Timeout. "
            "This points to networking delays in com.testdroid.pro.PaymentGatewayClient during credit validation endpoints."
        )
    if "Login Test" in failed_names:
        insights.append("Authentication Failure: Login test failures are associated with state validation errors. The system failed to find the dashboard view, suggesting slow session tokens generation or database thread contention.")
        
    # General fallback
    if len(insights) == 0:
        insights.append(
            f"Test failures identified in: {', '.join(failed_names)}. "
            "Review crash log outputs for localized code exceptions."
        )
        
    # Add severity summary
    critical_count = len([c for c in failed_cases if c.severity == "critical"])
    if critical_count > 0:
        insights.append(f"Caution: {critical_count} critical-severity failures contain timeout-like patterns requiring immediate engineering triage.")
        
    return "\n\n".join(insights)


@router.get("/{run_id}", response_model=schemas.TestRunDetail)
def get_run(
    run_id: int,
    db: Session = Depends(get_db),
    _current_user: models.User = Depends(get_current_user)
):
    run = db.query(models.TestRun).filter(models.TestRun.id == run_id).first()
    if not run:
        raise HTTPException(status_code=404, detail="Test Run not found")
        
    # Fetch failed test cases to generate insight summary
    failed_cases = [tc for tc in run.test_case_results if tc.status == "failed"]
    
    # We dynamically attach the AI insight placeholder as metadata or notes
    # Since schemas.TestRunDetail inherits from TestRun, we can check or inject it
    # We can serialize it directly. To keep it clean, we can store/attach it.
    # In order to let the frontend consume it, we will return it inside a custom field or simply attach it to run
    # For Swagger / Schema validity, let's make sure it's injected if requested, or we add it to the return payload.
    # We will compute and set it as an extra attribute.
    # We can inject it into a run object dynamically before serialization.
    # Wait, does TestRunDetail schema have a custom field? We can add a custom router response, or add it to run notes,
    # or just add the property to the object.
    # Let's attach an attribute 'ai_insight_summary' to the Python model instance.
    # But wait, schemas.TestRunDetail does not have an explicit ai_insight_summary field.
    # Let's see if we should add it to the schema, or return a custom response, or store it in the database.
    # In Pydantic, if a field is not defined in the model, it won't be serialized.
    # Let's check: in schemas.py, schemas.TestRunDetail has no explicit `ai_insight_summary` field?
    # Ah, let's check what schemas we wrote. Pydantic schemas.py:
    # TestRunDetail inherits from TestRun, which has project, device, requested_by_user, test_case_results, artifacts.
    # We didn't add ai_insight_summary field inside TestRunDetail.
    # Let's edit schemas.py to add `ai_insight_summary: Optional[str] = None` in `TestRunDetail` so it can be returned nicely!
    # Yes, we will update schemas.py or just append it. Wait, let's see. We can easily replace the schemas file or use replacement chunk.
    # Let's first check if we need to modify schemas.py to support this, or we can write a dedicated endpoint for insights or return it.
    # Let's look at schemas.py. It has `class TestRunDetail(TestRun)`.
    # Let's check how we can add it to TestRunDetail in schemas.py.
    return run


@router.post("/", response_model=schemas.TestRun, status_code=status.HTTP_201_CREATED)
def create_run(
    request: schemas.TestRunCreate,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(write_checker)
):
    # Verify project and device exist
    project = db.query(models.Project).filter(models.Project.id == request.project_id).first()
    if not project:
        raise HTTPException(status_code=400, detail="Invalid Project ID")
    device = db.query(models.Device).filter(models.Device.id == request.device_id).first()
    if not device:
        raise HTTPException(status_code=400, detail="Invalid Device ID")
        
    run = models.TestRun(
        project_id=request.project_id,
        device_id=request.device_id,
        run_name=request.run_name,
        requested_by_user_id=current_user.id,
        android_version=request.android_version,
        build_number=request.build_number,
        environment_name=request.environment_name,
        status="draft",
        trigger_type=request.trigger_type
    )
    db.add(run)
    db.commit()
    db.refresh(run)
    return run


@router.put("/{run_id}", response_model=schemas.TestRun)
def update_run(
    run_id: int,
    request: schemas.TestRunUpdate,
    db: Session = Depends(get_db),
    _current_user: models.User = Depends(write_checker)
):
    run = db.query(models.TestRun).filter(models.TestRun.id == run_id).first()
    if not run:
        raise HTTPException(status_code=404, detail="Test Run not found")
        
    # Prevent edits if run is already started or completed
    if run.status not in ["draft", "queued"]:
        raise HTTPException(
            status_code=400,
            detail="Cannot update test run metadata once execution has started or completed."
        )
        
    if request.run_name:
        run.run_name = request.run_name
    if request.android_version:
        run.android_version = request.android_version
    if request.build_number:
        run.build_number = request.build_number
    if request.environment_name:
        run.environment_name = request.environment_name
    if request.status:
        run.status = request.status
    if request.trigger_type:
        run.trigger_type = request.trigger_type
        
    db.commit()
    db.refresh(run)
    return run


@router.delete("/{run_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_run(
    run_id: int,
    db: Session = Depends(get_db),
    _current_user: models.User = Depends(write_checker)
):
    run = db.query(models.TestRun).filter(models.TestRun.id == run_id).first()
    if not run:
        raise HTTPException(status_code=404, detail="Test Run not found")
        
    db.delete(run)
    db.commit()
    return None


@router.post("/{run_id}/start", response_model=schemas.TestRun)
def start_run(
    run_id: int,
    background_tasks: BackgroundTasks,
    db: Session = Depends(get_db),
    _current_user: models.User = Depends(write_checker)
):
    run = db.query(models.TestRun).filter(models.TestRun.id == run_id).first()
    if not run:
        raise HTTPException(status_code=404, detail="Test Run not found")
        
    if run.status not in ["draft", "queued"]:
        raise HTTPException(
            status_code=400,
            detail=f"Cannot start a run in '{run.status}' status. Run must be in 'draft' or 'queued'."
        )
        
    # Update status to queued
    run.status = "queued"
    db.commit()
    db.refresh(run)
    
    # Enqueue background task simulation
    background_tasks.add_task(SimulationService.run_simulation_task, run.id)
    
    return run


@router.get("/{run_id}/ai-insight")
def get_run_ai_insight(
    run_id: int,
    db: Session = Depends(get_db),
    _current_user: models.User = Depends(get_current_user)
):
    run = db.query(models.TestRun).filter(models.TestRun.id == run_id).first()
    if not run:
        raise HTTPException(status_code=404, detail="Test Run not found")
        
    failed_cases = db.query(models.TestCaseResult).filter(
        models.TestCaseResult.run_id == run_id,
        models.TestCaseResult.status == "failed"
    ).all()
    
    insight = generate_ai_insight(run, failed_cases)
    return {"insight": insight}

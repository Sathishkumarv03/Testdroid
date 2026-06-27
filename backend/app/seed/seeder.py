import os
import sys
from datetime import datetime, timedelta
import random

# Add root folder to python path
sys.path.append(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))))

from app.core.database import SessionLocal, engine, Base
from app.core.security import get_password_hash
from app.models import User, Project, Device, TestRun, TestCaseResult, Artifact
from app.storage.storage_service import storage_service

TINY_PNG = b'\x89PNG\r\n\x1a\n\x00\x00\x00\rIHDR\x00\x00\x00\x01\x00\x00\x00\x01\x08\x06\x00\x00\x00\x1f\x15c4\x00\x00\x00\rIDATx\x9cc`\x00\x01\x00\x00\x05\x00\x01\r\n-\xb4\x00\x00\x00\x00IEND\xaeB`\x82'

def seed_data():
    print("Initializing database tables...")
    Base.metadata.create_all(bind=engine)
    
    db = SessionLocal()
    try:
        # 1. Seed Users
        print("Seeding users...")
        if db.query(User).count() == 0:
            users = [
                User(
                    username="admin",
                    email="admin@testdroid.pro",
                    hashed_password=get_password_hash("admin123"),
                    full_name="System Administrator",
                    role="Admin",
                    is_active=True
                ),
                User(
                    username="qa",
                    email="qa@testdroid.pro",
                    hashed_password=get_password_hash("qa123"),
                    full_name="QA Lead Engineer",
                    role="QA Engineer",
                    is_active=True
                ),
                User(
                    username="viewer",
                    email="viewer@testdroid.pro",
                    hashed_password=get_password_hash("viewer123"),
                    full_name="Product Manager Viewer",
                    role="Viewer",
                    is_active=True
                )
            ]
            db.add_all(users)
            db.commit()
        
        admin_user = db.query(User).filter(User.username == "admin").first()
        qa_user = db.query(User).filter(User.username == "qa").first()
        
        # 2. Seed Projects
        print("Seeding projects...")
        if db.query(Project).count() == 0:
            projects = [
                Project(
                    app_name="E-Commerce App",
                    package_name="com.testdroid.ecommerce",
                    current_version="1.4.2",
                    description="Main consumer-facing shopping application featuring search, product catalogs, and payments.",
                    team_name="Shopping Core"
                ),
                Project(
                    app_name="Rider Transit App",
                    package_name="com.testdroid.rider",
                    current_version="3.1.0",
                    description="Real-time logistics and transit mapping application for delivery personnel.",
                    team_name="Logistics Team"
                )
            ]
            db.add_all(projects)
            db.commit()
            
        ecommerce = db.query(Project).filter(Project.package_name == "com.testdroid.ecommerce").first()
        rider = db.query(Project).filter(Project.package_name == "com.testdroid.rider").first()
        
        # 3. Seed Devices
        print("Seeding devices...")
        if db.query(Device).count() == 0:
            devices = [
                Device(
                    manufacturer="Samsung",
                    model_name="Galaxy S23",
                    device_code="SM-S911B",
                    screen_resolution="1080x2340",
                    android_version_default="13",
                    cpu_architecture="ARM64-v8a",
                    ram_gb=8,
                    is_active=True
                ),
                Device(
                    manufacturer="Google",
                    model_name="Pixel 8 Pro",
                    device_code="Pixel-8-Pro",
                    screen_resolution="1344x2992",
                    android_version_default="14",
                    cpu_architecture="ARM64-v8a",
                    ram_gb=12,
                    is_active=True
                ),
                Device(
                    manufacturer="OnePlus",
                    model_name="OnePlus 11",
                    device_code="OP5155L1",
                    screen_resolution="1440x3216",
                    android_version_default="13",
                    cpu_architecture="ARM64-v8a",
                    ram_gb=16,
                    is_active=True
                ),
                Device(
                    manufacturer="Samsung",
                    model_name="Galaxy A54",
                    device_code="SM-A546B",
                    screen_resolution="1080x2340",
                    android_version_default="14",
                    cpu_architecture="ARM64-v8a",
                    ram_gb=6,
                    is_active=True
                )
            ]
            db.add_all(devices)
            db.commit()
            
        s23 = db.query(Device).filter(Device.device_code == "SM-S911B").first()
        pixel8 = db.query(Device).filter(Device.device_code == "Pixel-8-Pro").first()
        op11 = db.query(Device).filter(Device.device_code == "OP5155L1").first()
        a54 = db.query(Device).filter(Device.device_code == "SM-A546B").first()
        
        # 4. Seed Test Runs
        print("Seeding test runs...")
        if db.query(TestRun).count() == 0:
            test_suites = [
                {"name": "Login Test", "severity": "critical", "order": 1},
                {"name": "Signup Test", "severity": "high", "order": 2},
                {"name": "Search Test", "severity": "low", "order": 3},
                {"name": "Checkout Test", "severity": "high", "order": 4},
                {"name": "Payment Test", "severity": "critical", "order": 5},
                {"name": "Profile Update Test", "severity": "medium", "order": 6},
                {"name": "Notification Test", "severity": "medium", "order": 7}
            ]
            
            runs_to_create = [
                # E-Commerce Runs
                {
                    "project_id": ecommerce.id,
                    "device_id": s23.id,
                    "run_name": "Nightly Regression - Build #112",
                    "android_version": "13",
                    "build_number": "1.4.2-112",
                    "environment_name": "staging",
                    "status": "completed",
                    "trigger_type": "scheduled",
                    "days_ago": 5,
                    "should_fail": False
                },
                {
                    "project_id": ecommerce.id,
                    "device_id": a54.id,
                    "run_name": "Sanity Check - Build #113",
                    "android_version": "14",
                    "build_number": "1.4.2-113",
                    "environment_name": "staging",
                    "status": "failed",
                    "trigger_type": "manual",
                    "days_ago": 3,
                    "should_fail": True
                },
                {
                    "project_id": ecommerce.id,
                    "device_id": op11.id,
                    "run_name": "Release Candidate Check",
                    "android_version": "13",
                    "build_number": "1.4.2-rc1",
                    "environment_name": "production",
                    "status": "completed",
                    "trigger_type": "manual",
                    "days_ago": 2,
                    "should_fail": False
                },
                # Rider Runs
                {
                    "project_id": rider.id,
                    "device_id": pixel8.id,
                    "run_name": "Continuous Integration - Commit #a8f9d",
                    "android_version": "14",
                    "build_number": "3.1.0-a8f9d",
                    "environment_name": "staging",
                    "status": "completed",
                    "trigger_type": "imported",
                    "days_ago": 4,
                    "should_fail": False
                },
                {
                    "project_id": rider.id,
                    "device_id": a54.id,
                    "run_name": "Hotfix Validation - Maps Patch",
                    "android_version": "14",
                    "build_number": "3.1.0-hotfix",
                    "environment_name": "staging",
                    "status": "failed",
                    "trigger_type": "manual",
                    "days_ago": 1,
                    "should_fail": True
                },
                # Active/Pending Runs
                {
                    "project_id": ecommerce.id,
                    "device_id": pixel8.id,
                    "run_name": "Local Debug Run",
                    "android_version": "14",
                    "build_number": "1.4.3-debug",
                    "environment_name": "dev",
                    "status": "draft",
                    "trigger_type": "manual",
                    "days_ago": 0,
                    "should_fail": False
                },
                {
                    "project_id": rider.id,
                    "device_id": s23.id,
                    "run_name": "Scheduled Daily Run",
                    "android_version": "13",
                    "build_number": "3.1.1-daily",
                    "environment_name": "production",
                    "status": "queued",
                    "trigger_type": "scheduled",
                    "days_ago": 0,
                    "should_fail": False
                }
            ]
            
            for rc in runs_to_create:
                time_ago = datetime.utcnow() - timedelta(days=rc["days_ago"])
                
                run = TestRun(
                    project_id=rc["project_id"],
                    device_id=rc["device_id"],
                    run_name=rc["run_name"],
                    requested_by_user_id=qa_user.id,
                    android_version=rc["android_version"],
                    build_number=rc["build_number"],
                    environment_name=rc["environment_name"],
                    status=rc["status"],
                    trigger_type=rc["trigger_type"],
                    created_at=time_ago,
                    updated_at=time_ago
                )
                
                if rc["status"] in ["completed", "failed"]:
                    run.started_at = time_ago + timedelta(minutes=2)
                    run.completed_at = time_ago + timedelta(minutes=10)
                    run.total_test_cases = len(test_suites)
                    
                db.add(run)
                db.commit()
                db.refresh(run)
                
                if rc["status"] not in ["completed", "failed"]:
                    continue
                    
                # Generate case results
                passed = 0
                failed = 0
                skipped = 0
                total_dur = 0.0
                
                failed_names = []
                
                for idx, t in enumerate(test_suites):
                    duration = round(random.uniform(0.5, 3.5), 2)
                    total_dur += duration
                    
                    status = "passed"
                    err_msg = None
                    stack = None
                    
                    if rc["should_fail"]:
                        if t["name"] == "Payment Test":
                            status = "failed"
                            err_msg = "Payment gateway response timeout: HTTP 504 Gateway Timeout"
                            stack = (
                                "java.net.SocketTimeoutException: timeout\n"
                                "  at okio.Okio$3.newTimeoutException(Okio.java:230)\n"
                                "  at com.testdroid.pro.PaymentGatewayClient.charge(PaymentGatewayClient.java:120)"
                            )
                        elif t["name"] == "Login Test" and rc["device_id"] == a54.id:
                            status = "failed"
                            err_msg = "AssertionError: Expected home dashboard view, but found login screen. Overlapping layouts."
                            stack = (
                                "junit.framework.AssertionFailedError: Expected home dashboard view, but found login screen.\n"
                                "  at com.testdroid.pro.LoginTest.testLoginSuccess(LoginTest.java:45)"
                            )
                        elif t["name"] == "Notification Test" and idx % 2 == 0:
                            status = "skipped"
                            err_msg = "Skipped: Push token generation timed out."
                            
                    if status == "passed":
                        passed += 1
                    elif status == "failed":
                        failed += 1
                        failed_names.append(t["name"])
                    else:
                        skipped += 1
                        
                    tc_result = TestCaseResult(
                        run_id=run.id,
                        test_case_name=t["name"],
                        status=status,
                        severity=t["severity"],
                        duration_seconds=duration,
                        error_message=err_msg,
                        stack_trace_excerpt=stack,
                        execution_order=t["order"],
                        created_at=run.started_at + timedelta(seconds=idx*5)
                    )
                    db.add(tc_result)
                    
                run.passed_count = passed
                run.failed_count = failed
                run.skipped_count = skipped
                run.average_case_duration_seconds = round(total_dur / len(test_suites), 2)
                db.commit()
                
                # Save mock files in storage and add to Artifacts DB
                log_content = f"--- Simulated Log for {run.run_name} ---\nPassed: {passed}, Failed: {failed}, Skipped: {skipped}\n".encode('utf-8')
                log_path = storage_service.save_artifact(run.id, "execution_log.txt", log_content)
                db.add(Artifact(
                    run_id=run.id,
                    artifact_type="log",
                    file_name="execution_log.txt",
                    file_path=log_path,
                    mime_type="text/plain",
                    generated_by_simulation=True,
                    notes="Automated run execution log."
                ))
                
                screenshot_path = storage_service.save_artifact(run.id, "failure_screenshot.png", TINY_PNG)
                db.add(Artifact(
                    run_id=run.id,
                    artifact_type="screenshot",
                    file_name="failure_screenshot.png",
                    file_path=screenshot_path,
                    mime_type="image/png",
                    generated_by_simulation=True,
                    notes="Execution snapshot."
                ))
                
                if failed > 0:
                    crash_content = f"FATAL EXCEPTION in: {', '.join(failed_names)}\nProcess: com.testdroid.pro, PID: 12493\n".encode('utf-8')
                    crash_path = storage_service.save_artifact(run.id, "crash_dump.txt", crash_content)
                    db.add(Artifact(
                        run_id=run.id,
                        artifact_type="crash_dump",
                        file_name="crash_dump.txt",
                        file_path=crash_path,
                        mime_type="text/plain",
                        generated_by_simulation=True,
                        notes="Automated crash report."
                    ))
                    
                db.commit()
                
        print("Database seeding completed successfully.")
        
    except Exception as e:
        print(f"Error seeding database: {e}")
        db.rollback()
    finally:
        db.close()

if __name__ == "__main__":
    seed_data()

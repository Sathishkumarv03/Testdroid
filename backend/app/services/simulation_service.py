import time
import random
from datetime import datetime
from sqlalchemy.orm import Session
from app.core.database import SessionLocal
from app.models import TestRun, TestCaseResult, Artifact, Device, Project
from app.storage.storage_service import storage_service

# Tiny 1x1 transparent PNG bytes for mock screenshots
TINY_PNG = b'\x89PNG\r\n\x1a\n\x00\x00\x00\rIHDR\x00\x00\x00\x01\x00\x00\x00\x01\x08\x06\x00\x00\x00\x1f\x15c4\x00\x00\x00\rIDATx\x9cc`\x00\x01\x00\x00\x05\x00\x01\r\n-\xb4\x00\x00\x00\x00IEND\xaeB`\x82'

class SimulationService:
    @staticmethod
    def run_simulation_task(run_id: int):
        """
        Runs the simulation in a background thread.
        Opens its own DB session to avoid session closure conflicts.
        """
        db: Session = SessionLocal()
        try:
            # 1. Fetch the run
            run = db.query(TestRun).filter(TestRun.id == run_id).first()
            if not run or run.status not in ["draft", "queued", "running"]:
                return
            
            # Transition to running
            run.status = "running"
            run.started_at = datetime.utcnow()
            db.commit()
            
            # Simulate device boot and app installation delay
            time.sleep(3)
            
            # Fetch device and project details to inject deterministic failures
            device = db.query(Device).filter(Device.id == run.device_id).first()
            project = db.query(Project).filter(Project.id == run.project_id).first()
            
            manufacturer = (device.manufacturer or "").lower() if device else ""
            android_ver = (run.android_version or "14")
            
            # Decide if this run will fail based on deterministic conditions
            # Condition 1: Android 14 + Samsung = Higher failure rate (75%)
            # Condition 2: Payment failures (40% random)
            # Condition 3: Random failure rate for others
            is_android_14 = android_ver.startswith("14")
            is_samsung = "samsung" in manufacturer
            
            run_failure_chance = 0.25
            if is_android_14 and is_samsung:
                run_failure_chance = 0.80
            elif is_android_14:
                run_failure_chance = 0.50
            
            should_fail = random.random() < run_failure_chance
            
            # Define standard test suites
            test_suites = [
                {"name": "Login Test", "severity": "critical", "order": 1},
                {"name": "Signup Test", "severity": "high", "order": 2},
                {"name": "Search Test", "severity": "low", "order": 3},
                {"name": "Checkout Test", "severity": "high", "order": 4},
                {"name": "Payment Test", "severity": "critical", "order": 5},
                {"name": "Profile Update Test", "severity": "medium", "order": 6},
                {"name": "Notification Test", "severity": "medium", "order": 7}
            ]
            
            results = []
            log_lines = [
                "--- TestDroid Android Sim Execution Log ---",
                f"Date: {datetime.utcnow().isoformat()}",
                f"Device: {device.manufacturer if device else 'Unknown'} {device.model_name if device else 'Device'} (Android {run.android_version})",
                f"Target App: {project.app_name if project else 'Unknown'} ({project.package_name if project else 'unknown.package'}) Version: {run.build_number}",
                "Initializing ADB connection...",
                "Device authorized. Mounting test package...",
                "Running instrumentation runner: android.support.test.runner.AndroidJUnitRunner",
                "------------------------------------------"
            ]
            
            passed = 0
            failed = 0
            skipped = 0
            total_duration = 0.0
            
            failed_case_details = []
            
            for t in test_suites:
                log_lines.append(f"START: {t['name']} [Severity: {t['severity']}]")
                duration = round(random.uniform(0.5, 3.5), 2)
                total_duration += duration
                
                # Determine status
                status = "passed"
                err_msg = None
                stack_trace = None
                
                # If the run should fail, let's select a couple of tests to fail
                if should_fail:
                    if t['name'] == "Payment Test" and (random.random() < 0.8 or is_android_14):
                        status = "failed"
                        err_msg = "Payment gateway response timeout: HTTP 504 Gateway Timeout"
                        stack_trace = (
                            "java.net.SocketTimeoutException: timeout\n"
                            "  at okio.Okio$3.newTimeoutException(Okio.java:230)\n"
                            "  at okio.AsyncTimeout.exit(AsyncTimeout.java:285)\n"
                            "  at okio.AsyncTimeout$2.read(AsyncTimeout.java:241)\n"
                            "  at okio.RealBufferedSource.indexOf(RealBufferedSource.java:355)\n"
                            "  at okhttp3.internal.http1.Http1Codec.readHeaderLine(Http1Codec.java:215)\n"
                            "  at okhttp3.internal.http1.Http1Codec.readResponseHeaders(Http1Codec.java:189)\n"
                            "  at okhttp3.internal.http.CallServerInterceptor.intercept(CallServerInterceptor.java:88)\n"
                            "  at okhttp3.internal.http.RealInterceptorChain.proceed(RealInterceptorChain.java:147)"
                        )
                    elif t['name'] == "Login Test" and is_samsung and is_android_14:
                        status = "failed"
                        err_msg = "AssertionError: Expected home dashboard view, but found login screen. Screen layout overlapping on Android 14."
                        stack_trace = (
                            "junit.framework.AssertionFailedError: Expected home dashboard view, but found login screen.\n"
                            "  at junit.framework.Assert.fail(Assert.java:50)\n"
                            "  at junit.framework.Assert.assertTrue(Assert.java:20)\n"
                            "  at com.testdroid.pro.LoginTest.testLoginSuccess(LoginTest.java:45)\n"
                            "  at java.lang.reflect.Method.invoke(Native Method)\n"
                            "  at android.support.test.internal.runner.junit3.AndroidJUnit3TestCase.runMethod(AndroidJUnit3TestCase.java:148)"
                        )
                    elif t['name'] == "Notification Test" and random.random() < 0.4:
                        status = "skipped"
                        err_msg = "Skipped: Push token not generated within time limit."
                
                # Random skip chance for skipped status if not already failed
                if status == "passed" and random.random() < 0.05:
                    status = "skipped"
                    err_msg = "Skipped due to missing feature flag."
                
                if status == "passed":
                    passed += 1
                    log_lines.append(f"SUCCESS: {t['name']} completed in {duration}s")
                elif status == "failed":
                    failed += 1
                    log_lines.append(f"FAILURE: {t['name']} failed in {duration}s. Error: {err_msg}")
                    failed_case_details.append(t['name'])
                else:
                    skipped += 1
                    log_lines.append(f"SKIPPED: {t['name']} - {err_msg}")
                
                # Save test case result
                case_result = TestCaseResult(
                    run_id=run.id,
                    test_case_name=t['name'],
                    status=status,
                    severity=t['severity'],
                    duration_seconds=duration,
                    error_message=err_msg,
                    stack_trace_excerpt=stack_trace,
                    execution_order=t['order']
                )
                db.add(case_result)
                results.append(case_result)
            
            # Generate logs artifact
            log_lines.append("------------------------------------------")
            log_lines.append(f"Execution complete. Passed: {passed}, Failed: {failed}, Skipped: {skipped}")
            log_lines.append(f"Total simulated time: {total_duration}s")
            log_content = "\n".join(log_lines).encode('utf-8')
            
            log_path = storage_service.save_artifact(run.id, "execution_log.txt", log_content)
            db.add(Artifact(
                run_id=run.id,
                artifact_type="log",
                file_name="execution_log.txt",
                file_path=log_path,
                mime_type="text/plain",
                generated_by_simulation=True,
                notes="Simulated execution log generated by system."
            ))
            
            # Generate screenshot artifact
            screenshot_path = storage_service.save_artifact(run.id, "failure_screenshot.png", TINY_PNG)
            db.add(Artifact(
                run_id=run.id,
                artifact_type="screenshot",
                file_name="failure_screenshot.png",
                file_path=screenshot_path,
                mime_type="image/png",
                generated_by_simulation=True,
                notes="Simulated failure screenshot."
            ))
            
            # Generate crash log if there are failures
            if failed > 0:
                crash_lines = [
                    "--- Android App Crash Dump ---",
                    f"Timestamp: {datetime.utcnow().isoformat()}",
                    f"Run Name: {run.run_name}",
                    f"Failures identified in: {', '.join(failed_case_details)}",
                    "Stacktrace Summary:",
                    "FATAL EXCEPTION: main",
                    "Process: com.testdroid.pro, PID: 12493",
                ]
                if is_android_14 and is_samsung:
                    crash_lines.append("Reason: java.lang.NullPointerException: Attempt to invoke virtual method 'void android.view.View.setBackground(android.graphics.drawable.Drawable)' on a null object reference")
                else:
                    crash_lines.append("Reason: java.net.SocketTimeoutException: Read timed out during gateway network operation")
                
                crash_content = "\n".join(crash_lines).encode('utf-8')
                crash_path = storage_service.save_artifact(run.id, "crash_dump.txt", crash_content)
                db.add(Artifact(
                    run_id=run.id,
                    artifact_type="crash_dump",
                    file_name="crash_dump.txt",
                    file_path=crash_path,
                    mime_type="text/plain",
                    generated_by_simulation=True,
                    notes="Auto-generated crash log for debugging."
                ))
            
            # Update run metrics
            run.status = "failed" if failed > 0 else "completed"
            run.completed_at = datetime.utcnow()
            run.total_test_cases = len(test_suites)
            run.passed_count = passed
            run.failed_count = failed
            run.skipped_count = skipped
            run.average_case_duration_seconds = round(total_duration / len(test_suites), 2)
            
            db.commit()
            
        except Exception as e:
            db.rollback()
            # If crash, set run status as failed
            run = db.query(TestRun).filter(TestRun.id == run_id).first()
            if run:
                run.status = "failed"
                db.commit()
            print(f"Error executing run simulation: {e}")
        finally:
            db.close()

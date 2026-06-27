from sqlalchemy import func, desc, case
from sqlalchemy.orm import Session
from typing import Optional, List
from datetime import datetime
from app.models import TestRun, TestCaseResult, Device, Project
from app.schemas import (
    DashboardStats, TopDeviceStats, TopAndroidVersionStats,
    SeverityDistribution, RunsByStatus, RecentFailedCase,
    ProjectSummary
)

class DashboardService:
    @staticmethod
    def get_stats(
        db: Session,
        project_id: Optional[int] = None,
        device_id: Optional[int] = None,
        android_version: Optional[str] = None,
        status: Optional[str] = None,
        start_date: Optional[datetime] = None,
        end_date: Optional[datetime] = None
    ) -> DashboardStats:
        # 1. Base Query for Test Runs
        query = db.query(TestRun)
        
        # Apply filters
        if project_id is not None:
            query = query.filter(TestRun.project_id == project_id)
        if device_id is not None:
            query = query.filter(TestRun.device_id == device_id)
        if android_version:
            query = query.filter(TestRun.android_version == android_version)
        if status:
            query = query.filter(TestRun.status == status)
        if start_date:
            query = query.filter(TestRun.created_at >= start_date)
        if end_date:
            query = query.filter(TestRun.created_at <= end_date)
            
        filtered_runs = query.all()
        run_ids = [r.id for r in filtered_runs]
        
        total_runs = len(filtered_runs)
        completed_runs = len([r for r in filtered_runs if r.status in ["completed", "failed"]])
        passed_runs_count = len([r for r in filtered_runs if r.status == "completed"])
        failed_runs_count = len([r for r in filtered_runs if r.status == "failed"])
        
        pass_rate_percentage = 0.0
        if completed_runs > 0:
            pass_rate_percentage = round((passed_runs_count / completed_runs) * 100, 2)
            
        durations = [r.average_case_duration_seconds for r in filtered_runs if r.status in ["completed", "failed"]]
        average_duration = round(sum(durations) / len(durations), 2) if durations else 0.0
        
        # 2. Runs by Status
        status_counts = (
            db.query(TestRun.status, func.count(TestRun.id))
            .filter(TestRun.id.in_(run_ids) if run_ids else True)
            .group_by(TestRun.status)
            .all()
        ) if total_runs > 0 else []
        runs_by_status = [RunsByStatus(status=s, count=c) for s, c in status_counts]
        
        # 3. Top Failing Devices
        device_stats_query = (
            db.query(
                Device.id,
                Device.manufacturer,
                Device.model_name,
                func.count(TestRun.id).label("total"),
                func.sum(case((TestRun.status == "failed", 1), else_=0)).label("failed")
            )
            .join(TestRun, TestRun.device_id == Device.id)
        )
        if run_ids:
            device_stats_query = device_stats_query.filter(TestRun.id.in_(run_ids))
        device_stats = (
            device_stats_query.group_by(Device.id, Device.manufacturer, Device.model_name)
            .order_by(desc("failed"))
            .limit(5)
            .all()
        )
        
        top_failing_devices = []
        for dev_id, mfg, model, tot, fail in device_stats:
            fail_val = int(fail or 0)
            tot_val = int(tot or 0)
            rate = round((fail_val / tot_val) * 100, 2) if tot_val > 0 else 0.0
            top_failing_devices.append(
                TopDeviceStats(
                    device_name=f"{mfg} {model}",
                    failed_count=fail_val,
                    total_count=tot_val,
                    failure_rate=rate
                )
            )
            
        # 4. Top Failing Android Versions
        ver_stats_query = (
            db.query(
                TestRun.android_version,
                func.count(TestRun.id).label("total"),
                func.sum(case((TestRun.status == "failed", 1), else_=0)).label("failed")
            )
        )
        if run_ids:
            ver_stats_query = ver_stats_query.filter(TestRun.id.in_(run_ids))
        ver_stats = (
            ver_stats_query.group_by(TestRun.android_version)
            .order_by(desc("failed"))
            .limit(5)
            .all()
        )
        
        top_failing_versions = []
        for aver, tot, fail in ver_stats:
            fail_val = int(fail or 0)
            tot_val = int(tot or 0)
            rate = round((fail_val / tot_val) * 100, 2) if tot_val > 0 else 0.0
            top_failing_versions.append(
                TopAndroidVersionStats(
                    android_version=aver,
                    failed_count=fail_val,
                    total_count=tot_val,
                    failure_rate=rate
                )
            )
            
        # 5. Recent Failed Test Cases
        failed_cases_query = (
            db.query(TestCaseResult)
            .join(TestRun, TestCaseResult.run_id == TestRun.id)
            .filter(TestCaseResult.status == "failed")
        )
        if run_ids:
            failed_cases_query = failed_cases_query.filter(TestCaseResult.run_id.in_(run_ids))
        failed_cases = (
            failed_cases_query.order_by(desc(TestCaseResult.created_at))
            .limit(5)
            .all()
        )
        
        recent_failed_cases = []
        for fc in failed_cases:
            run_obj = db.query(TestRun).filter(TestRun.id == fc.run_id).first()
            recent_failed_cases.append(
                RecentFailedCase(
                    id=fc.id,
                    run_id=fc.run_id,
                    run_name=run_obj.run_name if run_obj else "Unknown",
                    test_case_name=fc.test_case_name,
                    status=fc.status,
                    severity=fc.severity,
                    error_message=fc.error_message,
                    created_at=fc.created_at
                )
            )
            
        # 6. Failure Severity Distribution
        severity_query = (
            db.query(TestCaseResult.severity, func.count(TestCaseResult.id))
            .filter(TestCaseResult.status == "failed")
        )
        if run_ids:
            severity_query = severity_query.filter(TestCaseResult.run_id.in_(run_ids))
        severity_counts = (
            severity_query.group_by(TestCaseResult.severity)
            .all()
        )
        severity_distribution = [SeverityDistribution(severity=s, count=c) for s, c in severity_counts]
        
        # 7. Project Summaries
        proj_stats_query = (
            db.query(
                Project.id,
                Project.app_name,
                func.count(TestRun.id).label("total"),
                func.sum(case((TestRun.status == "completed", 1), else_=0)).label("passed"),
                func.sum(case((TestRun.status.in_(["completed", "failed"]), 1), else_=0)).label("completed_runs")
            )
            .join(TestRun, TestRun.project_id == Project.id)
        )
        if run_ids:
            proj_stats_query = proj_stats_query.filter(TestRun.id.in_(run_ids))
        proj_stats = (
            proj_stats_query.group_by(Project.id, Project.app_name)
            .all()
        )
        
        project_summaries = []
        for pid, name, tot, pass_c, comp_c in proj_stats:
            pass_val = int(pass_c or 0)
            comp_val = int(comp_c or 0)
            rate = round((pass_val / comp_val) * 100, 2) if comp_val > 0 else 0.0
            project_summaries.append(
                ProjectSummary(
                    project_id=pid,
                    app_name=name,
                    total_runs=int(tot or 0),
                    pass_rate=rate
                )
            )
            
        return DashboardStats(
            total_runs=total_runs,
            completed_runs=completed_runs,
            passed_count=passed_runs_count,
            failed_count=failed_runs_count,
            pass_rate_percentage=pass_rate_percentage,
            average_duration_seconds=average_duration,
            top_failing_devices=top_failing_devices,
            top_failing_versions=top_failing_versions,
            recent_failed_cases=recent_failed_cases,
            runs_by_status=runs_by_status,
            severity_distribution=severity_distribution,
            project_summaries=project_summaries
        )

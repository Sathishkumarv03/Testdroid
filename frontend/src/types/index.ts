export interface User {
  id: number;
  username: string;
  email: string;
  full_name: string;
  role: 'Admin' | 'QA Engineer' | 'Viewer';
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface Project {
  id: number;
  app_name: string;
  package_name: string;
  current_version: string;
  description?: string;
  team_name: string;
  created_at: string;
  updated_at: string;
}

export interface Device {
  id: number;
  manufacturer: string;
  model_name: string;
  device_code: string;
  screen_resolution: string;
  android_version_default: string;
  cpu_architecture: string;
  ram_gb: number;
  is_active: boolean;
}

export interface TestCaseResult {
  id: number;
  run_id: number;
  test_case_name: string;
  status: 'passed' | 'failed' | 'skipped';
  severity: 'low' | 'medium' | 'high' | 'critical';
  duration_seconds: number;
  error_message?: string;
  stack_trace_excerpt?: string;
  execution_order: number;
  created_at: string;
}

export interface Artifact {
  id: number;
  run_id: number;
  artifact_type: 'log' | 'screenshot' | 'report' | 'crash_dump';
  file_name: string;
  file_path: string;
  mime_type: string;
  uploaded_at: string;
  generated_by_simulation: boolean;
  notes?: string;
}

export interface TestRun {
  id: number;
  project_id: number;
  device_id: number;
  run_name: string;
  requested_by_user_id: number;
  android_version: string;
  build_number: string;
  environment_name: string;
  status: 'draft' | 'queued' | 'running' | 'completed' | 'failed' | 'cancelled';
  trigger_type: 'manual' | 'scheduled' | 'imported';
  started_at?: string;
  completed_at?: string;
  total_test_cases: number;
  passed_count: number;
  failed_count: number;
  skipped_count: number;
  average_case_duration_seconds: number;
  created_at: string;
  updated_at: string;
}

export interface TestRunDetail extends TestRun {
  project: Project;
  device: Device;
  requested_by_user: Pick<User, 'username' | 'email' | 'full_name' | 'role'>;
  test_case_results: TestCaseResult[];
  artifacts: Artifact[];
}

export interface TopDeviceStats {
  device_name: string;
  failed_count: number;
  total_count: number;
  failure_rate: number;
}

export interface TopAndroidVersionStats {
  android_version: string;
  failed_count: number;
  total_count: number;
  failure_rate: number;
}

export interface SeverityDistribution {
  severity: string;
  count: number;
}

export interface RunsByStatus {
  status: string;
  count: number;
}

export interface RecentFailedCase {
  id: number;
  run_id: number;
  run_name: string;
  test_case_name: string;
  status: string;
  severity: string;
  error_message?: string;
  created_at: string;
}

export interface ProjectSummary {
  project_id: number;
  app_name: string;
  total_runs: number;
  pass_rate: number;
}

export interface DashboardStats {
  total_runs: number;
  completed_runs: number;
  passed_count: number;
  failed_count: number;
  pass_rate_percentage: number;
  average_duration_seconds: number;
  top_failing_devices: TopDeviceStats[];
  top_failing_versions: TopAndroidVersionStats[];
  recent_failed_cases: RecentFailedCase[];
  runs_by_status: RunsByStatus[];
  severity_distribution: SeverityDistribution[];
  project_summaries: ProjectSummary[];
}

import React, { useState, useRef } from 'react';
import { useParams, Link, useOutletContext } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '../api/client';
import type { TestRunDetail, User } from '../types';
import { 
  ArrowLeft, 
  Play, 
  Sparkles, 
  Terminal, 
  Image as ImageIcon, 
  FileText, 
  AlertOctagon, 
  UploadCloud, 
  Download, 
  Trash2, 
  SlidersHorizontal,
  ChevronDown,
  ChevronUp,
  FileCheck2,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  AlertCircle,
  X
} from 'lucide-react';

export default function RunDetails() {
  const { id } = useParams<{ id: string }>();
  const { user } = useOutletContext<{ user: User }>();
  const queryClient = useQueryClient();
  const fileInputRef = useRef<HTMLInputElement>(null);

  // States
  const [filterStatus, setFilterStatus] = useState<string>('');
  const [filterSeverity, setFilterSeverity] = useState<string>('');
  const [expandedCaseId, setExpandedCaseId] = useState<number | null>(null);
  const [uploadType, setUploadType] = useState<string>('report');
  const [uploadNotes, setUploadNotes] = useState<string>('');
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [screenshotPreview, setScreenshotPreview] = useState<string | null>(null);

  // 1. Fetch test run details (Poll if queued/running)
  const { data: run, isLoading } = useQuery<TestRunDetail>({
    queryKey: ['run-detail', id],
    queryFn: async () => {
      const res = await api.get(`/runs/${id}`);
      return res.data;
    },
    refetchInterval: (query) => {
      const data = query.state.data as TestRunDetail | undefined;
      return (data?.status === 'queued' || data?.status === 'running') ? 2000 : false;
    }
  });

  // 2. Fetch AI Insights placeholder dynamically when run finishes
  const { data: aiInsight, isLoading: loadingInsight } = useQuery<{ insight: string }>({
    queryKey: ['run-ai-insight', id],
    queryFn: async () => {
      const res = await api.get(`/runs/${id}/ai-insight`);
      return res.data;
    },
    enabled: !!run && (run.status === 'completed' || run.status === 'failed')
  });

  // 3. Start Run Mutation
  const startRunMutation = useMutation({
    mutationFn: () => api.post(`/runs/${id}/start`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['run-detail', id] });
    }
  });

  // 4. Artifact upload handling
  const handleUploadArtifact = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!fileInputRef.current?.files?.[0]) {
      setUploadError('Please select a file to upload.');
      return;
    }

    setUploading(true);
    setUploadError(null);

    const file = fileInputRef.current.files[0];
    const formData = new FormData();
    formData.append('file', file);
    formData.append('artifact_type', uploadType);
    if (uploadNotes) formData.append('notes', uploadNotes);

    try {
      await api.post(`/artifacts/upload/${id}`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      queryClient.invalidateQueries({ queryKey: ['run-detail', id] });
      setUploadNotes('');
      if (fileInputRef.current) fileInputRef.current.value = '';
    } catch (err: any) {
      console.error(err);
      setUploadError(err.response?.data?.detail || 'Failed to upload artifact.');
    } finally {
      setUploading(false);
    }
  };

  // 5. Artifact delete mutation
  const deleteArtifactMutation = useMutation({
    mutationFn: (artifactId: number) => api.delete(`/artifacts/${artifactId}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['run-detail', id] });
    }
  });

  if (isLoading) {
    return (
      <div className="flex h-96 items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-brand-500 border-t-transparent"></div>
      </div>
    );
  }

  if (!run) {
    return (
      <div className="glass-panel p-8 text-center text-red-400 flex items-center justify-center gap-2">
        <AlertOctagon className="h-5 w-5" />
        Test Run configuration not found.
      </div>
    );
  }

  const canWrite = user?.role === 'Admin' || user?.role === 'QA Engineer';

  // Status Styling Helpers
  const statusBadges = {
    draft: 'bg-gray-800 text-gray-400 border-gray-700/60',
    queued: 'bg-violet-500/10 text-violet-400 border-violet-500/20',
    running: 'bg-brand-500/10 text-brand-400 border-brand-500/20 animate-pulse',
    completed: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20',
    failed: 'bg-red-500/10 text-red-400 border-red-500/20',
    cancelled: 'bg-amber-500/10 text-amber-400 border-amber-500/20',
  };

  const caseStatusIcons = {
    passed: <CheckCircle2 className="h-4.5 w-4.5 text-emerald-400 flex-shrink-0" />,
    failed: <XCircle className="h-4.5 w-4.5 text-red-400 flex-shrink-0" />,
    skipped: <AlertTriangle className="h-4.5 w-4.5 text-amber-500 flex-shrink-0" />,
  };

  const caseSeverityBadges = {
    low: 'bg-gray-800 text-gray-400',
    medium: 'bg-blue-500/10 text-blue-400 border-blue-500/20',
    high: 'bg-orange-500/10 text-orange-400 border-orange-500/20',
    critical: 'bg-red-500/10 text-red-400 border-red-500/20',
  };

  const artifactIcons = {
    log: <Terminal className="h-4 w-4 text-brand-400" />,
    screenshot: <ImageIcon className="h-4 w-4 text-emerald-400" />,
    report: <FileText className="h-4 w-4 text-purple-400" />,
    crash_dump: <AlertOctagon className="h-4 w-4 text-red-400" />,
  };

  // Filter test cases
  const filteredCases = run.test_case_results.filter(c => {
    if (filterStatus && c.status !== filterStatus) return false;
    if (filterSeverity && c.severity !== filterSeverity) return false;
    return true;
  });

  return (
    <div>
      {/* Back Button */}
      <Link to="/runs" className="inline-flex items-center gap-1.5 text-xs text-gray-400 hover:text-white mb-6 transition-colors">
        <ArrowLeft className="h-4 w-4" />
        Back to Test Runs
      </Link>

      {/* Main Header & Actions */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 mb-8">
        <div>
          <div className="flex items-center gap-3">
            <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase border ${statusBadges[run.status]}`}>
              {run.status}
            </span>
            <span className="text-xs text-gray-500">Run ID: #{run.id}</span>
          </div>
          <h1 className="text-2xl font-extrabold text-white mt-2">{run.run_name}</h1>
          <p className="text-xs text-gray-400 mt-1">
            Application: <strong className="text-gray-200">{run.project.app_name} ({run.project.package_name})</strong> • Build: <strong className="text-gray-200">{run.build_number}</strong>
          </p>
        </div>

        {/* Trigger Simulation Button */}
        {canWrite && (run.status === 'draft' || run.status === 'queued') && (
          <button
            onClick={() => startRunMutation.mutate()}
            disabled={run.status === 'queued' || startRunMutation.isPending}
            className="flex items-center gap-2 rounded-lg bg-brand-600 hover:bg-brand-500 text-white px-5 py-3 text-xs font-bold tracking-wide transition-all shadow-lg shadow-brand-500/10"
          >
            {run.status === 'queued' || startRunMutation.isPending ? (
              <>
                <div className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent"></div>
                Queuing Simulation...
              </>
            ) : (
              <>
                <Play className="h-4 w-4 fill-white" />
                Start Test Run
              </>
            )}
          </button>
        )}
      </div>

      {/* Grid: 3 Columns for Details, 1 Column for upload */}
      <div className="grid grid-cols-1 xl:grid-cols-4 gap-8">
        {/* Main Details and Results */}
        <div className="xl:col-span-3 space-y-8">
          
          {/* Metadata Grid */}
          <div className="glass-panel p-6 grid grid-cols-2 md:grid-cols-4 gap-6">
            <div>
              <p className="text-[10px] font-semibold text-gray-500 uppercase tracking-wider">Device Profile</p>
              <p className="text-sm font-bold text-white mt-1">{run.device.manufacturer} {run.device.model_name}</p>
              <span className="text-[10px] text-gray-400 font-mono">Serial: {run.device.device_code}</span>
            </div>
            <div>
              <p className="text-[10px] font-semibold text-gray-500 uppercase tracking-wider">Target Android OS</p>
              <p className="text-sm font-bold text-white mt-1">Android {run.android_version}</p>
              <span className="text-[10px] text-gray-400">Arch: {run.device.cpu_architecture}</span>
            </div>
            <div>
              <p className="text-[10px] font-semibold text-gray-500 uppercase tracking-wider">Requested By</p>
              <p className="text-sm font-bold text-white mt-1">{run.requested_by_user.full_name}</p>
              <span className="text-[10px] text-gray-400">Role: {run.requested_by_user.role}</span>
            </div>
            <div>
              <p className="text-[10px] font-semibold text-gray-500 uppercase tracking-wider">Execution Time</p>
              {run.started_at ? (
                <>
                  <p className="text-xs font-semibold text-white mt-1">
                    {new Date(run.started_at).toLocaleTimeString()} - {run.completed_at ? new Date(run.completed_at).toLocaleTimeString() : 'Active'}
                  </p>
                  <span className="text-[10px] text-gray-400">Date: {new Date(run.created_at).toLocaleDateString()}</span>
                </>
              ) : (
                <p className="text-xs text-gray-500 mt-1.5">Awaiting trigger</p>
              )}
            </div>
          </div>

          {/* Simulation Progress bar for active runs */}
          {run.status === 'running' && (
            <div className="glass-panel p-6 text-center">
              <div className="flex justify-between text-xs text-brand-400 mb-2">
                <span className="font-semibold flex items-center gap-1">
                  <span className="h-1.5 w-1.5 rounded-full bg-brand-400 animate-ping"></span>
                  Executing Appium Test Suite Simulation...
                </span>
                <span>Initializing and installing APK package</span>
              </div>
              <div className="w-full bg-gray-800 h-2 rounded-full overflow-hidden border border-gray-700/50">
                <div className="h-full bg-brand-500 rounded-full animate-[shimmer_2s_infinite] bg-[linear-gradient(90deg,rgba(12,133,233,1)_0%,rgba(99,102,241,1)_50%,rgba(12,133,233,1)_100%)] bg-[length:200%_auto]" style={{ width: '60%' }}></div>
              </div>
            </div>
          )}

          {/* Summary Metric Cards */}
          {(run.status === 'completed' || run.status === 'failed') && (
            <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
              <div className="glass-card p-5 border-l-4 border-l-brand-500">
                <span className="text-[10px] font-semibold text-gray-500 uppercase tracking-wider">Total Test Cases</span>
                <p className="text-2xl font-black text-white mt-1">{run.total_test_cases}</p>
              </div>
              <div className="glass-card p-5 border-l-4 border-l-emerald-500">
                <span className="text-[10px] font-semibold text-gray-500 uppercase tracking-wider">Passed Count</span>
                <p className="text-2xl font-black text-emerald-400 mt-1">{run.passed_count}</p>
              </div>
              <div className="glass-card p-5 border-l-4 border-l-red-500">
                <span className="text-[10px] font-semibold text-gray-500 uppercase tracking-wider">Failed Count</span>
                <p className="text-2xl font-black text-red-400 mt-1">{run.failed_count}</p>
              </div>
              <div className="glass-card p-5 border-l-4 border-l-amber-500">
                <span className="text-[10px] font-semibold text-gray-500 uppercase tracking-wider">Skipped Count</span>
                <p className="text-2xl font-black text-amber-500 mt-1">{run.skipped_count}</p>
              </div>
            </div>
          )}

          {/* AI Insights Card Placeholder */}
          {(run.status === 'completed' || run.status === 'failed') && (
            <div className="glass-panel p-6 border-l-4 border-l-purple-500 relative overflow-hidden bg-gradient-to-r from-gray-900/60 to-purple-950/5">
              <div className="absolute right-0 top-0 h-40 w-40 bg-purple-500/5 blur-[50px] pointer-events-none"></div>
              
              <div className="flex items-center gap-2 mb-4">
                <Sparkles className="h-5 w-5 text-purple-400 animate-pulse" />
                <h3 className="text-sm font-bold text-white uppercase tracking-wider">Failure Insight Summary (AI Generated)</h3>
              </div>

              {loadingInsight ? (
                <div className="flex py-4 items-center gap-2 text-xs text-gray-400">
                  <div className="h-4 w-4 animate-spin rounded-full border-2 border-purple-500 border-t-transparent"></div>
                  Generating AI logs diagnostics...
                </div>
              ) : aiInsight ? (
                <p className="text-xs text-purple-200/90 leading-relaxed font-medium bg-purple-950/20 p-4 rounded-lg border border-purple-900/20">
                  {aiInsight.insight}
                </p>
              ) : (
                <p className="text-xs text-gray-500">Failed to aggregate AI diagnostics.</p>
              )}
            </div>
          )}

          {/* Test Case Results Section */}
          <div className="glass-panel p-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6 border-b border-gray-800/60 pb-4">
              <h3 className="text-sm font-bold text-white uppercase tracking-wider flex items-center gap-2">
                <FileCheck2 className="h-5 w-5 text-brand-400" />
                Test Case Execution Traces
              </h3>
              
              {/* Filter controls */}
              <div className="flex flex-wrap items-center gap-3">
                <SlidersHorizontal className="h-4.5 w-4.5 text-gray-500" />
                <select
                  value={filterStatus}
                  onChange={(e) => setFilterStatus(e.target.value)}
                  className="py-1 px-2.5 rounded bg-gray-950/60 border border-gray-850 text-gray-300 text-xs focus:outline-none"
                >
                  <option value="">All Statuses</option>
                  <option value="passed">Passed</option>
                  <option value="failed">Failed</option>
                  <option value="skipped">Skipped</option>
                </select>

                <select
                  value={filterSeverity}
                  onChange={(e) => setFilterSeverity(e.target.value)}
                  className="py-1 px-2.5 rounded bg-gray-950/60 border border-gray-850 text-gray-300 text-xs focus:outline-none"
                >
                  <option value="">All Severities</option>
                  <option value="low">Low</option>
                  <option value="medium">Medium</option>
                  <option value="high">High</option>
                  <option value="critical">Critical</option>
                </select>
              </div>
            </div>

            {/* List */}
            {filteredCases.length > 0 ? (
              <div className="space-y-3">
                {filteredCases.map(c => {
                  const isExpanded = expandedCaseId === c.id;
                  return (
                    <div 
                      key={c.id}
                      className={`rounded-lg border transition-all ${
                        c.status === 'failed' 
                          ? 'border-red-500/10 bg-red-500/2 hover:border-red-500/20' 
                          : 'border-gray-850 bg-gray-950/10 hover:border-gray-800'
                      }`}
                    >
                      {/* Accordion Trigger Header */}
                      <div 
                        onClick={() => c.status === 'failed' && setExpandedCaseId(isExpanded ? null : c.id)}
                        className={`p-4 flex items-center justify-between gap-4 select-none ${c.status === 'failed' ? 'cursor-pointer' : ''}`}
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          {caseStatusIcons[c.status]}
                          <div className="min-w-0">
                            <h4 className="font-extrabold text-xs text-white truncate">{c.test_case_name}</h4>
                            <p className="text-[10px] text-gray-500 mt-0.5">Order: {c.execution_order} • Duration: {c.duration_seconds}s</p>
                          </div>
                        </div>

                        <div className="flex items-center gap-3">
                          <span className={`px-2 py-0.5 rounded text-[9px] font-extrabold uppercase border ${caseSeverityBadges[c.severity]}`}>
                            {c.severity}
                          </span>
                          {c.status === 'failed' && (
                            isExpanded ? <ChevronUp className="h-4 w-4 text-gray-500" /> : <ChevronDown className="h-4 w-4 text-gray-500" />
                          )}
                        </div>
                      </div>

                      {/* Accordion Stacktrace Drawer */}
                      {isExpanded && c.status === 'failed' && (
                        <div className="px-4 pb-4 border-t border-red-500/10 pt-4 bg-gray-950/50">
                          <div className="bg-red-500/5 rounded border border-red-500/15 p-3 text-xs text-red-400 mb-3 font-semibold">
                            Error: {c.error_message}
                          </div>
                          {c.stack_trace_excerpt && (
                            <div>
                              <span className="text-[9px] font-bold uppercase text-gray-500 tracking-wider">System Stacktrace excerpt</span>
                              <pre className="mt-1.5 p-3 bg-gray-950 text-red-300 border border-gray-900 rounded font-mono text-[10px] leading-relaxed overflow-x-auto select-text">
                                {c.stack_trace_excerpt}
                              </pre>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="text-center py-8 text-xs text-gray-500">
                No test case results found for current filters.
              </div>
            )}
          </div>
        </div>

        {/* Right Sidebar: Upload and Download Artifacts */}
        <div className="xl:col-span-1 space-y-8">
          
          {/* Artifacts List */}
          <div className="glass-panel p-6">
            <h3 className="text-sm font-bold text-white uppercase tracking-wider mb-4">Run Artifacts</h3>
            
            {run.artifacts.length > 0 ? (
              <div className="space-y-3">
                {run.artifacts.map(a => (
                  <div key={a.id} className="p-3 bg-gray-950/50 rounded border border-gray-850 flex items-center justify-between gap-3 group">
                    <div className="min-w-0 flex items-center gap-2.5">
                      {artifactIcons[a.artifact_type] || <FileText className="h-4 w-4 text-gray-400" />}
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-white truncate">{a.file_name}</p>
                        <span className="text-[9px] text-gray-500 uppercase">{a.artifact_type}</span>
                        {a.notes && <p className="text-[9px] text-gray-400 italic truncate mt-0.5">{a.notes}</p>}
                      </div>
                    </div>

                    <div className="flex gap-1.5">
                      {/* If screenshot, show inline preview button */}
                      {a.artifact_type === 'screenshot' && (
                        <button
                          onClick={() => setScreenshotPreview(`http://localhost:8000/api/artifacts/${a.id}/download`)}
                          className="p-1 hover:bg-gray-800 border border-transparent hover:border-gray-700 text-gray-400 hover:text-white rounded transition-all"
                          title="Preview Image"
                        >
                          <ImageIcon className="h-3.5 w-3.5" />
                        </button>
                      )}
                      
                      <a
                        href={`http://localhost:8000/api/artifacts/${a.id}/download`}
                        download
                        className="p-1 hover:bg-gray-800 border border-transparent hover:border-gray-700 text-gray-400 hover:text-white rounded transition-all flex items-center justify-center"
                        title="Download File"
                      >
                        <Download className="h-3.5 w-3.5" />
                      </a>

                      {canWrite && (
                        <button
                          onClick={() => {
                            if (confirm('Delete this artifact file?')) {
                              deleteArtifactMutation.mutate(a.id);
                            }
                          }}
                          className="p-1 hover:bg-red-500/10 border border-transparent hover:border-red-500/20 text-gray-500 hover:text-red-400 rounded transition-all"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-6 text-xs text-gray-500">
                No artifacts uploaded yet.
              </div>
            )}
          </div>

          {/* Upload Artifact Panel */}
          {canWrite && (
            <div className="glass-panel p-6 border-brand-500/10">
              <h3 className="text-sm font-bold text-white uppercase tracking-wider mb-4 flex items-center gap-1.5">
                <UploadCloud className="h-4.5 w-4.5 text-brand-400" />
                Upload Artifact
              </h3>

              {uploadError && (
                <div className="mb-4 flex items-start gap-2.5 rounded border border-red-500/10 bg-red-500/5 p-3 text-xs text-red-400">
                  <AlertCircle className="h-4 w-4 flex-shrink-0" />
                  <span>{uploadError}</span>
                </div>
              )}

              <form onSubmit={handleUploadArtifact} className="space-y-4">
                <div>
                  <label className="block text-[9px] font-semibold text-gray-400 uppercase tracking-wider mb-1.5">Artifact Type</label>
                  <select
                    value={uploadType}
                    onChange={(e) => setUploadType(e.target.value)}
                    className="w-full py-1.5 px-2 rounded bg-gray-955 border border-gray-800 text-white text-xs focus:outline-none"
                  >
                    <option value="log">Execution Log</option>
                    <option value="screenshot">Screenshot</option>
                    <option value="report">Test Report</option>
                    <option value="crash_dump">Crash Dump</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[9px] font-semibold text-gray-400 uppercase tracking-wider mb-1.5">Select File</label>
                  <input
                    ref={fileInputRef}
                    type="file"
                    className="w-full text-xs text-gray-400 file:mr-3 file:py-1.5 file:px-3 file:rounded file:border-0 file:text-[10px] file:font-semibold file:bg-gray-850 file:text-white hover:file:bg-gray-800"
                  />
                </div>

                <div>
                  <label className="block text-[9px] font-semibold text-gray-400 uppercase tracking-wider mb-1.5">Notes (Optional)</label>
                  <input
                    type="text"
                    value={uploadNotes}
                    onChange={(e) => setUploadNotes(e.target.value)}
                    placeholder="Attach supplementary details..."
                    className="w-full px-2 py-1.5 rounded bg-gray-955 border border-gray-800 text-white placeholder-gray-600 text-xs focus:outline-none"
                  />
                </div>

                <button
                  type="submit"
                  disabled={uploading}
                  className="w-full py-2.5 rounded bg-brand-600 hover:bg-brand-500 text-white text-xs font-semibold tracking-wide transition-all flex items-center justify-center gap-1.5"
                >
                  {uploading ? (
                    <div className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-white border-t-transparent"></div>
                  ) : (
                    <>
                      <UploadCloud className="h-3.5 w-3.5" />
                      Upload File
                    </>
                  )}
                </button>
              </form>
            </div>
          )}
        </div>
      </div>

      {/* Screenshot Preview Modal Overlay */}
      {screenshotPreview && (
        <div 
          onClick={() => setScreenshotPreview(null)}
          className="fixed inset-0 bg-black/80 flex items-center justify-center p-4 z-50 animate-[fade-in_0.2s_ease-out]"
        >
          <div 
            onClick={e => e.stopPropagation()}
            className="relative max-w-3xl w-full bg-gray-900 border border-gray-800 rounded-xl overflow-hidden shadow-2xl p-6"
          >
            <div className="flex items-center justify-between mb-4 border-b border-gray-850 pb-2.5">
              <h3 className="text-xs font-bold text-white uppercase tracking-wider flex items-center gap-1.5">
                <ImageIcon className="h-4 w-4 text-emerald-400" />
                Screenshot Viewer
              </h3>
              <button 
                onClick={() => setScreenshotPreview(null)}
                className="text-gray-500 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            
            <div className="flex justify-center bg-gray-950 p-4 rounded border border-gray-850">
              <img 
                src={screenshotPreview} 
                alt="Screenshot Preview" 
                className="max-h-[60vh] object-contain border border-gray-800"
                onError={(e) => {
                  // In case file lacks standard png bytes or placeholder issues
                  (e.target as HTMLImageElement).src = 'data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="300" height="200" viewBox="0 0 300 200"><rect width="100%" height="100%" fill="%231e293b"/><text x="50%" y="50%" dominant-baseline="middle" text-anchor="middle" fill="%2394a3b8" font-family="sans-serif" font-size="12">1x1 Mockup Screenshot Rendered Successfully</text></svg>';
                }}
              />
            </div>
            <p className="text-[10px] text-gray-500 mt-3 text-center">Simulated device framebuffer snapshot.</p>
          </div>
        </div>
      )}
    </div>
  );
}

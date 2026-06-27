import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useOutletContext, Link, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { api } from '../api/client';
import type { TestRunDetail, Project, Device, User } from '../types';
import { 
  PlayCircle, 
  PlusCircle, 
  Trash2, 
  X, 
  Check, 
  AlertCircle,
  Eye,
  Calendar,
  Layers,
  Smartphone
} from 'lucide-react';

const runSchema = z.object({
  project_id: z.string().min(1, 'Target project is required'),
  device_id: z.string().min(1, 'Target hardware device is required'),
  run_name: z.string().min(1, 'Run descriptor name is required'),
  android_version: z.string().min(1, 'Android SDK target version is required'),
  build_number: z.string().min(1, 'Build ID/Version tag is required'),
  environment_name: z.string().min(1, 'Deployment target is required'),
  trigger_type: z.string()
});

type RunFields = z.infer<typeof runSchema>;

export default function Runs() {
  const { user } = useOutletContext<{ user: User }>();
  const queryClient = useQueryClient();
  const navigate = useNavigate();

  const [filterProject, setFilterProject] = useState<string>('');
  const [filterDevice, setFilterDevice] = useState<string>('');
  const [filterStatus, setFilterStatus] = useState<string>('');
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const { register, handleSubmit, reset, watch, setValue, formState: { errors } } = useForm<RunFields>({
    resolver: zodResolver(runSchema),
    defaultValues: {
      trigger_type: 'manual',
      environment_name: 'staging'
    }
  });

  // Watch fields to set default Android version when device changes
  const watchedDeviceId = watch('device_id');
  const watchedProjectId = watch('project_id');

  // 1. Fetch lists
  const { data: runs, isLoading } = useQuery<TestRunDetail[]>({
    queryKey: ['runs', filterProject, filterDevice, filterStatus],
    queryFn: async () => {
      const params: any = {};
      if (filterProject) params.project_id = filterProject;
      if (filterDevice) params.device_id = filterDevice;
      if (filterStatus) params.status = filterStatus;
      const res = await api.get('/runs', { params });
      return res.data;
    }
  });

  const { data: projects } = useQuery<Project[]>({
    queryKey: ['projects'],
    queryFn: async () => {
      const res = await api.get('/projects');
      return res.data;
    }
  });

  const { data: devices } = useQuery<Device[]>({
    queryKey: ['devices'],
    queryFn: async () => {
      const res = await api.get('/devices');
      return res.data;
    }
  });

  // Handle device change to autofill Android version
  React.useEffect(() => {
    if (watchedDeviceId && devices) {
      const selected = devices.find(d => d.id === parseInt(watchedDeviceId));
      if (selected) {
        setValue('android_version', selected.android_version_default);
      }
    }
  }, [watchedDeviceId, devices, setValue]);

  // Handle project change to autofill run name & build
  React.useEffect(() => {
    if (watchedProjectId && projects) {
      const selected = projects.find(p => p.id === parseInt(watchedProjectId));
      if (selected) {
        setValue('build_number', `${selected.current_version}-b${Math.floor(Math.random() * 100) + 100}`);
        setValue('run_name', `${selected.app_name} Validation Run`);
      }
    }
  }, [watchedProjectId, projects, setValue]);

  // 2. Mutations
  const createMutation = useMutation({
    mutationFn: (data: RunFields) => {
      const payload = {
        project_id: parseInt(data.project_id),
        device_id: parseInt(data.device_id),
        run_name: data.run_name,
        android_version: data.android_version,
        build_number: data.build_number,
        environment_name: data.environment_name,
        trigger_type: data.trigger_type
      };
      return api.post('/runs', payload);
    },
    onSuccess: (res) => {
      queryClient.invalidateQueries({ queryKey: ['runs'] });
      handleCloseForm();
      // Directly navigate to details page of the newly drafted run
      navigate(`/runs/${res.data.id}`);
    },
    onError: (err: any) => {
      setFormError(err.response?.data?.detail || 'Failed to schedule run.');
    }
  });

  const deleteMutation = useMutation({
    mutationFn: (id: number) => api.delete(`/runs/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['runs'] });
    }
  });

  // Handlers
  const handleOpenCreate = () => {
    reset({
      project_id: '',
      device_id: '',
      run_name: '',
      android_version: '',
      build_number: '',
      environment_name: 'staging',
      trigger_type: 'manual'
    });
    setFormError(null);
    setIsFormOpen(true);
  };

  const handleCloseForm = () => {
    setIsFormOpen(false);
    setFormError(null);
    reset();
  };

  const handleDelete = (id: number, e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (confirm('Are you sure you want to delete this test run and all results?')) {
      deleteMutation.mutate(id);
    }
  };

  const onSubmit = (data: RunFields) => {
    createMutation.mutate(data);
  };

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

  const envBadges = {
    dev: 'bg-blue-500/5 text-blue-400 border-blue-500/10',
    staging: 'bg-amber-500/5 text-amber-400 border-amber-500/10',
    production: 'bg-purple-500/5 text-purple-400 border-purple-500/10',
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
      {/* Left 3 Columns: Test Runs List */}
      <div className="lg:col-span-3">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-2xl font-bold text-white flex items-center gap-2">
              <PlayCircle className="h-6 w-6 text-brand-500" />
              Test Runs Management
            </h1>
            <p className="text-xs text-gray-400 mt-1">Manage app test lifecycles across targeted configurations.</p>
          </div>
          {canWrite && (
            <button
              onClick={handleOpenCreate}
              className="flex items-center gap-2 rounded-lg bg-brand-600 hover:bg-brand-500 text-white px-4 py-2.5 text-xs font-semibold tracking-wide transition-all shadow-md shadow-brand-600/15"
            >
              <PlusCircle className="h-4 w-4" />
              New Test Run
            </button>
          )}
        </div>

        {/* Filters */}
        <div className="glass-panel p-4 mb-6 grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <select
              value={filterProject}
              onChange={(e) => setFilterProject(e.target.value)}
              className="w-full py-2 px-3 rounded-lg bg-gray-950/80 border border-gray-800/80 text-gray-300 text-xs focus:outline-none"
            >
              <option value="">All Applications</option>
              {projects?.map(p => (
                <option key={p.id} value={p.id}>{p.app_name}</option>
              ))}
            </select>
          </div>
          <div>
            <select
              value={filterDevice}
              onChange={(e) => setFilterDevice(e.target.value)}
              className="w-full py-2 px-3 rounded-lg bg-gray-950/80 border border-gray-800/80 text-gray-300 text-xs focus:outline-none"
            >
              <option value="">All Devices</option>
              {devices?.map(d => (
                <option key={d.id} value={d.id}>{d.manufacturer} {d.model_name}</option>
              ))}
            </select>
          </div>
          <div>
            <select
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value)}
              className="w-full py-2 px-3 rounded-lg bg-gray-950/80 border border-gray-800/80 text-gray-300 text-xs focus:outline-none"
            >
              <option value="">All Statuses</option>
              <option value="draft">Draft</option>
              <option value="queued">Queued</option>
              <option value="running">Running</option>
              <option value="completed">Completed</option>
              <option value="failed">Failed</option>
              <option value="cancelled">Cancelled</option>
            </select>
          </div>
        </div>

        {/* Runs List Table */}
        {isLoading ? (
          <div className="flex h-64 items-center justify-center">
            <div className="h-8 w-8 animate-spin rounded-full border-4 border-brand-500 border-t-transparent"></div>
          </div>
        ) : runs && runs.length > 0 ? (
          <div className="glass-panel overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-gray-800 text-gray-400 uppercase tracking-wider text-[10px] bg-gray-950/40">
                  <th className="py-3 px-6 font-semibold">Test Run Details</th>
                  <th className="py-3 px-6 font-semibold">Target Environment</th>
                  <th className="py-3 px-6 font-semibold">Execution Status</th>
                  <th className="py-3 px-6 font-semibold">Outcome</th>
                  <th className="py-3 px-6 font-semibold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-800/40">
                {runs.map(r => (
                  <tr key={r.id} className="hover:bg-gray-900/10 transition-colors">
                    <td className="py-4 px-6">
                      <Link to={`/runs/${r.id}`} className="block group">
                        <p className="font-extrabold text-white group-hover:text-brand-400 text-sm transition-colors">
                          {r.run_name}
                        </p>
                        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 mt-1 text-[11px] text-gray-500">
                          <span className="flex items-center gap-1">
                            <Layers className="h-3 w-3" />
                            {r.project.app_name}
                          </span>
                          <span>•</span>
                          <span className="flex items-center gap-1">
                            <Smartphone className="h-3 w-3" />
                            {r.device.manufacturer} {r.device.model_name}
                          </span>
                          <span>•</span>
                          <span className="flex items-center gap-1 font-mono text-[10px] text-brand-500 bg-brand-500/5 px-1.5 py-0.5 rounded border border-brand-500/10">
                            Build: {r.build_number}
                          </span>
                        </div>
                      </Link>
                    </td>
                    <td className="py-4 px-6">
                      <div className="flex flex-col gap-1 items-start">
                        <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase border ${envBadges[r.environment_name as keyof typeof envBadges] || 'bg-gray-800 text-gray-400 border-gray-700'}`}>
                          {r.environment_name}
                        </span>
                        <span className="text-[10px] text-gray-500 flex items-center gap-1">
                          <Calendar className="h-3 w-3 text-gray-600" />
                          {new Date(r.created_at).toLocaleDateString()}
                        </span>
                      </div>
                    </td>
                    <td className="py-4 px-6">
                      <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-bold uppercase border ${statusBadges[r.status] || 'bg-gray-800 text-gray-400 border-gray-700'}`}>
                        {r.status === 'running' && (
                          <span className="h-1.5 w-1.5 rounded-full bg-brand-400 animate-ping"></span>
                        )}
                        {r.status}
                      </span>
                    </td>
                    <td className="py-4 px-6">
                      {r.status === 'completed' || r.status === 'failed' ? (
                        <div className="flex items-center gap-1.5 text-xs">
                          <span className="text-emerald-400 font-bold">{r.passed_count} P</span>
                          <span className="text-gray-600">/</span>
                          <span className="text-red-400 font-bold">{r.failed_count} F</span>
                          <span className="text-gray-600">/</span>
                          <span className="text-amber-500 font-bold">{r.skipped_count} S</span>
                        </div>
                      ) : (
                        <span className="text-gray-500">—</span>
                      )}
                    </td>
                    <td className="py-4 px-6 text-right">
                      <div className="flex items-center justify-end gap-2">
                        <Link
                          to={`/runs/${r.id}`}
                          className="p-2 hover:bg-gray-900 border border-gray-800 hover:border-gray-750 text-gray-300 hover:text-white rounded-lg transition-all"
                        >
                          <Eye className="h-3.5 w-3.5" />
                        </Link>
                        {canWrite && (r.status === 'draft' || r.status === 'queued') && (
                          <button
                            onClick={(e) => handleDelete(r.id, e)}
                            className="p-2 hover:bg-red-500/10 border border-transparent hover:border-red-500/20 text-gray-500 hover:text-red-400 rounded-lg transition-all"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="glass-panel p-12 text-center text-gray-500 text-sm">
            No test runs matching selected filters.
          </div>
        )}
      </div>

      {/* Right Column: Form scheduler */}
      <div className="lg:col-span-1">
        {isFormOpen && canWrite ? (
          <div className="glass-panel p-6 border-brand-500/20">
            <div className="flex items-center justify-between mb-6 border-b border-gray-850 pb-3">
              <h2 className="text-sm font-bold text-white uppercase tracking-wider flex items-center gap-1.5">
                <PlayCircle className="h-4.5 w-4.5 text-brand-400" />
                Draft Test Run
              </h2>
              <button onClick={handleCloseForm} className="text-gray-500 hover:text-white">
                <X className="h-4 w-4" />
              </button>
            </div>

            {formError && (
              <div className="mb-4 flex items-start gap-2.5 rounded border border-red-500/10 bg-red-500/5 p-3 text-xs text-red-400">
                <AlertCircle className="h-4 w-4 flex-shrink-0" />
                <span>{formError}</span>
              </div>
            )}

            <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
              <div>
                <label className="block text-[10px] font-semibold text-gray-400 uppercase tracking-wider mb-1.5">Target Application</label>
                <select
                  {...register('project_id')}
                  className="w-full py-2 px-3 rounded bg-gray-955 border border-gray-800 text-white text-xs focus:border-brand-500 focus:outline-none"
                >
                  <option value="">Select App...</option>
                  {projects?.map(p => (
                    <option key={p.id} value={p.id}>{p.app_name}</option>
                  ))}
                </select>
                {errors.project_id && <p className="text-[10px] text-red-400 mt-1">{errors.project_id.message}</p>}
              </div>

              <div>
                <label className="block text-[10px] font-semibold text-gray-400 uppercase tracking-wider mb-1.5">Target Hardware profile</label>
                <select
                  {...register('device_id')}
                  className="w-full py-2 px-3 rounded bg-gray-955 border border-gray-800 text-white text-xs focus:border-brand-500 focus:outline-none"
                >
                  <option value="">Select Hardware...</option>
                  {devices?.filter(d => d.is_active).map(d => (
                    <option key={d.id} value={d.id}>{d.manufacturer} {d.model_name} (Android {d.android_version_default})</option>
                  ))}
                </select>
                {errors.device_id && <p className="text-[10px] text-red-400 mt-1">{errors.device_id.message}</p>}
              </div>

              <div>
                <label className="block text-[10px] font-semibold text-gray-400 uppercase tracking-wider mb-1.5">Run Name</label>
                <input
                  {...register('run_name')}
                  type="text"
                  placeholder="e.g. Production Deployment Verification"
                  className="w-full px-3 py-2 rounded bg-gray-955 border border-gray-800 text-white placeholder-gray-600 text-xs focus:border-brand-500 focus:outline-none"
                />
                {errors.run_name && <p className="text-[10px] text-red-400 mt-1">{errors.run_name.message}</p>}
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-[10px] font-semibold text-gray-400 uppercase tracking-wider mb-1.5">Android Target</label>
                  <input
                    {...register('android_version')}
                    type="text"
                    placeholder="e.g. 14"
                    className="w-full px-3 py-2 rounded bg-gray-955 border border-gray-800 text-white placeholder-gray-600 text-xs focus:border-brand-500 focus:outline-none"
                  />
                  {errors.android_version && <p className="text-[10px] text-red-400 mt-1">{errors.android_version.message}</p>}
                </div>
                <div>
                  <label className="block text-[10px] font-semibold text-gray-400 uppercase tracking-wider mb-1.5">Build Version</label>
                  <input
                    {...register('build_number')}
                    type="text"
                    placeholder="e.g. 1.0.4-rc2"
                    className="w-full px-3 py-2 rounded bg-gray-955 border border-gray-800 text-white placeholder-gray-600 text-xs focus:border-brand-500 focus:outline-none"
                  />
                  {errors.build_number && <p className="text-[10px] text-red-400 mt-1">{errors.build_number.message}</p>}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-[10px] font-semibold text-gray-400 uppercase tracking-wider mb-1.5">Environment</label>
                  <select
                    {...register('environment_name')}
                    className="w-full py-2 px-3 rounded bg-gray-955 border border-gray-800 text-white text-xs focus:border-brand-500 focus:outline-none"
                  >
                    <option value="dev">Dev</option>
                    <option value="staging">Staging</option>
                    <option value="production">Production</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[10px] font-semibold text-gray-400 uppercase tracking-wider mb-1.5">Trigger</label>
                  <select
                    {...register('trigger_type')}
                    className="w-full py-2 px-3 rounded bg-gray-955 border border-gray-800 text-white text-xs focus:border-brand-500 focus:outline-none"
                  >
                    <option value="manual">Manual</option>
                    <option value="scheduled">Scheduled</option>
                    <option value="imported">Imported</option>
                  </select>
                </div>
              </div>

              <div className="flex gap-3 pt-3 border-t border-gray-850">
                <button
                  type="button"
                  onClick={handleCloseForm}
                  className="flex-1 py-2 text-center rounded border border-gray-800 bg-transparent text-gray-400 text-xs hover:bg-gray-900 font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={createMutation.isPending}
                  className="flex-grow py-2 rounded bg-brand-600 hover:bg-brand-500 text-white text-xs font-semibold tracking-wide shadow-md shadow-brand-500/10 flex items-center justify-center gap-1.5"
                >
                  {createMutation.isPending ? (
                    <div className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-white border-t-transparent"></div>
                  ) : (
                    <>
                      <Check className="h-3.5 w-3.5" />
                      Create Run
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        ) : (
          <div className="glass-panel p-6 text-center text-xs text-gray-500 flex flex-col items-center gap-3">
            <div className="p-3 bg-gray-950/40 rounded-full border border-gray-850">
              <PlayCircle className="h-6 w-6 text-gray-600" />
            </div>
            {canWrite ? (
              <span>Click the "New Test Run" action to schedule a target run configuration or select an item from the list to review execution traces.</span>
            ) : (
              <span>Select a test run card from the dashboard table to review instrumentation outputs and file attachments. You have read-only access.</span>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

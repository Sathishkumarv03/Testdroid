import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useOutletContext } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { api } from '../api/client';
import type { Project, User } from '../types';
import { 
  FolderGit2, 
  PlusCircle, 
  Edit, 
  Trash2, 
  Info, 
  X, 
  Check, 
  AlertCircle 
} from 'lucide-react';

const projectSchema = z.object({
  app_name: z.string().min(1, 'Application name is required'),
  package_name: z.string().regex(/^([a-zA-Z_][a-zA-Z0-9_]*\.)+[a-zA-Z_][a-zA-Z0-9_]*$/, 'Must be a valid Java package name (e.g. com.example.app)'),
  current_version: z.string().min(1, 'Version is required'),
  description: z.string().optional(),
  team_name: z.string().min(1, 'Team name is required'),
});

type ProjectFields = z.infer<typeof projectSchema>;

export default function Projects() {
  const { user } = useOutletContext<{ user: User }>();
  const queryClient = useQueryClient();
  const [selectedProject, setSelectedProject] = useState<Project | null>(null);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  const { register, handleSubmit, reset, setValue, formState: { errors } } = useForm<ProjectFields>({
    resolver: zodResolver(projectSchema)
  });

  // 1. Fetch projects
  const { data: projects, isLoading } = useQuery<Project[]>({
    queryKey: ['projects'],
    queryFn: async () => {
      const res = await api.get('/projects');
      return res.data;
    }
  });

  // 2. Mutations
  const createMutation = useMutation({
    mutationFn: (data: ProjectFields) => api.post('/projects', data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['projects'] });
      handleCloseForm();
    },
    onError: (err: any) => {
      setFormError(err.response?.data?.detail || 'Failed to register project.');
    }
  });

  const updateMutation = useMutation({
    mutationFn: (data: { id: number; payload: ProjectFields }) => 
      api.put(`/projects/${data.id}`, data.payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['projects'] });
      handleCloseForm();
    },
    onError: (err: any) => {
      setFormError(err.response?.data?.detail || 'Failed to update project.');
    }
  });

  const deleteMutation = useMutation({
    mutationFn: (id: number) => api.delete(`/projects/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['projects'] });
      if (selectedProject?.id === editingId) setSelectedProject(null);
    }
  });

  // Handlers
  const handleOpenCreate = () => {
    reset({
      app_name: '',
      package_name: '',
      current_version: '',
      description: '',
      team_name: ''
    });
    setEditingId(null);
    setFormError(null);
    setIsFormOpen(true);
  };

  const handleOpenEdit = (project: Project, e: React.MouseEvent) => {
    e.stopPropagation();
    setValue('app_name', project.app_name);
    setValue('package_name', project.package_name);
    setValue('current_version', project.current_version);
    setValue('description', project.description || '');
    setValue('team_name', project.team_name);
    setEditingId(project.id);
    setFormError(null);
    setIsFormOpen(true);
  };

  const handleCloseForm = () => {
    setIsFormOpen(false);
    setEditingId(null);
    setFormError(null);
    reset();
  };

  const handleDelete = (id: number, e: React.MouseEvent) => {
    e.stopPropagation();
    if (confirm('Are you sure you want to delete this project? This will permanently delete all associated test runs and results.')) {
      deleteMutation.mutate(id);
    }
  };

  const onSubmit = (data: ProjectFields) => {
    if (editingId) {
      updateMutation.mutate({ id: editingId, payload: data });
    } else {
      createMutation.mutate(data);
    }
  };

  const canEdit = user?.role === 'Admin';

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
      {/* Left 2 Columns: Project List */}
      <div className="lg:col-span-2">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-2xl font-bold text-white flex items-center gap-2">
              <FolderGit2 className="h-6 w-6 text-brand-500" />
              Project Registry
            </h1>
            <p className="text-xs text-gray-400 mt-1">Configure registered apps under validation.</p>
          </div>
          {canEdit && (
            <button
              onClick={handleOpenCreate}
              className="flex items-center gap-2 rounded-lg bg-brand-600 hover:bg-brand-500 text-white px-4 py-2.5 text-xs font-semibold tracking-wide transition-all shadow-md shadow-brand-600/15"
            >
              <PlusCircle className="h-4 w-4" />
              Register App
            </button>
          )}
        </div>

        {isLoading ? (
          <div className="flex h-64 items-center justify-center">
            <div className="h-8 w-8 animate-spin rounded-full border-4 border-brand-500 border-t-transparent"></div>
          </div>
        ) : projects && projects.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {projects.map(p => (
              <div
                key={p.id}
                onClick={() => setSelectedProject(p)}
                className={`glass-card p-6 cursor-pointer flex flex-col justify-between border-2 transition-all ${
                  selectedProject?.id === p.id 
                    ? 'border-brand-500/80 bg-brand-600/5 shadow-brand-500/5' 
                    : 'border-gray-800/50 hover:bg-gray-900/10'
                }`}
              >
                <div>
                  <div className="flex justify-between items-start gap-2">
                    <h3 className="font-bold text-white text-base truncate">{p.app_name}</h3>
                    <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-gray-800 text-gray-400 border border-gray-700/50 flex-shrink-0">
                      v{p.current_version}
                    </span>
                  </div>
                  <p className="text-[11px] text-brand-400 font-mono mt-1.5 truncate">{p.package_name}</p>
                  <p className="text-xs text-gray-400 mt-3 line-clamp-2">{p.description || 'No description provided.'}</p>
                </div>
                
                <div className="flex items-center justify-between mt-6 pt-4 border-t border-gray-800/50 text-xs">
                  <span className="text-gray-500">Team: <strong className="text-gray-300 font-semibold">{p.team_name}</strong></span>
                  {canEdit && (
                    <div className="flex gap-2" onClick={e => e.stopPropagation()}>
                      <button
                        onClick={(e) => handleOpenEdit(p, e)}
                        className="p-1.5 hover:bg-gray-800 rounded border border-transparent hover:border-gray-750 text-gray-400 hover:text-white transition-all"
                      >
                        <Edit className="h-3.5 w-3.5" />
                      </button>
                      <button
                        onClick={(e) => handleDelete(p.id, e)}
                        className="p-1.5 hover:bg-red-500/10 rounded border border-transparent hover:border-red-500/20 text-gray-500 hover:text-red-400 transition-all"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="glass-panel p-12 text-center text-gray-500 text-sm">
            No projects registered yet.
          </div>
        )}
      </div>

      {/* Right Column: Dynamic Form / Detail Panel */}
      <div className="lg:col-span-1">
        {isFormOpen ? (
          <div className="glass-panel p-6 border-brand-500/20">
            <div className="flex items-center justify-between mb-6 border-b border-gray-850 pb-3">
              <h2 className="text-sm font-bold text-white uppercase tracking-wider">
                {editingId ? 'Edit App Details' : 'Register New App'}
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
                <label className="block text-[10px] font-semibold text-gray-400 uppercase tracking-wider mb-1.5">App Name</label>
                <input
                  {...register('app_name')}
                  type="text"
                  placeholder="e.g. TestDroid Rider"
                  className="w-full px-3 py-2.5 rounded bg-gray-955 border border-gray-800 text-white placeholder-gray-600 text-xs focus:border-brand-500 focus:outline-none"
                />
                {errors.app_name && <p className="text-[10px] text-red-400 mt-1">{errors.app_name.message}</p>}
              </div>

              <div>
                <label className="block text-[10px] font-semibold text-gray-400 uppercase tracking-wider mb-1.5">Android Package Name</label>
                <input
                  {...register('package_name')}
                  type="text"
                  placeholder="e.g. com.testdroid.rider"
                  className="w-full px-3 py-2.5 rounded bg-gray-955 border border-gray-800 text-white placeholder-gray-600 text-xs focus:border-brand-500 focus:outline-none"
                />
                {errors.package_name && <p className="text-[10px] text-red-400 mt-1">{errors.package_name.message}</p>}
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-[10px] font-semibold text-gray-400 uppercase tracking-wider mb-1.5">Version</label>
                  <input
                    {...register('current_version')}
                    type="text"
                    placeholder="e.g. 1.0.0"
                    className="w-full px-3 py-2.5 rounded bg-gray-955 border border-gray-800 text-white placeholder-gray-600 text-xs focus:border-brand-500 focus:outline-none"
                  />
                  {errors.current_version && <p className="text-[10px] text-red-400 mt-1">{errors.current_version.message}</p>}
                </div>
                <div>
                  <label className="block text-[10px] font-semibold text-gray-400 uppercase tracking-wider mb-1.5">Owner Team</label>
                  <input
                    {...register('team_name')}
                    type="text"
                    placeholder="e.g. Core App"
                    className="w-full px-3 py-2.5 rounded bg-gray-955 border border-gray-800 text-white placeholder-gray-600 text-xs focus:border-brand-500 focus:outline-none"
                  />
                  {errors.team_name && <p className="text-[10px] text-red-400 mt-1">{errors.team_name.message}</p>}
                </div>
              </div>

              <div>
                <label className="block text-[10px] font-semibold text-gray-400 uppercase tracking-wider mb-1.5">App Description</label>
                <textarea
                  {...register('description')}
                  rows={3}
                  placeholder="Describe target application workflows..."
                  className="w-full px-3 py-2.5 rounded bg-gray-955 border border-gray-800 text-white placeholder-gray-600 text-xs focus:border-brand-500 focus:outline-none"
                />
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
                  disabled={createMutation.isPending || updateMutation.isPending}
                  className="flex-grow py-2 rounded bg-brand-600 hover:bg-brand-500 text-white text-xs font-semibold tracking-wide shadow-md shadow-brand-500/10 flex items-center justify-center gap-1.5"
                >
                  {(createMutation.isPending || updateMutation.isPending) ? (
                    <div className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-white border-t-transparent"></div>
                  ) : (
                    <>
                      <Check className="h-3.5 w-3.5" />
                      Save Details
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        ) : selectedProject ? (
          <div className="glass-panel p-6">
            <div className="flex items-center justify-between mb-4 border-b border-gray-800/60 pb-3">
              <h2 className="text-sm font-bold text-white uppercase tracking-wider flex items-center gap-2">
                <Info className="h-4 w-4 text-brand-400" />
                Registry Details
              </h2>
              <button onClick={() => setSelectedProject(null)} className="text-gray-500 hover:text-white">
                <X className="h-4 w-4" />
              </button>
            </div>
            
            <div className="space-y-4">
              <div>
                <span className="text-[10px] font-semibold text-gray-500 uppercase tracking-wider">Application Name</span>
                <p className="text-sm font-bold text-white">{selectedProject.app_name}</p>
              </div>
              <div>
                <span className="text-[10px] font-semibold text-gray-500 uppercase tracking-wider">Target Package</span>
                <p className="text-xs font-mono text-brand-400 bg-gray-950/60 p-2.5 rounded border border-gray-850 mt-1">{selectedProject.package_name}</p>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <span className="text-[10px] font-semibold text-gray-500 uppercase tracking-wider">Live Release Version</span>
                  <p className="text-xs text-gray-200 mt-0.5">{selectedProject.current_version}</p>
                </div>
                <div>
                  <span className="text-[10px] font-semibold text-gray-500 uppercase tracking-wider">Assigned Team</span>
                  <p className="text-xs text-gray-200 mt-0.5">{selectedProject.team_name}</p>
                </div>
              </div>
              <div>
                <span className="text-[10px] font-semibold text-gray-500 uppercase tracking-wider">Description</span>
                <p className="text-xs text-gray-300 mt-1 leading-relaxed bg-gray-950/20 p-3 rounded border border-gray-850/40">
                  {selectedProject.description || 'No description provided for this application.'}
                </p>
              </div>
              <div>
                <span className="text-[10px] font-semibold text-gray-500 uppercase tracking-wider">Registration Date</span>
                <p className="text-xs text-gray-400 mt-0.5">{new Date(selectedProject.created_at).toLocaleString()}</p>
              </div>
            </div>
          </div>
        ) : (
          <div className="glass-panel p-6 text-center text-xs text-gray-500 flex flex-col items-center gap-3">
            <div className="p-3 bg-gray-950/40 rounded-full border border-gray-850">
              <FolderGit2 className="h-6 w-6 text-gray-600" />
            </div>
            <span>Select an application card from the registry list to display extended package information.</span>
          </div>
        )}
      </div>
    </div>
  );
}

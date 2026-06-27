import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useOutletContext } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { api } from '../api/client';
import type { User } from '../types';
import { 
  Users as UsersIcon, 
  Trash2, 
  X, 
  Check, 
  AlertCircle,
  ShieldCheck,
  UserPlus
} from 'lucide-react';

const userCreateSchema = z.object({
  username: z.string().min(3, 'Username must be at least 3 characters'),
  email: z.string().email('Invalid email address'),
  full_name: z.string().min(1, 'Full name is required'),
  role: z.enum(['Admin', 'QA Engineer', 'Viewer']),
  password: z.string().min(4, 'Password must be at least 4 characters'),
  is_active: z.boolean()
});

type UserCreateFields = z.infer<typeof userCreateSchema>;

export default function Users() {
  const { user: currentAdmin } = useOutletContext<{ user: User }>();
  const queryClient = useQueryClient();
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const { register, handleSubmit, reset, formState: { errors } } = useForm<UserCreateFields>({
    resolver: zodResolver(userCreateSchema),
    defaultValues: {
      role: 'QA Engineer',
      is_active: true
    }
  });

  // 1. Fetch users list
  const { data: users, isLoading } = useQuery<User[]>({
    queryKey: ['users'],
    queryFn: async () => {
      const res = await api.get('/users');
      return res.data;
    }
  });

  // 2. Mutations
  const createMutation = useMutation({
    mutationFn: (data: UserCreateFields) => api.post('/users', data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['users'] });
      handleCloseForm();
    },
    onError: (err: any) => {
      setFormError(err.response?.data?.detail || 'Failed to create user account.');
    }
  });

  const toggleStatusMutation = useMutation({
    mutationFn: (data: { id: number; is_active: boolean }) => 
      api.put(`/users/${data.id}`, { is_active: data.is_active }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['users'] });
    },
    onError: (err: any) => {
      alert(err.response?.data?.detail || 'Failed to update user status.');
    }
  });

  const changeRoleMutation = useMutation({
    mutationFn: (data: { id: number; role: string }) => 
      api.put(`/users/${data.id}`, { role: data.role }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['users'] });
    },
    onError: (err: any) => {
      alert(err.response?.data?.detail || 'Failed to update user role.');
    }
  });

  const deleteMutation = useMutation({
    mutationFn: (id: number) => api.delete(`/users/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['users'] });
    },
    onError: (err: any) => {
      alert(err.response?.data?.detail || 'Failed to delete user.');
    }
  });

  const handleCloseForm = () => {
    setIsFormOpen(false);
    setFormError(null);
    reset();
  };

  const handleToggleActive = (userItem: User) => {
    if (userItem.id === currentAdmin.id) {
      alert('Cannot deactivate your own account.');
      return;
    }
    toggleStatusMutation.mutate({ id: userItem.id, is_active: !userItem.is_active });
  };

  const handleChangeRole = (userItem: User, newRole: string) => {
    if (userItem.id === currentAdmin.id && newRole !== 'Admin') {
      alert('Cannot demote your own admin role to prevent locking the system.');
      return;
    }
    changeRoleMutation.mutate({ id: userItem.id, role: newRole });
  };

  const handleDelete = (id: number) => {
    if (id === currentAdmin.id) {
      alert('Cannot delete your own admin account.');
      return;
    }
    if (confirm('Are you sure you want to permanently delete this user account?')) {
      deleteMutation.mutate(id);
    }
  };

  const onSubmit = (data: UserCreateFields) => {
    createMutation.mutate(data);
  };

  const roleColors = {
    Admin: 'bg-red-500/10 text-red-400 border border-red-500/20',
    'QA Engineer': 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20',
    Viewer: 'bg-blue-500/10 text-blue-400 border border-blue-500/20',
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
      {/* Left 3 Columns: Users Table */}
      <div className="lg:col-span-3">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-2xl font-bold text-white flex items-center gap-2">
              <UsersIcon className="h-6 w-6 text-brand-500" />
              Team Members Workspace
            </h1>
            <p className="text-xs text-gray-400 mt-1">Manage system accounts, authentication access tokens, and workspace roles.</p>
          </div>
          <button
            onClick={() => setIsFormOpen(true)}
            className="flex items-center gap-2 rounded-lg bg-brand-600 hover:bg-brand-500 text-white px-4 py-2.5 text-xs font-semibold tracking-wide transition-all shadow-md shadow-brand-600/15"
          >
            <UserPlus className="h-4 w-4" />
            Add Member
          </button>
        </div>

        {isLoading ? (
          <div className="flex h-64 items-center justify-center">
            <div className="h-8 w-8 animate-spin rounded-full border-4 border-brand-500 border-t-transparent"></div>
          </div>
        ) : users && users.length > 0 ? (
          <div className="glass-panel overflow-hidden">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-gray-800 text-gray-400 uppercase tracking-wider text-[10px] bg-gray-950/40">
                  <th className="py-3 px-6 font-semibold">User details</th>
                  <th className="py-3 px-6 font-semibold">System role</th>
                  <th className="py-3 px-6 font-semibold">Account status</th>
                  <th className="py-3 px-6 font-semibold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-800/40">
                {users.map(u => (
                  <tr key={u.id} className="hover:bg-gray-900/10">
                    <td className="py-4 px-6">
                      <div className="flex items-center gap-3">
                        <div className="h-9 w-9 rounded-full bg-gray-800 border border-gray-700/50 flex items-center justify-center text-gray-300 font-bold uppercase">
                          {u.full_name.substring(0, 2)}
                        </div>
                        <div>
                          <p className="font-bold text-white text-sm">{u.full_name}</p>
                          <p className="text-xs text-gray-500 font-mono mt-0.5">{u.username} • {u.email}</p>
                        </div>
                      </div>
                    </td>
                    <td className="py-4 px-6">
                      {u.id === currentAdmin.id ? (
                        <span className={`inline-block px-2.5 py-1 rounded text-[10px] font-bold ${roleColors[u.role]}`}>
                          {u.role}
                        </span>
                      ) : (
                        <select
                          value={u.role}
                          onChange={(e) => handleChangeRole(u, e.target.value)}
                          className="py-1 px-2 rounded bg-gray-950 border border-gray-800 text-gray-300 text-xs font-semibold focus:outline-none"
                        >
                          <option value="Admin">Admin</option>
                          <option value="QA Engineer">QA Engineer</option>
                          <option value="Viewer">Viewer</option>
                        </select>
                      )}
                    </td>
                    <td className="py-4 px-6">
                      <button
                        onClick={() => handleToggleActive(u)}
                        disabled={u.id === currentAdmin.id}
                        className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[10px] font-bold uppercase border transition-all ${
                          u.is_active 
                            ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20 hover:bg-emerald-500/15' 
                            : 'bg-gray-850 text-gray-500 border-gray-800 hover:bg-gray-800'
                        }`}
                        title={u.id === currentAdmin.id ? 'Self deactivation disabled' : 'Click to toggle status'}
                      >
                        <span className={`h-1.5 w-1.5 rounded-full ${u.is_active ? 'bg-emerald-400' : 'bg-gray-600'}`}></span>
                        {u.is_active ? 'Active' : 'Deactivated'}
                      </button>
                    </td>
                    <td className="py-4 px-6 text-right">
                      {u.id !== currentAdmin.id ? (
                        <button
                          onClick={() => handleDelete(u.id)}
                          className="p-2 hover:bg-red-500/10 border border-transparent hover:border-red-500/20 text-gray-500 hover:text-red-400 rounded-lg transition-all"
                          title="Delete Account"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      ) : (
                        <span className="text-[10px] font-semibold text-gray-600 px-2 py-1">Current User</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="glass-panel p-12 text-center text-gray-500 text-sm">
            No system members found.
          </div>
        )}
      </div>

      {/* Right Column: Account Creation Form */}
      <div className="lg:col-span-1">
        {isFormOpen ? (
          <div className="glass-panel p-6 border-brand-500/20">
            <div className="flex items-center justify-between mb-6 border-b border-gray-850 pb-3">
              <h2 className="text-sm font-bold text-white uppercase tracking-wider flex items-center gap-1">
                <ShieldCheck className="h-4.5 w-4.5 text-brand-400" />
                Register Member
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
                <label className="block text-[10px] font-semibold text-gray-400 uppercase tracking-wider mb-1.5">Username</label>
                <input
                  {...register('username')}
                  type="text"
                  placeholder="e.g. jdoe"
                  className="w-full px-3 py-2 rounded bg-gray-955 border border-gray-800 text-white placeholder-gray-600 text-xs focus:border-brand-500 focus:outline-none"
                />
                {errors.username && <p className="text-[10px] text-red-400 mt-1">{errors.username.message}</p>}
              </div>

              <div>
                <label className="block text-[10px] font-semibold text-gray-400 uppercase tracking-wider mb-1.5">Email Address</label>
                <input
                  {...register('email')}
                  type="email"
                  placeholder="e.g. john@testdroid.pro"
                  className="w-full px-3 py-2 rounded bg-gray-955 border border-gray-800 text-white placeholder-gray-600 text-xs focus:border-brand-500 focus:outline-none"
                />
                {errors.email && <p className="text-[10px] text-red-400 mt-1">{errors.email.message}</p>}
              </div>

              <div>
                <label className="block text-[10px] font-semibold text-gray-400 uppercase tracking-wider mb-1.5">Full Name</label>
                <input
                  {...register('full_name')}
                  type="text"
                  placeholder="e.g. John Doe"
                  className="w-full px-3 py-2 rounded bg-gray-955 border border-gray-800 text-white placeholder-gray-600 text-xs focus:border-brand-500 focus:outline-none"
                />
                {errors.full_name && <p className="text-[10px] text-red-400 mt-1">{errors.full_name.message}</p>}
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-[10px] font-semibold text-gray-400 uppercase tracking-wider mb-1.5">Role Assignment</label>
                  <select
                    {...register('role')}
                    className="w-full py-2 px-3 rounded bg-gray-955 border border-gray-800 text-white text-xs focus:border-brand-500 focus:outline-none"
                  >
                    <option value="Admin">Admin</option>
                    <option value="QA Engineer">QA Engineer</option>
                    <option value="Viewer">Viewer</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[10px] font-semibold text-gray-400 uppercase tracking-wider mb-1.5">Password</label>
                  <input
                    {...register('password')}
                    type="password"
                    placeholder="Min 4 chars"
                    className="w-full px-3 py-2 rounded bg-gray-955 border border-gray-800 text-white placeholder-gray-600 text-xs focus:border-brand-500 focus:outline-none"
                  />
                  {errors.password && <p className="text-[10px] text-red-400 mt-1">{errors.password.message}</p>}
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
                      Save Account
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        ) : (
          <div className="glass-panel p-6 text-center text-xs text-gray-500 flex flex-col items-center gap-3">
            <div className="p-3 bg-gray-950/40 rounded-full border border-gray-850">
              <UsersIcon className="h-6 w-6 text-gray-600" />
            </div>
            <span>Click the "Add Member" button to register team accounts, adjust role access, or toggle user status.</span>
          </div>
        )}
      </div>
    </div>
  );
}

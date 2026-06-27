import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { useNavigate } from 'react-router-dom';
import { Bot, KeyRound, User as UserIcon, AlertCircle } from 'lucide-react';
import { api } from '../api/client';

const loginSchema = z.object({
  username: z.string().min(1, 'Username is required'),
  password: z.string().min(4, 'Password must be at least 4 characters'),
});

type LoginFields = z.infer<typeof loginSchema>;

export default function Login() {
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const { register, handleSubmit, setValue, formState: { errors } } = useForm<LoginFields>({
    resolver: zodResolver(loginSchema)
  });

  const onSubmit = async (data: LoginFields) => {
    setError(null);
    setLoading(true);
    try {
      const res = await api.post('/auth/login', data);
      localStorage.setItem('testdroid_token', res.data.access_token);
      navigate('/');
    } catch (err: any) {
      console.error('Login failed:', err);
      setError(err.response?.data?.detail || 'Incorrect username or password. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleQuickLogin = (user: string, pass: string) => {
    setValue('username', user);
    setValue('password', pass);
  };

  return (
    <div className="flex min-h-screen w-screen items-center justify-center bg-[#0b0f19] px-4">
      {/* Background decoration */}
      <div className="absolute top-1/4 left-1/4 h-96 w-96 rounded-full bg-brand-500/10 blur-[100px] pointer-events-none"></div>
      <div className="absolute bottom-1/4 right-1/4 h-96 w-96 rounded-full bg-purple-500/5 blur-[100px] pointer-events-none"></div>

      <div className="w-full max-w-md z-10">
        {/* Brand Logo Header */}
        <div className="flex flex-col items-center mb-8">
          <div className="bg-brand-600/10 p-3 rounded-xl border border-brand-500/20 mb-3">
            <Bot className="h-10 w-10 text-brand-500" />
          </div>
          <h1 className="text-3xl font-extrabold tracking-tight text-white">TestDroid Pro</h1>
          <p className="text-sm text-gray-400 mt-1.5">Mobile Test Intelligence & Validation Platform</p>
        </div>

        {/* Login Form Panel */}
        <div className="glass-panel p-8">
          <h2 className="text-lg font-bold text-white mb-6">Sign In to Dashboard</h2>
          
          {error && (
            <div className="mb-6 flex items-start gap-3 rounded-lg border border-red-500/20 bg-red-500/10 p-4 text-sm text-red-400">
              <AlertCircle className="h-5 w-5 flex-shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold">Authentication Failed</p>
                <p className="text-xs text-red-400/90 mt-0.5">{error}</p>
              </div>
            </div>
          )}

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">Username</label>
              <div className="relative">
                <UserIcon className="absolute left-3 top-3.5 h-4 w-4 text-gray-500" />
                <input
                  {...register('username')}
                  type="text"
                  placeholder="Enter username"
                  className="w-full pl-10 pr-4 py-3 rounded-lg bg-gray-950/80 border border-gray-800/80 text-white placeholder-gray-500 text-sm focus:border-brand-500 focus:outline-none transition-all"
                />
              </div>
              {errors.username && <p className="text-xs text-red-400 mt-1.5">{errors.username.message}</p>}
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">Password</label>
              <div className="relative">
                <KeyRound className="absolute left-3 top-3.5 h-4 w-4 text-gray-500" />
                <input
                  {...register('password')}
                  type="password"
                  placeholder="Enter password"
                  className="w-full pl-10 pr-4 py-3 rounded-lg bg-gray-950/80 border border-gray-800/80 text-white placeholder-gray-500 text-sm focus:border-brand-500 focus:outline-none transition-all"
                />
              </div>
              {errors.password && <p className="text-xs text-red-400 mt-1.5">{errors.password.message}</p>}
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 rounded-lg bg-brand-600 hover:bg-brand-500 text-white text-sm font-semibold tracking-wide shadow-lg shadow-brand-500/10 transition-all flex items-center justify-center gap-2"
            >
              {loading ? (
                <div className="h-4.5 w-4.5 animate-spin rounded-full border-2 border-white border-t-transparent"></div>
              ) : (
                'Access Workspace'
              )}
            </button>
          </form>

          {/* Quick Seeder Login Links */}
          <div className="mt-8 pt-6 border-t border-gray-800/60">
            <p className="text-xs font-semibold text-gray-400 tracking-wide uppercase mb-3">Quick Login (Demo Roles)</p>
            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => handleQuickLogin('admin', 'admin123')}
                className="py-2 text-center rounded bg-gray-950/60 border border-gray-850 hover:border-red-500/30 hover:text-red-400 text-[11px] font-medium text-gray-300 transition-all"
              >
                Admin
              </button>
              <button
                type="button"
                onClick={() => handleQuickLogin('qa', 'qa123')}
                className="py-2 text-center rounded bg-gray-950/60 border border-gray-850 hover:border-emerald-500/30 hover:text-emerald-400 text-[11px] font-medium text-gray-300 transition-all"
              >
                QA Engineer
              </button>
              <button
                type="button"
                onClick={() => handleQuickLogin('viewer', 'viewer123')}
                className="py-2 text-center rounded bg-gray-950/60 border border-gray-850 hover:border-blue-500/30 hover:text-blue-400 text-[11px] font-medium text-gray-300 transition-all"
              >
                Viewer
              </button>
            </div>
            <p className="text-[10px] text-gray-500 mt-2 text-center">Passwords match: [role]123 (e.g. admin123)</p>
          </div>
        </div>
      </div>
    </div>
  );
}

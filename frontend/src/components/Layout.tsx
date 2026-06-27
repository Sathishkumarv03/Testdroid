import { useEffect, useState } from 'react';
import { NavLink, useNavigate, Outlet } from 'react-router-dom';
import { 
  LayoutDashboard, 
  FolderGit2, 
  Smartphone, 
  PlayCircle, 
  Users, 
  LogOut, 
  Bot, 
  Activity 
} from 'lucide-react';
import { api } from '../api/client';
import type { User } from '../types';

export default function Layout() {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    const fetchUser = async () => {
      try {
        const res = await api.get<User>('/auth/me');
        setUser(res.data);
      } catch (err) {
        console.error('Failed to authenticate session:', err);
        localStorage.removeItem('testdroid_token');
        navigate('/login');
      } finally {
        setLoading(false);
      }
    };

    const token = localStorage.getItem('testdroid_token');
    if (!token) {
      navigate('/login');
    } else {
      fetchUser();
    }
  }, [navigate]);

  const handleLogout = () => {
    localStorage.removeItem('testdroid_token');
    navigate('/login');
  };

  if (loading) {
    return (
      <div className="flex h-screen w-screen items-center justify-center bg-[#0b0f19]">
        <div className="flex flex-col items-center gap-3">
          <div className="h-10 w-10 animate-spin rounded-full border-4 border-brand-500 border-t-transparent"></div>
          <p className="text-sm font-medium text-gray-400">Loading TestDroid Pro...</p>
        </div>
      </div>
    );
  }

  const roleColors = {
    Admin: 'bg-red-500/10 text-red-400 border border-red-500/20',
    'QA Engineer': 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20',
    Viewer: 'bg-blue-500/10 text-blue-400 border border-blue-500/20',
  };

  return (
    <div className="flex h-screen w-screen overflow-hidden bg-[#0b0f19]">
      {/* Sidebar */}
      <aside className="w-64 flex-shrink-0 bg-gray-950/80 border-r border-gray-800/80 backdrop-blur-md flex flex-col justify-between">
        <div>
          {/* Logo */}
          <div className="h-16 flex items-center gap-3 px-6 border-b border-gray-800/60">
            <div className="bg-brand-600/20 p-1.5 rounded-lg border border-brand-500/20">
              <Bot className="h-6 w-6 text-brand-500 animate-pulse" />
            </div>
            <span className="text-lg font-bold tracking-tight text-white flex items-center gap-1.5">
              TestDroid <span className="text-brand-500 text-xs px-1.5 py-0.5 rounded bg-brand-500/10 border border-brand-500/20">PRO</span>
            </span>
          </div>

          {/* Navigation Links */}
          <nav className="mt-6 px-4 space-y-1">
            <NavLink
              to="/"
              className={({ isActive }) =>
                `flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-medium transition-all ${
                  isActive
                    ? 'bg-brand-600/10 text-brand-400 border border-brand-500/15'
                    : 'text-gray-400 hover:text-white hover:bg-gray-900/60'
                }`
              }
            >
              <LayoutDashboard className="h-4 w-4" />
              Dashboard
            </NavLink>

            <NavLink
              to="/projects"
              className={({ isActive }) =>
                `flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-medium transition-all ${
                  isActive
                    ? 'bg-brand-600/10 text-brand-400 border border-brand-500/15'
                    : 'text-gray-400 hover:text-white hover:bg-gray-900/60'
                }`
              }
            >
              <FolderGit2 className="h-4 w-4" />
              Project Registry
            </NavLink>

            <NavLink
              to="/devices"
              className={({ isActive }) =>
                `flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-medium transition-all ${
                  isActive
                    ? 'bg-brand-600/10 text-brand-400 border border-brand-500/15'
                    : 'text-gray-400 hover:text-white hover:bg-gray-900/60'
                }`
              }
            >
              <Smartphone className="h-4 w-4" />
              Device Catalog
            </NavLink>

            <NavLink
              to="/runs"
              className={({ isActive }) =>
                `flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-medium transition-all ${
                  isActive
                    ? 'bg-brand-600/10 text-brand-400 border border-brand-500/15'
                    : 'text-gray-400 hover:text-white hover:bg-gray-900/60'
                }`
              }
            >
              <PlayCircle className="h-4 w-4" />
              Test Runs
            </NavLink>

            {/* Admin Only Link */}
            {user?.role === 'Admin' && (
              <NavLink
                to="/users"
                className={({ isActive }) =>
                  `flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-medium transition-all ${
                    isActive
                      ? 'bg-brand-600/10 text-brand-400 border border-brand-500/15'
                      : 'text-gray-400 hover:text-white hover:bg-gray-900/60'
                  }`
                }
              >
                <Users className="h-4 w-4" />
                Team Members
              </NavLink>
            )}
          </nav>
        </div>

        {/* User Card */}
        <div className="p-4 border-t border-gray-800/60 bg-gray-950/40">
          <div className="flex flex-col gap-3">
            <div className="flex items-center gap-3">
              <div className="h-9 w-9 rounded-full bg-brand-600/10 border border-brand-500/20 flex items-center justify-center text-brand-400 font-semibold uppercase">
                {user?.full_name.substring(0, 2)}
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-xs font-semibold text-white truncate">{user?.full_name}</p>
                <span className={`inline-block mt-0.5 px-1.5 py-0.5 rounded text-[10px] font-semibold ${roleColors[user?.role || 'Viewer']}`}>
                  {user?.role}
                </span>
              </div>
            </div>
            <button
              onClick={handleLogout}
              className="flex w-full items-center justify-center gap-2 rounded-lg border border-gray-800/80 bg-gray-900/60 hover:bg-red-500/10 hover:border-red-500/30 hover:text-red-400 py-2 text-xs font-medium text-gray-400 transition-all duration-200"
            >
              <LogOut className="h-3.5 w-3.5" />
              Sign Out
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="flex-1 flex flex-col min-w-0 overflow-y-auto">
        <header className="h-16 bg-gray-950/20 border-b border-gray-800/40 flex items-center justify-between px-8 flex-shrink-0">
          <div className="flex items-center gap-2">
            <Activity className="h-4 w-4 text-brand-500" />
            <span className="text-xs text-gray-400 font-medium tracking-wider uppercase">Android Platform Agent Active</span>
          </div>
          <div className="flex items-center gap-3">
            <span className="text-xs text-gray-500">Local System Status: Normal</span>
            <span className="h-2 w-2 rounded-full bg-emerald-500 animate-ping"></span>
          </div>
        </header>
        <div className="p-8 flex-1">
          <Outlet context={{ user }} />
        </div>
      </main>
    </div>
  );
}

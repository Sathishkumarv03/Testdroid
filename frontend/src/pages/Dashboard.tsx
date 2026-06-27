import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { api } from '../api/client';
import type { DashboardStats, Project, Device } from '../types';
import { 
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, 
  PieChart, Pie, Cell 
} from 'recharts';
import { 
  Play, 
  CheckCircle2, 
  Clock, 
  ShieldAlert, 
  SlidersHorizontal, 
  RefreshCw,
  Activity
} from 'lucide-react';
import { Link } from 'react-router-dom';

export default function Dashboard() {
  const [filterProject, setFilterProject] = useState<string>('');
  const [filterDevice, setFilterDevice] = useState<string>('');
  const [filterVersion, setFilterVersion] = useState<string>('');
  const [filterStatus, setFilterStatus] = useState<string>('');

  // 1. Fetch Projects & Devices list for filters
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

  // 2. Fetch dashboard statistics
  const { data: stats, isLoading, isRefetching, refetch } = useQuery<DashboardStats>({
    queryKey: ['dashboard-stats', filterProject, filterDevice, filterVersion, filterStatus],
    queryFn: async () => {
      const params: any = {};
      if (filterProject) params.project_id = filterProject;
      if (filterDevice) params.device_id = filterDevice;
      if (filterVersion) params.android_version = filterVersion;
      if (filterStatus) params.status = filterStatus;
      
      const res = await api.get('/dashboard', { params });
      return res.data;
    }
  });

  const handleResetFilters = () => {
    setFilterProject('');
    setFilterDevice('');
    setFilterVersion('');
    setFilterStatus('');
  };

  const chartColors = {
    passed: '#10b981', // emerald
    failed: '#ef4444', // red
    skipped: '#f59e0b', // amber
    draft: '#6b7280', // gray
    queued: '#8b5cf6', // purple
    running: '#0c85e9', // brand/blue
    severities: ['#3b82f6', '#f59e0b', '#f97316', '#ef4444'], // low, medium, high, critical
  };

  const renderKPIs = () => {
    if (!stats) return null;
    return (
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
        {/* KPI 1 */}
        <div className="glass-card p-6 flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider">Total Test Runs</p>
            <p className="text-3xl font-extrabold text-white mt-1.5">{stats.total_runs}</p>
          </div>
          <div className="bg-brand-500/10 p-3 rounded-lg border border-brand-500/10">
            <Play className="h-6 w-6 text-brand-400" />
          </div>
        </div>

        {/* KPI 2 */}
        <div className="glass-card p-6 flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider">Completed Runs</p>
            <p className="text-3xl font-extrabold text-emerald-400 mt-1.5">{stats.completed_runs}</p>
          </div>
          <div className="bg-emerald-500/10 p-3 rounded-lg border border-emerald-500/10">
            <CheckCircle2 className="h-6 w-6 text-emerald-400" />
          </div>
        </div>

        {/* KPI 3 */}
        <div className="glass-card p-6 flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider">Avg. Pass Rate</p>
            <p className="text-3xl font-extrabold text-white mt-1.5">{stats.pass_rate_percentage}%</p>
          </div>
          <div className="bg-indigo-500/10 p-3 rounded-lg border border-indigo-500/10">
            <Activity className="h-6 w-6 text-indigo-400" />
          </div>
        </div>

        {/* KPI 4 */}
        <div className="glass-card p-6 flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider">Avg. Case Duration</p>
            <p className="text-3xl font-extrabold text-brand-400 mt-1.5">{stats.average_duration_seconds}s</p>
          </div>
          <div className="bg-brand-500/10 p-3 rounded-lg border border-brand-500/10">
            <Clock className="h-6 w-6 text-brand-400" />
          </div>
        </div>
      </div>
    );
  };

  return (
    <div>
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-white">Mobile Test Intelligence Dashboard</h1>
          <p className="text-sm text-gray-400 mt-0.5">Real-time health insights across devices, apps, and OS build runtimes.</p>
        </div>
        <button
          onClick={() => refetch()}
          className="self-start flex items-center gap-2 rounded-lg border border-gray-800 bg-gray-900/60 hover:bg-gray-800 text-gray-300 px-4 py-2 text-xs font-semibold tracking-wide transition-all"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${isRefetching ? 'animate-spin' : ''}`} />
          Refresh Stats
        </button>
      </div>

      {/* Filter Panel */}
      <div className="glass-panel p-6 mb-8">
        <div className="flex items-center gap-2 mb-4 border-b border-gray-800/60 pb-3">
          <SlidersHorizontal className="h-4 w-4 text-brand-400" />
          <h2 className="text-sm font-semibold text-white uppercase tracking-wider">Analytics Target Filters</h2>
        </div>
        
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
          {/* Project Filter */}
          <div>
            <label className="block text-[10px] font-semibold text-gray-400 uppercase tracking-wider mb-1.5">Application / Project</label>
            <select
              value={filterProject}
              onChange={(e) => setFilterProject(e.target.value)}
              className="w-full py-2 px-3 rounded-lg bg-gray-950/80 border border-gray-800/80 text-gray-300 text-xs focus:border-brand-500 focus:outline-none"
            >
              <option value="">All Applications</option>
              {projects?.map(p => (
                <option key={p.id} value={p.id}>{p.app_name}</option>
              ))}
            </select>
          </div>

          {/* Device Filter */}
          <div>
            <label className="block text-[10px] font-semibold text-gray-400 uppercase tracking-wider mb-1.5">Device Target</label>
            <select
              value={filterDevice}
              onChange={(e) => setFilterDevice(e.target.value)}
              className="w-full py-2 px-3 rounded-lg bg-gray-950/80 border border-gray-800/80 text-gray-300 text-xs focus:border-brand-500 focus:outline-none"
            >
              <option value="">All Devices</option>
              {devices?.map(d => (
                <option key={d.id} value={d.id}>{d.manufacturer} {d.model_name}</option>
              ))}
            </select>
          </div>

          {/* OS Filter */}
          <div>
            <label className="block text-[10px] font-semibold text-gray-400 uppercase tracking-wider mb-1.5">Android Version</label>
            <select
              value={filterVersion}
              onChange={(e) => setFilterVersion(e.target.value)}
              className="w-full py-2 px-3 rounded-lg bg-gray-950/80 border border-gray-800/80 text-gray-300 text-xs focus:border-brand-500 focus:outline-none"
            >
              <option value="">All Versions</option>
              <option value="12">Android 12</option>
              <option value="13">Android 13</option>
              <option value="14">Android 14</option>
            </select>
          </div>

          {/* Status Filter */}
          <div>
            <label className="block text-[10px] font-semibold text-gray-400 uppercase tracking-wider mb-1.5">Run Status</label>
            <div className="flex gap-2">
              <select
                value={filterStatus}
                onChange={(e) => setFilterStatus(e.target.value)}
                className="flex-1 py-2 px-3 rounded-lg bg-gray-950/80 border border-gray-800/80 text-gray-300 text-xs focus:border-brand-500 focus:outline-none"
              >
                <option value="">All Statuses</option>
                <option value="draft">Draft</option>
                <option value="queued">Queued</option>
                <option value="running">Running</option>
                <option value="completed">Completed</option>
                <option value="failed">Failed</option>
                <option value="cancelled">Cancelled</option>
              </select>
              {(filterProject || filterDevice || filterVersion || filterStatus) && (
                <button
                  onClick={handleResetFilters}
                  className="px-3 rounded-lg bg-gray-900 border border-gray-800 text-[10px] font-bold uppercase hover:bg-gray-850 hover:text-white text-gray-400"
                >
                  Reset
                </button>
              )}
            </div>
          </div>
        </div>
      </div>

      {isLoading ? (
        <div className="flex h-64 items-center justify-center">
          <div className="flex flex-col items-center gap-3">
            <div className="h-8 w-8 animate-spin rounded-full border-4 border-brand-500 border-t-transparent"></div>
            <p className="text-xs text-gray-400">Loading metrics data...</p>
          </div>
        </div>
      ) : (
        <>
          {renderKPIs()}

          {/* Charts Row 1 */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 mb-8">
            {/* Chart 1: Pass vs Fail Ratio */}
            <div className="glass-panel p-6">
              <h3 className="text-sm font-semibold text-white tracking-wide uppercase mb-6">Test Runs Outcome Split</h3>
              <div className="h-64">
                {stats && stats.completed_runs > 0 ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={[
                          { name: 'Passed', value: stats.passed_count },
                          { name: 'Failed', value: stats.failed_count }
                        ]}
                        cx="50%"
                        cy="50%"
                        innerRadius={60}
                        outerRadius={80}
                        paddingAngle={5}
                        dataKey="value"
                      >
                        <Cell fill={chartColors.passed} />
                        <Cell fill={chartColors.failed} />
                      </Pie>
                      <Tooltip 
                        contentStyle={{ backgroundColor: '#111827', borderColor: '#374151', borderRadius: '8px' }}
                        itemStyle={{ color: '#fff' }}
                      />
                      <Legend verticalAlign="bottom" height={36} iconType="circle" />
                    </PieChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="h-full flex items-center justify-center text-xs text-gray-500">
                    No run execution history found for current filters.
                  </div>
                )}
              </div>
            </div>

            {/* Chart 2: Runs Status Distribution */}
            <div className="glass-panel p-6">
              <h3 className="text-sm font-semibold text-white tracking-wide uppercase mb-6">Execution Status Distribution</h3>
              <div className="h-64">
                {stats && stats.runs_by_status.length > 0 ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={stats.runs_by_status}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#1f2937" />
                      <XAxis dataKey="status" stroke="#9ca3af" fontSize={11} />
                      <YAxis stroke="#9ca3af" fontSize={11} allowDecimals={false} />
                      <Tooltip 
                        contentStyle={{ backgroundColor: '#111827', borderColor: '#374151', borderRadius: '8px' }}
                        itemStyle={{ color: '#fff' }}
                      />
                      <Bar dataKey="count" radius={[4, 4, 0, 0]}>
                        {stats.runs_by_status.map((entry, index) => {
                          const status = entry.status.toLowerCase();
                          const color = (chartColors as any)[status] || '#6b7280';
                          return <Cell key={`cell-${index}`} fill={color} />;
                        })}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="h-full flex items-center justify-center text-xs text-gray-500">
                    No data available.
                  </div>
                )}
              </div>
            </div>

            {/* Chart 3: Severity Distribution of Failures */}
            <div className="glass-panel p-6">
              <h3 className="text-sm font-semibold text-white tracking-wide uppercase mb-6">Failure Severity Hotspots</h3>
              <div className="h-64">
                {stats && stats.severity_distribution.length > 0 ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={stats.severity_distribution}
                        cx="50%"
                        cy="50%"
                        outerRadius={80}
                        dataKey="count"
                        nameKey="severity"
                      >
                        {stats.severity_distribution.map((_, index) => (
                          <Cell 
                            key={`cell-${index}`} 
                            fill={chartColors.severities[index % chartColors.severities.length]} 
                          />
                        ))}
                      </Pie>
                      <Tooltip 
                        contentStyle={{ backgroundColor: '#111827', borderColor: '#374151', borderRadius: '8px' }}
                        itemStyle={{ color: '#fff' }}
                      />
                      <Legend verticalAlign="bottom" height={36} iconType="circle" />
                    </PieChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="h-full flex items-center justify-center text-xs text-emerald-400 font-semibold bg-emerald-500/5 rounded-lg border border-emerald-500/10 p-4 text-center">
                    Excellent: 0 active test case failures recorded!
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Charts Row 2 */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-8">
            {/* Top Failing Devices */}
            <div className="glass-panel p-6">
              <h3 className="text-sm font-semibold text-white tracking-wide uppercase mb-4">Device Failure Susceptibility</h3>
              <div className="h-64">
                {stats && stats.top_failing_devices.length > 0 ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={stats.top_failing_devices} layout="vertical">
                      <CartesianGrid strokeDasharray="3 3" stroke="#1f2937" />
                      <XAxis type="number" stroke="#9ca3af" fontSize={11} tickFormatter={(val) => `${val}%`} />
                      <YAxis dataKey="device_name" type="category" stroke="#9ca3af" fontSize={11} width={120} />
                      <Tooltip 
                        contentStyle={{ backgroundColor: '#111827', borderColor: '#374151', borderRadius: '8px' }}
                        itemStyle={{ color: '#fff' }}
                        formatter={(val) => [`${val}%`, 'Failure Rate']}
                      />
                      <Bar dataKey="failure_rate" fill="#ef4444" radius={[0, 4, 4, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="h-full flex items-center justify-center text-xs text-gray-500">
                    No device analytics available.
                  </div>
                )}
              </div>
            </div>

            {/* Top Failing Android Versions */}
            <div className="glass-panel p-6">
              <h3 className="text-sm font-semibold text-white tracking-wide uppercase mb-4">Android Version Failure Susceptibility</h3>
              <div className="h-64">
                {stats && stats.top_failing_versions.length > 0 ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={stats.top_failing_versions} layout="vertical">
                      <CartesianGrid strokeDasharray="3 3" stroke="#1f2937" />
                      <XAxis type="number" stroke="#9ca3af" fontSize={11} tickFormatter={(val) => `${val}%`} />
                      <YAxis dataKey="android_version" type="category" stroke="#9ca3af" fontSize={11} width={80} tickFormatter={(val) => `Android ${val}`} />
                      <Tooltip 
                        contentStyle={{ backgroundColor: '#111827', borderColor: '#374151', borderRadius: '8px' }}
                        itemStyle={{ color: '#fff' }}
                        formatter={(val) => [`${val}%`, 'Failure Rate']}
                      />
                      <Bar dataKey="failure_rate" fill="#f59e0b" radius={[0, 4, 4, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="h-full flex items-center justify-center text-xs text-gray-500">
                    No OS analytics available.
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Lists Row */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            {/* Recent Failed Test Cases */}
            <div className="glass-panel p-6">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-sm font-semibold text-white tracking-wide uppercase">Recent Test Case Anomalies</h3>
                <span className="text-[10px] px-2 py-0.5 rounded bg-red-500/10 border border-red-500/20 text-red-400 font-semibold uppercase">Failed Cases</span>
              </div>
              <div className="overflow-x-auto">
                {stats && stats.recent_failed_cases.length > 0 ? (
                  <table className="w-full text-left text-xs border-collapse">
                    <thead>
                      <tr className="border-b border-gray-800 text-gray-400 uppercase tracking-wider text-[10px]">
                        <th className="py-2.5 font-semibold">Test Case</th>
                        <th className="py-2.5 font-semibold">Run ID / Name</th>
                        <th className="py-2.5 font-semibold">Severity</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-800/40">
                      {stats.recent_failed_cases.map(fc => (
                        <tr key={fc.id} className="hover:bg-gray-900/20">
                          <td className="py-3 font-semibold text-red-400 flex items-center gap-1.5">
                            <ShieldAlert className="h-3.5 w-3.5 flex-shrink-0" />
                            {fc.test_case_name}
                          </td>
                          <td className="py-3">
                            <Link to={`/runs/${fc.run_id}`} className="text-gray-300 hover:text-brand-400 font-medium">
                              #{fc.run_id} - {fc.run_name}
                            </Link>
                          </td>
                          <td className="py-3">
                            <span className="px-2 py-0.5 rounded text-[10px] font-bold uppercase bg-red-500/10 text-red-400 border border-red-500/20">
                              {fc.severity}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                ) : (
                  <div className="text-center py-6 text-xs text-gray-500">
                    No failed test cases recorded.
                  </div>
                )}
              </div>
            </div>

            {/* Project Summaries */}
            <div className="glass-panel p-6">
              <h3 className="text-sm font-semibold text-white tracking-wide uppercase mb-4">Application Health Summary</h3>
              <div className="overflow-x-auto">
                {stats && stats.project_summaries.length > 0 ? (
                  <table className="w-full text-left text-xs border-collapse">
                    <thead>
                      <tr className="border-b border-gray-800 text-gray-400 uppercase tracking-wider text-[10px]">
                        <th className="py-2.5 font-semibold">Application</th>
                        <th className="py-2.5 font-semibold">Total Runs</th>
                        <th className="py-2.5 font-semibold">Pass Rate</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-800/40">
                      {stats.project_summaries.map(ps => (
                        <tr key={ps.project_id} className="hover:bg-gray-900/20">
                          <td className="py-3 font-semibold text-white">
                            <Link to={`/projects`} className="hover:text-brand-400">
                              {ps.app_name}
                            </Link>
                          </td>
                          <td className="py-3 text-gray-300 font-medium">{ps.total_runs} runs</td>
                          <td className="py-3">
                            <div className="flex items-center gap-2">
                              <div className="w-24 bg-gray-800 h-2 rounded-full overflow-hidden border border-gray-700/50">
                                <div 
                                  className={`h-full rounded-full ${
                                    ps.pass_rate >= 80 ? 'bg-emerald-500' : ps.pass_rate >= 50 ? 'bg-amber-500' : 'bg-red-500'
                                  }`}
                                  style={{ width: `${ps.pass_rate}%` }}
                                ></div>
                              </div>
                              <span className="font-bold text-gray-200 text-[11px]">{ps.pass_rate}%</span>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                ) : (
                  <div className="text-center py-6 text-xs text-gray-500">
                    No application data loaded.
                  </div>
                )}
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}

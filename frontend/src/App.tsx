import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import Layout from './components/Layout';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import Projects from './pages/Projects';
import Devices from './pages/Devices';
import Runs from './pages/Runs';
import RunDetails from './pages/RunDetails';
import Users from './pages/Users';

// Create TanStack Query client for fetching and caching
const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      refetchOnWindowFocus: false,
      retry: 1,
    },
  },
});

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <Routes>
          {/* Login is publicly accessible */}
          <Route path="/login" element={<Login />} />
          
          {/* Main workspace layout with auth validation */}
          <Route element={<Layout />}>
            <Route path="/" element={<Dashboard />} />
            <Route path="/projects" element={<Projects />} />
            <Route path="/devices" element={<Devices />} />
            <Route path="/runs" element={<Runs />} />
            <Route path="/runs/:id" element={<RunDetails />} />
            <Route path="/users" element={<Users />} />
          </Route>
          
          {/* Catch-all Redirect */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </QueryClientProvider>
  );
}

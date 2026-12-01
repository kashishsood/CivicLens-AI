import React from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  ArcElement,
  Title,
  Tooltip,
  Legend,
} from 'chart.js';
import { Line, Bar, Doughnut } from 'react-chartjs-2';
import { BarChart3, PieChart, TrendingUp, Clock, CheckCircle2 } from 'lucide-react';
import { Navbar } from '../components/common/Navbar';
import { Footer } from '../components/common/Footer';
import { analyticsApi } from '../api/client';

// Register ChartJS plugins
ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  ArcElement,
  Title,
  Tooltip,
  Legend
);

export const AuthorityAnalyticsPage: React.FC = () => {
  const { data: summary } = useQuery({
    queryKey: ['analytics-summary'],
    queryFn: analyticsApi.getSummary,
  });

  const { data: trendsData } = useQuery({
    queryKey: ['analytics-trends'],
    queryFn: analyticsApi.getTrends,
  });

  // Issue Category Doughnut Chart Config
  const categoryChartData = {
    labels: summary ? Object.keys(summary.by_issue_type).map((k) => k.replace('_', ' ').toUpperCase()) : [],
    datasets: [
      {
        data: summary ? Object.values(summary.by_issue_type) : [],
        backgroundColor: ['#ef4444', '#f97316', '#f59e0b', '#3b82f6', '#06b6d4', '#64748b'],
        borderColor: '#0f172a',
        borderWidth: 2,
      },
    ],
  };

  // Severity Distribution Bar Chart Config
  const severityOrder = ['low', 'medium', 'high', 'critical'];
  const severityColors: Record<string, string> = {
    low: '#10b981',
    medium: '#f59e0b',
    high: '#f97316',
    critical: '#ef4444',
  };
  const severityKeys = summary
    ? severityOrder.filter((k) => k in summary.by_severity).concat(
        Object.keys(summary.by_severity).filter((k) => !severityOrder.includes(k))
      )
    : [];

  const severityChartData = {
    labels: severityKeys.map((k) => k.toUpperCase()),
    datasets: [
      {
        label: 'Complaint Count',
        data: severityKeys.map((k) => summary?.by_severity[k] ?? 0),
        backgroundColor: severityKeys.map((k) => severityColors[k] || '#64748b'),
        borderRadius: 8,
      },
    ],
  };

  // Trends Line Chart Config
  const trendsChartData = {
    labels: trendsData?.trends.map((t) => t.date) || [],
    datasets: [
      {
        label: 'New Complaints Submitted',
        data: trendsData?.trends.map((t) => t.created_count) || [],
        borderColor: '#3b82f6',
        backgroundColor: 'rgba(59, 130, 246, 0.1)',
        tension: 0.3,
        fill: true,
      },
      {
        label: 'Resolved by Authority',
        data: trendsData?.trends.map((t) => t.resolved_count) || [],
        borderColor: '#10b981',
        backgroundColor: 'rgba(16, 185, 129, 0.1)',
        tension: 0.3,
        fill: true,
      },
    ],
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-950 text-slate-100">
      <Navbar />

      <main className="flex-1 max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-8">
          <div className="flex items-center gap-2 text-purple-400 text-xs font-semibold uppercase tracking-wider mb-1">
            <BarChart3 className="w-4 h-4" /> Municipal Performance Intelligence
          </div>
          <h1 className="text-3xl font-extrabold text-white">Analytics & Trends Dashboard</h1>
          <p className="text-slate-400 text-sm mt-1">Hazard category breakdown, severity distributions & resolution velocity</p>
        </div>

        {/* Charts Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 mb-8">
          {/* Doughnut Chart */}
          <div className="glass-panel p-6 flex flex-col justify-between">
            <h3 className="text-base font-bold text-white mb-4 flex items-center gap-2">
              <PieChart className="w-4 h-4 text-cyan-400" /> Issue Type Breakdown
            </h3>
            <div className="h-64 flex items-center justify-center">
              <Doughnut
                data={categoryChartData}
                options={{
                  responsive: true,
                  maintainAspectRatio: false,
                  plugins: { legend: { position: 'bottom', labels: { color: '#cbd5e1' } } },
                }}
              />
            </div>
          </div>

          {/* Severity Bar Chart */}
          <div className="glass-panel p-6 flex flex-col justify-between">
            <h3 className="text-base font-bold text-white mb-4 flex items-center gap-2">
              <BarChart3 className="w-4 h-4 text-rose-400" /> Severity Level Breakdown
            </h3>
            <div className="h-64 flex items-center justify-center">
              <Bar
                data={severityChartData}
                options={{
                  responsive: true,
                  maintainAspectRatio: false,
                  plugins: { legend: { display: false } },
                  scales: {
                    x: { ticks: { color: '#94a3b8' }, grid: { color: '#1e293b' } },
                    y: { ticks: { color: '#94a3b8' }, grid: { color: '#1e293b' } },
                  },
                }}
              />
            </div>
          </div>

          {/* Quick Metrics */}
          <div className="glass-panel p-6 flex flex-col justify-between space-y-4">
            <h3 className="text-base font-bold text-white flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-emerald-400" /> Efficiency KPIs
            </h3>

            <div className="p-4 rounded-xl bg-slate-950/60 border border-slate-800">
              <span className="text-xs text-slate-400 font-medium block">Average Resolution Velocity</span>
              <span className="text-3xl font-extrabold text-purple-400 mt-1 block">{summary?.avg_resolution_hours ?? 0} hrs</span>
              <span className="text-[11px] text-slate-500 mt-1 block">Time from citizen report to crew completion</span>
            </div>

            <div className="p-4 rounded-xl bg-slate-950/60 border border-slate-800">
              <span className="text-xs text-slate-400 font-medium block">Duplicate Reports Merged</span>
              <span className="text-3xl font-extrabold text-amber-400 mt-1 block">{summary?.duplicates_prevented ?? 0}</span>
              <span className="text-[11px] text-slate-500 mt-1 block">PostGIS geospatial duplicate suppression rate</span>
            </div>
          </div>
        </div>

        {/* Line Chart: Trends Over Time */}
        <div className="glass-panel p-6">
          <h3 className="text-base font-bold text-white mb-4 flex items-center gap-2">
            <TrendingUp className="w-4 h-4 text-blue-400" /> 14-Day Submission vs Resolution Trends
          </h3>
          <div className="h-80">
            <Line
              data={trendsChartData}
              options={{
                responsive: true,
                maintainAspectRatio: false,
                plugins: { legend: { position: 'top', labels: { color: '#cbd5e1' } } },
                scales: {
                  x: { ticks: { color: '#94a3b8' }, grid: { color: '#1e293b' } },
                  y: { ticks: { color: '#94a3b8' }, grid: { color: '#1e293b' } },
                },
              }}
            />
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
};

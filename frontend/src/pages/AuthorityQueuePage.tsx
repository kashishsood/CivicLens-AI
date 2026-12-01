import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  Filter,
  HelpCircle,
  Layers,
  Search,
  Users,
  Eye,
  ArrowUpDown,
  Zap,
} from 'lucide-react';
import { Navbar } from '../components/common/Navbar';
import { Footer } from '../components/common/Footer';
import { PriorityBreakdownDrawer } from '../components/authority/PriorityBreakdownDrawer';
import { ComplaintDetailModal } from '../components/authority/ComplaintDetailModal';
import { complaintsApi, analyticsApi } from '../api/client';
import { Complaint } from '../types';

export const AuthorityQueuePage: React.FC = () => {
  const [search, setSearch] = useState<string>('');
  const [statusFilter, setStatusFilter] = useState<string>('');
  const [issueTypeFilter, setIssueTypeFilter] = useState<string>('');
  const [severityFilter, setSeverityFilter] = useState<string>('');
  const [sortBy, setSortBy] = useState<'priority' | 'created_at'>('priority');

  const [breakdownComplaint, setBreakdownComplaint] = useState<Complaint | null>(null);
  const [detailComplaint, setDetailComplaint] = useState<Complaint | null>(null);

  // Fetch KPI Summary Metrics
  const { data: summary } = useQuery({
    queryKey: ['authority-summary'],
    queryFn: analyticsApi.getSummary,
  });

  // Fetch Ranked Complaints List
  const { data: complaints = [], isLoading, refetch } = useQuery({
    queryKey: ['authority-complaints', statusFilter, issueTypeFilter, severityFilter, search, sortBy],
    queryFn: () =>
      complaintsApi.list({
        status: statusFilter || undefined,
        issue_type: issueTypeFilter || undefined,
        severity: severityFilter || undefined,
        search: search || undefined,
        sort_by: sortBy,
      }),
  });

  return (
    <div className="min-h-screen flex flex-col bg-slate-950 text-slate-100">
      <Navbar />

      <main className="flex-1 max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-8">
          <div className="flex items-center gap-2 text-blue-400 text-xs font-semibold uppercase tracking-wider mb-1">
            <Zap className="w-4 h-4" /> Municipal Authority Control Center
          </div>
          <h1 className="text-3xl font-extrabold text-white">AI-Ranked Priority Queue</h1>
          <p className="text-slate-400 text-sm mt-1">
            Complaints dynamically ordered by computer vision severity, OSM public impact & report frequency
          </p>
        </div>

        {/* KPI Cards Grid */}
        <div className="grid grid-cols-2 md:grid-cols-5 gap-4 mb-8">
          <div className="glass-panel p-4 border-l-4 border-l-blue-500">
            <div className="flex items-center justify-between">
              <span className="text-xs text-slate-400 font-medium">Open Complaints</span>
              <AlertTriangle className="w-4 h-4 text-blue-400" />
            </div>
            <span className="text-2xl font-bold text-white mt-2 block">{summary?.open_complaints ?? '...'}</span>
          </div>

          <div className="glass-panel p-4 border-l-4 border-l-rose-500">
            <div className="flex items-center justify-between">
              <span className="text-xs text-slate-400 font-medium">Critical Hazards</span>
              <AlertTriangle className="w-4 h-4 text-rose-400" />
            </div>
            <span className="text-2xl font-bold text-rose-400 mt-2 block">{summary?.critical_complaints ?? '...'}</span>
          </div>

          <div className="glass-panel p-4 border-l-4 border-l-emerald-500">
            <div className="flex items-center justify-between">
              <span className="text-xs text-slate-400 font-medium">Resolved This Week</span>
              <CheckCircle2 className="w-4 h-4 text-emerald-400" />
            </div>
            <span className="text-2xl font-bold text-emerald-400 mt-2 block">{summary?.resolved_this_week ?? '...'}</span>
          </div>

          <div className="glass-panel p-4 border-l-4 border-l-purple-500">
            <div className="flex items-center justify-between">
              <span className="text-xs text-slate-400 font-medium">Avg Resolution Time</span>
              <Clock className="w-4 h-4 text-purple-400" />
            </div>
            <span className="text-2xl font-bold text-white mt-2 block">{summary?.avg_resolution_hours ?? '...'} hrs</span>
          </div>

          <div className="glass-panel p-4 border-l-4 border-l-amber-500">
            <div className="flex items-center justify-between">
              <span className="text-xs text-slate-400 font-medium">Duplicates Prevented</span>
              <Layers className="w-4 h-4 text-amber-400" />
            </div>
            <span className="text-2xl font-bold text-amber-400 mt-2 block">{summary?.duplicates_prevented ?? '...'}</span>
          </div>
        </div>

        {/* Filters and Controls */}
        <div className="glass-panel p-4 mb-6 flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-3 flex-1">
            <div className="relative min-w-[220px]">
              <Search className="w-4 h-4 text-slate-500 absolute left-3 top-3" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search description, street..."
                className="w-full bg-slate-950 border border-slate-800 rounded-lg pl-10 pr-3 py-2 text-sm text-slate-100 focus:outline-none focus:border-blue-500"
              />
            </div>

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="bg-slate-950 border border-slate-800 text-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-blue-500"
            >
              <option value="">All Statuses</option>
              <option value="submitted">Submitted</option>
              <option value="verified">Verified</option>
              <option value="assigned">Assigned</option>
              <option value="in_progress">In Progress</option>
              <option value="resolved">Resolved</option>
            </select>

            <select
              value={issueTypeFilter}
              onChange={(e) => setIssueTypeFilter(e.target.value)}
              className="bg-slate-950 border border-slate-800 text-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-blue-500"
            >
              <option value="">All Issue Categories</option>
              <option value="pothole">Potholes</option>
              <option value="road_crack">Road Cracks</option>
              <option value="garbage">Garbage</option>
              <option value="damaged_streetlight">Streetlights</option>
              <option value="drainage_issue">Open Drains</option>
            </select>

            <select
              value={severityFilter}
              onChange={(e) => setSeverityFilter(e.target.value)}
              className="bg-slate-950 border border-slate-800 text-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-blue-500"
            >
              <option value="">All Severities</option>
              <option value="critical">Critical</option>
              <option value="high">High</option>
              <option value="medium">Medium</option>
              <option value="low">Low</option>
            </select>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-xs text-slate-400 font-semibold">Sort By:</span>
            <button
              onClick={() => setSortBy(sortBy === 'priority' ? 'created_at' : 'priority')}
              className="px-3 py-2 bg-slate-950 border border-slate-800 hover:border-slate-700 rounded-lg text-xs font-semibold text-blue-400 flex items-center gap-1.5"
            >
              <ArrowUpDown className="w-3.5 h-3.5" />
              {sortBy === 'priority' ? 'Priority Score (High → Low)' : 'Date Submitted (Newest)'}
            </button>
          </div>
        </div>

        {/* Priority Table */}
        <div className="glass-panel overflow-hidden">
          {isLoading ? (
            <div className="p-12 text-center text-slate-400 animate-pulse">Loading priority queue...</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm text-slate-300">
                <thead className="bg-slate-950/80 text-xs uppercase tracking-wider text-slate-400 border-b border-slate-800">
                  <tr>
                    <th className="py-3.5 px-4 font-semibold">Rank & Priority</th>
                    <th className="py-3.5 px-4 font-semibold">Hazard Issue</th>
                    <th className="py-3.5 px-4 font-semibold">Severity</th>
                    <th className="py-3.5 px-4 font-semibold">Status</th>
                    <th className="py-3.5 px-4 font-semibold">Reports</th>
                    <th className="py-3.5 px-4 font-semibold">Location</th>
                    <th className="py-3.5 px-4 font-semibold text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60">
                  {complaints.map((c, index) => (
                    <tr key={c.id} className="hover:bg-slate-800/40 transition-colors">
                      <td className="py-4 px-4">
                        <div className="flex items-center gap-3">
                          <span className="font-mono text-xs text-slate-500 font-bold">#{index + 1}</span>
                          <div className="flex items-center gap-1">
                            <span className="text-base font-extrabold text-blue-400">{c.priority_score}</span>
                            <button
                              onClick={() => setBreakdownComplaint(c)}
                              className="p-1 text-slate-500 hover:text-blue-400 transition-colors"
                              title="Why this priority?"
                            >
                              <HelpCircle className="w-4 h-4" />
                            </button>
                          </div>
                        </div>
                      </td>

                      <td className="py-4 px-4">
                        <div className="flex items-center gap-3">
                          <img src={c.image_path} alt={c.issue_type} className="w-10 h-10 rounded-lg object-cover bg-slate-950" />
                          <div>
                            <span className="font-bold text-white capitalize block">{c.issue_type.replace('_', ' ')}</span>
                            <span className="text-xs text-slate-400 line-clamp-1 max-w-xs">{c.description || 'No description'}</span>
                          </div>
                        </div>
                      </td>

                      <td className="py-4 px-4">
                        <span className={`badge-${c.severity_level} capitalize`}>{c.severity_level}</span>
                      </td>

                      <td className="py-4 px-4">
                        <span className="text-xs px-2.5 py-1 rounded-full bg-slate-900 border border-slate-700 text-slate-200 capitalize font-medium">
                          {c.status.replace('_', ' ')}
                        </span>
                      </td>

                      <td className="py-4 px-4 font-mono font-bold text-amber-400 text-xs">
                        {c.report_count} report(s)
                      </td>

                      <td className="py-4 px-4 text-xs text-slate-400 max-w-xs truncate">
                        {c.address_text}
                      </td>

                      <td className="py-4 px-4 text-right">
                        <button
                          onClick={() => setDetailComplaint(c)}
                          className="px-3 py-1.5 bg-blue-600/20 hover:bg-blue-600/40 text-blue-400 border border-blue-500/30 rounded-lg text-xs font-semibold transition-colors inline-flex items-center gap-1.5"
                        >
                          <Eye className="w-3.5 h-3.5" /> Inspect & Action
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Priority Breakdown Drawer Modal */}
        <PriorityBreakdownDrawer
          complaint={breakdownComplaint}
          isOpen={!!breakdownComplaint}
          onClose={() => setBreakdownComplaint(null)}
        />

        {/* Detail Inspection Modal */}
        <ComplaintDetailModal
          complaint={detailComplaint}
          isOpen={!!detailComplaint}
          onClose={() => setDetailComplaint(null)}
          onRefetch={refetch}
        />
      </main>

      <Footer />
    </div>
  );
};

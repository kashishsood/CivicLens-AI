import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { PlusCircle, Search, Clock, CheckCircle2, AlertCircle, FileText, MapPin, Eye } from 'lucide-react';
import { Navbar } from '../components/common/Navbar';
import { Footer } from '../components/common/Footer';
import { complaintsApi } from '../api/client';
import { Complaint } from '../types';

export const CitizenDashboard: React.FC = () => {
  const [search, setSearch] = useState<string>('');
  const [selectedComplaint, setSelectedComplaint] = useState<Complaint | null>(null);

  const { data: complaints = [], isLoading, refetch } = useQuery({
    queryKey: ['citizen-complaints', search],
    queryFn: () => complaintsApi.list({ search }),
  });

  return (
    <div className="min-h-screen flex flex-col bg-slate-950 text-slate-100">
      <Navbar />

      <main className="flex-1 max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-8">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-8">
          <div>
            <h1 className="text-3xl font-extrabold text-white">My Reported Issues</h1>
            <p className="text-slate-400 text-sm mt-1">Track status transitions & resolution progress in real time</p>
          </div>
          <Link
            to="/report"
            className="px-5 py-2.5 bg-gradient-to-r from-blue-600 to-cyan-600 hover:from-blue-500 hover:to-cyan-500 text-white font-bold rounded-xl text-sm transition-all shadow-lg shadow-blue-600/20 flex items-center gap-2"
          >
            <PlusCircle className="w-4 h-4" /> Report New Issue
          </Link>
        </div>

        {/* Filter Bar */}
        <div className="glass-panel p-4 mb-6">
          <div className="relative max-w-md">
            <Search className="w-4 h-4 text-slate-500 absolute left-3 top-3" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by description or address..."
              className="w-full bg-slate-950 border border-slate-800 rounded-lg pl-10 pr-3 py-2 text-sm text-slate-100 focus:outline-none focus:border-blue-500"
            />
          </div>
        </div>

        {/* Complaints Grid */}
        {isLoading ? (
          <div className="text-center py-16 text-slate-400 animate-pulse">Loading your reported complaints...</div>
        ) : complaints.length === 0 ? (
          <div className="glass-panel p-12 text-center">
            <AlertCircle className="w-12 h-12 text-slate-600 mx-auto mb-3" />
            <h3 className="text-lg font-bold text-white mb-1">No Complaints Found</h3>
            <p className="text-sm text-slate-400 mb-6">You haven't reported any infrastructure issues yet.</p>
            <Link
              to="/report"
              className="px-5 py-2.5 bg-blue-600 hover:bg-blue-500 text-white font-bold rounded-xl text-sm transition-colors inline-flex items-center gap-2"
            >
              <PlusCircle className="w-4 h-4" /> Report First Issue
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {complaints.map((c) => (
              <div key={c.id} className="glass-card overflow-hidden flex flex-col justify-between">
                <div className="relative">
                  <img src={c.image_path} alt={c.issue_type} className="w-full h-48 object-cover bg-slate-950" />
                  <div className="absolute top-3 right-3">
                    <span className={`badge-${c.severity_level} capitalize`}>{c.severity_level}</span>
                  </div>
                  <div className="absolute bottom-3 left-3 bg-slate-950/80 backdrop-blur-sm px-2.5 py-1 rounded text-xs font-mono font-bold text-blue-400">
                    Priority: {c.priority_score}/100
                  </div>
                </div>

                <div className="p-5 flex-1 flex flex-col justify-between">
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-2">
                      <span className="font-bold text-base text-white capitalize">{c.issue_type.replace('_', ' ')}</span>
                      <span className="text-xs px-2.5 py-0.5 rounded-full bg-slate-800 text-blue-400 border border-slate-700 capitalize font-medium">
                        {c.status.replace('_', ' ')}
                      </span>
                    </div>

                    <p className="text-xs text-slate-300 line-clamp-2 mb-3">
                      {c.description || 'No additional details provided.'}
                    </p>
                  </div>

                  <div>
                    <div className="flex items-center gap-1 text-xs text-slate-400 mb-4 truncate">
                      <MapPin className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
                      <span className="truncate">{c.address_text || `Coordinates: ${c.latitude.toFixed(3)}, ${c.longitude.toFixed(3)}`}</span>
                    </div>

                    <button
                      onClick={() => setSelectedComplaint(c)}
                      className="w-full py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold rounded-lg transition-colors flex items-center justify-center gap-1.5"
                    >
                      <Eye className="w-3.5 h-3.5" /> View Timeline & Details
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Detail Timeline Modal */}
        {selectedComplaint && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md animate-fade-in">
            <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-xl shadow-2xl p-6 relative">
              <div className="flex items-center justify-between pb-4 border-b border-slate-800">
                <div>
                  <h3 className="text-lg font-bold text-white capitalize">
                    {selectedComplaint.issue_type.replace('_', ' ')} (ID #{selectedComplaint.id})
                  </h3>
                  <p className="text-xs text-slate-400">{selectedComplaint.address_text}</p>
                </div>
                <button
                  onClick={() => setSelectedComplaint(null)}
                  className="p-2 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800"
                >
                  ✕
                </button>
              </div>

              <div className="my-4 space-y-4">
                <div className="p-3 bg-slate-950 rounded-xl border border-slate-800 text-xs space-y-1">
                  <div className="font-semibold text-blue-400">AI Severity Explanation:</div>
                  <div className="text-slate-300">{selectedComplaint.severity_explanation}</div>
                </div>

                {selectedComplaint.resolved_image_path && (
                  <div className="p-3 bg-emerald-950/30 rounded-xl border border-emerald-500/30 text-xs space-y-2">
                    <div className="font-semibold text-emerald-400 flex items-center gap-1">
                      <CheckCircle2 className="w-4 h-4" /> Issue Resolved - Work Completion Photo
                    </div>
                    <img src={selectedComplaint.resolved_image_path} alt="Resolved" className="w-full h-32 object-cover rounded-lg" />
                  </div>
                )}

                <h4 className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Status Audit Timeline</h4>
                <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
                  {selectedComplaint.status_history.map((h) => (
                    <div key={h.id} className="p-2.5 rounded bg-slate-950 border border-slate-800 text-xs flex justify-between items-center">
                      <div>
                        <span className="font-bold text-blue-400 capitalize">{h.new_status.replace('_', ' ')}</span>
                        {h.note && <p className="text-slate-300 mt-0.5">{h.note}</p>}
                      </div>
                      <span className="text-[10px] text-slate-500">{new Date(h.created_at).toLocaleDateString()}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="pt-4 border-t border-slate-800 flex justify-end">
                <button
                  onClick={() => setSelectedComplaint(null)}
                  className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold rounded-lg"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        )}
      </main>

      <Footer />
    </div>
  );
};

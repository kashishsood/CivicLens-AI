import React from 'react';
import { X, HelpCircle, AlertCircle, Building2, Users, Clock, Flame } from 'lucide-react';
import { Complaint } from '../../types';

interface PriorityBreakdownDrawerProps {
  complaint: Complaint | null;
  isOpen: boolean;
  onClose: () => void;
}

export const PriorityBreakdownDrawer: React.FC<PriorityBreakdownDrawerProps> = ({
  complaint,
  isOpen,
  onClose,
}) => {
  if (!isOpen || !complaint || !complaint.priority_breakdown) return null;

  const breakdown = complaint.priority_breakdown;
  const comps = breakdown.components;

  const items = [
    {
      title: 'Damage Severity',
      weight: '40%',
      icon: <AlertCircle className="w-4 h-4 text-rose-400" />,
      pts: comps.severity.weighted_points,
      scorePct: Math.round(comps.severity.score * 100),
      color: 'bg-rose-500',
      desc: `Calculated from image area coverage, instance count & model confidence.`,
    },
    {
      title: 'Public Impact & Proximity',
      weight: '20%',
      icon: <Building2 className="w-4 h-4 text-cyan-400" />,
      pts: comps.public_impact.weighted_points,
      scorePct: Math.round(comps.public_impact.score * 100),
      color: 'bg-cyan-500',
      desc: `OpenStreetMap proximity check to schools, hospitals & main transit roads (200m).`,
    },
    {
      title: 'Report Frequency & Boost',
      weight: '20%',
      icon: <Users className="w-4 h-4 text-amber-400" />,
      pts: comps.frequency.weighted_points,
      scorePct: Math.round(comps.frequency.score * 100),
      color: 'bg-amber-500',
      desc: `${comps.frequency.report_count} nearby citizen reports merged into this issue.`,
    },
    {
      title: 'Issue Urgency Class',
      weight: '10%',
      icon: <Flame className="w-4 h-4 text-orange-400" />,
      pts: comps.issue_urgency.weighted_points,
      scorePct: Math.round(comps.issue_urgency.score * 100),
      color: 'bg-orange-500',
      desc: `Base priority rating for hazard type: ${complaint.issue_type.replace('_', ' ')}.`,
    },
    {
      title: 'Age Open (Aging Factor)',
      weight: '10%',
      icon: <Clock className="w-4 h-4 text-purple-400" />,
      pts: comps.age.weighted_points,
      scorePct: Math.round(comps.age.score * 100),
      color: 'bg-purple-500',
      desc: `Open for ${comps.age.days_open || 0} days without resolution.`,
    },
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-fade-in">
      <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-xl shadow-2xl p-6 relative">
        {/* Header */}
        <div className="flex items-center justify-between pb-4 border-b border-slate-800">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-blue-600/20 border border-blue-500/30 flex items-center justify-center">
              <HelpCircle className="w-5 h-5 text-blue-400" />
            </div>
            <div>
              <h3 className="text-lg font-bold text-slate-100">Why Ranked Priority #{complaint.id}?</h3>
              <p className="text-xs text-slate-400">Automated Multi-factor Score Breakdown</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Score Banner */}
        <div className="my-5 p-4 rounded-xl bg-gradient-to-r from-blue-900/40 via-indigo-900/30 to-slate-900 border border-blue-500/30 flex items-center justify-between">
          <div>
            <span className="text-xs text-blue-300 font-medium uppercase tracking-wider block">Final Priority Score</span>
            <span className="text-3xl font-extrabold text-white">{complaint.priority_score} <span className="text-sm font-normal text-slate-400">/ 100</span></span>
          </div>
          <div className="text-right max-w-xs">
            <span className="text-xs text-slate-300 block line-clamp-2">{breakdown.summary}</span>
          </div>
        </div>

        {/* Breakdown Items List */}
        <div className="space-y-4 max-h-[380px] overflow-y-auto pr-1">
          {items.map((item, idx) => (
            <div key={idx} className="p-3.5 rounded-xl bg-slate-950/60 border border-slate-800/80">
              <div className="flex items-center justify-between mb-1.5">
                <div className="flex items-center gap-2">
                  {item.icon}
                  <span className="text-sm font-semibold text-slate-200">{item.title}</span>
                  <span className="text-[10px] text-slate-400 bg-slate-800 px-1.5 py-0.5 rounded font-mono">Weight {item.weight}</span>
                </div>
                <span className="text-sm font-bold text-white">+{item.pts} pts</span>
              </div>
              <p className="text-xs text-slate-400 mb-2">{item.desc}</p>
              {/* Progress Bar */}
              <div className="w-full bg-slate-800 rounded-full h-2 overflow-hidden">
                <div
                  className={`h-full ${item.color} transition-all duration-500`}
                  style={{ width: `${item.scorePct}%` }}
                />
              </div>
            </div>
          ))}
        </div>

        {/* Footer */}
        <div className="mt-5 pt-4 border-t border-slate-800 flex justify-end">
          <button
            onClick={onClose}
            className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 text-sm font-semibold rounded-lg transition-colors"
          >
            Close Breakdown
          </button>
        </div>
      </div>
    </div>
  );
};

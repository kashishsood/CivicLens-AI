import React, { useState, useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { X, CheckCircle2, UserCheck, Clock, RefreshCw } from 'lucide-react';
import { Complaint } from '../../types';
import { BoundingBoxOverlay } from '../common/BoundingBoxOverlay';
import { authApi, complaintsApi } from '../../api/client';

interface ComplaintDetailModalProps {
  complaint: Complaint | null;
  isOpen: boolean;
  onClose: () => void;
  onRefetch: () => void;
  authorityUsers?: { id: number; name: string }[];
}

export const ComplaintDetailModal: React.FC<ComplaintDetailModalProps> = ({
  complaint,
  isOpen,
  onClose,
  onRefetch,
  authorityUsers,
}) => {
  const [activeComplaint, setActiveComplaint] = useState<Complaint | null>(complaint);
  const [newStatus, setNewStatus] = useState<string>(complaint?.status || 'submitted');
  const [note, setNote] = useState<string>('');
  const [assignedTo, setAssignedTo] = useState<number>(complaint?.assigned_to || 0);
  const [resolvedFile, setResolvedFile] = useState<File | null>(null);
  const [updating, setUpdating] = useState<boolean>(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [actionSuccess, setActionSuccess] = useState<string | null>(null);

  const { data: fetchedStaff = [] } = useQuery({
    queryKey: ['authority-staff'],
    queryFn: authApi.getAuthorities,
    enabled: isOpen && !authorityUsers,
  });

  const staffList = authorityUsers && authorityUsers.length > 0 ? authorityUsers : fetchedStaff;

  useEffect(() => {
    if (complaint && isOpen) {
      setActiveComplaint(complaint);
      setNewStatus(complaint.status);
      setNote('');
      setResolvedFile(null);
      setActionError(null);
      setActionSuccess(null);
      setAssignedTo(complaint.assigned_to || staffList[0]?.id || 0);
    }
  }, [complaint, isOpen]);

  useEffect(() => {
    if (isOpen && !assignedTo && staffList.length > 0) {
      setAssignedTo(staffList[0].id);
    }
  }, [isOpen, assignedTo, staffList]);

  if (!isOpen || !activeComplaint) return null;

  const handleStatusUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    setUpdating(true);
    setActionError(null);
    setActionSuccess(null);
    try {
      const updated = await complaintsApi.updateStatus(
        activeComplaint.id,
        newStatus,
        note,
        resolvedFile || undefined
      );
      setActiveComplaint(updated);
      onRefetch();
      onClose();
    } catch (err: any) {
      setActionError(err.response?.data?.detail || 'Failed to update complaint status.');
    } finally {
      setUpdating(false);
    }
  };

  const handleAssign = async () => {
    if (!assignedTo) {
      setActionError('Please select a staff member to assign.');
      return;
    }
    setUpdating(true);
    setActionError(null);
    setActionSuccess(null);
    try {
      const updated = await complaintsApi.assign(activeComplaint.id, assignedTo);
      setActiveComplaint(updated);
      setNewStatus(updated.status);
      setActionSuccess(`Assigned to ${updated.assignee_name || 'staff member'}.`);
      onRefetch();
    } catch (err: any) {
      setActionError(err.response?.data?.detail || 'Failed to assign complaint.');
    } finally {
      setUpdating(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md animate-fade-in overflow-y-auto">
      <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-4xl shadow-2xl p-6 my-8 relative">
        {/* Header */}
        <div className="flex items-center justify-between pb-4 border-b border-slate-800">
          <div className="flex items-center gap-3">
            <span className={`badge-${activeComplaint.severity_level} capitalize text-sm px-3 py-1`}>
              {activeComplaint.severity_level} Severity
            </span>
            <h2 className="text-xl font-bold text-white capitalize">
              {activeComplaint.issue_type.replace('_', ' ')} (ID #{activeComplaint.id})
            </h2>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {actionError && (
          <div className="mt-4 p-3 rounded-lg bg-rose-500/10 border border-rose-500/30 text-rose-400 text-xs font-medium">
            {actionError}
          </div>
        )}
        {actionSuccess && (
          <div className="mt-4 p-3 rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-xs font-medium">
            {actionSuccess}
          </div>
        )}

        {/* Modal Body */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mt-6">
          {/* Left Column: Image with Bounding Boxes & AI Explanation */}
          <div className="space-y-4">
            <h3 className="text-sm font-semibold text-slate-300">AI Computer Vision Bounding Boxes</h3>
            <BoundingBoxOverlay imageSrc={activeComplaint.image_path} detections={activeComplaint.detections} />

            <div className="p-4 rounded-xl bg-slate-950/60 border border-slate-800">
              <h4 className="text-xs font-semibold text-blue-400 uppercase tracking-wider mb-1">AI Severity Assessment</h4>
              <p className="text-sm text-slate-200">{activeComplaint.severity_explanation}</p>
            </div>

            {/* Resolved Photo if present */}
            {activeComplaint.resolved_image_path && (
              <div className="p-4 rounded-xl bg-emerald-950/30 border border-emerald-500/30">
                <h4 className="text-xs font-semibold text-emerald-400 uppercase tracking-wider mb-2 flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4" /> Resolution Confirmation Photo
                </h4>
                <img
                  src={activeComplaint.resolved_image_path}
                  alt="Resolution"
                  className="w-full h-40 object-cover rounded-lg border border-emerald-800"
                />
              </div>
            )}
          </div>

          {/* Right Column: Actions, Assignment, Details & Timeline */}
          <div className="space-y-6">
            {/* Metadata Summary */}
            <div className="p-4 rounded-xl bg-slate-950/60 border border-slate-800 space-y-2 text-sm">
              <div className="flex items-center justify-between">
                <span className="text-slate-400">Reporter:</span>
                <span className="font-semibold text-slate-200">{activeComplaint.reporter_name || 'Anonymous Citizen'}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-400">Location Address:</span>
                <span className="font-semibold text-slate-200 truncate max-w-[200px]">{activeComplaint.address_text}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-400">Report Count:</span>
                <span className="font-semibold text-amber-400">{activeComplaint.report_count} user report(s)</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-400">Assigned Staff:</span>
                <span className="font-semibold text-blue-400">{activeComplaint.assignee_name || 'Unassigned'}</span>
              </div>
            </div>

            {/* Staff Assignment Section */}
            <div className="p-4 rounded-xl bg-slate-950/60 border border-slate-800 space-y-3">
              <h4 className="text-sm font-semibold text-slate-200 flex items-center gap-2">
                <UserCheck className="w-4 h-4 text-blue-400" /> Assign Municipal Worker
              </h4>
              <div className="flex gap-2">
                <select
                  value={assignedTo}
                  onChange={(e) => setAssignedTo(Number(e.target.value))}
                  disabled={staffList.length === 0}
                  className="flex-1 bg-slate-900 border border-slate-700 text-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-blue-500"
                >
                  {staffList.length === 0 ? (
                    <option value={0}>Loading staff...</option>
                  ) : (
                    staffList.map((u) => (
                      <option key={u.id} value={u.id}>
                        {u.name}
                      </option>
                    ))
                  )}
                </select>
                <button
                  type="button"
                  onClick={handleAssign}
                  disabled={updating || !assignedTo}
                  className="px-4 py-2 bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white font-semibold rounded-lg text-sm transition-colors"
                >
                  Assign
                </button>
              </div>
            </div>

            {/* Status Update Form */}
            <form onSubmit={handleStatusUpdate} className="p-4 rounded-xl bg-slate-950/60 border border-slate-800 space-y-3">
              <h4 className="text-sm font-semibold text-slate-200 flex items-center gap-2">
                <RefreshCw className="w-4 h-4 text-cyan-400" /> Change Complaint Status
              </h4>

              <select
                value={newStatus}
                onChange={(e) => setNewStatus(e.target.value)}
                className="w-full bg-slate-900 border border-slate-700 text-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-blue-500"
              >
                <option value="submitted">Submitted</option>
                <option value="verified">Verified</option>
                <option value="assigned">Assigned</option>
                <option value="in_progress">In Progress</option>
                <option value="resolved">Resolved</option>
                <option value="rejected">Rejected</option>
              </select>

              {newStatus === 'resolved' && (
                <div>
                  <label className="block text-xs font-semibold text-emerald-400 mb-1">
                    Upload Resolution After Photo (Optional)
                  </label>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(e) => setResolvedFile(e.target.files?.[0] || null)}
                    className="w-full text-xs text-slate-400 file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:bg-slate-800 file:text-slate-200 hover:file:bg-slate-700"
                  />
                </div>
              )}

              <textarea
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Audit log note (e.g. Work crew dispatched with asphalt repair kit)..."
                rows={2}
                className="w-full bg-slate-900 border border-slate-700 text-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-blue-500 placeholder-slate-500"
              />

              <button
                type="submit"
                disabled={updating}
                className="w-full py-2.5 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 disabled:opacity-50 text-white font-semibold rounded-lg text-sm transition-all shadow-md shadow-blue-600/20"
              >
                {updating ? 'Updating...' : 'Update Status & Log Action'}
              </button>
            </form>

            {/* Status History Timeline */}
            <div className="p-4 rounded-xl bg-slate-950/60 border border-slate-800 space-y-3">
              <h4 className="text-sm font-semibold text-slate-200 flex items-center gap-2">
                <Clock className="w-4 h-4 text-purple-400" /> Status Audit History
              </h4>
              <div className="space-y-2 max-h-40 overflow-y-auto pr-1">
                {activeComplaint.status_history.map((h) => (
                  <div key={h.id} className="text-xs p-2 rounded bg-slate-900 border border-slate-800 flex justify-between items-center">
                    <div>
                      <span className="font-semibold text-blue-400 capitalize">{h.new_status}</span>
                      <span className="text-slate-400 ml-2">by {h.changed_by_name || 'System'}</span>
                      {h.note && <p className="text-slate-300 mt-0.5">{h.note}</p>}
                    </div>
                    <span className="text-[10px] text-slate-500">{new Date(h.created_at).toLocaleDateString()}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

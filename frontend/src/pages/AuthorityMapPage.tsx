import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { MapPin, Flame, Layers, Filter } from 'lucide-react';
import { Navbar } from '../components/common/Navbar';
import { Footer } from '../components/common/Footer';
import { LeafletMap } from '../components/map/LeafletMap';
import { ComplaintDetailModal } from '../components/authority/ComplaintDetailModal';
import { complaintsApi, analyticsApi } from '../api/client';
import { Complaint } from '../types';

export const AuthorityMapPage: React.FC = () => {
  const [showHeatmap, setShowHeatmap] = useState<boolean>(false);
  const [selectedComplaint, setSelectedComplaint] = useState<Complaint | null>(null);

  const { data: complaints = [], refetch } = useQuery({
    queryKey: ['map-complaints'],
    queryFn: () => complaintsApi.list({ limit: 100 }),
  });

  const { data: heatmapPoints = [] } = useQuery({
    queryKey: ['map-heatmap'],
    queryFn: analyticsApi.getHeatmap,
  });

  return (
    <div className="min-h-screen flex flex-col bg-slate-950 text-slate-100">
      <Navbar />

      <main className="flex-1 max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-8 flex flex-col">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-6">
          <div>
            <h1 className="text-3xl font-extrabold text-white">Geospatial Hazard Map & Density Heatmap</h1>
            <p className="text-slate-400 text-sm mt-1">Real-time PostGIS location mapping & priority intensity distribution</p>
          </div>

          <div className="flex items-center gap-3 glass-panel px-4 py-2">
            <span className="text-xs font-semibold text-slate-300">Display Mode:</span>
            <button
              onClick={() => setShowHeatmap(false)}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                !showHeatmap
                  ? 'bg-blue-600 text-white shadow-md'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <MapPin className="w-3.5 h-3.5 inline mr-1" /> Severity Markers
            </button>
            <button
              onClick={() => setShowHeatmap(true)}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                showHeatmap
                  ? 'bg-gradient-to-r from-orange-600 to-rose-600 text-white shadow-md'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <Flame className="w-3.5 h-3.5 inline mr-1" /> Priority Heatmap
            </button>
          </div>
        </div>

        {/* Legend bar */}
        <div className="flex flex-wrap items-center gap-6 mb-4 px-4 py-2.5 rounded-xl bg-slate-900/60 border border-slate-800 text-xs">
          <span className="font-semibold text-slate-400">Severity Legend:</span>
          <div className="flex items-center gap-1.5">
            <div className="w-3 h-3 rounded-full bg-rose-500 shadow-sm shadow-rose-500/50" />
            <span className="text-slate-300">Critical</span>
          </div>
          <div className="flex items-center gap-1.5">
            <div className="w-3 h-3 rounded-full bg-orange-500 shadow-sm shadow-orange-500/50" />
            <span className="text-slate-300">High</span>
          </div>
          <div className="flex items-center gap-1.5">
            <div className="w-3 h-3 rounded-full bg-amber-500 shadow-sm shadow-amber-500/50" />
            <span className="text-slate-300">Medium</span>
          </div>
          <div className="flex items-center gap-1.5">
            <div className="w-3 h-3 rounded-full bg-emerald-500 shadow-sm shadow-emerald-500/50" />
            <span className="text-slate-300">Low</span>
          </div>
        </div>

        {/* Map Container */}
        <div className="flex-1 min-h-[500px]">
          <LeafletMap
            complaints={complaints}
            heatmapPoints={heatmapPoints}
            showHeatmap={showHeatmap}
            onSelectComplaint={(c) => setSelectedComplaint(c)}
            height="600px"
          />
        </div>

        {/* Detail Inspection Modal */}
        <ComplaintDetailModal
          complaint={selectedComplaint}
          isOpen={!!selectedComplaint}
          onClose={() => setSelectedComplaint(null)}
          onRefetch={refetch}
        />
      </main>

      <Footer />
    </div>
  );
};

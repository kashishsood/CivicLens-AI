import React from 'react';
import { Shield, Cpu, MapPin } from 'lucide-react';

export const Footer: React.FC = () => {
  return (
    <footer className="bg-slate-950 border-t border-slate-800/80 py-8 text-slate-400 text-sm mt-auto">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col md:flex-row items-center justify-between gap-4">
        <div className="flex items-center gap-2">
          <Shield className="w-5 h-5 text-blue-500" />
          <span className="font-semibold text-slate-200">CivicLens AI System</span>
          <span className="text-slate-600">|</span>
          <span className="text-xs text-slate-500">PostGIS Geospatial & Computer Vision Prioritization Engine</span>
        </div>
        <div className="flex items-center gap-6 text-xs">
          <span className="flex items-center gap-1 text-slate-400">
            <Cpu className="w-3.5 h-3.5 text-emerald-400" />
            YOLOv11 CPU Inference
          </span>
          <span className="flex items-center gap-1 text-slate-400">
            <MapPin className="w-3.5 h-3.5 text-cyan-400" />
            OpenStreetMap Overpass Integration
          </span>
        </div>
      </div>
    </footer>
  );
};

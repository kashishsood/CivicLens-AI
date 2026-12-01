import React from 'react';
import { Link } from 'react-router-dom';
import { Shield, Camera, MapPin, Cpu, Flame, Layers, ArrowRight, CheckCircle, BarChart2 } from 'lucide-react';
import { Navbar } from '../components/common/Navbar';
import { Footer } from '../components/common/Footer';

export const LandingPage: React.FC = () => {
  return (
    <div className="min-h-screen flex flex-col bg-slate-950 text-slate-100">
      <Navbar />

      {/* Hero Section */}
      <section className="relative pt-20 pb-24 overflow-hidden border-b border-slate-800">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-blue-900/20 via-slate-950 to-slate-950 pointer-events-none" />
        
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10 text-center">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-blue-500/10 border border-blue-500/20 text-blue-400 text-xs font-semibold uppercase tracking-wider mb-6">
            <Cpu className="w-4 h-4" /> Next-Gen AI Infrastructure Monitoring
          </div>

          <h1 className="text-4xl sm:text-6xl font-extrabold tracking-tight max-w-4xl mx-auto leading-tight">
            Intelligent Infrastructure Monitoring &{' '}
            <span className="bg-gradient-to-r from-blue-400 via-cyan-300 to-indigo-400 bg-clip-text text-transparent">
              Automated Complaint Prioritization
            </span>
          </h1>

          <p className="mt-6 text-lg sm:text-xl text-slate-300 max-w-2xl mx-auto font-normal">
            Empower citizens to report civic hazards. CivicLens uses computer vision (YOLOv11), PostGIS geospatial AI, and visual duplicate detection to dynamically rank municipal issues by urgent public risk.
          </p>

          <div className="mt-10 flex flex-wrap justify-center gap-4">
            <Link
              to="/report"
              className="px-6 py-3.5 bg-gradient-to-r from-blue-600 to-cyan-600 hover:from-blue-500 hover:to-cyan-500 text-white font-bold rounded-xl shadow-xl shadow-blue-600/25 flex items-center gap-2 transition-all scale-105"
            >
              Report an Issue Now
              <ArrowRight className="w-5 h-5" />
            </Link>
            <Link
              to="/login"
              className="px-6 py-3.5 bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-200 font-semibold rounded-xl transition-all"
            >
              Authority Officer Portal
            </Link>
          </div>
        </div>
      </section>

      {/* Feature Highlights Grid */}
      <section className="py-20 bg-slate-900/40 border-b border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="text-3xl font-bold text-white">How CivicLens AI Pipeline Works</h2>
            <p className="text-slate-400 mt-2">End-to-End Automation from Citizen Capture to Municipal Resolution</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <div className="glass-panel p-6 hover:border-blue-500/50 transition-all">
              <div className="w-12 h-12 rounded-xl bg-blue-500/10 border border-blue-500/20 flex items-center justify-center text-blue-400 mb-5">
                <Camera className="w-6 h-6" />
              </div>
              <h3 className="text-lg font-bold text-white mb-2">1. Photo & GPS Capture</h3>
              <p className="text-sm text-slate-400">
                Citizens snap a photo of potholes, garbage, or damaged streetlights. Auto-detects EXIF coordinates or allows precise Leaflet map pin placement.
              </p>
            </div>

            <div className="glass-panel p-6 hover:border-cyan-500/50 transition-all">
              <div className="w-12 h-12 rounded-xl bg-cyan-500/10 border border-cyan-500/20 flex items-center justify-center text-cyan-400 mb-5">
                <Cpu className="w-6 h-6" />
              </div>
              <h3 className="text-lg font-bold text-white mb-2">2. YOLOv11 & Duplicate AI</h3>
              <p className="text-sm text-slate-400">
                Ultralytics YOLOv11 classifies hazard type and bounding boxes. PostGIS ST_DWithin and ResNet visual embeddings detect and merge duplicate reports automatically.
              </p>
            </div>

            <div className="glass-panel p-6 hover:border-purple-500/50 transition-all">
              <div className="w-12 h-12 rounded-xl bg-purple-500/10 border border-purple-500/20 flex items-center justify-center text-purple-400 mb-5">
                <Flame className="w-6 h-6" />
              </div>
              <h3 className="text-lg font-bold text-white mb-2">3. Priority Ranking & Heatmap</h3>
              <p className="text-sm text-slate-400">
                Ranks issues dynamically (0-100) using OpenStreetMap proximity to schools/hospitals, report frequency, and severity. Municipal crews tackle critical items first.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Target Infrastructure Classes */}
      <section className="py-16 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <h2 className="text-2xl font-bold text-white mb-8 text-center">Supported Civic Hazard Categories</h2>
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-4">
          {[
            { title: 'Potholes', risk: 'Base Risk 0.80', color: 'border-rose-500/30 bg-rose-500/10 text-rose-400' },
            { title: 'Road Cracks', risk: 'Base Risk 0.60', color: 'border-orange-500/30 bg-orange-500/10 text-orange-400' },
            { title: 'Garbage Dumps', risk: 'Base Risk 0.40', color: 'border-amber-500/30 bg-amber-500/10 text-amber-400' },
            { title: 'Streetlights', risk: 'Base Risk 0.50', color: 'border-blue-500/30 bg-blue-500/10 text-blue-400' },
            { title: 'Open Drains', risk: 'Base Risk 0.85', color: 'border-cyan-500/30 bg-cyan-500/10 text-cyan-400' },
          ].map((cat, i) => (
            <div key={i} className={`p-4 rounded-xl border ${cat.color} text-center`}>
              <span className="block font-bold text-sm text-white mb-1">{cat.title}</span>
              <span className="text-[11px] font-mono">{cat.risk}</span>
            </div>
          ))}
        </div>
      </section>

      <Footer />
    </div>
  );
};

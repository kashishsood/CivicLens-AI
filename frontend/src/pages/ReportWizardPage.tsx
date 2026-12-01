import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { Camera, MapPin, Cpu, CheckCircle2, AlertCircle, ArrowLeft, ArrowRight, Upload, Sparkles, RefreshCw } from 'lucide-react';
import { Navbar } from '../components/common/Navbar';
import { Footer } from '../components/common/Footer';
import { LeafletMap } from '../components/map/LeafletMap';
import { BoundingBoxOverlay } from '../components/common/BoundingBoxOverlay';
import { complaintsApi } from '../api/client';
import { ComplaintPreview, ComplaintCreateResponse } from '../types';

export const ReportWizardPage: React.FC = () => {
  const navigate = useNavigate();

  const [step, setStep] = useState<number>(1);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);

  // Default coordinates (San Francisco default grid)
  const [lat, setLat] = useState<number>(37.7749);
  const [lon, setLon] = useState<number>(-122.4194);
  const [addressText, setAddressText] = useState<string>('');

  const [aiLoading, setAiLoading] = useState<boolean>(false);
  const [aiPreview, setAiPreview] = useState<ComplaintPreview | null>(null);
  const [correctedIssueType, setCorrectedIssueType] = useState<string>('');

  const [description, setDescription] = useState<string>('');
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [duplicateResult, setDuplicateResult] = useState<ComplaintCreateResponse | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Automatically acquire device GPS coordinates on Step 2 if available
  useEffect(() => {
    if (step === 2 && navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          setLat(pos.coords.latitude);
          setLon(pos.coords.longitude);
        },
        (err) => console.log('Geolocation permission skipped:', err),
        { enableHighAccuracy: true, timeout: 5000 }
      );
    }
  }, [step]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      setSelectedFile(file);
      setPreviewUrl(URL.createObjectURL(file));
      setError(null);
    }
  };

  const handleRunAiPreview = async () => {
    if (!selectedFile) return;
    setAiLoading(true);
    setError(null);

    try {
      const result = await complaintsApi.preview(selectedFile);
      setAiPreview(result);
      setCorrectedIssueType(result.issue_type);
      setStep(3);
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Failed to process AI inference. Please try another image.');
    } finally {
      setAiLoading(false);
    }
  };

  const handleSubmitReport = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedFile) return;

    setSubmitting(true);
    setError(null);

    try {
      const res = await complaintsApi.create(
        selectedFile,
        lat,
        lon,
        description,
        addressText,
        correctedIssueType !== aiPreview?.issue_type ? correctedIssueType : undefined
      );

      if (res.is_duplicate) {
        setDuplicateResult(res);
      } else {
        navigate('/my-complaints');
      }
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Error submitting report. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-950 text-slate-100">
      <Navbar />

      <main className="flex-1 max-w-4xl mx-auto w-full px-4 py-8">
        {/* Step Wizard Header */}
        <div className="mb-8 text-center">
          <h1 className="text-3xl font-extrabold text-white">Report a Civic Infrastructure Issue</h1>
          <p className="text-slate-400 text-sm mt-1">AI-Assisted Photo Detection & Instant Priority Assessment</p>

          <div className="flex items-center justify-center gap-2 sm:gap-4 mt-6">
            {[
              { num: 1, label: 'Upload Photo', icon: <Camera className="w-4 h-4" /> },
              { num: 2, label: 'GPS Location', icon: <MapPin className="w-4 h-4" /> },
              { num: 3, label: 'AI Detection Preview', icon: <Sparkles className="w-4 h-4" /> },
              { num: 4, label: 'Review & Submit', icon: <CheckCircle2 className="w-4 h-4" /> },
            ].map((s) => (
              <div
                key={s.num}
                className={`flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-semibold transition-all ${
                  step === s.num
                    ? 'bg-blue-600 text-white shadow-lg shadow-blue-600/30'
                    : step > s.num
                    ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                    : 'bg-slate-900 text-slate-500 border border-slate-800'
                }`}
              >
                {s.icon}
                <span className="hidden sm:inline">{s.label}</span>
                <span className="sm:hidden">Step {s.num}</span>
              </div>
            ))}
          </div>
        </div>

        {error && (
          <div className="mb-6 p-4 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-400 text-sm flex items-center gap-3">
            <AlertCircle className="w-5 h-5 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* Duplicate Detection Feedback Modal */}
        {duplicateResult && (
          <div className="p-6 rounded-2xl bg-amber-950/40 border border-amber-500/40 text-center space-y-4">
            <div className="w-12 h-12 rounded-xl bg-amber-500/20 border border-amber-500/30 flex items-center justify-center mx-auto text-amber-400">
              <RefreshCw className="w-6 h-6 animate-spin" />
            </div>
            <h3 className="text-xl font-bold text-white">Duplicate Report Identified Nearby!</h3>
            <p className="text-sm text-slate-300 max-w-lg mx-auto">{duplicateResult.message}</p>
            <div className="pt-2 flex justify-center gap-3">
              <Link
                to="/my-complaints"
                className="px-5 py-2.5 bg-blue-600 hover:bg-blue-500 text-white font-bold rounded-xl text-sm transition-colors"
              >
                View Linked Complaint Timeline
              </Link>
            </div>
          </div>
        )}

        {!duplicateResult && (
          <div className="glass-panel p-6 sm:p-8">
            {/* STEP 1: Upload Photo */}
            {step === 1 && (
              <div className="space-y-6">
                <div className="text-center">
                  <h2 className="text-xl font-bold text-white">Step 1: Capture or Upload Issue Photo</h2>
                  <p className="text-xs text-slate-400 mt-1">JPEG, PNG, or WebP up to 10MB</p>
                </div>

                <div className="border-2 border-dashed border-slate-700 hover:border-blue-500/60 rounded-2xl p-8 text-center transition-colors bg-slate-950/40 relative">
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={handleFileChange}
                    className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                  />
                  {previewUrl ? (
                    <div className="space-y-3">
                      <img src={previewUrl} alt="Upload preview" className="max-h-64 mx-auto rounded-xl object-contain shadow-lg" />
                      <p className="text-xs text-blue-400 font-medium">Click to change selected photo</p>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      <div className="w-16 h-16 rounded-2xl bg-blue-600/10 border border-blue-500/20 flex items-center justify-center mx-auto text-blue-400">
                        <Upload className="w-8 h-8" />
                      </div>
                      <div>
                        <span className="font-semibold text-sm text-slate-200 block">
                          Drop photo here or click to browse
                        </span>
                        <span className="text-xs text-slate-500 mt-1 block">Supports mobile camera capture directly</span>
                      </div>
                    </div>
                  )}
                </div>

                <div className="flex justify-end">
                  <button
                    disabled={!selectedFile}
                    onClick={() => setStep(2)}
                    className="px-6 py-2.5 bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white font-bold rounded-xl text-sm transition-all flex items-center gap-2"
                  >
                    Next: GPS Location <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            )}

            {/* STEP 2: Select GPS Location */}
            {step === 2 && (
              <div className="space-y-6">
                <div className="text-center">
                  <h2 className="text-xl font-bold text-white">Step 2: Pin Hazard Location on Map</h2>
                  <p className="text-xs text-slate-400 mt-1">Auto-detected GPS coordinates. Click map to refine exact pin location.</p>
                </div>

                <LeafletMap
                  center={[lat, lon]}
                  zoom={14}
                  interactiveSelect={true}
                  selectedPos={[lat, lon]}
                  onSelectPos={(newLat, newLon) => {
                    setLat(newLat);
                    setLon(newLon);
                  }}
                  height="360px"
                />

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs font-mono">
                  <div className="p-3 bg-slate-950 rounded-lg border border-slate-800">
                    <span className="text-slate-500 block">Latitude:</span>
                    <span className="text-blue-400 font-bold">{lat.toFixed(6)}</span>
                  </div>
                  <div className="p-3 bg-slate-950 rounded-lg border border-slate-800">
                    <span className="text-slate-500 block">Longitude:</span>
                    <span className="text-blue-400 font-bold">{lon.toFixed(6)}</span>
                  </div>
                </div>

                <div className="flex justify-between">
                  <button
                    onClick={() => setStep(1)}
                    className="px-4 py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-300 font-semibold rounded-xl text-sm transition-colors flex items-center gap-2"
                  >
                    <ArrowLeft className="w-4 h-4" /> Back
                  </button>
                  <button
                    onClick={handleRunAiPreview}
                    disabled={aiLoading}
                    className="px-6 py-2.5 bg-gradient-to-r from-blue-600 to-cyan-600 hover:from-blue-500 hover:to-cyan-500 text-white font-bold rounded-xl text-sm transition-all shadow-lg flex items-center gap-2"
                  >
                    {aiLoading ? 'Running YOLO Detection...' : 'Analyze with AI'}
                    <Sparkles className="w-4 h-4" />
                  </button>
                </div>
              </div>
            )}

            {/* STEP 3: AI Detection Preview Card */}
            {step === 3 && aiPreview && (
              <div className="space-y-6">
                <div className="text-center">
                  <h2 className="text-xl font-bold text-white">Step 3: AI Detection & Severity Preview</h2>
                  <p className="text-xs text-slate-400 mt-1">Computer vision analysis output and initial priority rating</p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {/* Visual with Overlay */}
                  <div>
                    {previewUrl && (
                      <BoundingBoxOverlay imageSrc={previewUrl} detections={aiPreview.detections} />
                    )}
                  </div>

                  {/* AI Card Results */}
                  <div className="space-y-4">
                    <div className="p-4 rounded-xl bg-slate-950/80 border border-slate-800">
                      <span className="text-xs text-slate-400 block mb-1">Detected Issue Type</span>
                      <div className="flex items-center gap-2">
                        <select
                          value={correctedIssueType}
                          onChange={(e) => setCorrectedIssueType(e.target.value)}
                          className="flex-1 bg-slate-900 border border-slate-700 text-white font-bold rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-blue-500"
                        >
                          <option value="pothole">Pothole Hazard</option>
                          <option value="road_crack">Road Surface Crack</option>
                          <option value="garbage">Garbage / Trash Accumulation</option>
                          <option value="damaged_streetlight">Damaged Streetlight</option>
                          <option value="drainage_issue">Open Drain / Waterlogging</option>
                          <option value="unverified">Unverified (Manual Inspector Review)</option>
                        </select>
                      </div>
                      <span className="text-[11px] text-slate-500 mt-1 block">You can manually correct the category if needed.</span>
                    </div>

                    <div className="p-4 rounded-xl bg-slate-950/80 border border-slate-800 flex items-center justify-between">
                      <div>
                        <span className="text-xs text-slate-400 block">Severity Level</span>
                        <span className={`badge-${aiPreview.severity_level} capitalize mt-1 inline-block text-sm`}>
                          {aiPreview.severity_level} Severity ({Math.round(aiPreview.severity_score * 100)}%)
                        </span>
                      </div>
                      <div className="text-right">
                        <span className="text-xs text-slate-400 block">Predicted Priority</span>
                        <span className="text-2xl font-black text-blue-400">{aiPreview.priority_score} <span className="text-xs text-slate-500 font-normal">/ 100</span></span>
                      </div>
                    </div>

                    <div className="p-4 rounded-xl bg-slate-950/80 border border-slate-800">
                      <span className="text-xs font-semibold text-blue-400 uppercase tracking-wider block mb-1">AI Explanation</span>
                      <p className="text-xs text-slate-300">{aiPreview.severity_explanation}</p>
                    </div>
                  </div>
                </div>

                <div className="flex justify-between">
                  <button
                    onClick={() => setStep(2)}
                    className="px-4 py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-300 font-semibold rounded-xl text-sm transition-colors flex items-center gap-2"
                  >
                    <ArrowLeft className="w-4 h-4" /> Back to Location
                  </button>
                  <button
                    onClick={() => setStep(4)}
                    className="px-6 py-2.5 bg-blue-600 hover:bg-blue-500 text-white font-bold rounded-xl text-sm transition-all flex items-center gap-2"
                  >
                    Next: Add Description <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            )}

            {/* STEP 4: Description & Submit */}
            {step === 4 && (
              <form onSubmit={handleSubmitReport} className="space-y-6">
                <div className="text-center">
                  <h2 className="text-xl font-bold text-white">Step 4: Finalize & Submit Complaint</h2>
                  <p className="text-xs text-slate-400 mt-1">Provide optional descriptive notes or landmark reference for work crews.</p>
                </div>

                <div className="space-y-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-300 mb-1">Street Address or Landmark Text</label>
                    <input
                      type="text"
                      value={addressText}
                      onChange={(e) => setAddressText(e.target.value)}
                      placeholder="e.g. Near Market Street bus stop entrance..."
                      className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2.5 text-sm text-slate-100 focus:outline-none focus:border-blue-500"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-300 mb-1">Problem Description</label>
                    <textarea
                      rows={4}
                      value={description}
                      onChange={(e) => setDescription(e.target.value)}
                      placeholder="Describe the hazard impact (e.g. Deep pothole causing cars to swerve into adjacent lane)..."
                      className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2.5 text-sm text-slate-100 focus:outline-none focus:border-blue-500"
                    />
                  </div>
                </div>

                <div className="flex justify-between">
                  <button
                    type="button"
                    onClick={() => setStep(3)}
                    className="px-4 py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-300 font-semibold rounded-xl text-sm transition-colors flex items-center gap-2"
                  >
                    <ArrowLeft className="w-4 h-4" /> Back to Preview
                  </button>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="px-8 py-3 bg-gradient-to-r from-blue-600 to-cyan-600 hover:from-blue-500 hover:to-cyan-500 text-white font-extrabold rounded-xl text-sm transition-all shadow-xl shadow-blue-600/25 flex items-center gap-2"
                  >
                    {submitting ? 'Submitting Report...' : 'Submit Infrastructure Report'}
                    <CheckCircle2 className="w-4 h-4" />
                  </button>
                </div>
              </form>
            )}
          </div>
        )}
      </main>

      <Footer />
    </div>
  );
};

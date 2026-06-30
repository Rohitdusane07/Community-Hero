import { useCallback, useRef, useState } from 'react';
import { Upload, Loader2, Sparkles, MapPin, FileText, X, Check, ScanLine, Video } from 'lucide-react';
import { analyzeIssueImage, type AIAnalysisResult } from '../lib/aiAnalysis';
import { CategoryBadge, SeverityMeter } from './Badges';
import type { IssueCategory } from '../lib/types';
import { useToast } from './Toast';

interface ReportFormProps {
  onSubmit: (data: {
    title: string;
    description: string;
    category: IssueCategory;
    severity: number;
    latitude: number;
    longitude: number;
    address: string;
    imageFile: File | null;
    videoFile: File | null;
    aiConfidence: number;
  }) => Promise<void>;
  onClose: () => void;
}

export default function ReportForm({ onSubmit, onClose }: ReportFormProps) {
  const { showToast } = useToast();
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [videoFile, setVideoFile] = useState<File | null>(null);
  const [videoPreview, setVideoPreview] = useState<string | null>(null);
  const [analyzing, setAnalyzing] = useState(false);
  const [analysis, setAnalysis] = useState<AIAnalysisResult | null>(null);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [address, setAddress] = useState('');
  const [coords, setCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [locating, setLocating] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const videoRef = useRef<HTMLInputElement>(null);
  // Refs to avoid stale closures in the async analyze callback
  const titleRef = useRef(title);
  titleRef.current = title;
  const addressRef = useRef(address);
  addressRef.current = address;

  const handleImage = useCallback(async (file: File) => {
    setImageFile(file);
    setImagePreview(URL.createObjectURL(file));
    setAnalysis(null);
    setAnalyzing(true);
    try {
      const result = await analyzeIssueImage(file);
      setAnalysis(result);
      if (!titleRef.current) {
        const meta = { pothole: 'Pothole', garbage: 'Garbage', water_leakage: 'Water Leakage', damaged_streetlight: 'Damaged Streetlight' };
        setTitle(`${meta[result.category]} reported near ${addressRef.current || 'my area'}`);
      }
    } catch {
      showToast('Failed to analyze image. Please try again.', 'error');
    } finally {
      setAnalyzing(false);
    }
  }, [showToast]);

  const handleVideo = useCallback((file: File) => {
    if (file.size > 50 * 1024 * 1024) {
      showToast('Video must be under 50MB.', 'error');
      return;
    }
    setVideoFile(file);
    setVideoPreview(URL.createObjectURL(file));
  }, [showToast]);

  const onDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    const file = e.dataTransfer.files[0];
    if (file && file.type.startsWith('image/')) handleImage(file);
  }, [handleImage]);

  const detectLocation = () => {
    if (!navigator.geolocation) {
      showToast('Geolocation not supported by your browser.', 'error');
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setCoords({ lat: pos.coords.latitude, lng: pos.coords.longitude });
        if (!address) setAddress(`${pos.coords.latitude.toFixed(4)}, ${pos.coords.longitude.toFixed(4)}`);
        setLocating(false);
        showToast('Location detected!', 'success');
      },
      () => {
        showToast('Could not detect location. Please enter address manually.', 'error');
        setLocating(false);
      }
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!analysis) {
      showToast('Please upload an image for AI analysis first.', 'error');
      return;
    }
    if (!title.trim()) {
      showToast('Please add a title for the issue.', 'error');
      return;
    }
    if (!coords && !address) {
      showToast('Please provide a location (address or detect location).', 'error');
      return;
    }

    // Default to a reasonable city center if no coords
    const lat = coords?.lat ?? 40.7128;
    const lng = coords?.lng ?? -74.006;

    setSubmitting(true);
    try {
      await onSubmit({
        title: title.trim(),
        description: description.trim(),
        category: analysis.category,
        severity: analysis.severity,
        latitude: lat,
        longitude: lng,
        address: address.trim(),
        imageFile,
        videoFile,
        aiConfidence: analysis.confidence,
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm" onClick={onClose}>
      <div
        className="card w-full max-w-2xl max-h-[90vh] overflow-y-auto animate-scale-in"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sticky top-0 z-10 flex items-center justify-between p-5 bg-white/95 dark:bg-ink-900/95 backdrop-blur-sm border-b border-ink-100 dark:border-ink-800 rounded-t-2xl">
          <div>
            <h2 className="text-xl font-display font-bold text-ink-900 dark:text-white">Report an Issue</h2>
            <p className="text-sm text-ink-500 dark:text-ink-400">AI will analyze your photo automatically</p>
          </div>
          <button onClick={onClose} className="btn-ghost !p-2">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-6">
          {/* Image upload + AI */}
          <div>
            <label className="block text-sm font-semibold text-ink-700 dark:text-ink-300 mb-2">Issue Photo <span className="text-red-500">*</span></label>
            {!imagePreview ? (
              <div
                onDrop={onDrop}
                onDragOver={(e) => e.preventDefault()}
                onClick={() => fileRef.current?.click()}
                className="border-2 border-dashed border-ink-300 dark:border-ink-700 rounded-2xl p-8 text-center cursor-pointer hover:border-brand-500 hover:bg-brand-50 dark:hover:bg-brand-900/10 transition-all group"
              >
                <div className="w-14 h-14 mx-auto rounded-full bg-brand-100 dark:bg-brand-900/30 flex items-center justify-center mb-3 group-hover:scale-110 transition-transform">
                  <Upload className="w-7 h-7 text-brand-600 dark:text-brand-400" />
                </div>
                <p className="font-medium text-ink-700 dark:text-ink-300">Drop image or click to upload</p>
                <p className="text-xs text-ink-400 dark:text-ink-500 mt-1">PNG, JPG up to 10MB</p>
              </div>
            ) : (
              <div className="relative rounded-2xl overflow-hidden">
                <img src={imagePreview} alt="Issue preview" className="w-full h-56 object-cover" />
                <button
                  type="button"
                  onClick={() => { setImageFile(null); setImagePreview(null); setAnalysis(null); }}
                  className="absolute top-3 right-3 w-9 h-9 rounded-full bg-black/60 backdrop-blur-sm text-white flex items-center justify-center hover:bg-black/80"
                >
                  <X className="w-5 h-5" />
                </button>

                {analyzing && (
                  <div className="absolute inset-0 bg-black/60 backdrop-blur-sm flex flex-col items-center justify-center text-white">
                    <div className="relative">
                      <ScanLine className="w-12 h-12 animate-pulse" />
                      <Loader2 className="w-12 h-12 absolute inset-0 animate-spin text-brand-400" />
                    </div>
                    <p className="mt-3 font-semibold">AI analyzing image...</p>
                    <p className="text-sm text-white/70">Detecting category & severity</p>
                  </div>
                )}

                {analysis && !analyzing && (
                  <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/80 to-transparent p-4 animate-fade-in-up">
                    <div className="flex items-center gap-2 text-white">
                      <Sparkles className="w-4 h-4 text-brand-400" />
                      <span className="text-sm font-semibold">AI Analysis Complete</span>
                      <span className="text-xs text-white/70 ml-auto">{Math.round(analysis.confidence * 100)}% confidence</span>
                    </div>
                    <div className="mt-2 flex items-center gap-2">
                      <CategoryBadge category={analysis.category} size="sm" />
                      <span className="text-xs text-white/80">Severity {analysis.severity}/10</span>
                    </div>
                  </div>
                )}
              </div>
            )}
            <input
              ref={fileRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => { const f = e.target.files?.[0]; if (f) handleImage(f); }}
            />

            {analysis && !analyzing && (
              <div className="mt-3 p-4 rounded-xl bg-brand-50 dark:bg-brand-900/20 border border-brand-100 dark:border-brand-900/40 animate-fade-in">
                <div className="mb-3">
                  <SeverityMeter score={analysis.severity} />
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {analysis.tags.map((tag) => (
                    <span key={tag} className="inline-flex items-center text-xs font-medium px-2 py-1 rounded-lg bg-white dark:bg-ink-800 text-ink-600 dark:text-ink-300">
                      <Check className="w-3 h-3 mr-1 text-brand-500" />{tag}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Video upload (optional) */}
          <div>
            <label className="block text-sm font-semibold text-ink-700 dark:text-ink-300 mb-2">Issue Video <span className="text-ink-400 font-normal">(optional)</span></label>
            {!videoPreview ? (
              <div
                onClick={() => videoRef.current?.click()}
                className="border-2 border-dashed border-ink-300 dark:border-ink-700 rounded-2xl p-6 text-center cursor-pointer hover:border-brand-500 hover:bg-brand-50 dark:hover:bg-brand-900/10 transition-all group"
              >
                <div className="w-12 h-12 mx-auto rounded-full bg-ink-100 dark:bg-ink-800 flex items-center justify-center mb-2 group-hover:scale-110 transition-transform">
                  <Video className="w-6 h-6 text-ink-500 dark:text-ink-400" />
                </div>
                <p className="font-medium text-ink-700 dark:text-ink-300 text-sm">Add a video (optional)</p>
                <p className="text-xs text-ink-400 dark:text-ink-500 mt-1">MP4, WebM up to 50MB</p>
              </div>
            ) : (
              <div className="relative rounded-2xl overflow-hidden">
                <video src={videoPreview} controls className="w-full h-48 object-cover bg-black" />
                <button
                  type="button"
                  onClick={() => { setVideoFile(null); setVideoPreview(null); }}
                  className="absolute top-3 right-3 w-9 h-9 rounded-full bg-black/60 backdrop-blur-sm text-white flex items-center justify-center hover:bg-black/80"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            )}
            <input
              ref={videoRef}
              type="file"
              accept="video/*"
              className="hidden"
              onChange={(e) => { const f = e.target.files?.[0]; if (f) handleVideo(f); }}
            />
          </div>

          {/* Title */}
          <div>
            <label className="block text-sm font-semibold text-ink-700 dark:text-ink-300 mb-2">Title</label>
            <div className="relative">
              <FileText className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-ink-400" />
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Brief title for the issue"
                className="input-field pl-12"
              />
            </div>
          </div>

          {/* Description */}
          <div>
            <label className="block text-sm font-semibold text-ink-700 dark:text-ink-300 mb-2">Description</label>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Add more details about the issue..."
              rows={3}
              className="input-field resize-none"
            />
          </div>

          {/* Location */}
          <div>
            <label className="block text-sm font-semibold text-ink-700 dark:text-ink-300 mb-2">Location</label>
            <div className="flex gap-2">
              <div className="relative flex-1">
                <MapPin className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-ink-400" />
                <input
                  type="text"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder="Enter address or area"
                  className="input-field pl-12"
                />
              </div>
              <button
                type="button"
                onClick={detectLocation}
                disabled={locating}
                className="btn-secondary whitespace-nowrap"
              >
                {locating ? <Loader2 className="w-4 h-4 animate-spin" /> : <MapPin className="w-4 h-4" />}
                Detect
              </button>
            </div>
            {coords && (
              <p className="mt-2 text-xs text-brand-600 dark:text-brand-400 flex items-center gap-1">
                <Check className="w-3 h-3" /> Location set: {coords.lat.toFixed(4)}, {coords.lng.toFixed(4)}
              </p>
            )}
          </div>

          {/* Submit */}
          <div className="flex gap-3 pt-2">
            <button type="button" onClick={onClose} className="btn-secondary flex-1">Cancel</button>
            <button type="submit" disabled={submitting || analyzing || !analysis} className="btn-primary flex-1">
              {submitting ? (
                <><Loader2 className="w-5 h-5 animate-spin" /> Submitting...</>
              ) : (
                <>Submit Report</>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

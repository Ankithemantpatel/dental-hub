"use client";

import React, { useState, useRef, useCallback, useEffect } from "react";
import { Camera, CheckCircle2 } from "lucide-react";

type Quality = "unstable" | "adjusting" | "stable";

const QUALITY_META: Record<
  Quality,
  { label: string; ring: string; dot: string; bar: string }
> = {
  unstable: {
    label: "Hold still — frame is moving",
    ring: "border-amber-500/70 shadow-[0_0_24px_rgba(245,158,11,0.25)]",
    dot: "bg-amber-500",
    bar: "bg-amber-500",
  },
  adjusting: {
    label: "Almost — steady the phone",
    ring: "border-yellow-400/60 shadow-[0_0_20px_rgba(250,204,21,0.2)]",
    dot: "bg-yellow-400",
    bar: "bg-yellow-400",
  },
  stable: {
    label: "Stable — good time to capture",
    ring: "border-emerald-400/80 shadow-[0_0_28px_rgba(52,211,153,0.35)]",
    dot: "bg-emerald-400",
    bar: "bg-emerald-400",
  },
};

type Props = {
  onScanComplete: (payload: { scanId: string; images: string[] }) => void;
};

export default function ScanningFlow({ onScanComplete }: Props) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [camReady, setCamReady] = useState(false);
  const [capturedImages, setCapturedImages] = useState<string[]>([]);
  const [currentStep, setCurrentStep] = useState(0);
  const [quality, setQuality] = useState<Quality>("unstable");
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const autoUploadStarted = useRef(false);

  const VIEWS = [
    { label: "Front View", instruction: "Smile and look straight at the camera." },
    { label: "Left View", instruction: "Turn your head to the left." },
    { label: "Right View", instruction: "Turn your head to the right." },
    { label: "Upper Teeth", instruction: "Tilt your head back and open wide." },
    { label: "Lower Teeth", instruction: "Tilt your head down and open wide." },
  ];

  useEffect(() => {
    let cancelled = false;
    async function startCamera() {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: "user", width: { ideal: 1280 }, height: { ideal: 720 } },
        });
        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          setCamReady(true);
        }
      } catch (err) {
        console.error("Camera access denied", err);
      }
    }
    startCamera();
    return () => {
      cancelled = true;
      const v = videoRef.current;
      const s = v?.srcObject as MediaStream | null;
      s?.getTracks().forEach((t) => t.stop());
      if (v) v.srcObject = null;
    };
  }, []);

  useEffect(() => {
    if (!camReady || currentStep >= 5) return;
    const video = videoRef.current;
    if (!video) return;

    const canvas = document.createElement("canvas");
    const size = 48;
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    if (!ctx) return;

    let prev: Uint8ClampedArray | null = null;
    let stableStreak = 0;

    const id = window.setInterval(() => {
      if (video.readyState < 2) return;
      const vw = video.videoWidth;
      const vh = video.videoHeight;
      if (!vw || !vh) return;

      ctx.drawImage(video, (vw - size) / 2, (vh - size) / 2, size, size, 0, 0, size, size);
      const data = ctx.getImageData(0, 0, size, size).data;

      let diff = 0;
      if (prev) {
        for (let i = 0; i < data.length; i += 8) {
          diff += Math.abs(data[i] - prev[i]);
        }
      }
      prev = new Uint8ClampedArray(data);

      let next: Quality = "unstable";
      if (prev && diff > 0) {
        if (diff < 9000) {
          stableStreak += 1;
          if (stableStreak >= 3) next = "stable";
          else next = "adjusting";
        } else {
          stableStreak = 0;
          if (diff < 22000) next = "adjusting";
          else next = "unstable";
        }
      }

      setQuality((q) => (q === next ? q : next));
    }, 220);

    return () => clearInterval(id);
  }, [camReady, currentStep]);

  const handleCapture = useCallback(() => {
    const video = videoRef.current;
    if (!video) return;

    const canvas = document.createElement("canvas");
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const ctx = canvas.getContext("2d");
    if (ctx) {
      ctx.drawImage(video, 0, 0);
      const dataUrl = canvas.toDataURL("image/jpeg", 0.85);
      setCapturedImages((prev) => [...prev, dataUrl]);
      setCurrentStep((prev) => prev + 1);
    }
  }, []);

  const submitScan = useCallback(async () => {
    if (capturedImages.length !== 5) return;
    setSubmitting(true);
    setSubmitError(null);
    try {
      const res = await fetch("/api/scans", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ images: capturedImages }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Upload failed");
      onScanComplete({ scanId: data.scanId, images: capturedImages });
    } catch (e) {
      setSubmitError(e instanceof Error ? e.message : "Upload failed");
      setSubmitting(false);
    }
  }, [capturedImages, onScanComplete]);

  useEffect(() => {
    if (currentStep !== 5 || capturedImages.length !== 5) {
      autoUploadStarted.current = false;
      return;
    }
    if (autoUploadStarted.current) return;
    autoUploadStarted.current = true;
    void submitScan();
  }, [currentStep, capturedImages.length, submitScan]);

  const q = QUALITY_META[quality];

  return (
    <div className="flex flex-col items-center bg-black min-h-screen text-white">
      <div className="p-4 w-full bg-zinc-900 border-b border-zinc-800 flex justify-between items-center gap-3">
        <h1 className="font-bold text-blue-400">DentalScan AI</h1>
        <span className="text-xs text-zinc-500 shrink-0">Step {Math.min(currentStep + 1, 5)}/5</span>
      </div>

      <div className="relative w-full max-w-md aspect-[3/4] bg-zinc-950 overflow-hidden flex items-center justify-center">
        {currentStep < 5 ? (
          <>
            <video
              ref={videoRef}
              autoPlay
              playsInline
              muted
              className="w-full h-full object-cover"
            />

            <div className="absolute inset-0 pointer-events-none flex flex-col">
              <div className="flex justify-center pt-3 px-3">
                <div className="flex items-center gap-2 rounded-full bg-black/55 backdrop-blur-sm border border-zinc-700/80 px-3 py-1.5 max-w-[90%]">
                  <span className={`h-2 w-2 rounded-full ${q.dot} animate-pulse`} aria-hidden />
                  <span className="text-[11px] sm:text-xs text-zinc-200">{q.label}</span>
                </div>
              </div>

              <div className="flex-1 flex items-center justify-center p-6">
                <div
                  className={`relative w-[72%] max-w-[280px] aspect-[4/3] rounded-[50%] border-[3px] transition-[border-color,box-shadow] duration-300 ${q.ring}`}
                  aria-hidden
                >
                  <div className="absolute inset-[12%] rounded-[48%] border border-white/15" />
                  <div className="absolute left-1/2 top-0 bottom-0 w-px bg-white/10 -translate-x-1/2" />
                  <p className="absolute inset-0 flex items-center justify-center text-[10px] uppercase tracking-[0.2em] text-white/40 text-center px-4">
                    Align mouth
                  </p>
                </div>
              </div>

              <div className="h-1 w-full bg-zinc-800/80">
                <div
                  className={`h-full transition-all duration-300 ${q.bar}`}
                  style={{
                    width:
                      quality === "stable" ? "100%" : quality === "adjusting" ? "55%" : "22%",
                  }}
                />
              </div>
            </div>

            <div className="absolute bottom-10 left-0 right-0 p-6 bg-gradient-to-t from-black via-black/70 to-transparent text-center pointer-events-none">
              <p className="text-sm font-medium">{VIEWS[currentStep].instruction}</p>
            </div>
          </>
        ) : (
          <div className="text-center p-10">
            <CheckCircle2 size={48} className="text-green-500 mx-auto mb-4" />
            <h2 className="text-xl font-bold">Scan Complete</h2>
            <p className="text-zinc-400 mt-2">
              {submitting ? "Uploading results and notifying your clinic…" : submitError || "…"}
            </p>
            {submitError && (
              <button
                type="button"
                className="mt-4 text-sm text-blue-400 hover:text-blue-300 underline"
                onClick={() => {
                  setSubmitError(null);
                  void submitScan();
                }}
              >
                Retry upload
              </button>
            )}
          </div>
        )}
      </div>

      <div className="p-10 w-full flex justify-center">
        {currentStep < 5 && (
          <button
            type="button"
            onClick={handleCapture}
            className="w-20 h-20 rounded-full border-4 border-white flex items-center justify-center active:scale-90 transition-transform"
            aria-label="Capture photo"
          >
            <div className="w-16 h-16 rounded-full bg-white flex items-center justify-center">
              <Camera className="text-black" />
            </div>
          </button>
        )}
      </div>

      <div className="flex gap-2 p-4 overflow-x-auto w-full border-t border-zinc-900">
        {VIEWS.map((v, i) => (
          <div
            key={v.label}
            className={`w-16 h-20 rounded border-2 shrink-0 ${
              i === currentStep ? "border-blue-500 bg-blue-500/10" : "border-zinc-800"
            }`}
          >
            {capturedImages[i] ? (
              <img src={capturedImages[i]} alt="" className="w-full h-full object-cover" />
            ) : (
              <div className="w-full h-full flex items-center justify-center text-[10px] text-zinc-700">
                {i + 1}
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

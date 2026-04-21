"use client";

import React from "react";
import { CheckCircle2 } from "lucide-react";
import MessagingSidebar from "@/components/MessagingSidebar";

type Props = {
  scanId: string;
  images: string[];
  onNewScan: () => void;
};

export default function ScanResultDashboard({ scanId, images, onNewScan }: Props) {
  return (
    <div className="min-h-screen bg-black text-white flex flex-col md:flex-row">
      <div className="flex-1 flex flex-col p-6 md:p-10 border-b md:border-b-0 md:border-r border-zinc-800">
        <div className="flex items-start gap-3 mb-6">
          <CheckCircle2 className="text-emerald-500 shrink-0 mt-0.5" size={28} />
          <div>
            <h1 className="text-xl font-bold tracking-tight">Scan submitted</h1>
            <p className="text-sm text-zinc-400 mt-1">
              Your clinic has been notified. Reference{" "}
              <span className="font-mono text-zinc-300">{scanId.slice(0, 8)}…</span>
            </p>
          </div>
        </div>

        <p className="text-xs uppercase tracking-widest text-zinc-500 mb-3">Captured angles</p>
        <div className="grid grid-cols-5 gap-2 max-w-xl">
          {images.map((src, i) => (
            <div
              key={i}
              className="aspect-[3/4] rounded-lg overflow-hidden border border-zinc-800 bg-zinc-900"
            >
              <img src={src} alt={`Angle ${i + 1}`} className="w-full h-full object-cover" />
            </div>
          ))}
        </div>

        <button
          type="button"
          onClick={onNewScan}
          className="mt-8 self-start text-sm text-blue-400 hover:text-blue-300 underline-offset-2 hover:underline"
        >
          Start another scan
        </button>
      </div>

      <div className="w-full md:w-[380px] md:shrink-0 md:max-w-md md:sticky md:top-0 md:self-start md:max-h-screen">
        <MessagingSidebar scanId={scanId} />
      </div>
    </div>
  );
}

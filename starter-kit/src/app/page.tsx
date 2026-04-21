"use client";

import { useCallback, useState } from "react";
import ScanningFlow from "@/components/ScanningFlow";
import ScanResultDashboard from "@/components/ScanResultDashboard";

export default function Home() {
  const [phase, setPhase] = useState<"scan" | "results">("scan");
  const [result, setResult] = useState<{ scanId: string; images: string[] } | null>(null);

  const onScanComplete = useCallback((payload: { scanId: string; images: string[] }) => {
    setResult(payload);
    setPhase("results");
  }, []);

  const onNewScan = useCallback(() => {
    setResult(null);
    setPhase("scan");
  }, []);

  return (
    <main className="min-h-screen bg-black">
      {phase === "scan" && <ScanningFlow onScanComplete={onScanComplete} />}
      {phase === "results" && result && (
        <ScanResultDashboard scanId={result.scanId} images={result.images} onNewScan={onNewScan} />
      )}
    </main>
  );
}

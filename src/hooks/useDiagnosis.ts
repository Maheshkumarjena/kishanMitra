import { useState } from "react";
import { diagnosePlant, diagnoseWithCloudAI } from "../services/diagnosis.service";
import type { UnifiedDiagnosisResult } from "../types/diagnosis";

export type DiagnosisPhase = "idle" | "checking-device" | "diagnosing-local" | "cloud-running" | "complete";

export function useDiagnosis() {
  const [phase, setPhase] = useState<DiagnosisPhase>("idle");
  const [progress, setProgress] = useState<number | null>(null);
  const [result, setResult] = useState<UnifiedDiagnosisResult | null>(null);
  const [fallbackReason, setFallbackReason] = useState<"low-confidence" | "device-unavailable" | "device-error" | null>(null);
  const [fallbackConfidence, setFallbackConfidence] = useState<number | undefined>();
  const [error, setError] = useState("");

  const diagnose = async (image: File) => {
    setPhase("checking-device");
    setProgress(0);
    setError("");
    setResult(null);
    setFallbackReason(null);
    setFallbackConfidence(undefined);

    const disposition = await diagnosePlant(image, {
      onProgress: (percent) => {
        setProgress(percent);
        if (percent > 0) setPhase("diagnosing-local");
      },
    });
    if (disposition.status === "ready") {
      setProgress(100);
      setResult(disposition.result);
      setPhase("complete");
      return disposition.result;
    }
    setFallbackReason(disposition.reason);
    setFallbackConfidence(disposition.confidence);
    setPhase("idle");
    return null;
  };

  const diagnoseInCloud = async (image: File) => {
    setPhase("cloud-running");
    setProgress(null);
    setError("");
    try {
      const cloudResult = await diagnoseWithCloudAI(image);
      setResult(cloudResult);
      setPhase("complete");
      return cloudResult;
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Cloud diagnosis failed.");
      setPhase("idle");
      return null;
    }
  };

  const reset = () => {
    setPhase("idle");
    setProgress(null);
    setResult(null);
    setFallbackReason(null);
    setFallbackConfidence(undefined);
    setError("");
  };

  return { phase, progress, result, fallbackReason, fallbackConfidence, error, diagnose, diagnoseInCloud, reset };
}

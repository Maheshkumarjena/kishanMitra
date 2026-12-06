import { useState } from "react";
import { diagnoseWithOpenAI } from "../services/diagnosis.service";
import type { UnifiedDiagnosisResult } from "../types/diagnosis";

export type DiagnosisPhase = "idle" | "openai-running" | "complete";

export function useDiagnosis() {
  const [phase, setPhase] = useState<DiagnosisPhase>("idle");
  const [result, setResult] = useState<UnifiedDiagnosisResult | null>(null);
  const [error, setError] = useState("");

  const diagnose = async (image: File) => {
    setPhase("openai-running");
    setError("");
    setResult(null);
    try {
      const diagnosis = await diagnoseWithOpenAI(image);
      setResult(diagnosis);
      setPhase("complete");
      return diagnosis;
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "OpenAI diagnosis failed.");
      setPhase("idle");
      return null;
    }
  };

  const reset = () => {
    setPhase("idle");
    setResult(null);
    setError("");
  };

  return { phase, result, error, diagnose, reset };
}

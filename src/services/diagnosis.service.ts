import axios from "axios";
import type { UnifiedDiagnosisResult } from "../types/diagnosis";
import { checkESP32Health, getESP32BaseUrl, getESP32DeviceInfo, predictWithESP32 } from "./esp32.service";

export type DiagnosisDisposition =
  | { status: "result"; result: UnifiedDiagnosisResult }
  | { status: "inconclusive"; reason: "low-confidence" | "device-unavailable" | "device-error"; confidence?: number };

export type DiagnosisOrchestrationResult =
  | { status: "ready"; result: UnifiedDiagnosisResult }
  | { status: "fallback-required"; reason: "low-confidence" | "device-unavailable" | "device-error"; confidence?: number };

export async function diagnosePlant(
  image: File,
  options?: { confidenceThreshold?: number; onProgress?: (percent: number) => void },
): Promise<DiagnosisOrchestrationResult> {
  const threshold = options?.confidenceThreshold ?? 0.75;
  const baseUrl = getESP32BaseUrl();
  const ipAddress = baseUrl.replace(/^https?:\/\//, "");

  try {
    const health = await checkESP32Health(ipAddress);
    if (!health.ok) {
      return { status: "fallback-required", reason: "device-unavailable" };
    }
    const device = await getESP32DeviceInfo(ipAddress);
    if (!device.inferenceReady || !device.modelLoaded) {
      return { status: "fallback-required", reason: "device-unavailable" };
    }

    const result = await predictWithESP32(image, ipAddress, options?.onProgress);
    if (result.confidence !== null && result.confidence >= threshold) {
      return { status: "ready", result };
    }
    return {
      status: "fallback-required",
      reason: "low-confidence",
      confidence: result.confidence ?? undefined,
    };
  } catch {
    return { status: "fallback-required", reason: "device-unavailable" };
  }
}

export async function diagnoseWithCloudAI(image: File): Promise<UnifiedDiagnosisResult> {
  const endpoint = (import.meta.env.VITE_CLOUD_DIAGNOSIS_ENDPOINT?.trim() || "/api/diagnosis/fallback");
  const body = new FormData();
  body.append("image", image);
  const response = await axios.post<unknown>(endpoint, body, { timeout: 45_000 });
  const data = response.data;
  if (!data || typeof data !== "object") {
    throw new Error("The cloud diagnosis service returned an unsupported response.");
  }
  const result = data as Record<string, unknown>;
  if (result.success !== true || typeof result.crop !== "string" || typeof result.disease !== "string") {
    throw new Error("The cloud diagnosis service did not return a valid diagnosis.");
  }
  return {
    success: true,
    source: "openai",
    crop: result.crop,
    disease: result.disease,
    confidence: null,
    explanation: typeof result.explanation === "string" ? result.explanation : undefined,
    recommendation: typeof result.recommendation === "string" ? result.recommendation : null,
  };
}

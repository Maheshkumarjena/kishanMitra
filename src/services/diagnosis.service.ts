import axios from "axios";
import type { UnifiedDiagnosisResult } from "../types/diagnosis";

export async function diagnoseWithOpenAI(image: File): Promise<UnifiedDiagnosisResult> {
  const endpoint = "/api/diagnosis";
  const body = new FormData();
  body.append("image", image);
  const response = await axios.post<unknown>(endpoint, body, { timeout: 70_000 });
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

export type DiagnosisSource = "openai";

export type UnifiedDiagnosisResult = {
  success: true;
  source: DiagnosisSource;
  crop: string;
  disease: string;
  confidence: number | null;
  modelVersion?: string;
  explanation?: string;
  recommendation?: string | null;
};

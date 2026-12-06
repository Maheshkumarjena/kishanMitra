export type DiagnosisSource = "esp32" | "openai";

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

export type ESP32PredictResponse = {
  success: boolean;
  crop?: string;
  disease?: string;
  confidence?: number;
  modelVersion?: string;
  recommendation?: string | null;
  error?: string;
};

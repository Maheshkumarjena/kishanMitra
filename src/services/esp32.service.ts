import axios from "axios";
import type { ESP32DeviceInfo, ESP32HealthResponse } from "../types/device";
import type { ESP32PredictResponse, UnifiedDiagnosisResult } from "../types/diagnosis";

const localClient = axios.create({ timeout: 15_000 });

export function getESP32BaseUrl(): string {
  return (process.env.NEXT_PUBLIC_ESP32_BASE_URL?.trim() || "http://192.168.4.1").replace(/\/$/, "");
}

export async function checkESP32Health(ipAddress = getESP32BaseUrl().replace(/^https?:\/\//, "")): Promise<ESP32HealthResponse> {
  const baseUrl = ipAddress.startsWith("http") ? ipAddress : `http://${ipAddress}`;
  const response = await localClient.get<unknown>(`${baseUrl.replace(/\/$/, "")}/health`);
  const data = response.data;

  if (data && typeof data === "object") {
    const health = data as Record<string, unknown>;
    const status = typeof health.status === "string" ? health.status.toLowerCase() : "";
    if (
      health.ok === false ||
      health.success === false ||
      health.online === false ||
      health.connected === false ||
      ["offline", "error", "unavailable"].includes(status)
    ) {
      return { ok: false };
    }

    return {
      ok: true,
      inference_ready:
        typeof health.inference_ready === "boolean"
          ? health.inference_ready
          : typeof health.inferenceReady === "boolean"
            ? health.inferenceReady
            : undefined,
    };
  }

  if (typeof data === "string" && /\b(offline|unavailable|error)\b/i.test(data)) {
    return { ok: false };
  }

  // A successful HTTP response from /health means the device is reachable;
  // model readiness is checked separately through /model/status.
  return { ok: true };
}

export async function getESP32DeviceInfo(ipAddress = getESP32BaseUrl().replace(/^https?:\/\//, "")): Promise<ESP32DeviceInfo> {
  const baseUrl = ipAddress.startsWith("http") ? ipAddress : `http://${ipAddress}`;
  const [deviceResponse, modelResponse] = await Promise.all([
    localClient.get<Record<string, unknown>>(`${baseUrl.replace(/\/$/, "")}/device/info`),
    localClient.get<Record<string, unknown>>(`${baseUrl.replace(/\/$/, "")}/model/status`),
  ]);

  const device = deviceResponse.data;
  const model = modelResponse.data;
  if (!device || typeof device !== "object" || !model || typeof model !== "object") {
    throw new Error("ESP32 device info/model status did not return JSON. Check the firmware routes and response format.");
  }
  const modelLoaded =
    model.loaded === true ||
    model.modelLoaded === true ||
    model.model_loaded === true ||
    model.status === "loaded";
  const inferenceReady =
    typeof model.inference_ready === "boolean"
      ? model.inference_ready
      : typeof model.inferenceReady === "boolean"
        ? model.inferenceReady
        : modelLoaded;

  return {
    ssid: typeof device.ssid === "string" ? device.ssid : typeof device.network === "string" ? device.network : "KISAN_MITRA_ESP32",
    ipAddress: typeof device.ipAddress === "string" ? device.ipAddress : typeof device.ip === "string" ? device.ip : baseUrl.replace(/^https?:\/\//, ""),
    modelLoaded,
    firmwareVersion:
      typeof device.firmwareVersion === "string"
        ? device.firmwareVersion
        : typeof device.firmware_version === "string"
          ? device.firmware_version
          : typeof device.firmware === "string"
            ? device.firmware
            : "Unknown",
    inferenceReady,
  };
}

export async function predictWithESP32(
  image: File,
  ipAddress = getESP32BaseUrl().replace(/^https?:\/\//, ""),
  onUploadProgress?: (percent: number) => void,
): Promise<UnifiedDiagnosisResult> {
  const baseUrl = ipAddress.startsWith("http") ? ipAddress : `http://${ipAddress}`;
  const body = new FormData();
  body.append("image", image);

  const response = await localClient.post<ESP32PredictResponse>(`${baseUrl.replace(/\/$/, "")}/predict`, body, {
    onUploadProgress: (event) => {
      if (event.total) onUploadProgress?.(Math.round((event.loaded / event.total) * 100));
    },
  });
  const data = response.data;
  if (!data.success || !data.crop || !data.disease) {
    throw new Error(data.error || "The ESP32 could not produce a usable prediction.");
  }
  return {
    success: true,
    source: "esp32",
    crop: data.crop,
    disease: data.disease,
    confidence: typeof data.confidence === "number" ? data.confidence : null,
    modelVersion: data.modelVersion,
    recommendation: data.recommendation ?? null,
  };
}

import axios from "axios";
import type { ESP32DeviceStatus } from "../types/device";

const client = axios.create({ timeout: 4_000 });

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

export async function fetchESP32Status(): Promise<ESP32DeviceStatus> {
  const response = await client.get<unknown>("/api/device/status");
  if (!isRecord(response.data)) {
    throw new Error("Device status service returned an unsupported response.");
  }
  const data = response.data;
  if (
    (data.status !== "online" && data.status !== "offline") ||
    typeof data.online !== "boolean" ||
    typeof data.deviceId !== "string" ||
    typeof data.hardware !== "string" ||
    (data.firmwareVersion !== null && typeof data.firmwareVersion !== "string") ||
    (data.modelVersion !== null && typeof data.modelVersion !== "string") ||
    typeof data.modelLoaded !== "boolean" ||
    typeof data.inferenceReady !== "boolean" ||
    (data.lastSeen !== null && typeof data.lastSeen !== "string") ||
    (data.rssi !== null && typeof data.rssi !== "number") ||
    (data.freeHeap !== null && typeof data.freeHeap !== "number") ||
    (data.freePsram !== null && typeof data.freePsram !== "number")
  ) {
    throw new Error("Device status service returned incomplete device information.");
  }
  return data as ESP32DeviceStatus;
}

import "server-only";

export const ESP32_DEVICE_ID = "KM-ESP32-001";
export const ESP32_HARDWARE = "ESP32-S3 N16R8";

export type ESP32Heartbeat = {
  deviceId: string;
  firmwareVersion: string;
  modelVersion: string;
  modelLoaded: boolean;
  inferenceReady: boolean;
  freeHeap: number;
  freePsram: number;
  rssi: number;
  lastSeen: string;
};

type DeviceStatusMemory = {
  latestHeartbeat: ESP32Heartbeat | null;
};

type DeviceStatusGlobal = typeof globalThis & {
  __kisanMitraDeviceStatus?: DeviceStatusMemory;
};

const globalForDeviceStatus = globalThis as DeviceStatusGlobal;
const memory = globalForDeviceStatus.__kisanMitraDeviceStatus ?? {
  latestHeartbeat: null,
};
globalForDeviceStatus.__kisanMitraDeviceStatus = memory;

export function recordESP32Heartbeat(
  heartbeat: Omit<ESP32Heartbeat, "lastSeen">,
): void {
  memory.latestHeartbeat = {
    ...heartbeat,
    lastSeen: new Date().toISOString(),
  };
}

export function getESP32Status(now = Date.now()) {
  const heartbeat = memory.latestHeartbeat;
  const lastSeenTime = heartbeat ? Date.parse(heartbeat.lastSeen) : Number.NaN;
  const online = Number.isFinite(lastSeenTime) && now - lastSeenTime < 90_000;

  return {
    status: online ? "online" : "offline",
    online,
    deviceId: heartbeat?.deviceId ?? ESP32_DEVICE_ID,
    hardware: ESP32_HARDWARE,
    firmwareVersion: heartbeat?.firmwareVersion ?? null,
    modelVersion: heartbeat?.modelVersion ?? null,
    modelLoaded: heartbeat?.modelLoaded ?? false,
    inferenceReady: heartbeat?.inferenceReady ?? false,
    lastSeen: heartbeat?.lastSeen ?? null,
    rssi: heartbeat?.rssi ?? null,
    freeHeap: heartbeat?.freeHeap ?? null,
    freePsram: heartbeat?.freePsram ?? null,
  } as const;
}

export function isESP32Online(): boolean {
  return getESP32Status().online;
}

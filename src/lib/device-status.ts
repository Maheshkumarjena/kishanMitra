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

type StoredESP32Heartbeat = Omit<ESP32Heartbeat, "lastSeen"> & {
  lastSeenAt: number;
};

type DeviceStatusGlobal = typeof globalThis & {
  __kisanMitraESP32Heartbeat?: StoredESP32Heartbeat;
};

const globalForDeviceStatus = globalThis as DeviceStatusGlobal;
const onlineWindowMs = 90_000;

export function recordESP32Heartbeat(
  heartbeat: Omit<ESP32Heartbeat, "lastSeen">,
) {
  const stored: StoredESP32Heartbeat = {
    ...heartbeat,
    lastSeenAt: Date.now(),
  };

  globalForDeviceStatus.__kisanMitraESP32Heartbeat = stored;
  return toPublicStatus(stored);
}

export function getESP32Status(now = Date.now()) {
  return toPublicStatus(
    globalForDeviceStatus.__kisanMitraESP32Heartbeat ?? null,
    now,
  );
}

function toPublicStatus(row: StoredESP32Heartbeat | null, now = Date.now()) {
  const lastSeenTime = row?.lastSeenAt ?? Number.NaN;
  const age = now - lastSeenTime;
  const online = Number.isFinite(lastSeenTime) && age >= 0 && age < onlineWindowMs;

  return {
    status: online ? "online" : "offline",
    online,
    deviceId: row?.deviceId ?? ESP32_DEVICE_ID,
    hardware: ESP32_HARDWARE,
    firmwareVersion: row?.firmwareVersion ?? null,
    modelVersion: row?.modelVersion ?? null,
    modelLoaded: row?.modelLoaded ?? false,
    inferenceReady: row?.inferenceReady ?? false,
    lastSeen: row ? new Date(row.lastSeenAt).toISOString() : null,
    rssi: row?.rssi ?? null,
    freeHeap: row?.freeHeap ?? null,
    freePsram: row?.freePsram ?? null,
  } as const;
}

export async function isESP32Online(): Promise<boolean> {
  return getESP32Status().online;
}

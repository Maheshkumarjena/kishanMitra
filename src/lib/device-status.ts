import "server-only";
import { getDatabase } from "./database";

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

type DeviceStatusRow = {
  device_id: string;
  hardware: string;
  firmware_version: string;
  model_version: string;
  model_loaded: boolean;
  inference_ready: boolean;
  last_seen: Date;
  rssi: number;
  free_heap: string;
  free_psram: string;
};

export function recordESP32Heartbeat(
  heartbeat: Omit<ESP32Heartbeat, "lastSeen">,
): Promise<ReturnType<typeof toPublicStatus>> {
  return upsertESP32Heartbeat(heartbeat);
}

export async function getESP32Status(now = Date.now()) {
  const sql = getDatabase();
  const rows = await sql<DeviceStatusRow[]>`
    SELECT
      device_id,
      hardware,
      firmware_version,
      model_version,
      model_loaded,
      inference_ready,
      last_seen,
      rssi,
      free_heap::text AS free_heap,
      free_psram::text AS free_psram
    FROM esp32_device_status
    WHERE device_id = ${ESP32_DEVICE_ID}
    LIMIT 1
  `;
  const row = rows[0];
  if (!row) {
    return toPublicStatus(null, now);
  }
  return toPublicStatus(row, now);
}

async function upsertESP32Heartbeat(
  heartbeat: Omit<ESP32Heartbeat, "lastSeen">,
) {
  const sql = getDatabase();
  const rows = await sql<DeviceStatusRow[]>`
    INSERT INTO esp32_device_status (
      device_id,
      hardware,
      firmware_version,
      model_version,
      model_loaded,
      inference_ready,
      last_seen,
      rssi,
      free_heap,
      free_psram
    )
    VALUES (
      ${heartbeat.deviceId},
      ${ESP32_HARDWARE},
      ${heartbeat.firmwareVersion},
      ${heartbeat.modelVersion},
      ${heartbeat.modelLoaded},
      ${heartbeat.inferenceReady},
      NOW(),
      ${heartbeat.rssi},
      ${heartbeat.freeHeap},
      ${heartbeat.freePsram}
    )
    ON CONFLICT (device_id) DO UPDATE SET
      hardware = EXCLUDED.hardware,
      firmware_version = EXCLUDED.firmware_version,
      model_version = EXCLUDED.model_version,
      model_loaded = EXCLUDED.model_loaded,
      inference_ready = EXCLUDED.inference_ready,
      last_seen = EXCLUDED.last_seen,
      rssi = EXCLUDED.rssi,
      free_heap = EXCLUDED.free_heap,
      free_psram = EXCLUDED.free_psram
    RETURNING
      device_id,
      hardware,
      firmware_version,
      model_version,
      model_loaded,
      inference_ready,
      last_seen,
      rssi,
      free_heap::text AS free_heap,
      free_psram::text AS free_psram
  `;
  const row = rows[0];
  if (!row) {
    throw new Error("PostgreSQL did not return the saved ESP32 heartbeat.");
  }
  return toPublicStatus(row);
}

function toPublicStatus(row: DeviceStatusRow | null, now = Date.now()) {
  const lastSeenTime = row?.last_seen.getTime() ?? Number.NaN;
  const age = now - lastSeenTime;
  const online = Number.isFinite(lastSeenTime) && age >= 0 && age < 90_000;
  return {
    status: online ? "online" : "offline",
    online,
    deviceId: row?.device_id ?? ESP32_DEVICE_ID,
    hardware: row?.hardware ?? ESP32_HARDWARE,
    firmwareVersion: row?.firmware_version ?? null,
    modelVersion: row?.model_version ?? null,
    modelLoaded: row?.model_loaded ?? false,
    inferenceReady: row?.inference_ready ?? false,
    lastSeen: row?.last_seen.toISOString() ?? null,
    rssi: row?.rssi ?? null,
    freeHeap: row ? Number(row.free_heap) : null,
    freePsram: row ? Number(row.free_psram) : null,
  } as const;
}

export async function isESP32Online(): Promise<boolean> {
  return (await getESP32Status()).online;
}

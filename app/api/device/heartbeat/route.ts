
import { randomUUID, timingSafeEqual } from "node:crypto";
import { isRecord } from "@/lib/openai";
import { recordESP32Heartbeat } from "@/lib/device-status";

export const runtime = "nodejs";

// ==========================================
// DEVICE CONFIGURATION
// ==========================================

const DEVICE_CONFIG = {
  DEVICE_ID: "KM-ESP32-001",
  FIRMWARE_VERSION: "1.0.0",
  MODEL_VERSION: "not-deployed",
};

// ==========================================
// RESPONSE HELPER
// ==========================================

function jsonError(
  status: number,
  code: string,
  message: string
) {
  return Response.json(
    { ok: false, error: message, code },
    { status }
  );
}

// ==========================================
// POST HEARTBEAT
// ==========================================

export async function POST(request: Request) {
  const requestId = randomUUID();

  console.info("[device-heartbeat]", {
    requestId,
    step: "request_received",
  });

  // 1. AUTHENTICATION

  const expectedToken = process.env.DEVICE_TOKEN?.trim();
  if (!expectedToken) {
    return jsonError(
      503,
      "DEVICE_AUTH_NOT_CONFIGURED",
      "Device authentication is not configured on the server."
    );
  }

  const authorization = request.headers.get("authorization") ?? "";
  const bearerMatch = /^Bearer\s+(.+)$/i.exec(authorization);
  const providedToken = bearerMatch?.[1]?.trim() ?? "";

  const expectedBytes = Buffer.from(expectedToken);
  const providedBytes = Buffer.from(providedToken);

  if (
    expectedBytes.length !== providedBytes.length ||
    !timingSafeEqual(expectedBytes, providedBytes)
  ) {
    return jsonError(
      401,
      "UNAUTHORIZED",
      "Invalid device authentication."
    );
  }

  // 2. PARSE REQUEST

  let body: unknown;

  try {
    body = await request.json();
  } catch {
    return jsonError(
      400,
      "INVALID_JSON",
      "Invalid JSON body."
    );
  }

  if (!isRecord(body)) {
    return jsonError(
      400,
      "INVALID_BODY",
      "Request body must be an object."
    );
  }

  // 3. VALIDATE DEVICE ID

  const deviceId =
    body.deviceId ??
    request.headers.get("X-Device-ID");

  if (deviceId !== DEVICE_CONFIG.DEVICE_ID) {
    return jsonError(
      403,
      "INVALID_DEVICE",
      "Device ID does not match."
    );
  }

  // 4. VALIDATE PAYLOAD

  if (
    body.status !== "online" ||
    body.firmwareVersion !== DEVICE_CONFIG.FIRMWARE_VERSION ||
    body.modelVersion !== DEVICE_CONFIG.MODEL_VERSION ||
    typeof body.modelLoaded !== "boolean" ||
    typeof body.inferenceReady !== "boolean" ||
    typeof body.freeHeap !== "number" ||
    !Number.isSafeInteger(body.freeHeap) ||
    body.freeHeap < 0 ||
    typeof body.freePsram !== "number" ||
    !Number.isSafeInteger(body.freePsram) ||
    body.freePsram < 0 ||
    typeof body.rssi !== "number" ||
    !Number.isFinite(body.rssi) ||
    body.rssi < -127 ||
    body.rssi > 0
  ) {
    return jsonError(
      400,
      "INVALID_HEARTBEAT",
      "Invalid heartbeat fields."
    );
  }

  // 5. UPDATE PROCESS MEMORY
  const device = recordESP32Heartbeat({
    deviceId: DEVICE_CONFIG.DEVICE_ID,
    firmwareVersion: DEVICE_CONFIG.FIRMWARE_VERSION,
    modelVersion: DEVICE_CONFIG.MODEL_VERSION,
    modelLoaded: body.modelLoaded,
    inferenceReady: body.inferenceReady,
    freeHeap: body.freeHeap,
    freePsram: body.freePsram,
    rssi: body.rssi,
  });

  console.info("[device-heartbeat]", {
    requestId,
    step: "heartbeat_accepted",
    deviceId: device.deviceId,
    lastSeen: device.lastSeen,
  });

  return Response.json({
    ok: true,
    message: "ESP32 heartbeat received successfully.",
    device,
  });
}

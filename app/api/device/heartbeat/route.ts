import { timingSafeEqual } from "node:crypto";
import { isRecord } from "@/lib/openai";
import {
  ESP32_DEVICE_ID,
  getESP32Status,
  recordESP32Heartbeat,
} from "@/lib/device-status";

export const runtime = "nodejs";

function jsonError(status: number, code: string, message: string): Response {
  return Response.json({ error: message, code }, { status });
}

export async function POST(request: Request) {
  const expectedToken = process.env.DEVICE_TOKEN?.trim();
  if (!expectedToken) {
    return jsonError(
      503,
      "DEVICE_TOKEN_NOT_CONFIGURED",
      "Device heartbeat authentication is not configured.",
    );
  }

  const authorization = request.headers.get("authorization") ?? "";
  const providedToken = authorization.startsWith("Bearer ") ? authorization.slice(7) : "";
  const expectedBytes = Buffer.from(expectedToken);
  const providedBytes = Buffer.from(providedToken);
  if (
    expectedBytes.length !== providedBytes.length ||
    !timingSafeEqual(expectedBytes, providedBytes)
  ) {
    return jsonError(401, "UNAUTHORIZED", "Device authentication failed.");
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return jsonError(400, "INVALID_HEARTBEAT", "Heartbeat body must be valid JSON.");
  }
  if (!isRecord(body)) {
    return jsonError(400, "INVALID_HEARTBEAT", "Heartbeat body must be a JSON object.");
  }

  const deviceHeader = request.headers.get("x-device-id");
  if (
    body.deviceId !== ESP32_DEVICE_ID ||
    (deviceHeader !== null && deviceHeader !== ESP32_DEVICE_ID)
  ) {
    return jsonError(
      403,
      "DEVICE_ID_MISMATCH",
      "Heartbeat device ID is not recognized.",
    );
  }

  if (
    body.status !== "online" ||
    typeof body.firmwareVersion !== "string" ||
    !body.firmwareVersion.trim() ||
    body.firmwareVersion.length > 64 ||
    typeof body.modelVersion !== "string" ||
    !body.modelVersion.trim() ||
    body.modelVersion.length > 64 ||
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
    return jsonError(400, "INVALID_HEARTBEAT", "Heartbeat fields are missing or invalid.");
  }

  recordESP32Heartbeat({
    deviceId: ESP32_DEVICE_ID,
    firmwareVersion: body.firmwareVersion,
    modelVersion: body.modelVersion,
    modelLoaded: body.modelLoaded,
    inferenceReady: body.inferenceReady,
    freeHeap: body.freeHeap,
    freePsram: body.freePsram,
    rssi: body.rssi,
  });
  return Response.json({ ok: true, device: getESP32Status() });
}

import { getESP32Status } from "@/lib/device-status";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  try {
    return Response.json(await getESP32Status(), {
      headers: { "Cache-Control": "no-store" },
    });
  } catch (error) {
    console.error("Could not read ESP32 status:", error);
    return Response.json(
      {
        error: "Device status storage is unavailable. Check DATABASE_URL and the database schema.",
        code: "DEVICE_STATUS_UNAVAILABLE",
      },
      { status: 503, headers: { "Cache-Control": "no-store" } },
    );
  }
}

import { getESP32Status } from "@/lib/device-status";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  return Response.json(getESP32Status(), {
    headers: { "Cache-Control": "no-store" },
  });
}

export const runtime = "nodejs";

export async function GET() {
  return Response.json({
    status: "ok",
    openaiConfigured: Boolean(process.env.OPENAI_API_KEY?.trim()),
  });
}

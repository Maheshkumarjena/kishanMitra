import { ApiError, errorResponse, isRecord, rateLimitResponse } from "@/lib/openai";

export const runtime = "nodejs";

export async function GET(request: Request) {
  const limited = rateLimitResponse(request);
  if (limited) return limited;

  const query = new URL(request.url).searchParams.get("q")?.trim() ?? "";
  if (query.length < 2) return Response.json({ locations: [] });
  if (query.length > 100 || /[\u0000-\u001f\u007f]/.test(query)) {
    return Response.json(
      { error: "Enter a valid city name (maximum 100 characters)." },
      { status: 400 },
    );
  }

  const apiKey = process.env.OPENWEATHER_API_KEY?.trim();
  if (!apiKey) {
    return Response.json(
      { error: "OpenWeather is not configured. Add OPENWEATHER_API_KEY to the server environment." },
      { status: 503 },
    );
  }

  try {
    const url = new URL("https://api.openweathermap.org/geo/1.0/direct");
    url.searchParams.set("q", query);
    url.searchParams.set("limit", "5");
    url.searchParams.set("appid", apiKey);

    const response = await fetch(url, { next: { revalidate: 3600 } });
    const data: unknown = await response.json().catch(() => null);
    if (!response.ok) {
      const message = isRecord(data) && typeof data.message === "string" ? data.message : "request failed";
      throw new ApiError(response.status === 401 ? 401 : 502, `OpenWeather returned HTTP ${response.status}: ${message}.`);
    }
    if (!Array.isArray(data)) {
      throw new ApiError(502, "OpenWeather returned unsupported location suggestions.");
    }

    const locations = data.map((item) => {
      if (
        !isRecord(item) ||
        typeof item.name !== "string" ||
        typeof item.country !== "string" ||
        typeof item.lat !== "number" ||
        !Number.isFinite(item.lat) ||
        item.lat < -90 ||
        item.lat > 90 ||
        typeof item.lon !== "number" ||
        !Number.isFinite(item.lon) ||
        item.lon < -180 ||
        item.lon > 180
      ) {
        throw new ApiError(502, "OpenWeather returned an invalid location suggestion.");
      }
      return {
        name: item.name,
        state: typeof item.state === "string" ? item.state : undefined,
        country: item.country,
        lat: item.lat,
        lon: item.lon,
      };
    });

    return Response.json({ locations });
  } catch (error) {
    return errorResponse(error);
  }
}

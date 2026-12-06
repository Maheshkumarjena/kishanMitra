import { ApiError, errorResponse, isRecord, rateLimitResponse } from "@/lib/openai";

export const runtime = "nodejs";

type ForecastPeriod = {
  timestamp: number;
  high: number;
  low: number;
  rainProbability: number;
  condition: string;
};

function requiredNumber(record: Record<string, unknown>, key: string): number {
  const value = record[key];
  if (typeof value !== "number" || !Number.isFinite(value)) {
    throw new ApiError(502, `OpenWeather response is missing numeric ${key} data.`);
  }
  return value;
}

function weatherMain(record: Record<string, unknown>): string {
  const weather = record.weather;
  const first = Array.isArray(weather) ? weather[0] : null;
  if (!isRecord(first) || typeof first.main !== "string") {
    throw new ApiError(502, "OpenWeather response is missing condition data.");
  }
  return first.main;
}

function mapCondition(value: string): "rain" | "sun" | "cloud" {
  const condition = value.toLowerCase();
  if (/rain|drizzle|thunder|snow/.test(condition)) return "rain";
  if (condition.includes("clear")) return "sun";
  return "cloud";
}

async function getOpenWeather(url: URL): Promise<Record<string, unknown>> {
  const response = await fetch(url, { next: { revalidate: 600 } });
  const data: unknown = await response.json().catch(() => null);
  if (!response.ok) {
    const message = isRecord(data) && typeof data.message === "string" ? data.message : "request failed";
    throw new ApiError(response.status === 401 ? 401 : 502, `OpenWeather returned HTTP ${response.status}: ${message}.`);
  }
  if (!isRecord(data)) throw new ApiError(502, "OpenWeather returned an unsupported response.");
  return data;
}

function makeUrl(path: string, city: string, key: string): URL {
  const url = new URL(`https://api.openweathermap.org/data/2.5/${path}`);
  url.searchParams.set("q", city);
  url.searchParams.set("units", "metric");
  url.searchParams.set("appid", key);
  return url;
}

export async function GET(request: Request) {
  const limited = rateLimitResponse(request);
  if (limited) return limited;

  const apiKey = process.env.OPENWEATHER_API_KEY?.trim();
  if (!apiKey) {
    return Response.json(
      { error: "OpenWeather is not configured. Add OPENWEATHER_API_KEY to the server environment." },
      { status: 503 },
    );
  }

  try {
    const city = process.env.OPENWEATHER_CITY?.trim() || "Sambalpur,IN";
    const [currentData, forecastData] = await Promise.all([
      getOpenWeather(makeUrl("weather", city, apiKey)),
      getOpenWeather(makeUrl("forecast", city, apiKey)),
    ]);

    const currentMain = currentData.main;
    const currentWind = currentData.wind;
    const currentSys = currentData.sys;
    if (!isRecord(currentMain) || !isRecord(currentWind) || !isRecord(currentSys)) {
      throw new ApiError(502, "OpenWeather current conditions were incomplete.");
    }

    const forecastCity = forecastData.city;
    const rawPeriods = forecastData.list;
    if (!isRecord(forecastCity) || !Array.isArray(rawPeriods)) {
      throw new ApiError(502, "OpenWeather forecast data was incomplete.");
    }
    const timezoneOffset = requiredNumber(forecastCity, "timezone");
    const periods: ForecastPeriod[] = rawPeriods.map((item) => {
      if (!isRecord(item) || !isRecord(item.main)) {
        throw new ApiError(502, "OpenWeather forecast contained an invalid time period.");
      }
      return {
        timestamp: requiredNumber(item, "dt"),
        high: requiredNumber(item.main, "temp_max"),
        low: requiredNumber(item.main, "temp_min"),
        rainProbability:
          typeof item.pop === "number" && Number.isFinite(item.pop) ? item.pop : 0,
        condition: weatherMain(item),
      };
    });

    const byDate = new Map<string, ForecastPeriod[]>();
    for (const period of periods) {
      const date = new Date((period.timestamp + timezoneOffset) * 1000).toISOString().slice(0, 10);
      const group = byDate.get(date) ?? [];
      group.push(period);
      byDate.set(date, group);
    }
    const forecast = [...byDate.entries()].slice(0, 5).map(([date, dayPeriods], index) => {
      const dayDate = new Date(`${date}T00:00:00Z`);
      return {
        day: index === 0 ? "Today" : dayDate.toLocaleDateString("en-US", { weekday: "short", timeZone: "UTC" }),
        date: dayDate.toLocaleDateString("en-US", { day: "numeric", timeZone: "UTC" }),
        high: Math.round(Math.max(...dayPeriods.map((period) => period.high))),
        low: Math.round(Math.min(...dayPeriods.map((period) => period.low))),
        rainChance: Math.round(Math.max(...dayPeriods.map((period) => period.rainProbability)) * 100),
        condition: mapCondition(dayPeriods.reduce((best, period) =>
          period.rainProbability > best.rainProbability ? period : best,
        dayPeriods[0]).condition),
      };
    });
    if (forecast.length < 5) throw new ApiError(502, "OpenWeather did not return five forecast days.");

    const firstDay = [...byDate.values()][0];
    const currentWeather = currentData.weather;
    const weatherDescription =
      Array.isArray(currentWeather) && isRecord(currentWeather[0]) && typeof currentWeather[0].description === "string"
        ? currentWeather[0].description
        : weatherMain(currentData);
    const country = typeof currentSys.country === "string" ? currentSys.country : "";
    const locationName = typeof currentData.name === "string" ? currentData.name : city;

    return Response.json({
      location: country ? `${locationName}, ${country}` : locationName,
      current: {
        temperature: Math.round(requiredNumber(currentMain, "temp")),
        feelsLike: Math.round(requiredNumber(currentMain, "feels_like")),
        high: Math.round(Math.max(...firstDay.map((period) => period.high))),
        low: Math.round(Math.min(...firstDay.map((period) => period.low))),
        humidity: requiredNumber(currentMain, "humidity"),
        windSpeed: Math.round(requiredNumber(currentWind, "speed") * 3.6),
        rainChance: forecast[0].rainChance,
        condition: weatherDescription.charAt(0).toUpperCase() + weatherDescription.slice(1),
      },
      forecast,
    });
  } catch (error) {
    return errorResponse(error);
  }
}

import axios from "axios";

export type WeatherData = {
  location: string;
  current: {
    temperature: number;
    feelsLike: number;
    high: number;
    low: number;
    humidity: number;
    windSpeed: number;
    rainChance: number;
    condition: string;
  };
  forecast: {
    day: string;
    date: string;
    high: number;
    low: number;
    rainChance: number;
    condition: "rain" | "sun" | "cloud";
  }[];
};

export type WeatherLocation = {
  name: string;
  state?: string;
  country: string;
  lat: number;
  lon: number;
};

export type WeatherSelection = string | Pick<WeatherLocation, "lat" | "lon">;

const client = axios.create({ timeout: 70_000 });

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function requireEndpoint(endpoint: string | undefined, label: string): string {
  if (!endpoint?.trim()) {
    throw new Error(`${label} is not configured. Add the endpoint to your .env file.`);
  }
  return endpoint.trim();
}

export async function fetchWeather(location?: WeatherSelection): Promise<WeatherData> {
  const response = await client.get<unknown>("/api/weather", {
    params: typeof location === "string"
      ? { city: location }
      : location
        ? { lat: location.lat, lon: location.lon }
        : undefined,
  });
  const data = response.data;
  if (!data || typeof data !== "object" || !("location" in data) || !("current" in data) || !("forecast" in data)) {
    throw new Error("Weather service returned an unsupported response.");
  }
  const weather = data as WeatherData;
  const current = weather.current;
  if (
    typeof weather.location !== "string" ||
    !current ||
    ![current.temperature, current.feelsLike, current.high, current.low, current.humidity, current.windSpeed, current.rainChance].every(Number.isFinite) ||
    typeof current.condition !== "string" ||
    !Array.isArray(weather.forecast) ||
    weather.forecast.length < 5 ||
    !weather.forecast.every(
      (day) =>
        typeof day.day === "string" &&
        typeof day.date === "string" &&
        [day.high, day.low, day.rainChance].every(Number.isFinite) &&
        ["rain", "sun", "cloud"].includes(day.condition),
    )
  ) {
    throw new Error("Weather service returned incomplete data. Expected current conditions and a five-day forecast.");
  }
  return weather;
}

export async function searchWeatherLocations(
  query: string,
  signal?: AbortSignal,
): Promise<WeatherLocation[]> {
  const response = await client.get<unknown>("/api/weather/locations", {
    params: { q: query },
    signal,
  });
  if (!isRecord(response.data) || !Array.isArray(response.data.locations)) {
    throw new Error("Weather service returned unsupported location suggestions.");
  }

  return response.data.locations.map((item: unknown) => {
    if (
      !isRecord(item) ||
      typeof item.name !== "string" ||
      (item.state !== undefined && typeof item.state !== "string") ||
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
      throw new Error("Weather service returned an invalid location suggestion.");
    }
    return {
      name: item.name,
      state: item.state,
      country: item.country,
      lat: item.lat,
      lon: item.lon,
    };
  });
}

export async function postConfigured<T>(
  endpoint: string | undefined,
  label: string,
  payload: unknown,
): Promise<T> {
  const url = requireEndpoint(endpoint, label);
  const response = await client.post<T>(url, payload);
  return response.data;
}

export function getErrorMessage(error: unknown): string {
  if (axios.isAxiosError(error)) {
    if (error.code === "ECONNABORTED") return "The request timed out. Check your connection and try again.";
    if (error.response) {
      const data: unknown = error.response.data;
      if (data && typeof data === "object" && "error" in data && typeof data.error === "string" && data.error.trim()) {
        return data.error;
      }
      return `The service returned an error (${error.response.status}). Please try again later.`;
    }
    return "Could not reach the service. Check the endpoint, device connection, and network permissions.";
  }
  return error instanceof Error ? error.message : "Something went wrong. Please try again.";
}

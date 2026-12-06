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

const client = axios.create({ timeout: 45_000 });

function requireEndpoint(endpoint: string | undefined, label: string): string {
  if (!endpoint?.trim()) {
    throw new Error(`${label} is not configured. Add the endpoint to your .env file.`);
  }
  return endpoint.trim();
}

export async function fetchWeather(): Promise<WeatherData | null> {
  const endpoint = import.meta.env.VITE_WEATHER_ENDPOINT?.trim();
  if (!endpoint) return null;
  const response = await client.get<unknown>(endpoint);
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
    weather.forecast.length < 7 ||
    !weather.forecast.every(
      (day) =>
        typeof day.day === "string" &&
        typeof day.date === "string" &&
        [day.high, day.low, day.rainChance].every(Number.isFinite) &&
        ["rain", "sun", "cloud"].includes(day.condition),
    )
  ) {
    throw new Error("Weather service returned incomplete data. Expected current conditions and a seven-day forecast.");
  }
  return weather;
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

export async function authenticate(
  mode: "login" | "register",
  payload: { mobile: string; pin: string; name?: string; remember?: boolean },
): Promise<void> {
  const endpoint = mode === "login" ? import.meta.env.VITE_LOGIN_ENDPOINT : import.meta.env.VITE_REGISTER_ENDPOINT;
  const response = await postConfigured<{ token?: string }>(
    endpoint,
    `${mode === "login" ? "Login" : "Registration"} endpoint`,
    payload,
  );
  if (!response.token) throw new Error("Authentication response did not include a token.");
  if (payload.remember) {
    sessionStorage.removeItem("kisan-mitra-token");
    localStorage.setItem("kisan-mitra-token", response.token);
  } else {
    localStorage.removeItem("kisan-mitra-token");
    sessionStorage.setItem("kisan-mitra-token", response.token);
  }
}

export function getErrorMessage(error: unknown): string {
  if (axios.isAxiosError(error)) {
    if (error.code === "ECONNABORTED") return "The request timed out. Check your connection and try again.";
    if (error.response) return `The service returned an error (${error.response.status}). Please try again later.`;
    return "Could not reach the service. Check the endpoint, device connection, and network permissions.";
  }
  return error instanceof Error ? error.message : "Something went wrong. Please try again.";
}

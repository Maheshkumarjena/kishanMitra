import { useEffect, useState } from "react";
import { fetchWeather, getErrorMessage, type WeatherData } from "../services/api";

export function useWeather() {
  const [data, setData] = useState<WeatherData | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(Boolean(import.meta.env.VITE_WEATHER_ENDPOINT?.trim()));
  const isDemo = !import.meta.env.VITE_WEATHER_ENDPOINT?.trim();

  useEffect(() => {
    if (isDemo) return;
    let active = true;
    fetchWeather()
      .then((weather) => {
        if (active) setData(weather);
      })
      .catch((reason: unknown) => {
        if (active) setError(getErrorMessage(reason));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [isDemo]);

  return { data, error, loading, isDemo };
}

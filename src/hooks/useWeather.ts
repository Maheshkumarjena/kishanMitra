import { useEffect, useState } from "react";
import {
  fetchWeather,
  getErrorMessage,
  type WeatherData,
  type WeatherSelection,
} from "../services/api";

export function useWeather() {
  const [data, setData] = useState<WeatherData | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [selectedLocation, setSelectedLocation] = useState<WeatherSelection | null>(null);
  const [requestVersion, setRequestVersion] = useState(0);
  const isDemo = false;

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError("");
    fetchWeather(selectedLocation ?? undefined)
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
  }, [selectedLocation, requestVersion]);

  function selectLocation(location: WeatherSelection) {
    setSelectedLocation(location);
    setRequestVersion((version) => version + 1);
  }

  return { data, error, loading, isDemo, selectLocation };
}

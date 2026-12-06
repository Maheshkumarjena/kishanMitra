import { useCallback, useEffect, useState } from "react";
import { checkESP32Health, getESP32DeviceInfo, getESP32BaseUrl } from "../services/esp32.service";
import type { ESP32DeviceInfo } from "../types/device";

export type ESP32ConnectionState = "disconnected" | "checking" | "connected" | "model-not-ready";

function getConnectionErrorMessage(reason: unknown): string {
  if (reason instanceof Error && reason.message === "Network Error") {
    return "Could not read the ESP32 response. Confirm the phone is connected to its Wi-Fi and that firmware allows browser CORS requests. HTTPS pages can also block HTTP device requests.";
  }
  return reason instanceof Error ? reason.message : "Could not reach the ESP32.";
}

export function useESP32() {
  const [ipAddress, setIpAddress] = useState(() => getESP32BaseUrl().replace(/^https?:\/\//, ""));
  const [status, setStatus] = useState<ESP32ConnectionState>("disconnected");
  const [device, setDevice] = useState<ESP32DeviceInfo | null>(null);
  const [error, setError] = useState("");

  const connect = useCallback(async (ip = ipAddress) => {
    const octets = ip.trim().split(".");
    if (octets.length !== 4 || octets.some((octet) => !/^\d{1,3}$/.test(octet) || Number(octet) > 255)) {
      setError("Enter a valid IPv4 address, such as 192.168.4.1.");
      setStatus("disconnected");
      return false;
    }
    setIpAddress(ip.trim());
    setStatus("checking");
    setError("");
    try {
      const health = await checkESP32Health(ip.trim());
      if (!health.ok) throw new Error("The ESP32 health endpoint reported that the device is offline.");
      setStatus("connected");
      try {
        const info = await getESP32DeviceInfo(ip.trim());
        setDevice(info);
        setStatus(info.inferenceReady && info.modelLoaded ? "connected" : "model-not-ready");
        return info.inferenceReady && info.modelLoaded;
      } catch (reason) {
        setDevice(null);
        setError(`ESP32 is online, but its device/model status could not be read: ${getConnectionErrorMessage(reason)}`);
        return false;
      }
    } catch (reason) {
      setDevice(null);
      setStatus("disconnected");
      setError(getConnectionErrorMessage(reason));
      return false;
    }
  }, [ipAddress]);

  const disconnect = useCallback(() => {
    setDevice(null);
    setStatus("disconnected");
    setError("");
  }, []);

  useEffect(() => {
    void connect(getESP32BaseUrl().replace(/^https?:\/\//, ""));
  }, []);

  return { ipAddress, setIpAddress, status, device, error, connect, disconnect };
}

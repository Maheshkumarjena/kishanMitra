import { useEffect, useState } from "react";
import { fetchESP32Status } from "../services/esp32.service";
import type { ESP32DeviceStatus } from "../types/device";

export type ESP32ConnectionState = "disconnected" | "checking" | "connected";

export function useESP32() {
  const [status, setStatus] = useState<ESP32ConnectionState>("checking");
  const [device, setDevice] = useState<ESP32DeviceStatus | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    let timeout: ReturnType<typeof setTimeout>;

    const poll = async () => {
      try {
        const currentStatus = await fetchESP32Status();
        if (active) {
          setDevice(currentStatus);
          setStatus(currentStatus.online ? "connected" : "disconnected");
          setError("");
        }
      } catch (reason) {
        if (active) {
          setStatus("disconnected");
          setError(reason instanceof Error ? reason.message : "Could not reach the device status service.");
        }
      } finally {
        if (active) timeout = setTimeout(poll, 5_000);
      }
    };

    void poll();
    return () => {
      active = false;
      clearTimeout(timeout);
    };
  }, []);

  return { status, device, error, online: status === "connected" };
}

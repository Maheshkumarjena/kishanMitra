export type ESP32DeviceStatus = {
  status: "online" | "offline";
  online: boolean;
  deviceId: string;
  hardware: string;
  firmwareVersion: string | null;
  modelVersion: string | null;
  modelLoaded: boolean;
  inferenceReady: boolean;
  lastSeen: string | null;
  rssi: number | null;
  freeHeap: number | null;
  freePsram: number | null;
};

export type ESP32DeviceInfo = {
  ssid: string;
  ipAddress: string;
  modelLoaded: boolean;
  firmwareVersion: string;
  inferenceReady: boolean;
};

export type ESP32HealthResponse = {
  ok: boolean;
  inference_ready?: boolean;
};

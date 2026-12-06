/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_ADVISORY_ENDPOINT?: string;
  readonly VITE_ASSISTANT_ENDPOINT?: string;
  readonly VITE_LOGIN_ENDPOINT?: string;
  readonly VITE_REGISTER_ENDPOINT?: string;
  readonly VITE_WEATHER_ENDPOINT?: string;
  readonly VITE_ESP32_BASE_URL?: string;
  readonly VITE_CLOUD_DIAGNOSIS_ENDPOINT?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}

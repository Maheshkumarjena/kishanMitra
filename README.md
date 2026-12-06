# Kisan Mitra

Next.js app containing the Kisan Mitra frontend and same-origin AI API routes.

```bash
npm install
npm run dev
```

Copy `.env.example` to `.env.local` and set the required `OPENAI_API_KEY`, `OPENWEATHER_API_KEY`, and `DEVICE_TOKEN`. All secrets are server-side; never put them in `NEXT_PUBLIC_*` variables. The app and its API routes run together; there is no separate API server to deploy.

## Integrations

- `OPENAI_API_KEY`: secret used only by the backend to authenticate OpenAI API requests.
- `OPENAI_MODEL`: OpenAI chat model for Mitra and Advisory. Defaults to `gpt-4o-mini`.
- `OPENAI_VISION_MODEL`: image-capable OpenAI model for Diagnose. Defaults to `gpt-4o-mini`.
- `OPENWEATHER_API_KEY`: private OpenWeather API key used by the server-side weather route.
- `OPENWEATHER_CITY`: city query for OpenWeather. Defaults to `Sambalpur,IN`.
- `DEVICE_TOKEN`: required server-side bearer token used to authenticate ESP32 heartbeats.

Mitra, Advisory, and Diagnose use the same-origin Next.js route handlers `/api/assistant`, `/api/advisory`, and `/api/diagnosis`; weather uses `/api/weather`. All OpenAI calls are blocked with HTTP 503 and `ESP32_OFFLINE` unless the backend sees a heartbeat from the device within the last 90 seconds. Diagnose sends the selected image from the browser to the Next.js API, which calls OpenAI vision. No image is sent to the ESP32, and ESP32 inference or diagnosis-job polling is not implemented. Diagnosis output is qualitative and does not report a calibrated confidence percentage. Weather uses OpenWeather's geocoding, current weather, and five-day/three-hour forecast APIs; the OpenWeather key remains server-side.

The API routes validate input and apply an in-memory per-IP request limit. Deploy the app behind HTTPS. On the Weather page, enter a city name to see location suggestions, then choose a result to load its conditions and forecast; `OPENWEATHER_CITY` remains the default.

## ESP32 heartbeat prototype

The fixed prototype device is `KM-ESP32-001` (ESP32-S3 N16R8). For the supplied firmware, set `API_BASE_URL` to `https://kishan-mitra-pi.vercel.app`; it posts JSON every 30 seconds to `POST /api/device/heartbeat` using `Authorization: Bearer <DEVICE_TOKEN>` and an `X-Device-ID` header. The payload must include `deviceId`, `status` (`online`), `firmwareVersion`, `modelVersion`, `modelLoaded`, `inferenceReady`, `freeHeap`, `freePsram`, and `rssi`. Set `DEVICE_TOKEN` in the server environment and use the exact same newly generated token in firmware. `GET /api/device/status` returns the latest accepted heartbeat; the frontend refreshes it every five seconds and considers it online for less than 90 seconds after `lastSeen`.

**Vercel limitation:** device state is held only in server-process memory. Vercel may route heartbeat, status, and AI requests to different instances, and instances may restart. Therefore a heartbeat accepted by one instance may not be visible to another, and status is not durable or reliable in production. This implementation is prototype-only and does not claim reliable cross-instance connectivity.

The firmware text supplied for this project includes a Wi-Fi password and bearer token; treat both as exposed and rotate them before use. Its `INSECURE_TLS_TEST_ONLY` setting disables certificate verification. Keep that only for isolated testing; configure CA certificate validation for production HTTPS.

The weather route returns `location`, `current` (`temperature`, `feelsLike`, `high`, `low`, `humidity`, `windSpeed`, `rainChance`, `condition`), and five forecast entries (`day`, `date`, `high`, `low`, `rainChance`, `condition`). Forecast condition values are `rain`, `sun`, or `cloud`. If OpenWeather is unavailable or the key is missing/invalid, the UI shows an error instead of presenting sample values as live.

The Next.js API routes are same-origin with the frontend, so no separate API URL or CORS setup is needed. The ESP32 and phone must still be able to reach each other on the local Wi-Fi network. HTTPS pages may be blocked from calling an HTTP-only device by browser mixed-content rules, so test the chosen deployment origin on the target device.

## Sample content

Farm entries are illustrative UI content, marked as sample/demo data. No live farm storage service is assumed or called.

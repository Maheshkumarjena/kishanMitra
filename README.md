# Kisan Mitra frontend

Responsive React + TypeScript frontend scaffold for Kisan Mitra. Start locally with:

```bash
npm install
npm run dev
```

## Integrations

Copy `.env.example` to `.env` and set only URLs supplied by your backend or device firmware. Blank endpoints intentionally disable their integrations; the UI reports that configuration is missing rather than presenting a pretend result.

- `VITE_ESP32_BASE_URL`: ESP32 hotspot base URL. Defaults to `http://192.168.4.1`.
- `VITE_CLOUD_DIAGNOSIS_ENDPOINT`: Next.js `POST /api/diagnosis/fallback` route. Defaults to `/api/diagnosis/fallback`.
- `VITE_ADVISORY_ENDPOINT`: crop/fertilizer advisory endpoint.
- `VITE_ASSISTANT_ENDPOINT`: Mitra chat endpoint.
- `VITE_LOGIN_ENDPOINT` / `VITE_REGISTER_ENDPOINT`: authentication endpoints.
- `VITE_WEATHER_ENDPOINT`: live current weather and seven-day forecast endpoint.

The ESP32 client uses the fixed prototype IP `192.168.4.1` by default. It checks `GET /health`, `GET /device/info`, `GET /model/status`, then sends a `multipart/form-data` `POST /predict` with an `image` field. ESP32 predictions use the unified fields `success`, `source`, `crop`, `disease`, `confidence`, `modelVersion`, and optional `recommendation`. A local confidence below the working 75% threshold is treated as inconclusive rather than trusted automatically.

Cloud fallback sends the original image to `POST /api/diagnosis/fallback` and expects `{ success, source: "openai", crop, disease, confidence: null, explanation, recommendation }`. OpenAI output is qualitative and must not be presented as a calibrated confidence percentage. Advisory/chat responses use `recommendation`/`reply`; login/register responses use `token`.

The weather endpoint should return a JSON object with `location`, `current` (`temperature`, `feelsLike`, `high`, `low`, `humidity`, `windSpeed`, `rainChance`, `condition`), and a `forecast` array of at least seven entries (`day`, `date`, `high`, `low`, `rainChance`, `condition`). Forecast condition values are `rain`, `sun`, or `cloud`. If the weather URL is unset, the pages use visibly marked sample weather; if configured but unavailable or invalid, the UI shows an error instead of presenting sample values as live.

Configure backend CORS for the frontend origin and browser requests from the device network. For Capacitor builds, configure the same frontend API URLs for the Android build; the ESP32 and phone must be able to reach each other on the local Wi-Fi network. HTTPS pages may be blocked from calling an HTTP-only device by browser mixed-content rules, so test the chosen deployment origin on the target device.

## Sample content

Farm entries are illustrative UI content, marked as sample/demo data. No live farm storage service is assumed or called.

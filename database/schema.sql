CREATE TABLE IF NOT EXISTS esp32_device_status (
  device_id TEXT PRIMARY KEY,
  hardware TEXT NOT NULL,
  firmware_version TEXT NOT NULL,
  model_version TEXT NOT NULL,
  model_loaded BOOLEAN NOT NULL,
  inference_ready BOOLEAN NOT NULL,
  last_seen TIMESTAMPTZ NOT NULL,
  rssi INTEGER NOT NULL CHECK (rssi BETWEEN -127 AND 0),
  free_heap BIGINT NOT NULL CHECK (free_heap >= 0),
  free_psram BIGINT NOT NULL CHECK (free_psram >= 0)
);

"use client";

import { useEffect, useRef, useState } from "react";
import type { ComponentProps, FormEvent, KeyboardEvent, ReactNode } from "react";
import {
  ArrowRight,
  ArrowUpRight,
  Bell,
  BookOpen,
  Camera,
  Check,
  ChevronDown,
  CircleHelp,
  CloudDrizzle,
  CloudSun,
  Droplets,
  FlaskConical,
  Home,
  Leaf,
  LoaderCircle,
  MapPin,
  MessageCircle,
  MoreHorizontal,
  Plus,
  Search,
  Send,
  ShieldCheck,
  Sprout,
  Sun,
  Upload,
  Wifi,
  Wind,
  X,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import NextLink from "next/link";
import { usePathname } from "next/navigation";
import {
  getErrorMessage,
  postConfigured,
  searchWeatherLocations,
  type WeatherLocation,
} from "./services/api";
import { useWeather } from "./hooks/useWeather";
import { useESP32 } from "./hooks/useESP32";
import { useDiagnosis } from "./hooks/useDiagnosis";
import type { UnifiedDiagnosisResult } from "./types/diagnosis";

const words: Record<string, string> = {
    home: "Home", diagnose: "Diagnose", weather: "Weather", advisory: "Advisory", mitra: "Mitra",
    farm: "My farm", hello: "Good morning", dashboard: "Your farm, in good hands.",
    today: "Here's what's happening on your farm today.", search: "Search anything…", demo: "DEMO DATA",
    quick: "Quick access", diagnosisTitle: "Check a leaf", diagnosisSub: "Get a first look at a crop concern.",
    weatherTitle: "A little rain, a lot of promise.", weatherSub: "Your local weather at a glance.",
    soilTitle: "Know your soil.", soilSub: "Get crop and fertilizer guidance from your soil readings.",
    assistantTitle: "Ask Mitra anything.", assistantSub: "A helpful farming companion.",
    farmTitle: "Your farm, at a glance",
};

const navigation: { to: string; label: string; icon: LucideIcon; mobile?: boolean }[] = [
  { to: "/", label: "home", icon: Home, mobile: true },
  { to: "/diagnose", label: "diagnose", icon: FlaskConical, mobile: true },
  { to: "/advisory", label: "advisory", icon: Sprout, mobile: true },
  { to: "/mitra", label: "mitra", icon: MessageCircle, mobile: true },
  { to: "/weather", label: "weather", icon: CloudSun },
  { to: "/farm", label: "farm", icon: Leaf },
  { to: "/connect-device", label: "Connect device", icon: Wifi },
];

function useWords() {
  useEffect(() => {
    document.documentElement.lang = "en";
    localStorage.removeItem("kisan-language");
  }, []);
  return { t: (key: string) => words[key] ?? key };
}

function App() {
  const { t } = useWords();
  const pathname = usePathname();
  const page =
    pathname === "/diagnose" ? <DiagnosePage t={t} /> :
    pathname === "/weather" ? <WeatherPage t={t} /> :
    pathname === "/advisory" ? <AdvisoryPage t={t} /> :
    pathname === "/mitra" ? <MitraPage t={t} /> :
    pathname === "/farm" ? <FarmPage t={t} /> :
    pathname === "/connect-device" ? <ConnectDevicePage /> :
    <Dashboard t={t} />;
  return (
    <div className="app-shell">
      <Sidebar t={t} />
      <div className="app-main">
        <Topbar t={t} />
        <main className="page-content">{page}</main>
      </div>
      <MobileNav t={t} />
    </div>
  );
}

type InternalLinkProps = Omit<ComponentProps<typeof NextLink>, "href"> & { to: string };

function Link({ to, ...props }: InternalLinkProps) {
  return <NextLink href={to} {...props} />;
}

function AppNavLink({
  to,
  end,
  className,
  children,
  onClick,
}: {
  to: string;
  end?: boolean;
  className: string;
  children: ReactNode;
  onClick?: () => void;
}) {
  const pathname = usePathname();
  const isActive = end ? pathname === to : pathname === to || pathname.startsWith(`${to}/`);
  return (
    <Link to={to} className={`${className}${isActive ? " active" : ""}`} aria-current={isActive ? "page" : undefined} onClick={onClick}>
      {children}
    </Link>
  );
}

function Sidebar({ t }: { t: (key: string) => string }) {
  return (
    <aside className="sidebar">
      <Link to="/" className="brand">
        <span className="brand-mark"><Sprout size={24} strokeWidth={2.2} /></span>
        <span><strong>Kisan Mitra</strong><small>YOUR FARM COMPANION</small></span>
      </Link>
      <div className="sidebar-caption">YOUR SPACE</div>
      <nav className="side-links" aria-label="Main navigation">
        {navigation.filter((item) => item.mobile || item.to === "/weather" || item.to === "/farm" || item.to === "/connect-device").map((item) => {
          const Icon = item.icon;
          return (
            <AppNavLink key={item.to} to={item.to} end={item.to === "/"} className="side-link">
              <Icon size={19} /><span>{t(item.label)}</span>{item.to === "/diagnose" && <span className="nav-new">AI</span>}
            </AppNavLink>
          );
        })}
      </nav>
      <div className="sidebar-bottom">
        <div className="help-card"><span className="help-icon"><CircleHelp size={17} /></span><strong>Need a hand?</strong><p>We’re here to help you grow.</p><button type="button" className="text-button">Talk to support <ArrowRight size={14} /></button></div>
      </div>
    </aside>
  );
}

function Topbar({ t }: { t: (key: string) => string }) {
  const [query, setQuery] = useState("");
  return (
    <header className="topbar">
      <div className="mobile-brand"><span className="brand-mark"><Sprout size={21} /></span><strong>Kisan Mitra</strong></div>
      <label className="search-box"><Search size={17} /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder={t("search")} aria-label={t("search")} /><kbd>⌘ K</kbd></label>
      <div className="top-actions">
        <button type="button" className="icon-button notification-button" aria-label="Notifications"><Bell size={19} /><i /></button>
      </div>
    </header>
  );
}

function MobileNav({ t }: { t: (key: string) => string }) {
  const pathname = usePathname();
  const [moreOpen, setMoreOpen] = useState(false);
  const moreButtonRef = useRef<HTMLButtonElement>(null);
  const morePageIsActive = navigation.some(
    (item) => !item.mobile && (pathname === item.to || pathname.startsWith(`${item.to}/`)),
  );

  useEffect(() => {
    setMoreOpen(false);
  }, [pathname]);

  return (
    <>
      <nav className="mobile-nav" aria-label="Mobile navigation">
        {navigation.filter((item) => item.mobile).map((item) => {
          const Icon = item.icon;
          return <AppNavLink key={item.to} to={item.to} end={item.to === "/"} className="mobile-nav-link"><Icon size={19} /><span>{t(item.label)}</span></AppNavLink>;
        })}
        <button
          ref={moreButtonRef}
          type="button"
          className={`mobile-nav-link mobile-nav-more${moreOpen || morePageIsActive ? " active" : ""}`}
          aria-expanded={moreOpen}
          aria-controls={moreOpen ? "mobile-more-menu" : undefined}
          onClick={() => setMoreOpen((open) => !open)}
        >
          <MoreHorizontal size={19} />
          <span>More</span>
        </button>
      </nav>
      {moreOpen && (
        <>
          <button
            type="button"
            className="mobile-more-backdrop"
            aria-label="Close more navigation"
            tabIndex={-1}
            onClick={() => setMoreOpen(false)}
          />
          <nav
            id="mobile-more-menu"
            className="mobile-more-menu"
            aria-label="More navigation"
            onKeyDown={(event) => {
              if (event.key === "Escape") {
                setMoreOpen(false);
                moreButtonRef.current?.focus();
              }
            }}
          >
            {navigation.filter((item) => !item.mobile).map((item) => {
              const Icon = item.icon;
              return (
                <AppNavLink
                  key={item.to}
                  to={item.to}
                  className="mobile-more-link"
                  onClick={() => setMoreOpen(false)}
                >
                  <Icon size={19} />
                  <span>{t(item.label)}</span>
                </AppNavLink>
              );
            })}
          </nav>
        </>
      )}
    </>
  );
}

function PageHeading({ eyebrow, title, subtitle, action }: { eyebrow?: string; title: string; subtitle?: string; action?: ReactNode }) {
  return <div className="page-heading"><div>{eyebrow && <div className="eyebrow">{eyebrow}</div>}<h1>{title}</h1>{subtitle && <p>{subtitle}</p>}</div>{action}</div>;
}

function DemoPill() {
  return <span className="demo-pill"><span /> SAMPLE DATA</span>;
}

function Dashboard({ t }: { t: (key: string) => string }) {
  const { data: weather, error: weatherError, loading: weatherLoading, isDemo: weatherIsDemo } = useWeather();
  const currentDate = new Date().toLocaleDateString(undefined, { weekday: "long", day: "numeric", month: "long" });
  return (
    <div className="dashboard-page">
      <div className="welcome-row">
        <div><div className="eyebrow">{t("hello")} <span className="sun-emoji">☀</span> <span className="muted">• {currentDate}</span></div><h1>{t("dashboard")}</h1><p>{t("today")}</p></div>
        <Link to="/farm" className="button button-outline"><Leaf size={17} /> My farm <ArrowRight size={15} /></Link>
      </div>
      <section className="hero-weather">
        <div className="hero-weather-main"><div className="weather-location"><MapPin size={14} /> {weather?.location ?? (weatherIsDemo ? "Sambalpur, Odisha" : "Local weather")} {weatherIsDemo && <DemoPill />}{!weatherIsDemo && weather && <span className="live-pill">LIVE</span>}</div><div className="hero-temp"><span>{weather?.current.temperature ?? (weatherIsDemo ? 29 : weatherLoading ? "…" : "—")}°</span><CloudSun size={57} strokeWidth={1.5} /></div><div className="hero-condition">{weather?.current.condition ?? (weatherIsDemo ? "Partly cloudy" : weatherError ? "Weather unavailable" : "Loading weather")} <span>{weather ? `Feels like ${weather.current.feelsLike}°` : weatherIsDemo ? "Feels like 31°" : ""}</span></div><div className="weather-stats"><span><Droplets size={15} /> {weather?.current.humidity ?? (weatherIsDemo ? 68 : "—")}% humidity</span><span><Wind size={15} /> {weather?.current.windSpeed ?? (weatherIsDemo ? 12 : "—")} km/h wind</span></div></div>
        <div className="hero-weather-side"><div className="weather-advice-tag"><Sprout size={14} /> {weatherIsDemo ? "SAMPLE FIELD NOTE" : "FIELD NOTE"}</div><h3>{weatherIsDemo ? "A good day to check in on your crops." : weather?.current.condition ?? "Check your local conditions."}</h3><p>{weatherIsDemo ? "Light showers may arrive later. Hold off on spraying if rain starts." : weather ? `Rain chance today: ${weather.current.rainChance}%. Check local conditions before field work.` : weatherError || "Waiting for live conditions…"}</p><Link to="/weather" className="inline-link">See forecast <ArrowRight size={15} /></Link><div className="sun-rings"><Sun size={68} strokeWidth={1} /></div></div>
      </section>
      {weatherError && !weatherIsDemo && <div className="error-banner" role="status">Live weather could not be loaded: {weatherError}</div>}
      <div className="section-title-row"><div><h2>{t("quick")}</h2><p>A little help goes a long way.</p></div><DemoPill /></div>
      <div className="quick-grid">
        <Link to="/diagnose" className="quick-card quick-diagnose"><span className="quick-icon"><FlaskConical size={21} /></span><span className="quick-arrow"><ArrowUpRight size={16} /></span><h3>{t("diagnosisTitle")}</h3><p>{t("diagnosisSub")}</p><span className="card-bottom-link">Open diagnosis <ArrowRight size={14} /></span></Link>
        <Link to="/advisory" className="quick-card quick-soil"><span className="quick-icon"><Sprout size={21} /></span><span className="quick-arrow"><ArrowUpRight size={16} /></span><h3>{t("soilTitle")}</h3><p>{t("soilSub")}</p><span className="card-bottom-link">Open soil guide <ArrowRight size={14} /></span></Link>
        <Link to="/mitra" className="quick-card quick-mitra"><span className="quick-icon"><MessageCircle size={21} /></span><span className="quick-arrow"><ArrowUpRight size={16} /></span><h3>{t("assistantTitle")}</h3><p>{t("assistantSub")}</p><span className="card-bottom-link">Chat with Mitra <ArrowRight size={14} /></span></Link>
      </div>
      <div className="dashboard-lower-grid">
        <section className="panel activity-panel">
          <div className="panel-heading"><div><span className="eyebrow">YOUR FIELD</span><h2>Farm activity</h2></div><Link to="/farm" className="round-arrow"><ArrowUpRight size={17} /></Link></div>
          <DemoPill />
          <div className="activity-item"><span className="activity-dot green" /><div><strong>Rice · Field A</strong><span>Transplanting · 12 days ago</span></div><span className="activity-status">Growing</span></div>
          <div className="activity-item"><span className="activity-dot yellow" /><div><strong>Tomato · Kitchen plot</strong><span>Check leaves for early blight</span></div><span className="activity-status warning">Reminder</span></div>
          <Link to="/farm" className="add-activity"><Plus size={16} /> Add farm activity</Link>
        </section>
      </div>
      <div className="dashboard-footnote"><ShieldCheck size={16} /><span>Advice is a starting point. For serious crop issues, consult your local Krishi Vigyan Kendra.</span></div>
    </div>
  );
}

function ConnectDevicePage() {
  const esp32 = useESP32();
  const modelReady =
    esp32.status === "connected" &&
    esp32.device?.modelLoaded === true &&
    esp32.device.inferenceReady === true;
  const connected = esp32.status === "connected" || esp32.status === "model-not-ready";
  const statusLabel =
    esp32.status === "checking"
      ? "Checking"
      : connected
        ? "Connected"
        : "Disconnected";
  const readinessLabel =
    esp32.status === "checking"
      ? "Checking"
      : modelReady
        ? "Model ready"
        : esp32.status === "model-not-ready"
          ? "Model not ready"
          : esp32.status === "connected"
            ? "Status unavailable"
            : "Disconnected";

  return (
    <div className="module-page">
      <PageHeading
        eyebrow="LOCAL EDGE DEVICE"
        title="Connect Device"
        subtitle="Connect to the ESP32-S3 hotspot for fast, on-device leaf diagnosis."
      />
      <div className="device-page-layout">
        <section className="panel device-status-card">
          <div className="device-status-header">
            <span className="device-illustration"><Wifi size={24} /></span>
            <div>
              <span className="eyebrow">ESP32-S3-N16R8</span>
              <h2>{statusLabel}</h2>
            </div>
            <span className={`device-status-badge ${modelReady ? "connected" : ""}`}>{readinessLabel}</span>
          </div>

          <div className="device-details-grid">
            <div><span>Network</span><strong>{esp32.device?.ssid ?? "KISAN_MITRA_ESP32"}</strong></div>
            <div><span>IP address</span><strong>{esp32.ipAddress}</strong></div>
            <div><span>Local model</span><strong>{esp32.device ? (esp32.device.modelLoaded ? "Loaded" : "Not loaded") : "Unknown"}</strong></div>
            <div><span>Firmware</span><strong>{esp32.device?.firmwareVersion ?? "Unknown"}</strong></div>
            <div><span>Connection</span><strong>Wi-Fi hotspot</strong></div>
            <div className="inference-detail">
              <span>Inference</span>
              <strong>{modelReady ? "Ready" : "Unavailable"}</strong>
              <small>
                {modelReady
                  ? "Leaf diagnosis will run locally on the ESP32."
                  : esp32.status === "model-not-ready"
                    ? "Load the model on the ESP32 to enable local diagnosis."
                    : "Connect to the ESP32 and check its model status to enable local diagnosis."}
              </small>
            </div>
          </div>

          {esp32.error && <div className="error-banner" role="alert">{esp32.error}</div>}
          <label className="input-wrap device-ip-field">
            <span>Device IP address</span>
            <input
              value={esp32.ipAddress}
              onChange={(event) => esp32.setIpAddress(event.target.value)}
              placeholder="192.168.4.1"
              inputMode="decimal"
            />
          </label>
          <div className="device-actions">
            <button type="button" className="button button-primary" onClick={() => void esp32.connect()} disabled={esp32.status === "checking"}>
              {esp32.status === "checking" ? <LoaderCircle className="spin" size={16} /> : <Wifi size={16} />}
              {esp32.status === "checking" ? "Checking…" : "Test connection"}
            </button>
            {esp32.status !== "disconnected" && (
              <button type="button" className="button button-outline" onClick={esp32.disconnect}>
                <X size={16} /> Disconnect
              </button>
            )}
          </div>
        </section>

        <aside className="device-guide">
          <div className="panel">
            <span className="aside-icon"><CircleHelp size={19} /></span>
            <h3>First-time connection</h3>
            <ol>
              <li>Turn on the ESP32-S3 and wait for its Wi-Fi hotspot.</li>
              <li>Join <strong>KISAN_MITRA_ESP32</strong> on your phone.</li>
              <li>Confirm the address is <strong>192.168.4.1</strong>.</li>
              <li>Test the connection before starting a diagnosis.</li>
            </ol>
          </div>
          <div className="privacy-card">
            <ShieldCheck size={18} />
            <div>
              <strong>How fallback works</strong>
              <p>Local ESP32 inference runs first. If it is unavailable or below the calibrated confidence threshold, you can send the image to your configured secure backend AI fallback.</p>
            </div>
          </div>
          <div className="config-notice">
            <Wifi size={16} />
            <span>HTTPS pages may be blocked from calling HTTP devices. Capacitor native networking is recommended for Android and iOS testing.</span>
          </div>
        </aside>
      </div>
    </div>
  );
}

function DiagnosePage({ t }: { t: (key: string) => string }) {
  const [image, setImage] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState("");
  const fileInput = useRef<HTMLInputElement>(null);
  const esp32 = useESP32();
  const diagnosis = useDiagnosis();

  useEffect(() => {
    if (!image) { setPreviewUrl(""); return; }
    const url = URL.createObjectURL(image);
    setPreviewUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [image]);

  const selectImage = (file?: File) => {
    diagnosis.reset();
    if (!file) return;
    if (!file.type.startsWith("image/")) return;
    if (file.size > 12 * 1024 * 1024) return;
    setImage(file);
  };

  const runDiagnosis = async () => {
    if (!image) return;
    await diagnosis.diagnose(image);
  };

  return (
    <div className="module-page">
      <PageHeading eyebrow="CROP CARE · PRELIMINARY GUIDANCE" title={t("diagnosisTitle")} subtitle="Take a clear photo of the affected leaf. Mitra will help you look for possible issues." action={<span className="trust-note"><ShieldCheck size={16} /> Private to your session</span>} />
      <div className="diagnose-layout">
        <section className="panel diagnose-panel">
          <div className="step-heading"><span className="step-number">01</span><div><h2>Add a leaf photo</h2><p>Use a well-lit photo. Try to keep the leaf in focus.</p></div></div>
          {previewUrl ? (
            <div className="image-preview">
              <img src={previewUrl} alt="Selected leaf for diagnosis" />
              <div className="preview-meta">
                <span>{image?.name}</span>
                <button type="button" className="icon-button" onClick={() => { setImage(null); diagnosis.reset(); }} aria-label="Remove photo"><X size={16} /></button>
              </div>
            </div>
          ) : (
            <div className="upload-zone" onDragOver={(event) => event.preventDefault()} onDrop={(event) => { event.preventDefault(); selectImage(event.dataTransfer.files[0]); }}>
              <span className="upload-icon"><Leaf size={25} /></span>
              <strong>Drop a leaf photo here</strong>
              <span>or choose from your device · JPG, PNG up to 12 MB</span>
              <div className="upload-actions">
                <button type="button" className="button button-primary" onClick={() => fileInput.current?.click()}><Upload size={16} /> Choose photo</button>
                <label className="button button-outline camera-button"><Camera size={16} /> Take photo<input className="camera-input" type="file" accept="image/*" capture="environment" onChange={(event) => selectImage(event.target.files?.[0])} /></label>
              </div>
              <input ref={fileInput} className="hidden-input" type="file" accept="image/*" onChange={(event) => selectImage(event.target.files?.[0])} aria-label="Upload a leaf photo" />
            </div>
          )}
          <div className="field-note"><ShieldCheck size={15} /> A diagnosis is a starting point, not a substitute for local expert advice.</div>
          <div className="step-heading source-heading"><span className="step-number">02</span><div><h2>Diagnosis source</h2><p>ESP32 runs locally first. Cloud AI is offered only as fallback.</p></div></div>
          <div className="diagnosis-source-card">
            <span className={`connection-dot ${esp32.status === "connected" ? "connected" : ""}`} />
            <div><strong>{esp32.status === "connected" ? "ESP32 connected" : esp32.status === "checking" ? "Checking ESP32…" : "ESP32 unavailable"}</strong><span>{esp32.device?.ssid ?? "KISAN_MITRA_ESP32"} · {esp32.ipAddress}</span></div>
            <Link to="/connect-device" className="text-button">Manage <ArrowRight size={13} /></Link>
          </div>

          {diagnosis.error && <div className="error-banner" role="alert">{diagnosis.error}</div>}
          {diagnosis.phase !== "idle" && diagnosis.phase !== "complete" && (
            <div className="processing-box">
              <LoaderCircle size={18} className="spin" />
              <div>
                <strong>{diagnosis.phase === "checking-device" ? "Checking ESP32 device" : diagnosis.phase === "diagnosing-local" ? "Running local model" : "Analyzing with cloud AI"}</strong>
                <span>{diagnosis.progress === null ? "Waiting for the secure cloud response…" : `Image transfer ${diagnosis.progress}%`}</span>
              </div>
              {diagnosis.progress !== null && <div className="progress-track"><span style={{ width: `${diagnosis.progress}%` }} /></div>}
            </div>
          )}

          {diagnosis.fallbackReason && (
            <div className="fallback-card">
              <ShieldCheck size={18} />
              <div>
                <strong>{diagnosis.fallbackReason === "low-confidence" ? "Local result was inconclusive" : "ESP32 diagnosis is unavailable"}</strong>
                <p>{diagnosis.fallbackReason === "low-confidence" ? `The local confidence${diagnosis.fallbackConfidence === undefined ? "" : ` (${Math.round(diagnosis.fallbackConfidence * 100)}%)`} did not reach the 75% working threshold.` : "The device could not be reached or its model was not ready."}</p>
              </div>
              <button type="button" className="button button-primary" onClick={() => image && void diagnosis.diagnoseInCloud(image)} disabled={diagnosis.phase === "cloud-running"}>
                <ShieldCheck size={15} /> Use cloud fallback
              </button>
            </div>
          )}

          <button type="button" className="button button-primary diagnose-submit" onClick={() => void runDiagnosis()} disabled={!image || diagnosis.phase === "checking-device" || diagnosis.phase === "diagnosing-local" || diagnosis.phase === "cloud-running"}>
            {diagnosis.phase === "checking-device" || diagnosis.phase === "diagnosing-local" ? <LoaderCircle className="spin" size={17} /> : <FlaskConical size={17} />}
            {diagnosis.phase === "checking-device" || diagnosis.phase === "diagnosing-local" ? "Working…" : "Check this leaf"}
            <ArrowRight size={16} />
          </button>
          {diagnosis.result && <DiagnosisResultCard result={diagnosis.result} onRetry={() => { diagnosis.reset(); setImage(null); }} />}
        </section>
        <aside className="diagnose-aside">
          <div className="panel howto-card"><span className="aside-icon"><Sun size={19} /></span><h3>Help Mitra see clearly</h3><ul><li><Check size={15} /> Photograph one affected leaf</li><li><Check size={15} /> Use natural light, no flash</li><li><Check size={15} /> Keep the leaf sharp and centered</li></ul><div className="sample-leaf"><Leaf size={42} strokeWidth={1.2} /><span>Good light makes a better picture.</span></div></div>
          <div className="privacy-card"><ShieldCheck size={18} /><div><strong>A note on results</strong><p>AI predictions can be wrong. Compare the result with what you see and ask a local agriculture expert before treatment.</p></div></div>
        </aside>
      </div>
    </div>
  );
}

function DiagnosisResultCard({ result, onRetry }: { result: UnifiedDiagnosisResult; onRetry: () => void }) {
  return (
    <div className="result-card">
      <div className="result-top">
        <span className="result-check"><Check size={18} /></span>
        <div>
          <span className="eyebrow">PRELIMINARY RESULT · {result.source === "esp32" ? "ESP32" : "CLOUD AI"}</span>
          <h3>{result.crop} · {result.disease}</h3>
        </div>
        {result.confidence !== null && <span className="confidence">{Math.round(result.confidence * 100)}% confidence</span>}
      </div>
      <div className="result-columns">
        {result.explanation && <div><strong>What the assessment suggests</strong><p>{result.explanation}</p></div>}
        {result.recommendation && <div><strong>Recommended next steps</strong><p>{result.recommendation}</p></div>}
        {!result.explanation && result.source === "esp32" && <div><strong>Model result</strong><p>The on-device model identified this condition. Confirm with a local agriculture expert before treatment.</p></div>}
      </div>
      {result.modelVersion && <p className="data-note">Model version {result.modelVersion}</p>}
      {result.source === "openai" && <p className="data-note">OpenAI qualitative assessment — not a calibrated percentage.</p>}
      <div className="result-foot">
        <span>Not a confirmed diagnosis. Please verify locally.</span>
        <button type="button" className="button button-outline" onClick={onRetry}>Check another leaf <ArrowRight size={14} /></button>
      </div>
    </div>
  );
}

function WeatherPage({ t }: { t: (key: string) => string }) {
  const { data: weather, error, loading, isDemo, selectLocation } = useWeather();
  const [cityInput, setCityInput] = useState("");
  const [suggestionQuery, setSuggestionQuery] = useState("");
  const [suggestions, setSuggestions] = useState<WeatherLocation[]>([]);
  const [suggestionsLoading, setSuggestionsLoading] = useState(false);
  const [suggestionsError, setSuggestionsError] = useState("");
  const [suggestionsOpen, setSuggestionsOpen] = useState(false);
  const [activeSuggestion, setActiveSuggestion] = useState(-1);
  const [chosenLocation, setChosenLocation] = useState<WeatherLocation | null>(null);
  const cityInputFocused = useRef(false);
  const days = weather?.forecast ?? [];
  const current = weather?.current;

  useEffect(() => {
    const query = suggestionQuery.trim();
    if (query.length < 2) {
      setSuggestions([]);
      setSuggestionsLoading(false);
      setSuggestionsError("");
      return;
    }

    const controller = new AbortController();
    let active = true;
    setSuggestions([]);
    setSuggestionsLoading(true);
    setSuggestionsError("");
    const timeout = window.setTimeout(() => {
      searchWeatherLocations(query, controller.signal)
        .then((locations) => {
          if (active) {
            setSuggestions(locations);
            if (cityInputFocused.current) setSuggestionsOpen(true);
          }
        })
        .catch((reason: unknown) => {
          if (active && !controller.signal.aborted) {
            setSuggestionsError(getErrorMessage(reason));
            if (cityInputFocused.current) setSuggestionsOpen(true);
          }
        })
        .finally(() => {
          if (active) setSuggestionsLoading(false);
        });
    }, 350);

    return () => {
      active = false;
      window.clearTimeout(timeout);
      controller.abort();
    };
  }, [suggestionQuery]);

  function submitLocation(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const city = cityInput.trim();
    if (!city) return;
    setSuggestionQuery("");
    setSuggestions([]);
    setSuggestionsOpen(false);
    setActiveSuggestion(-1);
    selectLocation(chosenLocation ? { lat: chosenLocation.lat, lon: chosenLocation.lon } : city);
  }

  function chooseLocation(location: WeatherLocation) {
    const label = [location.name, location.state, location.country].filter(Boolean).join(", ");
    setCityInput(label);
    setSuggestionQuery("");
    setSuggestions([]);
    setSuggestionsOpen(false);
    setActiveSuggestion(-1);
    setChosenLocation(location);
    selectLocation({ lat: location.lat, lon: location.lon });
  }

  function handleCityKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === "Escape") {
      setSuggestionsOpen(false);
      setActiveSuggestion(-1);
    } else if (event.key === "ArrowDown" && suggestions.length > 0) {
      event.preventDefault();
      setSuggestionsOpen(true);
      setActiveSuggestion((index) => (index + 1) % suggestions.length);
    } else if (event.key === "ArrowUp" && suggestions.length > 0) {
      event.preventDefault();
      setSuggestionsOpen(true);
      setActiveSuggestion((index) => (index <= 0 ? suggestions.length - 1 : index - 1));
    } else if (
      event.key === "Enter" &&
      suggestionsOpen &&
      activeSuggestion >= 0 &&
      suggestions[activeSuggestion]
    ) {
      event.preventDefault();
      chooseLocation(suggestions[activeSuggestion]);
    }
  }

  return (
    <div className="module-page">
      <PageHeading eyebrow="WEATHER & FIELD PLANNING" title={t("weatherTitle")} subtitle={t("weatherSub")} action={isDemo ? <DemoPill /> : <span className={weather ? "live-pill" : "demo-pill"}>{weather ? "LIVE WEATHER" : loading ? "LOADING" : "UNAVAILABLE"}</span>} />
      <form className="weather-location-form" onSubmit={submitLocation}>
        <label className="weather-location-field" htmlFor="weather-city">
          <span>City or town</span>
          <div className="weather-location-control">
            <input
              id="weather-city"
              autoComplete="off"
              aria-activedescendant={activeSuggestion >= 0 ? `weather-location-option-${activeSuggestion}` : undefined}
              aria-autocomplete="list"
              aria-controls={suggestionsOpen && suggestionQuery.trim().length >= 2 ? "weather-location-suggestions" : undefined}
              aria-expanded={suggestionsOpen}
              onChange={(event) => {
                setCityInput(event.target.value);
                setSuggestionQuery(event.target.value);
                setSuggestionsOpen(event.target.value.trim().length >= 2);
                setActiveSuggestion(-1);
                setChosenLocation(null);
              }}
              onFocus={() => {
                cityInputFocused.current = true;
                if (suggestionQuery.trim().length >= 2) setSuggestionsOpen(true);
              }}
              onBlur={() => {
                cityInputFocused.current = false;
                setSuggestionsOpen(false);
                setActiveSuggestion(-1);
              }}
              onKeyDown={handleCityKeyDown}
              placeholder="e.g. Sambalpur, IN"
              role="combobox"
              maxLength={100}
              required
              value={cityInput}
            />
            {suggestionsOpen && suggestionQuery.trim().length >= 2 && (
              <div className="weather-location-suggestions">
                {suggestionsLoading ? (
                  <div className="weather-location-status" role="status">Searching locations…</div>
                ) : suggestionsError ? (
                  <div className="weather-location-status" role="alert">{suggestionsError}</div>
                ) : suggestions.length === 0 ? (
                  <div className="weather-location-status" role="status">No matching locations found.</div>
                ) : null}
                <ul
                  className="weather-location-options"
                  id="weather-location-suggestions"
                  role="listbox"
                  aria-label="Location suggestions"
                >
                  {!suggestionsLoading && !suggestionsError && suggestions.map((location, index) => (
                    <li
                      className="weather-location-option"
                      id={`weather-location-option-${index}`}
                      key={`${location.lat}-${location.lon}`}
                      onClick={() => chooseLocation(location)}
                      onMouseDown={(event) => event.preventDefault()}
                      role="option"
                      aria-selected={activeSuggestion === index}
                      tabIndex={-1}
                    >
                      <strong>{location.name}</strong>
                      <small>{[location.state, location.country].filter(Boolean).join(", ")}</small>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
          <small>Optionally include a country code to narrow the results.</small>
        </label>
        <button className="button button-primary" type="submit" disabled={loading || !cityInput.trim()}>
          {loading ? <LoaderCircle className="spin" size={15} /> : <Search size={15} />}
          {loading ? "Loading" : "Show weather"}
        </button>
      </form>
      <div className="weather-location-line"><MapPin size={15} /> {weather?.location ?? (isDemo ? "Sambalpur, Odisha" : "Local weather")}</div>
      {error && <div className="error-banner" role="status">Live weather could not be loaded: {error}</div>}
      <div className="weather-overview panel">
        <div className="current-weather">
          <div>
            <span className="eyebrow">{current?.condition.toUpperCase() ?? (isDemo ? "SAMPLE · PARTLY CLOUDY" : loading ? "LOADING CONDITIONS" : "CONDITIONS UNAVAILABLE")}</span>
            <div className="current-temp">{current?.temperature ?? (isDemo ? 29 : "—")}<span>°</span><CloudSun size={53} /></div>
            <p>{current ? `Feels like ${current.feelsLike}° · High ${current.high}° / Low ${current.low}°` : isDemo ? "Feels like 31° · High 31° / Low 23°" : "Live temperatures appear when your weather service is connected."}</p>
          </div>
          <div className="current-weather-metrics">
            <Metric icon={Droplets} label="Humidity" value={`${current?.humidity ?? (isDemo ? 68 : "—")}%`} />
            <Metric icon={Wind} label="Wind" value={`${current?.windSpeed ?? (isDemo ? 12 : "—")} km/h`} />
            <Metric icon={CloudDrizzle} label="Rain chance" value={`${current?.rainChance ?? (isDemo ? 40 : "—")}%`} />
          </div>
        </div>
        <div className="forecast-title"><h2>5-day forecast</h2><span className="demo-note">{isDemo ? "Illustrative forecast · Connect a weather API for live conditions" : weather ? "Live OpenWeather forecast" : "No forecast available"}</span></div>
        {days.length > 0 && <div className="forecast-strip">{days.slice(0, 5).map((day) => <div className="forecast-day" key={`${day.day}-${day.date}`}><span className="forecast-name">{day.day}</span><span className="forecast-date">{day.date}</span>{day.condition === "rain" ? <CloudDrizzle size={24} className="forecast-rain" /> : day.condition === "sun" ? <Sun size={24} className="forecast-sun" /> : <CloudSun size={24} className="forecast-cloud" />}<strong>{day.high}°</strong><span className="forecast-low">{day.low}°</span><small><Droplets size={12} />{day.rainChance}%</small></div>)}</div>}
      </div>
      <div className="weather-lower">
        <section className="panel field-advice"><span className="advice-symbol"><Sprout size={20} /></span><span className="eyebrow">FIELD NOTE · {isDemo ? "SAMPLE" : "GENERAL"}</span><h2>{isDemo ? "Plan around the rain." : "Check conditions before field work."}</h2><p>{isDemo ? "With showers possible this evening, avoid applying fertilizer or spraying crop protection products right before rainfall." : "Forecasts can change. Check local field conditions before irrigation, fertilizer application, or crop protection."}</p><div className="advice-caution"><ShieldCheck size={16} /> Check local conditions before acting.</div></section>
        <section className="panel weather-tips"><div className="panel-heading"><div><span className="eyebrow">{isDemo ? "SAMPLE WEEK" : "FIELD PLANNING"}</span><h2>Weather to watch</h2></div><CloudSun size={21} className="muted-icon" /></div>{days.length >= 2 ? <><div className="tip-row"><span className="tip-icon blue"><Droplets size={16} /></span><div><strong>{days[1].rainChance >= 50 ? `Rain possible ${days[1].day}` : `Lower rain chance ${days[1].day}`}</strong><span>{days[1].rainChance >= 50 ? "Check drainage in low-lying fields." : "Use your field observations to guide work."}</span></div></div><div className="tip-row"><span className="tip-icon amber"><Sun size={16} /></span><div><strong>{days.find((day) => day.condition === "sun")?.day ?? "Upcoming days"} may be clearer</strong><span>Consider it for field inspection if local conditions agree.</span></div></div></> : <p className="demo-note">A forecast will appear when the weather service is available.</p>}</section>
      </div>
    </div>
  );
}

function Metric({ icon: Icon, label, value }: { icon: LucideIcon; label: string; value: string }) {
  return <div className="metric"><span><Icon size={17} /></span><div><small>{label}</small><strong>{value}</strong></div></div>;
}

function AdvisoryPage({ t }: { t: (key: string) => string }) {
  const [values, setValues] = useState({ nitrogen: "", phosphorus: "", potassium: "", ph: "", temperature: "", humidity: "", rainfall: "" });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [recommendation, setRecommendation] = useState<string | null>(null);
  const fields: { name: keyof typeof values; label: string; unit: string; placeholder: string }[] = [
    { name: "nitrogen", label: "Nitrogen (N)", unit: "kg/ha", placeholder: "e.g. 90" },
    { name: "phosphorus", label: "Phosphorus (P)", unit: "kg/ha", placeholder: "e.g. 42" },
    { name: "potassium", label: "Potassium (K)", unit: "kg/ha", placeholder: "e.g. 43" },
    { name: "ph", label: "Soil pH", unit: "0–14", placeholder: "e.g. 6.5" },
    { name: "temperature", label: "Temperature", unit: "°C", placeholder: "e.g. 25" },
    { name: "humidity", label: "Humidity", unit: "%", placeholder: "e.g. 75" },
    { name: "rainfall", label: "Rainfall", unit: "mm", placeholder: "e.g. 200" },
  ];
  const submit = async (event: FormEvent) => {
    event.preventDefault(); setBusy(true); setError(""); setRecommendation(null);
    try {
      const data = await postConfigured<{ recommendation?: string }>("/api/advisory", "Soil advisory endpoint", Object.fromEntries(Object.entries(values).map(([key, value]) => [key, Number(value)])));
      if (!data.recommendation) throw new Error("The advisory service response did not include a recommendation.");
      setRecommendation(data.recommendation);
    } catch (reason) { setError(getErrorMessage(reason)); }
    finally { setBusy(false); }
  };
  return <div className="module-page"><PageHeading eyebrow="SOIL & CROP GUIDANCE" title={t("soilTitle")} subtitle={t("soilSub")} action={<span className="trust-note"><ShieldCheck size={16} /> Personalized to your inputs</span>} /><div className="advisory-layout"><form className="panel soil-form" onSubmit={submit}><div className="form-section-heading"><span className="step-number">01</span><div><h2>Soil nutrients</h2><p>Enter your latest soil test readings.</p></div></div><div className="soil-fields">{fields.slice(0, 4).map((field) => <label className="input-wrap" key={field.name}><span>{field.label} <small>{field.unit}</small></span><input required type="number" step="any" min={field.name === "ph" ? 0 : undefined} max={field.name === "ph" ? 14 : undefined} value={values[field.name]} placeholder={field.placeholder} onChange={(event) => setValues({ ...values, [field.name]: event.target.value })} /></label>)}</div><div className="form-section-heading second"><span className="step-number">02</span><div><h2>Field conditions</h2><p>Recent or current conditions near your farm.</p></div></div><div className="soil-fields soil-fields-three">{fields.slice(4).map((field) => <label className="input-wrap" key={field.name}><span>{field.label} <small>{field.unit}</small></span><input required type="number" step="any" value={values[field.name]} placeholder={field.placeholder} onChange={(event) => setValues({ ...values, [field.name]: event.target.value })} /></label>)}</div>{error && <div className="error-banner" role="alert">{error}</div>}{recommendation && <div className="recommendation-card"><span><Sprout size={18} /></span><div><strong>Recommendation from your configured service</strong><p>{recommendation}</p></div></div>}<button className="button button-primary full-button" type="submit" disabled={busy}>{busy ? <LoaderCircle className="spin" size={17} /> : <Sprout size={17} />}{busy ? "Getting guidance…" : "Get crop & fertilizer guidance"}<ArrowRight size={16} /></button><p className="form-footnote">Guidance depends on accurate soil tests. Follow local extension advice for application rates.</p></form><aside className="soil-aside"><div className="soil-illustration"><div className="sun-illustration"><Sun size={32} /></div><div className="field-line one" /><div className="field-line two" /><div className="growing-plant"><Sprout size={59} strokeWidth={1.3} /></div></div><section className="soil-tip"><span className="eyebrow">A SMALL TIP</span><h3>Test before you treat.</h3><p>A soil test helps you avoid excess fertilizer and understand what your crop really needs.</p><Link to="/farm" className="inline-link">Learn about farm notes <ArrowRight size={14} /></Link></section><div className="config-notice"><Wifi size={16} /><span>Recommendations appear after you configure your advisory API endpoint. Your inputs are not sent anywhere until you submit.</span></div></aside></div></div>;
}

type ChatMessage = { role: "user" | "assistant"; text: string };
function MitraPage({ t }: { t: (key: string) => string }) {
  const [messages, setMessages] = useState<ChatMessage[]>([{ role: "assistant", text: "Namaste! I’m Mitra, your farming companion. Ask me about crops, soil, plant health, or a challenge in your field." }]);
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const endRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, busy]);
  const send = async (event: FormEvent) => {
    event.preventDefault();
    const question = draft.trim();
    if (!question || busy) return;
    setMessages((current) => [...current, { role: "user", text: question }]); setDraft(""); setBusy(true); setError("");
    try {
      const data = await postConfigured<{ reply?: string }>("/api/assistant", "Mitra assistant endpoint", { message: question, language: "en", history: messages });
      if (!data.reply) throw new Error("The assistant service response did not include a reply.");
      setMessages((current) => [...current, { role: "assistant", text: data.reply! }]);
    } catch (reason) { setError(getErrorMessage(reason)); }
    finally { setBusy(false); }
  };
  const suggestions = ["How can I prepare my soil for paddy?", "What should I look for on tomato leaves?", "When is the best time to water?"];
  return <div className="module-page chat-page"><PageHeading eyebrow="YOUR AGRICULTURE COMPANION" title={t("assistantTitle")} subtitle={t("assistantSub")} action={<span className="online-indicator"><span /> Ready to listen</span>} /><div className="chat-layout panel"><div className="chat-topline"><span className="mitra-avatar"><Sprout size={20} /></span><div><strong>Mitra</strong><span>Farming guidance · English</span></div></div><div className="chat-messages">{messages.map((message, index) => <div key={`${message.role}-${index}`} className={`chat-message ${message.role}`}><span className={message.role === "assistant" ? "message-avatar" : "message-user-avatar"}>{message.role === "assistant" ? <Sprout size={15} /> : "MK"}</span><div className="message-bubble"><span className="message-name">{message.role === "assistant" ? "Mitra" : "You"}</span><p>{message.text}</p></div></div>)}{busy && <div className="chat-message assistant"><span className="message-avatar"><Sprout size={15} /></span><div className="message-bubble typing"><i /><i /><i /></div></div>}<div ref={endRef} /></div><div className="suggestion-row">{suggestions.map((item) => <button type="button" key={item} onClick={() => setDraft(item)}>{item}</button>)}</div>{error && <div className="chat-error" role="alert">{error}</div>}<form className="chat-composer" onSubmit={send}><input value={draft} onChange={(event) => setDraft(event.target.value)} placeholder="Ask Mitra about your farm…" aria-label="Message Mitra" /><button className="send-button" type="submit" disabled={busy || !draft.trim()} aria-label="Send message">{busy ? <LoaderCircle className="spin" size={18} /> : <Send size={17} />}</button></form><p className="chat-disclaimer">Mitra can make mistakes. Please verify important advice with a local agriculture expert.</p></div><div className="chat-side-note"><BookOpen size={17} /><span>Ask about a crop, share symptoms, or describe the weather where you are.</span></div></div>;
}

function FarmPage({ t }: { t: (key: string) => string }) {
  const [notice, setNotice] = useState("");
  return <div className="module-page"><PageHeading eyebrow="YOUR FIELDS & SEASONS" title={t("farmTitle")} subtitle="Keep track of what you’re growing and what needs attention." action={<button type="button" className="button button-primary" onClick={() => setNotice("Farm records can be added when your farm service is connected.")}><Plus size={16} /> Add activity</button>} />{notice && <div className="market-demo-note" role="status">{notice}</div>}<div className="farm-summary-grid"><FarmStat icon={Sprout} label="Active crops" value="2" note="Across 2 fields" /><FarmStat icon={FlaskConical} label="Treatments" value="1" note="1 upcoming check" /></div><div className="farm-content-grid"><section className="panel crop-panel"><div className="panel-heading"><div><span className="eyebrow">GROWING NOW · SAMPLE</span><h2>Your crops</h2></div><DemoPill /></div><CropRow name="Rice · Field A" detail="Transplanted 12 days ago · 0.8 acre" progress={38} status="Growing well" tone="green" /><CropRow name="Tomato · Kitchen plot" detail="Planted 5 weeks ago · 0.2 acre" progress={72} status="Check leaves" tone="yellow" /><button className="dashed-add" type="button"><Plus size={16} /> Add a crop</button></section><section className="panel treatment-panel"><div className="panel-heading"><div><span className="eyebrow">KEEP AN EYE ON</span><h2>Treatment tracker</h2></div><span className="tracker-count">1</span></div><div className="treatment-card"><span className="treatment-icon"><Leaf size={18} /></span><div><strong>Tomato leaf check</strong><p>Inspect lower leaves for spots</p><span className="due-date"><CloudSun size={13} /> Suggested for tomorrow</span></div><button type="button" className="icon-button" aria-label="More treatment options"><ChevronDown size={16} /></button></div><div className="treatment-disclaimer">Sample farm record · Your actual crops and treatments will appear after connecting farm storage.</div></section></div><section className="panel farm-timeline"><div className="panel-heading"><div><span className="eyebrow">RECENT NOTES · SAMPLE</span><h2>Field journal</h2></div><button className="text-button" type="button">View all <ArrowRight size={14} /></button></div><div className="timeline-row"><span className="timeline-icon"><Droplets size={16} /></span><div><strong>Watered Field A</strong><span>Rice · Morning irrigation</span></div><time>Yesterday</time></div><div className="timeline-row"><span className="timeline-icon yellow"><Sun size={16} /></span><div><strong>Noted warm weather</strong><span>Kitchen plot · Soil was dry near the surface</span></div><time>Aug 10</time></div></section></div>;
}

function FarmStat({ icon: Icon, label, value, note }: { icon: LucideIcon; label: string; value: string; note: string }) {
  return <div className="panel farm-stat"><span className="farm-stat-icon"><Icon size={18} /></span><span className="farm-stat-label">{label}</span><strong>{value}</strong><small>{note}</small></div>;
}

function CropRow({ name, detail, progress, status, tone }: { name: string; detail: string; progress: number; status: string; tone: string }) {
  return <div className="crop-row"><div className="crop-row-icon"><Sprout size={18} /></div><div className="crop-row-content"><div className="crop-row-top"><div><strong>{name}</strong><span>{detail}</span></div><span className={`crop-status ${tone}`}>{status}</span></div><div className="crop-progress"><span className={tone} style={{ width: `${progress}%` }} /></div></div></div>;
}

export default App;

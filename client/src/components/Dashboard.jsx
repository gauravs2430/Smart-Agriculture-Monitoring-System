import React, { useEffect, useMemo, useState } from "react";
import { Line, Radar, Bar, Doughnut } from "react-chartjs-2";
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
  RadialLinearScale,
  BarElement,
  ArcElement,
  Filler,
} from "chart.js";
import {
  Droplets,
  Thermometer,
  Wind,
  FlaskConical,
  Activity,
  Leaf,
  ShieldCheck,
  AlertTriangle,
  ArrowUpRight,
  ArrowDownRight,
  Sprout,
} from "lucide-react";
import axios from "axios";

ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
  RadialLinearScale,
  BarElement,
  ArcElement,
  Filler,
);

const API_URL = "/api";

const DEFAULT_CHART_THEME = {
  line1: "#4f46e5",
  line1Fill: "rgba(79, 70, 229, 0.15)",
  line2: "#06b6d4",
  line2Fill: "rgba(6, 182, 212, 0.15)",
  line3: "#8b5cf6",
  line3Fill: "rgba(139, 92, 246, 0.15)",
  bar1: "rgba(79, 70, 229, 0.82)",
  bar2: "rgba(129, 140, 248, 0.82)",
  radarBorder: "rgba(79, 70, 229, 1)",
  radarFill: "rgba(79, 70, 229, 0.2)",
  doughnut: ["#4f46e5", "#06b6d4", "#8b5cf6"],
  tooltipBg: "#0f172a",
  tooltipTitle: "#e2e8f0",
  tooltipBody: "#cbd5e1",
  tooltipBorder: "rgba(79, 70, 229, 0.5)",
  axis: "#475569",
  grid: "rgba(148, 163, 184, 0.35)",
};

const withAlpha = (hex, alpha = 1) => {
  if (!hex || typeof hex !== "string" || !hex.startsWith("#")) {
    return `rgba(79, 70, 229, ${alpha})`;
  }
  const raw = hex.replace("#", "");
  const full = raw.length === 3 ? raw.split("").map((char) => `${char}${char}`).join("") : raw;
  const value = Number.parseInt(full, 16);
  if (Number.isNaN(value)) return `rgba(79, 70, 229, ${alpha})`;
  const r = (value >> 16) & 255;
  const g = (value >> 8) & 255;
  const b = value & 255;
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
};

const hexToRgb = (hex) => {
  if (!hex || typeof hex !== "string" || !hex.startsWith("#")) return null;
  const raw = hex.replace("#", "");
  const full = raw.length === 3 ? raw.split("").map((char) => `${char}${char}`).join("") : raw;
  const value = Number.parseInt(full, 16);
  if (Number.isNaN(value)) return null;
  return {
    r: (value >> 16) & 255,
    g: (value >> 8) & 255,
    b: value & 255,
  };
};

const rgbToHex = ({ r, g, b }) =>
  `#${[r, g, b]
    .map((channel) => clamp(Math.round(channel), 0, 255).toString(16).padStart(2, "0"))
    .join("")}`;

const rgbToHsl = ({ r, g, b }) => {
  const red = r / 255;
  const green = g / 255;
  const blue = b / 255;
  const max = Math.max(red, green, blue);
  const min = Math.min(red, green, blue);
  const lightness = (max + min) / 2;

  if (max === min) {
    return { h: 0, s: 0, l: lightness };
  }

  const delta = max - min;
  const saturation =
    lightness > 0.5 ? delta / (2 - max - min) : delta / (max + min);

  let hue = 0;
  if (max === red) {
    hue = (green - blue) / delta + (green < blue ? 6 : 0);
  } else if (max === green) {
    hue = (blue - red) / delta + 2;
  } else {
    hue = (red - green) / delta + 4;
  }

  hue /= 6;
  return { h: hue * 360, s: saturation, l: lightness };
};

const hslToRgb = ({ h, s, l }) => {
  const hue = ((h % 360) + 360) % 360;
  const normalizedHue = hue / 360;

  if (s === 0) {
    const gray = l * 255;
    return { r: gray, g: gray, b: gray };
  }

  const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
  const p = 2 * l - q;

  const hueToRgb = (t) => {
    let channel = t;
    if (channel < 0) channel += 1;
    if (channel > 1) channel -= 1;
    if (channel < 1 / 6) return p + (q - p) * 6 * channel;
    if (channel < 1 / 2) return q;
    if (channel < 2 / 3) return p + (q - p) * (2 / 3 - channel) * 6;
    return p;
  };

  return {
    r: hueToRgb(normalizedHue + 1 / 3) * 255,
    g: hueToRgb(normalizedHue) * 255,
    b: hueToRgb(normalizedHue - 1 / 3) * 255,
  };
};

const colorDistance = (hexA, hexB) => {
  const a = hexToRgb(hexA);
  const b = hexToRgb(hexB);
  if (!a || !b) return 999;
  return Math.sqrt(
    (a.r - b.r) ** 2 +
      (a.g - b.g) ** 2 +
      (a.b - b.b) ** 2,
  );
};

const shiftHue = (hex, hueShift, saturationShift = 0, lightnessShift = 0) => {
  const rgb = hexToRgb(hex);
  if (!rgb) return hex;
  const hsl = rgbToHsl(rgb);
  const shifted = {
    h: hsl.h + hueShift,
    s: clamp(hsl.s + saturationShift / 100, 0.3, 0.95),
    l: clamp(hsl.l + lightnessShift / 100, 0.25, 0.7),
  };
  return rgbToHex(hslToRgb(shifted));
};

const getDistinctSensorPalette = (chartPalette) => {
  const line1 = chartPalette?.line1 || DEFAULT_CHART_THEME.line1;
  let line2 = chartPalette?.line2 || DEFAULT_CHART_THEME.line2;
  let line3 = chartPalette?.line3 || DEFAULT_CHART_THEME.line3;

  if (colorDistance(line1, line2) < 85) {
    line2 = shiftHue(line1, 45, 12, 3);
  }
  if (colorDistance(line1, line3) < 85 || colorDistance(line2, line3) < 75) {
    line3 = shiftHue(line1, -55, 14, -2);
  }

  return {
    line1,
    line2,
    line3,
    line1Fill: withAlpha(line1, 0.16),
    line2Fill: withAlpha(line2, 0.16),
    line3Fill: withAlpha(line3, 0.16),
  };
};

const formatNumber = (value, decimals = 0) => {
  if (value === null || value === undefined || Number.isNaN(value)) return "--";
  return Number(value).toFixed(decimals);
};

const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

const hashString = (value = "") =>
  value
    .split("")
    .reduce((acc, char) => acc + char.charCodeAt(0), 0);

const createDemoSeries = (profile, regionName = "Region", count = 24) => {
  const seed = hashString(regionName || "Region");
  const base = {
    moisture: profile?.avgMoisture ?? 56,
    temperature: profile?.avgTemp ?? 29,
    humidity: profile?.avgHumidity ?? 54,
    ph: profile?.ph ?? 6.8,
    nitrogen: profile?.nitrogen ?? 122,
    phosphorus: profile?.phosphorus ?? 68,
    potassium: profile?.potassium ?? 154,
    soilType: profile?.soilType ?? "Loam",
  };

  const now = Date.now();
  return Array.from({ length: count }, (_, index) => {
    const step = count > 1 ? index / (count - 1) : 0;
    const wave =
      Math.sin((index + seed % 7) / 2.8) * 0.7 +
      Math.cos((index + seed % 11) / 4.2) * 0.35;

    const moisture = clamp(Math.round(base.moisture + wave * 9 + (step - 0.5) * 5), 18, 88);
    const temperature = clamp(
      Number((base.temperature + wave * 3.2 + (0.5 - step) * 1.4).toFixed(1)),
      18,
      42,
    );
    const humidity = clamp(
      Math.round(base.humidity + wave * 8 - (step - 0.5) * 4),
      28,
      92,
    );
    const ph = clamp(Number((base.ph + wave * 0.18 - (step - 0.5) * 0.04).toFixed(1)), 5.8, 7.8);
    const nitrogen = clamp(Math.round(base.nitrogen + wave * 10 + (step - 0.5) * 6), 70, 190);
    const phosphorus = clamp(Math.round(base.phosphorus + wave * 8 + (0.45 - step) * 5), 25, 120);
    const potassium = clamp(Math.round(base.potassium + wave * 12 + (step - 0.5) * 4), 90, 240);

    return {
      moisture,
      temperature,
      humidity,
      ph,
      nitrogen,
      phosphorus,
      potassium,
      soilType: base.soilType,
      timestamp: new Date(now - (count - index - 1) * 15 * 60 * 1000).toISOString(),
      source: "simulated",
    };
  });
};

const normalizeSeries = (items, fallbackSeries) =>
  items.map((item, index) => {
    const fallback = fallbackSeries[index] || fallbackSeries[fallbackSeries.length - 1] || {};
    return {
      ...fallback,
      ...item,
      moisture: typeof item?.moisture === "number" ? item.moisture : fallback.moisture,
      temperature:
        typeof item?.temperature === "number" ? item.temperature : fallback.temperature,
      humidity: typeof item?.humidity === "number" ? item.humidity : fallback.humidity,
      ph: typeof item?.ph === "number" ? item.ph : fallback.ph,
      nitrogen: typeof item?.nitrogen === "number" ? item.nitrogen : fallback.nitrogen,
      phosphorus:
        typeof item?.phosphorus === "number" ? item.phosphorus : fallback.phosphorus,
      potassium: typeof item?.potassium === "number" ? item.potassium : fallback.potassium,
      timestamp: item?.timestamp || fallback.timestamp,
    };
  });

const buildProfileReading = (profile) => ({
  moisture: profile.avgMoisture,
  temperature: profile.avgTemp,
  humidity: profile.avgHumidity,
  ph: profile.ph,
  nitrogen: profile.nitrogen,
  phosphorus: profile.phosphorus,
  potassium: profile.potassium,
  soilType: profile.soilType,
  timestamp: new Date().toISOString(),
});

const TrendChip = ({ value }) => {
  if (value === null || value === undefined) {
    return <span className="text-xs text-slate-400">--</span>;
  }

  const up = value >= 0;
  const Icon = up ? ArrowUpRight : ArrowDownRight;
  const tone = up
    ? "text-indigo-700 bg-indigo-50"
    : "text-amber-700 bg-amber-50";
  const formatted = `${value > 0 ? "+" : ""}${value.toFixed(1)}`;

  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-semibold ${tone}`}
    >
      <Icon size={12} /> {formatted}
    </span>
  );
};

const MetricTile = ({ title, value, unit, icon: Icon, trend }) => (
  <div className="rounded-2xl border border-slate-200 bg-white/85 p-4 shadow-sm backdrop-blur-sm ring-1 ring-white/40">
    <div className="flex items-center justify-between">
      <div className="rounded-xl bg-indigo-50 p-2 text-indigo-700">
        <Icon size={18} />
      </div>
      <TrendChip value={trend} />
    </div>
    <p className="mt-3 text-xs font-semibold uppercase tracking-wide text-slate-400">
      {title}
    </p>
    <div className="mt-2 flex items-baseline gap-1">
      <span className="text-2xl font-semibold text-slate-900">{value}</span>
      <span className="text-xs font-semibold text-slate-400">{unit}</span>
    </div>
  </div>
);

const ChartShell = ({ title, subtitle, children, heightClass = "h-64" }) => (
  <div className="rounded-2xl border border-slate-200 bg-white/90 p-5 shadow-sm backdrop-blur-sm ring-1 ring-white/50">
    <div className="flex items-start justify-between gap-3">
      <div>
        <p className="text-sm font-semibold text-slate-900">{title}</p>
        {subtitle && (
          <p className="mt-1 text-xs text-slate-500">{subtitle}</p>
        )}
      </div>
    </div>
    <div className={`mt-4 ${heightClass}`}>{children}</div>
  </div>
);

const Dashboard = ({ selectedRegion, onDataUpdate, onNavigate, theme }) => {
  const [readings, setReadings] = useState([]);
  const [latest, setLatest] = useState(null);
  const [profileReading, setProfileReading] = useState(null);
  const [loading, setLoading] = useState(true);
  const [usingSimulatedData, setUsingSimulatedData] = useState(false);

  const demoSeries = useMemo(
    () => createDemoSeries(profileReading, selectedRegion?.name, 24),
    [profileReading, selectedRegion?.name],
  );

  const fetchStateProfile = async () => {
    if (!selectedRegion?.name) return;
    try {
      const res = await axios.get(
        `${API_URL}/data/state/${selectedRegion.name}`,
      );
      if (res.data.success) {
        const profile = buildProfileReading(res.data.data);
        setProfileReading(profile);

        if (!latest) {
          setLatest(profile);
          if (readings.length === 0) {
            setReadings([profile]);
          }
          if (onDataUpdate) onDataUpdate(profile);
        }
      }
    } catch (err) {
      console.error("Failed to load state profile", err);
    }
  };

  const fetchData = async () => {
    try {
      const res = await axios.get(`${API_URL}/readings`);
      const fetched = res.data?.data || [];

      if (fetched.length > 0) {
        const newest = fetched[0];
        setLatest(newest);
        setReadings([...fetched].reverse());
        setUsingSimulatedData(false);
        if (onDataUpdate) onDataUpdate(newest);
      } else {
        setReadings([]);
        setLatest(null);
        setUsingSimulatedData(true);
        if (onDataUpdate) onDataUpdate(demoSeries[demoSeries.length - 1] || profileReading);
      }
    } catch (err) {
      console.error("Error fetching data", err);
      setReadings([]);
      setLatest(null);
      setUsingSimulatedData(true);
      if (onDataUpdate) onDataUpdate(demoSeries[demoSeries.length - 1] || profileReading);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStateProfile();
  }, [selectedRegion]);

  useEffect(() => {
    fetchData();
    const interval = setInterval(fetchData, 5000);
    return () => clearInterval(interval);
  }, [selectedRegion, profileReading]);

  const series = useMemo(() => {
    const baseSeries = readings.length ? readings : demoSeries;
    return normalizeSeries(baseSeries, demoSeries);
  }, [readings, demoSeries]);

  const latestReading = series[series.length - 1] || latest || profileReading;
  const chartModeLabel = readings.length ? "Live feed" : "Simulated feed";
  const palette = theme?.chart || DEFAULT_CHART_THEME;
  const sensorPalette = useMemo(() => getDistinctSensorPalette(palette), [palette]);
  const panelTint = withAlpha(palette.line1, 0.06);

  const trendValue = (key) => {
    if (series.length < 2) return null;
    const current = series[series.length - 1]?.[key];
    const previous = series[series.length - 2]?.[key];
    if (typeof current !== "number" || typeof previous !== "number")
      return null;
    return current - previous;
  };

  const alerts = useMemo(() => {
    if (!latestReading) return [];
    const list = [];

    if (latestReading.moisture !== undefined && latestReading.moisture < 30) {
      list.push({
        title: "Soil moisture is low",
        detail: "Irrigation is recommended to avoid crop stress.",
      });
    }

    if (
      latestReading.temperature !== undefined &&
      latestReading.temperature > 35
    ) {
      list.push({
        title: "High temperature detected",
        detail: "Consider shade or irrigation during peak heat.",
      });
    }

    if (
      latestReading.ph !== undefined &&
      (latestReading.ph < 6 || latestReading.ph > 7.5)
    ) {
      list.push({
        title: "Soil pH outside optimal range",
        detail: "Adjust pH with lime or sulfur as needed.",
      });
    }

    if (latestReading.humidity !== undefined && latestReading.humidity < 35) {
      list.push({
        title: "Low humidity environment",
        detail: "Monitor evapotranspiration and soil moisture.",
      });
    }

    return list;
  }, [latestReading]);

  const baseline = profileReading || latestReading;

  const lineData = useMemo(() => {
    const slice = series.slice(-24);
    return {
      labels: slice.map((item) =>
        new Date(item.timestamp).toLocaleTimeString([], {
          hour: "2-digit",
          minute: "2-digit",
        }),
      ),
      datasets: [
        {
          label: "Moisture (%)",
          data: slice.map((item) => item.moisture),
          borderColor: sensorPalette.line1,
          backgroundColor: sensorPalette.line1Fill,
          borderWidth: 2,
          tension: 0.35,
          pointRadius: 0,
          fill: true,
        },
        {
          label: "Temperature (C)",
          data: slice.map((item) => item.temperature),
          borderColor: sensorPalette.line2,
          backgroundColor: sensorPalette.line2Fill,
          borderWidth: 2,
          tension: 0.35,
          pointRadius: 0,
        },
        {
          label: "Humidity (%)",
          data: slice.map((item) => item.humidity),
          borderColor: sensorPalette.line3,
          backgroundColor: sensorPalette.line3Fill,
          borderWidth: 2,
          tension: 0.35,
          pointRadius: 0,
        },
      ],
    };
  }, [series, sensorPalette]);

  const barData = useMemo(
    () => ({
      labels: ["Nitrogen", "Phosphorus", "Potassium"],
      datasets: [
        {
          label: "Current",
          data: [
            latestReading?.nitrogen || 0,
            latestReading?.phosphorus || 0,
            latestReading?.potassium || 0,
          ],
          backgroundColor: palette.bar1,
          borderRadius: 10,
        },
        {
          label: baseline ? "Regional baseline" : "Baseline",
          data: [
            baseline?.nitrogen || 0,
            baseline?.phosphorus || 0,
            baseline?.potassium || 0,
          ],
          backgroundColor: palette.bar2,
          borderRadius: 10,
        },
      ],
    }),
    [latestReading, baseline, palette],
  );

  const radarData = useMemo(
    () => ({
      labels: ["Nitrogen", "Phosphorus", "Potassium", "Moisture", "pH"],
      datasets: [
        {
          label: "Current profile",
          data: [
            latestReading?.nitrogen || 0,
            latestReading?.phosphorus || 0,
            latestReading?.potassium || 0,
            latestReading?.moisture || 0,
            (latestReading?.ph || 0) * 10,
          ],
          backgroundColor: palette.radarFill,
          borderColor: palette.radarBorder,
          borderWidth: 2,
          pointBackgroundColor: palette.radarBorder,
        },
      ],
    }),
    [latestReading, palette],
  );

  const doughnutData = useMemo(
    () => ({
      labels: ["Nitrogen", "Phosphorus", "Potassium"],
      datasets: [
        {
          data: [
            latestReading?.nitrogen || 0,
            latestReading?.phosphorus || 0,
            latestReading?.potassium || 0,
          ],
          backgroundColor: palette.doughnut,
          borderWidth: 0,
        },
      ],
    }),
    [latestReading, palette],
  );

  const tempLineData = useMemo(() => {
    const slice = series.slice(-24);
    return {
      labels: slice.map((item) =>
        new Date(item.timestamp).toLocaleTimeString([], {
          hour: "2-digit",
          minute: "2-digit",
        }),
      ),
      datasets: [
        {
          label: "Temperature (C)",
          data: slice.map((item) => item.temperature),
          borderColor: palette.line2,
          backgroundColor: palette.line2Fill,
          borderWidth: 2,
          tension: 0.35,
          pointRadius: 0,
          fill: true,
        },
      ],
    };
  }, [series, palette]);

  const moistureHumidityBar = useMemo(() => {
    const slice = series.slice(-12);
    const avg = (key) => {
      const values = slice
        .map((item) => item?.[key])
        .filter((value) => typeof value === "number");
      if (values.length === 0) return 0;
      return Math.round(
        values.reduce((sum, value) => sum + value, 0) / values.length,
      );
    };

    return {
      labels: ["Moisture", "Humidity"],
      datasets: [
        {
          label: "12-reading average",
          data: [avg("moisture"), avg("humidity")],
          backgroundColor: [
            palette.bar1,
            palette.bar2,
          ],
          borderRadius: 12,
        },
      ],
    };
  }, [series, palette]);

  const phLineData = useMemo(() => {
    const slice = series.slice(-24);
    return {
      labels: slice.map((item) =>
        new Date(item.timestamp).toLocaleTimeString([], {
          hour: "2-digit",
          minute: "2-digit",
        }),
      ),
      datasets: [
        {
          label: "Soil pH",
          data: slice.map((item) => item.ph),
          borderColor: palette.line1,
          backgroundColor: palette.line1Fill,
          borderWidth: 2,
          tension: 0.35,
          pointRadius: 0,
          fill: true,
        },
      ],
    };
  }, [series, palette]);

  const npkHistoryData = useMemo(() => {
    const slice = series.slice(-24);
    return {
      labels: slice.map((item) =>
        new Date(item.timestamp).toLocaleTimeString([], {
          hour: "2-digit",
          minute: "2-digit",
        }),
      ),
      datasets: [
        {
          label: "Nitrogen",
          data: slice.map((item) => item.nitrogen),
          borderColor: palette.line1,
          backgroundColor: palette.line1Fill,
          borderWidth: 2,
          tension: 0.35,
          pointRadius: 0,
        },
        {
          label: "Phosphorus",
          data: slice.map((item) => item.phosphorus),
          borderColor: palette.line2,
          backgroundColor: palette.line2Fill,
          borderWidth: 2,
          tension: 0.35,
          pointRadius: 0,
        },
        {
          label: "Potassium",
          data: slice.map((item) => item.potassium),
          borderColor: palette.line3,
          backgroundColor: palette.line3Fill,
          borderWidth: 2,
          tension: 0.35,
          pointRadius: 0,
        },
      ],
    };
  }, [series, palette]);

  const rainfallProxyData = useMemo(() => {
    const slice = series.slice(-24);
    const proxy = slice.map((item, index) => {
      if (index === 0) return 0;
      const prev = slice[index - 1];
      const moistureLift = (item.moisture || 0) - (prev.moisture || 0);
      const humidityBoost = (item.humidity || 0) / 2;
      return Math.max(0, Math.round(moistureLift * 2 + humidityBoost / 10));
    });

    return {
      labels: slice.map((item) =>
        new Date(item.timestamp).toLocaleTimeString([], {
          hour: "2-digit",
          minute: "2-digit",
        }),
      ),
      datasets: [
        {
          label: "Rainfall proxy",
          data: proxy,
          borderColor: palette.line2,
          backgroundColor: palette.line2Fill,
          borderWidth: 2,
          tension: 0.35,
          pointRadius: 0,
          fill: true,
        },
      ],
    };
  }, [series, palette]);

  const chartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        display: true,
        position: "top",
        labels: {
          usePointStyle: true,
          boxWidth: 8,
          color: palette.axis,
          font: { size: 11 },
        },
      },
      tooltip: {
        backgroundColor: palette.tooltipBg,
        titleColor: palette.tooltipTitle,
        bodyColor: palette.tooltipBody,
        padding: 10,
        borderColor: palette.tooltipBorder,
        borderWidth: 1,
      },
    },
    scales: {
      x: {
        grid: { color: palette.grid },
        ticks: { color: palette.axis, maxTicksLimit: 6 },
      },
      y: {
        grid: { color: palette.grid },
        ticks: { color: palette.axis },
      },
    },
  };

  const radarOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: { legend: { display: false } },
    scales: {
      r: {
        angleLines: { color: palette.grid },
        grid: { color: palette.grid },
        suggestedMin: 0,
        suggestedMax: 200,
        ticks: { display: false, backdropColor: "transparent" },
        pointLabels: { color: palette.axis, font: { size: 11, weight: "600" } },
      },
    },
  };

  const doughnutOptions = {
    responsive: true,
    maintainAspectRatio: false,
    cutout: "65%",
    plugins: {
      legend: { display: false },
      tooltip: {
        backgroundColor: palette.tooltipBg,
        titleColor: palette.tooltipTitle,
        bodyColor: palette.tooltipBody,
      },
    },
  };

  const latestUpdated = latestReading?.timestamp
    ? new Date(latestReading.timestamp).toLocaleString()
    : "Awaiting updates";

  const npkTotal =
    (latestReading?.nitrogen || 0) +
      (latestReading?.phosphorus || 0) +
      (latestReading?.potassium || 0) || 1;
  const npkPercent = (value) => Math.round((value / npkTotal) * 100);

  const alertCount = alerts.length;
  const isStable = alertCount === 0;

  return (
    <div className="min-h-[calc(100vh-140px)] space-y-6 rounded-3xl border border-slate-200 bg-white/95 p-6 shadow-[0_20px_60px_rgba(15,23,42,0.08)]" style={{ borderColor: withAlpha(palette.line1, 0.22), backgroundColor: panelTint }}>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div
            className="inline-flex items-center gap-2 rounded-full border px-3 py-1 text-xs font-semibold"
            style={{
              borderColor: withAlpha(palette.line1, 0.35),
              backgroundColor: withAlpha(palette.line1, 0.14),
              color: palette.line1,
            }}
          >
            <Sprout size={14} /> AgroSmart Analytics
          </div>
          <h3 className="mt-3 text-2xl font-semibold text-slate-900">
            Regional Crop Health Console
          </h3>
          <p className="mt-1 text-sm text-slate-600">
            Live sensor insights for {selectedRegion?.name || "your region"}{" "}
            with a modern presentation theme.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3 text-xs text-slate-600">
          <span className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white px-3 py-1 shadow-sm" style={{ borderColor: withAlpha(palette.line1, 0.2) }}>
            <span className="h-2 w-2 rounded-full" style={{ backgroundColor: palette.line1 }}></span>
            {chartModeLabel}
          </span>
          <span className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white px-3 py-1 shadow-sm" style={{ borderColor: withAlpha(palette.line1, 0.2) }}>
            Updated {latestUpdated}
          </span>
          {usingSimulatedData && (
            <span className="inline-flex items-center gap-2 rounded-full border px-3 py-1" style={{ borderColor: withAlpha(palette.line2, 0.3), backgroundColor: withAlpha(palette.line2, 0.14), color: palette.line2 }}>
              Preview data enabled
            </span>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
        <MetricTile
          title="Soil Moisture"
          value={formatNumber(latestReading?.moisture, 0)}
          unit="%"
          icon={Droplets}
          trend={trendValue("moisture")}
        />
        <MetricTile
          title="Temperature"
          value={formatNumber(latestReading?.temperature, 1)}
          unit="C"
          icon={Thermometer}
          trend={trendValue("temperature")}
        />
        <MetricTile
          title="Humidity"
          value={formatNumber(latestReading?.humidity, 0)}
          unit="%"
          icon={Wind}
          trend={trendValue("humidity")}
        />
        <MetricTile
          title="Soil pH"
          value={formatNumber(latestReading?.ph, 1)}
          unit="pH"
          icon={FlaskConical}
          trend={trendValue("ph")}
        />
        <MetricTile
          title="NPK Index"
          value={
            latestReading
              ? Math.round(
                  (latestReading.nitrogen +
                    latestReading.phosphorus +
                    latestReading.potassium) /
                    3,
                )
              : "--"
          }
          unit="score"
          icon={Activity}
          trend={trendValue("nitrogen")}
        />
        <MetricTile
          title="Alerts"
          value={alertCount}
          unit="issues"
          icon={AlertTriangle}
          trend={null}
        />
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
        <div className="xl:col-span-2">
          <ChartShell
            title="Multi-sensor trend line"
            subtitle="Moisture, temperature, and humidity over the latest 24 readings."
            heightClass="h-72"
          >
            <Line data={lineData} options={chartOptions} />
          </ChartShell>
        </div>
        <ChartShell
          title="NPK vs baseline"
          subtitle="Compare live nutrient levels with the regional soil profile."
          heightClass="h-72"
        >
          <Bar data={barData} options={chartOptions} />
        </ChartShell>
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
        <ChartShell
          title="Soil profile radar"
          subtitle="Nutrients, moisture, and pH alignment."
          heightClass="h-64"
        >
          <Radar data={radarData} options={radarOptions} />
        </ChartShell>
        <ChartShell
          title="NPK composition"
          subtitle="Relative nutrient distribution."
          heightClass="h-64"
        >
          <div className="flex h-full flex-col items-center justify-center gap-4">
            <div className="h-36 w-36">
              <Doughnut data={doughnutData} options={doughnutOptions} />
            </div>
            <div className="grid w-full grid-cols-3 gap-2 text-xs text-slate-600">
              <div className="flex items-center gap-2">
                <span className="h-2 w-2 rounded-full" style={{ backgroundColor: palette.line1 }}></span>
                Nitrogen {npkPercent(latestReading?.nitrogen || 0)}%
              </div>
              <div className="flex items-center gap-2">
                <span className="h-2 w-2 rounded-full" style={{ backgroundColor: palette.line2 }}></span>
                Phosphorus {npkPercent(latestReading?.phosphorus || 0)}%
              </div>
              <div className="flex items-center gap-2">
                <span className="h-2 w-2 rounded-full" style={{ backgroundColor: palette.line3 }}></span>
                Potassium {npkPercent(latestReading?.potassium || 0)}%
              </div>
            </div>
          </div>
        </ChartShell>
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
        <ChartShell
          title="Temperature flow"
          subtitle="24-reading temperature movement."
          heightClass="h-60"
        >
          <Line data={tempLineData} options={chartOptions} />
        </ChartShell>
        <ChartShell
          title="Moisture vs humidity"
          subtitle="Rolling average comparison."
          heightClass="h-60"
        >
          <Bar data={moistureHumidityBar} options={chartOptions} />
        </ChartShell>
        <ChartShell
          title="pH stability"
          subtitle="pH trend tracking."
          heightClass="h-60"
        >
          <Line data={phLineData} options={chartOptions} />
        </ChartShell>
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
        <ChartShell
          title="Rainfall proxy"
          subtitle="Derived from moisture lift and humidity."
          heightClass="h-60"
        >
          <Line data={rainfallProxyData} options={chartOptions} />
        </ChartShell>
        <ChartShell
          title="NPK history"
          subtitle="N, P, K time series."
          heightClass="h-60"
        >
          <Line data={npkHistoryData} options={chartOptions} />
        </ChartShell>
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
        <div className="xl:col-span-2">
          <div className="rounded-2xl border border-slate-200 bg-white/90 p-6 shadow-sm ring-1 ring-white/50" style={{ borderColor: withAlpha(palette.line1, 0.22) }}>
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide" style={{ color: withAlpha(palette.line1, 0.85) }}>
                  Decision support
                </p>
                <h3 className="mt-2 text-lg font-semibold text-slate-900">
                  Crop advisory ready
                </h3>
                <p className="mt-1 text-sm text-slate-600">
                  Review insights for {selectedRegion?.name || "your region"}{" "}
                  and activate irrigation or fertilization plans.
                </p>
              </div>
              <button
                onClick={() => onNavigate && onNavigate("recommendations")}
                className="inline-flex items-center gap-2 rounded-xl px-5 py-3 text-sm font-semibold text-white shadow-sm transition"
                style={{ backgroundColor: palette.line1 }}
              >
                View recommendations
              </button>
            </div>
            <div className="mt-6 flex flex-wrap items-center gap-3 text-xs text-slate-600">
              <span className="inline-flex items-center gap-2 rounded-full border px-3 py-1" style={{ borderColor: withAlpha(palette.line1, 0.22), backgroundColor: withAlpha(palette.line1, 0.1) }}>
                <Leaf size={14} style={{ color: palette.line1 }} />
                {latestReading?.soilType || "Soil profile loaded"}
              </span>
              <span className="inline-flex items-center gap-2 rounded-full border px-3 py-1" style={{ borderColor: withAlpha(palette.line2, 0.22), backgroundColor: withAlpha(palette.line2, 0.08) }}>
                {loading ? "Syncing data..." : "Latest readings available"}
              </span>
            </div>
          </div>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white/90 p-6 shadow-sm ring-1 ring-white/50" style={{ borderColor: withAlpha(palette.line1, 0.22) }}>
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-semibold text-slate-900">
                Alert overview
              </p>
              <p className="mt-1 text-xs text-slate-500">
                Current environmental conditions.
              </p>
            </div>
            <span
              className={`inline-flex items-center gap-2 rounded-full px-3 py-1 text-xs font-semibold ${
                isStable
                  ? ""
                  : "bg-amber-50 text-amber-700"
              }`}
              style={isStable ? { backgroundColor: withAlpha(palette.line1, 0.12), color: palette.line1 } : undefined}
            >
              {isStable ? (
                <ShieldCheck size={14} />
              ) : (
                <AlertTriangle size={14} />
              )}
              {isStable ? "Stable" : `${alertCount} alerts`}
            </span>
          </div>
          <div className="mt-4 space-y-3">
            {alerts.length === 0 ? (
              <div className="rounded-xl border border-dashed border-slate-200 p-4 text-sm text-slate-500">
                All monitored indicators are within target ranges.
              </div>
            ) : (
              alerts.slice(0, 3).map((alert, index) => (
                <div
                  key={index}
                  className="rounded-xl border border-slate-200 bg-slate-50 p-3"
                >
                  <p className="text-sm font-semibold text-slate-800">
                    {alert.title}
                  </p>
                  <p className="mt-1 text-xs text-slate-600">
                    {alert.detail}
                  </p>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;

"use client";

/**
 * From Uiverse.io by sahilxkhadka - https://uiverse.io/sahilxkhadka/rotten-sloth-50
 * MIT License, Copyright (c) sahilxkhadka (Sahil Khadka)
 */

import React, { useEffect, useId, useState } from "react";

interface CampusWeatherState {
  tempC: number | null;
  highC: number | null;
  lowC: number | null;
  condition: string;
  city: string;
}

const CITIES = [
  { name: "Lahore Campus, PK", lat: 31.5204, lon: 74.3587 },
  { name: "Karachi Hub, PK", lat: 24.8607, lon: 67.0011 },
  { name: "Islamabad Hub, PK", lat: 33.6844, lon: 73.0479 },
] as const;

function describeWmo(code: number): string {
  if (code === 0) return "Clear Sky";
  if (code <= 3) return "Partly Cloudy";
  if (code <= 48) return "Mist / Haze";
  if (code <= 67) return "Light Rain";
  if (code <= 82) return "Showers";
  return "Thunderstorm";
}

export function UiverseWeatherCard({ className = "" }: { className?: string }) {
  const gradId = useId().replace(/:/g, "");
  const [cityIdx, setCityIdx] = useState(0);
  const [weather, setWeather] = useState<CampusWeatherState>({
    tempC: null,
    highC: null,
    lowC: null,
    condition: "Syncing PKT...",
    city: CITIES[0].name,
  });

  useEffect(() => {
    let active = true;
    const target = CITIES[cityIdx] ?? CITIES[0];
    const url = `https://api.open-meteo.com/v1/forecast?latitude=${target.lat}&longitude=${target.lon}&current=temperature_2m,weather_code&daily=temperature_2m_max,temperature_2m_min&timezone=Asia%2FKarachi&forecast_days=1`;

    fetch(url)
      .then((r) => (r.ok ? r.json() : null))
      .then((json) => {
        if (!active || !json?.current) return;
        setWeather({
          tempC: Math.round(Number(json.current.temperature_2m)),
          highC: json.daily?.temperature_2m_max?.[0]
            ? Math.round(Number(json.daily.temperature_2m_max[0]))
            : null,
          lowC: json.daily?.temperature_2m_min?.[0]
            ? Math.round(Number(json.daily.temperature_2m_min[0]))
            : null,
          condition: describeWmo(Number(json.current.weather_code ?? 0)),
          city: target.name,
        });
      })
      .catch(() => {
        if (!active) return;
        setWeather({
          tempC: null,
          highC: null,
          lowC: null,
          condition: "PKT Live Campus",
          city: target.name,
        });
      });

    return () => {
      active = false;
    };
  }, [cityIdx]);

  return (
    <div
      onClick={() => setCityIdx((i) => (i + 1) % CITIES.length)}
      title="Click to cycle Lahore · Karachi · Islamabad campus weather"
      className={`relative flex h-[184px] w-full max-w-[342px] cursor-pointer select-none flex-col justify-between p-5 text-white transition-transform duration-200 hover:-translate-y-0.5 ${className}`}
    >
      <svg
        fill="none"
        viewBox="0 0 342 175"
        preserveAspectRatio="none"
        className="pointer-events-none absolute inset-0 h-full w-full drop-shadow-md"
        aria-hidden="true"
      >
        <path
          fill={`url(#${gradId})`}
          d="M0 66.4396C0 31.6455 0 14.2484 11.326 5.24044C22.6519 -3.76754 39.6026 0.147978 73.5041 7.97901L307.903 62.1238C324.259 65.9018 332.436 67.7909 337.218 73.8031C342 79.8154 342 88.2086 342 104.995V131C342 151.742 342 162.113 335.556 168.556C329.113 175 318.742 175 298 175H44C23.2582 175 12.8873 175 6.44365 168.556C0 162.113 0 151.742 0 131V66.4396Z"
        />
        <defs>
          <linearGradient
            gradientUnits="userSpaceOnUse"
            y2="128"
            x2="354.142"
            y1="128"
            x1="0"
            id={gradId}
          >
            <stop stopColor="var(--tt-accent, #0090D0)" />
            <stop stopColor="#106E4D" offset="1" />
          </linearGradient>
        </defs>
      </svg>

      <div className="pointer-events-none absolute right-2 -top-3 z-10">
        <svg
          viewBox="0 0 64 64"
          className="h-[108px] w-[108px]"
          aria-hidden="true"
        >
          <g fill="#75d6ff">
            <path d="M10.8 42.9c-.5 1.5-.1 3 1 3.4c1.1.4 2.4-.5 3-2c.6-1.8.7-4.1.2-6.9c-2.1 1.9-3.6 3.8-4.2 5.5" />
            <path d="M13.2 57.4c.6-1.8.7-4.1.2-6.9c-2.1 1.8-3.6 3.7-4.2 5.5c-.5 1.5-.1 3 1 3.4c1.1.4 2.5-.5 3-2" />
            <path d="M51.5 37.4c-2.1 1.8-3.6 3.7-4.2 5.5c-.5 1.5-.1 3 1 3.4c1.1.4 2.4-.5 3-2c.5-1.7.6-4.1.2-6.9" />
            <path d="M38.2 55.9c-.5 1.5-.1 3 1 3.4s2.4-.5 3-2c.6-1.8.7-4.1.2-6.9c-2 1.9-3.5 3.8-4.2 5.5" />
          </g>
          <path
            d="M24.5 31.9l-4.9 16.2h12.5L27.9 62l16.5-20.2H32.5l2.9-9.9z"
            fill="#ffce31"
          />
          <path
            fill="#ffffff"
            d="M18.2 32.5c-.8 0-1.6-.1-2.4-.4c-3.1-1-5.3-3.9-5.3-7.2c0-2.2 1-4.3 2.6-5.7c.4-.4.9-.7 1.4-1l.5-1.8c1.3-4.4 5.4-7.5 10-7.5c.5 0 .9 0 1.5.1c.4.1.8.1 1.2.3l.2-.4c1.9-3.3 5.4-5.4 9.2-5.4C43 3.5 47.7 8.2 47.7 14v1c.4.2.9.4 1.3.6c2.8 1.6 4.5 4.6 4.5 7.8c0 4.2-2.9 7.8-7 8.8c-.7.2-1.4.2-2 .2H18.2z"
          />
        </svg>
      </div>

      <p className="relative z-10 pt-2 text-[42px] font-bold leading-none tracking-tight">
        {weather.tempC !== null ? `${weather.tempC}°C` : "PKT"}
      </p>

      <div className="relative z-10 flex items-end justify-between text-xs">
        <div>
          <p className="text-white/75">
            {weather.highC !== null && weather.lowC !== null
              ? `H:${weather.highC}° L:${weather.lowC}° · Tap to switch`
              : "Tap to switch campus"}
          </p>
          <p className="mt-0.5 font-semibold text-white">{weather.city}</p>
        </div>
        <p className="font-medium text-white/90">{weather.condition}</p>
      </div>
    </div>
  );
}

export default UiverseWeatherCard;

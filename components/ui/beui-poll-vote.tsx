"use client";

// Poll Vote — beUI (https://beui.dev) by Saurabh (starc007). MIT License.
import {
  createContext,
  type ReactNode,
  useCallback,
  useContext,
  useMemo,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import {
  animate,
  motion,
  useMotionValue,
  useReducedMotion,
  useTransform,
} from "motion/react";
import { cn } from "@/lib/utils";

export const EASE_OUT = [0.16, 1, 0.3, 1] as const;
export const EASE_IN = [0.55, 0, 1, 0.45] as const;
export const EASE_IN_OUT = [0.77, 0, 0.175, 1] as const;
export const EASE_DRAWER = [0.32, 0.72, 0, 1] as const;
export const EASE_OUT_CSS = "cubic-bezier(0.16, 1, 0.3, 1)";

export const SPRING_PRESS = {
  type: "spring",
  stiffness: 500,
  damping: 30,
  mass: 0.6,
} as const;

export const SPRING_SWAP = {
  type: "spring",
  stiffness: 460,
  damping: 30,
  mass: 0.55,
} as const;

export const SPRING_PANEL = {
  type: "spring",
  stiffness: 420,
  damping: 40,
  mass: 0.5,
} as const;

export const SPRING_LAYOUT = {
  type: "spring",
  stiffness: 360,
  damping: 32,
  mass: 0.6,
} as const;

export const SPRING_MOUSE = {
  stiffness: 200,
  damping: 15,
  mass: 0.3,
} as const;

export const SPRING_GLIDE = {
  stiffness: 700,
  damping: 50,
  mass: 0.5,
} as const;

export const SPRING_MORPH = {
  type: "spring",
  duration: 0.5,
  bounce: 0.22,
} as const;

export type Messages = Record<string, string>;
export type LocaleMessages = Record<string, Partial<Messages>>;

type LocaleContextValue = {
  locale?: string;
  messages: LocaleMessages;
};

const NO_MESSAGES: LocaleMessages = {};
const LocaleContext = createContext<LocaleContextValue>({
  messages: NO_MESSAGES,
});

export function formatNumber(value: number, locale?: string) {
  return locale ? new Intl.NumberFormat(locale).format(value) : String(value);
}

export interface LocaleProviderProps {
  locale: string;
  messages?: LocaleMessages;
  children: ReactNode;
}

export function LocaleProvider({
  locale,
  messages = NO_MESSAGES,
  children,
}: LocaleProviderProps) {
  const value = useMemo(() => ({ locale, messages }), [locale, messages]);
  return (
    <LocaleContext.Provider value={value}>{children}</LocaleContext.Provider>
  );
}

export function useLocale(): { locale?: string } {
  return { locale: useContext(LocaleContext).locale };
}

export function useMessages<T extends Messages>(
  namespace: string,
  defaults: T,
  labels?: Partial<T>
) {
  const { locale, messages } = useContext(LocaleContext);
  const provided = messages[namespace];
  const labelsKey = labels ? JSON.stringify(labels) : "";
  const stableLabels = useMemo(
    () => (labelsKey ? (JSON.parse(labelsKey) as Partial<T>) : undefined),
    [labelsKey]
  );

  return useCallback(
    (key: keyof T & string, values?: Record<string, string | number>) => {
      const template =
        stableLabels?.[key] ?? provided?.[key] ?? defaults[key] ?? "";
      if (!values) return template;
      return template.replace(/\{(\w+)\}/g, (match, name: string) => {
        const value = values[name];
        if (value === undefined) return match;
        return typeof value === "number" ? formatNumber(value, locale) : value;
      });
    },
    [defaults, stableLabels, locale, provided]
  );
}

type AudioContextCtor = typeof AudioContext;

let context: AudioContext | null = null;
let master: GainNode | null = null;
let users = 0;

export interface SoundSettingsEntry {
  depth: number;
  enabled: boolean;
  volume: number;
}

const providers = new Set<SoundSettingsEntry>();
let allowed = true;
let volume = 1;

function applySettings() {
  let chosen: SoundSettingsEntry | undefined;
  for (const entry of providers) {
    if (!chosen || entry.depth >= chosen.depth) chosen = entry;
  }
  allowed = chosen?.enabled ?? true;
  volume = Math.min(1, Math.max(0, chosen?.volume ?? 1));
  if (master) master.gain.value = volume;
}

export function registerSoundSettings(entry: SoundSettingsEntry) {
  providers.add(entry);
  applySettings();
  return {
    update: applySettings,
    release() {
      providers.delete(entry);
      applySettings();
    },
  };
}

export function retainAudioContext() {
  users++;
  let released = false;
  return () => {
    if (released) return;
    released = true;
    users--;
    if (users === 0 && context) {
      void context.close();
      context = null;
      master = null;
    }
  };
}

export function getAudioContext(): AudioContext | null {
  if (!allowed || volume <= 0) return null;
  if (!context) {
    if (typeof window === "undefined") return null;
    const Ctor =
      window.AudioContext ??
      (window as unknown as { webkitAudioContext?: AudioContextCtor })
        .webkitAudioContext;
    if (!Ctor) return null;
    context = new Ctor();
  }
  if (context.state === "suspended") {
    void context.resume().catch(() => undefined);
  }
  return context;
}

export function audioOutput(ctx: AudioContext): AudioNode {
  if (master?.context !== ctx) {
    master = ctx.createGain();
    master.gain.value = volume;
    master.connect(ctx.destination);
  }
  return master;
}

const gains = new WeakMap<BaseAudioContext, Map<string, GainNode>>();

export function playerGain(
  ctx: AudioContext,
  key: string,
  level: number
): GainNode {
  let byKey = gains.get(ctx);
  if (!byKey) {
    byKey = new Map();
    gains.set(ctx, byKey);
  }
  let gain = byKey.get(key);
  if (!gain) {
    gain = ctx.createGain();
    gain.gain.value = level;
    gain.connect(audioOutput(ctx));
    byKey.set(key, gain);
  }
  return gain;
}

export interface PlayOptions {
  volume?: number;
  pitch?: number;
}

export interface SoundTarget {
  context: BaseAudioContext;
  destination: AudioNode;
  when: number;
  volume: number;
  pitch: number;
}

export interface ToneSpec {
  type?: OscillatorType;
  freq: number;
  to?: number;
  glide?: number;
  bend?: number;
  at?: number;
  attack?: number;
  decay: number;
  gain: number;
}

export interface NoiseSpec {
  filter?: BiquadFilterType;
  freq: number;
  to?: number;
  q?: number;
  at?: number;
  attack?: number;
  decay: number;
  gain: number;
}

export interface ClickSpec {
  freq: number;
  q?: number;
  at?: number;
  decay?: number;
  gain: number;
}

export interface Material {
  partials: readonly (readonly [ratio: number, level: number])[];
  damping: number;
}

export const MATERIALS = {
  wood: {
    partials: [
      [1, 1],
      [2.76, 0.3],
      [5.4, 0.08],
    ],
    damping: 1.3,
  },
  plastic: {
    partials: [
      [1, 1],
      [2.43, 0.4],
      [4.86, 0.14],
    ],
    damping: 0.9,
  },
  glass: {
    partials: [
      [1, 1],
      [2.32, 0.42],
      [4.25, 0.2],
      [6.63, 0.08],
    ],
    damping: 0.55,
  },
  metal: {
    partials: [
      [1, 1],
      [2.76, 0.5],
      [5.4, 0.26],
      [8.93, 0.1],
    ],
    damping: 0.4,
  },
  mallet: {
    partials: [
      [1, 1],
      [3.99, 0.2],
      [9.14, 0.05],
    ],
    damping: 0.8,
  },
  bell: {
    partials: [
      [1, 1],
      [2.0, 0.34],
      [2.76, 0.2],
      [5.4, 0.07],
    ],
    damping: 0.5,
  },
} satisfies Record<string, Material>;

export interface StrikeSpec {
  freq: number;
  material?: keyof typeof MATERIALS | Material;
  bend?: number;
  at?: number;
  decay: number;
  gain: number;
}

export interface Voice {
  tone(spec: ToneSpec): void;
  noise(spec: NoiseSpec): void;
  click(spec: ClickSpec): void;
  strike(spec: StrikeSpec): void;
}

export interface Sound {
  name: string;
  duration: number;
  play(options?: PlayOptions): void;
  render(target: SoundTarget): void;
}

export interface SoundRecipe {
  name: string;
  duration: number;
  vary?: number;
  room?: number;
  build: (voice: Voice) => void;
}

const MASTER_GAIN = 0.16;
const SILENT = 0.0001;
const SETTLE = 0.015;

const noiseBuffers = new WeakMap<BaseAudioContext, AudioBuffer>();

export function noiseBuffer(context: BaseAudioContext) {
  let buffer = noiseBuffers.get(context);
  if (!buffer) {
    buffer = context.createBuffer(1, context.sampleRate, context.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    noiseBuffers.set(context, buffer);
  }
  return buffer;
}

const ROOM_LENGTH = 0.3;
const ROOM_GAIN = 6;
const roomBuffers = new WeakMap<BaseAudioContext, AudioBuffer>();

function roomBuffer(context: BaseAudioContext) {
  let buffer = roomBuffers.get(context);
  if (!buffer) {
    const rate = context.sampleRate;
    const length = Math.ceil(ROOM_LENGTH * rate);
    buffer = context.createBuffer(2, length, rate);
    for (let channel = 0; channel < 2; channel++) {
      const data = buffer.getChannelData(channel);
      let smooth = 0;
      for (let i = Math.floor(0.004 * rate); i < length; i++) {
        const t = i / rate;
        const brightness = 0.7 * Math.exp(-t / 0.08) + 0.08;
        smooth += brightness * (Math.random() * 2 - 1 - smooth);
        data[i] = smooth * Math.exp(-t / 0.043);
      }
      for (let r = 0; r < 8; r++) {
        const at = Math.floor((0.005 + Math.random() * 0.022) * rate);
        data[at] = (data[at] ?? 0) + (Math.random() < 0.5 ? -1 : 1) * (0.5 - r * 0.05);
      }
    }
    roomBuffers.set(context, buffer);
  }
  return buffer;
}

const rooms = new WeakMap<AudioNode, ConvolverNode>();

function roomFor(context: BaseAudioContext, destination: AudioNode) {
  let room = rooms.get(destination);
  if (!room) {
    room = context.createConvolver();
    room.buffer = roomBuffer(context);
    room.connect(destination);
    rooms.set(destination, room);
  }
  return room;
}

function envelope(
  param: AudioParam,
  start: number,
  attack: number,
  decay: number,
  peak: number
) {
  param.setValueAtTime(0, start);
  param.linearRampToValueAtTime(Math.max(peak, SILENT), start + attack);
  param.exponentialRampToValueAtTime(SILENT, start + attack + decay);
}

function voiceFor(target: SoundTarget, output: AudioNode): Voice {
  const { context, when, pitch } = target;
  const ceiling = Math.min(12000, context.sampleRate * 0.45);

  const tone: Voice["tone"] = ({
    type = "sine",
    freq,
    to,
    glide,
    bend,
    at = 0,
    attack = 0.002,
    decay,
    gain,
  }) => {
    const start = when + at;
    const osc = context.createOscillator();
    const amp = context.createGain();
    osc.type = type;
    const base = freq * pitch;
    osc.frequency.setValueAtTime(base * (bend ?? 1), start);
    if (bend !== undefined) {
      osc.frequency.exponentialRampToValueAtTime(base, start + SETTLE);
    }
    if (to !== undefined) {
      osc.frequency.exponentialRampToValueAtTime(
        to * pitch,
        start + Math.max(glide ?? attack + decay, SETTLE)
      );
    }
    envelope(amp.gain, start, attack, decay, gain);
    osc.connect(amp).connect(output);
    osc.start(start);
    osc.stop(start + attack + decay + 0.02);
  };

  const noise: Voice["noise"] = ({
    filter = "bandpass",
    freq,
    to,
    q = 1,
    at = 0,
    attack = 0.002,
    decay,
    gain,
  }) => {
    const start = when + at;
    const source = context.createBufferSource();
    const shape = context.createBiquadFilter();
    const amp = context.createGain();
    source.buffer = noiseBuffer(context);
    shape.type = filter;
    shape.Q.value = q;
    shape.frequency.setValueAtTime(freq * pitch, start);
    if (to !== undefined) {
      shape.frequency.exponentialRampToValueAtTime(
        to * pitch,
        start + attack + decay
      );
    }
    envelope(amp.gain, start, attack, decay, gain);
    source.connect(shape).connect(amp).connect(output);
    source.start(start, Math.random() * 0.5);
    source.stop(start + attack + decay + 0.02);
  };

  return {
    tone,
    noise,
    click({ freq, q = 2, at = 0, decay = 0.005, gain }) {
      noise({
        freq: freq * (0.94 + Math.random() * 0.12),
        q,
        at,
        attack: 0.0005,
        decay,
        gain,
      });
    },
    strike({ freq, material = "plastic", bend = 1.01, at = 0, decay, gain }) {
      const { partials, damping } =
        typeof material === "string" ? MATERIALS[material] : material;
      for (const [ratio, level] of partials) {
        if (freq * ratio * pitch * bend > ceiling) continue;
        tone({
          freq: freq * ratio * (1 + (Math.random() * 2 - 1) * 0.003),
          bend,
          at,
          attack: 0.001,
          decay: decay / ratio ** damping,
          gain: gain * level,
        });
      }
    },
  };
}

export function defineSound({
  name,
  duration,
  vary = 0,
  room = 0.12,
  build,
}: SoundRecipe): Sound {
  const render = (target: SoundTarget) => {
    const { context, destination } = target;
    const output = context.createGain();
    output.gain.value = MASTER_GAIN * target.volume;
    output.connect(destination);
    if (room > 0) {
      const send = context.createGain();
      send.gain.value = room * ROOM_GAIN;
      output.connect(send).connect(roomFor(context, destination));
    }
    build(voiceFor(target, output));
  };

  return {
    name,
    duration,
    render,
    play({ volume = 1, pitch = 1 } = {}) {
      const ctx = getAudioContext();
      if (!ctx || volume <= 0) return;
      const spread = vary ? 1 + (Math.random() * 2 - 1) * vary : 1;
      render({
        context: ctx,
        destination: audioOutput(ctx),
        when: ctx.currentTime + 0.005,
        volume,
        pitch: pitch * spread,
      });
    },
  };
}

export interface SoundSettings {
  enabled: boolean;
  volume: number;
}

const SoundContext = createContext<SoundSettings & { depth: number }>({
  enabled: true,
  volume: 1,
  depth: 0,
});

export function SoundProvider({
  enabled = true,
  volume = 1,
  children,
}: Partial<SoundSettings> & { children: ReactNode }) {
  const depth = useContext(SoundContext).depth + 1;
  const value = useMemo(
    () => ({ enabled, volume, depth }),
    [enabled, volume, depth]
  );

  const entry = useRef<SoundSettingsEntry>({ depth, enabled, volume });
  const registration = useRef<ReturnType<typeof registerSoundSettings> | null>(
    null
  );
  useEffect(() => {
    registration.current = registerSoundSettings(entry.current);
    return () => {
      registration.current?.release();
      registration.current = null;
    };
  }, []);
  useEffect(() => {
    Object.assign(entry.current, { depth, enabled, volume });
    registration.current?.update();
  }, [depth, enabled, volume]);

  return (
    <SoundContext.Provider value={value}>{children}</SoundContext.Provider>
  );
}

export function useSoundSettings(): SoundSettings {
  return useContext(SoundContext);
}

export interface UseSoundOptions {
  enabled?: boolean;
  volume?: number;
}

export function useSound(
  sound: Sound,
  { enabled = true, volume = 1 }: UseSoundOptions = {}
) {
  const settings = useSoundSettings();
  const on = enabled && settings.enabled && settings.volume > 0 && volume > 0;
  const latest = useRef({ on, volume, sound });
  useLayoutEffect(() => {
    latest.current = { on, volume, sound };
  });

  useEffect(() => {
    if (!on) return;
    return retainAudioContext();
  }, [on]);

  return useCallback((options?: PlayOptions) => {
    const current = latest.current;
    if (!current.on) return;
    current.sound.play({
      ...options,
      volume: (options?.volume ?? 1) * current.volume,
    });
  }, []);
}

export const selectSound = defineSound({
  name: "Select",
  duration: 0.05,
  room: 0.08,
  build: (v) => {
    v.click({ freq: 4500, q: 2.5, decay: 0.003, gain: 0.45 });
    v.strike({ freq: 1700, material: "metal", decay: 0.028, gain: 0.3 });
    v.strike({
      freq: 520,
      material: "wood",
      bend: 1.15,
      decay: 0.012,
      gain: 0.25,
    });
  },
});

export const pollVoteMessages = {
  poll: "Poll",
  percent: "{label}, {percent}%",
  voted: "You voted for {label}",
  votes: "{count} votes",
};

export type PollVoteMessages = typeof pollVoteMessages;

export type PollOption = {
  id: string;
  label: string;
  votes: number;
};

export interface PollVoteProps {
  options: PollOption[];
  value?: string | null;
  defaultValue?: string | null;
  onValueChange?: (value: string | null) => void;
  labels?: Partial<PollVoteMessages>;
  sound?: boolean;
  className?: string;
}

const STAGGER = 0.06;
const COUNT = { duration: 0.7, ease: EASE_OUT } as const;
const DRAW = { duration: 0.26, ease: EASE_OUT, delay: 0.08 } as const;
const FADE = { duration: 0.2, ease: EASE_OUT } as const;
const DRAIN = { duration: 0.22, ease: EASE_IN } as const;

function Count({
  value,
  delay,
  reduce,
  format,
}: {
  value: number;
  delay: number;
  reduce: boolean;
  format: (value: number) => string;
}) {
  const shown = useMotionValue(value);
  const text = useTransform(shown, (current) => format(Math.round(current)));
  useEffect(() => {
    const controls = animate(
      shown,
      value,
      reduce ? { duration: 0 } : { ...COUNT, delay }
    );
    return () => controls.stop();
  }, [value, delay, reduce, shown]);
  return <motion.span className="tabular-nums">{text}</motion.span>;
}

function Mark({ on, reduce }: { on: boolean; reduce: boolean }) {
  return (
    <span
      className={cn(
        "relative grid size-4 shrink-0 place-items-center rounded-full border transition-colors duration-200",
        on ? "border-[#0090D0]" : "border-slate-400/60"
      )}
    >
      <motion.span
        className="absolute -inset-px rounded-full bg-[#0090D0]"
        initial={false}
        animate={{ scale: on || reduce ? 1 : 0, opacity: on ? 1 : 0 }}
        transition={
          on
            ? { scale: SPRING_PRESS, opacity: FADE }
            : { duration: 0.14, ease: EASE_IN }
        }
      />
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth={3.5}
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
        className="relative size-2.5 text-white"
      >
        <motion.path
          d="M5 12.5l4.5 4.5L19 7.5"
          initial={false}
          animate={{ pathLength: on ? 1 : 0, opacity: on ? 1 : 0 }}
          transition={reduce ? { duration: 0 } : on ? DRAW : { duration: 0.1 }}
        />
      </svg>
    </span>
  );
}

export function PollVote({
  options,
  value: valueProp,
  defaultValue = null,
  onValueChange,
  labels,
  sound = false,
  className,
}: PollVoteProps) {
  const t = useMessages("PollVote", pollVoteMessages, labels);
  const reduce = Boolean(useReducedMotion());
  const [internal, setInternal] = useState<string | null>(defaultValue);
  const value = valueProp === undefined ? internal : valueProp;
  const voted = value !== null;
  const play = useSound(selectSound, { enabled: sound });

  const [last, setLast] = useState(value);
  const [from, setFrom] = useState<string | null>(value);
  if (last !== value) {
    setFrom(last);
    setLast(value);
  }
  const moved = from !== null && voted;

  const base = options.reduce((sum, option) => sum + option.votes, 0);
  const total = base + (voted ? 1 : 0);
  const share = (option: PollOption) =>
    total === 0
      ? 0
      : ((option.votes + (option.id === value ? 1 : 0)) / total) * 100;
  const chosen = options.find((option) => option.id === value);
  const chosenIndex = options.findIndex((option) => option.id === value);

  return (
    <fieldset
      aria-label={t("poll")}
      className={cn("flex w-full min-w-0 flex-col gap-2", className)}
    >
      {options.map((option, index) => {
        const mine = option.id === value;
        const percent = voted ? share(option) : 0;
        const order = mine ? 0 : index < chosenIndex ? index + 1 : index;
        const delay = reduce || moved || !voted ? 0 : order * STAGGER;
        return (
          <motion.button
            key={option.id}
            type="button"
            aria-pressed={mine}
            aria-label={
              voted
                ? t("percent", {
                    label: option.label,
                    percent: Math.round(percent),
                  })
                : option.label
            }
            whileTap={reduce || mine ? undefined : { scale: 0.98 }}
            transition={SPRING_PRESS}
            onClick={() => {
              if (mine) return;
              play();
              if (valueProp === undefined) setInternal(option.id);
              onValueChange?.(option.id);
            }}
            className={cn(
              "relative isolate flex h-11 items-center justify-between gap-3 overflow-hidden rounded-full border px-3.5 text-left text-sm transition-colors duration-200 cursor-pointer",
              "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0090D0]/50",
              mine
                ? "border-[#0090D0]/45 font-medium text-[#0B0F14]"
                : "border-slate-200 text-[#0B0F14]",
              !voted && "hover:bg-slate-100/70"
            )}
          >
            <motion.span
              aria-hidden="true"
              className={cn(
                "absolute inset-0 -z-10 origin-left transition-colors duration-200",
                mine ? "bg-[#0090D0]/15" : "bg-slate-100"
              )}
              initial={false}
              animate={{ scaleX: percent / 100 }}
              transition={
                reduce
                  ? { duration: 0 }
                  : voted
                    ? { ...SPRING_LAYOUT, delay }
                    : DRAIN
              }
            />
            <span className="flex min-w-0 items-center gap-2.5">
              <Mark on={mine} reduce={reduce} />
              <span className="truncate">{option.label}</span>
            </span>
            <motion.span
              aria-hidden="true"
              className={cn(
                "shrink-0 text-xs font-semibold",
                mine ? "text-[#0090D0]" : "text-slate-500"
              )}
              initial={false}
              animate={{ opacity: voted ? 1 : 0, x: voted || reduce ? 0 : 6 }}
              transition={
                voted
                  ? { ...FADE, delay }
                  : { duration: 0.14, ease: EASE_IN }
              }
            >
              <Count
                value={percent}
                delay={delay}
                reduce={reduce}
                format={(current) => `${current}%`}
              />
            </motion.span>
          </motion.button>
        );
      })}
      <span className="px-1 text-xs text-slate-500">
        <Count
          value={total}
          delay={0}
          reduce={reduce}
          format={(count) => t("votes", { count })}
        />
      </span>
      <span aria-live="polite" className="sr-only">
        {chosen ? t("voted", { label: chosen.label }) : ""}
      </span>
    </fieldset>
  );
}

export default PollVote;

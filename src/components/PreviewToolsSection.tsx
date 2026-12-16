import React, {
  Suspense,
  lazy,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  ArrowDown,
  ChevronLeft,
  ChevronRight,
  Compass,
  Plus,
  Trash2,
} from 'lucide-react';
import { CONFIG } from '../config';
import { WaitlistButton } from './WaitlistButton';

// Lista de compras digital V7. Módulo nativo de la plataforma. Se carga cuando la sección se muestra, para no sumar su
// catálogo (71 preparaciones y sus datos nutricionales) al paquete principal de la página.
const ListaComprasV7 = lazy(
  () => import('../features/lista-compras-v7/ListaComprasV7')
);

type ActiveTool = 'compras' | 'sintomas';
type TourState = null | 1 | 2 | 3 | 'done';

interface PreviewToolsSectionProps {
  userScopeId?: string;
  embeddedMode?: boolean;
}

type IntensityLevel = 1 | 2 | 3 | 4 | 5;

interface SymptomEntry {
  id: string;
  date: string;
  time: string;
  ate: string;
  symptom: string;
  intensity: IntensityLevel | null;
  note: string;
  createdAt: number;
}

const INTENSITY_SCALE: {
  level: IntensityLevel;
  label: string;
  bg: string;
  text: string;
  border: string;
}[] = [
  {
    level: 1,
    label: 'Apenas',
    bg: '#E6E8C8',
    text: '#1A2B26',
    border: '#5F6B31',
  },
  {
    level: 2,
    label: 'Leve',
    bg: '#FBE9C0',
    text: '#1A2B26',
    border: '#9A6F26',
  },
  {
    level: 3,
    label: 'Moderada',
    bg: '#F1B85F',
    text: '#1A2B26',
    border: '#7A4E0B',
  },
  {
    level: 4,
    label: 'Fuerte',
    bg: '#E8742A',
    text: '#1A2B26',
    border: '#7A3306',
  },
  {
    level: 5,
    label: 'Intensa',
    bg: '#932741',
    text: '#FFFFFF',
    border: '#4F1020',
  },
];

const WEEKDAY_SHORT = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'];

function getStorageKeys(scopeId?: string) {
  const safeScope = (scopeId || 'anon').replace(/[^a-zA-Z0-9_-]/g, '_');
  return {
    SYMPTOMS: `mm-${safeScope}-registro-sintomas`,
  };
}

function getTodayLocalIso(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function parseIsoDateLocal(iso: string): Date | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]) - 1;
  const day = Number(match[3]);
  const dt = new Date(year, month, day);
  if (
    dt.getFullYear() !== year ||
    dt.getMonth() !== month ||
    dt.getDate() !== day
  ) {
    return null;
  }
  return dt;
}

function formatDateToIso(dt: Date): string {
  const y = dt.getFullYear();
  const m = String(dt.getMonth() + 1).padStart(2, '0');
  const d = String(dt.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function formatIsoShortAr(iso: string): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  if (!match) return iso;
  return `${match[3]}/${match[2]}`;
}

function getMondayOfWeekIso(referenceIso: string): string {
  const dt = parseIsoDateLocal(referenceIso) || new Date();
  const day = dt.getDay(); // 0=Dom..6=Sab
  const diffToMonday = day === 0 ? -6 : 1 - day;
  const monday = new Date(dt.getFullYear(), dt.getMonth(), dt.getDate() + diffToMonday);
  return formatDateToIso(monday);
}

function addDaysIso(iso: string, days: number): string {
  const dt = parseIsoDateLocal(iso) || new Date();
  const shifted = new Date(dt.getFullYear(), dt.getMonth(), dt.getDate() + days);
  return formatDateToIso(shifted);
}

function normalizeFoodText(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\s+/g, ' ');
}

function safeLoadRaw(key: string): { raw: string | null; error: boolean } {
  try {
    return { raw: window.localStorage.getItem(key), error: false };
  } catch {
    return { raw: null, error: true };
  }
}

function safeSaveToStorage<T>(key: string, value: T): boolean {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

function safeRemoveFromStorage(key: string): boolean {
  try {
    window.localStorage.removeItem(key);
    return true;
  } catch {
    return false;
  }
}

function loadSymptomEntries(key: string): {
  data: SymptomEntry[];
  error: boolean;
} {
  const { raw, error } = safeLoadRaw(key);
  if (error || !raw) {
    return { data: [], error };
  }
  try {
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) {
      return { data: [], error: false };
    }
    const valid: SymptomEntry[] = parsed
      .filter((item): item is Record<string, unknown> => Boolean(item) && typeof item === 'object')
      .map((item, idx) => {
        const symptomText =
          typeof item.symptom === 'string' ? item.symptom : '';
        const rawLevel = Number(item.intensity);
        const validIntensity: IntensityLevel | null =
          symptomText.trim().length > 0 &&
          (rawLevel === 1 ||
            rawLevel === 2 ||
            rawLevel === 3 ||
            rawLevel === 4 ||
            rawLevel === 5)
            ? rawLevel
            : null;
        return {
          id:
            typeof item.id === 'string' && item.id
              ? item.id
              : `legacy-${idx}`,
          date: typeof item.date === 'string' ? item.date : '',
          time: typeof item.time === 'string' ? item.time : '',
          ate: typeof item.ate === 'string' ? item.ate : '',
          symptom: symptomText,
          intensity: validIntensity,
          note: typeof item.note === 'string' ? item.note : '',
          createdAt:
            typeof item.createdAt === 'number' ? item.createdAt : idx,
        };
      });
    return { data: valid, error: false };
  } catch {
    return { data: [], error: false };
  }
}

interface TourBalloonProps {
  step: 1 | 2 | 3;
  title: string;
  body: string;
  onPrev: () => void;
  onNext: () => void;
  onExit: () => void;
}

const TourBalloon: React.FC<TourBalloonProps> = ({
  step,
  title,
  body,
  onPrev,
  onNext,
  onExit,
}) => {
  return (
    <div
      role="dialog"
      aria-label={`Recorrido guiado, paso ${step} de 3: ${title}`}
      className="panel-slide relative z-20 mt-3 rounded-xl border-2 border-[#932741] bg-[#FBE9C0] p-4 text-[#1A2B26] shadow-md sm:p-5"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-[17px] font-bold text-[#932741]">
          Paso {step} de 3 · {title}
        </p>

        <div
          className="flex items-center gap-2"
          aria-label={`Progreso del recorrido: paso ${step} de 3`}
        >
          {[1, 2, 3].map((dot) => (
            <span
              key={dot}
              className={`block h-3 w-3 rounded-full ${
                dot === step
                  ? 'bg-[#932741] ring-2 ring-[#F8F4E4]'
                  : dot < step
                  ? 'bg-[#1F4036]'
                  : 'border border-[#1F4036]/50 bg-[#F8F4E4]'
              }`}
            />
          ))}
        </div>
      </div>

      <p className="mt-2 text-[17px] leading-[1.6] text-[#1A2B26]">{body}</p>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={step === 1}
            onClick={onPrev}
            className="min-h-[48px] rounded-lg border border-[#1F4036]/35 bg-[#F8F4E4] px-4 py-2 text-[17px] font-bold text-[#1F4036] transition-colors hover:bg-[#E6E8C8] disabled:cursor-not-allowed disabled:opacity-50"
          >
            Anterior
          </button>

          <button
            type="button"
            onClick={onNext}
            className="min-h-[48px] rounded-lg bg-[#1F4036] px-4 py-2 text-[17px] font-bold text-[#F8F4E4] transition-colors hover:bg-[#1A2B26]"
          >
            {step === 3 ? 'Finalizar' : 'Siguiente'}
          </button>
        </div>

        <button
          type="button"
          onClick={onExit}
          className="min-h-[48px] rounded-lg border border-[#1F4036]/35 bg-[#F8F4E4] px-4 py-2 text-[17px] font-bold text-[#932741] transition-colors hover:bg-[#E6E8C8]"
        >
          Salir
        </button>
      </div>
    </div>
  );
};
export const PreviewToolsSection: React.FC<PreviewToolsSectionProps> = ({
  userScopeId,
  embeddedMode = false,
}) => {
  const storageKeys = getStorageKeys(userScopeId);
  const [activeTool, setActiveTool] = useState<ActiveTool>('compras');
  const [tourState, setTourState] = useState<TourState>(null);

  const tabsRef = useRef<HTMLDivElement | null>(null);
  const shoppingStep1Ref = useRef<HTMLDivElement | null>(null);
  const firstFieldSymptomRef = useRef<HTMLInputElement | null>(null);
  const savedStatusRef = useRef<HTMLDivElement | null>(null);
  const waitlistRef = useRef<HTMLDivElement | null>(null);

  // Estado Herramienta 2: Registro de síntomas con escala visual
  const [entryDate, setEntryDate] = useState<string>(() => getTodayLocalIso());
  const [entryTime, setEntryTime] = useState('');
  const [entryAte, setEntryAte] = useState('');
  const [entrySymptom, setEntrySymptom] = useState('');
  const [entryIntensity, setEntryIntensity] = useState<IntensityLevel | null>(
    null
  );
  const [entryNote, setEntryNote] = useState('');
  const [symptomFormError, setSymptomFormError] = useState('');
  const [symptomEntries, setSymptomEntries] = useState<SymptomEntry[]>(
    () => loadSymptomEntries(storageKeys.SYMPTOMS).data
  );
  const [weekStartIso, setWeekStartIso] = useState<string>(() =>
    getMondayOfWeekIso(getTodayLocalIso())
  );
  const [confirmClearSymptoms, setConfirmClearSymptoms] = useState(false);

  // Estado de guardado local / error de almacenamiento
  const [storageError, setStorageError] = useState<boolean>(
    () => loadSymptomEntries(storageKeys.SYMPTOMS).error
  );
  const [savedNoticeCount, setSavedNoticeCount] = useState(0);

  // Recargar datos locales al cambiar de cuenta en el mismo dispositivo
  useEffect(() => {
    const nextKeys = getStorageKeys(userScopeId);
    const loadedSymptoms = loadSymptomEntries(nextKeys.SYMPTOMS);
    setSymptomEntries(loadedSymptoms.data);
    setStorageError(loadedSymptoms.error);
    setConfirmClearSymptoms(false);
  }, [userScopeId]);

  useEffect(() => {
    if (savedNoticeCount === 0) return;
    const timer = window.setTimeout(() => {
      setSavedNoticeCount(0);
    }, 2400);
    return () => window.clearTimeout(timer);
  }, [savedNoticeCount]);

  // Cerrar recorrido guiado con Escape
  useEffect(() => {
    if (tourState !== 1 && tourState !== 2 && tourState !== 3) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setTourState(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [tourState]);

  // Desplazamiento del recorrido guiado respetando prefers-reduced-motion
  useEffect(() => {
    if (!tourState) return;
    const reducedMotion = window.matchMedia(
      '(prefers-reduced-motion: reduce)'
    ).matches;
    const scrollBehavior: ScrollBehavior = reducedMotion ? 'auto' : 'smooth';

    if (tourState === 1 && tabsRef.current) {
      tabsRef.current.scrollIntoView({
        behavior: scrollBehavior,
        block: 'center',
      });
    } else if (tourState === 2) {
      if (activeTool === 'compras') {
        window.requestAnimationFrame(() => {
          shoppingStep1Ref.current?.scrollIntoView({
            behavior: scrollBehavior,
            block: 'center',
          });
        });
      } else {
        firstFieldSymptomRef.current?.scrollIntoView({
          behavior: scrollBehavior,
          block: 'center',
        });
      }
    } else if (tourState === 3 && savedStatusRef.current) {
      savedStatusRef.current.scrollIntoView({
        behavior: scrollBehavior,
        block: 'center',
      });
    } else if (tourState === 'done' && waitlistRef.current) {
      waitlistRef.current.scrollIntoView({
        behavior: scrollBehavior,
        block: 'center',
      });
    }
  }, [tourState, activeTool]);

  // Desde el módulo de la lista de compras, vuelve a las pestañas de herramientas.
  const handleVolverHerramientas = () => {
    const reducedMotion =
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    tabsRef.current?.scrollIntoView?.({
      behavior: reducedMotion ? 'auto' : 'smooth',
      block: 'center',
    });
    document.getElementById('tab-compras')?.focus({ preventScroll: true });
  };

  const persistSymptoms = (next: SymptomEntry[]) => {
    setSymptomEntries(next);
    const ok = safeSaveToStorage(storageKeys.SYMPTOMS, next);
    if (!ok) {
      setStorageError(true);
    } else {
      setStorageError(false);
      setSavedNoticeCount((c) => c + 1);
    }
  };

  // Lógica Herramienta 2: Registro de síntomas
  const handleSymptomInputChange = (val: string) => {
    setEntrySymptom(val);
    setSymptomFormError('');
    if (!val.trim()) {
      setEntryIntensity(null);
    }
  };

  const handleAddSymptom = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanedSymptom = entrySymptom.trim();
    const cleanedAte = entryAte.trim();
    const cleanedNote = entryNote.trim();

    if (
      !cleanedAte &&
      !cleanedSymptom &&
      !cleanedNote &&
      !entryTime.trim()
    ) {
      setSymptomFormError(
        'Completá al menos qué comiste, un síntoma o una nota antes de guardar.'
      );
      return;
    }

    if (cleanedSymptom.length > 0 && entryIntensity === null) {
      setSymptomFormError(
        'Elegí la intensidad del 1 al 5 para el síntoma que anotaste.'
      );
      return;
    }

    setSymptomFormError('');
    const effectiveDate = entryDate || getTodayLocalIso();
    const nextEntry: SymptomEntry = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      date: effectiveDate,
      time: entryTime,
      ate: cleanedAte,
      symptom: cleanedSymptom,
      intensity: cleanedSymptom.length > 0 ? entryIntensity : null,
      note: cleanedNote,
      createdAt: Date.now(),
    };

    const next = [nextEntry, ...symptomEntries];
    persistSymptoms(next);
    setWeekStartIso(getMondayOfWeekIso(effectiveDate));
    setEntryDate(getTodayLocalIso());
    setEntryTime('');
    setEntryAte('');
    setEntrySymptom('');
    setEntryIntensity(null);
    setEntryNote('');
    setConfirmClearSymptoms(false);

    if (tourState === 2) {
      setTourState(3);
    }
  };

  const handleDeleteSymptomEntry = (id: string) => {
    const next = symptomEntries.filter((e) => e.id !== id);
    persistSymptoms(next);
  };

  const confirmAndClearSymptoms = () => {
    setSymptomEntries([]);
    setEntryDate(getTodayLocalIso());
    setEntryTime('');
    setEntryAte('');
    setEntrySymptom('');
    setEntryIntensity(null);
    setEntryNote('');
    setSymptomFormError('');
    setConfirmClearSymptoms(false);
    const ok = safeRemoveFromStorage(storageKeys.SYMPTOMS);
    if (!ok) {
      setStorageError(true);
    } else {
      setStorageError(false);
      setSavedNoticeCount((c) => c + 1);
    }
  };

  // Registros ordenados del más reciente al más antiguo
  const sortedSymptomEntries = useMemo(() => {
    return [...symptomEntries].sort((a, b) => {
      const dateCmp = (b.date || '').localeCompare(a.date || '');
      if (dateCmp !== 0) return dateCmp;
      const timeCmp = (b.time || '').localeCompare(a.time || '');
      if (timeCmp !== 0) return timeCmp;
      return (b.createdAt || 0) - (a.createdAt || 0);
    });
  }, [symptomEntries]);

  // Datos del Gráfico de la semana (lunes a domingo)
  const weeklyChartData = useMemo(() => {
    return WEEKDAY_SHORT.map((dayName, idx) => {
      const iso = addDaysIso(weekStartIso, idx);
      const dayEntries = symptomEntries.filter((e) => e.date === iso);
      const symptomOnly = dayEntries.filter(
        (e) => e.symptom.trim().length > 0 && e.intensity !== null
      );
      const withoutSymptomCount = dayEntries.filter(
        (e) => e.symptom.trim().length === 0
      ).length;
      const maxIntensity = symptomOnly.reduce<IntensityLevel | null>(
        (max, cur) => {
          if (cur.intensity === null) return max;
          if (max === null || cur.intensity > max) return cur.intensity;
          return max;
        },
        null
      );
      const scaleMeta =
        maxIntensity !== null
          ? INTENSITY_SCALE.find((s) => s.level === maxIntensity) || null
          : null;

      return {
        iso,
        dayName,
        shortDate: formatIsoShortAr(iso),
        maxIntensity,
        scaleMeta,
        symptomCount: symptomOnly.length,
        withoutSymptomCount,
      };
    });
  }, [symptomEntries, weekStartIso]);

  const weeklySummaryAltText = useMemo(() => {
    const activeDays = weeklyChartData.filter((d) => d.maxIntensity !== null);
    if (activeDays.length === 0) {
      return `Gráfico semanal del ${formatIsoShortAr(weekStartIso)} al ${formatIsoShortAr(addDaysIso(weekStartIso, 6))}: sin registros con síntoma en esta semana.`;
    }
    const parts = activeDays.map(
      (d) =>
        `${d.dayName} ${d.shortDate}: intensidad máxima ${d.maxIntensity} (${d.scaleMeta?.label}), ${d.symptomCount} ${d.symptomCount === 1 ? 'registro' : 'registros'}`
    );
    return `Gráfico semanal del ${formatIsoShortAr(weekStartIso)} al ${formatIsoShortAr(addDaysIso(weekStartIso, 6))}. ${parts.join('. ')}.`;
  }, [weekStartIso, weeklyChartData]);

  // Resumen "Qué se repite": desde 5 registros y al menos 2 con síntoma
  const totalWithSymptomCount = useMemo(
    () => symptomEntries.filter((e) => e.symptom.trim().length > 0).length,
    [symptomEntries]
  );

  const showRepeatedFoodsPanel =
    symptomEntries.length >= 5 && totalWithSymptomCount >= 2;

  const repeatedFoodsSummary = useMemo(() => {
    if (!showRepeatedFoodsPanel) return [];

    const statsMap = new Map<
      string,
      { label: string; withSymptom: number; withoutSymptom: number }
    >();

    for (const entry of symptomEntries) {
      const hasSymptom = entry.symptom.trim().length > 0;
      const rawTokens = entry.ate
        .split(',')
        .map((t) => t.trim())
        .filter((t) => t.length > 0);

      // Deduplicar dentro del mismo registro para no contar doble un mismo alimento en una comida
      const seenInEntry = new Set<string>();
      for (const token of rawTokens) {
        const normalized = normalizeFoodText(token);
        if (!normalized || seenInEntry.has(normalized)) continue;
        seenInEntry.add(normalized);

        const existing = statsMap.get(normalized);
        const formattedDisplay =
          token.charAt(0).toUpperCase() + token.slice(1);
        if (existing) {
          if (hasSymptom) {
            existing.withSymptom += 1;
          } else {
            existing.withoutSymptom += 1;
          }
        } else {
          statsMap.set(normalized, {
            label: formattedDisplay,
            withSymptom: hasSymptom ? 1 : 0,
            withoutSymptom: hasSymptom ? 0 : 1,
          });
        }
      }
    }

    return Array.from(statsMap.values())
      .filter((item) => item.withSymptom >= 2)
      .sort((a, b) => {
        if (b.withSymptom !== a.withSymptom) {
          return b.withSymptom - a.withSymptom;
        }
        if (a.withoutSymptom !== b.withoutSymptom) {
          return a.withoutSymptom - b.withoutSymptom;
        }
        return a.label.localeCompare(b.label, 'es-AR');
      });
  }, [showRepeatedFoodsPanel, symptomEntries]);

  return (
    <section
      id="vista-previa"
      aria-labelledby="vista-previa-heading"
      className="section-reveal bg-[#1F4036] text-[#F8F4E4]"
    >
      <div className="mx-auto max-w-5xl px-4 py-14 sm:px-6 lg:px-8 lg:py-20">
        <div className="mx-auto max-w-3xl text-center">
          <h2
            id="vista-previa-heading"
            className="font-display text-[28px] font-bold leading-snug text-[#F8F4E4] sm:text-[32px]"
            style={{ textWrap: 'balance' }}
          >
            Probá dos herramientas antes de sumarte
          </h2>
          <p className="mt-3 text-[17px] leading-[1.6] text-[#FBE9C0]">
            Estas vistas previas funcionan dentro de la página y guardan lo que
            hacés en tu propio dispositivo.
          </p>

          <div className="mt-5 flex justify-center">
            <button
              type="button"
              onClick={() => setTourState(1)}
              className="inline-flex min-h-[48px] items-center gap-2 rounded-lg border border-[#FBE9C0] bg-[#1F4036] px-5 py-2.5 text-[17px] font-bold text-[#FBE9C0] transition-colors hover:bg-[#FBE9C0] hover:text-[#1A2B26]"
            >
              <Compass className="h-5 w-5 shrink-0" aria-hidden="true" />
              <span>Empezar recorrido</span>
            </button>
          </div>
        </div>

        {/* Pestañas */}
        <div ref={tabsRef} className="mt-8 flex flex-col items-center">
          <div
            role="tablist"
            aria-label="Herramientas de vista previa"
            className={`relative grid w-full max-w-xl grid-cols-2 rounded-xl border bg-[#F8F4E4] p-1.5 ${
              tourState === 1
                ? 'border-[3px] border-[#F1B85F] ring-4 ring-[#F1B85F]/40'
                : 'border-[#FBE9C0]/40'
            }`}
          >
            <div
              aria-hidden="true"
              className="pointer-events-none absolute top-1.5 bottom-1.5 left-1.5 w-[calc(50%-6px)] rounded-lg bg-[#932741] shadow-sm transition-transform duration-300 ease-out"
              style={{
                transform:
                  activeTool === 'compras'
                    ? 'translateX(0%)'
                    : 'translateX(100%)',
              }}
            />

            <button
              type="button"
              role="tab"
              id="tab-compras"
              aria-selected={activeTool === 'compras'}
              aria-controls="panel-compras"
              onClick={() => setActiveTool('compras')}
              className={`relative z-10 min-h-[48px] rounded-lg px-3 py-2.5 text-[17px] font-bold transition-colors duration-200 ${
                activeTool === 'compras' ? 'text-white' : 'text-[#1A2B26]'
              }`}
            >
              Lista de compras
            </button>

            <button
              type="button"
              role="tab"
              id="tab-sintomas"
              aria-selected={activeTool === 'sintomas'}
              aria-controls="panel-sintomas"
              onClick={() => setActiveTool('sintomas')}
              className={`relative z-10 min-h-[48px] rounded-lg px-3 py-2.5 text-[17px] font-bold transition-colors duration-200 ${
                activeTool === 'sintomas' ? 'text-white' : 'text-[#1A2B26]'
              }`}
            >
              Registro de síntomas
            </button>
          </div>

          {tourState === 1 && (
            <div className="w-full max-w-xl">
              <TourBalloon
                step={1}
                title="Elegí una herramienta"
                body="Usá estas pestañas para pasar entre la Lista de compras digital y el Registro de síntomas."
                onPrev={() => setTourState(1)}
                onNext={() => setTourState(2)}
                onExit={() => setTourState(null)}
              />
            </div>
          )}
        </div>

        {/* Panel activo */}
        <div className="mt-6">
          {activeTool === 'compras' ? (
            <div
              key="panel-compras"
              id="panel-compras"
              role="tabpanel"
              aria-labelledby="tab-compras"
              className="panel-slide rounded-2xl border border-[#FBE9C0]/40 bg-[#F8F4E4] p-5 text-[#1A2B26] shadow-md sm:p-8"
            >
              <div className="border-b border-[#1F4036]/15 pb-4">
                <h3 className="font-display text-[24px] font-bold text-[#1F4036]">
                  Lista de compras digital
                </h3>
                <div
                  ref={savedStatusRef}
                  className={`mt-1.5 rounded-md text-[17px] font-bold text-[#5F6B31] ${
                    tourState === 3
                      ? 'border-2 border-[#932741] bg-[#FBE9C0] px-2.5 py-1'
                      : ''
                  }`}
                >
                  Se guarda solo en este dispositivo
                </div>
              </div>

              {tourState === 3 && (
                <TourBalloon
                  step={3}
                  title="Mirá cómo se guarda"
                  body="Recargá la página y vas a ver que tus elecciones y anotaciones siguen ahí."
                  onPrev={() => setTourState(2)}
                  onNext={() => setTourState('done')}
                  onExit={() => setTourState(null)}
                />
              )}

              <div
                ref={shoppingStep1Ref}
                className={`mt-6 rounded-xl ${
                  tourState === 2
                    ? 'ring-4 ring-[#932741]/60 bg-[#FBE9C0]/30 p-3'
                    : ''
                }`}
              >
                <Suspense
                  fallback={
                    <p
                      role="status"
                      className="py-10 text-center text-[17px] font-bold text-[#4A5A4E]"
                    >
                      Cargando la lista de compras…
                    </p>
                  }
                >
                  <ListaComprasV7
                    key={userScopeId || 'anon'}
                    modo="integrado"
                    ambito={userScopeId || 'anon'}
                    onVolverHerramientas={handleVolverHerramientas}
                  />
                </Suspense>

                {tourState === 2 && (
                  <TourBalloon
                    step={2}
                    title="Elegí cómo empezar"
                    body="Armá tu lista planificando tus comidas o cocinando con lo que tenés en casa. Elegí una opción, o avanzá con Siguiente."
                    onPrev={() => setTourState(1)}
                    onNext={() => setTourState(3)}
                    onExit={() => setTourState(null)}
                  />
                )}
              </div>
            </div>
          ) : (
            <div
              key="panel-sintomas"
              id="panel-sintomas"
              role="tabpanel"
              aria-labelledby="tab-sintomas"
              className="panel-slide rounded-2xl border border-[#FBE9C0]/40 bg-[#F8F4E4] p-5 text-[#1A2B26] shadow-md sm:p-8"
            >
              <p className="mb-4 rounded-lg border border-[#1F4036]/25 bg-[#FBE9C0] px-4 py-3 text-[17px] font-bold text-[#1A2B26]">
                Lo que escribís acá se guarda solo en este dispositivo. Nadie
                más lo ve. Si usás un dispositivo compartido, tocá Borrar todo
                al terminar.
              </p>

              {storageError && (
                <p
                  role="alert"
                  className="mb-4 rounded-lg border-2 border-[#B3261E] bg-[#F8F4E4] px-4 py-3 text-[17px] font-bold text-[#B3261E]"
                >
                  Tu navegador no permite guardar acá. Lo que escribas se borra
                  al cerrar la página.
                </p>
              )}

              <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#1F4036]/15 pb-4">
                <div>
                  <div className="flex flex-wrap items-center gap-2.5">
                    <h3 className="font-display text-[24px] font-bold text-[#1F4036]">
                      Registro de síntomas
                    </h3>
                    <span className="inline-block rounded bg-[#932741] px-2.5 py-0.5 text-[17px] font-bold text-white">
                      Vista previa
                    </span>
                    {!CONFIG.ALIMENTOS_REVISADOS && (
                      <span className="inline-block rounded border-2 border-dashed border-[#932741] bg-[#FBE9C0] px-2.5 py-0.5 text-[15px] font-bold text-[#932741]">
                        [COMPLETAR] revisión profesional de las listas de alimentos
                      </span>
                    )}
                  </div>
                  <div
                    ref={savedStatusRef}
                    className={`mt-1.5 flex flex-wrap items-center gap-3 rounded-md text-[17px] text-[#4A5A4E] ${
                      tourState === 3
                        ? 'border-2 border-[#932741] bg-[#FBE9C0] px-2.5 py-1'
                        : ''
                    }`}
                  >
                    <span className="tabular-nums">
                      {symptomEntries.length} registros guardados
                    </span>
                    {(savedNoticeCount > 0 || tourState === 3) &&
                      !storageError && (
                        <span
                          role="status"
                          className="font-bold text-[#5F6B31]"
                        >
                          Guardado en este dispositivo
                        </span>
                      )}
                  </div>
                </div>

                {!confirmClearSymptoms ? (
                  <button
                    type="button"
                    onClick={() => setConfirmClearSymptoms(true)}
                    className="inline-flex min-h-[48px] items-center gap-2 rounded-lg border border-[#1F4036]/40 bg-[#F8F4E4] px-4 py-2 text-[17px] font-bold text-[#1F4036] transition-colors hover:bg-[#E6E8C8] active:scale-[0.98]"
                  >
                    <Trash2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>Borrar todo</span>
                  </button>
                ) : (
                  <div className="flex flex-wrap items-center gap-2 rounded-lg border border-[#B3261E] bg-[#FBE9C0] p-2">
                    <span className="px-2 text-[17px] font-bold text-[#1A2B26]">
                      ¿Confirmás borrar todo?
                    </span>
                    <button
                      type="button"
                      onClick={confirmAndClearSymptoms}
                      className="min-h-[48px] rounded-md bg-[#B3261E] px-3.5 py-1.5 text-[17px] font-bold text-white"
                    >
                      Sí, borrar
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmClearSymptoms(false)}
                      className="min-h-[48px] rounded-md border border-[#1F4036]/40 bg-[#F8F4E4] px-3.5 py-1.5 text-[17px] font-bold text-[#1A2B26]"
                    >
                      Cancelar
                    </button>
                  </div>
                )}
              </div>

              {tourState === 3 && (
                <TourBalloon
                  step={3}
                  title="Mirá cómo se guarda"
                  body="Recargá la página y vas a ver que lo que escribiste sigue ahí."
                  onPrev={() => setTourState(2)}
                  onNext={() => setTourState('done')}
                  onExit={() => setTourState(null)}
                />
              )}

              {/* Formulario sin datos identificatorios ni lista predefinida de síntomas */}
              <form
                onSubmit={handleAddSymptom}
                className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2"
              >
                <div
                  className={
                    tourState === 2
                      ? 'rounded-lg p-1 ring-4 ring-[#932741]/40'
                      : ''
                  }
                >
                  <label
                    htmlFor="symptom-date"
                    className="mb-1.5 block text-[17px] font-bold text-[#1A2B26]"
                  >
                    Fecha
                  </label>
                  <input
                    ref={firstFieldSymptomRef}
                    id="symptom-date"
                    type="date"
                    value={entryDate}
                    onChange={(e) => setEntryDate(e.target.value)}
                    className="min-h-[48px] w-full rounded-lg border border-[#1F4036]/40 bg-[#F8F4E4] px-3.5 py-2 text-[17px] text-[#1A2B26]"
                  />
                </div>

                <div>
                  <label
                    htmlFor="symptom-time"
                    className="mb-1.5 block text-[17px] font-bold text-[#1A2B26]"
                  >
                    Hora
                  </label>
                  <input
                    id="symptom-time"
                    type="time"
                    value={entryTime}
                    onChange={(e) => setEntryTime(e.target.value)}
                    className="min-h-[48px] w-full rounded-lg border border-[#1F4036]/40 bg-[#F8F4E4] px-3.5 py-2 text-[17px] text-[#1A2B26]"
                  />
                </div>

                <div>
                  <label
                    htmlFor="symptom-ate"
                    className="mb-1.5 block text-[17px] font-bold text-[#1A2B26]"
                  >
                    Qué comí
                  </label>
                  <input
                    id="symptom-ate"
                    type="text"
                    value={entryAte}
                    onChange={(e) => {
                      setEntryAte(e.target.value);
                      setSymptomFormError('');
                    }}
                    placeholder="Escribí los alimentos separados por comas"
                    className="min-h-[48px] w-full rounded-lg border border-[#1F4036]/40 bg-[#F8F4E4] px-3.5 py-2 text-[17px] text-[#1A2B26] placeholder:text-[#4A5A4E]"
                  />
                </div>

                <div>
                  <label
                    htmlFor="symptom-text"
                    className="mb-1.5 block text-[17px] font-bold text-[#1A2B26]"
                  >
                    Síntoma (opcional)
                  </label>
                  <input
                    id="symptom-text"
                    type="text"
                    value={entrySymptom}
                    onChange={(e) => handleSymptomInputChange(e.target.value)}
                    placeholder="Escribí el síntoma observado"
                    className="min-h-[48px] w-full rounded-lg border border-[#1F4036]/40 bg-[#F8F4E4] px-3.5 py-2 text-[17px] text-[#1A2B26] placeholder:text-[#4A5A4E]"
                  />
                </div>

                {/* Escala visual de intensidad 1 a 5 (solo si hay síntoma) */}
                {entrySymptom.trim().length > 0 ? (
                  <div className="sm:col-span-2">
                    <p
                      id="intensity-scale-label"
                      className="mb-2 text-[17px] font-bold text-[#1A2B26]"
                    >
                      Intensidad del síntoma (1 a 5)
                    </p>
                    <div
                      role="group"
                      aria-labelledby="intensity-scale-label"
                      className="grid grid-cols-2 gap-2.5 sm:grid-cols-5"
                    >
                      {INTENSITY_SCALE.map((item) => {
                        const selected = entryIntensity === item.level;
                        return (
                          <button
                            key={item.level}
                            type="button"
                            aria-pressed={selected}
                            onClick={() => {
                              setEntryIntensity(item.level);
                              setSymptomFormError('');
                            }}
                            style={{
                              backgroundColor: item.bg,
                              color: item.text,
                              borderColor: selected ? '#1A2B26' : item.border,
                            }}
                            className={`flex min-h-[56px] flex-col items-center justify-center rounded-xl border-2 px-3 py-2 text-center transition-transform active:scale-[0.98] ${
                              selected ? 'ring-4 ring-[#1F4036]' : ''
                            }`}
                          >
                            <span className="text-[20px] font-bold leading-none tabular-nums">
                              {item.level}
                            </span>
                            <span className="mt-1 text-[16px] font-bold leading-tight">
                              {item.label}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ) : (
                  <p className="sm:col-span-2 text-[15px] text-[#4A5A4E]">
                    Si dejás el síntoma vacío, el registro se guarda como comida
                    sin síntoma y no necesitás elegir intensidad.
                  </p>
                )}

                <div className="sm:col-span-2">
                  <label
                    htmlFor="symptom-note"
                    className="mb-1.5 block text-[17px] font-bold text-[#1A2B26]"
                  >
                    Nota
                  </label>
                  <input
                    id="symptom-note"
                    type="text"
                    value={entryNote}
                    onChange={(e) => {
                      setEntryNote(e.target.value);
                      setSymptomFormError('');
                    }}
                    placeholder="Agregá una nota breve si hace falta"
                    className="min-h-[48px] w-full rounded-lg border border-[#1F4036]/40 bg-[#F8F4E4] px-3.5 py-2 text-[17px] text-[#1A2B26] placeholder:text-[#4A5A4E]"
                  />
                </div>

                {symptomFormError && (
                  <p
                    role="alert"
                    className="sm:col-span-2 rounded-lg border-2 border-[#B3261E] bg-[#FBE9C0] px-4 py-2.5 text-[17px] font-bold text-[#B3261E]"
                  >
                    {symptomFormError}
                  </p>
                )}

                <div className="sm:col-span-2">
                  <button
                    type="submit"
                    className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-lg bg-[#5F6B31] px-6 py-2.5 text-[17px] font-bold text-white transition-transform duration-150 hover:bg-[#1F4036] active:scale-[0.98]"
                  >
                    <Plus className="h-5 w-5 shrink-0" aria-hidden="true" />
                    <span>Agregar registro</span>
                  </button>
                </div>
              </form>

              {tourState === 2 && (
                <TourBalloon
                  step={2}
                  title="Anotá una comida"
                  body="Cargá fecha, qué comiste y, si hubo, el síntoma con su intensidad. Tocá Agregar registro (o avanzá con Siguiente)."
                  onPrev={() => setTourState(1)}
                  onNext={() => setTourState(3)}
                  onExit={() => setTourState(null)}
                />
              )}

              {/* a) Gráfico de la semana */}
              <section
                aria-labelledby="weekly-chart-heading"
                className="mt-8 rounded-xl border border-[#1F4036]/25 bg-[#F8F4E4] p-4 sm:p-6"
              >
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <h4
                      id="weekly-chart-heading"
                      className="font-display text-[21px] font-bold text-[#1F4036]"
                    >
                      Gráfico de la semana
                    </h4>
                    <p className="mt-0.5 text-[17px] tabular-nums text-[#4A5A4E]">
                      Del {formatIsoShortAr(weekStartIso)} al{' '}
                      {formatIsoShortAr(addDaysIso(weekStartIso, 6))}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        setWeekStartIso((prev) => addDaysIso(prev, -7))
                      }
                      className="inline-flex min-h-[48px] items-center gap-1 rounded-lg border border-[#1F4036]/35 bg-[#F8F4E4] px-3.5 py-2 text-[17px] font-bold text-[#1F4036] hover:bg-[#E6E8C8]"
                    >
                      <ChevronLeft
                        className="h-4 w-4 shrink-0"
                        aria-hidden="true"
                      />
                      <span>Semana anterior</span>
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setWeekStartIso((prev) => addDaysIso(prev, 7))
                      }
                      className="inline-flex min-h-[48px] items-center gap-1 rounded-lg border border-[#1F4036]/35 bg-[#F8F4E4] px-3.5 py-2 text-[17px] font-bold text-[#1F4036] hover:bg-[#E6E8C8]"
                    >
                      <span>Semana siguiente</span>
                      <ChevronRight
                        className="h-4 w-4 shrink-0"
                        aria-hidden="true"
                      />
                    </button>
                  </div>
                </div>

                {/* Barras CSS por día (lunes a domingo) */}
                <div
                  role="img"
                  aria-label={weeklySummaryAltText}
                  className="mt-5 grid grid-cols-7 gap-2 border-b border-[#1F4036]/20 pb-3 sm:gap-3"
                >
                  {weeklyChartData.map((day) => {
                    const heightPct =
                      day.maxIntensity !== null
                        ? (day.maxIntensity / 5) * 100
                        : 0;
                    return (
                      <div
                        key={day.iso}
                        className="flex flex-col items-center text-center"
                      >
                        <div className="flex h-40 w-full max-w-[64px] flex-col items-center justify-end rounded-t-lg bg-[#E6E8C8]/25 px-1 pt-2">
                          {day.maxIntensity !== null && day.scaleMeta ? (
                            <>
                              <span className="mb-1 text-[17px] font-bold leading-none tabular-nums text-[#1A2B26]">
                                {day.maxIntensity}
                              </span>
                              <div
                                className="week-bar-fill w-full rounded-t-md border"
                                style={{
                                  height: `${heightPct}%`,
                                  backgroundColor: day.scaleMeta.bg,
                                  borderColor: day.scaleMeta.border,
                                }}
                              />
                            </>
                          ) : null}
                        </div>
                        <span className="mt-2 text-[15px] font-bold text-[#1A2B26] sm:text-[17px]">
                          {day.dayName}
                        </span>
                        <span className="text-[13px] tabular-nums text-[#4A5A4E] sm:text-[15px]">
                          {day.shortDate}
                        </span>
                        <span className="mt-0.5 min-h-[20px] text-[13px] font-bold tabular-nums text-[#4A5A4E] sm:text-[14px]">
                          {day.symptomCount > 0 ? `${day.symptomCount} reg.` : ''}
                        </span>
                      </div>
                    );
                  })}
                </div>

                {/* Referencia visible de intensidad (número + nombre + color) */}
                <div className="mt-3 flex flex-wrap items-center gap-3 text-[15px] text-[#1A2B26]">
                  {INTENSITY_SCALE.map((s) => (
                    <span
                      key={s.level}
                      className="inline-flex items-center gap-1.5 font-bold"
                    >
                      <span
                        aria-hidden="true"
                        className="inline-block h-3.5 w-3.5 rounded border"
                        style={{
                          backgroundColor: s.bg,
                          borderColor: s.border,
                        }}
                      />
                      <span className="tabular-nums">
                        {s.level} {s.label}
                      </span>
                    </span>
                  ))}
                </div>

                {/* Tabla oculta accesible para lectores de pantalla */}
                <table className="sr-only">
                  <caption>{weeklySummaryAltText}</caption>
                  <thead>
                    <tr>
                      <th scope="col">Día</th>
                      <th scope="col">Fecha</th>
                      <th scope="col">Intensidad máxima</th>
                      <th scope="col">Registros con síntoma</th>
                      <th scope="col">Comidas sin síntoma</th>
                    </tr>
                  </thead>
                  <tbody>
                    {weeklyChartData.map((day) => (
                      <tr key={day.iso}>
                        <td>{day.dayName}</td>
                        <td>{day.shortDate}</td>
                        <td>
                          {day.maxIntensity !== null && day.scaleMeta
                            ? `${day.maxIntensity} ${day.scaleMeta.label}`
                            : 'Sin registros con síntoma'}
                        </td>
                        <td>{day.symptomCount}</td>
                        <td>{day.withoutSymptomCount}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </section>

              {/* b) Lista de registros (del más reciente al más antiguo) */}
              <section
                aria-labelledby="entries-list-heading"
                className="mt-7"
              >
                <h4
                  id="entries-list-heading"
                  className="font-display text-[21px] font-bold text-[#1F4036]"
                >
                  Registros guardados
                </h4>

                {sortedSymptomEntries.length === 0 ? (
                  <p className="mt-3 rounded-xl border border-[#1F4036]/20 bg-[#E6E8C8]/35 p-5 text-[17px] text-[#4A5A4E]">
                    Todavía no hay registros cargados en este dispositivo.
                  </p>
                ) : (
                  <ul className="mt-3 space-y-3">
                    {sortedSymptomEntries.map((entry) => {
                      const scaleMeta =
                        entry.intensity !== null
                          ? INTENSITY_SCALE.find(
                              (s) => s.level === entry.intensity
                            ) || null
                          : null;
                      return (
                        <li
                          key={entry.id}
                          className="flex flex-col gap-3 rounded-xl border border-[#1F4036]/25 bg-[#F8F4E4] p-4 sm:flex-row sm:items-start sm:justify-between"
                        >
                          <div className="space-y-1.5">
                            <div className="flex flex-wrap items-center gap-2 text-[17px]">
                              <span className="font-bold tabular-nums text-[#1F4036]">
                                {entry.date || 'Sin fecha'}
                                {entry.time ? ` · ${entry.time}` : ''}
                              </span>
                              {scaleMeta ? (
                                <span
                                  style={{
                                    backgroundColor: scaleMeta.bg,
                                    color: scaleMeta.text,
                                    borderColor: scaleMeta.border,
                                  }}
                                  className="inline-flex items-center gap-1.5 rounded-md border px-2.5 py-0.5 text-[15px] font-bold tabular-nums"
                                >
                                  {scaleMeta.level} {scaleMeta.label}
                                </span>
                              ) : (
                                <span className="inline-block rounded-md border border-[#1F4036]/25 bg-[#E6E8C8]/60 px-2.5 py-0.5 text-[15px] font-bold text-[#1A2B26]">
                                  Comida sin síntoma
                                </span>
                              )}
                            </div>

                            <p className="text-[17px] text-[#1A2B26]">
                              <span className="font-bold">Qué comí: </span>
                              {entry.ate || '—'}
                            </p>

                            {entry.symptom.trim() && (
                              <p className="text-[17px] text-[#1A2B26]">
                                <span className="font-bold">Síntoma: </span>
                                {entry.symptom}
                              </p>
                            )}

                            {entry.note.trim() && (
                              <p className="text-[17px] text-[#4A5A4E]">
                                <span className="font-bold text-[#1A2B26]">
                                  Nota:{' '}
                                </span>
                                {entry.note}
                              </p>
                            )}
                          </div>

                          <button
                            type="button"
                            onClick={() => handleDeleteSymptomEntry(entry.id)}
                            aria-label={`Borrar registro del ${entry.date || 'sin fecha'}`}
                            className="inline-flex min-h-[48px] shrink-0 items-center justify-center gap-2 rounded-lg border border-[#1F4036]/35 bg-[#F8F4E4] px-3.5 py-2 text-[17px] font-bold text-[#932741] hover:bg-[#FBE9C0]"
                          >
                            <Trash2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                            <span>Borrar</span>
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </section>

              {/* c) Qué se repite (desde 5 registros y al menos 2 con síntoma) */}
              {showRepeatedFoodsPanel && (
                <section
                  aria-labelledby="repeated-foods-heading"
                  className="mt-7 rounded-xl border-2 border-[#1F4036]/30 bg-[#E6E8C8]/45 p-5"
                >
                  <h4
                    id="repeated-foods-heading"
                    className="font-display text-[21px] font-bold text-[#1F4036]"
                  >
                    Qué se repite
                  </h4>

                  {repeatedFoodsSummary.length === 0 ? (
                    <p className="mt-2 text-[17px] text-[#1A2B26]">
                      Todavía no hay alimentos anotados en 2 o más registros con
                      síntoma.
                    </p>
                  ) : (
                    <ul className="mt-3 space-y-2">
                      {repeatedFoodsSummary.map((item) => (
                        <li
                          key={item.label}
                          className="rounded-lg border border-[#1F4036]/20 bg-[#F8F4E4] px-4 py-2.5 text-[17px] tabular-nums text-[#1A2B26]"
                        >
                          <span className="font-bold">{item.label}:</span>{' '}
                          {item.withSymptom}{' '}
                          {item.withSymptom === 1 ? 'vez' : 'veces'} con
                          síntoma, {item.withoutSymptom} sin síntoma
                        </li>
                      ))}
                    </ul>
                  )}

                  <p className="mt-4 rounded-xl border-2 border-[#932741] bg-[#FBE9C0] p-4 text-[17px] font-bold leading-[1.6] text-[#1A2B26]">
                    Esto es un conteo de lo que anotaste. No es un diagnóstico
                    y no indica que un alimento cause el síntoma. Llevalo a tu
                    consulta con tu nutricionista.
                  </p>
                </section>
              )}
            </div>
          )}
        </div>

        {/* Segundo botón de acción e invitación (solo vitrina pública) */}
        {!embeddedMode && (
          <>
            <div
              ref={waitlistRef}
              className="mt-10 flex flex-col items-center gap-4 text-center"
            >
              {tourState === 'done' && (
                <p
                  role="status"
                  className="panel-slide max-w-xl rounded-xl border border-[#FBE9C0] bg-[#FBE9C0] px-5 py-3 text-[17px] font-bold text-[#1A2B26]"
                >
                  Recorrido terminado. Sumate a la lista de espera para acceder
                  a los recursos completos dentro de la microapp.
                </p>
              )}
              <WaitlistButton />
            </div>

            <div className="mt-10 border-t border-[#FBE9C0]/25 pt-6 text-center">
              <a
                href="#como-accedes"
                className="inline-flex min-h-[48px] items-center gap-2 text-[17px] font-bold text-[#FBE9C0] underline underline-offset-4 hover:text-white"
              >
                <span>Mirá los cuatro pasos para acceder a tu pack</span>
                <ArrowDown className="h-4 w-4 shrink-0" aria-hidden="true" />
              </a>
            </div>
          </>
        )}
      </div>
    </section>
  );
};

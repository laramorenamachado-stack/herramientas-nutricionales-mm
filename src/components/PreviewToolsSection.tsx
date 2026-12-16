import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowDown,
  Check,
  ChevronLeft,
  ChevronRight,
  Compass,
  Plus,
  Trash2,
} from 'lucide-react';
import {
  ApproachId,
  CONFIG,
  DishItem,
  FoodGroupId,
  FoodGroupMeta,
  FoodTag,
  MealCode,
  SubstituteFoodItem,
} from '../config';
import { WaitlistButton } from './WaitlistButton';

type ActiveTool = 'compras' | 'sintomas';
type TourState = null | 1 | 2 | 3 | 'done';
type ShoppingStep = 1 | 2 | 3;

interface PreviewToolsSectionProps {
  userScopeId?: string;
  embeddedMode?: boolean;
}

interface SelectedMealDish {
  meal: MealCode;
  dishId: string;
}

interface CustomShoppingItem {
  id: string;
  text: string;
}

interface ShoppingState {
  step: ShoppingStep;
  approaches: ApproachId[];
  meals: MealCode[];
  selectedDishes: SelectedMealDish[];
  customItems: CustomShoppingItem[];
  checkedKeys: string[];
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

const DEFAULT_SHOPPING_STATE: ShoppingState = {
  step: 1,
  approaches: [],
  meals: [],
  selectedDishes: [],
  customItems: [],
  checkedKeys: [],
};

function getStorageKeys(scopeId?: string) {
  const safeScope = (scopeId || 'anon').replace(/[^a-zA-Z0-9_-]/g, '_');
  return {
    SHOPPING: `mm-${safeScope}-lista-compras`,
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

const VALID_APPROACH_IDS = new Set<ApproachId>(
  CONFIG.ALIMENTOS.approaches.map((a) => a.id)
);
const VALID_MEALS = new Set<MealCode>(['D', 'A', 'M', 'C']);
const VALID_DISH_IDS = new Set<string>(CONFIG.PLATOS.map((d) => d.id));

function loadShoppingState(key: string): {
  data: ShoppingState;
  error: boolean;
} {
  const { raw, error } = safeLoadRaw(key);
  if (error || !raw) {
    return { data: DEFAULT_SHOPPING_STATE, error };
  }
  try {
    const parsed = JSON.parse(raw) as Partial<ShoppingState>;
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return { data: DEFAULT_SHOPPING_STATE, error: false };
    }
    const step: ShoppingStep =
      parsed.step === 1 || parsed.step === 2 || parsed.step === 3
        ? parsed.step
        : 1;
    const approaches = Array.isArray(parsed.approaches)
      ? parsed.approaches.filter((a): a is ApproachId =>
          VALID_APPROACH_IDS.has(a as ApproachId)
        )
      : [];
    const meals = Array.isArray(parsed.meals)
      ? parsed.meals.filter((m): m is MealCode => VALID_MEALS.has(m as MealCode))
      : [];
    const selectedDishes = Array.isArray(parsed.selectedDishes)
      ? parsed.selectedDishes.filter(
          (entry): entry is SelectedMealDish =>
            Boolean(entry) &&
            VALID_MEALS.has(entry.meal) &&
            typeof entry.dishId === 'string' &&
            VALID_DISH_IDS.has(entry.dishId)
        )
      : [];
    const customItems = Array.isArray(parsed.customItems)
      ? parsed.customItems.filter(
          (item): item is CustomShoppingItem =>
            Boolean(item) &&
            typeof item.id === 'string' &&
            typeof item.text === 'string' &&
            item.text.trim().length > 0
        )
      : [];
    const checkedKeys = Array.isArray(parsed.checkedKeys)
      ? parsed.checkedKeys.filter((k): k is string => typeof k === 'string')
      : [];

    return {
      data: {
        step,
        approaches,
        meals,
        selectedDishes,
        customItems,
        checkedKeys,
      },
      error: false,
    };
  } catch {
    return { data: DEFAULT_SHOPPING_STATE, error: false };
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

function getEffectiveApproachSet(selected: ApproachId[]): Set<ApproachId> {
  return new Set<ApproachId>(selected);
}

function getExcludedTags(effectiveApproaches: Set<ApproachId>): Set<FoodTag> {
  const excluded = new Set<FoodTag>();
  for (const app of CONFIG.ALIMENTOS.approaches) {
    if (effectiveApproaches.has(app.id)) {
      for (const tag of app.excludesTags) {
        excluded.add(tag);
      }
    }
  }
  return excluded;
}

interface IngredientMeta {
  canonicalKey: string;
  name: string;
  group: FoodGroupId | null;
  tags: FoodTag[];
  source: string;
  onlyWithApproach?: ApproachId;
}

interface AdaptedIngredient {
  canonicalKey: string;
  name: string;
  group: FoodGroupId | null;
  tags: FoodTag[];
  adapted: boolean;
  originalName?: string;
  source: string;
}

interface AdaptedDish {
  dish: DishItem;
  ingredients: AdaptedIngredient[];
}

const FOOD_GROUP_MAP = new Map<FoodGroupId, FoodGroupMeta>(
  CONFIG.ALIMENTOS.foodGroups.map((g) => [g.id, g])
);

const INGREDIENT_MAP = (() => {
  const map = new Map<string, IngredientMeta>();
  for (const item of CONFIG.ALIMENTOS.commonFoods) {
    map.set(item.canonicalKey, {
      canonicalKey: item.canonicalKey,
      name: item.name,
      group: item.group,
      tags: item.tags,
      source: item.source,
    });
  }
  for (const sub of CONFIG.ALIMENTOS.substitutes) {
    if (!map.has(sub.canonicalKey)) {
      map.set(sub.canonicalKey, {
        canonicalKey: sub.canonicalKey,
        name: sub.name,
        group: sub.group,
        tags: sub.tags,
        source: sub.source,
        onlyWithApproach: sub.onlyWithApproach,
      });
    }
  }
  return map;
})();

function getDishFoodGroups(ingredients: AdaptedIngredient[]): FoodGroupMeta[] {
  const presentIds = new Set<FoodGroupId>();
  for (const ing of ingredients) {
    if (ing.group) {
      presentIds.add(ing.group);
    }
  }
  return CONFIG.ALIMENTOS.foodGroups.filter((g) => presentIds.has(g.id));
}

function adaptDishForApproaches(
  dish: DishItem,
  effectiveApproaches: Set<ApproachId>,
  excludedTags: Set<FoodTag>
): AdaptedDish | null {
  if (dish.onlyWithApproach && !effectiveApproaches.has(dish.onlyWithApproach)) {
    return null;
  }

  if (effectiveApproaches.has('proteico') && !dish.proteico) {
    return null;
  }

  const adaptedIngredients: AdaptedIngredient[] = [];

  for (const ingKey of dish.ingredientKeys) {
    const ing = INGREDIENT_MAP.get(ingKey);
    if (!ing) return null;

    if (ing.onlyWithApproach && !effectiveApproaches.has(ing.onlyWithApproach)) {
      return null;
    }

    const excludingApproaches = Array.from(effectiveApproaches).filter(
      (approachId) => {
        const def = CONFIG.ALIMENTOS.approaches.find((a) => a.id === approachId);
        return def ? def.excludesTags.some((t) => ing.tags.includes(t)) : false;
      }
    );

    if (excludingApproaches.length === 0) {
      adaptedIngredients.push({
        canonicalKey: ing.canonicalKey,
        name: ing.name,
        group: ing.group,
        tags: ing.tags,
        adapted: false,
        source: ing.source,
      });
      continue;
    }

    const substitute: SubstituteFoodItem | undefined =
      CONFIG.ALIMENTOS.substitutes.find(
        (sub) =>
          sub.replacesKeys.includes(ing.canonicalKey) &&
          excludingApproaches.every((appId) =>
            sub.requiredApproaches.includes(appId)
          ) &&
          (!sub.onlyWithApproach ||
            effectiveApproaches.has(sub.onlyWithApproach)) &&
          !sub.tags.some((t) => excludedTags.has(t))
      );

    if (!substitute) {
      return null;
    }

    adaptedIngredients.push({
      canonicalKey: substitute.canonicalKey,
      name: substitute.name,
      group: substitute.group,
      tags: substitute.tags,
      adapted: true,
      originalName: ing.name,
      source: substitute.source,
    });
  }

  return {
    dish,
    ingredients: adaptedIngredients,
  };
}

interface DishDistributionPanelProps {
  dish: DishItem;
  ingredients: AdaptedIngredient[];
}

const DishDistributionPanel: React.FC<DishDistributionPanelProps> = ({
  dish,
  ingredients,
}) => {
  const [showDetail, setShowDetail] = useState(false);

  const distributionEntries = useMemo(() => {
    if (!dish.distribucion) return [];
    return CONFIG.ALIMENTOS.foodGroups
      .map((grp) => ({
        group: grp,
        pct: dish.distribucion?.[grp.id] ?? 0,
      }))
      .filter((entry) => entry.pct > 0);
  }, [dish.distribucion]);

  const totalPct = distributionEntries.reduce((acc, e) => acc + e.pct, 0);

  if (distributionEntries.length > 0 && totalPct > 0) {
    const svgSize = 54;
    const center = svgSize / 2;
    const radius = 18;
    const strokeWidth = 9;
    const circumference = 2 * Math.PI * radius;

    let cumulative = 0;
    const segments = distributionEntries.map((entry) => {
      const arcLength = (entry.pct / totalPct) * circumference;
      const dashOffset = -cumulative;
      cumulative += arcLength;
      return {
        ...entry,
        arcLength,
        dashOffset,
      };
    });

    return (
      <div className="shrink-0 sm:w-[240px]">
        <button
          type="button"
          aria-expanded={showDetail}
          onClick={() => setShowDetail((prev) => !prev)}
          className="panel-slide flex w-full items-center gap-3 rounded-lg border border-[#1F4036]/20 bg-[#F8F4E4] px-3 py-2 text-left transition-colors hover:bg-[#FBE9C0]/65"
        >
          <svg
            width={svgSize}
            height={svgSize}
            viewBox={`0 0 ${svgSize} ${svgSize}`}
            role="img"
            aria-label={`Distribución del plato: ${distributionEntries
              .map((e) => `${e.group.label} ${e.pct}%`)
              .join(', ')}`}
            className="shrink-0"
          >
            <g transform={`rotate(-90 ${center} ${center})`}>
              <circle
                cx={center}
                cy={center}
                r={radius}
                fill="none"
                stroke="#E6E8C8"
                strokeWidth={strokeWidth}
              />
              {segments.map((seg) => (
                <React.Fragment key={seg.group.id}>
                  {seg.group.hasBorder && (
                    <circle
                      cx={center}
                      cy={center}
                      r={radius}
                      fill="none"
                      stroke="#1F4036"
                      strokeWidth={strokeWidth}
                      strokeDasharray={`${seg.arcLength} ${circumference}`}
                      strokeDashoffset={seg.dashOffset}
                      className="transition-[stroke-dasharray,stroke-dashoffset] duration-300 ease-out motion-reduce:transition-none"
                    />
                  )}
                  <circle
                    cx={center}
                    cy={center}
                    r={radius}
                    fill="none"
                    stroke={seg.group.color}
                    strokeWidth={
                      seg.group.hasBorder ? strokeWidth - 2 : strokeWidth
                    }
                    strokeDasharray={`${seg.arcLength} ${circumference}`}
                    strokeDashoffset={seg.dashOffset}
                    className="transition-[stroke-dasharray,stroke-dashoffset] duration-300 ease-out motion-reduce:transition-none"
                  />
                </React.Fragment>
              ))}
            </g>
          </svg>

          <div className="min-w-0 flex-1">
            <p className="text-[14px] font-bold leading-snug text-[#1F4036]">
              Distribución del plato
            </p>
            <span className="mt-0.5 inline-block rounded border border-[#1F4036]/25 bg-[#E6E8C8] px-1.5 py-0.5 text-[12px] font-bold text-[#1A2B26]">
              Orientativo
            </span>
          </div>
        </button>

        {showDetail && (
          <ul className="mt-2 space-y-1 rounded-lg border border-[#1F4036]/15 bg-[#F8F4E4] px-3 py-2 text-[14px] text-[#1A2B26]">
            {distributionEntries.map(({ group, pct }) => (
              <li
                key={group.id}
                className="flex items-center justify-between gap-2"
              >
                <span className="inline-flex items-center gap-1.5 font-bold">
                  <span
                    aria-hidden="true"
                    className={`inline-block h-2.5 w-2.5 shrink-0 rounded-full ${
                      group.hasBorder ? 'border border-[#1F4036]' : ''
                    }`}
                    style={{ backgroundColor: group.color }}
                  />
                  <span>{group.label}</span>
                </span>
                <span className="font-bold tabular-nums text-[#4A5A4E]">
                  {pct}%
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>
    );
  }

  const dishGroups = getDishFoodGroups(ingredients);
  if (dishGroups.length === 0) return null;

  return (
    <div className="shrink-0 sm:w-[250px] rounded-lg border border-[#1F4036]/15 bg-[#F8F4E4] px-3 py-2">
      <p className="text-[13px] font-bold text-[#4A5A4E]">
        Grupos presentes
      </p>
      <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1">
        {dishGroups.map((grp) => (
          <span
            key={grp.id}
            className="inline-flex items-center gap-1.5 text-[14px] font-bold text-[#1A2B26]"
          >
            <span
              aria-hidden="true"
              className={`inline-block h-2.5 w-2.5 shrink-0 rounded-full ${
                grp.hasBorder ? 'border border-[#1F4036]' : ''
              }`}
              style={{ backgroundColor: grp.color }}
            />
            <span>{grp.label}</span>
          </span>
        ))}
      </div>
    </div>
  );
};

function renderAnnotatedText(text: string): React.ReactNode {
  const parts = text.split(/(\[COMPLETAR\]|\[VERIFICAR\])/g);
  return parts.map((part, idx) => {
    if (part === '[COMPLETAR]' || part === '[VERIFICAR]') {
      return (
        <span
          key={idx}
          className="inline-block rounded border-2 border-dashed border-[#932741] bg-[#FBE9C0] px-1.5 py-0.5 font-bold text-[#932741]"
        >
          {part}
        </span>
      );
    }
    return <React.Fragment key={idx}>{part}</React.Fragment>;
  });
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

interface GroupCountItem {
  group: FoodGroupMeta;
  count: number;
}

interface IngredientsGroupDonutProps {
  size: 'sm' | 'lg';
  items: GroupCountItem[];
  totalCount: number;
  pulseCounter?: number;
  selectedGroupFilter?: FoodGroupId | null;
  onToggleGroupFilter?: (groupId: FoodGroupId) => void;
  hasTofuInList?: boolean;
}

const IngredientsGroupDonut: React.FC<IngredientsGroupDonutProps> = ({
  size,
  items,
  totalCount,
  pulseCounter = 0,
  selectedGroupFilter = null,
  onToggleGroupFilter,
  hasTofuInList = false,
}) => {
  const [popping, setPopping] = useState(false);
  const firstRenderRef = useRef(true);

  useEffect(() => {
    if (firstRenderRef.current) {
      firstRenderRef.current = false;
      return;
    }
    setPopping(true);
    const timer = window.setTimeout(() => setPopping(false), 380);
    return () => window.clearTimeout(timer);
  }, [pulseCounter, totalCount]);

  const activeItems = items.filter((item) => item.count > 0);
  const svgSize = size === 'sm' ? 68 : 168;
  const center = svgSize / 2;
  const radius = size === 'sm' ? 23 : 58;
  const strokeWidth = size === 'sm' ? 11 : 26;
  const circumference = 2 * Math.PI * radius;

  let cumulativeLength = 0;
  const segments = activeItems.map((item) => {
    const arcLength = totalCount > 0 ? (item.count / totalCount) * circumference : 0;
    const dashOffset = -cumulativeLength;
    cumulativeLength += arcLength;
    return {
      ...item,
      arcLength,
      dashOffset,
    };
  });

  if (size === 'sm') {
    return (
      <div
        className={`flex flex-wrap items-center gap-3 rounded-xl border border-[#1F4036]/20 bg-[#F8F4E4] px-3.5 py-2.5 ${
          popping ? 'ring-complete-pop' : ''
        }`}
      >
        <div className="relative flex shrink-0 items-center justify-center">
          <svg
            width={svgSize}
            height={svgSize}
            viewBox={`0 0 ${svgSize} ${svgSize}`}
            role="img"
            aria-label={
              totalCount === 0
                ? 'Ingredientes por grupo: todavía sin ingredientes sumados'
                : `Ingredientes por grupo: ${activeItems
                    .map((i) => `${i.group.label} ${i.count}`)
                    .join(', ')}`
            }
          >
            <g transform={`rotate(-90 ${center} ${center})`}>
              <circle
                cx={center}
                cy={center}
                r={radius}
                fill="none"
                stroke="#E6E8C8"
                strokeOpacity={0.6}
                strokeWidth={strokeWidth}
              />
              {segments.map((seg) => (
                <React.Fragment key={seg.group.id}>
                  {seg.group.hasBorder && (
                    <circle
                      cx={center}
                      cy={center}
                      r={radius}
                      fill="none"
                      stroke="#1F4036"
                      strokeWidth={strokeWidth}
                      strokeDasharray={`${seg.arcLength} ${circumference}`}
                      strokeDashoffset={seg.dashOffset}
                      className="transition-[stroke-dasharray,stroke-dashoffset] duration-300 ease-out motion-reduce:transition-none"
                    />
                  )}
                  <circle
                    cx={center}
                    cy={center}
                    r={radius}
                    fill="none"
                    stroke={seg.group.color}
                    strokeWidth={
                      seg.group.hasBorder ? strokeWidth - 2 : strokeWidth
                    }
                    strokeDasharray={`${seg.arcLength} ${circumference}`}
                    strokeDashoffset={seg.dashOffset}
                    className="transition-[stroke-dasharray,stroke-dashoffset] duration-300 ease-out motion-reduce:transition-none"
                  />
                </React.Fragment>
              ))}
            </g>
            <text
              x={center}
              y={center + 5}
              textAnchor="middle"
              className="fill-[#1F4036] text-[15px] font-bold tabular-nums"
            >
              {totalCount}
            </text>
          </svg>
        </div>

        <div className="min-w-0">
          <p className="text-[14px] font-bold text-[#1F4036]">
            Ingredientes por grupo
          </p>
          {activeItems.length === 0 ? (
            <p className="text-[13px] text-[#4A5A4E]">
              Sumá un plato para ver sus grupos
            </p>
          ) : (
            <div className="mt-1 flex flex-wrap gap-x-3 gap-y-1">
              {activeItems.map(({ group, count }) => (
                <span
                  key={group.id}
                  className="inline-flex items-center gap-1.5 text-[13px] font-bold text-[#1A2B26]"
                >
                  <span
                    aria-hidden="true"
                    className={`inline-block h-2.5 w-2.5 shrink-0 rounded-full ${
                      group.hasBorder ? 'border border-[#1F4036]' : ''
                    }`}
                    style={{ backgroundColor: group.color }}
                  />
                  <span>{group.label}</span>
                  <span className="tabular-nums text-[#4A5A4E]">({count})</span>
                </span>
              ))}
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <div
      className={`rounded-xl border border-[#1F4036]/25 bg-[#F8F4E4] p-4 sm:p-5 ${
        popping ? 'ring-complete-pop' : ''
      }`}
    >
      <div className="flex flex-col items-start gap-5 sm:flex-row sm:items-center">
        <div className="relative flex shrink-0 flex-col items-center">
          <svg
            width={svgSize}
            height={svgSize}
            viewBox={`0 0 ${svgSize} ${svgSize}`}
            role="img"
            aria-label={
              totalCount === 0
                ? 'Ingredientes por grupo: sin ingredientes de platos'
                : `Ingredientes por grupo: ${activeItems
                    .map((i) => `${i.group.label} ${i.count}`)
                    .join(', ')}`
            }
          >
            <g transform={`rotate(-90 ${center} ${center})`}>
              <circle
                cx={center}
                cy={center}
                r={radius}
                fill="none"
                stroke="#E6E8C8"
                strokeOpacity={0.55}
                strokeWidth={strokeWidth}
              />
              {segments.map((seg) => {
                const isSelected = selectedGroupFilter === seg.group.id;
                const dimmed =
                  selectedGroupFilter !== null && !isSelected;
                const activeWidth = isSelected ? strokeWidth + 4 : strokeWidth;

                return (
                  <g
                    key={seg.group.id}
                    role={onToggleGroupFilter ? 'button' : undefined}
                    tabIndex={onToggleGroupFilter ? 0 : undefined}
                    aria-pressed={onToggleGroupFilter ? isSelected : undefined}
                    aria-label={`${seg.group.label}: ${seg.count} ${
                      seg.count === 1 ? 'ingrediente' : 'ingredientes'
                    }. Tocá para filtrar`}
                    onClick={() => onToggleGroupFilter?.(seg.group.id)}
                    onKeyDown={(e) => {
                      if (
                        onToggleGroupFilter &&
                        (e.key === 'Enter' || e.key === ' ')
                      ) {
                        e.preventDefault();
                        onToggleGroupFilter(seg.group.id);
                      }
                    }}
                    className={
                      onToggleGroupFilter
                        ? 'cursor-pointer focus:outline-none'
                        : undefined
                    }
                    style={{ opacity: dimmed ? 0.35 : 1 }}
                  >
                    <title>
                      {seg.group.label}: {seg.count}
                    </title>
                    {seg.group.hasBorder && (
                      <circle
                        cx={center}
                        cy={center}
                        r={radius}
                        fill="none"
                        stroke="#1F4036"
                        strokeWidth={activeWidth}
                        strokeDasharray={`${seg.arcLength} ${circumference}`}
                        strokeDashoffset={seg.dashOffset}
                        className="transition-[stroke-dasharray,stroke-dashoffset,stroke-width,opacity] duration-300 ease-out motion-reduce:transition-none"
                      />
                    )}
                    <circle
                      cx={center}
                      cy={center}
                      r={radius}
                      fill="none"
                      stroke={seg.group.color}
                      strokeWidth={
                        seg.group.hasBorder ? activeWidth - 3 : activeWidth
                      }
                      strokeDasharray={`${seg.arcLength} ${circumference}`}
                      strokeDashoffset={seg.dashOffset}
                      className="transition-[stroke-dasharray,stroke-dashoffset,stroke-width,opacity] duration-300 ease-out motion-reduce:transition-none"
                    />
                  </g>
                );
              })}
            </g>
            <text
              x={center}
              y={center - 2}
              textAnchor="middle"
              className="fill-[#1F4036] text-[24px] font-bold tabular-nums"
            >
              {totalCount}
            </text>
            <text
              x={center}
              y={center + 16}
              textAnchor="middle"
              className="fill-[#4A5A4E] text-[12px] font-bold"
            >
              {totalCount === 1 ? 'ingrediente' : 'ingredientes'}
            </text>
          </svg>
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h5 className="font-display text-[19px] font-bold text-[#1F4036]">
              Ingredientes por grupo
            </h5>
            {selectedGroupFilter && onToggleGroupFilter && (
              <button
                type="button"
                onClick={() => onToggleGroupFilter(selectedGroupFilter)}
                className="min-h-[36px] rounded-md border border-[#932741] bg-[#FBE9C0] px-2.5 py-1 text-[14px] font-bold text-[#932741] hover:bg-[#932741] hover:text-white"
              >
                Mostrar todos
              </button>
            )}
          </div>

          {activeItems.length === 0 ? (
            <p className="mt-2 text-[16px] text-[#4A5A4E]">
              Sumá platos en el paso 2 para ver la distribución por grupo de
              alimentos.
            </p>
          ) : (
            <div className="mt-2.5 flex flex-wrap gap-2">
              {activeItems.map(({ group, count }) => {
                const isSelected = selectedGroupFilter === group.id;
                return (
                  <button
                    key={group.id}
                    type="button"
                    aria-pressed={isSelected}
                    onClick={() => onToggleGroupFilter?.(group.id)}
                    className={`inline-flex min-h-[44px] items-center gap-2 rounded-lg border px-3 py-1.5 text-left text-[15px] font-bold transition-colors ${
                      isSelected
                        ? 'border-[#1F4036] bg-[#1F4036] text-[#F8F4E4]'
                        : 'border-[#1F4036]/25 bg-[#E6E8C8]/45 text-[#1A2B26] hover:bg-[#FBE9C0]'
                    }`}
                  >
                    <span
                      aria-hidden="true"
                      className={`inline-block h-3.5 w-3.5 shrink-0 rounded-full ${
                        group.hasBorder ? 'border border-[#1F4036]' : ''
                      }`}
                      style={{ backgroundColor: group.color }}
                    />
                    <span>{group.label}</span>
                    <span
                      className={`tabular-nums ${
                        isSelected ? 'text-[#FBE9C0]' : 'text-[#4A5A4E]'
                      }`}
                    >
                      {count}
                    </span>
                  </button>
                );
              })}
            </div>
          )}

          <p className="mt-2.5 text-[14px] text-[#4A5A4E]">
            Cuenta ingredientes, no porciones. Tocá un grupo para filtrar la
            lista y tocalo de nuevo para ver todos.
          </p>

          {!CONFIG.ALIMENTOS_REVISADOS && hasTofuInList && (
            <p className="mt-2 text-[14px] text-[#4A5A4E]">
              {renderAnnotatedText(
                'Tofu en Cereales, papa y legumbres: [VERIFICAR] grupo del tofu.'
              )}
            </p>
          )}
        </div>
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

  // Estado Herramienta 1: Lista de compras digital (3 pasos)
  const [shopping, setShopping] = useState<ShoppingState>(
    () => loadShoppingState(storageKeys.SHOPPING).data
  );
  const [customInput, setCustomInput] = useState('');
  const [removedByApproachNotice, setRemovedByApproachNotice] = useState<
    string[]
  >([]);
  const [confirmClearShopping, setConfirmClearShopping] = useState(false);
  const [selectedGroupFilter, setSelectedGroupFilter] =
    useState<FoodGroupId | null>(null);
  const [dishRingPulse, setDishRingPulse] = useState(0);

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
  const [storageError, setStorageError] = useState<boolean>(() => {
    const checkShopping = loadShoppingState(storageKeys.SHOPPING);
    const checkSymptoms = loadSymptomEntries(storageKeys.SYMPTOMS);
    return checkShopping.error || checkSymptoms.error;
  });
  const [savedNoticeCount, setSavedNoticeCount] = useState(0);

  // Recargar datos locales al cambiar de cuenta en el mismo dispositivo
  useEffect(() => {
    const nextKeys = getStorageKeys(userScopeId);
    const loadedShopping = loadShoppingState(nextKeys.SHOPPING);
    const loadedSymptoms = loadSymptomEntries(nextKeys.SYMPTOMS);
    setShopping(loadedShopping.data);
    setSymptomEntries(loadedSymptoms.data);
    setStorageError(loadedShopping.error || loadedSymptoms.error);
    setRemovedByApproachNotice([]);
    setConfirmClearShopping(false);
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
        setShopping((prev) => (prev.step === 1 ? prev : { ...prev, step: 1 }));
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

  const persistShopping = (next: ShoppingState) => {
    setShopping(next);
    const ok = safeSaveToStorage(storageKeys.SHOPPING, next);
    if (!ok) {
      setStorageError(true);
    } else {
      setStorageError(false);
      setSavedNoticeCount((c) => c + 1);
    }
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

  const effectiveApproaches = useMemo(
    () => getEffectiveApproachSet(shopping.approaches),
    [shopping.approaches]
  );

  const excludedTags = useMemo(
    () => getExcludedTags(effectiveApproaches),
    [effectiveApproaches]
  );

  // Mapa de platos adaptados según enfoques vigentes
  const adaptedDishMap = useMemo(() => {
    const map = new Map<string, AdaptedDish>();
    for (const dish of CONFIG.PLATOS) {
      const adapted = adaptDishForApproaches(
        dish,
        effectiveApproaches,
        excludedTags
      );
      if (adapted) {
        map.set(dish.id, adapted);
      }
    }
    return map;
  }, [effectiveApproaches, excludedTags]);

  const applyApproachChange = (nextApproaches: ApproachId[]) => {
    const eff = getEffectiveApproachSet(nextApproaches);
    const excl = getExcludedTags(eff);
    const nextAdaptedById = new Map<string, AdaptedDish>();

    for (const dish of CONFIG.PLATOS) {
      const adapted = adaptDishForApproaches(dish, eff, excl);
      if (adapted) {
        nextAdaptedById.set(dish.id, adapted);
      }
    }

    const removedDishNames = new Set<string>();
    const nextSelectedDishes = shopping.selectedDishes.filter((entry) => {
      const adapted = nextAdaptedById.get(entry.dishId);
      if (adapted && adapted.dish.meals.includes(entry.meal)) {
        return true;
      }
      const dishMeta = CONFIG.PLATOS.find((d) => d.id === entry.dishId);
      if (dishMeta) {
        removedDishNames.add(dishMeta.name);
      }
      return false;
    });

    const survivingFoodKeys = new Set<string>();
    for (const entry of nextSelectedDishes) {
      const adapted = nextAdaptedById.get(entry.dishId);
      if (adapted) {
        for (const ing of adapted.ingredients) {
          survivingFoodKeys.add(`food:${ing.canonicalKey}`);
        }
      }
    }

    const customItemKeySet = new Set(
      shopping.customItems.map((c) => `custom:${c.id}`)
    );

    const nextCheckedKeys = shopping.checkedKeys.filter(
      (k) => survivingFoodKeys.has(k) || customItemKeySet.has(k)
    );

    setRemovedByApproachNotice(Array.from(removedDishNames));

    persistShopping({
      ...shopping,
      approaches: nextApproaches,
      selectedDishes: nextSelectedDishes,
      checkedKeys: nextCheckedKeys,
    });

    if (tourState === 2) {
      setTourState(3);
    }
  };

  const handleToggleApproach = (approachId: ApproachId) => {
    const exists = shopping.approaches.includes(approachId);
    const nextApproaches = exists
      ? shopping.approaches.filter((a) => a !== approachId)
      : [...shopping.approaches, approachId];
    applyApproachChange(nextApproaches);
  };

  const handleSelectNinguno = () => {
    applyApproachChange([]);
  };

  const handleSetShoppingStep = (nextStep: ShoppingStep) => {
    persistShopping({ ...shopping, step: nextStep });
  };

  const handleToggleMeal = (mealCode: MealCode) => {
    const exists = shopping.meals.includes(mealCode);
    const nextMeals = exists
      ? shopping.meals.filter((m) => m !== mealCode)
      : [...shopping.meals, mealCode];
    persistShopping({ ...shopping, meals: nextMeals });
  };

  const isDishSelectedForMeal = (meal: MealCode, dishId: string): boolean => {
    return shopping.selectedDishes.some(
      (e) => e.meal === meal && e.dishId === dishId
    );
  };

  const handleToggleDishForMeal = (meal: MealCode, dishId: string) => {
    const exists = isDishSelectedForMeal(meal, dishId);
    const nextDishes = exists
      ? shopping.selectedDishes.filter(
          (e) => !(e.meal === meal && e.dishId === dishId)
        )
      : [...shopping.selectedDishes, { meal, dishId }];

    const activeFoodKeys = new Set<string>();
    for (const entry of nextDishes) {
      const adapted = adaptedDishMap.get(entry.dishId);
      if (adapted) {
        for (const ing of adapted.ingredients) {
          activeFoodKeys.add(`food:${ing.canonicalKey}`);
        }
      }
    }
    const customItemKeySet = new Set(
      shopping.customItems.map((c) => `custom:${c.id}`)
    );
    const nextCheckedKeys = shopping.checkedKeys.filter(
      (k) => activeFoodKeys.has(k) || customItemKeySet.has(k)
    );

    persistShopping({
      ...shopping,
      selectedDishes: nextDishes,
      checkedKeys: nextCheckedKeys,
    });
    setDishRingPulse((p) => p + 1);
  };

  const handleAddCustomShoppingItem = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = customInput.trim();
    if (!cleaned) return;
    const newItem: CustomShoppingItem = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      text: cleaned,
    };
    persistShopping({
      ...shopping,
      customItems: [...shopping.customItems, newItem],
    });
    setCustomInput('');
  };

  const handleToggleOwned = (itemKey: string) => {
    const exists = shopping.checkedKeys.includes(itemKey);
    const nextCheckedKeys = exists
      ? shopping.checkedKeys.filter((k) => k !== itemKey)
      : [...shopping.checkedKeys, itemKey];
    persistShopping({
      ...shopping,
      checkedKeys: nextCheckedKeys,
    });
  };

  const handleRemoveCustomItem = (itemKey: string) => {
    if (!itemKey.startsWith('custom:')) return;
    const customId = itemKey.slice(7);
    persistShopping({
      ...shopping,
      customItems: shopping.customItems.filter((c) => c.id !== customId),
      checkedKeys: shopping.checkedKeys.filter((k) => k !== itemKey),
    });
  };

  const confirmAndClearShopping = () => {
    setShopping(DEFAULT_SHOPPING_STATE);
    setCustomInput('');
    setRemovedByApproachNotice([]);
    setSelectedGroupFilter(null);
    setConfirmClearShopping(false);
    const ok = safeRemoveFromStorage(storageKeys.SHOPPING);
    if (!ok) {
      setStorageError(true);
    } else {
      setStorageError(false);
      setSavedNoticeCount((c) => c + 1);
    }
  };

  // Deduplicación de ingredientes sumados desde los platos del Paso 2 para Paso 3 y anillo por grupo
  const { step3Items, groupCounts, totalGroupedCount, hasTofuInList } =
    useMemo(() => {
      const mealOrder: MealCode[] = ['D', 'A', 'M', 'C'];
      const mealLabelByCode = new Map(
        CONFIG.ALIMENTOS.meals.map((m) => [m.code, m.label])
      );

      const groupedByKey = new Map<
        string,
        {
          name: string;
          group: FoodGroupId | null;
          mealSet: Set<MealCode>;
          isTofu: boolean;
        }
      >();

      for (const entry of shopping.selectedDishes) {
        const adapted = adaptedDishMap.get(entry.dishId);
        if (!adapted) continue;

        for (const ing of adapted.ingredients) {
          const existing = groupedByKey.get(ing.canonicalKey);
          if (existing) {
            existing.mealSet.add(entry.meal);
          } else {
            groupedByKey.set(ing.canonicalKey, {
              name: ing.name,
              group: ing.group,
              mealSet: new Set<MealCode>([entry.meal]),
              isTofu: ing.canonicalKey === 'sub-tofu',
            });
          }
        }
      }

      const countsByGroup = new Map<FoodGroupId, number>(
        CONFIG.ALIMENTOS.foodGroups.map((g) => [g.id, 0])
      );
      let tofuFound = false;

      const dishRows = Array.from(groupedByKey.entries()).map(
        ([canonicalKey, data]) => {
          if (data.group !== null) {
            countsByGroup.set(
              data.group,
              (countsByGroup.get(data.group) || 0) + 1
            );
          }
          if (data.isTofu) {
            tofuFound = true;
          }
          const orderedMealLabels = mealOrder
            .filter((m) => data.mealSet.has(m))
            .map((m) => mealLabelByCode.get(m) || m);
          const itemKey = `food:${canonicalKey}`;
          return {
            itemKey,
            name: data.name,
            group: data.group,
            mealLabels: orderedMealLabels,
            isCustom: false,
            isTofu: data.isTofu,
            checked: shopping.checkedKeys.includes(itemKey),
          };
        }
      );

      const customRows = shopping.customItems.map((c) => {
        const itemKey = `custom:${c.id}`;
        return {
          itemKey,
          name: c.text,
          group: null as FoodGroupId | null,
          mealLabels: ['Ítem propio'],
          isCustom: true,
          isTofu: false,
          checked: shopping.checkedKeys.includes(itemKey),
        };
      });

      const computedGroupCounts: GroupCountItem[] =
        CONFIG.ALIMENTOS.foodGroups.map((group) => ({
          group,
          count: countsByGroup.get(group.id) || 0,
        }));

      const totalInGroups = computedGroupCounts.reduce(
        (acc, g) => acc + g.count,
        0
      );

      return {
        step3Items: [...dishRows, ...customRows],
        groupCounts: computedGroupCounts,
        totalGroupedCount: totalInGroups,
        hasTofuInList: tofuFound,
      };
    }, [
      adaptedDishMap,
      shopping.checkedKeys,
      shopping.customItems,
      shopping.selectedDishes,
    ]);

  // Limpiar el filtro de grupo si ese grupo dejó de tener ingredientes
  useEffect(() => {
    if (!selectedGroupFilter) return;
    const stillHasItems = groupCounts.some(
      (g) => g.group.id === selectedGroupFilter && g.count > 0
    );
    if (!stillHasItems) {
      setSelectedGroupFilter(null);
    }
  }, [groupCounts, selectedGroupFilter]);

  const handleToggleGroupFilter = (groupId: FoodGroupId) => {
    setSelectedGroupFilter((prev) => (prev === groupId ? null : groupId));
  };

  const toBuyItems = step3Items.filter((item) => !item.checked);
  const ownedItems = step3Items.filter((item) => item.checked);

  const visibleToBuyItems = selectedGroupFilter
    ? toBuyItems.filter((item) => item.group === selectedGroupFilter)
    : toBuyItems;
  const visibleOwnedItems = selectedGroupFilter
    ? ownedItems.filter((item) => item.group === selectedGroupFilter)
    : ownedItems;

  const activeFilterLabel = selectedGroupFilter
    ? FOOD_GROUP_MAP.get(selectedGroupFilter)?.label || ''
    : '';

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

  const shoppingStepLabels: { step: ShoppingStep; label: string }[] = [
    { step: 1, label: 'Enfoque' },
    { step: 2, label: 'Comidas' },
    { step: 3, label: 'Tu lista' },
  ];

  const selectedApproachesWithNotes = CONFIG.ALIMENTOS.approaches.filter(
    (a) => shopping.approaches.includes(a.id) && a.note.trim().length > 0
  );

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
                      Lista de compras digital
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
                      Paso {shopping.step} de 3 · {shopping.selectedDishes.length}{' '}
                      platos sumados · {step3Items.length} en tu lista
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

                {!confirmClearShopping ? (
                  <button
                    type="button"
                    onClick={() => setConfirmClearShopping(true)}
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
                      onClick={confirmAndClearShopping}
                      className="min-h-[48px] rounded-md bg-[#B3261E] px-3.5 py-1.5 text-[17px] font-bold text-white"
                    >
                      Sí, borrar
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmClearShopping(false)}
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
                  body="Recargá la página y vas a ver que tus elecciones y anotaciones siguen ahí."
                  onPrev={() => setTourState(2)}
                  onNext={() => setTourState('done')}
                  onExit={() => setTourState(null)}
                />
              )}

              {/* Barra de avance de tres puntos + navegación libre */}
              <div className="mt-6 flex flex-col gap-3 rounded-xl border border-[#1F4036]/15 bg-[#E6E8C8]/45 p-4 sm:flex-row sm:items-center sm:justify-between">
                <nav
                  aria-label="Pasos de la lista de compras"
                  className="flex flex-wrap items-center gap-2"
                >
                  {shoppingStepLabels.map((item, idx) => {
                    const isCurrent = shopping.step === item.step;
                    const isDone = shopping.step > item.step;
                    return (
                      <React.Fragment key={item.step}>
                        <button
                          type="button"
                          onClick={() => handleSetShoppingStep(item.step)}
                          aria-current={isCurrent ? 'step' : undefined}
                          className={`inline-flex min-h-[48px] items-center gap-2 rounded-lg border px-3.5 py-2 text-[17px] font-bold transition-colors ${
                            isCurrent
                              ? 'border-[#1F4036] bg-[#1F4036] text-[#F8F4E4]'
                              : isDone
                              ? 'border-[#5F6B31] bg-[#E6E8C8] text-[#1A2B26] hover:bg-[#FBE9C0]'
                              : 'border-[#1F4036]/30 bg-[#F8F4E4] text-[#1A2B26] hover:bg-[#FBE9C0]/60'
                          }`}
                        >
                          <span
                            aria-hidden="true"
                            className={`flex h-6 w-6 items-center justify-center rounded-full text-[15px] font-bold tabular-nums ${
                              isCurrent
                                ? 'bg-[#FBE9C0] text-[#1A2B26]'
                                : isDone
                                ? 'bg-[#5F6B31] text-white'
                                : 'border border-[#1F4036]/40 bg-[#F8F4E4] text-[#1F4036]'
                            }`}
                          >
                            {item.step}
                          </span>
                          <span>{item.label}</span>
                        </button>
                        {idx < shoppingStepLabels.length - 1 && (
                          <span
                            aria-hidden="true"
                            className="hidden h-0.5 w-4 bg-[#1F4036]/30 sm:inline-block"
                          />
                        )}
                      </React.Fragment>
                    );
                  })}
                </nav>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={shopping.step === 1}
                    onClick={() =>
                      handleSetShoppingStep(
                        (shopping.step - 1) as ShoppingStep
                      )
                    }
                    className="inline-flex min-h-[48px] items-center gap-1 rounded-lg border border-[#1F4036]/35 bg-[#F8F4E4] px-4 py-2 text-[17px] font-bold text-[#1F4036] hover:bg-[#E6E8C8] disabled:cursor-not-allowed disabled:opacity-45"
                  >
                    <ChevronLeft className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>Anterior</span>
                  </button>
                  <button
                    type="button"
                    disabled={shopping.step === 3}
                    onClick={() =>
                      handleSetShoppingStep(
                        (shopping.step + 1) as ShoppingStep
                      )
                    }
                    className="inline-flex min-h-[48px] items-center gap-1 rounded-lg bg-[#B4500F] px-4 py-2 text-[17px] font-bold text-white hover:bg-[#932741] disabled:cursor-not-allowed disabled:opacity-45"
                  >
                    <span>Siguiente</span>
                    <ChevronRight className="h-4 w-4 shrink-0" aria-hidden="true" />
                  </button>
                </div>
              </div>

              {/* Aviso si al cambiar enfoques se quitaron platos ya elegidos */}
              {removedByApproachNotice.length > 0 && (
                <div
                  role="status"
                  className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border-2 border-[#B4500F] bg-[#FBE9C0] p-4 text-[#1A2B26]"
                >
                  <p className="text-[17px] leading-[1.6]">
                    <span className="font-bold">
                      Se recalcularon tus platos por el cambio de enfoques.
                    </span>{' '}
                    Se quitaron: {removedByApproachNotice.join(', ')}.
                  </p>
                  <button
                    type="button"
                    onClick={() => setRemovedByApproachNotice([])}
                    className="min-h-[48px] rounded-lg border border-[#1F4036]/40 bg-[#F8F4E4] px-4 py-2 text-[17px] font-bold text-[#1F4036] hover:bg-[#E6E8C8]"
                  >
                    Cerrar aviso
                  </button>
                </div>
              )}

              {/* PASO 1: Elegí tu enfoque */}
              {shopping.step === 1 && (
                <div
                  ref={shoppingStep1Ref}
                  className={`mt-6 rounded-xl p-1 ${
                    tourState === 2 ? 'ring-4 ring-[#932741]/60 bg-[#FBE9C0]/30 p-3' : ''
                  }`}
                >
                  <h4 className="font-display text-[22px] font-bold text-[#1F4036]">
                    Paso 1 · Elegí tu enfoque
                  </h4>
                  <p className="mt-1.5 text-[17px] leading-[1.6] text-[#4A5A4E]">
                    Elegí uno o varios.
                  </p>

                  <div
                    role="group"
                    aria-label="Enfoques para adaptar los platos"
                    className="mt-4 flex flex-wrap gap-2.5"
                  >
                    {CONFIG.ALIMENTOS.approaches.map((approach) => {
                      const active = shopping.approaches.includes(approach.id);
                      return (
                        <button
                          key={approach.id}
                          type="button"
                          aria-pressed={active}
                          onClick={() => handleToggleApproach(approach.id)}
                          className={`inline-flex min-h-[48px] items-center gap-2 rounded-lg border px-4 py-2 text-[17px] font-bold transition-colors ${
                            active
                              ? 'border-[#932741] bg-[#932741] text-white'
                              : 'border-[#1F4036]/35 bg-[#F8F4E4] text-[#1A2B26] hover:bg-[#E6E8C8]'
                          }`}
                        >
                          {active && (
                            <Check className="h-4 w-4 shrink-0" aria-hidden="true" />
                          )}
                          <span>{approach.label}</span>
                        </button>
                      );
                    })}

                    <button
                      type="button"
                      aria-pressed={shopping.approaches.length === 0}
                      onClick={handleSelectNinguno}
                      className={`inline-flex min-h-[48px] items-center gap-2 rounded-lg border px-4 py-2 text-[17px] font-bold transition-colors ${
                        shopping.approaches.length === 0
                          ? 'border-[#1F4036] bg-[#1F4036] text-[#F8F4E4]'
                          : 'border-[#1F4036]/35 bg-[#F8F4E4] text-[#1A2B26] hover:bg-[#E6E8C8]'
                      }`}
                    >
                      {shopping.approaches.length === 0 && (
                        <Check className="h-4 w-4 shrink-0" aria-hidden="true" />
                      )}
                      <span>Ninguno</span>
                    </button>
                  </div>

                  {selectedApproachesWithNotes.length > 0 && (
                    <div className="mt-5 space-y-3">
                      {selectedApproachesWithNotes.map((approach) => (
                        <div
                          key={approach.id}
                          className="rounded-xl border border-[#1F4036]/25 bg-[#E6E8C8]/55 p-4"
                        >
                          <p className="text-[17px] font-bold text-[#1F4036]">
                            {approach.label}
                          </p>
                          <p className="mt-1 text-[17px] leading-[1.6] text-[#1A2B26]">
                            {renderAnnotatedText(approach.note)}
                          </p>
                        </div>
                      ))}
                    </div>
                  )}

                  {tourState === 2 && (
                    <TourBalloon
                      step={2}
                      title="Elegí tu enfoque"
                      body="Tildá uno o varios enfoques (o dejá Ninguno) para adaptar los platos, o avanzá con Siguiente."
                      onPrev={() => setTourState(1)}
                      onNext={() => setTourState(3)}
                      onExit={() => setTourState(null)}
                    />
                  )}
                </div>
              )}

              {/* PASO 2: Elegí tus comidas */}
              {shopping.step === 2 && (
                <div className="mt-6">
                  <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                    <div>
                      <h4 className="font-display text-[22px] font-bold text-[#1F4036]">
                        Paso 2 · Elegí tus comidas
                      </h4>
                      <p className="mt-1 text-[17px] text-[#4A5A4E]">
                        Tildá las comidas que querés planificar y sumá los
                        platos adaptados a tu lista.
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-3">
                      <p className="rounded-lg border border-[#1F4036]/25 bg-[#FBE9C0] px-3.5 py-2 text-[17px] font-bold tabular-nums text-[#1A2B26]">
                        Platos sumados: {shopping.selectedDishes.length}
                      </p>
                      <IngredientsGroupDonut
                        size="sm"
                        items={groupCounts}
                        totalCount={totalGroupedCount}
                        pulseCounter={dishRingPulse}
                      />
                    </div>
                  </div>

                  <div
                    role="group"
                    aria-label="Comidas del día"
                    className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-4"
                  >
                    {CONFIG.ALIMENTOS.meals.map((meal) => {
                      const active = shopping.meals.includes(meal.code);
                      return (
                        <button
                          key={meal.code}
                          type="button"
                          aria-pressed={active}
                          onClick={() => handleToggleMeal(meal.code)}
                          className={`inline-flex min-h-[48px] items-center justify-center gap-2 rounded-lg border px-4 py-2 text-[17px] font-bold transition-colors ${
                            active
                              ? 'border-[#1F4036] bg-[#1F4036] text-[#F8F4E4]'
                              : 'border-[#1F4036]/35 bg-[#F8F4E4] text-[#1A2B26] hover:bg-[#E6E8C8]'
                          }`}
                        >
                          {active && (
                            <Check className="h-4 w-4 shrink-0" aria-hidden="true" />
                          )}
                          <span>{meal.label}</span>
                        </button>
                      );
                    })}
                  </div>

                  {shopping.meals.length === 0 ? (
                    <p className="mt-6 rounded-xl border border-[#1F4036]/20 bg-[#E6E8C8]/40 p-5 text-[17px] text-[#4A5A4E]">
                      Todavía no tildaste ninguna comida. Elegí Desayuno,
                      Almuerzo, Merienda o Cena para ver los platos disponibles.
                    </p>
                  ) : (
                    <div className="mt-6 space-y-6">
                      {CONFIG.ALIMENTOS.meals.filter((m) =>
                        shopping.meals.includes(m.code)
                      ).map((meal) => {
                        const adaptedDishesForMeal = CONFIG.PLATOS.filter((d) =>
                          d.meals.includes(meal.code)
                        )
                          .map((d) => adaptedDishMap.get(d.id) || null)
                          .filter((item): item is AdaptedDish => item !== null);

                        const mealSelectedCount =
                          shopping.selectedDishes.filter(
                            (e) => e.meal === meal.code
                          ).length;

                        return (
                          <section
                            key={meal.code}
                            aria-labelledby={`meal-heading-${meal.code}`}
                            className="rounded-xl border-2 border-[#1F4036]/25 bg-[#F8F4E4] p-4 sm:p-6"
                          >
                            <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-[#1F4036]/15 pb-3">
                              <h5
                                id={`meal-heading-${meal.code}`}
                                className="font-display text-[21px] font-bold text-[#1F4036]"
                              >
                                {meal.label}
                              </h5>
                              <span className="text-[17px] font-bold tabular-nums text-[#4A5A4E]">
                                {mealSelectedCount} sumados
                              </span>
                            </div>

                            {adaptedDishesForMeal.length === 0 ? (
                              <p className="mt-4 rounded-lg border border-[#1F4036]/20 bg-[#FBE9C0] p-4 text-[17px] font-bold text-[#1A2B26]">
                                Con estos enfoques no hay platos cargados para
                                esta comida. Probá con otra combinación.
                              </p>
                            ) : (
                              <ul className="mt-4 space-y-3">
                                {adaptedDishesForMeal.map(
                                  ({ dish, ingredients }) => {
                                    const checked = isDishSelectedForMeal(
                                      meal.code,
                                      dish.id
                                    );
                                    return (
                                      <li
                                        key={`${meal.code}-${dish.id}`}
                                        className={`flex flex-col gap-3 rounded-xl border px-4 py-3 transition-colors sm:flex-row sm:items-start sm:justify-between ${
                                          checked
                                            ? 'border-[#5F6B31] bg-[#E6E8C8]/65'
                                            : 'border-[#1F4036]/20 bg-[#F8F4E4]'
                                        }`}
                                      >
                                        <label className="flex min-h-[48px] flex-1 cursor-pointer items-start gap-3">
                                          <input
                                            type="checkbox"
                                            checked={checked}
                                            onChange={() =>
                                              handleToggleDishForMeal(
                                                meal.code,
                                                dish.id
                                              )
                                            }
                                            className={`mt-1 h-5 w-5 shrink-0 accent-[#1F4036] ${
                                              checked ? 'check-pop' : ''
                                            }`}
                                          />
                                          <div className="min-w-0 flex-1">
                                            <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                                              <span className="font-display text-[19px] font-bold text-[#1F4036]">
                                                {dish.name}
                                              </span>
                                              <span className="text-[15px] font-bold text-[#932741]">
                                                Sumar a mi lista
                                              </span>
                                            </div>

                                            <p className="mt-1.5 flex flex-wrap items-center gap-x-1.5 gap-y-1 text-[16px] leading-[1.5] text-[#1A2B26]">
                                              {ingredients.map((ing, ingIdx) => (
                                                <React.Fragment
                                                  key={`${dish.id}-${ing.canonicalKey}-${ingIdx}`}
                                                >
                                                  {ingIdx > 0 && (
                                                    <span
                                                      aria-hidden="true"
                                                      className="text-[#4A5A4E]"
                                                    >
                                                      ·
                                                    </span>
                                                  )}
                                                  <span className="inline-flex flex-wrap items-center gap-1">
                                                    {ing.adapted && (
                                                      <span className="inline-block rounded bg-[#932741] px-1.5 py-0.5 text-[13px] font-bold text-white">
                                                        Adaptado
                                                      </span>
                                                    )}
                                                    <span
                                                      className={
                                                        ing.adapted
                                                          ? 'font-bold text-[#932741]'
                                                          : 'text-[#4A5A4E]'
                                                      }
                                                    >
                                                      {ing.name}
                                                    </span>
                                                    {!CONFIG.ALIMENTOS_REVISADOS &&
                                                      ing.canonicalKey ===
                                                        'sub-tofu' && (
                                                        <span className="text-[13px]">
                                                          {renderAnnotatedText(
                                                            '[VERIFICAR] grupo del tofu'
                                                          )}
                                                        </span>
                                                      )}
                                                  </span>
                                                </React.Fragment>
                                              ))}
                                            </p>
                                          </div>
                                        </label>

                                        <DishDistributionPanel
                                          dish={dish}
                                          ingredients={ingredients}
                                        />
                                      </li>
                                    );
                                  }
                                )}
                              </ul>
                            )}
                          </section>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}

              {/* PASO 3: Tu lista */}
              {shopping.step === 3 && (
                <div className="mt-6">
                  <div className="flex flex-wrap items-baseline justify-between gap-3">
                    <h4 className="font-display text-[22px] font-bold text-[#1F4036]">
                      Paso 3 · Tu lista
                    </h4>
                    <p className="rounded-lg border border-[#1F4036]/30 bg-[#FBE9C0] px-4 py-2 text-[17px] font-bold tabular-nums text-[#1A2B26]">
                      Te faltan {toBuyItems.length} de {step3Items.length}
                    </p>
                  </div>

                  {/* Gráfico interactivo grande: Ingredientes por grupo */}
                  <div className="mt-4">
                    <IngredientsGroupDonut
                      size="lg"
                      items={groupCounts}
                      totalCount={totalGroupedCount}
                      pulseCounter={dishRingPulse}
                      selectedGroupFilter={selectedGroupFilter}
                      onToggleGroupFilter={handleToggleGroupFilter}
                      hasTofuInList={hasTofuInList}
                    />
                  </div>

                  {/* Notas de cada enfoque tildado que tenga nota, arriba de la lista */}
                  {selectedApproachesWithNotes.length > 0 && (
                    <div className="mt-4 space-y-2.5">
                      {selectedApproachesWithNotes.map((approach) => (
                        <div
                          key={approach.id}
                          className="rounded-xl border border-[#1F4036]/25 bg-[#E6E8C8]/55 p-3.5"
                        >
                          <p className="text-[17px] font-bold text-[#1F4036]">
                            {approach.label}
                          </p>
                          <p className="mt-1 text-[17px] leading-[1.6] text-[#1A2B26]">
                            {renderAnnotatedText(approach.note)}
                          </p>
                        </div>
                      ))}
                    </div>
                  )}

                  {selectedGroupFilter && (
                    <div
                      role="status"
                      className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#1F4036] bg-[#FBE9C0] px-4 py-2.5 text-[16px] font-bold text-[#1A2B26]"
                    >
                      <span>
                        Filtrando por grupo: {activeFilterLabel}
                      </span>
                      <button
                        type="button"
                        onClick={() => setSelectedGroupFilter(null)}
                        className="min-h-[40px] rounded-md border border-[#1F4036]/40 bg-[#F8F4E4] px-3 py-1 text-[15px] font-bold text-[#1F4036] hover:bg-[#E6E8C8]"
                      >
                        Ver todos los ingredientes
                      </button>
                    </div>
                  )}

                  {/* Agregar ítems propios */}
                  <form
                    onSubmit={handleAddCustomShoppingItem}
                    className="mt-5 flex flex-col gap-3 sm:flex-row sm:items-end"
                  >
                    <div className="flex-1">
                      <label
                        htmlFor="shopping-custom-item"
                        className="mb-1.5 block text-[17px] font-bold text-[#1A2B26]"
                      >
                        Agregar ítem propio
                      </label>
                      <input
                        id="shopping-custom-item"
                        type="text"
                        value={customInput}
                        onChange={(e) => setCustomInput(e.target.value)}
                        placeholder="Escribí un alimento o producto para sumar a tu lista"
                        className="min-h-[48px] w-full rounded-lg border border-[#1F4036]/40 bg-[#F8F4E4] px-3.5 py-2 text-[17px] text-[#1A2B26] placeholder:text-[#4A5A4E]"
                      />
                    </div>
                    <button
                      type="submit"
                      className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-lg bg-[#5F6B31] px-5 py-2.5 text-[17px] font-bold text-white hover:bg-[#1F4036]"
                    >
                      <Plus className="h-5 w-5 shrink-0" aria-hidden="true" />
                      <span>Agregar</span>
                    </button>
                  </form>

                  <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-2">
                    {/* Zona 1: Para comprar */}
                    <section
                      aria-labelledby="lista-para-comprar-heading"
                      className="rounded-xl border border-[#1F4036]/25 bg-[#F8F4E4] p-4 sm:p-5"
                    >
                      <div className="flex items-baseline justify-between border-b border-[#1F4036]/15 pb-2">
                        <h5
                          id="lista-para-comprar-heading"
                          className="font-display text-[20px] font-bold text-[#1F4036]"
                        >
                          Para comprar
                        </h5>
                        <span className="text-[17px] font-bold tabular-nums text-[#4A5A4E]">
                          {visibleToBuyItems.length}
                        </span>
                      </div>

                      {visibleToBuyItems.length === 0 ? (
                        <p className="mt-4 text-[17px] text-[#4A5A4E]">
                          {selectedGroupFilter
                            ? `No hay ingredientes por comprar en ${activeFilterLabel}.`
                            : step3Items.length === 0
                            ? 'Todavía no sumaste platos. Volvé al paso 2 o agregá un ítem propio.'
                            : 'Ya marcaste todo como disponible en casa.'}
                        </p>
                      ) : (
                        <ul className="mt-3 space-y-2">
                          {visibleToBuyItems.map((item) => {
                            const grpMeta = item.group
                              ? FOOD_GROUP_MAP.get(item.group)
                              : null;
                            return (
                              <li
                                key={item.itemKey}
                                className="flex items-center justify-between gap-2 rounded-lg bg-[#E6E8C8]/65 px-3 py-1.5"
                              >
                                <label className="flex min-h-[48px] flex-1 cursor-pointer items-center gap-3 py-1">
                                  <input
                                    type="checkbox"
                                    checked={false}
                                    onChange={() =>
                                      handleToggleOwned(item.itemKey)
                                    }
                                    className="h-5 w-5 shrink-0 accent-[#1F4036]"
                                  />
                                  <div className="flex flex-1 flex-wrap items-center gap-2">
                                    {grpMeta && (
                                      <span
                                        aria-hidden="true"
                                        title={grpMeta.label}
                                        className={`inline-block h-3 w-3 shrink-0 rounded-full ${
                                          grpMeta.hasBorder
                                            ? 'border border-[#1F4036]'
                                            : ''
                                        }`}
                                        style={{
                                          backgroundColor: grpMeta.color,
                                        }}
                                      />
                                    )}
                                    <span className="text-[17px] font-bold text-[#1A2B26]">
                                      {item.name}
                                    </span>
                                    {item.mealLabels.map((lbl) => (
                                      <span
                                        key={lbl}
                                        className="inline-block rounded border border-[#1F4036]/25 bg-[#F8F4E4] px-2 py-0.5 text-[14px] font-bold text-[#1F4036]"
                                      >
                                        {lbl}
                                      </span>
                                    ))}
                                    <span className="text-[14px] text-[#4A5A4E]">
                                      · Ya lo tengo
                                    </span>
                                  </div>
                                </label>
                                {item.isCustom && (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      handleRemoveCustomItem(item.itemKey)
                                    }
                                    aria-label={`Quitar ${item.name}`}
                                    className="inline-flex min-h-[48px] min-w-[48px] items-center justify-center rounded-md text-[#4A5A4E] hover:bg-[#FBE9C0] hover:text-[#1A2B26]"
                                  >
                                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                                  </button>
                                )}
                              </li>
                            );
                          })}
                        </ul>
                      )}
                    </section>

                    {/* Zona 2: Ya lo tengo en casa */}
                    <section
                      aria-labelledby="lista-en-casa-heading"
                      className="rounded-xl border border-[#1F4036]/25 bg-[#E6E8C8]/30 p-4 sm:p-5"
                    >
                      <div className="flex items-baseline justify-between border-b border-[#1F4036]/15 pb-2">
                        <h5
                          id="lista-en-casa-heading"
                          className="font-display text-[20px] font-bold text-[#1F4036]"
                        >
                          Ya lo tengo en casa
                        </h5>
                        <span className="text-[17px] font-bold tabular-nums text-[#4A5A4E]">
                          {visibleOwnedItems.length}
                        </span>
                      </div>

                      {visibleOwnedItems.length === 0 ? (
                        <p className="mt-4 text-[17px] text-[#4A5A4E]">
                          {selectedGroupFilter
                            ? `No hay ingredientes en casa de ${activeFilterLabel}.`
                            : 'Cuando tildes Ya lo tengo, los ingredientes pasan acá.'}
                        </p>
                      ) : (
                        <ul className="mt-3 space-y-2">
                          {visibleOwnedItems.map((item) => {
                            const grpMeta = item.group
                              ? FOOD_GROUP_MAP.get(item.group)
                              : null;
                            return (
                              <li
                                key={item.itemKey}
                                className="flex items-center justify-between gap-2 rounded-lg bg-[#F8F4E4] px-3 py-1.5"
                              >
                                <label className="flex min-h-[48px] flex-1 cursor-pointer items-center gap-3 py-1">
                                  <input
                                    type="checkbox"
                                    checked={true}
                                    onChange={() =>
                                      handleToggleOwned(item.itemKey)
                                    }
                                    className="check-pop h-5 w-5 shrink-0 accent-[#1F4036]"
                                  />
                                  <div className="flex flex-1 flex-wrap items-center gap-2">
                                    {grpMeta && (
                                      <span
                                        aria-hidden="true"
                                        title={grpMeta.label}
                                        className={`inline-block h-3 w-3 shrink-0 rounded-full ${
                                          grpMeta.hasBorder
                                            ? 'border border-[#1F4036]'
                                            : ''
                                        }`}
                                        style={{
                                          backgroundColor: grpMeta.color,
                                        }}
                                      />
                                    )}
                                    <span className="strike-animate text-[17px] text-[#4A5A4E]">
                                      {item.name}
                                    </span>
                                    {item.mealLabels.map((lbl) => (
                                      <span
                                        key={lbl}
                                        className="inline-block rounded border border-[#1F4036]/20 bg-[#E6E8C8]/60 px-2 py-0.5 text-[14px] text-[#4A5A4E]"
                                      >
                                        {lbl}
                                      </span>
                                    ))}
                                  </div>
                                </label>
                                {item.isCustom && (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      handleRemoveCustomItem(item.itemKey)
                                    }
                                    aria-label={`Quitar ${item.name}`}
                                    className="inline-flex min-h-[48px] min-w-[48px] items-center justify-center rounded-md text-[#4A5A4E] hover:bg-[#FBE9C0] hover:text-[#1A2B26]"
                                  >
                                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                                  </button>
                                )}
                              </li>
                            );
                          })}
                        </ul>
                      )}
                    </section>
                  </div>
                </div>
              )}

              {/* Pie de la herramienta Lista de compras */}
              <p className="mt-7 border-t border-[#1F4036]/15 pt-4 text-[15px] leading-[1.6] text-[#4A5A4E]">
                {CONFIG.ALIMENTOS.sourcesFooter}
              </p>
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

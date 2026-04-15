import React, { useMemo, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { motion, AnimatePresence } from "framer-motion";

export type MealItem = {
  type: "Breakfast" | "Lunch" | "Dinner" | "Snack";
  name: string;
  calories: number;
  protein?: number;
  carbs?: number;
  fat?: number;
  vitamins?: string[];
  ayur?: {
    dosha?: string;
    rasa: string;
    properties: string[];
  };
  properties?: string[];
};

export type DayMealPlan = {
  day: string;
  date: number;
  month: string;
  meals: MealItem[];
};

export type WeeklyMealPlanProps = {
  weekPlan: DayMealPlan[];
  assignedDoctor?: string | null;
  startDate?: string; // ISO date string from the plan
  endDate?: string;   // ISO date string from the plan
};

/**
 * Helper function to normalize meal type
 */
function normalizeTypeValue(typeValue: unknown): "Breakfast" | "Lunch" | "Dinner" | "Snack" {
  if (!typeValue || typeof typeValue !== "string") {
    return "Breakfast";
  }
  const normalized = typeValue.trim().toLowerCase();
  if (normalized.includes("breakfast") || normalized.includes("break")) return "Breakfast";
  if (normalized.includes("lunch")) return "Lunch";
  if (normalized.includes("dinner") || normalized.includes("supper")) return "Dinner";
  if (normalized.includes("snack") || normalized.includes("tea") || normalized.includes("coffee")) return "Snack";
  return "Breakfast";
}

function normalizeType(meal: any): "Breakfast" | "Lunch" | "Dinner" | "Snack" {
  if (meal?.type) {
    return normalizeTypeValue(meal.type);
  }
  const nameUpper = (meal?.name || "").toUpperCase();
  if (nameUpper.includes("BREAKFAST") || nameUpper.includes("OATS") || nameUpper.includes("CEREAL") || nameUpper.includes("IDLI") || nameUpper.includes("TOAST") || nameUpper.includes("PORRIDGE")) return "Breakfast";
  if (nameUpper.includes("LUNCH") || nameUpper.includes("KHICHDI") || nameUpper.includes("BIRYANI") || nameUpper.includes("PULAO") || nameUpper.includes("CURRY") || nameUpper.includes("RICE")) return "Lunch";
  if (nameUpper.includes("DINNER") || nameUpper.includes("SALAD") || nameUpper.includes("SOUP") || nameUpper.includes("GRILLED")) return "Dinner";
  if (nameUpper.includes("SNACK") || nameUpper.includes("TEA") || nameUpper.includes("COFFEE") || nameUpper.includes("NUTS") || nameUpper.includes("BISCUIT") || nameUpper.includes("JUICE")) return "Snack";
  return "Breakfast";
}

/** Formats date for the day selector chips */
function buildDateLabels(startDate: string | undefined, dayCount: number) {
  if (!startDate) return null;
  const start = new Date(startDate + "T00:00:00");
  if (isNaN(start.getTime())) return null;

  const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const daysOfWeek = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  return Array.from({ length: dayCount }).map((_, i) => {
    const d = new Date(start);
    d.setDate(start.getDate() + i);
    const isToday = d.getTime() === today.getTime();
    return {
      dayName: daysOfWeek[d.getDay()],
      dateNum: d.getDate(),
      monthName: months[d.getMonth()],
      fullDate: d,
      isToday,
      isPast: d.getTime() < today.getTime(),
    };
  });
}

const MEAL_CONFIG = {
  Breakfast: {
    icon: "🌅",
    timeSlot: "08:00 AM",
    gradient: "from-amber-50 via-orange-50 to-yellow-50",
    border: "border-amber-200",
    accentBg: "bg-gradient-to-r from-amber-500 to-orange-500",
    accentText: "text-amber-700",
    lightBadge: "bg-amber-100 text-amber-800",
    ring: "ring-amber-200",
  },
  Lunch: {
    icon: "🍽️",
    timeSlot: "12:30 PM",
    gradient: "from-emerald-50 via-green-50 to-teal-50",
    border: "border-emerald-200",
    accentBg: "bg-gradient-to-r from-emerald-500 to-green-500",
    accentText: "text-emerald-700",
    lightBadge: "bg-emerald-100 text-emerald-800",
    ring: "ring-emerald-200",
  },
  Dinner: {
    icon: "🌙",
    timeSlot: "07:30 PM",
    gradient: "from-violet-50 via-purple-50 to-indigo-50",
    border: "border-violet-200",
    accentBg: "bg-gradient-to-r from-violet-500 to-purple-500",
    accentText: "text-violet-700",
    lightBadge: "bg-violet-100 text-violet-800",
    ring: "ring-violet-200",
  },
  Snack: {
    icon: "🥜",
    timeSlot: "04:00 PM",
    gradient: "from-rose-50 via-pink-50 to-fuchsia-50",
    border: "border-rose-200",
    accentBg: "bg-gradient-to-r from-rose-500 to-pink-500",
    accentText: "text-rose-700",
    lightBadge: "bg-rose-100 text-rose-800",
    ring: "ring-rose-200",
  },
} as const;

export default function MealPlanWeekly({
  weekPlan,
  assignedDoctor,
  startDate,
  endDate,
}: WeeklyMealPlanProps) {
  // Build date labels from the plan's startDate
  const dateLabels = useMemo(
    () => buildDateLabels(startDate, weekPlan.length),
    [startDate, weekPlan.length]
  );

  // Auto-select today if it's within the plan range, otherwise default to 0
  const initialIndex = useMemo(() => {
    if (!dateLabels) return 0;
    const todayIdx = dateLabels.findIndex((d) => d.isToday);
    return todayIdx >= 0 ? todayIdx : 0;
  }, [dateLabels]);

  const [selectedDayIndex, setSelectedDayIndex] = useState(initialIndex);

  // Normalize meals
  const normalizedWeekPlan = useMemo(() => {
    if (!weekPlan || !Array.isArray(weekPlan)) return [];
    
    return weekPlan.map((day) => ({
      ...day,
      meals: Array.isArray(day.meals) ? day.meals.map((meal) => ({
        ...meal,
        type: normalizeType(meal),
      })) : [],
    }));
  }, [weekPlan]);

  // Daily calorie totals
  const dayCaloricTotals = useMemo(
    () =>
      normalizedWeekPlan.map((day) => ({
        day: day.day,
        total: day.meals.reduce((sum, meal) => sum + (meal.calories || 0), 0),
      })),
    [normalizedWeekPlan]
  );

  const selectedDay = normalizedWeekPlan[selectedDayIndex];
  const dateLabel = dateLabels?.[selectedDayIndex];

  // Filter meals by type
  const mealsByType = useMemo(() => {
    if (!selectedDay) return { Breakfast: [], Lunch: [], Dinner: [], Snack: [] };
    const grouped: Record<string, MealItem[]> = { Breakfast: [], Lunch: [], Dinner: [], Snack: [] };
    selectedDay.meals.forEach((m) => {
      if (grouped[m.type]) grouped[m.type].push(m);
    });
    return grouped;
  }, [selectedDay]);

  // Format plan date range for header
  const planDateRange = useMemo(() => {
    if (!startDate || !endDate) return null;
    const s = new Date(startDate + "T00:00:00");
    const e = new Date(endDate + "T00:00:00");
    if (isNaN(s.getTime()) || isNaN(e.getTime())) return null;
    const fmt = (d: Date) =>
      d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
    return `${fmt(s)} – ${fmt(e)}`;
  }, [startDate, endDate]);

  return (
    <div className="w-full space-y-4" id="weekly-meal-plan">
      <Card className="bg-white border-0 shadow-lg overflow-hidden">
        {/* Header */}
        <CardHeader className="pb-4" style={{ background: "linear-gradient(135deg, #f0f9ff 0%, #e0f2fe 50%, #f0fdf4 100%)" }}>
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <CardTitle className="text-2xl font-bold text-slate-800 flex items-center gap-2">
                <span className="text-3xl">🥗</span> Your Weekly Diet Plan
              </CardTitle>
              {assignedDoctor && (
                <p className="text-sm text-slate-600 mt-1 ml-11">
                  Prescribed by <span className="font-semibold text-slate-800">{assignedDoctor}</span>
                </p>
              )}
            </div>
            {planDateRange && (
              <Badge className="bg-white/80 text-slate-700 border border-slate-200 shadow-sm px-3 py-1.5 text-sm font-medium self-start sm:self-auto">
                📅 {planDateRange}
              </Badge>
            )}
          </div>
        </CardHeader>

        <CardContent className="space-y-6 pt-4">
          {/* Day Selector */}
          <div className="w-full overflow-x-auto -mx-2 px-2">
            <div className="flex gap-2 pb-2 min-w-min">
              {normalizedWeekPlan.map((dayPlan, idx) => {
                const isSelected = selectedDayIndex === idx;
                const dl = dateLabels?.[idx];
                const isToday = dl?.isToday ?? false;
                const dayCalories = dayCaloricTotals[idx]?.total || 0;

                return (
                  <motion.button
                    key={`day-${idx}`}
                    whileHover={{ scale: 1.04 }}
                    whileTap={{ scale: 0.97 }}
                    onClick={() => setSelectedDayIndex(idx)}
                    className={`relative flex-shrink-0 rounded-xl border-2 transition-all duration-200 min-w-[5.5rem] p-3 ${
                      isSelected
                        ? "border-blue-500 bg-blue-50 shadow-lg shadow-blue-100 ring-2 ring-blue-100"
                        : isToday
                        ? "border-emerald-400 bg-emerald-50/60 hover:bg-emerald-50"
                        : "border-slate-200 bg-white hover:bg-slate-50 hover:border-slate-300"
                    }`}
                  >
                    {/* Today indicator dot */}
                    {isToday && (
                      <span className="absolute -top-1 -right-1 w-3 h-3 bg-emerald-500 rounded-full border-2 border-white shadow-sm" />
                    )}
                    <div className="text-center">
                      <p className={`font-bold text-xs uppercase tracking-wider ${
                        isSelected ? "text-blue-600" : "text-slate-500"
                      }`}>
                        {dl?.dayName || dayPlan.day?.slice(0, 3)}
                      </p>
                      <p className={`text-lg font-bold mt-0.5 ${
                        isSelected ? "text-blue-700" : "text-slate-800"
                      }`}>
                        {dl?.dateNum ?? dayPlan.date}
                      </p>
                      <p className={`text-[10px] uppercase tracking-wider ${
                        isSelected ? "text-blue-500" : "text-slate-400"
                      }`}>
                        {dl?.monthName ?? dayPlan.month}
                      </p>
                      <div className={`mt-2 text-xs font-semibold rounded-full px-2 py-0.5 ${
                        isSelected
                          ? "bg-blue-500 text-white"
                          : "bg-slate-100 text-slate-600"
                      }`}>
                        {dayCalories} kcal
                      </div>
                    </div>
                  </motion.button>
                );
              })}
            </div>
          </div>

          {/* Selected Day Header */}
          {selectedDay && (
            <AnimatePresence mode="wait">
              <motion.div
                key={`day-content-${selectedDayIndex}`}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -12 }}
                transition={{ duration: 0.25 }}
                className="space-y-4"
              >
                {/* Day title bar */}
                <div className="flex items-center justify-between bg-slate-50 rounded-xl px-4 py-3 border border-slate-100">
                  <div>
                    <h3 className="text-xl font-bold text-slate-800">
                      {dateLabel?.dayName ?? selectedDay.day}
                      {dateLabel?.isToday && (
                        <span className="ml-2 text-xs font-medium bg-emerald-100 text-emerald-700 px-2 py-0.5 rounded-full">
                          Today
                        </span>
                      )}
                    </h3>
                    <p className="text-sm text-slate-500">
                      {dateLabel
                        ? `${dateLabel.dateNum} ${dateLabel.monthName}`
                        : `${selectedDay.date} ${selectedDay.month}`}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-2xl font-bold text-slate-800">
                      {dayCaloricTotals[selectedDayIndex]?.total || 0}
                    </p>
                    <p className="text-xs text-slate-500 font-medium">Total kcal</p>
                  </div>
                </div>

                {/* Meal Sections */}
                {(["Breakfast", "Lunch", "Snack", "Dinner"] as const).map((mealType) => {
                  const meals = mealsByType[mealType];
                  const config = MEAL_CONFIG[mealType];

                  return (
                    <MealSection
                      key={mealType}
                      mealType={mealType}
                      meals={meals}
                      config={config}
                    />
                  );
                })}
              </motion.div>
            </AnimatePresence>
          )}

          {/* Ayurvedic Tip */}
          <div className="bg-gradient-to-r from-blue-50 to-indigo-50 border border-blue-100 p-4 rounded-xl">
            <p className="text-sm text-slate-700">
              📋 <span className="font-semibold">Ayurvedic Tip:</span> Eat your meals at consistent
              times. Have your largest meal at midday when digestion is strongest, and chew
              thoroughly for better nutrient absorption.
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

/* ────────────────────────────────────────────────────────────
   Meal Section Component
   ──────────────────────────────────────────────────────────── */

type MealSectionProps = {
  mealType: "Breakfast" | "Lunch" | "Dinner" | "Snack";
  meals: MealItem[];
  config: (typeof MEAL_CONFIG)[keyof typeof MEAL_CONFIG];
};

function MealSection({ mealType, meals, config }: MealSectionProps) {
  const totalCalories = meals.reduce((sum, m) => sum + (m.calories || 0), 0);

  // Don't render empty snack sections
  if (meals.length === 0 && mealType === "Snack") return null;

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2 }}
      className={`bg-gradient-to-br ${config.gradient} border ${config.border} rounded-xl overflow-hidden`}
    >
      {/* Section Header */}
      <div className="flex items-center justify-between px-4 py-3">
        <div className="flex items-center gap-2">
          <span className="text-2xl">{config.icon}</span>
          <div>
            <h4 className="font-bold text-base text-slate-800">{mealType}</h4>
            <p className="text-xs text-slate-500">{config.timeSlot}</p>
          </div>
        </div>
        <Badge className={`${config.accentBg} text-white border-0 text-sm px-3 py-1 shadow-sm`}>
          {totalCalories} kcal
        </Badge>
      </div>

      {/* Meals */}
      <div className="px-4 pb-4">
        {meals.length > 0 ? (
          <div className="space-y-2">
            {meals.map((meal, idx) => (
              <MealCard key={idx} meal={meal} config={config} />
            ))}
          </div>
        ) : (
          <div className="text-center py-4 text-slate-400 text-sm italic">
            No {mealType.toLowerCase()} planned for this day
          </div>
        )}
      </div>
    </motion.div>
  );
}

/* ────────────────────────────────────────────────────────────
   Individual Meal Card
   ──────────────────────────────────────────────────────────── */

type MealCardProps = {
  meal: MealItem;
  config: (typeof MEAL_CONFIG)[keyof typeof MEAL_CONFIG];
};

function MealCard({ meal, config }: MealCardProps) {
  const hasMacros = meal.protein || meal.carbs || meal.fat;
  const totalMacros = (meal.protein || 0) + (meal.carbs || 0) + (meal.fat || 0);

  return (
    <div className="bg-white/90 backdrop-blur-sm rounded-lg p-3 border border-white/70 shadow-sm hover:shadow-md transition-shadow duration-200">
      {/* Name and Calories */}
      <div className="flex items-start justify-between mb-2">
        <h5 className="font-semibold text-slate-800 text-sm leading-snug flex-1 pr-3">
          {meal.name}
        </h5>
        <div className="text-right flex-shrink-0">
          <span className={`font-bold text-base ${config.accentText}`}>{meal.calories}</span>
          <span className="text-[10px] text-slate-400 ml-0.5">kcal</span>
        </div>
      </div>

      {/* Macro Bars */}
      {hasMacros && (
        <div className="flex items-center gap-3 mb-2 text-[11px]">
          {meal.protein != null && meal.protein > 0 && (
            <div className="flex items-center gap-1">
              <span className="w-2 h-2 rounded-full bg-blue-500 inline-block" />
              <span className="text-slate-600">P: {meal.protein}g</span>
            </div>
          )}
          {meal.carbs != null && meal.carbs > 0 && (
            <div className="flex items-center gap-1">
              <span className="w-2 h-2 rounded-full bg-amber-500 inline-block" />
              <span className="text-slate-600">C: {meal.carbs}g</span>
            </div>
          )}
          {meal.fat != null && meal.fat > 0 && (
            <div className="flex items-center gap-1">
              <span className="w-2 h-2 rounded-full bg-rose-500 inline-block" />
              <span className="text-slate-600">F: {meal.fat}g</span>
            </div>
          )}
        </div>
      )}

      {/* Macro proportion bar */}
      {hasMacros && totalMacros > 0 && (
        <div className="flex h-1.5 rounded-full overflow-hidden mb-2 bg-slate-100">
          {meal.protein != null && meal.protein > 0 && (
            <div
              className="bg-blue-500 transition-all"
              style={{ width: `${(meal.protein / totalMacros) * 100}%` }}
            />
          )}
          {meal.carbs != null && meal.carbs > 0 && (
            <div
              className="bg-amber-500 transition-all"
              style={{ width: `${(meal.carbs / totalMacros) * 100}%` }}
            />
          )}
          {meal.fat != null && meal.fat > 0 && (
            <div
              className="bg-rose-500 transition-all"
              style={{ width: `${(meal.fat / totalMacros) * 100}%` }}
            />
          )}
        </div>
      )}

      {/* Vitamins */}
      {meal.vitamins && meal.vitamins.length > 0 && (
        <div className="flex flex-wrap gap-1 mb-2">
          {meal.vitamins.map((v, i) => (
            <Badge key={i} variant="secondary" className="text-[10px] px-1.5 py-0 bg-sky-50 text-sky-700 border-sky-200">
              {v}
            </Badge>
          ))}
        </div>
      )}

      {/* Properties + Ayurvedic */}
      {(meal.properties || meal.ayur) && (
        <div className="flex flex-wrap gap-1 mt-1">
          {meal.properties?.map((prop, idx) => (
            <Badge
              key={`prop-${idx}`}
              variant="secondary"
              className="text-[10px] px-1.5 py-0 bg-slate-100 text-slate-600"
            >
              {prop}
            </Badge>
          ))}
          {meal.ayur?.properties?.map((prop, idx) => (
            <Badge
              key={`ayur-${idx}`}
              variant="secondary"
              className="text-[10px] px-1.5 py-0 bg-indigo-50 text-indigo-600"
            >
              {prop}
            </Badge>
          ))}
          {meal.ayur && (
            <div className="text-[10px] text-slate-500 italic mt-1 w-full flex gap-3">
              {meal.ayur.dosha && <span>🌀 {meal.ayur.dosha}</span>}
              {meal.ayur.rasa && <span>✨ {meal.ayur.rasa}</span>}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

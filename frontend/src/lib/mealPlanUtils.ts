import { DayMealPlan } from "@/components/doctor/dietPlan/MealPlanWeekly";

/**
 * Converts a 7-day plan structure to weekly meal plan format
 * @param plan - Array of daily plans with meals
 * @param startDate - Starting date for the week (defaults to one week from today)
 */
export function convertTo7DayWeeklyPlan(
  plan: any[],
  startDate?: Date
): DayMealPlan[] {
  const start = startDate || new Date();
  // If startDate is not provided or is today, set it to one week from today
  if (!startDate) {
    start.setDate(start.getDate() + 7);
  }

  const daysOfWeek = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
  const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

  const normalizeTypeValue = (typeValue: unknown): "Breakfast" | "Lunch" | "Dinner" | "Snack" => {
    if (!typeValue || typeof typeValue !== "string") {
      return "Breakfast";
    }

    const normalized = typeValue.trim().toLowerCase();
    if (normalized.includes("breakfast") || normalized.includes("break")) return "Breakfast";
    if (normalized.includes("lunch")) return "Lunch";
    if (normalized.includes("dinner") || normalized.includes("supper")) return "Dinner";
    if (normalized.includes("snack") || normalized.includes("tea") || normalized.includes("coffee")) return "Snack";
    return "Breakfast";
  };

  return plan.slice(0, 7).map((dayPlan: any, index: number) => {
    const date = new Date(start);
    date.setDate(start.getDate() + index);

    return {
      day: daysOfWeek[date.getDay()],
      date: date.getDate(),
      month: months[date.getMonth()],
      meals: (dayPlan.meals || []).map((meal: any) => ({
        type: normalizeTypeValue(meal.type),
        name: meal.name,
        calories: meal.calories || 0,
        protein: meal.protein,
        carbs: meal.carbs,
        fat: meal.fat,
        vitamins: meal.vitamins,
        ayur: meal.ayur,
        properties: meal.properties || meal.ayur?.properties || [],
      })),
    };
  });
}

/**
 * Creates a 7-day meal plan starting from a given date
 * @param startDate - The date to start the meal plan from (defaults to one week from today)
 */
export function getWeekRangeFromDate(startDate?: Date) {
  const start = startDate || new Date();
  if (!startDate) {
    start.setDate(start.getDate() + 7);
  }

  const daysOfWeek = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
  const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

  return Array.from({ length: 7 }).map((_, index) => {
    const date = new Date(start);
    date.setDate(start.getDate() + index);

    return {
      day: daysOfWeek[date.getDay()],
      date: date.getDate(),
      month: months[date.getMonth()],
      fullDate: date,
      dateString: date.toISOString().split("T")[0],
    };
  });
}

/**
 * Calculates the date that is 7 days from today
 */
export function getOneWeekFromToday(): Date {
  const date = new Date();
  date.setDate(date.getDate() + 7);
  return date;
}

/**
 * Formats a date object to ISO string (YYYY-MM-DD)
 */
export function formatDateToISO(date: Date): string {
  return date.toISOString().split("T")[0];
}

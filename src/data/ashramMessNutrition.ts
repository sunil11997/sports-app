/**
 * Ashram Shala Sports Nutrition & Mess Fueling Guide
 * Cleared static data; types preserved for compatibility.
 */

export interface MessMeal {
  mealTimeMr: string;
  mealTimeEn: string;
  timeWindow: string;
  itemsMr: string[];
  itemsEn: string[];
  nutritionalValueMr: string;
  nutritionalValueEn: string;
  targetAthletesMr: string;
}

export interface DayNutritionSchedule {
  dayNameMr: string;
  dayNameEn: string;
  breakfast: MessMeal;
  lunch: MessMeal;
  eveningSnack: MessMeal;
  dinner: MessMeal;
}

export const ASHRAM_MESS_WEEKLY_MENU: DayNutritionSchedule[] = [];

export interface TournamentDayFuelingGuide {
  timeBeforeMatch: string;
  recommendedIntakeMr: string;
  recommendedIntakeEn: string;
  itemsAvailableInAshramMr: string[];
  itemsAvailableInAshramEn: string[];
  strictAvoidMr: string;
  strictAvoidEn: string;
}

export const TOURNAMENT_DAY_FUELING_TIMELINE: TournamentDayFuelingGuide[] = [];

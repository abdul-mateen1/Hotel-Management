"use client";

import { useState } from "react";
import { UtensilsCrossed } from "lucide-react";

const MEAL_CONFIG = {
  Iftar: {
    title: "Iftar Menu Today",
    subtitle: "Iftar must be ordered before afternoon cutoff",
  },
  Lunch: {
    title: "Lunch Menu Today",
    subtitle: "Lunch must be ordered one day in advance",
  },
  Dinner: {
    title: "Dinner Menu Today",
    subtitle: "Dinner must be ordered before evening cutoff",
  },
};

const MEALS = ["Iftar", "Lunch", "Dinner"];

export default function FoodCart({
  dateLabel = "Nov 26, 2026",
  defaultMeal = "Lunch",
  onPlaceOrder,
  className = "",
}) {
  const [selectedMeal, setSelectedMeal] = useState(defaultMeal);
  const currentMealInfo = MEAL_CONFIG[selectedMeal] ?? MEAL_CONFIG.Lunch;

  const handleOrderClick = () => {
    onPlaceOrder?.({
      meal: selectedMeal,
      date: dateLabel,
    });
  };

  return (
    <div
      className={`w-full max-w-md rounded-3xl bg-white p-6 shadow-[0_12px_32px_rgba(15,23,42,0.08)] ring-1 ring-slate-100 ${className}`}
    >
      {/* Header */}
      <div className="flex items-center justify-between border-b border-slate-100 pb-4">
        <div className="flex items-center gap-3">
          <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-blue-50 text-blue-600">
            <UtensilsCrossed className="h-4 w-4" aria-hidden="true" />
          </span>
          <h2 className="text-lg font-bold tracking-tight text-blue-600">
            My Food
          </h2>
        </div>
        <span className="text-sm font-medium text-slate-400">{dateLabel}</span>
      </div>

      {/* Meal Segmented Tabs */}
      <div
        role="tablist"
        aria-label="Meal selection"
        className="mt-5 grid grid-cols-3 gap-2 rounded-2xl bg-slate-100/80 p-1.5"
      >
        {MEALS.map((meal) => {
          const isActive = selectedMeal === meal;
          return (
            <button
              key={meal}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => setSelectedMeal(meal)}
              className={`rounded-xl px-3 py-2 text-sm font-semibold transition-all cursor-pointer ${
                isActive
                  ? "bg-emerald-500 text-white shadow-sm"
                  : "bg-slate-50/90 text-slate-600 hover:bg-white hover:text-slate-800"
              }`}
            >
              {meal}
            </button>
          );
        })}
      </div>

      {/* Meal Notice Banner */}
      <div className="mt-5 flex min-h-48 flex-col items-center justify-center rounded-2xl bg-gradient-to-br from-amber-50 via-amber-50/90 to-yellow-100/70 px-6 py-8 text-center">
        <div
          aria-hidden="true"
          className="mb-3 flex h-16 w-16 items-center justify-center rounded-full border-4 border-neutral-800 bg-white shadow-xs"
        >
          {/* Rice & Curry Bowl Illustration */}
          <div className="relative h-11 w-11 overflow-hidden rounded-full bg-slate-100">
            <div className="absolute inset-y-0 left-0 w-1/2 bg-white" />
            <div className="absolute inset-y-0 right-0 w-1/2 rounded-l-full bg-amber-700" />
            <span className="absolute top-3 left-2.5 h-1 w-1 rounded-full bg-emerald-500" />
            <span className="absolute bottom-3 left-3 h-1 w-1 rounded-full bg-emerald-500" />
            <span className="absolute top-3.5 right-2 h-1.5 w-1.5 rounded-full bg-amber-300/80" />
            <span className="absolute bottom-3 right-2.5 h-1.5 w-1.5 rounded-full bg-amber-300/80" />
          </div>
        </div>

        <h3 className="text-base font-bold text-slate-900">
          {currentMealInfo.title}
        </h3>
        <p className="mt-1 text-sm text-slate-600">
          {currentMealInfo.subtitle}
        </p>
      </div>

      {/* Spacer to match tall card proportion */}
      <div className="h-12" />

      {/* Primary CTA Button */}
      <button
        type="button"
        onClick={handleOrderClick}
        className="w-full rounded-xl bg-gradient-to-r from-rose-500 via-red-500 to-orange-500 px-5 py-3.5 text-sm font-bold text-white shadow-[0_8px_20px_rgba(239,68,68,0.28)] transition hover:brightness-105 active:scale-[0.99] cursor-pointer"
      >
        Place Order
      </button>
    </div>
  );
}
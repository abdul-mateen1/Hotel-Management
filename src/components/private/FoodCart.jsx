"use client";

import { useState } from "react";
import { UtensilsCrossed } from "lucide-react";
import { useNavigate } from "react-router-dom";

const MEAL_CONFIG = {
  Breakfast: {
    title: "Breakfast Menu Today",
    subtitle: "Breakfast must be ordered before afternoon cutoff",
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
const MEALS = ["Breakfast", "Lunch", "Dinner"];

export default function FoodCart({
  dateLabel = "",
  defaultMeal = "Lunch",
  onPlaceOrder,
  className = "",
}) {
  const [selectedMeal, setSelectedMeal] = useState(defaultMeal);
  const currentMealInfo = MEAL_CONFIG[selectedMeal] ?? MEAL_CONFIG.Lunch;
  const navigate = useNavigate();
  
  const handleOrderClick = () => {
    onPlaceOrder?.({
      meal: selectedMeal,
      date: dateLabel,
    });
    window.open("/food", "_blank")
    // navigate('/food');
  };

  return (
    <div
      className={`flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-6 shadow-sm transition-shadow hover:shadow-md ${className}`}
    >
      {/* Top Header (Matches Card 1–3) */}
      <div>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-orange-50 text-orange-600">
              <UtensilsCrossed className="h-5 w-5" aria-hidden="true" />
            </div>
            <span className="text-sm font-medium text-slate-500">Food Cart</span>
          </div>
          <span className="text-xs font-medium text-slate-400">{dateLabel}</span>
        </div>

        {/* Meal Segmented Tabs */}
        <div
          role="tablist"
          aria-label="Meal selection"
          className="mt-4 grid grid-cols-3 gap-2 rounded-lg bg-slate-100 p-1"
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
                className={`rounded-md px-2.5 py-1.5 text-xs font-semibold transition-all cursor-pointer ${
                  isActive
                    ? "bg-emerald-500 text-white shadow-2xs"
                    : "text-slate-600 hover:bg-white hover:text-slate-900"
                }`}
              >
                {meal}
              </button>
            );
          })}
        </div>

        {/* Meal Notice Banner */}
        <div className="mt-4 flex flex-col items-center justify-center rounded-lg border border-amber-200/70 bg-gradient-to-br from-amber-50 to-yellow-100/60 px-4 py-5 text-center">
          <div
            aria-hidden="true"
            className="mb-2.5 flex h-12 w-12 items-center justify-center rounded-full border-3 border-neutral-800 bg-white"
          >
            <div className="relative h-8 w-8 overflow-hidden rounded-full bg-slate-100">
              <div className="absolute inset-y-0 left-0 w-1/2 bg-white" />
              <div className="absolute inset-y-0 right-0 w-1/2 rounded-l-full bg-amber-700" />
              <span className="absolute top-2 left-2 h-1 w-1 rounded-full bg-emerald-500" />
              <span className="absolute bottom-2 left-2.5 h-1 w-1 rounded-full bg-emerald-500" />
              <span className="absolute top-2.5 right-1.5 h-1 w-1 rounded-full bg-amber-300" />
            </div>
          </div>

          <h3 className="text-sm font-bold text-slate-900">
            {currentMealInfo.title}
          </h3>
          <p className="mt-0.5 text-xs text-slate-600">
            {currentMealInfo.subtitle}
          </p>
        </div>
      </div>

      {/* Action Button */}
      <button
        type="button"
        onClick={handleOrderClick}
        className="mt-4 w-full rounded-lg bg-linear-to-r from-rose-500 via-red-500 to-orange-500 px-4 py-2.5 text-sm font-semibold text-white shadow-2xs transition hover:brightness-105 active:scale-[0.99] cursor-pointer"
      >
        Place Order
      </button>
    </div>
  );
}
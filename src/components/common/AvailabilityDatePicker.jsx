import React, { useEffect, useMemo, useState } from "react";
import { getAvailableDatesForARoom } from '@/services/reservationService';

const toYMD = (date) => {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
};

const parseYMD = (ymd) => {
  if (!ymd) return null;
  const [y, m, d] = ymd.split("-").map(Number);
  return new Date(y, m - 1, d);
};

export default function AvailabilityDatePicker({
  roomId,
  checkInDate,
  checkOutDate,
  onChangeDates, // ({ checkInDate, checkOutDate }) => void
}) {
  const today = useMemo(() => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), now.getDate());
  }, []);

  const [viewMonth, setViewMonth] = useState(
    () => new Date(today.getFullYear(), today.getMonth(), 1)
  );
  const [activeField, setActiveField] = useState("checkIn"); // "checkIn" | "checkOut"
  const [bookedDates, setBookedDates] = useState(() => new Set());
  const [loadingDates, setLoadingDates] = useState(false);

  const monthStart = new Date(viewMonth.getFullYear(), viewMonth.getMonth(), 1);
  const monthEnd = new Date(viewMonth.getFullYear(), viewMonth.getMonth() + 1, 0);

  useEffect(() => {
    if (!roomId) {
      setBookedDates(new Set());
      return;
    }

    let cancelled = false;
    const loadAvailability = async () => {
      setLoadingDates(true);
      try {
        const data = await getAvailableDatesForARoom({
          roomId,
          fromDate: toYMD(monthStart),
          toDate: toYMD(monthEnd),
          selectedCheckInDate: checkInDate || undefined,
        });

        if (!cancelled) {
          setBookedDates(extractBookedDateSet(data));
        }
      } catch (err) {
        console.error("Failed to load available dates:", err);
        if (!cancelled) setBookedDates(new Set());
      } finally {
        if (!cancelled) setLoadingDates(false);
      }
    };

    loadAvailability();
    return () => {
      cancelled = true;
    };
  }, [roomId, viewMonth, checkInDate]);

  // Build calendar cells including leading blanks for weekday alignment
  const calendarCells = useMemo(() => {
    const startWeekday = monthStart.getDay(); // 0 = Sun
    const daysInMonth = monthEnd.getDate();
    const cells = [];

    for (let i = 0; i < startWeekday; i++) {
      cells.push(null);
    }
    for (let day = 1; day <= daysInMonth; day++) {
      cells.push(new Date(viewMonth.getFullYear(), viewMonth.getMonth(), day));
    }
    return cells;
  }, [viewMonth]);

  const isRangeClearOfBooked = (startYmd, endYmd) => {
    const start = parseYMD(startYmd);
    const end = parseYMD(endYmd);
    if (!start || !end || end <= start) return false;

    const cursor = new Date(start);
    while (cursor < end) {
      if (bookedDates.has(toYMD(cursor))) return false;
      cursor.setDate(cursor.getDate() + 1);
    }
    return true;
  };

  const handleDayClick = (dateObj) => {
    if (!roomId || !dateObj) return;
    const clickedYmd = toYMD(dateObj);
    if (dateObj < today || bookedDates.has(clickedYmd)) return;

    if (activeField === "checkIn") {
      const nextOut =
        checkOutDate && parseYMD(checkOutDate) > dateObj ? checkOutDate : "";
      onChangeDates({ checkInDate: clickedYmd, checkOutDate: nextOut });
      setActiveField("checkOut");
    } else {
      if (!checkInDate || dateObj <= parseYMD(checkInDate)) {
        onChangeDates({ checkInDate: clickedYmd, checkOutDate: "" });
        setActiveField("checkOut");
        return;
      }
      if (!isRangeClearOfBooked(checkInDate, clickedYmd)) {
        // If a red date sits between check-in and check-out, start fresh from clicked date
        onChangeDates({ checkInDate: clickedYmd, checkOutDate: "" });
        setActiveField("checkOut");
        return;
      }
      onChangeDates({ checkInDate, checkOutDate: clickedYmd });
      setActiveField("checkIn");
    }
  };

  const monthLabel = viewMonth.toLocaleString("default", {
    month: "long",
    year: "numeric",
  });

  return (
    <div className="space-y-4">
      {/* Check-In / Check-Out Selector Boxes */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <button
          type="button"
          onClick={() => setActiveField("checkIn")}
          className={`text-left rounded-lg border p-3 transition ${
            activeField === "checkIn"
              ? "border-orange-500 ring-2 ring-orange-500/30 bg-orange-50/40"
              : "border-gray-300 bg-white hover:border-gray-400"
          }`}
        >
          <span className="block text-xs font-semibold uppercase text-gray-500">
            Check-In Date *
          </span>
          <span className="mt-1 block text-sm font-medium text-gray-900">
            {checkInDate || "Select green date"}
          </span>
        </button>

        <button
          type="button"
          onClick={() => setActiveField("checkOut")}
          className={`text-left rounded-lg border p-3 transition ${
            activeField === "checkOut"
              ? "border-orange-500 ring-2 ring-orange-500/30 bg-orange-50/40"
              : "border-gray-300 bg-white hover:border-gray-400"
          }`}
        >
          <span className="block text-xs font-semibold uppercase text-gray-500">
            Check-Out Date *
          </span>
          <span className="mt-1 block text-sm font-medium text-gray-900">
            {checkOutDate || "Select check-out date"}
          </span>
        </button>
      </div>

      {/* Calendar Grid */}
      <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
        <div className="mb-3 flex items-center justify-between">
          <button
            type="button"
            onClick={() =>
              setViewMonth(
                (prev) => new Date(prev.getFullYear(), prev.getMonth() - 1, 1)
              )
            }
            className="rounded-md border border-gray-300 px-2.5 py-1 text-xs font-medium text-gray-700 hover:bg-gray-100"
          >
            Prev
          </button>

          <div className="text-sm font-semibold text-gray-900">
            {monthLabel}{" "}
            {loadingDates && (
              <span className="ml-1 text-xs font-normal text-orange-500">
                (Updating...)
              </span>
            )}
          </div>

          <button
            type="button"
            onClick={() =>
              setViewMonth(
                (prev) => new Date(prev.getFullYear(), prev.getMonth() + 1, 1)
              )
            }
            className="rounded-md border border-gray-300 px-2.5 py-1 text-xs font-medium text-gray-700 hover:bg-gray-100"
          >
            Next
          </button>
        </div>

        {/* Weekday Headers */}
        <div className="grid grid-cols-7 gap-1 text-center text-xs font-semibold text-gray-500 mb-1.5">
          {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((d) => (
            <div key={d} className="py-1">
              {d}
            </div>
          ))}
        </div>

        {/* Days */}
        <div className="grid grid-cols-7 gap-1.5 text-center text-xs">
          {calendarCells.map((dateObj, idx) => {
            if (!dateObj) {
              return <div key={`empty-${idx}`} className="h-9" />;
            }

            const ymd = toYMD(dateObj);
            const isPast = dateObj < today;
            const isBooked = bookedDates.has(ymd);
            const isSelected = ymd === checkInDate || ymd === checkOutDate;
            const inRange =
              checkInDate &&
              checkOutDate &&
              ymd > checkInDate &&
              ymd < checkOutDate;

            let dayStyle =
              "border-emerald-300 bg-emerald-50 text-emerald-800 hover:bg-emerald-100 cursor-pointer";

            if (isPast) {
              dayStyle =
                "border-gray-200 bg-gray-100 text-gray-400 cursor-not-allowed";
            } else if (isBooked) {
              dayStyle =
                "border-red-300 bg-red-100 text-red-700 line-through cursor-not-allowed";
            } else if (isSelected) {
              dayStyle =
                "border-orange-600 bg-orange-500 text-white font-semibold cursor-pointer";
            } else if (inRange) {
              dayStyle =
                "border-orange-200 bg-orange-100 text-orange-900 font-medium cursor-pointer";
            }

            return (
              <button
                key={ymd}
                type="button"
                disabled={!roomId || isPast || isBooked}
                onClick={() => handleDayClick(dateObj)}
                title={
                  !roomId
                    ? "Select a room first"
                    : isBooked
                    ? "Occupied"
                    : "Available"
                }
                className={`h-9 w-full rounded-lg border transition ${dayStyle}`}
              >
                {dateObj.getDate()}
              </button>
            );
          })}
        </div>

        {/* Legend */}
        <div className="mt-3 flex flex-wrap items-center gap-4 border-t border-gray-100 pt-2.5 text-xs text-gray-600">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-3 w-3 rounded border border-emerald-400 bg-emerald-100" />
            Available (Empty)
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-3 w-3 rounded border border-red-400 bg-red-100" />
            Occupied
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-3 w-3 rounded bg-orange-500" />
            Selected Check-In / Out
          </span>
        </div>
      </div>
    </div>
  );
}
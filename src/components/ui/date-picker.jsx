"use client";;
import { DatePicker as ArkDatePicker, useDatePickerContext } from "@ark-ui/react/date-picker";
import { Portal } from "@ark-ui/react/portal";
import {
  CalendarIcon,
  ChevronDownIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  ClockIcon,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
} from "@/components/ui/input-group";

// Built on Ark's date picker, its calendar parts included: this base's
// Calendar has another API, so the date picker brings its own and installs
// without replacing it.

export const useDatePicker = useDatePickerContext;

const DatePickerContext = ArkDatePicker.Context;

const calendarRootClassName = cn(
  "p-2 [--cell-radius:var(--radius-md)] [--cell-size:--spacing(7)] group/calendar bg-background in-data-[slot=card-content]:bg-transparent in-data-[slot=popover-content]:bg-transparent",
  "w-fit"
);

/** The reader's time zone. Without one, zag reads today's date in UTC. */
const localTimeZone = () => Intl.DateTimeFormat().resolvedOptions().timeZone;

export const DatePicker = (
  props
) => {
  const {
    positioning = { placement: "top" },
    lazyMount = true,
    unmountOnExit = true,
    timeZone = localTimeZone(),
    className,
    ...rest
  } = props;

  return (
    <ArkDatePicker.Root
      className={cn(calendarRootClassName, className)}
      data-slot="date-picker"
      inline={false}
      lazyMount={lazyMount}
      positioning={positioning}
      timeZone={timeZone}
      unmountOnExit={unmountOnExit}
      {...rest}
    />
  );
};

export const DatePickerRootProvider = (
  props
) => {
  const { lazyMount = true, unmountOnExit = true, className, ...rest } = props;

  return (
    <ArkDatePicker.RootProvider
      className={cn(calendarRootClassName, className)}
      data-slot="date-picker"
      lazyMount={lazyMount}
      unmountOnExit={unmountOnExit}
      {...rest}
    />
  );
};

/** The id `DatePickerValue` takes, from the trigger's, for the trigger's name. */
const valueTextId = (triggerId) =>
  `${triggerId}-value`;

export const DatePickerTrigger = (
  props
) => {
  const {
    className,
    children,
    "aria-labelledby": ariaLabelledBy,
    ...rest
  } = props;
  const datePicker = useDatePickerContext();
  const triggerId = datePicker.getTriggerProps().id;
  // zag's label, Open calendar, would hide the date or the placeholder the
  // button shows: the name is that label (or the one passed in) followed by
  // the `DatePickerValue` inside. Without one, zag's label alone remains.
  const labelledBy = [ariaLabelledBy ?? triggerId, valueTextId(triggerId)]
    .filter(Boolean)
    .join(" ");

  return (
    <ArkDatePicker.Control data-slot="date-picker-control">
      <ArkDatePicker.Trigger
        aria-labelledby={labelledBy}
        className={cn(
          "justify-start",
          "text-left data-placeholder-shown:[&>span]:text-muted-foreground",
          "active:scale-100",
          "[&_svg:not([class*='text-'])]:opacity-64",
          className
        )}
        data-slot="date-picker-trigger"
        {...rest}
      >
        {children}
      </ArkDatePicker.Trigger>
    </ArkDatePicker.Control>
  );
};

// The control's height for each size, on this base's InputGroup.
const inputGroupSizeClassName = {
  lg: "h-9",
  md: "",
  sm: "h-7",
};

export const DatePickerInput = (props) => {
  const { size = "md", className, ...rest } = props;

  return (
    <ArkDatePicker.Control data-slot="date-picker-control">
      <InputGroup
        className={cn(inputGroupSizeClassName[size], className)}
        data-size={size}
      >
        <ArkDatePicker.Input data-slot="date-picker-input" {...rest} render={<InputGroupInput />}></ArkDatePicker.Input>

        <InputGroupAddon align="inline-end">
          <ArkDatePicker.Trigger data-slot="date-picker-trigger" render={<InputGroupButton size="icon-xs" variant="ghost" />}><CalendarIcon aria-hidden className="text-muted-foreground" /></ArkDatePicker.Trigger>
        </InputGroupAddon>
      </InputGroup>
    </ArkDatePicker.Control>
  );
};

export const DatePickerTimer = (
  props
) => {
  const { className, ...rest } = props;

  return (
    <InputGroup>
      <InputGroupAddon>
        <ClockIcon />
      </InputGroupAddon>
      <InputGroupInput
        className={cn(
          "[&::-webkit-calendar-picker-indicator]:hidden [&::-webkit-calendar-picker-indicator]:appearance-none",
          className
        )}
        step="1"
        type="time"
        {...rest}
      />
    </InputGroup>
  );
};

export const DatePickerContent = (
  props
) => {
  const { className, ...rest } = props;

  return (
    <Portal>
      <ArkDatePicker.Positioner data-slot="date-picker-positioner">
        <ArkDatePicker.Content
          className={cn(
            "[--cell-size:--spacing(8)]",
            "z-[calc(50+var(--layer-index,0))]",
            "w-fit min-w-72",
            "p-3",
            "bg-popover",
            "text-popover-foreground",
            "rounded-xl border shadow-lg/5",
            "outline-none",
            "origin-(--transform-origin)",
            "data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0",
            "data-[state=closed]:animate-out data-[state=open]:animate-in",
            "data-[state=closed]:zoom-out-[98%] data-[state=open]:zoom-in-[98%]",
            "motion-reduce:animate-none!",
            className
          )}
          data-slot="date-picker-content"
          {...rest}
        />
      </ArkDatePicker.Positioner>
    </Portal>
  );
};

export const DatePickerValue = (
  props
) => {
  const { className, ...rest } = props;
  const datePicker = useDatePickerContext();

  return (
    <ArkDatePicker.ValueText
      className={cn("font-medium text-sm", className)}
      data-slot="date-picker-value"
      id={valueTextId(datePicker.getTriggerProps().id)}
      {...rest}
    />
  );
};

export const DatePickerPresetTrigger = (
  props
) => (
  <ArkDatePicker.PresetTrigger
    data-slot="date-picker-preset-trigger"
    {...props}
  />
);

export const DatePickerLabel = (
  props
) => (
  <ArkDatePicker.Label
    className="font-medium text-sm"
    data-slot="calendar-label"
    {...props}
  />
);

export const DatePickerClearTrigger = (
  props
) => (
  <ArkDatePicker.ClearTrigger data-slot="calendar-clear-trigger" {...props} />
);

export const DatePickerViewDate = (
  props
) => {
  const { className, ...rest } = props;

  return (
    <ArkDatePicker.RangeText
      className={cn(
        "select-none font-medium text-sm",
        className
      )}
      data-slot="calendar-range-text"
      {...rest}
    />
  );
};

export const DatePickerTodayTrigger = (
  props
) => {
  const { variant = "outline", size = "lg", ...rest } = props;

  return (
    <DatePickerContext>
      {(datePicker) => {
        const handleSelectToday = () => {
          datePicker.selectToday();
        };

        return (
          <Button
            data-slot="calendar-today-trigger"
            onClick={handleSelectToday}
            size={size}
            variant={variant}
            {...rest}
          >
            Today
          </Button>
        );
      }}
    </DatePickerContext>
  );
};

const selectClassName =
  "h-(--cell-size) w-full min-w-0 appearance-none bg-transparent py-0 ps-1.5 pe-6 font-medium text-sm outline-none";

const selectWrapperClassName =
  "has-focus:border-ring border-input has-focus:ring-ring/50 border has-focus:ring-3 relative inline-flex items-center rounded-(--cell-radius)";

const selectIconClassName =
  "pointer-events-none absolute inset-e-1.5 top-1/2 size-3.5 -translate-y-1/2 select-none text-muted-foreground";

export const DatePickerYearSelect = (
  props
) => {
  const { className, ...rest } = props;
  const datePicker = useDatePickerContext();

  return (
    <div
      className={cn(selectWrapperClassName, className)}
      data-slot="calendar-year-select-wrapper"
    >
      <select
        className={selectClassName}
        data-slot="calendar-year-select"
        {...datePicker.getYearSelectProps()}
        {...rest}
      >
        {datePicker.getYears().map((year) => (
          <option disabled={year.disabled} key={year.value} value={year.value}>
            {year.label}
          </option>
        ))}
      </select>
      <ChevronDownIcon
        aria-hidden="true"
        className={selectIconClassName}
        data-slot="calendar-year-select-icon"
      />
    </div>
  );
};

export const DatePickerMonthSelect = (
  props
) => {
  const { className, ...rest } = props;
  const datePicker = useDatePickerContext();

  return (
    <div
      className={cn(selectWrapperClassName, className)}
      data-slot="calendar-month-select-wrapper"
    >
      <select
        className={selectClassName}
        data-slot="calendar-month-select"
        {...datePicker.getMonthSelectProps()}
        {...rest}
      >
        {datePicker.getMonths({ format: "short" }).map((month) => (
          <option
            disabled={month.disabled}
            key={month.value}
            value={month.value}
          >
            {month.label}
          </option>
        ))}
      </select>
      <ChevronDownIcon
        aria-hidden="true"
        className={selectIconClassName}
        data-slot="calendar-month-select-icon"
      />
    </div>
  );
};

export const DatePickerView = (
  props
) => {
  const { className, ...rest } = props;

  return (
    <ArkDatePicker.View
      className={cn("flex flex-col gap-1", className)}
      data-slot="calendar-view"
      {...rest}
    />
  );
};

export const DatePickerViewTrigger = (
  props
) => {
  const { className, children, ...rest } = props;

  return (
    <ArkDatePicker.ViewTrigger
      className={cn(
        "h-6 pe-1 ps-1.5 flex select-none items-center gap-1 rounded-(--cell-radius) font-medium text-sm [&>svg]:size-3.5 [&>svg]:text-muted-foreground",
        className
      )}
      data-slot="calendar-view-trigger"
      {...rest}
    >
      {children ?? <DatePickerViewDate />}
    </ArkDatePicker.ViewTrigger>
  );
};

export const DatePickerViewControl = (
  props
) => {
  const { className, ...rest } = props;

  return (
    <ArkDatePicker.ViewControl
      className={cn(
        "relative",
        "h-auto w-full",
        "flex items-center gap-1.5",
        className
      )}
      data-slot="calendar-view-control"
      {...rest}
    />
  );
};

export const DatePickerPrevTrigger = (
  props
) => (
  <ArkDatePicker.PrevTrigger data-slot="calendar-prev-trigger" {...props} render={<Button aria-label="Previous" className="me-auto" size="icon-md" variant="ghost" />}><ChevronLeftIcon aria-hidden className="rtl:rotate-180" /></ArkDatePicker.PrevTrigger>
);

export const DatePickerNextTrigger = (
  props
) => (
  <ArkDatePicker.NextTrigger data-slot="calendar-next-trigger" {...props} render={<Button aria-label="Next" className="ms-auto" size="icon-md" variant="ghost" />}><ChevronRightIcon aria-hidden className="rtl:rotate-180" /></ArkDatePicker.NextTrigger>
);

export const DatePickerTable = (
  props
) => {
  const { className, ...rest } = props;

  return (
    <ArkDatePicker.Table
      className={cn("group", "w-full min-w-60", "border-collapse", className)}
      data-slot="calendar-table"
      {...rest}
    />
  );
};

export const DatePickerTableHead = (
  props
) => <ArkDatePicker.TableHead data-slot="calendar-table-head" {...props} />;

export const DatePickerTableRow = (
  props
) => {
  const { className, ...rest } = props;

  return (
    <ArkDatePicker.TableRow
      className={cn("mt-2 flex w-full", className)}
      data-slot="calendar-table-row"
      {...rest}
    />
  );
};

export const DatePickerTableHeader = (
  props
) => {
  const { className, ...rest } = props;

  return (
    <ArkDatePicker.TableHeader
      className={cn(
        "flex h-(--cell-size) w-full items-center justify-center",
        "select-none rounded-(--cell-radius) font-normal text-[0.8rem] text-muted-foreground",
        className
      )}
      data-slot="calendar-table-header"
      {...rest}
    />
  );
};

export const DatePickerTableBody = (
  props
) => <ArkDatePicker.TableBody data-slot="calendar-table-body" {...props} />;

export const DatePickerTableCell = (props) => {
  const { value, visibleRange, disabled, className, onKeyDown, ...rest } =
    props;

  // Each cell is a `role="button"` div, and zag's grid selects on Enter
  // only: Space presses it the way a click does, as on a button.
  const handleKeyDown = (event) => {
    onKeyDown?.(event);
    if (event.key !== " " || event.defaultPrevented) {
      return;
    }
    event.preventDefault();
    event.currentTarget.click();
  };

  return (
    <ArkDatePicker.TableCell
      className={cn(
        "group/day relative",
        "h-(--cell-size) w-full",
        "select-none text-center",
        "[&:first-child[aria-selected=true]_button]:rounded-l-(--cell-radius)",
        "[&:last-child[aria-selected=true]_button]:rounded-r-(--cell-radius)"
      )}
      data-slot="calendar-table-cell"
      disabled={disabled}
      value={value}
      visibleRange={visibleRange}
    >
      <ArkDatePicker.TableCellTrigger
        className={cn(
          "relative isolate z-10 flex aspect-square size-auto w-full min-w-(--cell-size) flex-col gap-1 border-0 font-normal leading-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 data-focus:relative data-focus:z-10 data-in-range:rounded-none data-range-end:rounded-(--cell-radius) data-range-start:rounded-(--cell-radius) data-range-end:rounded-r-(--cell-radius) data-range-start:rounded-l-(--cell-radius) data-in-range:bg-muted data-range-end:bg-primary data-range-start:bg-primary data-in-range:text-foreground data-outside-range:text-muted-foreground data-range-end:text-primary-foreground data-range-start:text-primary-foreground dark:hover:text-foreground [&>span]:text-xs [&>span]:opacity-70 [&[data-selected]]:bg-primary [&[data-selected]]:text-primary-foreground [&[data-today]:not([data-selected])]:bg-muted [&[data-today]:not([data-selected])]:text-foreground",
          "inline-flex select-none items-center justify-center outline-none",
          "data-disabled:pointer-events-none data-disabled:opacity-50",
          "data-unavailable:pointer-events-none data-unavailable:line-through data-unavailable:opacity-50",
          className
        )}
        data-slot="calendar-table-cell-trigger"
        onKeyDown={handleKeyDown}
        {...rest}
      />
    </ArkDatePicker.TableCell>
  );
};

export const DatePickerWeekNumberHeaderCell = (
  props
) => {
  const { className, ...rest } = props;

  return (
    <ArkDatePicker.WeekNumberHeaderCell
      className={cn(
        "h-(--cell-size) w-full min-w-(--cell-size)",
        "flex items-center justify-center",
        "select-none font-medium text-muted-foreground/64 text-xs",
        className
      )}
      data-slot="calendar-week-number-header-cell"
      {...rest}
    />
  );
};

export const DatePickerWeekNumberCell = (
  props
) => {
  const { className, ...rest } = props;

  return (
    <ArkDatePicker.WeekNumberCell
      className={cn(
        "h-(--cell-size) w-full min-w-(--cell-size)",
        "flex items-center justify-center",
        "select-none text-muted-foreground text-xs",
        className
      )}
      data-slot="calendar-week-number-cell"
      {...rest}
    />
  );
};

/** A weekday's header label in the given format (see `DatePickerWeekDaysProps`). */
const weekDayLabel = (
  weekDays,
  weekDay,
  format
) => {
  if (format !== "short") {
    return weekDay[format];
  }
  const initials = new Set(weekDays.map((day) => day.short.slice(0, 2)));

  return initials.size === weekDays.length
    ? weekDay.short.slice(0, 2)
    : weekDay.short;
};

export const DatePickerWeekDays = (props) => {
  const { format = "short", ...rest } = props;

  return (
    <DatePickerContext>
      {(datePicker) => (
        <DatePickerTableHead {...rest}>
          <DatePickerTableRow>
            {datePicker.showWeekNumbers ? (
              <DatePickerWeekNumberHeaderCell>
                Wk
              </DatePickerWeekNumberHeaderCell>
            ) : null}
            {datePicker.weekDays.map((weekDay) => (
              <DatePickerTableHeader key={weekDay.short}>
                {weekDayLabel(datePicker.weekDays, weekDay, format)}
              </DatePickerTableHeader>
            ))}
          </DatePickerTableRow>
        </DatePickerTableHead>
      )}
    </DatePickerContext>
  );
};

/**
 * The days a row's week number is read from, for its text and its label.
 * zag numbers a row by the ISO week of its first day, so a row that starts on
 * Sunday would get the week ending on that Sunday. Handed the row from its
 * fourth day on, it numbers the row by its middle day, which always lies in
 * the ISO week holding most of the row.
 */
const weekNumberDays = (week) => week.slice(3);

export const DatePickerTableDays = (
  props
) => {
  const { tabIndex, ...rest } = props;

  return (
    <DatePickerContext>
      {(datePicker) => (
        <DatePickerTableBody {...rest}>
          {datePicker.weeks.map((week, index) => (
            <DatePickerTableRow
              key={week.map((day) => day.toString()).join("-")}
            >
              {datePicker.showWeekNumbers ? (
                <DatePickerWeekNumberCell
                  week={weekNumberDays(week)}
                  weekIndex={index}
                >
                  {datePicker.getWeekNumber(weekNumberDays(week))}
                </DatePickerWeekNumberCell>
              ) : null}
              {week.map((day) => (
                <DatePickerTableCell
                  key={day.toString()}
                  tabIndex={tabIndex ?? undefined}
                  value={day}
                >
                  {day.day}
                </DatePickerTableCell>
              ))}
            </DatePickerTableRow>
          ))}
        </DatePickerTableBody>
      )}
    </DatePickerContext>
  );
};

export const DatePickerTableNextMonth = (
  props
) => {
  const { months = 1, tabIndex, ...rest } = props;

  return (
    <DatePickerContext>
      {(datePicker) => {
        const offset = datePicker.getOffset({ months });

        return (
          <DatePickerTableBody {...rest}>
            {offset.weeks.map((week) => (
              <DatePickerTableRow
                key={week.map((day) => day.toString()).join("-")}
              >
                {week.map((day) => (
                  <DatePickerTableCell
                    key={day.toString()}
                    tabIndex={tabIndex ?? undefined}
                    value={day}
                    visibleRange={offset.visibleRange}
                  >
                    {day.day}
                  </DatePickerTableCell>
                ))}
              </DatePickerTableRow>
            ))}
          </DatePickerTableBody>
        );
      }}
    </DatePickerContext>
  );
};

export const DatePickerTableMonths = (props) => {
  const { columns = 4, format = "short", ...rest } = props;

  return (
    <DatePickerContext>
      {(datePicker) => (
        <DatePickerTableBody {...rest}>
          {datePicker.getMonthsGrid({ columns, format }).map((months) => (
            <DatePickerTableRow
              key={months.map((month) => month.value).join("-")}
            >
              {months.map((month) => (
                <DatePickerTableCell key={month.value} value={month.value}>
                  {month.label}
                </DatePickerTableCell>
              ))}
            </DatePickerTableRow>
          ))}
        </DatePickerTableBody>
      )}
    </DatePickerContext>
  );
};

export const DatePickerTableYears = (props) => {
  const { columns = 4, ...rest } = props;

  return (
    <DatePickerContext>
      {(datePicker) => (
        <DatePickerTableBody {...rest}>
          {datePicker.getYearsGrid({ columns }).map((years) => (
            <DatePickerTableRow key={years.map((year) => year.value).join("-")}>
              {years.map((year) => (
                <DatePickerTableCell key={year.value} value={year.value}>
                  {year.label}
                </DatePickerTableCell>
              ))}
            </DatePickerTableRow>
          ))}
        </DatePickerTableBody>
      )}
    </DatePickerContext>
  );
};

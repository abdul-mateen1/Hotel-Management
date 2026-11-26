"use client";;
import { Field as FieldPrimitive } from "@base-ui/react/field";
import {
  createContext,
  useContext,
  useEffect,
  useId,
  useMemo,
  useRef,
} from "react";
import { tv } from "tailwind-variants";
import { cn } from "@/lib/utils";
import { Separator } from "@/components/ui/separator";

const Label = (props) => {
  const { className, ...rest } = props;

  return (
    // biome-ignore lint/a11y/noLabelWithoutControl: association is via htmlFor or wrapping at the call site
    <label
      className={cn(
        "gap-2 text-sm leading-none font-medium group-data-[disabled=true]:opacity-50 peer-disabled:opacity-50 flex select-none items-center peer-disabled:cursor-not-allowed group-data-[disabled=true]:pointer-events-none",
        className
      )}
      data-slot="label"
      {...rest}
    />
  );
};

export const FieldSet = (props) => {
  const { className, ...rest } = props;

  return (
    <fieldset
      className={cn("gap-4 has-[>[data-slot=checkbox-group]]:gap-3 has-[>[data-slot=radio-group]]:gap-3 flex flex-col", className)}
      data-slot="field-set"
      {...rest}
    />
  );
};

export const FieldLegend = (
  props
) => {
  const { className, variant = "legend", ...rest } = props;

  return (
    <legend
      className={cn("mb-1.5 font-medium data-[variant=label]:text-sm data-[variant=legend]:text-base", className)}
      data-slot="field-legend"
      data-variant={variant}
      {...rest}
    />
  );
};

export const FieldGroup = (props) => {
  const { className, ...rest } = props;

  return (
    <div
      className={cn(
        "gap-5 data-[slot=checkbox-group]:gap-3 *:data-[slot=field-group]:gap-4 group/field-group @container/field-group flex w-full flex-col",
        className
      )}
      data-slot="field-group"
      {...rest}
    />
  );
};

const fieldVariants = tv({
  base: "data-[invalid=true]:text-destructive gap-2 group/field flex w-full",
  defaultVariants: {
    orientation: "vertical",
  },
  variants: {
    /**
     * Stacks the label over the control (`vertical`), puts them side by side
     * (`horizontal`), or side by side on wide containers only (`responsive`).
     */
    orientation: {
      horizontal:
        "cn-field-orientation-horizontal flex-row items-center has-[>[data-slot=field-content]]:items-start *:data-[slot=field-label]:flex-auto has-[>[data-slot=field-content]]:[&>[role=checkbox],[role=radio]]:mt-px",
      responsive:
        "cn-field-orientation-responsive @md/field-group:flex-row flex-col @md/field-group:items-center *:w-full @md/field-group:*:w-auto @md/field-group:has-[>[data-slot=field-content]]:items-start @md/field-group:*:data-[slot=field-label]:flex-auto [&>.sr-only]:w-auto @md/field-group:has-[>[data-slot=field-content]]:[&>[role=checkbox],[role=radio]]:mt-px",
      vertical:
        "cn-field-orientation-vertical flex-col *:w-full [&>.sr-only]:w-auto",
    },
  },
});

/**
 * Whether a part sits inside a `FieldLabel`, as a choice card's `Field` does:
 * there the field is only layout, and a `group` role would keep the card's
 * text out of its control's name.
 */
const InsideLabelContext = createContext(false);

/** The controls a field describes: its own, not a nested field's. */
const CONTROLS =
  'input, textarea, select, [role="combobox"], [role="checkbox"], [role="radio"], [role="switch"], [role="slider"]';
/** The description ids a field added to a control's `aria-describedby`. */
const DESCRIBED = "data-field-describedby";

/**
 * Names a field's own descriptions in its own controls' `aria-describedby`,
 * after the ids a control has of its own, and replaces only what it added
 * before. It writes only what changed, so observing its own writes settles.
 */
const linkDescriptions = (field) => {
  const own = (element) =>
    element.closest('[data-slot="field"]') === field;
  const ids = [...field.querySelectorAll('[data-slot="field-description"][id]')]
    .filter(own)
    .map((description) => description.id);
  for (const control of field.querySelectorAll(CONTROLS)) {
    if (!own(control)) {
      continue;
    }
    const added = control.getAttribute(DESCRIBED)?.split(" ") ?? [];
    const current = control.getAttribute("aria-describedby") ?? "";
    const kept = current.split(" ").filter((id) => id && !added.includes(id));
    const next = [...kept, ...ids.filter((id) => !kept.includes(id))].join(" ");
    if (next !== current) {
      if (next) {
        control.setAttribute("aria-describedby", next);
      } else {
        control.removeAttribute("aria-describedby");
      }
    }
    if (ids.length > 0) {
      control.setAttribute(DESCRIBED, ids.join(" "));
    } else {
      control.removeAttribute(DESCRIBED);
    }
  }
};

export const Field = (props) => {
  const { className, invalid, orientation = "vertical", ref, ...rest } = props;
  const root = useRef(null);
  const insideLabel = useContext(InsideLabelContext);

  // Its controls name its descriptions in `aria-describedby`, and keep
  // naming them as controls, descriptions and their own ids change.
  useEffect(() => {
    const field = root.current;
    if (!field) {
      return;
    }
    linkDescriptions(field);
    const observer = new MutationObserver(() => linkDescriptions(field));
    observer.observe(field, {
      attributeFilter: ["aria-describedby", "id"],
      childList: true,
      subtree: true,
    });
    return () => observer.disconnect();
  });

  const setRef = (node) => {
    root.current = node;
    if (typeof ref === "function") {
      ref(node);
    } else if (ref) {
      ref.current = node;
    }
  };

  const fieldProps = {
    className: cn(fieldVariants({ orientation }), className),
    "data-orientation": orientation,
    "data-slot": "field",
    ref: setRef,
    role: insideLabel ? undefined : "group",
    ...rest,
  };

  // Base UI's field carries the state to the controls inside; without
  // `invalid` there's nothing to carry, so a plain group.
  if (invalid === undefined) {
    return <div {...fieldProps} />;
  }
  return (
    <FieldPrimitive.Root
      {...fieldProps}
      data-invalid={invalid ? "true" : undefined}
      invalid={invalid}
    />
  );
};

export const FieldContent = (props) => {
  const { className, ...rest } = props;

  return (
    <div
      className={cn(
        "gap-0.5 group/field-content flex flex-1 flex-col leading-snug",
        className
      )}
      data-slot="field-content"
      {...rest}
    />
  );
};

export const FieldLabel = (props) => {
  const { className, ...rest } = props;

  return (
    <InsideLabelContext.Provider value={true}>
      <Label
        className={cn(
          "has-data-checked:bg-primary/5 has-data-checked:border-primary/30 dark:has-data-checked:border-primary/20 dark:has-data-checked:bg-primary/10 gap-2 leading-snug group-data-[disabled=true]/field:opacity-50 has-[>[data-slot=field]]:rounded-lg has-[>[data-slot=field]]:border has-[>[data-slot=field]]:not-has-[:disabled,[data-disabled]]:hover:bg-muted/50 has-[>[data-slot=field]]:has-[:focus-visible]:border-ring has-[>[data-slot=field]]:has-[:focus-visible]:ring-ring/50 has-[>[data-slot=field]]:has-[:focus-visible]:ring-3 *:data-[slot=field]:p-2.5 group/field-label peer/field-label flex w-fit",
          "has-[>[data-slot=field]]:w-full has-[>[data-slot=field]]:flex-col",
          className
        )}
        data-slot="field-label"
        {...rest}
      />
    </InsideLabelContext.Provider>
  );
};

export const FieldTitle = (props) => {
  const { className, ...rest } = props;

  return (
    <div
      className={cn("gap-2 leading-snug text-sm font-medium group-data-[disabled=true]/field:opacity-50 flex w-fit items-center", className)}
      data-slot="field-label"
      {...rest}
    />
  );
};

export const FieldDescription = (props) => {
  const { className, ...rest } = props;
  // The id its field names in the control's `aria-describedby`.
  const id = useId();

  return (
    <p
      className={cn(
        "text-muted-foreground text-start text-sm [[data-variant=legend]+&]:-mt-1.5 font-normal leading-normal group-has-data-horizontal/field:text-balance",
        "nth-last-2:-mt-1 last:mt-0",
        "[&>a:hover]:text-primary [&>a]:underline [&>a]:underline-offset-4",
        className
      )}
      data-slot="field-description"
      id={id}
      {...rest}
    />
  );
};

export const FieldSeparator = (
  props
) => {
  const { children, className, ...rest } = props;

  return (
    <div
      className={cn("-my-2 h-5 text-sm group-data-[variant=outline]/field-group:-mb-2 relative", className)}
      data-content={!!children}
      data-slot="field-separator"
      {...rest}
    >
      <Separator className="absolute inset-0 top-1/2" />
      {children ? (
        <span
          className="text-muted-foreground px-2 relative mx-auto block w-fit bg-background"
          data-slot="field-separator-content"
        >
          {children}
        </span>
      ) : null}
    </div>
  );
};

export const FieldError = (
  props
) => {
  const { className, children, errors, ...rest } = props;

  const content = useMemo(() => {
    if (children) {
      return children;
    }

    if (!errors?.length) {
      return null;
    }

    const uniqueErrors = [
      ...new Map(errors.map((error) => [error?.message, error])).values(),
    ];

    if (uniqueErrors.length === 1) {
      return uniqueErrors[0]?.message;
    }

    return (
      <ul className="ms-4 flex list-disc flex-col gap-1">
        {uniqueErrors.map(
          (error) =>
            error?.message && <li key={error.message}>{error.message}</li>
        )}
      </ul>
    );
  }, [children, errors]);

  if (!content) {
    return null;
  }

  return (
    <div
      className={cn("text-destructive text-sm font-normal", className)}
      data-slot="field-error"
      role="alert"
      {...rest}
    >
      {content}
    </div>
  );
};

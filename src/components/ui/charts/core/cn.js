// Class names: the project's `cn` (clsx + tailwind-merge), and a plain join for class lists that never conflict.
export { cn } from "@/lib/utils";

export const joinClasses = (...parts) => parts.filter((part) => part !== undefined && part !== false && part !== "").join(" ");

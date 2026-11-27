import { useId } from "react";

export const useSanitizedId = () => useId().replaceAll(/[^a-zA-Z0-9_-]/gu, "");

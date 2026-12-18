import { createContext } from "react";
// Lets a multi-step screen bring its next section into view in the shared shell.
export const ScreenScrollContext = createContext<() => void>(() => {});

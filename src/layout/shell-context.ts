"use client";

import { createContext, useContext } from "react";

export type ShellContext = { hasDrawer: boolean; openMenu: () => void; registerHeader: () => () => void };
export const ShellCtx = createContext<ShellContext | null>(null);
export const useShell = () => useContext(ShellCtx);

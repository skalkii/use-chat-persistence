import { useEffect, useLayoutEffect } from "react";

export const isServer: boolean = typeof window === "undefined";

export const useIsomorphicLayoutEffect: typeof useEffect = isServer ? useEffect : useLayoutEffect;

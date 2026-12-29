"use client"

import * as React from "react"
import { Toaster as SonnerToaster } from "sonner"
import { ThemeProviderContext } from "@/contexts/theme-context"

export function Toaster() {
  const { theme } = React.useContext(ThemeProviderContext)

  const sonnerTheme = React.useMemo(() => {
    if (theme === "system") {
      return typeof document !== "undefined" &&
        document.documentElement.classList.contains("dark")
        ? "dark"
        : "light"
    }
    return theme
  }, [theme])

  return (
    <SonnerToaster
      theme={sonnerTheme}
      richColors
      position="top-right"
      closeButton={true}
    />
  )
}

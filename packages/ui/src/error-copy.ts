/** Plain data (no "use client"), so server pages can read titles for their metadata. */
export const ERROR_COPY = {
  403: {
    title: "Access denied",
    message: "Your account does not have permission to open this page.",
  },
  404: {
    title: "Page not found",
    message: "The page you are looking for does not exist or has been moved. Check the address.",
  },
  410: {
    title: "Link expired",
    message: "This link is no longer valid. Ask for a new one from where you got it.",
  },
  500: {
    title: "Something went wrong",
    message: "An unexpected error stopped this page from loading. Please try again in a moment.",
  },
  offline: {
    title: "You are offline",
    message: "Check your internet connection. The page reloads as soon as you are back online.",
  },
} as const;

export type ErrorStatus = keyof typeof ERROR_COPY;

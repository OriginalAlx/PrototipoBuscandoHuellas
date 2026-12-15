import type { Report, Route } from "./App.tsx";

export const isMobilePreview =
  typeof window !== "undefined" &&
  (/^\/mobile(?:\/|$)/.test(window.location.pathname) ||
    new URLSearchParams(window.location.search).get("mobile") === "1");

if (typeof document !== "undefined" && isMobilePreview) {
  document.documentElement.classList.add("mobile-preview");
}

function reportIndex(value: string | null, reports: Report[]): number {
  if (value === null) return 0;
  const index = Number.parseInt(value, 10);
  if (!Number.isInteger(index) || index < 0 || index >= reports.length) return 0;
  return index;
}

export function parseMobileRoute(reports: Report[]): Route {
  const pathname = window.location.pathname;
  const search = new URLSearchParams(window.location.search);
  const subpath = pathname.replace(/^\/mobile(?=\/|$)/, "").replace(/^\/+|\/+$/g, "");
  const segments = subpath ? subpath.split("/") : [];
  const segment = segments[0] ?? "";

  switch (segment) {
    case "":
    case "home":
      return "home";
    case "login":
      return "login";
    case "register":
      return "register";
    case "map":
      return "map";
    case "alerts":
      return "alerts";
    case "messages":
      return "messages";
    case "profile":
      return "profile";
    case "report-type":
      return "report-type";
    case "edit-profile":
      return "edit-profile";
    case "notifications":
      return "notifications";
    case "settings":
      return "settings";
    case "moderation":
      return "moderation";
    case "create-report":
      return { name: "create-report", reportType: segments[1] === "found" ? "found" : "lost" };
    case "found-matches":
      return { name: "found-matches", draft: { name: "", description: "", photos: [] } };
    case "report-detail": {
      const index = reportIndex(segments[1] ?? search.get("report"), reports);
      return { name: "report-detail", report: reports[index] ?? reports[0] };
    }
    case "chat": {
      const index = reportIndex(segments[1] ?? search.get("author"), reports);
      const report = reports[index] ?? reports[0];
      return { name: "chat", author: report.author };
    }
    default:
      return "home";
  }
}

export function routeToMobilePath(route: Route, reports: Report[]): string {
  if (typeof route === "string") {
    return route === "home" ? "/mobile" : `/mobile/${route}`;
  }

  switch (route.name) {
    case "create-report":
      return `/mobile/create-report/${route.reportType}`;
    case "found-matches":
      return "/mobile/found-matches";
    case "report-detail": {
      const index = reports.findIndex((report) => report.name === route.report.name);
      return `/mobile/report-detail${index >= 0 ? `?report=${index}` : ""}`;
    }
    case "chat": {
      const index = reports.findIndex((report) => report.author.name === route.author.name);
      return `/mobile/chat${index >= 0 ? `?author=${index}` : ""}`;
    }
  }
}

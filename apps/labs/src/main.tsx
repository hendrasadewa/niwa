import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { createBrowserRouter, Navigate, RouterProvider } from "react-router";
import { FullPageLoader } from "@niwa/ui/components";
import Home from "./routes/home";
import ExampleDemo from "./routes/example-demo";
import SqliteDemo from "./routes/sqlite-demo";
import BookScannerDemo from "./routes/book-scanner";
import {
  AdoptionPage,
  ComponentDocPage,
  DesignTokensLayout,
  FoundationPage,
  OverviewPage,
  ThemingPage,
} from "./routes/design-tokens";
import "./index.css";

const router = createBrowserRouter([
  { path: "/", element: <Home /> },
  { path: "/demos/example", element: <ExampleDemo /> },
  { path: "/demos/sqlite", element: <SqliteDemo /> },
  { path: "/demos/book-scanner", element: <BookScannerDemo /> },
  {
    path: "/demos/design-tokens",
    element: <DesignTokensLayout />,
    children: [
      { index: true, element: <OverviewPage /> },
      { path: "foundations/:topic", element: <FoundationPage /> },
      { path: "theming", element: <ThemingPage /> },
      { path: "components/:slug", element: <ComponentDocPage /> },
      { path: "adoption", element: <AdoptionPage /> },
      { path: "*", element: <Navigate to="/demos/design-tokens" replace /> },
    ],
  },
  {
    path: "/demos/wa-chat-analyzer",
    HydrateFallback: FullPageLoader,
    lazy: async () => ({
      Component: (await import("./routes/wa-chat-analyzer")).default,
    }),
  },
]);

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <RouterProvider router={router} />
  </StrictMode>
);

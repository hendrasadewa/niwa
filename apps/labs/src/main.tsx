import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { createBrowserRouter, RouterProvider } from "react-router";
import { FullPageLoader } from "@niwa/ui/components";
import Home from "./routes/home";
import ExampleDemo from "./routes/example-demo";
import SqliteDemo from "./routes/sqlite-demo";
import BookScannerDemo from "./routes/book-scanner";
import DesignTokensDemo from "./routes/design-tokens";
import "./index.css";

const router = createBrowserRouter([
  { path: "/", element: <Home /> },
  { path: "/demos/example", element: <ExampleDemo /> },
  { path: "/demos/sqlite", element: <SqliteDemo /> },
  { path: "/demos/book-scanner", element: <BookScannerDemo /> },
  { path: "/demos/design-tokens", element: <DesignTokensDemo /> },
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
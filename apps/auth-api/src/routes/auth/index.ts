import { Hono } from "hono";
import type { AppEnv } from "../../types/env";
import { authCoreRoutes } from "./auth";
import { authEmailRoutes } from "./email";
import { authPasskeyRoutes } from "./passkeys";
import { authProfileRoutes } from "./profile";

export const authRoutes = new Hono<AppEnv>()
  .route("/", authCoreRoutes)
  .route("/", authEmailRoutes)
  .route("/", authPasskeyRoutes)
  .route("/", authProfileRoutes);

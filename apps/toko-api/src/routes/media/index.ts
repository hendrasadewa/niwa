import { Hono } from "hono";
import type { AppEnv } from "../../types/env";
import { mediaFileRoutes } from "./[folder]/[filename]";

export { uploadImageToR2 } from "./upload";

export const mediaRoutes = new Hono<AppEnv>();

mediaRoutes.route("/:folder/:filename", mediaFileRoutes);

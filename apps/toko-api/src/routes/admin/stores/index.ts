import { Hono } from "hono";
import type { AppEnv } from "../../../types/env";
import { CreateStoreSchema, validate } from "../../../validators";
import { getAdminServices } from "../services";
import { storeByIdRoutes } from "./[storeId]";

export const storesRoutes = new Hono<AppEnv>();

storesRoutes.post("/", validate("json", CreateStoreSchema), async (c) => {
  const user = c.get("user")!;
  const body = c.req.valid("json");
  const { storeService } = getAdminServices(c);
  const store = await storeService.createStore(user, body);
  return c.json({ store }, 201);
});

storesRoutes.route("/:storeId", storeByIdRoutes);

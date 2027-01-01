import { Hono } from "hono";
import type { AppEnv } from "../../../types/env";
import { CreateStoreSchema, validate } from "../../../validators";
import { getStoreService } from "../../services";
import { storeByIdRoutes } from "./[storeId]";

export const storesRoutes = new Hono<AppEnv>()
  .post("/", validate("json", CreateStoreSchema), async (c) => {
    const user = c.get("user")!;
    const body = c.req.valid("json");
    const store = await getStoreService(c).createStore(user, body);
    return c.json({ store }, 201);
  })
  .route("/:storeId", storeByIdRoutes);

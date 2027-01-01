import { Hono } from "hono";
import { authMiddleware } from "../../middlewares/auth";
import type { AppEnv } from "../../types/env";
import { validate } from "../../validators";
import {
  grantAppRoleSchema,
  revokeAppRoleSchema,
  updateUserSchema,
} from "../../validators/auth";
import { getProfileService } from "../services";

export const authProfileRoutes = new Hono<AppEnv>()
  // GET /api/v1/auth/me & alias GET /api/v1/auth/profile
  .get("/me", authMiddleware, (c) => {
    const user = c.get("user")!;
    return c.json({ user });
  })
  .get("/profile", authMiddleware, (c) => {
    const user = c.get("user")!;
    return c.json({ user });
  })
  // PUT /api/v1/auth/me
  .put("/me", authMiddleware, validate("json", updateUserSchema), async (c) => {
    const currentUser = c.get("user")!;
    const updates = c.req.valid("json");
    const result = await getProfileService(c).updateProfile({
      currentUser,
      ...updates,
    });
    return c.json(result);
  })
  // POST /api/v1/auth/roles/grant
  .post(
    "/roles/grant",
    authMiddleware,
    validate("json", grantAppRoleSchema),
    async (c) => {
      const caller = c.get("user")!;
      const body = c.req.valid("json");
      const result = await getProfileService(c).grantRole({
        caller,
        ...body,
      });
      return c.json(result);
    }
  )
  // POST /api/v1/auth/roles/revoke
  .post(
    "/roles/revoke",
    authMiddleware,
    validate("json", revokeAppRoleSchema),
    async (c) => {
      const caller = c.get("user")!;
      const body = c.req.valid("json");
      const result = await getProfileService(c).revokeRole({
        caller,
        ...body,
      });
      return c.json(result);
    }
  );

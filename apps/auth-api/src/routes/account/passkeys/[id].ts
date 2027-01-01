import { Hono } from "hono";
import type { AppEnv } from "../../../types/env";
import { validate } from "../../../validators";
import {
  passkeyIdParamSchema,
  renamePasskeySchema,
} from "../../../validators/auth";
import { getPasskeyService } from "../../services";

export const accountPasskeyByIdRoutes = new Hono<AppEnv>()
  // PATCH /api/v1/account/passkeys/:id
  .patch(
    "/",
    validate("param", passkeyIdParamSchema),
    validate("json", renamePasskeySchema),
    async (c) => {
      const user = c.get("user")!;
      const { id } = c.req.valid("param");
      const { name } = c.req.valid("json");
      const result = await getPasskeyService(c).renamePasskey({
        userId: user.id,
        passkeyId: id,
        name,
      });
      return c.json(result);
    }
  )
  // DELETE /api/v1/account/passkeys/:id
  .delete("/", validate("param", passkeyIdParamSchema), async (c) => {
    const user = c.get("user")!;
    const { id } = c.req.valid("param");
    await getPasskeyService(c).deletePasskey({
      userId: user.id,
      passkeyId: id,
    });
    return c.json({ message: "Passkey removed" });
  });

import type { RegisteredApp } from "../entities/registered-app.ts";

export interface AppRepository {
  findById(appId: string): Promise<RegisteredApp | null>;
  save(app: RegisteredApp): Promise<void>;
}

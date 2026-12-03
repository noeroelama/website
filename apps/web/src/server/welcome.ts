import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { lazyEnv } from "@website/config/env";
import { createSqlPublicPageStore } from "@website/db/sql";
import { webDb } from "./db";

const store = lazyEnv(() => createSqlPublicPageStore(webDb()));

/** The welcome (sambutan) the admin saved on the Public Page; null while none exists (the home page then shows its built-in text). */
export async function publicWelcome() {
  "use cache";
  cacheTag("welcome");
  cacheLife("minutes");
  return store().welcome();
}

import "server-only";
import type { SqlPublicPageStore } from "@website/db/sql";
import { WelcomeInputSchema } from "@website/domain/content";
import { createGuardedAction } from "./guarded-action";

export interface PublicPageDeps {
  readonly publicPage: Pick<SqlPublicPageStore, "setWelcome">;
}

export function createPublicPageActions(deps: PublicPageDeps) {
  const saveWelcome = createGuardedAction({
    permission: "public_page.edit",
    input: WelcomeInputSchema,
    handler: async (welcome, _principal, audit) => {
      await deps.publicPage.setWelcome(welcome, (before, after) =>
        audit({
          module: "public_page",
          action: "UPDATE",
          resourceType: "publicPage",
          resourceId: "welcome",
          title: "Welcome message",
          before,
          after,
          versionBefore: null,
          versionAfter: null,
          revertible: false,
        }),
      );
      return { saved: true };
    },
  });
  return { saveWelcome };
}

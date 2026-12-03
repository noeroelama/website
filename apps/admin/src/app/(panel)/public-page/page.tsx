import { can } from "@website/permissions";
import { AccessMessage } from "@/components/access-message";
import { PublicPagePage } from "@/components/public-page-page";
import { requireAdminViewer } from "@/server/context";
import { adminReads } from "@/server/wiring";

export const instant = false;

export default async function AdminPublicPage() {
  const viewer = await requireAdminViewer("/public-page", "public_page.read");
  if (typeof viewer === "string") return <AccessMessage reason={viewer} />;
  const welcome = await adminReads.welcome();
  return (
    <PublicPagePage
      welcome={welcome ?? { photo: null, name: "", text: "" }}
      canEdit={can(viewer.principal, "public_page.edit")}
    />
  );
}

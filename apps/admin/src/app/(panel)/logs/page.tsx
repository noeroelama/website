import type { Metadata } from "next";
import { can } from "@website/permissions";
import { AccessMessage } from "@/components/access-message";
import { formatUtc } from "@/components/format";
import { Button } from "@/components/ui/button";
import { Card, CardBody } from "@/components/ui/card";
import { DataTable } from "@/components/ui/data-table";
import { requireAdminViewer } from "@/server/context";
import { adminReads } from "@/server/wiring";

export const metadata: Metadata = { title: "Logs", robots: { index: false } };

export const instant = false;

export default async function LogsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const viewer = await requireAdminViewer("/logs", "logs.read");
  if (typeof viewer === "string") return <AccessMessage reason={viewer} />;
  if (!can(viewer.principal, "logs.read")) return <AccessMessage reason="no-access" />;
  const asked = (await searchParams)["level"];
  const level = asked === "warn" || asked === "error" ? asked : undefined;
  const rows = await adminReads.listLogs(level);

  return (
    <>
      <div className="admin-page-header">
        <div>
          <h1 className="admin-page-header__title">Logs</h1>
          <p className="admin-page-header__desc">
            Warnings and errors of the admin app, one row per kind (level, message, first line of
            the stack), newest first. A row goes 30 days after it was last seen. Web errors stay in
            stderr.log.
          </p>
        </div>
        <div>
          <Button href="/logs" variant={level ? "outline" : "primary"}>
            All
          </Button>{" "}
          <Button href="/logs?level=error" variant={level === "error" ? "primary" : "outline"}>
            Errors
          </Button>{" "}
          <Button href="/logs?level=warn" variant={level === "warn" ? "primary" : "outline"}>
            Warnings
          </Button>
        </div>
      </div>
      <Card className="admin-list-card">
        <CardBody flush>
          <DataTable
            rowKey={(row) => row.id}
            rows={rows}
            emptyText="Nothing logged"
            columns={[
              { key: "level", header: "Level" },
              {
                key: "message",
                header: "Message",
                render: (row) => (
                  <details>
                    <summary>{row.message}</summary>
                    <pre>{row.context}</pre>
                  </details>
                ),
              },
              { key: "count", header: "Count", align: "right" },
              {
                key: "firstSeenAt",
                header: "First seen",
                render: (row) => formatUtc(row.firstSeenAt),
              },
              {
                key: "lastSeenAt",
                header: "Last seen",
                render: (row) => formatUtc(row.lastSeenAt),
              },
            ]}
          />
        </CardBody>
      </Card>
    </>
  );
}

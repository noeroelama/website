import type { speedReport } from "@website/domain/vitals";
import { Badge, type BadgeTone } from "@/components/ui/badge";
import { Card, CardBody, CardHeader } from "@/components/ui/card";

type Report = ReturnType<typeof speedReport>;
type Rating = NonNullable<Report["apps"][number]["metrics"][number]["rating"]>;
const TONE: Record<Rating, BadgeTone> = {
  good: "success",
  "needs-improvement": "warn",
  poor: "danger",
};
const LABEL: Record<Rating, string> = {
  good: "Good",
  "needs-improvement": "Needs work",
  poor: "Poor",
};
/** CLS has no unit; the others are milliseconds. */
const show = (name: string, value: number) => (name === "CLS" ? String(value) : `${value} ms`);

function Value({ name, p75, rating }: { name: string; p75: number | null; rating: Rating | null }) {
  return p75 === null || rating === null ? (
    <>—</>
  ) : (
    <Badge tone={TONE[rating]}>
      {show(name, p75)} · {LABEL[rating]}
    </Badge>
  );
}

/** Dashboard card (step 17.2): p75 of the last 7 days per app, and the five slowest routes by LCP. */
export function SiteSpeedCard({ report }: { report: Report }) {
  return (
    <Card>
      <CardHeader
        title="Site speed"
        subtitle="Real visitors, last 7 days, 75th percentile. Green/amber/red follow Google's limits."
      />
      <CardBody>
        <div className="admin-table-wrap">
          <table className="admin-table">
            <thead>
              <tr>
                <th>App</th>
                {report.apps[0]?.metrics.map((m) => (
                  <th key={m.name}>{m.name}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {report.apps.map((app) => (
                <tr key={app.app}>
                  <td>{app.app}</td>
                  {app.metrics.map((m) => (
                    <td key={m.name}>
                      <Value name={m.name} p75={m.p75} rating={m.rating} />
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {report.slowest.length > 0 ? (
          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Slowest routes (LCP)</th>
                  <th>Visits</th>
                  <th>p75</th>
                </tr>
              </thead>
              <tbody>
                {report.slowest.map((route) => (
                  <tr key={`${route.app}${route.route}`}>
                    <td>
                      <code>
                        {route.app} {route.route}
                      </code>
                    </td>
                    <td>{route.count}</td>
                    <td>
                      <Value name="LCP" p75={route.p75} rating={route.rating} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : null}
      </CardBody>
    </Card>
  );
}

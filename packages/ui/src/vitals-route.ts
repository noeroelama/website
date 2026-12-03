/** "/events/real-slug" with params { slug: "real-slug" } -> "/events/[slug]" (catch-all: "[...slug]"). */
export function routePattern(
  pathname: string,
  params: Readonly<Record<string, string | string[] | undefined>>,
): string {
  let route = pathname;
  for (const [name, value] of Object.entries(params)) {
    if (value === undefined) continue;
    const many = Array.isArray(value);
    route = route.replace(
      `/${many ? value.join("/") : value}`,
      many ? `/[...${name}]` : `/[${name}]`,
    );
  }
  return route;
}

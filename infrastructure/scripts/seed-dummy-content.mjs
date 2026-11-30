#!/usr/bin/env node
import { randomUUID } from "node:crypto";
import { parseArgs } from "node:util";

const { values } = parseArgs({
  options: {
    copies: { type: "string", default: "2" },
    apply: { type: "boolean", default: false },
  },
});
const copies = Number(values.copies);
if (!Number.isInteger(copies) || copies < 1 || copies > 10) {
  console.error("Usage: seed-dummy-content.mjs [--copies 1-10] [--apply]");
  process.exit(2);
}
if (!process.env.DATABASE_URL) {
  console.error("Missing environment variables: DATABASE_URL");
  process.exit(2);
}

// The store's own imports leave out ".ts"; this lets plain `node` load them.
await import("./ts-register.mjs");
const { getDatabase } = await import("../../packages/db/src/sql/store.ts");
const db = getDatabase({ url: process.env.DATABASE_URL });

const COPY = /-copy-\d+$/;

// Same fields, new id and a "-copy-N" slug, so the public pages show more cards.
// Copies are skipped as sources and as already-existing slugs, so re-running adds nothing twice.
async function duplicate({ collection, slugs, kind }) {
  let query = db.collection(collection);
  if (kind) query = query.where("kind", "==", kind);
  const found = await query.get();
  const writes = [];
  for (const doc of found.docs) {
    const data = doc.data();
    if (data.deletedAt || COPY.test(data.slug)) continue;
    for (let n = 1; n <= copies; n++) {
      const slug = `${data.slug}-copy-${n}`;
      const key = kind ? `${kind}_${slug}` : slug;
      if ((await db.collection(slugs).doc(key).get()).exists) continue;
      writes.push({ collection, slugs, key, data: { ...data, slug, version: 1 } });
    }
  }
  return writes;
}

const plan = [
  ...(await duplicate({ collection: "events", slugs: "eventSlugs" })),
  ...(await duplicate({ collection: "content", slugs: "contentSlugs", kind: "news" })),
];
for (const w of plan) console.log(`${w.collection}: ${w.data.title} -> ${w.data.slug}`);
console.log(`${plan.length} copies ${values.apply ? "to write" : "would be written (dry run)"}.`);

if (values.apply) {
  for (let i = 0; i < plan.length; i += 200) {
    const batch = db.batch();
    for (const w of plan.slice(i, i + 200)) {
      const id = randomUUID();
      batch.set(db.collection(w.collection).doc(id), w.data);
      batch.set(db.collection(w.slugs).doc(w.key), { id });
    }
    await batch.commit();
  }
  console.log("Done.");
}
await db.close();

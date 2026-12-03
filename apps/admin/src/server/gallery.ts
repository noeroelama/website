import "server-only";
import { z } from "zod";
import type { SqlEventStore, SqlGalleryStore } from "@website/db/sql";
import { AlbumInputSchema, canHaveAlbum, type Album } from "@website/domain/gallery";
import { RuleViolationError } from "@website/domain/shared";
import { safeId } from "@website/security/validation";
import { createGuardedAction, type AuditBuilder } from "./guarded-action";

export interface GalleryDeps {
  readonly albums: Pick<SqlGalleryStore, "write">;
  readonly events: Pick<SqlEventStore, "get">;
  readonly now: () => Date;
}

const SaveInput = AlbumInputSchema.extend({
  id: safeId.optional(),
  version: z.number().int().min(1).nullable(),
  publish: z.boolean(),
}).strict();
const RefInput = z.object({ id: safeId, version: z.number().int().min(1) }).strict();

type Action = "CREATE" | "UPDATE" | "PUBLISH" | "UNPUBLISH" | "DELETE";

const albumAudit =
  (audit: AuditBuilder, action: Action, revertible = true) =>
  (
    before: Parameters<AuditBuilder>[0]["before"],
    after: Parameters<AuditBuilder>[0]["after"],
    current: Album | null,
    next: Album,
  ) =>
    audit({
      module: "gallery",
      action,
      resourceType: "album",
      resourceId: next.id,
      title: next.eventTitle,
      before,
      after,
      versionBefore: current?.version ?? null,
      versionAfter: next.version,
      revertible,
    });

export function createGalleryActions(deps: GalleryDeps) {
  const save = createGuardedAction({
    permission: "gallery.edit",
    input: SaveInput,
    handler: async (input, _principal, audit) => {
      const event = await deps.events.get(input.eventId);
      if (!event || !canHaveAlbum(event)) {
        throw new RuleViolationError("Choose a published event for this album.");
      }
      let action: Action = "CREATE";
      let revertible = true;
      const saved = await deps.albums.write(
        input.id ?? null,
        input.version,
        (current) => {
          const slug = input.slug || current?.slug || event.slug;
          if (current) {
            action = input.publish && !current.published ? "PUBLISH" : "UPDATE";
            revertible = current.slug === slug;
          }
          return {
            slug,
            eventId: event.id,
            eventTitle: event.title,
            eventType: event.type,
            eventStartsAt: event.startsAt,
            eventTimezone: event.timezone,
            eventLocation: event.location,
            eventDescription: event.description,
            images: input.images,
            totalPhotos: input.totalPhotos,
            albumUrl: input.albumUrl,
            published: input.publish,
            deletedAt: null,
          };
        },
        (before, after, current, next) =>
          albumAudit(audit, action, revertible)(before, after, current, next),
        deps.now(),
      );
      return { id: saved.id, slug: saved.slug, version: saved.version };
    },
  });

  const setPublished = createGuardedAction({
    permission: "gallery.edit",
    input: RefInput.extend({ published: z.boolean() }).strict(),
    handler: async ({ id, version, published }, _principal, audit) => {
      const saved = await deps.albums.write(
        id,
        version,
        (current) => ({ ...(current as Album), published }),
        albumAudit(audit, published ? "PUBLISH" : "UNPUBLISH"),
        deps.now(),
      );
      return { version: saved.version };
    },
  });

  const remove = createGuardedAction({
    permission: "gallery.edit",
    input: RefInput,
    handler: async ({ id, version }, _principal, audit) => {
      const now = deps.now();
      await deps.albums.write(
        id,
        version,
        (current) => ({ ...(current as Album), deletedAt: now }),
        albumAudit(audit, "DELETE"),
        now,
      );
      return { id };
    },
  });

  return { save, setPublished, remove };
}

const ALBUM_IMAGE_RETENTION_DAYS = 14; // the audit revert window

/** `expire` job: the image files of an album deleted more than 14 days ago go (it can no longer be reverted). */
export function createAlbumPurge(deps: {
  readonly albums: Pick<SqlGalleryStore, "listDeletedBefore" | "clearImages">;
  readonly storage: { remove(path: string): Promise<void> };
  readonly now: () => Date;
}) {
  return async (): Promise<number> => {
    const cutoff = new Date(deps.now().getTime() - ALBUM_IMAGE_RETENTION_DAYS * 86_400_000);
    const due = await deps.albums.listDeletedBefore(cutoff);
    for (const album of due) {
      for (const image of album.images) {
        await deps.storage.remove(image.path);
        await deps.storage.remove(image.thumbPath);
      }
      await deps.albums.clearImages(album.id);
    }
    return due.length;
  };
}

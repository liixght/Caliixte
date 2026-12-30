import { asArray } from "./dataWarnings.js";
import { RECORD_COLLECTIONS, validateRecord } from "./schema.js";

export const CALIIXTE_EXPORT_VERSION = 1;

export function createDataExport({ profile = null, session = null, exportedAt = new Date() } = {}) {
  const date = exportedAt instanceof Date ? exportedAt : new Date(exportedAt);
  const exportedAtIso = Number.isNaN(date.getTime())
    ? new Date().toISOString()
    : date.toISOString();

  const collections = {};
  for (const [collectionName, kind] of RECORD_COLLECTIONS) {
    const records = asArray(session?.[collectionName]);
    collections[collectionName] = records.map((record) =>
      validateRecord(kind, record) ? { ...record } : null,
    ).filter(Boolean);
  }

  return {
    schemaVersion: CALIIXTE_EXPORT_VERSION,
    app: "Caliixte",
    exportedAt: exportedAtIso,
    profile: profile && typeof profile === "object" ? { ...profile } : null,
    activeState: {
      activeWorkout: session?.activeWorkout && typeof session.activeWorkout === "object"
        ? { ...session.activeWorkout }
        : null,
      activeRun: session?.activeRun && typeof session.activeRun === "object"
        ? { ...session.activeRun }
        : null,
    },
    records: collections,
  };
}

export function serializeDataExport(snapshot) {
  return JSON.stringify(snapshot, null, 2) + "\n";
}

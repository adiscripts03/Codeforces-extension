import { openDB, type DBSchema, type IDBPDatabase } from 'idb';
import type { CodeDraft, CodeTemplate } from './types';

const DB_NAME = 'cf_enhanced_db';
const DB_VERSION = 1;
const MAX_DRAFT_BYTES = 512 * 1024;
const MAX_DRAFT_VERSIONS = 5;

interface CfEnhancedDB extends DBSchema {
  drafts: {
    key: string;
    value: CodeDraft;
  };
  templates: {
    key: string;
    value: CodeTemplate;
  };
}

let dbPromise: Promise<IDBPDatabase<CfEnhancedDB>> | null = null;

export function getDb(): Promise<IDBPDatabase<CfEnhancedDB>> {
  if (!dbPromise) {
    dbPromise = openDB<CfEnhancedDB>(DB_NAME, DB_VERSION, {
      upgrade(db) {
        if (!db.objectStoreNames.contains('drafts')) {
          db.createObjectStore('drafts', { keyPath: 'problemId' });
        }
        if (!db.objectStoreNames.contains('templates')) {
          db.createObjectStore('templates', { keyPath: 'language' });
        }
      },
    });
  }
  return dbPromise;
}

export async function getDraft(problemId: string): Promise<CodeDraft | undefined> {
  const db = await getDb();
  return db.get('drafts', problemId);
}

export async function saveDraft(
  problemId: string,
  language: string,
  code: string,
  createSnapshot = false,
): Promise<CodeDraft> {
  const truncated = code.length > MAX_DRAFT_BYTES ? code.slice(0, MAX_DRAFT_BYTES) : code;
  const db = await getDb();
  const existing = await db.get('drafts', problemId);
  const now = Date.now();
  const versions = existing?.versions ? [...existing.versions] : [];

  if (createSnapshot && existing && existing.code !== truncated) {
    versions.unshift({ code: existing.code, language: existing.language, savedAt: existing.updatedAt });
    if (versions.length > MAX_DRAFT_VERSIONS) {
      versions.length = MAX_DRAFT_VERSIONS;
    }
  }

  const record: CodeDraft = {
    problemId,
    language,
    code: truncated,
    updatedAt: now,
    versions,
  };
  await db.put('drafts', record);
  return record;
}

export async function getAllDrafts(): Promise<CodeDraft[]> {
  const db = await getDb();
  return db.getAll('drafts');
}

export async function getTemplate(language: string): Promise<CodeTemplate | undefined> {
  const db = await getDb();
  return db.get('templates', language);
}

export async function saveTemplate(language: string, code: string): Promise<CodeTemplate> {
  const db = await getDb();
  const record: CodeTemplate = { language, code, updatedAt: Date.now() };
  await db.put('templates', record);
  return record;
}

export async function deleteTemplate(language: string): Promise<void> {
  const db = await getDb();
  await db.delete('templates', language);
}

export async function getAllTemplates(): Promise<CodeTemplate[]> {
  const db = await getDb();
  return db.getAll('templates');
}

export async function clearAllIdbData(): Promise<void> {
  const db = await getDb();
  const tx = db.transaction(['drafts', 'templates'], 'readwrite');
  await Promise.all([
    tx.objectStore('drafts').clear(),
    tx.objectStore('templates').clear(),
    tx.done,
  ]);
}

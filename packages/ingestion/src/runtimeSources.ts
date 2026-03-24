import { readdir, readFile } from "node:fs/promises";
import path from "node:path";

import { importedXiaohongshuComments } from "./importedXiaohongshuComments";
import { importedXiaohongshuPosts } from "./importedXiaohongshuPosts";
import type {
  ImportedXiaohongshuCommentRecord,
  ImportedXiaohongshuPostRecord,
} from "./types";
import { XIAOHONGSHU_RUNTIME_DIR } from "./xiaohongshuCrawler";

export function mergeImportedXiaohongshuPosts(
  seededRecords: ImportedXiaohongshuPostRecord[],
  runtimeRecords: ImportedXiaohongshuPostRecord[],
) {
  const mergedById = new Map<string, ImportedXiaohongshuPostRecord>();

  for (const record of seededRecords) {
    mergedById.set(record.sourcePostId, record);
  }

  for (const record of runtimeRecords) {
    mergedById.set(record.sourcePostId, record);
  }

  return [...mergedById.values()];
}

export function mergeImportedXiaohongshuComments(
  seededRecords: ImportedXiaohongshuCommentRecord[],
  runtimeRecords: ImportedXiaohongshuCommentRecord[],
) {
  const mergedById = new Map<string, ImportedXiaohongshuCommentRecord>();

  for (const record of seededRecords) {
    mergedById.set(record.sourceCommentId, record);
  }

  for (const record of runtimeRecords) {
    mergedById.set(record.sourceCommentId, record);
  }

  return [...mergedById.values()];
}

export async function loadRuntimeImportedXiaohongshuPosts() {
  try {
    const filenames = await readdir(XIAOHONGSHU_RUNTIME_DIR);
    const matchedFiles = filenames.filter(
      (filename) =>
        filename.startsWith("xiaohongshu.") && filename.endsWith(".json"),
    );

    const runtimeRecords = (
      await Promise.all(
        matchedFiles.map(async (filename) => {
          const filePath = path.join(XIAOHONGSHU_RUNTIME_DIR, filename);
          const content = await readFile(filePath, "utf8");

          return JSON.parse(content) as ImportedXiaohongshuPostRecord[];
        }),
      )
    ).flat();

    return mergeImportedXiaohongshuPosts(
      importedXiaohongshuPosts,
      runtimeRecords,
    );
  } catch {
    return importedXiaohongshuPosts;
  }
}

export async function loadRuntimeImportedXiaohongshuComments() {
  try {
    const filenames = await readdir(XIAOHONGSHU_RUNTIME_DIR);
    const matchedFiles = filenames.filter(
      (filename) =>
        filename.startsWith("xiaohongshu-comments.") && filename.endsWith(".json"),
    );

    const runtimeRecords = (
      await Promise.all(
        matchedFiles.map(async (filename) => {
          const filePath = path.join(XIAOHONGSHU_RUNTIME_DIR, filename);
          const content = await readFile(filePath, "utf8");

          return JSON.parse(content) as ImportedXiaohongshuCommentRecord[];
        }),
      )
    ).flat();

    return mergeImportedXiaohongshuComments(
      importedXiaohongshuComments,
      runtimeRecords,
    );
  } catch {
    return importedXiaohongshuComments;
  }
}

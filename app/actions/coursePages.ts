"use server";

import fs from "fs";
import path from "path";
import matter from "gray-matter";
import { getAuthContext } from "@/lib/auth";
import { parseAudience } from "@/lib/course-access";
import { contentRoot } from "@/lib/content-path";
import { listMarkdownFilesForContentLevel } from "@/lib/course-utils";
import { coursePath, getNsiLevel, sortLevelIds } from "@/lib/nsi-levels";

export type SiteCoursePage = {
  path: string;
  title: string;
  levelLabel: string;
  chapter: string;
  privateLesson: boolean;
};

function scanCoursePages(): SiteCoursePage[] {
  const root = contentRoot();
  if (!fs.existsSync(root)) return [];

  const levels = sortLevelIds(
    fs.readdirSync(root).filter((dir) => {
      const dirPath = path.join(root, dir);
      return fs.existsSync(dirPath) && fs.statSync(dirPath).isDirectory();
    }),
  );

  const pages: SiteCoursePage[] = [];
  for (const folder of levels) {
    const meta = getNsiLevel(folder);
    for (const { filePath, slug } of listMarkdownFilesForContentLevel(folder)) {
      const { data } = matter(fs.readFileSync(filePath, "utf8"));
      if (data.revisionSheet === true) continue;
      pages.push({
        path: coursePath(folder, slug),
        title: String(data.title || slug),
        levelLabel: meta.label,
        chapter: String(data.chapter || "Cours"),
        privateLesson: parseAudience(data).kind === "accounts",
      });
    }
  }

  pages.sort(
    (a, b) =>
      a.levelLabel.localeCompare(b.levelLabel, "fr") ||
      a.chapter.localeCompare(b.chapter, "fr") ||
      a.title.localeCompare(b.title, "fr"),
  );
  return pages;
}

export async function listAllCoursePages(): Promise<SiteCoursePage[]> {
  const auth = await getAuthContext();
  if (!auth.isElevated) return [];
  return scanCoursePages();
}

import { BookOpen, FlaskConical, Folder, PencilLine } from "lucide-react";
import type { ResourceKind } from "@/lib/chapter-utils";

const ICONS = { cours: BookOpen, exercices: PencilLine, tp: FlaskConical, projet: Folder };

export default function ResourceKindIcon({ kind, size = 15 }: { kind: ResourceKind; size?: number }) {
  const Icon = ICONS[kind];
  return <Icon size={size} aria-hidden />;
}

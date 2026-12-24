import { isValidElement, type ComponentPropsWithoutRef } from "react";
import { codeLanguage } from "@/lib/course-reading";
import CopierCode from "./CopierCode";

/** Bloc de code d'un cours : langage affiché, coloration (rehype-highlight) et bouton de copie. */
export default function CodeCours({ children, ...props }: ComponentPropsWithoutRef<"pre">) {
  const language = isValidElement<{ className?: string }>(children) ? codeLanguage(children.props.className) : "";
  if (!language) return <pre {...props}>{children}</pre>;
  return (
    <div className="cours-code">
      <div className="cours-code-tete">
        <span>{language}</span>
        <CopierCode />
      </div>
      <pre {...props}>{children}</pre>
    </div>
  );
}

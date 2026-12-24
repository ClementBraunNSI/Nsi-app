import type { QueryResult } from "@/lib/enquetes/engines";
import styles from "./Enquete.module.css";

const MAX_ROWS = 200;
// Une valeur courte (date, nom, nombre) reste sur une ligne : « 2026-10-12 » ne se coupe pas au tiret.
const SHORT_CELL = 12;

/** « 4 lignes », ou « 350 lignes, dont les 200 premières ci-dessous ». */
export function countRows(result: QueryResult) {
  const total = result.total ?? result.rows.length;
  const shown = Math.min(result.rows.length, MAX_ROWS);
  return `${total} ligne${total > 1 ? "s" : ""}${total > shown ? `, dont les ${shown} premières ci-dessous` : ""}`;
}

export function ResultTable({ result }: { result: QueryResult }) {
  return (
    <table className={styles.table}>
      <thead>
        <tr>
          {result.columns.map((column, index) => (
            <th key={`${column}-${index}`} scope="col">{column}</th>
          ))}
        </tr>
      </thead>
      <tbody>
        {result.rows.slice(0, MAX_ROWS).map((row, rowIndex) => (
          <tr key={rowIndex}>
            {row.map((cell, cellIndex) => (
              <td key={cellIndex} className={cell !== null && String(cell).length <= SHORT_CELL ? styles.court : undefined}>
                {cell === null ? <em>vide</em> : String(cell)}
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

/** The carrier's role in a chart's child table. */
export const DATA_TABLE_ROLE = "dataTable";

const CLASS = "bkm-data-table";

/** Writes `description` as a `<table>` (caption, a header row, a row header per row) into `panel`, replacing what it held. */
export const writeDataTable = (panel, description, caption) => {
  const doc = panel.ownerDocument;
  const table = doc.createElement("table");
  table.className = `${CLASS}__table`;
  const cap = doc.createElement("caption");
  cap.className = `${CLASS}__caption`;
  cap.textContent = caption;
  table.append(cap);
  const head = doc.createElement("thead");
  const headRow = doc.createElement("tr");
  for (const column of description.columns) {
    const th = doc.createElement("th");
    th.scope = "col";
    th.textContent = column.label;
    if (column.numeric) {
      th.dataset.numeric = "";
    }
    headRow.append(th);
  }
  head.append(headRow);
  const body = doc.createElement("tbody");
  for (const row of description.rows) {
    const tr = doc.createElement("tr");
    const th = doc.createElement("th");
    th.scope = "row";
    th.textContent = row.header;
    tr.append(th);
    row.cells.forEach((cell, i) => {
      const td = doc.createElement("td");
      td.textContent = cell;
      if (description.columns[i + 1]?.numeric) {
        td.dataset.numeric = "";
      }
      tr.append(td);
    });
    body.append(tr);
  }
  table.append(head, body);
  panel.replaceChildren(table);
};

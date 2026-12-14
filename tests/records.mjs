import test from "node:test";
import assert from "node:assert/strict";
import {
  parse,
  changes,
  headers,
  roles,
  cents,
  client,
  Expired,
  Uncertain,
} from "../src/private.ts";
const grid = (rows) => ({
  rowData: rows.map((row) => ({
    values: row.map((s) => ({
      userEnteredValue: { stringValue: s },
      formattedValue: s,
    })),
  })),
});
function example() {
  return Object.entries(headers).map(([title, h], sheetId) => ({
    properties: { title, sheetId },
    data: [grid([h]), grid(roles.map((k, i) => [k, "member" + i]))],
  }));
}
test("empty sheets, private mapping, raw user strings and numeric USD", () => {
  const data = parse(example());
  assert.equal(data.rows.length, 0);
  assert.equal(data.names.length, 4);
  const cells = changes(data, "Expenses", [
    "2027-02-18",
    "=SUM(A1)",
    "member0",
    "1.25",
    "",
  ])[0].appendCells.rows[0].values;
  assert.equal(cells[1].userEnteredValue.stringValue, "=SUM(A1)");
  assert.equal(cells[3].userEnteredValue.numberValue, 1.25);
  assert.equal(cents("$1,023.40"), 102340);
  for (const s of ["1,3", "-5", "12.003", ""]) assert.equal(cents(s), null);
});
test("native Sheets dates, blank rows, changed cells only, stale and formula guards", () => {
  const sheets = example();
  sheets[2].data[0] = grid([
    headers.Expenses,
    [],
    ["date", "food", "member0", "1.25", ""],
  ]);
  const cells = sheets[2].data[0].rowData[2].values;
  cells[0].effectiveValue = { numberValue: 25569 };
  const data = parse(sheets),
    old = data.rows[0];
  assert.equal(old.values[0], "1970-01-01");
  const next = old.values.with(1, "new");
  const updates = changes(data, "Expenses", next, old);
  assert.equal(updates.length, 1);
  assert.deepEqual(updates[0].updateCells.start, {
    sheetId: 2,
    rowIndex: 2,
    columnIndex: 1,
  });
  cells[1].userEnteredValue.stringValue = "changed";
  assert.throws(() => changes(parse(sheets), "Expenses", next, old));
  cells[2].userEnteredValue = { formulaValue: "=A1" };
  const locked = parse(sheets);
  assert.throws(() => changes(locked, "Expenses", next, locked.rows[0]));
  sheets[0].data[0] = grid([["wrong"]]);
  assert.throws(() => parse(sheets));
});
test("expiry, denied access, unknown write outcome and logout during preflight", async (t) => {
  const api = client("fake", "fake");
  let writes = 0,
    status = 401;
  t.mock.method(globalThis, "fetch", async (_, opts) => {
    assert.equal(opts.cache, "no-store");
    if (opts.method === "POST") {
      writes++;
      throw new TypeError();
    }
    return Response.json({ sheets: example() }, { status });
  });
  await assert.rejects(api.read, Expired);
  status = 403;
  await assert.rejects(api.read, /权限/);
  status = 200;
  const data = await api.read();
  await api.save(data, "Accommodation", [], undefined, () => false);
  assert.equal(writes, 0);
  await assert.rejects(api.save(data, "Accommodation", []), Uncertain);
  assert.equal(writes, 1);
});
test("delete only the selected business cells; protect headers and conflicting changes", () => {
  for (const [i, tab] of Object.keys(headers).entries()) {
    const sheets = example();
    sheets[i].data[0] = grid([headers[tab], ["test"]]);
    const data = parse(sheets);
    const row = data.rows[0];
    const [op] = changes(data, tab, null, row);
    assert.deepEqual(op.updateCells, {
      range: {
        sheetId: i,
        startRowIndex: 1,
        endRowIndex: 2,
        startColumnIndex: 0,
        endColumnIndex: headers[tab].length,
      },
      rows: [],
      fields: "userEnteredValue",
    });
    assert.throws(() => changes(data, tab, null, { ...row, index: 0 }));
    assert.throws(() =>
      changes(data, tab, null, { ...row, snapshot: "different" }),
    );
  }
});

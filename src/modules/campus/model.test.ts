import { expect, it } from "vitest";
import { parse, csv } from "./model";
it("reads quoted fields, BOM, embedded commas, Unicode and leading zeros", () => {
  const rows = parse(
    csv([
      ["code", "name", "credits"],
      ["001", '陈, "Sky"', 2],
      ["x2", "Zoë", 0],
    ]),
  );
  expect(rows[0]).toEqual({ code: "001", label: '陈, "Sky"', credits: 2 });
  expect(rows[1].credits).toBe(0);
  expect(parse("学号,姓名,剩余课时\r\n001,小明,1")).toHaveLength(1);
});
it("rejects malformed rows and duplicate codes without partial import", () => {
  for (const r of [
    "X,Joe,1\nx,Other,2",
    "1,A,-2",
    "1,A,3.5",
    "2,A,",
    'A,"Hi,1',
    "wrong",
    "a,,3",
    "=formula,Joe,2",
  ])
    expect(() => parse("code,name,credits\n" + r)).toThrow();
});
it("escapes spreadsheet formulas in untrusted text cells", () => {
  expect(csv([["=1+2", " +SUM(1,2)", "@name"]])).toContain(
    `"'=1+2","' +SUM(1,2)","'@name"`,
  );
});

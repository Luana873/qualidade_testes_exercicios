import { isForeignKeyViolation } from "../../src/database/foreign-key-violation";

describe("isForeignKeyViolation", () => {
  test("retorna true para um erro PostgreSQL com code 23503", () => {
    expect(isForeignKeyViolation({ code: "23503" })).toBe(true);
  });

  test.each([
    [null],
    [undefined],
    ["23505"],
    [23503],
    [{}],
    [{ code: "outro" }],
  ])("retorna false para %p", (entrada) => {
    expect(isForeignKeyViolation(entrada)).toBe(false);
  });
});

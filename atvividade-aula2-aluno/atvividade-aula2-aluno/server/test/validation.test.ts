import { HttpError } from "../src/errors";
import {
  parseId,
  positiveInteger,
  validateBody,
  validateName,
} from "../src/validation";

// Executa a função e devolve o erro lançado (falha se nada for lançado).
function capturarErro(fn: () => unknown): unknown {
  try {
    fn();
  } catch (error) {
    return error;
  }
  throw new Error("A função deveria ter lançado um erro, mas retornou normalmente.");
}

function esperarHttpError400(fn: () => unknown) {
  const error = capturarErro(fn);
  expect(error).toBeInstanceOf(HttpError);
  expect((error as HttpError).statusCode).toBe(400);
}

describe("positiveInteger", () => {
  test.each([[1], [2147483647]])(
    "retorna o próprio número quando o valor é %p (limite permitido)",
    (valor) => {
      expect(positiveInteger(valor, "RA")).toBe(valor);
    },
  );

  test.each([
    [0],
    [-1],
    [1.5],
    [NaN],
    [Infinity],
    [2147483648],
    ["123"],
    [null],
    [undefined],
  ])("rejeita %p com HttpError 400", (valor) => {
    esperarHttpError400(() => positiveInteger(valor, "RA"));
  });
});

describe("parseId", () => {
  test.each([
    ["1", 1],
    ["2147483647", 2147483647],
  ])("converte a string %p para o número %p", (valor, esperado) => {
    expect(parseId(valor, "RA")).toBe(esperado);
  });

  test.each([
    ["1abc"],
    ["1.2"],
    ["1e2"],
    [""],
    ["-1"],
    ["0"],
    ["2147483648"],
    [123],
  ])("rejeita %p com HttpError 400", (valor) => {
    esperarHttpError400(() => parseId(valor, "RA"));
  });
});

describe("validateName", () => {
  test.each([["Ana"], ["a".repeat(100)]])(
    "retorna o nome recebido quando é válido (%p)",
    (nome) => {
      expect(validateName(nome)).toBe(nome);
    },
  );

  test.each([
    [""],
    ["ab"],
    ["   "],
    [" a "],
    ["a".repeat(101)],
    [123],
    [null],
    [undefined],
  ])("rejeita o nome %p com HttpError 400", (nome) => {
    esperarHttpError400(() => validateName(nome));
  });
});

describe("validateBody", () => {
  test("retorna a mesma referência de um objeto congelado, sem modificá-lo", () => {
    const corpo = Object.freeze({ name: "Ana" });

    const resultado = validateBody(corpo);

    expect(resultado).toBe(corpo);
    expect(Object.isFrozen(resultado)).toBe(true);
    expect(resultado).toEqual({ name: "Ana" });
  });

  test.each([[null], [undefined], [[]], ["Ana"], [12]])(
    "rejeita %p com HttpError 400",
    (valor) => {
      esperarHttpError400(() => validateBody(valor));
    },
  );

  test("aceita campos extras e retorna a mesma referência sem alterar o objeto", () => {
    const corpo = { name: "Ana", extra: true };

    const resultado = validateBody(corpo);

    expect(resultado).toBe(corpo);
    expect(corpo).toEqual({ name: "Ana", extra: true });
  });
});

import { HttpError } from "../../../src/errors";
import type { Enrollment } from "../../../src/modules/enrollments/enrollments.repository";
import { EnrollmentsService } from "../../../src/modules/enrollments/enrollments.service";

const DATA_FIXA = new Date("2026-01-15T10:00:00.000Z");

async function capturarErro(promise: Promise<unknown>): Promise<unknown> {
  try {
    await promise;
  } catch (error) {
    return error;
  }
  throw new Error("A promise deveria ter sido rejeitada, mas foi resolvida.");
}

async function esperarHttpError(promise: Promise<unknown>, statusCode: number) {
  const error = await capturarErro(promise);
  expect(error).toBeInstanceOf(HttpError);
  expect((error as HttpError).statusCode).toBe(statusCode);
}

describe("EnrollmentsService", () => {
  let repository: {
    create: jest.Mock;
    findAll: jest.Mock;
    findOne: jest.Mock;
  };
  let service: EnrollmentsService;
  let matricula: Enrollment;

  beforeEach(() => {
    repository = { create: jest.fn(), findAll: jest.fn(), findOne: jest.fn() };
    service = new EnrollmentsService(repository);
    matricula = { studentRa: 123, courseId: 1, enrolledAt: DATA_FIXA };
  });

  afterEach(() => {
    jest.resetAllMocks();
    jest.restoreAllMocks();
  });

  describe("create", () => {
    test("cria a matrícula válida e envia studentRa e courseId separados, nessa ordem", async () => {
      repository.create.mockResolvedValue(matricula);

      const resultado = await service.create({ studentRa: 123, courseId: 1 });

      expect(resultado).toEqual(matricula);
      expect(repository.create).toHaveBeenCalledTimes(1);
      expect(repository.create).toHaveBeenCalledWith(123, 1);
    });

    test.each([
      ["studentRa igual a 0", { studentRa: 0, courseId: 1 }],
      ["courseId igual a 0", { studentRa: 123, courseId: 0 }],
    ])(
      "lança erro 400 com %s sem chamar repository.create",
      async (_cenario, entrada) => {
        await esperarHttpError(service.create(entrada), 400);

        expect(repository.create).not.toHaveBeenCalled();
      },
    );

    test("lança erro 404 quando aluno ou disciplina não existem (violação de chave estrangeira)", async () => {
      repository.create.mockRejectedValue({ code: "23503" });

      await esperarHttpError(service.create({ studentRa: 123, courseId: 1 }), 404);
    });

    test("lança erro 409 quando a matrícula está duplicada (violação de unicidade)", async () => {
      repository.create.mockRejectedValue({ code: "23505" });

      await esperarHttpError(service.create({ studentRa: 123, courseId: 1 }), 409);
    });

    test("propaga a mesma instância de Error em uma falha inesperada na criação", async () => {
      const falha = new Error("falha inesperada");
      repository.create.mockRejectedValue(falha);

      const error = await capturarErro(
        service.create({ studentRa: 123, courseId: 1 }),
      );

      expect(error).toBe(falha);
    });
  });

  describe("findAll", () => {
    test("retorna a lista de matrículas e chama repository.findAll uma vez, sem argumentos", async () => {
      const lista: Enrollment[] = [
        matricula,
        { studentRa: 456, courseId: 2, enrolledAt: DATA_FIXA },
      ];
      repository.findAll.mockResolvedValue(lista);

      const resultado = await service.findAll();

      expect(resultado).toEqual(lista);
      expect(repository.findAll).toHaveBeenCalledTimes(1);
      expect(repository.findAll).toHaveBeenCalledWith();
    });
  });

  describe("findOne", () => {
    test("lança erro 404 quando a matrícula não existe e encaminha os dois identificadores na ordem correta", async () => {
      repository.findOne.mockResolvedValue(undefined);

      await esperarHttpError(service.findOne(123, 1), 404);

      expect(repository.findOne).toHaveBeenCalledTimes(1);
      expect(repository.findOne).toHaveBeenCalledWith(123, 1);
    });

    test("retorna a matrícula existente e chama repository.findOne uma vez com ambos os identificadores", async () => {
      repository.findOne.mockResolvedValue(matricula);

      const resultado = await service.findOne(123, 1);

      expect(resultado).toEqual(matricula);
      expect(repository.findOne).toHaveBeenCalledTimes(1);
      expect(repository.findOne).toHaveBeenCalledWith(123, 1);
    });
  });
});

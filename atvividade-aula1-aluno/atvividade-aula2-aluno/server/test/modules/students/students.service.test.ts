import { HttpError } from "../../../src/errors";
import type { Student } from "../../../src/modules/students/students.repository";
import { StudentsService } from "../../../src/modules/students/students.service";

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

describe("StudentsService", () => {
  let repository: {
    create: jest.Mock;
    findAll: jest.Mock;
    findOne: jest.Mock;
  };
  let service: StudentsService;

  beforeEach(() => {
    repository = { create: jest.fn(), findAll: jest.fn(), findOne: jest.fn() };
    service = new StudentsService(repository);
  });

  afterEach(() => {
    jest.resetAllMocks();
    jest.restoreAllMocks();
  });

  describe("create", () => {
    test("cria o aluno com dados válidos e retorna o registro criado", async () => {
      const criado: Student = { ra: 123, name: "Ana" };
      repository.create.mockResolvedValue(criado);

      const resultado = await service.create({ ra: 123, name: "Ana" });

      expect(resultado).toEqual(criado);
      expect(repository.create).toHaveBeenCalledTimes(1);
      expect(repository.create).toHaveBeenCalledWith({ ra: 123, name: "Ana" });
    });

    test("lança erro 400 para RA inválido sem chamar repository.create", async () => {
      await esperarHttpError(service.create({ ra: 0, name: "Ana" }), 400);

      expect(repository.create).not.toHaveBeenCalled();
    });

    test("lança erro 409 quando o RA está duplicado (violação de unicidade)", async () => {
      repository.create.mockRejectedValue({ code: "23505" });

      await esperarHttpError(service.create({ ra: 123, name: "Ana" }), 409);
    });

    test("propaga a mesma instância de Error em uma falha inesperada na criação", async () => {
      const falha = new Error("falha inesperada");
      repository.create.mockRejectedValue(falha);

      const error = await capturarErro(service.create({ ra: 123, name: "Ana" }));

      expect(error).toBe(falha);
    });
  });

  describe("findAll", () => {
    test("retorna a lista de alunos e chama repository.findAll uma vez, sem argumentos", async () => {
      const lista: Student[] = [
        { ra: 123, name: "Ana" },
        { ra: 456, name: "Bruno" },
      ];
      repository.findAll.mockResolvedValue(lista);

      const resultado = await service.findAll();

      expect(resultado).toEqual(lista);
      expect(repository.findAll).toHaveBeenCalledTimes(1);
      expect(repository.findAll).toHaveBeenCalledWith();
    });
  });

  describe("findOne", () => {
    test("lança erro 404 quando o aluno com RA 123 não existe", async () => {
      repository.findOne.mockResolvedValue(undefined);

      await esperarHttpError(service.findOne(123), 404);
    });

    test("retorna o aluno existente e chama repository.findOne uma vez com o RA 123", async () => {
      const aluno: Student = { ra: 123, name: "Ana" };
      repository.findOne.mockResolvedValue(aluno);

      const resultado = await service.findOne(123);

      expect(resultado).toEqual(aluno);
      expect(repository.findOne).toHaveBeenCalledTimes(1);
      expect(repository.findOne).toHaveBeenCalledWith(123);
    });
  });
});

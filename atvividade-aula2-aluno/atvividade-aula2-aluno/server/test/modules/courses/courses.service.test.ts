import { HttpError } from "../../../src/errors";
import type {
  Course,
  CourseRepository,
} from "../../../src/modules/courses/courses.repository";
import { CoursesService } from "../../../src/modules/courses/courses.service";

// Aguarda a promise e devolve o erro com o qual ela foi rejeitada.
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

describe("CoursesService", () => {
  // Mock: verifica as interações (chamadas e argumentos).
  let repository: {
    create: jest.Mock;
    findAll: jest.Mock;
    findOne: jest.Mock;
  };
  let service: CoursesService;

  beforeEach(() => {
    repository = { create: jest.fn(), findAll: jest.fn(), findOne: jest.fn() };
    service = new CoursesService(repository);
  });

  afterEach(() => {
    jest.resetAllMocks();
    jest.restoreAllMocks();
  });

  describe("create", () => {
    test("cria a disciplina com dados válidos e retorna o registro criado", async () => {
      const criado: Course = { id: 1, name: "Qualidade" };
      repository.create.mockResolvedValue(criado);

      const resultado = await service.create({ name: "Qualidade" });

      expect(resultado).toEqual(criado);
      expect(repository.create).toHaveBeenCalledTimes(1);
      expect(repository.create).toHaveBeenCalledWith({ name: "Qualidade" });
    });

    test.each([[null], [{}], [{ name: "A" }]])(
      "rejeita a entrada inválida %p com erro 400 sem chamar repository.create",
      async (entrada) => {
        await esperarHttpError(service.create(entrada), 400);

        expect(repository.create).not.toHaveBeenCalled();
      },
    );

    test("lança erro 409 quando o nome está duplicado (violação de unicidade)", async () => {
      repository.create.mockRejectedValue({ code: "23505" });

      await esperarHttpError(service.create({ name: "Qualidade" }), 409);
    });

    test("encaminha ao repositório somente o campo name, ignorando campos extras", async () => {
      repository.create.mockResolvedValue({ id: 1, name: "Qualidade" });

      await service.create({ name: "Qualidade", extra: true });

      expect(repository.create).toHaveBeenCalledTimes(1);
      expect(repository.create).toHaveBeenCalledWith({ name: "Qualidade" });
    });

    test("propaga a mesma instância de Error em uma falha inesperada de create", async () => {
      const falha = new Error("falha inesperada");
      repository.create.mockRejectedValue(falha);

      const error = await capturarErro(service.create({ name: "Qualidade" }));

      expect(error).toBe(falha);
    });
  });

  describe("findAll", () => {
    test("retorna a lista fornecida pelo stub com uma única chamada ao repositório", async () => {
      // Stub: resposta predefinida.
      const lista: Course[] = [
        { id: 1, name: "Qualidade" },
        { id: 2, name: "Testes" },
      ];
      repository.findAll.mockResolvedValue(lista);

      const resultado = await service.findAll();

      expect(resultado).toEqual(lista);
      expect(repository.findAll).toHaveBeenCalledTimes(1);
    });

    test("propaga a mesma instância de Error em uma falha inesperada de findAll", async () => {
      const falha = new Error("falha inesperada");
      repository.findAll.mockRejectedValue(falha);

      const error = await capturarErro(service.findAll());

      expect(error).toBe(falha);
    });
  });

  describe("findOne", () => {
    test("retorna o registro existente e encaminha o identificador ao repositório", async () => {
      const registro: Course = { id: 123, name: "Qualidade" };
      repository.findOne.mockResolvedValue(registro);

      const resultado = await service.findOne(123);

      expect(resultado).toEqual(registro);
      expect(repository.findOne).toHaveBeenCalledTimes(1);
      expect(repository.findOne).toHaveBeenCalledWith(123);
    });

    test("lança erro 404 quando o repositório retorna undefined", async () => {
      repository.findOne.mockResolvedValue(undefined);

      await esperarHttpError(service.findOne(123), 404);
    });

    test("lança erro 400 para identificador inválido sem consultar o repositório", async () => {
      await esperarHttpError(service.findOne(0), 400);

      expect(repository.findOne).not.toHaveBeenCalled();
    });

    test("propaga a mesma instância de Error em uma falha inesperada de findOne", async () => {
      const falha = new Error("falha inesperada");
      repository.findOne.mockRejectedValue(falha);

      const error = await capturarErro(service.findOne(123));

      expect(error).toBe(falha);
    });
  });

  describe("uso de spy", () => {
    test("observa o findOne de um stub existente com jest.spyOn", async () => {
      const registro: Course = { id: 1, name: "Qualidade" };
      // Stub com métodos assíncronos; o spy observa a chamada sem substituí-la.
      const stub: CourseRepository = {
        create: async () => registro,
        findAll: async () => [registro],
        findOne: async () => registro,
      };
      const spy = jest.spyOn(stub, "findOne");
      const serviceComSpy = new CoursesService(stub);

      const resultado = await serviceComSpy.findOne(1);

      expect(resultado).toEqual(registro);
      expect(spy).toHaveBeenCalledTimes(1);
      expect(spy).toHaveBeenCalledWith(1);
    });
  });
});

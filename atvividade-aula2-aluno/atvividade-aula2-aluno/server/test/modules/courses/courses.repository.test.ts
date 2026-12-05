import type { Database } from "../../../src/database/connection";
import {
  PgCourseRepository,
  type Course,
} from "../../../src/modules/courses/courses.repository";

// Normaliza espaços e quebras de linha para que a formatação do SQL não cause falhas.
const normalizar = (sql: string) => sql.replace(/\s+/g, " ").trim();

describe("PgCourseRepository", () => {
  let query: jest.Mock;
  let repository: PgCourseRepository;

  beforeEach(() => {
    query = jest.fn();
    const db: Database = { query };
    repository = new PgCourseRepository(db);
  });

  afterEach(() => {
    jest.resetAllMocks();
    jest.restoreAllMocks();
  });

  describe("create", () => {
    test("insere em courses com parâmetros [name], retorna id e name e devolve a linha criada", async () => {
      const linha: Course = { id: 7, name: "Qualidade" };
      query.mockResolvedValue({ rows: [linha] });

      const resultado = await repository.create({ name: "Qualidade" });

      expect(resultado).toEqual(linha);
      expect(query).toHaveBeenCalledTimes(1);
      const [sql, parametros] = query.mock.calls[0];
      expect(normalizar(sql)).toContain("INSERT INTO courses (name) VALUES ($1)");
      expect(normalizar(sql)).toContain("RETURNING id, name");
      expect(parametros).toEqual(["Qualidade"]);
    });

    test("propaga a mesma instância de Error quando query rejeita em create", async () => {
      const falha = new Error("falha do banco");
      query.mockRejectedValue(falha);

      await expect(repository.create({ name: "Qualidade" })).rejects.toBe(falha);
    });
  });

  describe("findAll", () => {
    test("seleciona id e name de courses ordenando por id, sem array de parâmetros", async () => {
      const linhas: Course[] = [
        { id: 1, name: "Qualidade" },
        { id: 2, name: "Testes" },
      ];
      query.mockResolvedValue({ rows: linhas });

      const resultado = await repository.findAll();

      expect(resultado).toEqual(linhas);
      expect(query).toHaveBeenCalledTimes(1);
      const chamada = query.mock.calls[0];
      expect(chamada).toHaveLength(1);
      expect(normalizar(chamada[0])).toContain("SELECT id, name FROM courses");
      expect(normalizar(chamada[0])).toContain("ORDER BY id");
    });

    test("retorna lista vazia quando rows é []", async () => {
      query.mockResolvedValue({ rows: [] });

      await expect(repository.findAll()).resolves.toEqual([]);
    });

    test("propaga a mesma instância de Error quando query rejeita em findAll", async () => {
      const falha = new Error("falha do banco");
      query.mockRejectedValue(falha);

      await expect(repository.findAll()).rejects.toBe(falha);
    });
  });

  describe("findOne", () => {
    test("filtra por id = $1 com parâmetros [7] e retorna a primeira linha", async () => {
      const linhas: Course[] = [
        { id: 7, name: "Qualidade" },
        { id: 8, name: "Outra" },
      ];
      query.mockResolvedValue({ rows: linhas });

      const resultado = await repository.findOne(7);

      expect(resultado).toEqual(linhas[0]);
      expect(query).toHaveBeenCalledTimes(1);
      const [sql, parametros] = query.mock.calls[0];
      expect(normalizar(sql)).toContain("SELECT id, name FROM courses");
      expect(normalizar(sql)).toContain("WHERE id = $1");
      expect(parametros).toEqual([7]);
    });

    test("retorna undefined quando rows é []", async () => {
      query.mockResolvedValue({ rows: [] });

      await expect(repository.findOne(7)).resolves.toBeUndefined();
    });

    test("propaga a mesma instância de Error quando query rejeita em findOne", async () => {
      const falha = new Error("falha do banco");
      query.mockRejectedValue(falha);

      await expect(repository.findOne(7)).rejects.toBe(falha);
    });
  });
});

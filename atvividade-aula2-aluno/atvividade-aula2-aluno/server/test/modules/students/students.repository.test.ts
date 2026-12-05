import type { Database } from "../../../src/database/connection";
import {
  PgStudentRepository,
  type Student,
} from "../../../src/modules/students/students.repository";

// Normaliza espaços e quebras de linha para que a formatação do SQL não cause falhas.
const normalizar = (sql: string) => sql.replace(/\s+/g, " ").trim();

describe("PgStudentRepository", () => {
  let query: jest.Mock;
  let repository: PgStudentRepository;

  beforeEach(() => {
    query = jest.fn();
    const db: Database = { query };
    repository = new PgStudentRepository(db);
  });

  afterEach(() => {
    jest.resetAllMocks();
    jest.restoreAllMocks();
  });

  describe("create", () => {
    test("insere em students com parâmetros [ra, name], retorna ra e name e devolve a linha criada", async () => {
      const linha: Student = { ra: 123, name: "Ana" };
      query.mockResolvedValue({ rows: [linha] });

      const resultado = await repository.create({ ra: 123, name: "Ana" });

      expect(resultado).toEqual(linha);
      expect(query).toHaveBeenCalledTimes(1);
      const [sql, parametros] = query.mock.calls[0];
      expect(normalizar(sql)).toContain(
        "INSERT INTO students (ra, name) VALUES ($1, $2)",
      );
      expect(normalizar(sql)).toContain("RETURNING ra, name");
      expect(parametros).toEqual([123, "Ana"]);
    });

    test("propaga a mesma instância de Error quando query rejeita em create", async () => {
      const falha = new Error("falha do banco");
      query.mockRejectedValue(falha);

      await expect(repository.create({ ra: 123, name: "Ana" })).rejects.toBe(falha);
    });
  });

  describe("findAll", () => {
    test("seleciona ra e name de students ordenando por name, sem array de parâmetros", async () => {
      const linhas: Student[] = [
        { ra: 123, name: "Ana" },
        { ra: 456, name: "Bruno" },
      ];
      query.mockResolvedValue({ rows: linhas });

      const resultado = await repository.findAll();

      expect(resultado).toEqual(linhas);
      expect(query).toHaveBeenCalledTimes(1);
      const chamada = query.mock.calls[0];
      expect(chamada).toHaveLength(1);
      expect(normalizar(chamada[0])).toContain("SELECT ra, name FROM students");
      expect(normalizar(chamada[0])).toContain("ORDER BY name");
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
    test("filtra por ra = $1 com parâmetros [123] e retorna a primeira linha", async () => {
      const linhas: Student[] = [
        { ra: 123, name: "Ana" },
        { ra: 456, name: "Bruno" },
      ];
      query.mockResolvedValue({ rows: linhas });

      const resultado = await repository.findOne(123);

      expect(resultado).toEqual(linhas[0]);
      expect(query).toHaveBeenCalledTimes(1);
      const [sql, parametros] = query.mock.calls[0];
      expect(normalizar(sql)).toContain("SELECT ra, name FROM students");
      expect(normalizar(sql)).toContain("WHERE ra = $1");
      expect(parametros).toEqual([123]);
    });

    test("retorna undefined quando rows é []", async () => {
      query.mockResolvedValue({ rows: [] });

      await expect(repository.findOne(123)).resolves.toBeUndefined();
    });

    test("propaga a mesma instância de Error quando query rejeita em findOne", async () => {
      const falha = new Error("falha do banco");
      query.mockRejectedValue(falha);

      await expect(repository.findOne(123)).rejects.toBe(falha);
    });
  });
});

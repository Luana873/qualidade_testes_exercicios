import type { Database } from "../../../src/database/connection";
import {
  PgEnrollmentRepository,
  type Enrollment,
} from "../../../src/modules/enrollments/enrollments.repository";

// Normaliza espaços e quebras de linha para que a formatação do SQL não cause falhas.
const normalizar = (sql: string) => sql.replace(/\s+/g, " ").trim();

const DATA_FIXA = new Date("2026-01-15T10:00:00.000Z");

const ALIASES = [
  'student_ra AS "studentRa"',
  'course_id AS "courseId"',
  'enrolled_at AS "enrolledAt"',
];

function esperarAliases(sql: string) {
  for (const alias of ALIASES) {
    expect(normalizar(sql)).toContain(alias);
  }
}

describe("PgEnrollmentRepository", () => {
  let query: jest.Mock;
  let repository: PgEnrollmentRepository;
  let linha: Enrollment;

  beforeEach(() => {
    query = jest.fn();
    const db: Database = { query };
    repository = new PgEnrollmentRepository(db);
    linha = { studentRa: 123, courseId: 7, enrolledAt: DATA_FIXA };
  });

  afterEach(() => {
    jest.resetAllMocks();
    jest.restoreAllMocks();
  });

  describe("create", () => {
    test("insere em enrollments com parâmetros [123, 7], usa os aliases camelCase no RETURNING e devolve a linha criada", async () => {
      query.mockResolvedValue({ rows: [linha] });

      const resultado = await repository.create(123, 7);

      expect(resultado).toEqual(linha);
      expect(resultado.enrolledAt).toBe(DATA_FIXA);
      expect(query).toHaveBeenCalledTimes(1);
      const [sql, parametros] = query.mock.calls[0];
      expect(normalizar(sql)).toContain(
        "INSERT INTO enrollments (student_ra, course_id) VALUES ($1, $2)",
      );
      expect(normalizar(sql)).toContain("RETURNING");
      esperarAliases(sql);
      expect(parametros).toEqual([123, 7]);
    });

    test("propaga a mesma instância de Error quando query rejeita em create", async () => {
      const falha = new Error("falha do banco");
      query.mockRejectedValue(falha);

      await expect(repository.create(123, 7)).rejects.toBe(falha);
    });
  });

  describe("findAll", () => {
    test("seleciona de enrollments com aliases camelCase e ORDER BY student_ra, course_id, sem array de parâmetros", async () => {
      const linhas: Enrollment[] = [
        linha,
        { studentRa: 456, courseId: 2, enrolledAt: DATA_FIXA },
      ];
      query.mockResolvedValue({ rows: linhas });

      const resultado = await repository.findAll();

      expect(resultado).toEqual(linhas);
      expect(query).toHaveBeenCalledTimes(1);
      const chamada = query.mock.calls[0];
      expect(chamada).toHaveLength(1);
      expect(normalizar(chamada[0])).toContain("FROM enrollments");
      esperarAliases(chamada[0]);
      expect(normalizar(chamada[0])).toContain("ORDER BY student_ra, course_id");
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
    test("filtra por student_ra = $1 AND course_id = $2 com parâmetros [123, 7] e retorna a primeira linha", async () => {
      const linhas: Enrollment[] = [
        linha,
        { studentRa: 123, courseId: 8, enrolledAt: DATA_FIXA },
      ];
      query.mockResolvedValue({ rows: linhas });

      const resultado = await repository.findOne(123, 7);

      expect(resultado).toEqual(linhas[0]);
      expect(resultado?.enrolledAt).toBe(DATA_FIXA);
      expect(query).toHaveBeenCalledTimes(1);
      const [sql, parametros] = query.mock.calls[0];
      expect(normalizar(sql)).toContain("FROM enrollments");
      esperarAliases(sql);
      expect(normalizar(sql)).toContain("WHERE student_ra = $1 AND course_id = $2");
      expect(parametros).toEqual([123, 7]);
    });

    test("retorna undefined quando rows é []", async () => {
      query.mockResolvedValue({ rows: [] });

      await expect(repository.findOne(123, 7)).resolves.toBeUndefined();
    });

    test("propaga a mesma instância de Error quando query rejeita em findOne", async () => {
      const falha = new Error("falha do banco");
      query.mockRejectedValue(falha);

      await expect(repository.findOne(123, 7)).rejects.toBe(falha);
    });
  });
});

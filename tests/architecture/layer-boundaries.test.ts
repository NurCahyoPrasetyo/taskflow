import path from "node:path";
import { ESLint } from "eslint";
import { describe, expect, it } from "vitest";

// Memastikan aturan batas lapisan di eslint.config.mjs benar-benar menolak import terlarang.
const eslint = new ESLint({ cwd: process.cwd() });

async function lintAs(file: string, code: string) {
  const [result] = await eslint.lintText(code, {
    filePath: path.join(process.cwd(), file),
  });
  return result!.messages.map((message) => message.ruleId);
}

describe("batas lapisan (ESLint)", () => {
  it("domain tidak boleh import infrastructure (alias)", async () => {
    const rules = await lintAs(
      "src/domain/entities/sample.ts",
      'import { db } from "@/infrastructure/db/client";\nexport const sample = db;\n',
    );
    expect(rules).toContain("no-restricted-imports");
  });

  // boundaries/dependencies hanya menilai import yang file tujuannya ada,
  // jadi diuji dengan file nyata di luar domain (lib/utils).
  it("domain tidak boleh import lapisan lain lewat path relatif", async () => {
    const rules = await lintAs(
      "src/domain/entities/sample.ts",
      'import { cn } from "../../lib/utils";\nexport const sample = cn;\n',
    );
    expect(rules).toContain("boundaries/dependencies");
  });

  it("domain tidak boleh import lapisan lain lewat alias", async () => {
    const rules = await lintAs(
      "src/domain/entities/sample.ts",
      'import { cn } from "@/lib/utils";\nexport const sample = cn;\n',
    );
    expect(rules).toContain("boundaries/dependencies");
    expect(rules).toContain("no-restricted-imports");
  });

  it("domain tidak boleh import library framework", async () => {
    const rules = await lintAs(
      "src/domain/entities/sample.ts",
      'import { z } from "zod";\nexport const sample = z.string();\n',
    );
    expect(rules).toContain("no-restricted-imports");
  });

  it("application tidak boleh import Drizzle", async () => {
    const rules = await lintAs(
      "src/application/use-cases/sample.ts",
      'import { eq } from "drizzle-orm";\nexport const sample = eq;\n',
    );
    expect(rules).toContain("no-restricted-imports");
  });

  it("presentation tidak boleh import infrastructure langsung", async () => {
    const rules = await lintAs(
      "src/presentation/hooks/sample.ts",
      'import { db } from "@/infrastructure/db/client";\nexport const sample = db;\n',
    );
    expect(rules).toContain("no-restricted-imports");
  });

  it("domain boleh import sesama domain", async () => {
    const rules = await lintAs(
      "src/domain/entities/sample.ts",
      'import { DomainError } from "../errors/domain-error";\nexport const sample = DomainError;\n',
    );
    expect(rules).toEqual([]);
  });
});

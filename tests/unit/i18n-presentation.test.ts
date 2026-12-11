import ts from "typescript";
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { createTranslator } from "next-intl";
import { describe, expect, it } from "vitest";
import {
  auditValue,
  readable,
  actions,
  auditEnumValues,
} from "@/features/activity-log/filters";
import { csvImportError } from "@/components/crm/csv-import-copy";
import { createCrmCopy } from "@/i18n/crm-copy";
import enCommon from "../../messages/en/common.json";
import arCommon from "../../messages/ar/common.json";
import enPublic from "../../messages/en/public.json";
import arPublic from "../../messages/ar/public.json";
import enPortal from "../../messages/en/portal.json";
import arPortal from "../../messages/ar/portal.json";
import enCrm from "../../messages/en/crm.json";
import arCrm from "../../messages/ar/crm.json";
function flat(value: object, prefix = ""): Record<string, string> {
  return Object.fromEntries(
    Object.entries(value).flatMap(([key, entry]) =>
      typeof entry === "string"
        ? [[prefix + key, entry]]
        : Object.entries(flat(entry, prefix + key + ".")),
    ),
  );
}
const variables = (message: string) =>
  [
    ...new Set(
      [...message.matchAll(/\{([A-Za-z][A-Za-z0-9_]*)(?:,|\})/g)]
        .filter(
          (m) =>
            !/(?:=\d+|zero|one|two|few|many|other)\s*$/.test(
              message.slice(0, m.index),
            ),
        )
        .map((m) => m[1]),
    ),
  ].sort();
describe("bilingual presentation contracts", () => {
  for (const [namespace, en, ar] of [
    ["common", enCommon, arCommon],
    ["public", enPublic, arPublic],
    ["portal", enPortal, arPortal],
    ["crm", enCrm, arCrm],
  ] as const)
    it(namespace + " has matching keys and ICU variables", () => {
      const english = flat(en),
        arabic = flat(ar);
      expect(Object.keys(arabic).sort()).toEqual(Object.keys(english).sort());
      for (const [key, message] of Object.entries(english)) {
        expect(arabic[key], key).not.toBe("");
        expect(variables(arabic[key]!), key).toEqual(variables(message));
      }
    });
  it("localizes allowed audit labels and enum values while retaining customer text", () => {
    for (const label of [
      ...actions,
      "type",
      "city",
      "community",
      "bathrooms",
      "description",
      "titleAr",
      "descriptionAr",
    ])
      expect(readable(label, "ar")).toMatch(/[\u0600-\u06ff]/);
    for (const [field, values] of Object.entries(auditEnumValues))
      for (const value of values)
        expect(auditValue(field, value, "ar")).toMatch(/[\u0600-\u06ff]/);
    expect(auditValue("status", "historical-unknown-code", "ar")).toBe(
      "historical-unknown-code",
    );
    expect(auditValue("areaHundredths", 10000, "ar")).toContain("قدم²");
    expect(auditValue("stage", "viewing_scheduled", "ar")).toMatch(
      /[\u0600-\u06ff]/,
    );
    expect(auditValue("title", "Original snapshot", "ar")).toBe(
      "Original snapshot",
    );
    expect(auditValue("priceFils", "1234567890123456", "ar")).toBe(
      "AED 12,345,678,901,234.56",
    );
  });
  it("uses reviewed import copy and never upstream prose", () => {
    const copy = createCrmCopy("ar");
    expect(copy(csvImportError("IMPORT_INVALID_CSV"))).toMatch(
      /[\u0600-\u06ff]/,
    );
    expect(copy(csvImportError("UNRECOGNIZED"))).toBe(
      copy("The request could not be completed. Please try again."),
    );
  });
});

it("localizes feature-owned CSV record labels", () => {
  for (const label of ["lead", "leads"]) {
    expect(createCrmCopy("en")(label)).toBe(label);
    expect(createCrmCopy("ar")(label)).toMatch(/[\u0600-\u06ff]/);
  }
  const translateProperty = createTranslator({
    locale: "ar",
    messages: arPublic,
  });
  expect(translateProperty("propertyImport.draft")).toMatch(/[\u0600-\u06ff]/);
  expect(translateProperty("propertyImport.drafts")).toMatch(/[\u0600-\u06ff]/);
});
it("registers each literal CRM copy call in the reviewed catalog", () => {
  const labels = new Set(Object.values(enCrm));
  function files(directory: string): string[] {
    return readdirSync(directory, { withFileTypes: true }).flatMap((entry) =>
      entry.isDirectory()
        ? files(join(directory, entry.name))
        : [join(directory, entry.name)],
    );
  }
  const missing: string[] = [];
  for (const path of files(
    fileURLToPath(new URL("../../src", import.meta.url)),
  ).filter((path) => /\.tsx?$/.test(path))) {
    const source = ts.createSourceFile(
      path,
      readFileSync(path, "utf8"),
      ts.ScriptTarget.Latest,
      true,
      path.endsWith("tsx") ? ts.ScriptKind.TSX : ts.ScriptKind.TS,
    );
    function visit(node: ts.Node) {
      if (
        ts.isCallExpression(node) &&
        node.expression.getText(source) === "copy" &&
        node.arguments[0] &&
        ts.isStringLiteral(node.arguments[0]) &&
        node.arguments[0].text &&
        !labels.has(node.arguments[0].text)
      )
        missing.push(path + ": " + node.arguments[0].text);
      ts.forEachChild(node, visit);
    }
    visit(source);
  }
  expect(missing).toEqual([]);
});
it("keeps plural counts in Latin digits on Arabic pages", () => {
  const translate = createTranslator({ locale: "ar", messages: arPublic });
  expect(translate("property.beds", { count: 3 })).toContain("3");
  expect(translate("property.beds", { count: 3 })).not.toMatch(/[٠-٩۰-۹]/);
});

export function normalizeNumericInput(value: string): string {
  return value.replace(/[٠-٩۰-۹٫]/g, (char) =>
    char === "٫"
      ? "."
      : String(char.charCodeAt(0) - (char >= "۰" ? 0x6f0 : 0x660)),
  );
}

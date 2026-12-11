import { describe, expect, it } from "vitest";
import { createCrmCopy, crmValidationMessage } from "@/i18n/crm-copy";
import { leadErrorMessage } from "@/features/leads/data/error-message";
import {
  budgetToFils,
  leadFormSchema,
  propertyMatchSchema,
} from "@/features/leads/data/input";
import { createPipelineAccessibility } from "@/features/leads/crm/pipeline/pipeline-drag";
import { Accessibility, type DragEndEvent } from "@dnd-kit/dom";

const arabic = createCrmCopy("ar");
describe("lead locale boundaries", () => {
  it.each(["١٢٣٫٤٥", "۱۲۳٫۴۵", "123.45"])(
    "preserves exact money for %s",
    (input) => {
      expect(budgetToFils(input)).toBe(12345);
      expect(
        propertyMatchSchema.parse({
          purpose: "sale",
          budget: input,
          location: "",
          type: "",
          bedrooms: "",
        }).budget,
      ).toBe(12345);
    },
  );
  it.each(["١٬٢٣٤", "1,234", "١٢٣٫٤٥٦"])(
    "rejects grouping and excess decimals for %s",
    (input) => {
      expect(() => budgetToFils(input)).toThrow();
    },
  );
  it("sends normalized phone digits and preserves the customer's name", () => {
    const parsed = leadFormSchema.parse({
      name: "أحمد",
      phone: "+٩٧١ ٥٠١٢٣٤٥٦٧",
      email: "",
      purpose: "sale",
      budget: "١٢٣٫٤٥",
      propertyId: "",
      source: "call",
      assignedAgentId: "",
    });
    expect(parsed.phone).toBe("+971 501234567");
    expect(parsed.name).toBe("أحمد");
  });
  it("localizes codes and hides unknown server prose while retaining request IDs", () => {
    const input = {
      code: "UNAUTHENTICATED",
      requestId: "req-123",
      message: "private server details",
    };
    const message = leadErrorMessage(arabic, input);
    expect(message).toContain(
      arabic("Your session has expired. Sign in again to continue."),
    );
    expect(message).toContain("req-123");
    expect(message).not.toContain(input.message);
    expect(leadErrorMessage(arabic, { ...input, code: "UNKNOWN" })).toContain(
      arabic("The request could not be completed. Please try again."),
    );
  });
  it("uses localized safe validation feedback for unknown schema prose", () => {
    expect(crmValidationMessage(arabic, "unrecognized validation prose")).toBe(
      arabic("The request could not be completed. Please try again."),
    );
    expect(crmValidationMessage(arabic, "Enter a name.")).toBe(
      arabic("Enter a name."),
    );
  });
  it("announces Arabic stage labels without changing recorded customer text", () => {
    const plugin = createPipelineAccessibility(arabic);
    const announcements = (
      plugin.options as NonNullable<
        ConstructorParameters<typeof Accessibility>[1]
      >
    ).announcements!;
    const event = {
      operation: {
        source: { data: { name: "Marina buyer", stage: "new" } },
        target: { data: { stage: "contacted" } },
      },
      canceled: false,
    } as unknown as DragEndEvent;
    const message = announcements.dragend(event, undefined!);
    expect(message).toContain("Marina buyer");
    expect(message).toContain(arabic("Contacted"));
    expect(message).not.toContain("Saving stage change");
  });
});

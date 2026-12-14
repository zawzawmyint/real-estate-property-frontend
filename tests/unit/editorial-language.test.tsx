import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { expect, it } from "vitest";
import { AgentProfile } from "@/features/agency/public/agent-profile";
import type { PublicAgentDetail } from "@/features/agency/data/types";

it("renders each selected editorial field with the language supplied by the API", () => {
  const agent: PublicAgentDetail = {
    slug: "test-agent",
    name: "Sample Agent",
    title: "مستشار عقاري",
    introduction: "يساعدك في اختيار منزلك.",
    biography: ["This paragraph is available in English."],
    specialties: ["Family homes", "Apartments"],
    languages: [],
    portrait: null,
    isDemo: false,
    publicPhone: null,
    publicEmail: null,
    resolvedLanguages: {
      title: "ar",
      introduction: "ar",
      biography: "en",
      specialties: "en",
    },
  };
  const html = renderToStaticMarkup(createElement(AgentProfile, { agent }));

  expect(html).toMatch(/<p lang="ar" dir="rtl"[^>]*>مستشار عقاري<\/p>/);
  expect(html).toContain(
    '<p lang="en" dir="ltr">This paragraph is available in English.</p>',
  );
  expect(html).toMatch(/<ul lang="en" dir="ltr"[^>]*><li>Family homes<\/li>/);

  const empty = renderToStaticMarkup(
    createElement(AgentProfile, {
      agent: {
        ...agent,
        specialties: [],
        biography: [],
        resolvedLanguages: {
          ...agent.resolvedLanguages,
          specialties: null,
        },
      },
    }),
  );
  expect(empty).not.toContain('lang="en"');
});

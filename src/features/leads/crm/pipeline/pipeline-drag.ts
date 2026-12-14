import { createCrmCopy, type CrmCopy } from "@/i18n/crm-copy";
import {
  Accessibility,
  type DragEndEvent,
  type DragStartEvent,
  type DragOverEvent,
} from "@dnd-kit/dom";
import { isSortable } from "@dnd-kit/react/sortable";
import { stages, stageLabels } from "../../data/input";
import type { PipelineStage } from "../../data/pipeline";

export function pipelineDropStage({
  target,
}: DragEndEvent["operation"]): PipelineStage | undefined {
  // Card targets carry their stage in the sortable group. Empty columns are
  // ordinary droppables and keep their destination in data instead.
  const stage =
    target && (isSortable(target) ? target.group : target.data.stage);
  return typeof stage === "string" && stages.includes(stage as PipelineStage)
    ? (stage as PipelineStage)
    : undefined;
}

export function createPipelineAccessibility(copy: CrmCopy) {
  return Accessibility.configure({
    announcements: {
      dragstart({ operation: { source } }: DragStartEvent) {
        if (source)
          return copy(
            "{name} picked up. Use arrow keys to choose a stage, Space to drop, or Escape to cancel.",
            { name: String(source.data.name) },
          );
      },
      dragover({ operation }: DragOverEvent) {
        const stage = pipelineDropStage(operation);
        if (operation.source && stage)
          return copy("{name} over {stage}.", {
            name: String(operation.source.data.name),
            stage: copy(stageLabels[stage]),
          });
      },
      dragend({ operation, canceled }: DragEndEvent) {
        if (!operation.source) return;
        if (canceled)
          return copy("Move canceled. {name} remains in its original stage.", {
            name: String(operation.source.data.name),
          });
        const stage = pipelineDropStage(operation);
        if (!stage || stage === operation.source.data.stage)
          return copy("{name} remains in its original stage.", {
            name: String(operation.source.data.name),
          });
        if (stage === "won" || stage === "lost")
          return copy("{name} dropped in {stage}. Waiting for confirmation.", {
            name: String(operation.source.data.name),
            stage: copy(stageLabels[stage]),
          });
        return copy("Moving {name} to {stage}. Saving stage change.", {
          name: String(operation.source.data.name),
          stage: copy(stageLabels[stage]),
        });
      },
    },
  });
}
export const pipelineAccessibility = createPipelineAccessibility(
  createCrmCopy("en"),
);

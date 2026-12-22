/** The events TellZM sends to subscriptions; TellZM refuses any other name. */
export const KNOWN_TRIGGER_EVENT_TYPES = [
  "task.created",
  "task.updated",
  "task.completed",
  "task.deleted",
  "project.created",
  "comment.added",
  "form.submitted",
  "process_instance.created",
  "process_instance.transitioned",
  "page.published",
  "routine.run.completed",
  "record.upserted",
  "calendar.event.created",
] as const;

export type KnownTriggerEventType = (typeof KNOWN_TRIGGER_EVENT_TYPES)[number];

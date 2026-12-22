import type { INodeProperties } from "n8n-workflow";
import type { Operation } from "../helpers/operation.js";

const show = (ops?: string[]): INodeProperties["displayOptions"] => ({
  show: { resource: ["calendar"], ...(ops ? { operation: ops } : {}) },
});

export const properties: INodeProperties[] = [
  {
    displayName: "Operation",
    name: "operation",
    type: "options",
    noDataExpression: true,
    displayOptions: show(),
    default: "listSubCalendars",
    options: [
      { name: "Create Event", value: "createEvent", action: "Create an event" },
      { name: "Delete Event", value: "deleteEvent", action: "Delete an event" },
      { name: "List Events", value: "listEvents", action: "List events" },
      { name: "List Sub-Calendars", value: "listSubCalendars", action: 'List sub calendars' },
      { name: "Query Range", value: "queryRange", action: "List everything in a date range" },
      { name: "Update Event", value: "updateEvent", action: "Update an event" },
    ],
  },
  {
    displayName: "Sub-Calendar ID",
    name: "subCalendarId",
    type: "string",
    required: true,
    default: "",
    description: 'The ID of the sub-calendar',
    displayOptions: show(["listEvents", "createEvent"]),
  },
  {
    displayName: "Event ID",
    name: "eventId",
    type: "string",
    required: true,
    default: "",
    description: 'The ID of the event',
    displayOptions: show(["deleteEvent", "updateEvent"]),
  },
  {
    displayName: "Start Date",
    name: "startAt",
    type: "string",
    required: true,
    default: "",
    description: "First day, such as 2026-01-31",
    displayOptions: show(["queryRange"]),
  },
  {
    displayName: "End Date",
    name: "endAt",
    type: "string",
    required: true,
    default: "",
    description: "Last day, included",
    displayOptions: show(["queryRange"]),
  },
  {
    displayName: "Event Body (JSON)",
    name: "eventBody",
    type: "json",
    default: '{\n  "title": "",\n  "startDate": ""\n}',
    required: true,
    description: "Event fields: title, description, startDate and endDate (such as 2026-01-31), startTime and endTime (such as 09:30, with allDay false), colorOverride, recurrenceType",
    displayOptions: show(["createEvent", "updateEvent"]),
  },
];

/** TellZM takes days; a full time, as n8n's own date values are, counts as its day. */
const day = (value: string | undefined): string | undefined => value?.slice(0, 10);

export const operations: Record<string, Operation> = {
  listSubCalendars: { tool: "list_sub_calendars", scope: "calendar.read", list: "subCalendars" },
  listEvents: {
    tool: "list_calendar_events",
    scope: "calendar.read",
    args: (f) => ({ subCalendarId: f.text("subCalendarId") }),
    list: "events",
  },
  queryRange: {
    tool: "query_calendar_range",
    scope: "calendar.read",
    args: (f) => ({ from: day(f.text("startAt")), to: day(f.text("endAt")) }),
    list: "entries",
  },
  createEvent: {
    tool: "create_calendar_event",
    scope: "calendar.write",
    args: (f) => ({ ...f.object("eventBody"), subCalendarId: f.text("subCalendarId") }),
  },
  updateEvent: {
    tool: "update_calendar_event",
    scope: "calendar.write",
    args: (f) => ({ eventId: f.text("eventId"), patch: f.object("eventBody") }),
  },
  deleteEvent: {
    tool: "delete_calendar_event",
    scope: "calendar.write",
    args: (f) => ({ eventId: f.text("eventId") }),
    done: { ok: true, deleted: true },
  },
};

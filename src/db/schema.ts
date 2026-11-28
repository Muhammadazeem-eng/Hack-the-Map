import {
  boolean,
  doublePrecision,
  index,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  smallint,
  text,
  timestamp,
  uuid,
} from "drizzle-orm/pg-core";
import { districtSlugs } from "../data/districts";
import {
  petsPolicies,
  reportKinds,
  revisionSources,
  revisionStatuses,
  staffRoles,
  womenSpecificValues,
  type I18nText,
} from "../lib/types";
import type { ResourceInput } from "../lib/validation/resource";

export const districtEnum = pgEnum("district", districtSlugs);
export const revisionStatusEnum = pgEnum("revision_status", revisionStatuses);
export const revisionSourceEnum = pgEnum("revision_source", revisionSources);
export const womenSpecificEnum = pgEnum("women_specific", womenSpecificValues);
export const petsPolicyEnum = pgEnum("pets_policy", petsPolicies);
export const reportKindEnum = pgEnum("report_kind", reportKinds);
export const staffRoleEnum = pgEnum("staff_role", staffRoles);

const createdAt = timestamp("created_at", { withTimezone: true }).notNull().defaultNow();

export const staffUsers = pgTable("staff_users", {
  id: uuid("id").primaryKey().defaultRandom(),
  email: text("email").notNull().unique(),
  name: text("name").notNull(),
  passwordHash: text("password_hash").notNull(),
  role: staffRoleEnum("role").notNull().default("reviewer"),
  createdAt,
});

export const serviceTypes = pgTable("service_types", {
  id: uuid("id").primaryKey().defaultRandom(),
  slug: text("slug").notNull().unique(),
  name: jsonb("name").$type<I18nText>().notNull(),
  icon: text("icon").notNull(),
  // Types with this flag (Social Services) are shown whatever filters are selected.
  alwaysVisible: boolean("always_visible").notNull().default(false),
  sortOrder: integer("sort_order").notNull().default(0),
});

/**
 * Live, validated resources. Content here is written only by publishRevision().
 * The public guide and the PDF read these tables and nothing else.
 */
export const resources = pgTable(
  "resources",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    slug: text("slug").notNull().unique(),
    name: text("name").notNull(),
    address: text("address").notNull(),
    postalCode: text("postal_code"),
    district: districtEnum("district").notNull(),
    lat: doublePrecision("lat"),
    lng: doublePrecision("lng"),
    phone: text("phone"),
    email: text("email"),
    website: text("website"),
    howToGetThere: jsonb("how_to_get_there").$type<I18nText>(),
    notes: jsonb("notes").$type<I18nText>(),
    isActive: boolean("is_active").notNull().default(true),
    lastReviewedAt: timestamp("last_reviewed_at", { withTimezone: true }),

    // Internal use only. Never selected by src/lib/guide/queries.ts.
    internalNotes: text("internal_notes"),
    contactPerson: text("contact_person"),
    contactEmail: text("contact_email"),
    editToken: text("edit_token").notNull().unique(),

    createdAt,
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("resources_district_idx").on(t.district)],
);

export const services = pgTable(
  "services",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    resourceId: uuid("resource_id")
      .notNull()
      .references(() => resources.id, { onDelete: "cascade" }),
    serviceTypeId: uuid("service_type_id")
      .notNull()
      .references(() => serviceTypes.id),
    description: jsonb("description").$type<I18nText>(),
    accessConditions: jsonb("access_conditions").$type<I18nText>(),
    requiresAppointment: boolean("requires_appointment").notNull().default(false),
    appointmentInfo: jsonb("appointment_info").$type<I18nText>(),
    womenSpecific: womenSpecificEnum("women_specific").notNull().default("none"),
    womenInfo: jsonb("women_info").$type<I18nText>(),
    petsPolicy: petsPolicyEnum("pets_policy").notNull().default("unknown"),
    hoursNote: jsonb("hours_note").$type<I18nText>(),
    isActive: boolean("is_active").notNull().default(true),
    sortOrder: integer("sort_order").notNull().default(0),
  },
  (t) => [
    index("services_resource_idx").on(t.resourceId),
    index("services_type_idx").on(t.serviceTypeId),
  ],
);

export const serviceHours = pgTable(
  "service_hours",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    serviceId: uuid("service_id")
      .notNull()
      .references(() => services.id, { onDelete: "cascade" }),
    /** 1 is Monday, 7 is Sunday. */
    weekday: smallint("weekday").notNull(),
    /** "HH:MM", 24 hour. */
    opens: text("opens").notNull(),
    closes: text("closes").notNull(),
  },
  (t) => [index("service_hours_service_idx").on(t.serviceId)],
);

/**
 * Counters for limiting repeated requests (sign-in attempts, form submissions).
 * The key is a scope plus a salted hash, never a raw IP address or email.
 */
export const rateLimits = pgTable("rate_limits", {
  key: text("key").primaryKey(),
  windowStart: timestamp("window_start", { withTimezone: true }).notNull().defaultNow(),
  count: integer("count").notNull().default(1),
});

/**
 * Proposed content: a full snapshot of a resource and its services.
 * Nothing here is public until staff validate it.
 */
export const revisions = pgTable(
  "revisions",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    // Null while the revision describes a resource that has never been published.
    resourceId: uuid("resource_id").references(() => resources.id, { onDelete: "cascade" }),
    source: revisionSourceEnum("source").notNull(),
    status: revisionStatusEnum("status").notNull(),
    payload: jsonb("payload").$type<ResourceInput>().notNull(),
    submitterName: text("submitter_name"),
    submitterEmail: text("submitter_email"),
    // Message from the organisation to Arrels. Internal: never shown publicly.
    submitterNote: text("submitter_note"),
    reviewNote: text("review_note"),
    createdBy: uuid("created_by").references(() => staffUsers.id),
    reviewedBy: uuid("reviewed_by").references(() => staffUsers.id),
    createdAt,
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
    reviewedAt: timestamp("reviewed_at", { withTimezone: true }),
  },
  (t) => [
    index("revisions_status_idx").on(t.status),
    index("revisions_resource_idx").on(t.resourceId),
  ],
);

/**
 * Notices from visitors of the guide that something about a resource is wrong.
 * Anonymous: no name, address or device is stored. A notice changes nothing by
 * itself; staff check it and edit the resource through the usual workflow.
 */
export const problemReports = pgTable(
  "problem_reports",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    resourceId: uuid("resource_id")
      .notNull()
      .references(() => resources.id, { onDelete: "cascade" }),
    kind: reportKindEnum("kind").notNull(),
    // Free text from the visitor. Internal: never shown publicly.
    message: text("message"),
    createdAt,
    resolvedAt: timestamp("resolved_at", { withTimezone: true }),
    resolvedBy: uuid("resolved_by").references(() => staffUsers.id),
  },
  (t) => [index("problem_reports_open_idx").on(t.resolvedAt)],
);

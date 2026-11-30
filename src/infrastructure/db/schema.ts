// Skema database MVP sesuai docs/02-technical/erd.md.
// Import relatif (bukan alias @/) karena file ini juga dibaca drizzle-kit.
import { sql, type SQL } from "drizzle-orm";
import {
  boolean,
  check,
  doublePrecision,
  date,
  index,
  jsonb,
  pgTable,
  primaryKey,
  smallint,
  text,
  timestamp,
  uniqueIndex,
  uuid,
  type AnyPgColumn,
} from "drizzle-orm/pg-core";
import {
  DATA_TRANSFER_STATUSES,
  DATA_TRANSFER_TYPES,
} from "../../domain/value-objects/data-transfer";
import { INVITATION_STATUSES } from "../../domain/value-objects/invitation-status";
import { MEMBER_STATUSES } from "../../domain/value-objects/member-status";
import {
  DEFAULT_PRIORITY,
  MAX_PRIORITY,
  MIN_PRIORITY,
} from "../../domain/value-objects/priority";
import { PROJECT_STATUSES } from "../../domain/value-objects/project-status";
import { TASK_STATUSES } from "../../domain/value-objects/task-status";
import { THEMES } from "../../domain/value-objects/theme";

const id = () => uuid("id").primaryKey().defaultRandom();
const timestamptz = (name: string) => timestamp(name, { withTimezone: true });
const createdAt = () => timestamptz("created_at").notNull().defaultNow();
const updatedAt = () =>
  timestamptz("updated_at")
    .notNull()
    .defaultNow()
    .$onUpdate(() => new Date());

// CHECK constraint tidak boleh memakai parameter, jadi nilai ditulis literal.
const oneOf = (column: AnyPgColumn, values: readonly string[]): SQL =>
  sql`${column} in (${sql.raw(values.map((value) => `'${value}'`).join(", "))})`;

// Tabel Better Auth (user, session, account, verification). Kolom mengikuti skema bawaan
// Better Auth; jangan diubah manual. Nama properti (camelCase) dipakai adapter Drizzle.
export const user = pgTable("user", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  emailVerified: boolean("email_verified").notNull().default(false),
  image: text("image"),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
}).enableRLS();

export const session = pgTable(
  "session",
  {
    id: text("id").primaryKey(),
    expiresAt: timestamptz("expires_at").notNull(),
    token: text("token").notNull().unique(),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
    ipAddress: text("ip_address"),
    userAgent: text("user_agent"),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
  },
  (t) => [index("session_user_idx").on(t.userId)],
).enableRLS();

export const account = pgTable(
  "account",
  {
    id: text("id").primaryKey(),
    accountId: text("account_id").notNull(),
    providerId: text("provider_id").notNull(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    accessToken: text("access_token"),
    refreshToken: text("refresh_token"),
    idToken: text("id_token"),
    accessTokenExpiresAt: timestamptz("access_token_expires_at"),
    refreshTokenExpiresAt: timestamptz("refresh_token_expires_at"),
    scope: text("scope"),
    // Hash password (bukan teks asli); tidak pernah ikut export atau log aktivitas.
    password: text("password"),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [index("account_user_idx").on(t.userId)],
).enableRLS();

export const verification = pgTable(
  "verification",
  {
    id: text("id").primaryKey(),
    identifier: text("identifier").notNull(),
    value: text("value").notNull(),
    expiresAt: timestamptz("expires_at").notNull(),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [index("verification_identifier_idx").on(t.identifier)],
).enableRLS();

export const workspace = pgTable("workspace", {
  id: id(),
  name: text("name").notNull(),
  slug: text("slug").notNull().unique(),
  ownerId: text("owner_id")
    .notNull()
    .references(() => user.id),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
}).enableRLS();

export const userPreference = pgTable(
  "user_preference",
  {
    userId: text("user_id")
      .primaryKey()
      .references(() => user.id, { onDelete: "cascade" }),
    defaultWorkspaceId: uuid("default_workspace_id").references(
      () => workspace.id,
      { onDelete: "set null" },
    ),
    lastSeenVersion: text("last_seen_version"),
    theme: text("theme").notNull().default("system"),
    updatedAt: updatedAt(),
  },
  (t) => [check("user_preference_theme_check", oneOf(t.theme, THEMES))],
).enableRLS();

export const role = pgTable(
  "role",
  {
    id: id(),
    workspaceId: uuid("workspace_id")
      .notNull()
      .references(() => workspace.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    permissions: text("permissions")
      .array()
      .notNull()
      .default(sql`'{}'::text[]`),
    isSystem: boolean("is_system").notNull().default(false),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [uniqueIndex("role_workspace_name_idx").on(t.workspaceId, t.name)],
).enableRLS();

export const member = pgTable(
  "member",
  {
    id: id(),
    workspaceId: uuid("workspace_id")
      .notNull()
      .references(() => workspace.id, { onDelete: "cascade" }),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    roleId: uuid("role_id")
      .notNull()
      .references(() => role.id),
    status: text("status").notNull().default("active"),
    joinedAt: timestamptz("joined_at").notNull().defaultNow(),
  },
  (t) => [
    uniqueIndex("member_workspace_user_idx").on(t.workspaceId, t.userId),
    index("member_role_idx").on(t.roleId),
    check("member_status_check", oneOf(t.status, MEMBER_STATUSES)),
  ],
).enableRLS();

export const invitation = pgTable(
  "invitation",
  {
    id: id(),
    workspaceId: uuid("workspace_id")
      .notNull()
      .references(() => workspace.id, { onDelete: "cascade" }),
    email: text("email").notNull(),
    roleId: uuid("role_id")
      .notNull()
      .references(() => role.id),
    tokenHash: text("token_hash").notNull().unique(),
    status: text("status").notNull().default("pending"),
    invitedBy: text("invited_by")
      .notNull()
      .references(() => user.id),
    expiresAt: timestamptz("expires_at").notNull(),
    createdAt: createdAt(),
  },
  (t) => [
    index("invitation_workspace_email_idx").on(t.workspaceId, t.email),
    check("invitation_status_check", oneOf(t.status, INVITATION_STATUSES)),
  ],
).enableRLS();

export const client = pgTable(
  "client",
  {
    id: id(),
    workspaceId: uuid("workspace_id")
      .notNull()
      .references(() => workspace.id, { onDelete: "cascade" }),
    code: text("code").notNull(),
    name: text("name").notNull(),
    picName: text("pic_name"),
    email: text("email"),
    phone: text("phone"),
    color: text("color"),
    isActive: boolean("is_active").notNull().default(true),
    notes: text("notes"),
    createdBy: text("created_by")
      .notNull()
      .references(() => user.id),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
    deletedAt: timestamptz("deleted_at"),
  },
  (t) => [uniqueIndex("client_workspace_code_idx").on(t.workspaceId, t.code)],
).enableRLS();

export const project = pgTable(
  "project",
  {
    id: id(),
    workspaceId: uuid("workspace_id")
      .notNull()
      .references(() => workspace.id, { onDelete: "cascade" }),
    // Tanpa cascade: client tidak bisa di-hard delete selama masih punya project.
    clientId: uuid("client_id")
      .notNull()
      .references(() => client.id),
    name: text("name").notNull(),
    slug: text("slug").notNull(),
    description: text("description"),
    status: text("status").notNull().default("active"),
    color: text("color"),
    repoUrl: text("repo_url"),
    stageUrl: text("stage_url"),
    prodUrl: text("prod_url"),
    createdBy: text("created_by")
      .notNull()
      .references(() => user.id),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
    deletedAt: timestamptz("deleted_at"),
  },
  (t) => [
    uniqueIndex("project_workspace_slug_idx").on(t.workspaceId, t.slug),
    index("project_workspace_client_idx").on(t.workspaceId, t.clientId),
    check("project_status_check", oneOf(t.status, PROJECT_STATUSES)),
  ],
).enableRLS();

export const projectAlias = pgTable(
  "project_alias",
  {
    id: id(),
    workspaceId: uuid("workspace_id")
      .notNull()
      .references(() => workspace.id, { onDelete: "cascade" }),
    projectId: uuid("project_id")
      .notNull()
      .references(() => project.id, { onDelete: "cascade" }),
    alias: text("alias").notNull(),
  },
  (t) => [
    uniqueIndex("project_alias_workspace_alias_idx").on(t.workspaceId, t.alias),
    index("project_alias_project_idx").on(t.projectId),
    check("project_alias_lowercase_check", sql`${t.alias} = lower(${t.alias})`),
  ],
).enableRLS();

export const projectMember = pgTable(
  "project_member",
  {
    projectId: uuid("project_id")
      .notNull()
      .references(() => project.id, { onDelete: "cascade" }),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    addedAt: timestamptz("added_at").notNull().defaultNow(),
  },
  (t) => [
    primaryKey({ columns: [t.projectId, t.userId] }),
    index("project_member_user_idx").on(t.userId),
  ],
).enableRLS();

export const task = pgTable(
  "task",
  {
    id: id(),
    workspaceId: uuid("workspace_id")
      .notNull()
      .references(() => workspace.id, { onDelete: "cascade" }),
    // Tanpa cascade: project tidak bisa di-hard delete selama masih punya task.
    projectId: uuid("project_id")
      .notNull()
      .references(() => project.id),
    title: text("title").notNull(),
    description: text("description"),
    status: text("status").notNull().default("todo"),
    priority: smallint("priority").notNull().default(DEFAULT_PRIORITY),
    dueDate: date("due_date", { mode: "string" }),
    position: doublePrecision("position").notNull().default(0),
    assigneeId: text("assignee_id").references(() => user.id, {
      onDelete: "set null",
    }),
    createdBy: text("created_by")
      .notNull()
      .references(() => user.id),
    startedAt: timestamptz("started_at"),
    completedAt: timestamptz("completed_at"),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
    deletedAt: timestamptz("deleted_at"),
  },
  (t) => [
    index("task_workspace_status_idx").on(t.workspaceId, t.status, t.deletedAt),
    index("task_workspace_due_date_idx").on(t.workspaceId, t.dueDate),
    index("task_project_position_idx").on(t.projectId, t.position),
    index("task_assignee_idx").on(t.assigneeId),
    check("task_status_check", oneOf(t.status, TASK_STATUSES)),
    check(
      "task_priority_check",
      sql`${t.priority} between ${sql.raw(String(MIN_PRIORITY))} and ${sql.raw(String(MAX_PRIORITY))}`,
    ),
  ],
).enableRLS();

export const taskChecklistItem = pgTable(
  "task_checklist_item",
  {
    id: id(),
    taskId: uuid("task_id")
      .notNull()
      .references(() => task.id, { onDelete: "cascade" }),
    title: text("title").notNull(),
    isDone: boolean("is_done").notNull().default(false),
    position: doublePrecision("position").notNull().default(0),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [index("task_checklist_item_task_idx").on(t.taskId, t.position)],
).enableRLS();

export const label = pgTable(
  "label",
  {
    id: id(),
    workspaceId: uuid("workspace_id")
      .notNull()
      .references(() => workspace.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    color: text("color"),
  },
  (t) => [uniqueIndex("label_workspace_name_idx").on(t.workspaceId, t.name)],
).enableRLS();

export const taskLabel = pgTable(
  "task_label",
  {
    taskId: uuid("task_id")
      .notNull()
      .references(() => task.id, { onDelete: "cascade" }),
    labelId: uuid("label_id")
      .notNull()
      .references(() => label.id, { onDelete: "cascade" }),
  },
  (t) => [
    primaryKey({ columns: [t.taskId, t.labelId] }),
    index("task_label_label_idx").on(t.labelId),
  ],
).enableRLS();

// Hanya insert; aplikasi tidak pernah meng-update atau menghapus baris log.
export const activityLog = pgTable(
  "activity_log",
  {
    id: id(),
    workspaceId: uuid("workspace_id")
      .notNull()
      .references(() => workspace.id, { onDelete: "cascade" }),
    // null bila aksi dilakukan sistem.
    actorId: text("actor_id").references(() => user.id, {
      onDelete: "set null",
    }),
    entityType: text("entity_type").notNull(),
    entityId: text("entity_id").notNull(),
    action: text("action").notNull(),
    summary: text("summary").notNull(),
    changes:
      jsonb("changes").$type<
        Record<string, { before: unknown; after: unknown }>
      >(),
    metadata: jsonb("metadata").$type<Record<string, unknown>>(),
    createdAt: createdAt(),
  },
  (t) => [
    index("activity_log_workspace_created_idx").on(
      t.workspaceId,
      t.createdAt.desc(),
    ),
    index("activity_log_entity_created_idx").on(
      t.entityType,
      t.entityId,
      t.createdAt.desc(),
    ),
    index("activity_log_actor_created_idx").on(t.actorId, t.createdAt.desc()),
  ],
).enableRLS();

export const dataTransfer = pgTable(
  "data_transfer",
  {
    id: id(),
    workspaceId: uuid("workspace_id")
      .notNull()
      .references(() => workspace.id, { onDelete: "cascade" }),
    type: text("type").notNull(),
    status: text("status").notNull().default("pending"),
    fileName: text("file_name"),
    formatVersion: text("format_version"),
    appVersion: text("app_version"),
    counts: jsonb("counts").$type<Record<string, number>>(),
    error: text("error"),
    createdBy: text("created_by")
      .notNull()
      .references(() => user.id),
    createdAt: createdAt(),
    finishedAt: timestamptz("finished_at"),
  },
  (t) => [
    index("data_transfer_workspace_created_idx").on(
      t.workspaceId,
      t.createdAt.desc(),
    ),
    check("data_transfer_type_check", oneOf(t.type, DATA_TRANSFER_TYPES)),
    check(
      "data_transfer_status_check",
      oneOf(t.status, DATA_TRANSFER_STATUSES),
    ),
  ],
).enableRLS();

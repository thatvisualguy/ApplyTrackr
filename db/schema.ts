import {
  pgTable,
  text,
  timestamp,
  uuid,
  integer,
  bigint,
  boolean,
  pgEnum,
  date,
  index,
} from 'drizzle-orm/pg-core';

export const users = pgTable('users', {
  id: text('id').primaryKey(),
  email: text('email').unique().notNull(),
  fullName: text('full_name'),
  avatarUrl: text('avatar_url'),
  createdAt: timestamp('created_at', { withTimezone: true, mode: 'date' }).defaultNow().notNull(),
});

export const companies = pgTable('companies', {
  id: uuid('id').primaryKey().defaultRandom(),
  userId: text('user_id')
    .notNull()
    .references(() => users.id, { onDelete: 'cascade' }),
  name: text('name').notNull(),
  website: text('website'),
  logoUrl: text('logo_url'),
  location: text('location'),
  notes: text('notes'),
  createdAt: timestamp('created_at', { withTimezone: true, mode: 'date' }).defaultNow().notNull(),
}, (table) => ({
  userIdIdx: index('companies_user_id_idx').on(table.userId),
  nameIdx: index('companies_name_idx').on(table.name),
}));

export const applicationStatusEnum = pgEnum('application_status', [
  'applied',
  'interview',
  'offer',
  'rejected',
  'accepted',
]);

export const applicationSourceEnum = pgEnum('application_source', [
  'linkedin',
  'company_website',
  'indeed',
  'referral',
  'other',
]);

export const applications = pgTable('applications', {
  id: uuid('id').primaryKey().defaultRandom(),
  userId: text('user_id')
    .notNull()
    .references(() => users.id, { onDelete: 'cascade' }),
  companyId: uuid('company_id').references(() => companies.id, { onDelete: 'set null' }),
  companyName: text('company_name').notNull(),
  role: text('role').notNull(),
  status: applicationStatusEnum('status').notNull().default('applied'),
  appliedDate: date('applied_date', { mode: 'string' }).notNull(),
  jobUrl: text('job_url'),
  source: applicationSourceEnum('source'),
  notes: text('notes'),
  boardOrder: integer('board_order').notNull().default(0),
  createdAt: timestamp('created_at', { withTimezone: true, mode: 'date' }).defaultNow().notNull(),
  updatedAt: timestamp('updated_at', { withTimezone: true, mode: 'date' }).defaultNow().notNull(),
}, (table) => ({
  userIdIdx: index('applications_user_id_idx').on(table.userId),
  companyIdIdx: index('applications_company_id_idx').on(table.companyId),
  appliedDateIdx: index('applications_applied_date_idx').on(table.appliedDate),
  statusIdx: index('applications_status_idx').on(table.status),
  boardOrderIdx: index('applications_board_order_idx').on(table.boardOrder),
}));

export const eventTypeEnum = pgEnum('event_type', [
  'interview',
  'follow_up',
  'deadline',
  'networking',
  'personal',
]);

export const events = pgTable('events', {
  id: uuid('id').primaryKey().defaultRandom(),
  userId: text('user_id')
    .notNull()
    .references(() => users.id, { onDelete: 'cascade' }),
  applicationId: uuid('application_id').references(() => applications.id, { onDelete: 'set null' }),
  companyId: uuid('company_id').references(() => companies.id, { onDelete: 'set null' }),
  title: text('title').notNull(),
  type: eventTypeEnum('type').notNull(),
  startAt: timestamp('start_at', { withTimezone: true, mode: 'date' }).notNull(),
  endAt: timestamp('end_at', { withTimezone: true, mode: 'date' }),
  allDay: boolean('all_day').notNull().default(false),
  location: text('location'),
  interviewType: text('interview_type'),
  followUpMethod: text('follow_up_method'),
  notes: text('notes'),
  createdAt: timestamp('created_at', { withTimezone: true, mode: 'date' }).defaultNow().notNull(),
}, (table) => ({
  userIdIdx: index('events_user_id_idx').on(table.userId),
  startAtIdx: index('events_start_at_idx').on(table.startAt),
  applicationIdIdx: index('events_application_id_idx').on(table.applicationId),
}));

export const eventReminders = pgTable('event_reminders', {
  id: uuid('id').primaryKey().defaultRandom(),
  eventId: uuid('event_id')
    .notNull()
    .references(() => events.id, { onDelete: 'cascade' }),
  offsetMinutes: integer('offset_minutes').notNull(),
});

export const documentTypeEnum = pgEnum('document_type', ['resume', 'cover_letter', 'other']);

export const documents = pgTable('documents', {
  id: uuid('id').primaryKey().defaultRandom(),
  userId: text('user_id')
    .notNull()
    .references(() => users.id, { onDelete: 'cascade' }),
  applicationId: uuid('application_id').references(() => applications.id, { onDelete: 'set null' }),
  companyId: uuid('company_id').references(() => companies.id, { onDelete: 'set null' }),
  name: text('name').notNull(),
  type: documentTypeEnum('type').notNull(),
  folder: text('folder').notNull().default('General'),
  isDefault: boolean('is_default').notNull().default(false),
  storageKey: text('storage_key').notNull(),
  sizeBytes: bigint('size_bytes', { mode: 'number' }).notNull(),
  mimeType: text('mime_type').notNull(),
  tags: text('tags').array().notNull().default([]),
  description: text('description'),
  uploadedAt: timestamp('uploaded_at', { withTimezone: true, mode: 'date' }).defaultNow().notNull(),
  updatedAt: timestamp('updated_at', { withTimezone: true, mode: 'date' }).defaultNow().notNull(),
}, (table) => ({
  userIdIdx: index('documents_user_id_idx').on(table.userId),
  applicationIdIdx: index('documents_application_id_idx').on(table.applicationId),
}));

export const goalTypeEnum = pgEnum('goal_type', ['applications', 'interviews', 'offers', 'custom']);

export const goals = pgTable('goals', {
  id: uuid('id').primaryKey().defaultRandom(),
  userId: text('user_id')
    .notNull()
    .references(() => users.id, { onDelete: 'cascade' }),
  type: goalTypeEnum('type').notNull(),
  label: text('label'),
  target: integer('target').notNull(),
  deadline: date('deadline', { mode: 'string' }),
  notes: text('notes'),
  createdAt: timestamp('created_at', { withTimezone: true, mode: 'date' }).defaultNow().notNull(),
}, (table) => ({
  userIdIdx: index('goals_user_id_idx').on(table.userId),
}));

-- Task.dueDate and Payment.dueDate become real dates (DateTime).
-- Old text values are kept in "legacyDueDate" and converted by scripts/backfill-due-dates.js.
-- Payment gets an optional "clientId" link to its client.

-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;

CREATE TABLE "new_Payment" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "invoiceNumber" TEXT NOT NULL,
    "company" TEXT NOT NULL,
    "serviceCategory" TEXT NOT NULL,
    "amount" REAL NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'Pending',
    "date" TEXT NOT NULL,
    "dueDate" DATETIME,
    "legacyDueDate" TEXT,
    "clientId" TEXT,
    "assignedStaffId" TEXT NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
);
INSERT INTO "new_Payment" ("id", "invoiceNumber", "company", "serviceCategory", "amount", "status", "date", "legacyDueDate", "assignedStaffId", "createdAt", "updatedAt")
SELECT "id", "invoiceNumber", "company", "serviceCategory", "amount", "status", "date", "dueDate", "assignedStaffId", "createdAt", "updatedAt" FROM "Payment";
DROP TABLE "Payment";
ALTER TABLE "new_Payment" RENAME TO "Payment";
CREATE UNIQUE INDEX "Payment_invoiceNumber_key" ON "Payment"("invoiceNumber");

CREATE TABLE "new_Task" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "title" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "relatedType" TEXT NOT NULL,
    "relatedName" TEXT NOT NULL,
    "relatedId" TEXT NOT NULL,
    "assignedStaffId" TEXT NOT NULL,
    "dueDate" DATETIME,
    "legacyDueDate" TEXT,
    "priority" TEXT NOT NULL DEFAULT 'Medium',
    "status" TEXT NOT NULL DEFAULT 'Pending',
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
);
INSERT INTO "new_Task" ("id", "title", "description", "relatedType", "relatedName", "relatedId", "assignedStaffId", "legacyDueDate", "priority", "status", "createdAt", "updatedAt")
SELECT "id", "title", "description", "relatedType", "relatedName", "relatedId", "assignedStaffId", "dueDate", "priority", "status", "createdAt", "updatedAt" FROM "Task";
DROP TABLE "Task";
ALTER TABLE "new_Task" RENAME TO "Task";

PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;

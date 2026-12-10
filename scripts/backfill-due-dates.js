// One-off: convert old text due dates (legacyDueDate) into real DateTime values,
// and link existing payments to clients by company/name. Safe to run more than once.
// Usage on the server:  cd /var/www/crm && node scripts/backfill-due-dates.js
const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

function parse(text) {
  if (!text) return null;
  const t = String(text).trim();
  const iso = /^(\d{4})-(\d{2})-(\d{2})/.exec(t);
  const d = iso ? new Date(Date.UTC(+iso[1], +iso[2] - 1, +iso[3])) : new Date(t);
  if (Number.isNaN(d.getTime())) return null;
  return iso ? d : new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
}

(async () => {
  let tasks = 0, payments = 0, linked = 0, skipped = 0;
  for (const t of await prisma.task.findMany({ where: { dueDate: null, NOT: { legacyDueDate: null } } })) {
    const d = parse(t.legacyDueDate);
    if (d) { await prisma.task.update({ where: { id: t.id }, data: { dueDate: d } }); tasks++; } else skipped++;
  }
  const clients = await prisma.client.findMany({ select: { id: true, name: true, company: true, assignedStaffId: true } });
  const norm = (s) => (s || '').trim().toLowerCase();
  for (const p of await prisma.payment.findMany()) {
    const data = {};
    if (!p.dueDate && p.legacyDueDate) {
      const d = parse(p.legacyDueDate);
      if (d) { data.dueDate = d; payments++; } else skipped++;
    }
    if (!p.clientId) {
      const c = clients.find((c) => norm(c.company) === norm(p.company) || norm(c.name) === norm(p.company));
      if (c) { data.clientId = c.id; linked++; }
    }
    if (Object.keys(data).length) await prisma.payment.update({ where: { id: p.id }, data });
  }
  console.log(`tasks dated: ${tasks}, payments dated: ${payments}, payments linked to clients: ${linked}, unparseable: ${skipped}`);
  await prisma.$disconnect();
})().catch((e) => { console.error(e); process.exit(1); });

#!/usr/bin/env bash
# One-off patch for /var/www/crm: real figures instead of hardcoded demo numbers.
set -euo pipefail
cd /var/www/crm
RAW=https://raw.githubusercontent.com/xyvexmedia/brandtalks-media1/4e56e9fcda2837f9f3dd2d6218caf594cf242c4d
for f in src/lib/chart-utils.ts src/components/charts/MonthlyBarChart.tsx \
  src/components/charts/GrowthOverviewBarChart.tsx src/components/charts/LeadGrowthChart.tsx \
  src/components/charts/LeadStatusOverview.tsx src/components/charts/StaffPerformanceChart.tsx \
  src/app/reports/page.tsx; do
  curl -fsSL "$RAW/$f" -o "$f.new" && mv "$f.new" "$f" && echo "updated $f"
done
python3 - <<'PY'
import re
def patch(p, fn):
    s=open(p).read(); n=fn(s)
    if n!=s: open(p,'w').write(n); print('patched',p)
    else: print('UNCHANGED',p)

def dash(s):
    s=s.replace("const { leads, clients } = useCrm();","const { leads, clients, payments } = useCrm();",1)
    s=re.sub(r"const totalLeads = [^\n]*;","const totalLeads = leads.length;",s,count=1)
    s=re.sub(r"const activeClients = [^\n]*;","const activeClients = clients.filter((c) => c.status === 'Active').length;",s,count=1)
    s=s.replace("""  const totalReceived = 125000;
  const totalRevenue = 350000;
  const pendingPayment = 175000;""","""  const totalRevenue = payments.reduce((acc, p) => acc + (p.amount || 0), 0);
  const totalReceived = payments
    .filter((p) => p.status === 'Paid')
    .reduce((acc, p) => acc + (p.amount || 0), 0);
  const pendingPayment = totalRevenue - totalReceived;
  const today = new Date().toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' });""",1)
    s=s.replace("<span>Mon, 20 Oct 2026</span>","<span>{today}</span>")
    s=re.sub(r'\n\s*<div className="mt-2\.5">\n\s*<span[^>]*>\n\s*<ArrowUpRight[^>]*/>\n\s*\d+%\n\s*</span>\n\s*</div>\n\s*<p className="[^"]*">\n\s*vs last month\n\s*</p>','',s)
    s=re.sub(r'\n\s*<div className="flex items-center gap-2 mt-3">\n\s*<span[^>]*>\n\s*<ArrowDownRight[^>]*/>\n\s*\d+%\n\s*</span>\n\s*<span[^>]*>vs last month</span>\n\s*</div>','',s)
    s=re.sub(r'\n\s*change="[^"]*"(\n\s*isPositive=\{(true|false)\})?','',s)
    if 'ArrowUpRight className' not in s: s=s.replace("  ArrowUpRight,\n","",1)
    if 'ArrowDownRight className' not in s: s=s.replace("  ArrowDownRight,\n","",1)
    return s
patch('src/app/dashboard/page.tsx',dash)

def pay(s):
    s=s.replace("amount: 50000,","amount: 0,")
    if "const { payments, clients, addPayment," in s:
        s=s.replace("const { payments, clients, addPayment,","const { currentUser, payments, clients, addPayment,",1)
        s=s.replace("assignedStaffId: 'staff-2',","assignedStaffId: currentUser.id,")
        s=s.replace("payment.assignedStaffId || 'staff-2'","payment.assignedStaffId || currentUser.id")
    return s
patch('src/app/payments/page.tsx',pay)
PY
echo "--- remaining hardcoded:"
grep -rnE '125000|350000|175000|Oct 2026|change="[0-9]' src/app src/components | cut -c1-100 || echo none

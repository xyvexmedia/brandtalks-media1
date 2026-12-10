"use client";

import React, { createContext, useContext, useState, useEffect } from 'react';
import {
  Staff,
  Lead,
  Client,
  Payment,
  Task,
  NotificationItem,
  CompanySettings,
  ClientActivity,
  Meeting,
  Project,
} from '@/types/crm';
import {
  INITIAL_STAFF,
  INITIAL_LEADS,
  INITIAL_CLIENTS,
  INITIAL_PAYMENTS,
  INITIAL_TASKS,
  INITIAL_NOTIFICATIONS,
  INITIAL_COMPANY_SETTINGS,
  INITIAL_MEETINGS,
  INITIAL_PROJECTS,
} from '@/lib/demo-data';
import {
  getCrmData,
  createOrUpdateLead,
  addLeadNoteAction,
  addLeadFollowUpAction,
  toggleLeadFollowUpAction,
  createOrUpdateClient,
  addClientActivityAction,
  createOrUpdatePayment,
  deletePaymentAction,
  createOrUpdateTask,
  deleteTaskAction,
  createOrUpdateMeeting,
  createOrUpdateProject,
  createOrUpdateStaff,
  updateCompanySettingsAction,
  markNotificationReadAction,
  markAllNotificationsReadAction,
} from '@/app/actions/crm';

interface ToastNotice {
  id: string;
  title: string;
  message: string;
  type?: 'info' | 'notice' | 'warning' | 'success';
}

interface CrmContextType {
  currentUser: Staff;
  setCurrentUser: (staff: Staff) => void;
  isAuthenticated: boolean;
  authLoaded: boolean;
  logout: () => void;
  staffList: Staff[];
  /** Admin account that switched into a staff account (null when not switched). */
  adminUser: Staff | null;
  /** True when the signed-in person is allowed to switch accounts (admins only). */
  canSwitchAccounts: boolean;
  /** Admin-only: open a staff member's account. */
  switchToAccount: (staff: Staff) => void;
  /** Return from a staff account to the admin account. */
  switchBackToAdmin: () => Staff | null;
  leads: Lead[];
  clients: Client[];
  payments: Payment[];
  tasks: Task[];
  meetings: Meeting[];
  projects: Project[];
  notifications: NotificationItem[];
  companySettings: CompanySettings;
  theme: 'light' | 'dark';
  toggleTheme: () => void;
  toast: ToastNotice | null;
  showBackendNotice: (featureName: string) => void;
  clearToast: () => void;
  // Mutations
  addLead: (lead: Partial<Lead> & { name: string; company: string; email: string; phone?: string; status: Lead['status']; assignedStaffId: string; value?: number; source?: string }) => void;
  updateLead: (id: string, updates: Partial<Lead>) => void;
  addLeadNote: (leadId: string, content: string) => void;
  addLeadFollowUp: (leadId: string, title: string, dueDate: string) => void;
  toggleLeadFollowUp: (leadId: string, followUpId: string) => void;
  addClient: (client: Partial<Client> & {
    name: string;
    requirements?: string;
    status?: Client['status'];
    totalProjectAmount?: number;
    advanceAmount?: number;
    projectDueDate?: string;
    company?: string;
    email?: string;
    phone?: string;
    assignedStaffId?: string;
    address?: string;
  }) => void;
  updateClient: (id: string, updates: Partial<Client>) => void;
  addClientActivity: (clientId: string, activity: Omit<ClientActivity, 'id' | 'date' | 'user'>) => void;
  addPayment: (payment: Omit<Payment, 'id' | 'invoiceNumber'>) => void;
  updatePayment: (id: string, updates: Partial<Payment>) => void;
  deletePayment: (id: string) => void;
  addTask: (task: Omit<Task, 'id'>) => void;
  updateTask: (id: string, updates: Partial<Task>) => void;
  deleteTask: (id: string) => void;
  markNotificationRead: (id: string) => void;
  markAllNotificationsRead: () => void;
  addStaffMember: (staff: Omit<Staff, 'id' | 'initials' | 'avatarBg'>) => void;
  updateStaffMember: (id: string, updates: Partial<Staff>) => void;
  updateCompanySettings: (settings: Partial<CompanySettings>) => void;
  addMeeting: (meeting: Omit<Meeting, 'id'>) => void;
  updateMeeting: (id: string, updates: Partial<Meeting>) => void;
  addProject: (project: Omit<Project, 'id'>) => void;
  updateProject: (id: string, updates: Partial<Project>) => void;
  resetToInitialDemo: () => void;
}

const CrmContext = createContext<CrmContextType | undefined>(undefined);

const AVATAR_COLORS = [
  'bg-blue-100 text-blue-700',
  'bg-emerald-100 text-emerald-700',
  'bg-amber-100 text-amber-700',
  'bg-purple-100 text-purple-700',
  'bg-indigo-100 text-indigo-700',
  'bg-rose-100 text-rose-700',
  'bg-cyan-100 text-cyan-700',
  'bg-teal-100 text-teal-700',
];

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

function getRandomAvatarBg(name: string): string {
  let hash = 0;
  for (let i = 0; i < name.length; i++) {
    hash = name.charCodeAt(i) + ((hash << 5) - hash);
  }
  const index = Math.abs(hash) % AVATAR_COLORS.length;
  return AVATAR_COLORS[index];
}

export const CrmProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [staffList, setStaffList] = useState<Staff[]>(INITIAL_STAFF);
  const [currentUser, setCurrentUserState] = useState<Staff>(INITIAL_STAFF[0]); // Nihal (Admin)
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(false);
  const [authLoaded, setAuthLoaded] = useState<boolean>(false);

  const [adminUser, setAdminUser] = useState<Staff | null>(null);

  const persistAccounts = (user: Staff | null, admin: Staff | null) => {
    if (typeof window === 'undefined') return;
    if (user) localStorage.setItem('crm_current_user_id', user.id);
    else localStorage.removeItem('crm_current_user_id');
    if (admin) localStorage.setItem('crm_admin_user_id', admin.id);
    else localStorage.removeItem('crm_admin_user_id');
  };

  // Login: a fresh sign-in clears any previous account switch.
  const setCurrentUser = (staff: Staff) => {
    setCurrentUserState(staff);
    setAdminUser(null);
    setIsAuthenticated(true);
    persistAccounts(staff, null);
  };

  const logout = () => {
    setIsAuthenticated(false);
    setAdminUser(null);
    persistAccounts(null, null);
  };

  const canSwitchAccounts = currentUser.role === 'Admin' || adminUser !== null;

  const switchBackToAdmin = (): Staff | null => {
    const admin = adminUser || (currentUser.role === 'Admin' ? currentUser : null);
    if (!admin) return null;
    setCurrentUserState(admin);
    setAdminUser(null);
    persistAccounts(admin, null);
    return admin;
  };

  const switchToAccount = (staff: Staff) => {
    if (!canSwitchAccounts) return;
    const admin = adminUser || currentUser;
    if (staff.id === admin.id) {
      switchBackToAdmin();
      return;
    }
    setCurrentUserState(staff);
    setAdminUser(admin);
    persistAccounts(staff, admin);
  };

  // Restore the signed-in account (and any admin switch) from storage.
  const restoreSession = (list: Staff[]): boolean => {
    if (typeof window === 'undefined') return false;
    const userId = localStorage.getItem('crm_current_user_id');
    const adminId = localStorage.getItem('crm_admin_user_id');
    const user = userId ? list.find((s) => s.id === userId) : undefined;
    if (!user) return false;
    const admin = adminId ? list.find((s) => s.id === adminId && s.role === 'Admin') || null : null;
    setCurrentUserState(user);
    setAdminUser(admin);
    setIsAuthenticated(true);
    return true;
  };
  const [leads, setLeads] = useState<Lead[]>(INITIAL_LEADS);
  const [clients, setClients] = useState<Client[]>(INITIAL_CLIENTS);
  const [payments, setPayments] = useState<Payment[]>(INITIAL_PAYMENTS);
  const [tasks, setTasks] = useState<Task[]>(INITIAL_TASKS);
  const [meetings, setMeetings] = useState<Meeting[]>(INITIAL_MEETINGS);
  const [projects, setProjects] = useState<Project[]>(INITIAL_PROJECTS);
  const [notifications, setNotifications] = useState<NotificationItem[]>(INITIAL_NOTIFICATIONS);
  const [companySettings, setCompanySettings] = useState<CompanySettings>(INITIAL_COMPANY_SETTINGS);
  const [theme, setTheme] = useState<'light' | 'dark'>('light');
  const [toast, setToast] = useState<ToastNotice | null>(null);

  // Load live data from database on mount
  useEffect(() => {
    restoreSession(INITIAL_STAFF);

    async function loadData() {
      try {
        const res = await getCrmData();
        if (res.success && res.data) {
          if (res.data.staffList?.length) {
            setStaffList(res.data.staffList);
            if (!restoreSession(res.data.staffList)) {
              setCurrentUserState(res.data.staffList[0]);
            }
          }
          if (res.data.leads) setLeads(res.data.leads);
          if (res.data.clients) setClients(res.data.clients);
          if (res.data.payments) setPayments(res.data.payments);
          if (res.data.tasks) setTasks(res.data.tasks);
          if (res.data.meetings) setMeetings(res.data.meetings);
          if (res.data.projects) setProjects(res.data.projects);
          if (res.data.notifications) setNotifications(res.data.notifications);
          if (res.data.companySettings) setCompanySettings(res.data.companySettings);
        }
      } catch (err) {
        console.error('Failed to load CRM data from database:', err);
      } finally {
        // Decide logged-in state only after database accounts are known.
        setAuthLoaded(true);
      }
    }
    loadData();
  }, []);

  useEffect(() => {
    const savedTheme = localStorage.getItem('crm_theme') as 'light' | 'dark' | null;
    if (savedTheme) {
      setTheme(savedTheme);
      if (savedTheme === 'dark') {
        document.documentElement.classList.add('dark');
      } else {
        document.documentElement.classList.remove('dark');
      }
    }
  }, []);

  const toggleTheme = () => {
    setTheme((prev) => {
      const next = prev === 'light' ? 'dark' : 'light';
      localStorage.setItem('crm_theme', next);
      if (next === 'dark') {
        document.documentElement.classList.add('dark');
      } else {
        document.documentElement.classList.remove('dark');
      }
      return next;
    });
  };

  const showBackendNotice = (featureName: string) => {
    setToast({
      id: Date.now().toString(),
      title: 'Action Saved',
      message: `"${featureName}" has been updated in database.`,
      type: 'success',
    });
  };

  const clearToast = () => setToast(null);

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => {
        setToast(null);
      }, 4500);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  // Lead mutations
  const addLead: CrmContextType['addLead'] = (leadData) => {
    const newLead: Lead = {
      id: `lead-${Date.now()}`,
      name: leadData.name,
      initials: getInitials(leadData.name),
      avatarBg: getRandomAvatarBg(leadData.name),
      company: leadData.company,
      email: leadData.email,
      phone: leadData.phone || '+91 90000 00000',
      status: leadData.status || 'New',
      assignedStaffId: leadData.assignedStaffId || currentUser.id,
      date: new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }),
      value: leadData.value || 50000,
      source: leadData.source || 'Website',
      notes: [],
      followUps: [],
    };
    setLeads((prev) => [newLead, ...prev]);
    createOrUpdateLead(newLead).catch((err) => console.error(err));
  };

  const updateLead: CrmContextType['updateLead'] = (id, updates) => {
    setLeads((prev) => {
      const updated = prev.map((lead) => (lead.id === id ? { ...lead, ...updates } : lead));
      const target = updated.find((l) => l.id === id);
      if (target) {
        createOrUpdateLead(target).catch((err) => console.error(err));
      }
      return updated;
    });
  };

  const addLeadNote = (leadId: string, content: string) => {
    const newNote = {
      id: `note-${Date.now()}`,
      author: currentUser.name,
      date: new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }),
      content,
    };
    setLeads((prev) =>
      prev.map((l) => (l.id === leadId ? { ...l, notes: [newNote, ...l.notes] } : l))
    );
    addLeadNoteAction(leadId, newNote).catch((err) => console.error(err));
  };

  const addLeadFollowUp = (leadId: string, title: string, dueDate: string) => {
    const newFollowUp = {
      id: `fu-${Date.now()}`,
      title,
      dueDate,
      completed: false,
    };
    setLeads((prev) =>
      prev.map((l) => (l.id === leadId ? { ...l, followUps: [...l.followUps, newFollowUp] } : l))
    );
    addLeadFollowUpAction(leadId, newFollowUp).catch((err) => console.error(err));
  };

  const toggleLeadFollowUp = (leadId: string, followUpId: string) => {
    let nextStatus = false;
    setLeads((prev) =>
      prev.map((l) => {
        if (l.id === leadId) {
          return {
            ...l,
            followUps: l.followUps.map((f) => {
              if (f.id === followUpId) {
                nextStatus = !f.completed;
                return { ...f, completed: nextStatus };
              }
              return f;
            }),
          };
        }
        return l;
      })
    );
    toggleLeadFollowUpAction(followUpId, nextStatus).catch((err) => console.error(err));
  };

  // Client mutations
  const addClient: CrmContextType['addClient'] = (clientData) => {
    const newClient: Client = {
      id: `client-${Date.now()}`,
      name: clientData.name,
      initials: getInitials(clientData.name),
      avatarBg: getRandomAvatarBg(clientData.name),
      company: clientData.company || clientData.name,
      email: clientData.email || `${clientData.name.toLowerCase().replace(/[^a-z0-9]/g, '')}@client.com`,
      phone: clientData.phone || '+91 90000 00000',
      status: clientData.status || 'Processing',
      assignedStaffId: clientData.assignedStaffId || currentUser.id,
      joinedDate: new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }),
      address: clientData.address || 'Calicut, Kerala, India',
      totalRevenue: clientData.advanceAmount || 0,
      requirements: clientData.requirements || '',
      totalProjectAmount: clientData.totalProjectAmount || 0,
      advanceAmount: clientData.advanceAmount || 0,
      projectDueDate: clientData.projectDueDate || '',
      activities: [
        {
          id: `act-${Date.now()}`,
          type: 'note',
          title: 'Client created',
          description: `Client created with requirements: ${clientData.requirements || 'General'}${clientData.totalProjectAmount ? ` • Project Value: ₹${clientData.totalProjectAmount.toLocaleString('en-IN')}` : ''}${clientData.advanceAmount ? `, Advance: ₹${clientData.advanceAmount.toLocaleString('en-IN')}` : ''}`,
          date: 'Just now',
          user: currentUser.name,
        },
      ],
    };
    setClients((prev) => [newClient, ...prev]);
    createOrUpdateClient(newClient).catch((err) => console.error(err));
  };

  const updateClient: CrmContextType['updateClient'] = (id, updates) => {
    setClients((prev) => {
      const updated = prev.map((c) => (c.id === id ? { ...c, ...updates } : c));
      const target = updated.find((c) => c.id === id);
      if (target) {
        createOrUpdateClient(target).catch((err) => console.error(err));
      }
      return updated;
    });
  };

  const addClientActivity = (
    clientId: string,
    activity: Omit<ClientActivity, 'id' | 'date' | 'user'>
  ) => {
    const newAct: ClientActivity = {
      ...activity,
      id: `act-${Date.now()}`,
      date: new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }),
      user: currentUser.name,
    };
    setClients((prev) =>
      prev.map((c) =>
        c.id === clientId ? { ...c, activities: [newAct, ...c.activities] } : c
      )
    );
    addClientActivityAction(clientId, newAct).catch((err) => console.error(err));
  };

  // Payment mutations
  const addPayment: CrmContextType['addPayment'] = (paymentData) => {
    const nextInvNumber = `INV-2026-${String(payments.length + 1).padStart(3, '0')}`;
    const newPayment: Payment = {
      ...paymentData,
      id: `pay-${Date.now()}`,
      invoiceNumber: nextInvNumber,
    };
    setPayments((prev) => [newPayment, ...prev]);
    createOrUpdatePayment(newPayment).catch((err) => console.error(err));
  };

  const updatePayment: CrmContextType['updatePayment'] = (id, updates) => {
    setPayments((prev) => {
      const updated = prev.map((p) => (p.id === id ? { ...p, ...updates } : p));
      const target = updated.find((p) => p.id === id);
      if (target) {
        createOrUpdatePayment(target).catch((err) => console.error(err));
      }
      return updated;
    });
  };

  const deletePayment = (id: string) => {
    setPayments((prev) => prev.filter((p) => p.id !== id));
    deletePaymentAction(id).catch((err) => console.error(err));
  };

  // Task mutations
  const addTask: CrmContextType['addTask'] = (taskData) => {
    const newTask: Task = {
      ...taskData,
      id: `task-${Date.now()}`,
    };
    setTasks((prev) => [newTask, ...prev]);
    createOrUpdateTask(newTask).catch((err) => console.error(err));
  };

  const updateTask: CrmContextType['updateTask'] = (id, updates) => {
    setTasks((prev) => {
      const updated = prev.map((t) => (t.id === id ? { ...t, ...updates } : t));
      const target = updated.find((t) => t.id === id);
      if (target) {
        createOrUpdateTask(target).catch((err) => console.error(err));
      }
      return updated;
    });
  };

  const deleteTask = (id: string) => {
    setTasks((prev) => prev.filter((t) => t.id !== id));
    deleteTaskAction(id).catch((err) => console.error(err));
  };

  // Notification mutations
  const markNotificationRead = (id: string) => {
    setNotifications((prev) =>
      prev.map((n) => (n.id === id ? { ...n, read: true } : n))
    );
    markNotificationReadAction(id).catch((err) => console.error(err));
  };

  const markAllNotificationsRead = () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
    markAllNotificationsReadAction().catch((err) => console.error(err));
  };

  // Staff mutations
  const addStaffMember: CrmContextType['addStaffMember'] = (staffData) => {
    const newStaff: Staff = {
      ...staffData,
      id: `staff-${Date.now()}`,
      initials: getInitials(staffData.name),
      avatarBg: getRandomAvatarBg(staffData.name),
    };
    setStaffList((prev) => [...prev, newStaff]);
    createOrUpdateStaff(newStaff).catch((err) => console.error(err));
  };

  const updateStaffMember: CrmContextType['updateStaffMember'] = (id, updates) => {
    setStaffList((prev) => {
      const updated = prev.map((s) => (s.id === id ? { ...s, ...updates } : s));
      const target = updated.find((s) => s.id === id);
      if (target) {
        createOrUpdateStaff(target).catch((err) => console.error(err));
      }
      return updated;
    });
  };

  // Company settings
  const updateCompanySettings = (settings: Partial<CompanySettings>) => {
    setCompanySettings((prev) => ({ ...prev, ...settings }));
    updateCompanySettingsAction(settings).catch((err) => console.error(err));
  };

  // Meetings
  const addMeeting = (meetingData: Omit<Meeting, 'id'>) => {
    const newMeeting: Meeting = {
      ...meetingData,
      id: `meet-${Date.now()}`,
    };
    setMeetings((prev) => [newMeeting, ...prev]);
    createOrUpdateMeeting(newMeeting).catch((err) => console.error(err));
  };

  const updateMeeting = (id: string, updates: Partial<Meeting>) => {
    setMeetings((prev) => {
      const updated = prev.map((m) => (m.id === id ? { ...m, ...updates } : m));
      const target = updated.find((m) => m.id === id);
      if (target) {
        createOrUpdateMeeting(target).catch((err) => console.error(err));
      }
      return updated;
    });
  };

  // Projects
  const addProject = (projectData: Omit<Project, 'id'>) => {
    const newProject: Project = {
      ...projectData,
      id: `proj-${Date.now()}`,
    };
    setProjects((prev) => [newProject, ...prev]);
    createOrUpdateProject(newProject).catch((err) => console.error(err));
  };

  const updateProject = (id: string, updates: Partial<Project>) => {
    setProjects((prev) => {
      const updated = prev.map((p) => (p.id === id ? { ...p, ...updates } : p));
      const target = updated.find((p) => p.id === id);
      if (target) {
        createOrUpdateProject(target).catch((err) => console.error(err));
      }
      return updated;
    });
  };

  const resetToInitialDemo = () => {
    setStaffList(INITIAL_STAFF);
    setCurrentUser(INITIAL_STAFF[0]);
    setLeads(INITIAL_LEADS);
    setClients(INITIAL_CLIENTS);
    setPayments(INITIAL_PAYMENTS);
    setTasks(INITIAL_TASKS);
    setMeetings(INITIAL_MEETINGS);
    setProjects(INITIAL_PROJECTS);
    setNotifications(INITIAL_NOTIFICATIONS);
    setCompanySettings(INITIAL_COMPANY_SETTINGS);
  };

  return (
    <CrmContext.Provider
      value={{
        currentUser,
        setCurrentUser,
        isAuthenticated,
        authLoaded,
        logout,
        staffList,
        adminUser,
        canSwitchAccounts,
        switchToAccount,
        switchBackToAdmin,
        leads,
        clients,
        payments,
        tasks,
        meetings,
        projects,
        notifications,
        companySettings,
        theme,
        toggleTheme,
        toast,
        showBackendNotice,
        clearToast,
        addLead,
        updateLead,
        addLeadNote,
        addLeadFollowUp,
        toggleLeadFollowUp,
        addClient,
        updateClient,
        addClientActivity,
        addPayment,
        updatePayment,
        deletePayment,
        addTask,
        updateTask,
        deleteTask,
        addMeeting,
        updateMeeting,
        addProject,
        updateProject,
        markNotificationRead,
        markAllNotificationsRead,
        addStaffMember,
        updateStaffMember,
        updateCompanySettings,
        resetToInitialDemo,
      }}
    >
      {children}
    </CrmContext.Provider>
  );
};

export const useCrm = () => {
  const context = useContext(CrmContext);
  if (!context) {
    throw new Error('useCrm must be used within a CrmProvider');
  }
  return context;
};

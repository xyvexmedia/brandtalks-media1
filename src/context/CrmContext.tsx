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
  logout as logoutAction,
} from '@/app/actions/auth';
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

export interface InitialSession {
  realUser: Staff;
  effectiveUser: Staff;
  isSwitched: boolean;
}

const EMPTY_STAFF: Staff = {
  id: '',
  name: '',
  initials: '',
  email: '',
  role: 'Staff',
  status: 'Active',
  avatarBg: 'bg-slate-100 text-slate-700',
};

const EMPTY_COMPANY_SETTINGS: CompanySettings = {
  companyName: '',
  email: '',
  phone: '',
  address: '',
};

interface CrmContextType {
  currentUser: Staff;
  realUser: Staff | null;
  effectiveUser: Staff | null;
  isSwitched: boolean;
  isAuthenticated: boolean;
  authLoaded: boolean;
  isLoadingData: boolean;
  refreshData: () => Promise<void>;
  logout: () => Promise<void>;
  staffList: Staff[];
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
  showToast: (title: string, message: string, type?: ToastNotice['type']) => void;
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

export const CrmProvider: React.FC<{
  children: React.ReactNode;
  initialSession: InitialSession | null;
}> = ({ children, initialSession }) => {
  const realUser = initialSession?.realUser ?? null;
  const effectiveUser = initialSession?.effectiveUser ?? null;
  const isSwitched = initialSession?.isSwitched ?? false;
  const currentUser = effectiveUser ?? EMPTY_STAFF;
  const isAuthenticated = Boolean(effectiveUser);
  const authLoaded = true;

  const [staffList, setStaffList] = useState<Staff[]>([]);
  const [leads, setLeads] = useState<Lead[]>([]);
  const [clients, setClients] = useState<Client[]>([]);
  const [payments, setPayments] = useState<Payment[]>([]);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [meetings, setMeetings] = useState<Meeting[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [companySettings, setCompanySettings] = useState<CompanySettings>(EMPTY_COMPANY_SETTINGS);
  const [isLoadingData, setIsLoadingData] = useState<boolean>(Boolean(effectiveUser));
  const [theme, setTheme] = useState<'light' | 'dark'>('light');
  const [toast, setToast] = useState<ToastNotice | null>(null);

  const refreshData = async () => {
    if (!effectiveUser?.id) return;
    setIsLoadingData(true);
    try {
      const res = await getCrmData();
      if (res.success && res.data) {
        setStaffList(res.data.staffList || []);
        setLeads(res.data.leads || []);
        setClients(res.data.clients || []);
        setPayments(res.data.payments || []);
        setTasks(res.data.tasks || []);
        setMeetings(res.data.meetings || []);
        setProjects(res.data.projects || []);
        setNotifications(res.data.notifications || []);
        if (res.data.companySettings) setCompanySettings(res.data.companySettings);
      }
    } catch (err) {
      console.error('Failed to load CRM data from database:', err);
    } finally {
      setIsLoadingData(false);
    }
  };

  const logout = async () => {
    await logoutAction();
    setStaffList([]);
    setLeads([]);
    setClients([]);
    setPayments([]);
    setTasks([]);
    setMeetings([]);
    setProjects([]);
    setNotifications([]);
    setCompanySettings(EMPTY_COMPANY_SETTINGS);
  };

  useEffect(() => {
    if (effectiveUser?.id) {
      refreshData();
    } else {
      setIsLoadingData(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [effectiveUser?.id, isSwitched]);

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

  const showToast = (title: string, message: string, type: ToastNotice['type'] = 'info') => {
    setToast({
      id: Date.now().toString(),
      title,
      message,
      type,
    });
  };

  const showBackendNotice = (featureName: string) => {
    showToast('Notice', `${featureName} is not available yet.`, 'info');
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

  return (
    <CrmContext.Provider
      value={{
        currentUser,
        realUser,
        effectiveUser,
        isSwitched,
        isAuthenticated,
        authLoaded,
        isLoadingData,
        refreshData,
        logout,
        staffList,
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
        showToast,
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

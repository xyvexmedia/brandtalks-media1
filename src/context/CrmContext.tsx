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
  getCrmData,
  createOrUpdateLead,
  deleteLeadAction,
  addLeadNoteAction,
  addLeadFollowUpAction,
  toggleLeadFollowUpAction,
  createOrUpdateClient,
  deleteClientAction,
  addClientActivityAction,
  createOrUpdatePayment,
  deletePaymentAction,
  createOrUpdateTask,
  deleteTaskAction,
  createOrUpdateMeeting,
  deleteMeetingAction,
  createOrUpdateProject,
  deleteProjectAction,
  updateCompanySettingsAction,
  markNotificationReadAction,
  markAllNotificationsReadAction,
} from '@/app/actions/crm';
import { logout as logoutAction } from '@/app/actions/auth';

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
  updateCurrentUserLocal: (user: Staff) => void;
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
  addLead: (
    lead: Partial<Lead> & {
      name: string;
      company: string;
      email?: string;
      phone?: string;
      status: Lead['status'];
      assignedStaffId?: string;
      value?: number;
      source?: string;
    }
  ) => Promise<void>;
  updateLead: (id: string, updates: Partial<Lead>) => Promise<void>;
  deleteLead: (id: string) => Promise<void>;
  addLeadNote: (leadId: string, content: string) => Promise<void>;
  addLeadFollowUp: (leadId: string, title: string, dueDate: string) => Promise<void>;
  toggleLeadFollowUp: (leadId: string, followUpId: string) => Promise<void>;
  addClient: (
    client: Partial<Client> & {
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
    }
  ) => Promise<void>;
  updateClient: (id: string, updates: Partial<Client>) => Promise<void>;
  deleteClient: (id: string) => Promise<void>;
  addClientActivity: (
    clientId: string,
    activity: Omit<ClientActivity, 'id' | 'date' | 'user'>
  ) => Promise<void>;
  addPayment: (payment: Omit<Payment, 'id' | 'invoiceNumber'>) => Promise<void>;
  updatePayment: (id: string, updates: Partial<Payment>) => Promise<void>;
  deletePayment: (id: string) => Promise<void>;
  addTask: (task: Omit<Task, 'id'>) => Promise<void>;
  updateTask: (id: string, updates: Partial<Task>) => Promise<void>;
  deleteTask: (id: string) => Promise<void>;
  markNotificationRead: (id: string) => Promise<void>;
  markAllNotificationsRead: () => Promise<void>;
  updateCompanySettings: (settings: Partial<CompanySettings>) => Promise<void>;
  addMeeting: (meeting: Omit<Meeting, 'id'>) => Promise<void>;
  updateMeeting: (id: string, updates: Partial<Meeting>) => Promise<void>;
  deleteMeeting: (id: string) => Promise<void>;
  addProject: (project: Omit<Project, 'id'>) => Promise<void>;
  updateProject: (id: string, updates: Partial<Project>) => Promise<void>;
  deleteProject: (id: string) => Promise<void>;
}

const CrmContext = createContext<CrmContextType | undefined>(undefined);

function todayIsoDate(): string {
  return new Date().toISOString().slice(0, 10);
}

export const CrmProvider: React.FC<{
  children: React.ReactNode;
  initialSession: InitialSession | null;
}> = ({ children, initialSession }) => {
  const [sessionState, setSessionState] = useState<InitialSession | null>(initialSession);
  useEffect(() => {
    setSessionState(initialSession);
  }, [initialSession]);

  const realUser = sessionState?.realUser ?? null;
  const effectiveUser = sessionState?.effectiveUser ?? null;
  const isSwitched = sessionState?.isSwitched ?? false;
  const currentUser = effectiveUser ?? EMPTY_STAFF;
  const isAuthenticated = Boolean(effectiveUser);
  const authLoaded = true;

  const updateCurrentUserLocal = (user: Staff) => {
    setSessionState((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        effectiveUser: user,
        realUser: prev.isSwitched ? prev.realUser : user,
      };
    });
  };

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

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => {
        setToast(null);
      }, 4500);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  // Lead mutations
  const addLead: CrmContextType['addLead'] = async (leadData) => {
    const res = await createOrUpdateLead({
      name: leadData.name,
      company: leadData.company || '',
      email: leadData.email || '',
      phone: leadData.phone || '',
      status: leadData.status || 'New',
      assignedStaffId: leadData.assignedStaffId || currentUser.id,
      date: todayIsoDate(),
      value: leadData.value ?? 0,
      source: leadData.source || '',
    });
    if (!res.success || !res.data) {
      showToast('Error', (!res.success && res.error) || 'Failed to add lead', 'warning');
      return;
    }
    setLeads((prev) => [res.data!, ...prev]);
    showToast('Lead Added', `${res.data.name} has been saved.`, 'success');
  };

  const updateLead: CrmContextType['updateLead'] = async (id, updates) => {
    const existing = leads.find((l) => l.id === id);
    if (!existing) return;
    const prevSnapshot = leads;
    const merged: Lead = { ...existing, ...updates };
    setLeads((prev) => prev.map((l) => (l.id === id ? merged : l)));

    const res = await createOrUpdateLead(merged);
    if (!res.success) {
      setLeads(prevSnapshot);
      showToast('Error', res.error || 'Failed to update lead', 'warning');
      return;
    }
    if (res.data) {
      setLeads((prev) => prev.map((l) => (l.id === id ? res.data! : l)));
    }
  };

  const deleteLead: CrmContextType['deleteLead'] = async (id) => {
    const prevSnapshot = leads;
    setLeads((prev) => prev.filter((l) => l.id !== id));
    const res = await deleteLeadAction(id);
    if (!res.success) {
      setLeads(prevSnapshot);
      showToast('Error', res.error || 'Failed to delete lead', 'warning');
      return;
    }
    showToast('Lead Deleted', 'Lead has been removed.', 'success');
  };

  const addLeadNote: CrmContextType['addLeadNote'] = async (leadId, content) => {
    const res = await addLeadNoteAction(leadId, content);
    if (!res.success || !res.data) {
      showToast('Error', (!res.success && res.error) || 'Failed to add note', 'warning');
      return;
    }
    setLeads((prev) =>
      prev.map((l) => (l.id === leadId ? { ...l, notes: [...l.notes, res.data!] } : l))
    );
  };

  const addLeadFollowUp: CrmContextType['addLeadFollowUp'] = async (leadId, title, dueDate) => {
    const res = await addLeadFollowUpAction(leadId, title, dueDate);
    if (!res.success || !res.data) {
      showToast('Error', (!res.success && res.error) || 'Failed to add follow-up', 'warning');
      return;
    }
    setLeads((prev) =>
      prev.map((l) =>
        l.id === leadId ? { ...l, followUps: [...l.followUps, res.data!] } : l
      )
    );
  };

  const toggleLeadFollowUp: CrmContextType['toggleLeadFollowUp'] = async (leadId, followUpId) => {
    const lead = leads.find((l) => l.id === leadId);
    const targetFollowUp = lead?.followUps.find((f) => f.id === followUpId);
    if (!targetFollowUp) return;

    const nextStatus = !targetFollowUp.completed;
    const prevSnapshot = leads;
    setLeads((prev) =>
      prev.map((l) =>
        l.id === leadId
          ? {
              ...l,
              followUps: l.followUps.map((f) =>
                f.id === followUpId ? { ...f, completed: nextStatus } : f
              ),
            }
          : l
      )
    );

    const res = await toggleLeadFollowUpAction(followUpId, nextStatus);
    if (!res.success) {
      setLeads(prevSnapshot);
      showToast('Error', res.error || 'Failed to update follow-up', 'warning');
    }
  };

  // Client mutations
  const addClient: CrmContextType['addClient'] = async (clientData) => {
    const res = await createOrUpdateClient({
      name: clientData.name,
      email: clientData.email || '',
      phone: clientData.phone || '',
      company: clientData.company || clientData.name,
      status: clientData.status || 'Active',
      assignedStaffId: clientData.assignedStaffId || currentUser.id,
      joinedDate: todayIsoDate(),
      address: clientData.address || '',
      totalRevenue: clientData.totalRevenue ?? 0,
      requirements: clientData.requirements ?? null,
      totalProjectAmount: clientData.totalProjectAmount ?? null,
      advanceAmount: clientData.advanceAmount ?? null,
      projectDueDate: clientData.projectDueDate ?? null,
    });
    if (!res.success || !res.data) {
      showToast('Error', (!res.success && res.error) || 'Failed to add client', 'warning');
      return;
    }
    setClients((prev) => [res.data!, ...prev]);
    showToast('Client Added', `${res.data.name} has been saved.`, 'success');
  };

  const updateClient: CrmContextType['updateClient'] = async (id, updates) => {
    const existing = clients.find((c) => c.id === id);
    if (!existing) return;
    const prevSnapshot = clients;
    const merged: Client = { ...existing, ...updates };
    setClients((prev) => prev.map((c) => (c.id === id ? merged : c)));

    const res = await createOrUpdateClient(merged);
    if (!res.success) {
      setClients(prevSnapshot);
      showToast('Error', res.error || 'Failed to update client', 'warning');
      return;
    }
    if (res.data) {
      setClients((prev) => prev.map((c) => (c.id === id ? res.data! : c)));
    }
  };

  const deleteClient: CrmContextType['deleteClient'] = async (id) => {
    const prevSnapshot = clients;
    setClients((prev) => prev.filter((c) => c.id !== id));
    const res = await deleteClientAction(id);
    if (!res.success) {
      setClients(prevSnapshot);
      showToast('Error', res.error || 'Failed to delete client', 'warning');
      return;
    }
    showToast('Client Deleted', 'Client has been removed.', 'success');
  };

  const addClientActivity: CrmContextType['addClientActivity'] = async (clientId, activityData) => {
    const res = await addClientActivityAction(clientId, activityData);
    if (!res.success || !res.data) {
      showToast('Error', (!res.success && res.error) || 'Failed to log activity', 'warning');
      return;
    }
    const createdActivity = res.data as ClientActivity;
    setClients((prev) =>
      prev.map((c) =>
        c.id === clientId
          ? { ...c, activities: [createdActivity, ...c.activities] }
          : c
      )
    );
  };

  // Payment mutations
  const addPayment: CrmContextType['addPayment'] = async (paymentData) => {
    const res = await createOrUpdatePayment(paymentData);
    if (!res.success || !res.data) {
      showToast('Error', (!res.success && res.error) || 'Failed to create payment', 'warning');
      return;
    }
    setPayments((prev) => [res.data!, ...prev]);
    showToast('Invoice Created', `${res.data.invoiceNumber} has been saved.`, 'success');
  };

  const updatePayment: CrmContextType['updatePayment'] = async (id, updates) => {
    const existing = payments.find((p) => p.id === id);
    if (!existing) return;
    const prevSnapshot = payments;
    const merged: Payment = { ...existing, ...updates };
    setPayments((prev) => prev.map((p) => (p.id === id ? merged : p)));

    const res = await createOrUpdatePayment(merged);
    if (!res.success) {
      setPayments(prevSnapshot);
      showToast('Error', res.error || 'Failed to update payment', 'warning');
      return;
    }
    if (res.data) {
      setPayments((prev) => prev.map((p) => (p.id === id ? res.data! : p)));
    }
  };

  const deletePayment: CrmContextType['deletePayment'] = async (id) => {
    const prevSnapshot = payments;
    setPayments((prev) => prev.filter((p) => p.id !== id));
    const res = await deletePaymentAction(id);
    if (!res.success) {
      setPayments(prevSnapshot);
      showToast('Error', res.error || 'Failed to delete payment', 'warning');
      return;
    }
    showToast('Payment Deleted', 'Payment record removed.', 'success');
  };

  // Task mutations
  const addTask: CrmContextType['addTask'] = async (taskData) => {
    const res = await createOrUpdateTask({
      title: taskData.title,
      description: taskData.description,
      relatedType: taskData.relatedTo.type,
      relatedName: taskData.relatedTo.name,
      relatedId: taskData.relatedTo.id,
      assignedStaffId: taskData.assignedStaffId,
      dueDate: taskData.dueDate,
      priority: taskData.priority,
      status: taskData.status,
    });
    if (!res.success || !res.data) {
      showToast('Error', (!res.success && res.error) || 'Failed to create task', 'warning');
      return;
    }
    setTasks((prev) => [res.data!, ...prev]);
    showToast('Task Created', `"${res.data.title}" has been saved.`, 'success');
  };

  const updateTask: CrmContextType['updateTask'] = async (id, updates) => {
    const existing = tasks.find((t) => t.id === id);
    if (!existing) return;
    const prevSnapshot = tasks;
    const merged: Task = { ...existing, ...updates };
    setTasks((prev) => prev.map((t) => (t.id === id ? merged : t)));

    const res = await createOrUpdateTask({
      id: merged.id,
      title: merged.title,
      description: merged.description,
      relatedType: merged.relatedTo.type,
      relatedName: merged.relatedTo.name,
      relatedId: merged.relatedTo.id,
      assignedStaffId: merged.assignedStaffId,
      dueDate: merged.dueDate,
      priority: merged.priority,
      status: merged.status,
    });
    if (!res.success) {
      setTasks(prevSnapshot);
      showToast('Error', res.error || 'Failed to update task', 'warning');
      return;
    }
    if (res.data) {
      setTasks((prev) => prev.map((t) => (t.id === id ? res.data! : t)));
    }
  };

  const deleteTask: CrmContextType['deleteTask'] = async (id) => {
    const prevSnapshot = tasks;
    setTasks((prev) => prev.filter((t) => t.id !== id));
    const res = await deleteTaskAction(id);
    if (!res.success) {
      setTasks(prevSnapshot);
      showToast('Error', res.error || 'Failed to delete task', 'warning');
      return;
    }
    showToast('Task Deleted', 'Task removed.', 'success');
  };

  // Notifications
  const markNotificationRead: CrmContextType['markNotificationRead'] = async (id) => {
    const prevSnapshot = notifications;
    setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, read: true } : n)));
    const res = await markNotificationReadAction(id);
    if (!res.success) {
      setNotifications(prevSnapshot);
      showToast('Error', res.error || 'Failed to update notification', 'warning');
    }
  };

  const markAllNotificationsRead: CrmContextType['markAllNotificationsRead'] = async () => {
    const prevSnapshot = notifications;
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
    const res = await markAllNotificationsReadAction();
    if (!res.success) {
      setNotifications(prevSnapshot);
      showToast('Error', res.error || 'Failed to update notifications', 'warning');
    }
  };

  // Company Settings
  const updateCompanySettings: CrmContextType['updateCompanySettings'] = async (settings) => {
    const prevSnapshot = companySettings;
    const merged = { ...companySettings, ...settings };
    setCompanySettings(merged);
    const res = await updateCompanySettingsAction(merged);
    if (!res.success) {
      setCompanySettings(prevSnapshot);
      showToast('Error', res.error || 'Failed to save company settings', 'warning');
      return;
    }
    showToast('Settings Saved', 'Company settings have been updated.', 'success');
  };

  // Meetings
  const addMeeting: CrmContextType['addMeeting'] = async (meetingData) => {
    const res = await createOrUpdateMeeting(meetingData);
    if (!res.success || !res.data) {
      showToast('Error', (!res.success && res.error) || 'Failed to schedule meeting', 'warning');
      return;
    }
    setMeetings((prev) => [res.data!, ...prev]);
    showToast('Meeting Scheduled', `"${res.data.title}" has been saved.`, 'success');
  };

  const updateMeeting: CrmContextType['updateMeeting'] = async (id, updates) => {
    const existing = meetings.find((m) => m.id === id);
    if (!existing) return;
    const prevSnapshot = meetings;
    const merged: Meeting = { ...existing, ...updates };
    setMeetings((prev) => prev.map((m) => (m.id === id ? merged : m)));

    const res = await createOrUpdateMeeting(merged);
    if (!res.success) {
      setMeetings(prevSnapshot);
      showToast('Error', res.error || 'Failed to update meeting', 'warning');
      return;
    }
    if (res.data) {
      setMeetings((prev) => prev.map((m) => (m.id === id ? res.data! : m)));
    }
  };

  const deleteMeeting: CrmContextType['deleteMeeting'] = async (id) => {
    const prevSnapshot = meetings;
    setMeetings((prev) => prev.filter((m) => m.id !== id));
    const res = await deleteMeetingAction(id);
    if (!res.success) {
      setMeetings(prevSnapshot);
      showToast('Error', res.error || 'Failed to delete meeting', 'warning');
      return;
    }
    showToast('Meeting Deleted', 'Meeting removed.', 'success');
  };

  // Projects
  const addProject: CrmContextType['addProject'] = async (projectData) => {
    const res = await createOrUpdateProject(projectData);
    if (!res.success || !res.data) {
      showToast('Error', (!res.success && res.error) || 'Failed to create project', 'warning');
      return;
    }
    setProjects((prev) => [res.data!, ...prev]);
    showToast('Project Created', `"${res.data.name}" has been saved.`, 'success');
  };

  const updateProject: CrmContextType['updateProject'] = async (id, updates) => {
    const existing = projects.find((p) => p.id === id);
    if (!existing) return;
    const prevSnapshot = projects;
    const merged: Project = { ...existing, ...updates };
    setProjects((prev) => prev.map((p) => (p.id === id ? merged : p)));

    const res = await createOrUpdateProject(merged);
    if (!res.success) {
      setProjects(prevSnapshot);
      showToast('Error', res.error || 'Failed to update project', 'warning');
      return;
    }
    if (res.data) {
      setProjects((prev) => prev.map((p) => (p.id === id ? res.data! : p)));
    }
  };

  const deleteProject: CrmContextType['deleteProject'] = async (id) => {
    const prevSnapshot = projects;
    setProjects((prev) => prev.filter((p) => p.id !== id));
    const res = await deleteProjectAction(id);
    if (!res.success) {
      setProjects(prevSnapshot);
      showToast('Error', res.error || 'Failed to delete project', 'warning');
      return;
    }
    showToast('Project Deleted', 'Project removed.', 'success');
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
        updateCurrentUserLocal,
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
        deleteLead,
        addLeadNote,
        addLeadFollowUp,
        toggleLeadFollowUp,
        addClient,
        updateClient,
        deleteClient,
        addClientActivity,
        addPayment,
        updatePayment,
        deletePayment,
        addTask,
        updateTask,
        deleteTask,
        addMeeting,
        updateMeeting,
        deleteMeeting,
        addProject,
        updateProject,
        deleteProject,
        markNotificationRead,
        markAllNotificationsRead,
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

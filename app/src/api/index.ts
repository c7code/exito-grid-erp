import axios, { type AxiosInstance, type AxiosError } from 'axios';
import { toast } from 'sonner';

// Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬ DetecÃƒÂ§ÃƒÂ£o automÃƒÂ¡tica de URL da API Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬
// Prioridade: VITE_API_URL (build) Ã¢â€ â€™ localhost Ã¢â€ â€™ Railway Ã¢â€ â€™ domÃƒÂ­nio customizado
function detectApiUrl(): string {
  // 1. Configurado explicitamente no build (VITE_API_URL env var)
  const configured = import.meta.env.VITE_API_URL;
  if (configured) {
    const raw = configured.replace(/\/+$/, '');
    if (raw.endsWith('/api/api')) return raw.slice(0, -4);
    if (raw.endsWith('/api')) return raw;
    return raw + '/api';
  }

  if (typeof window !== 'undefined') {
    const { hostname, origin } = window.location;

    // 2. Desenvolvimento local
    if (hostname === 'localhost' || hostname === '127.0.0.1') {
      return 'http://localhost:3000/api';
    }

    // 3. Railway: usa sempre a URL fixa do serviÃƒÂ§o da API
    // (frontend e API sÃƒÂ£o serviÃƒÂ§os separados no Railway)
    if (hostname.includes('.up.railway.app')) {
      return `${origin}/api`;
    }

    // 4. DomÃƒÂ­nio customizado: assume serviÃƒÂ§o unificado (API+Frontend no mesmo host)
    return `${origin}/api`;
  }

  return 'http://localhost:3000/api';
}

const API_URL = detectApiUrl();

class ApiService {
  public client: AxiosInstance;

  constructor() {
    // Ã¢Å¡Â Ã¯Â¸Â NÃƒÆ’O definir 'Content-Type' padrÃƒÂ£o aqui!
    // Se definido, sobrescreve o boundary do multipart/form-data quando FormData ÃƒÂ© enviado.
    // O Content-Type serÃƒÂ¡ definido no interceptor somente para requests JSON.
    this.client = axios.create({
      baseURL: API_URL,
    });

    this.client.interceptors.request.use(
      (config) => {
        const url = config.url || '';

        // Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬ Content-Type inteligente Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬
        // Se o body for FormData: NÃƒÆ’O setar Content-Type (browser gera o boundary)
        // Se o body for JSON/string: setar 'application/json'
        // Isso resolve o bug onde o multer no NestJS recebia files=[] (400 Bad Request)
        if (config.data instanceof FormData) {
          // Garantir que NÃƒÆ’O hÃƒÂ¡ Content-Type Ã¢â‚¬â€ axios/browser define automaticamente
          if (config.headers) {
            delete (config.headers as any)['Content-Type'];
            delete (config.headers as any)['content-type'];
          }
        } else {
          // Para requests normais JSON
          if (config.headers) {
            (config.headers as any)['Content-Type'] = 'application/json';
          }
        }

        // NÃƒÂ£o injetar token admin em rotas do portal do parceiro ou rotas de autenticaÃƒÂ§ÃƒÂ£o
        const isPartnerRoute =
          url.includes('/referrals/partner/') ||
          url.includes('/partner-requests/partner');
        const isAuthRoute = url.includes('/auth/');
        if (!isPartnerRoute && !isAuthRoute) {
          const token = localStorage.getItem('electraflow_token');
          if (token) {
            config.headers.Authorization = `Bearer ${token}`;
          }
        }
        return config;
      },
      (error) => Promise.reject(error)
    );

    let isRefreshing = false;
    let refreshQueue: Array<(token: string) => void> = [];

    const processQueue = (token: string) => {
      refreshQueue.forEach(cb => cb(token));
      refreshQueue = [];
    };

    this.client.interceptors.response.use(
      (response) => response,
      async (error: AxiosError) => {
        const originalRequest = error.config as any;
        const requestUrl = error.config?.url || '';

        // Skip refresh for external-API 401s (Nuvem Fiscal, BrasilAPI, SINAPI)
        const isExternalApi = ['/fiscal/', '/catalog/', '/sinapi/', '/budgets'].some(p => requestUrl.includes(p));
        // Skip refresh for auth endpoints themselves
        const isAuthEndpoint = requestUrl.includes('/auth/');
        // Skip refresh for partner portal routes (use own token flow)
        const isPartnerRoute =
          requestUrl.includes('/referrals/partner/') ||
          requestUrl.includes('/partner-requests/partner');

        if (error.response?.status === 401 && !originalRequest._retry && !isExternalApi && !isAuthEndpoint && !isPartnerRoute) {
          const refreshToken = localStorage.getItem('electraflow_refresh_token');

          if (refreshToken) {
            if (isRefreshing) {
              // Queue while refresh is in progress
              return new Promise(resolve => {
                refreshQueue.push((token) => {
                  originalRequest.headers.Authorization = `Bearer ${token}`;
                  resolve(this.client(originalRequest));
                });
              });
            }

            originalRequest._retry = true;
            isRefreshing = true;

            try {
              const res = await axios.post(`${API_URL}/auth/refresh`, { refresh_token: refreshToken });
              const { access_token, refresh_token: newRefresh } = res.data;
              localStorage.setItem('electraflow_token', access_token);
              if (newRefresh) localStorage.setItem('electraflow_refresh_token', newRefresh);
              this.client.defaults.headers.common['Authorization'] = `Bearer ${access_token}`;
              processQueue(access_token);
              originalRequest.headers.Authorization = `Bearer ${access_token}`;
              return this.client(originalRequest);
            } catch {
              // Refresh failed Ã¢â€ â€™ logout
              localStorage.removeItem('electraflow_token');
              localStorage.removeItem('electraflow_refresh_token');
              localStorage.removeItem('electraflow_user');
              toast.error('SessÃƒÂ£o expirada. FaÃƒÂ§a login novamente.');
              setTimeout(() => { window.location.href = '/login'; }, 500);
            } finally {
              isRefreshing = false;
            }
          } else {
            // No refresh token Ã¢â€ â€™ redirect to login
            const hadToken = !!localStorage.getItem('electraflow_token');
            if (hadToken) {
              localStorage.removeItem('electraflow_token');
              localStorage.removeItem('electraflow_user');
              toast.error('SessÃƒÂ£o expirada. FaÃƒÂ§a login novamente.');
              setTimeout(() => { window.location.href = '/login'; }, 500);
            }
          }
        } else if (error.response?.status === 403) {
          toast.error('VocÃƒÂª nÃƒÂ£o tem permissÃƒÂ£o para realizar esta aÃƒÂ§ÃƒÂ£o.');
        }
        return Promise.reject(error);
      }
    );
  }

  // Auth
  async login(email: string, password: string) {
    const response = await this.client.post('/auth/login', { email, password });
    return response.data;
  }

  async unifiedLogin(email: string, password: string) {
    const response = await this.client.post('/auth/unified-login', { email, password });
    return response.data;
  }

  async register(data: { name: string; email: string; password: string; role?: string }) {
    const response = await this.client.post('/auth/register', data);
    return response.data;
  }

  async getProfile() {
    const response = await this.client.get('/auth/profile');
    return response.data;
  }

  // Users
  async getUsers() {
    const response = await this.client.get('/users');
    return response.data;
  }

  async createUser(data: any) {
    const response = await this.client.post('/users', data);
    return response.data;
  }

  async updateUser(id: string, data: any) {
    const response = await this.client.put(`/users/${id}`, data);
    return response.data;
  }

  async deleteUser(id: string) {
    const response = await this.client.delete(`/users/${id}`);
    return response.data;
  }

  async inviteUser(data: {
    name: string;
    email: string;
    role: string;
    permissions: string[];
    supervisorId?: string;
    department?: string;
    position?: string;
  }) {
    const response = await this.client.post('/users/invite', data);
    return response.data;
  }

  async updateUserPermissions(id: string, permissions: string[]) {
    const response = await this.client.put(`/users/${id}/permissions`, { permissions });
    return response.data;
  }

  async resetUserPassword(id: string) {
    const response = await this.client.post(`/users/${id}/reset-password`);
    return response.data;
  }

  async heartbeat() {
    const response = await this.client.post('/users/heartbeat');
    return response.data;
  }

  async getActivityReport(filters?: { userId?: string; startDate?: string; endDate?: string }) {
    const params = new URLSearchParams();
    if (filters?.userId) params.set('userId', filters.userId);
    if (filters?.startDate) params.set('startDate', filters.startDate);
    if (filters?.endDate) params.set('endDate', filters.endDate);
    const response = await this.client.get(`/users/activity-report?${params.toString()}`);
    return response.data;
  }

  async getUserAvailability(date?: string) {
    const params = date ? { date } : {};
    const response = await this.client.get('/users/availability', { params });
    return response.data;
  }

  // Clients
  async getClients(params?: { page?: number; pageSize?: number; q?: string }) {
    const response = await this.client.get('/clients', { params: { pageSize: 1000, ...params } });
    // Backend now returns { data: [], total, page, pageSize } Ã¢â‚¬â€ unwrap for backward compat
    const payload = response.data;
    return Array.isArray(payload) ? payload : (payload?.data ?? payload);
  }

  async getClient(id: string) {
    const response = await this.client.get(`/clients/${id}`);
    return response.data;
  }

  async createClient(data: any) {
    const response = await this.client.post('/clients', data);
    return response.data;
  }

  async updateClient(id: string, data: any) {
    const response = await this.client.put(`/clients/${id}`, data);
    return response.data;
  }

  async addClientDocument(clientId: string, data: any) {
    const response = await this.client.post(`/clients/${clientId}/documents`, data);
    return response.data;
  }

  async uploadClientDocument(clientId: string, formData: FormData) {
    const response = await this.client.post(`/clients/${clientId}/documents/upload`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return response.data;
  }

  async updateClientDocument(id: string, data: any) {
    const response = await this.client.put(`/clients/documents/${id}`, data);
    return response.data;
  }

  async removeClientDocument(id: string) {
    const response = await this.client.delete(`/clients/documents/${id}`);
    return response.data;
  }

  async fetchCnpjData(cnpj: string) {
    const cleanCnpj = cnpj.replace(/\D/g, '');
    const response = await axios.get(`https://brasilapi.com.br/api/cnpj/v1/${cleanCnpj}`);
    return response.data;
  }

  async fetchCepData(cep: string) {
    const cleanCep = cep.replace(/\D/g, '');
    const response = await axios.get(`https://viacep.com.br/ws/${cleanCep}/json/`);
    if (response.data.erro) throw new Error('CEP nÃƒÂ£o encontrado');
    return response.data; // { logradouro, bairro, localidade, uf, ibge, ... }
  }

  async deleteClient(id: string) {
    const response = await this.client.delete(`/clients/${id}`);
    return response.data;
  }

  async generateClientPortalAccess(clientId: string) {
    const response = await this.client.post(`/clients/${clientId}/generate-access`);
    return response.data;
  }

  // Works
  async getWorks(params?: { page?: number; pageSize?: number; status?: string }) {
    const response = await this.client.get('/works', { params: { pageSize: 1000, ...params } });
    // Backend now returns { data: [], total, page, pageSize } Ã¢â‚¬â€ unwrap for backward compat
    const payload = response.data;
    return Array.isArray(payload) ? payload : (payload?.data ?? payload);
  }

  async getActiveWorks() {
    const response = await this.client.get('/works/active');
    return response.data;
  }

  async getMyWorks() {
    const response = await this.client.get('/works/my-works');
    return response.data;
  }

  async getWork(id: string) {
    const response = await this.client.get(`/works/${id}`);
    return response.data;
  }

  async createWork(data: any) {
    const response = await this.client.post('/works', data);
    return response.data;
  }

  async updateWork(id: string, data: any) {
    const response = await this.client.put(`/works/${id}`, data);
    return response.data;
  }

  async updateWorkProgress(id: string, progress: number) {
    const response = await this.client.post(`/works/${id}/progress`, { progress });
    return response.data;
  }

  async deleteWork(id: string) {
    const response = await this.client.delete(`/works/${id}`);
    return response.data;
  }

  async getWorkUpdates(id: string) {
    const response = await this.client.get(`/works/${id}/updates`);
    return response.data;
  }

  async createWorkUpdate(id: string, formData: FormData) {
    const response = await this.client.post(`/works/${id}/updates`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return response.data;
  }

  async updateWorkUpdate(updateId: string, data: { description?: string; progress?: number }) {
    const response = await this.client.put(`/works/updates/${updateId}`, data);
    return response.data;
  }

  async deleteWorkUpdate(updateId: string) {
    const response = await this.client.delete(`/works/updates/${updateId}`);
    return response.data;
  }

  // Work Phases
  async getWorkPhases(workId: string) {
    const response = await this.client.get(`/works/${workId}/phases`);
    return response.data;
  }

  async createWorkPhase(workId: string, data: { title: string; weight: number }) {
    const response = await this.client.post(`/works/${workId}/phases`, data);
    return response.data;
  }

  async updateWorkPhase(phaseId: string, data: any) {
    const response = await this.client.put(`/works/phases/${phaseId}`, data);
    return response.data;
  }

  async deleteWorkPhase(phaseId: string) {
    const response = await this.client.delete(`/works/phases/${phaseId}`);
    return response.data;
  }

  async recalculateWorkProgress(workId: string) {
    const response = await this.client.post(`/works/${workId}/recalculate-progress`);
    return response.data;
  }

  // Work Type Configs
  async getWorkTypes() {
    const response = await this.client.get('/works/types/all');
    return response.data;
  }

  async createWorkType(data: { label: string; key?: string }) {
    const response = await this.client.post('/works/types', data);
    return response.data;
  }

  async updateWorkType(id: string, data: any) {
    const response = await this.client.put(`/works/types/${id}`, data);
    return response.data;
  }

  async deleteWorkType(id: string) {
    const response = await this.client.delete(`/works/types/${id}`);
    return response.data;
  }

  // Tasks
  async getTasks() {
    const response = await this.client.get('/tasks');
    return response.data;
  }

  async getMyTasks() {
    const response = await this.client.get('/tasks/my-tasks');
    return response.data;
  }

  async getMyPendingTasks() {
    const response = await this.client.get('/tasks/my-pending');
    return response.data;
  }

  async getTasksByWork(workId: string) {
    const response = await this.client.get(`/tasks/by-work/${workId}`);
    return response.data;
  }

  async getTask(id: string) {
    const response = await this.client.get(`/tasks/${id}`);
    return response.data;
  }

  async createTask(data: any) {
    const response = await this.client.post('/tasks', data);
    return response.data;
  }

  async updateTask(id: string, data: any) {
    const response = await this.client.put(`/tasks/${id}`, data);
    return response.data;
  }

  async updateTaskProgress(id: string, progress: number) {
    const response = await this.client.put(`/tasks/${id}/progress`, { progress });
    return response.data;
  }

  async updateTaskChecklist(id: string, checklist: any[]) {
    const response = await this.client.put(`/tasks/${id}/checklist`, { checklist });
    return response.data;
  }

  async deleteTask(id: string) {
    const response = await this.client.delete(`/tasks/${id}`);
    return response.data;
  }

  async completeTask(id: string, data: { result?: string; resolutionType: string; resolutionNotes?: string }) {
    const response = await this.client.post(`/tasks/${id}/complete`, data);
    return response.data;
  }
  // Opportunities
  async getOpportunities(stage?: string) {
    const params = stage ? { stage } : {};
    const response = await this.client.get('/opportunities', { params });
    return response.data;
  }

  async getOpportunity(id: string) {
    const response = await this.client.get(`/opportunities/${id}`);
    return response.data;
  }

  async createOpportunity(data: any) {
    const response = await this.client.post('/opportunities', data);
    return response.data;
  }

  async updateOpportunity(id: string, data: any) {
    const response = await this.client.put(`/opportunities/${id}`, data);
    return response.data;
  }

  async moveOpportunityStage(id: string, stage: string) {
    const response = await this.client.post(`/opportunities/${id}/move`, { stage });
    return response.data;
  }

  async deleteOpportunity(id: string) {
    const response = await this.client.delete(`/opportunities/${id}`);
    return response.data;
  }

  // Documents
  async getDocuments(filters?: { workId?: string; type?: string; folderId?: string; proposalId?: string; contractId?: string; clientId?: string }) {
    const response = await this.client.get('/documents', { params: filters });
    return response.data;
  }

  async getContractDocuments(contractId: string) {
    const response = await this.client.get('/documents', { params: { contractId } });
    return response.data;
  }

  async uploadContractDocument(contractId: string, file: File, name?: string, description?: string) {
    const formData = new FormData();
    formData.append('file', file);
    formData.append('contractId', contractId);
    formData.append('type', 'contract');
    if (name) formData.append('name', name);
    if (description) formData.append('description', description);
    const response = await this.client.post('/documents/upload', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return response.data;
  }

  async getDocumentsByWork(workId: string) {
    const response = await this.client.get(`/documents/by-work/${workId}`);
    return response.data;
  }

  async getDocument(id: string) {
    const response = await this.client.get(`/documents/${id}`);
    return response.data;
  }

  async createDocument(data: any) {
    const response = await this.client.post('/documents', data);
    return response.data;
  }

  async updateDocument(id: string, data: any) {
    const response = await this.client.put(`/documents/${id}`, data);
    return response.data;
  }

  async uploadDocument(file: File, data?: { name?: string; workId?: string; taskId?: string; type?: string; folderId?: string; description?: string; purpose?: string; tags?: string[]; sourceOrganization?: string; proposalId?: string; clientId?: string }) {
    const formData = new FormData();
    formData.append('file', file);
    if (data?.name) formData.append('name', data.name);
    if (data?.workId) formData.append('workId', data.workId);
    if (data?.taskId) formData.append('taskId', data.taskId);
    if (data?.type) formData.append('type', data.type);
    if (data?.folderId) formData.append('folderId', data.folderId);
    if (data?.description) formData.append('description', data.description);
    if (data?.purpose) formData.append('purpose', data.purpose);
    if (data?.tags?.length) formData.append('tags', JSON.stringify(data.tags));
    if (data?.sourceOrganization) formData.append('sourceOrganization', data.sourceOrganization);
    if (data?.proposalId) formData.append('proposalId', data.proposalId);
    if (data?.clientId) formData.append('clientId', data.clientId);

    const response = await this.client.post('/documents/upload', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return response.data;
  }

  async downloadDocument(id: string) {
    const response = await this.client.get(`/documents/${id}/file`, {
      responseType: 'blob',
    });
    return response.data;
  }

  async deleteDocument(id: string) {
    const response = await this.client.delete(`/documents/${id}`);
    return response.data;
  }

  async changeDocumentAccessLevel(id: string, accessLevel: 'public' | 'view_only' | 'hidden') {
    const response = await this.client.patch(`/documents/${id}/access-level`, { accessLevel });
    return response.data;
  }

  async updateDocumentPurpose(id: string, purpose: string) {
    const response = await this.client.patch(`/documents/${id}/purpose`, { purpose });
    return response.data;
  }

  // Document Folders
  async getDocumentFolders(workId?: string, clientId?: string) {
    const params: any = {};
    if (workId) params.workId = workId;
    if (clientId) params.clientId = clientId;
    const response = await this.client.get('/documents/folders/list', { params });
    return response.data;
  }

  async getRootFolders(workId?: string, clientId?: string) {
    const params: any = {};
    if (workId) params.workId = workId;
    if (clientId) params.clientId = clientId;
    const response = await this.client.get('/documents/folders/root', { params });
    return response.data;
  }

  async getDocumentFolder(id: string) {
    const response = await this.client.get(`/documents/folders/${id}`);
    return response.data;
  }

  async createDocumentFolder(data: { name: string; workId?: string; parentId?: string; clientId?: string; category?: string }) {
    const response = await this.client.post('/documents/folders', data);
    return response.data;
  }

  async updateDocumentFolder(id: string, data: any) {
    const response = await this.client.put(`/documents/folders/${id}`, data);
    return response.data;
  }

  async deleteDocumentFolder(id: string) {
    const response = await this.client.delete(`/documents/folders/${id}`);
    return response.data;
  }

  // Document Folder Categories
  async getFolderCategories() {
    const response = await this.client.get('/documents/categories');
    return response.data;
  }

  async createFolderCategory(data: { name: string; color?: string; icon?: string }) {
    const response = await this.client.post('/documents/categories', data);
    return response.data;
  }

  async deleteFolderCategory(id: string) {
    const response = await this.client.delete(`/documents/categories/${id}`);
    return response.data;
  }

  // Workflow Config
  async getWorkflowConfigs() {
    const response = await this.client.get('/workflow-config');
    return response.data;
  }

  async getWorkflowConfig(id: string) {
    const response = await this.client.get(`/workflow-config/${id}`);
    return response.data;
  }

  async getWorkflowByType(workType: string) {
    const response = await this.client.get(`/workflow-config/by-type/${workType}`);
    return response.data;
  }

  async getWorkflowTemplate(workType: string) {
    const response = await this.client.get(`/workflow-config/template/${workType}`);
    return response.data;
  }

  async createWorkflowConfig(data: any) {
    const response = await this.client.post('/workflow-config', data);
    return response.data;
  }

  async updateWorkflowConfig(id: string, data: any) {
    const response = await this.client.put(`/workflow-config/${id}`, data);
    return response.data;
  }

  async deleteWorkflowConfig(id: string) {
    const response = await this.client.delete(`/workflow-config/${id}`);
    return response.data;
  }

  async validateDeadline(data: { workType: string; stage: string; stepName: string; proposedDays: number }) {
    const response = await this.client.post('/workflow-config/validate-deadline', data);
    return response.data;
  }

  // Deadline Approvals
  async getDeadlineApprovals() {
    const response = await this.client.get('/deadline-approvals');
    return response.data;
  }

  async getPendingAdminApprovals() {
    const response = await this.client.get('/deadline-approvals/pending-admin');
    return response.data;
  }

  async getPendingClientApprovals() {
    const response = await this.client.get('/deadline-approvals/pending-client');
    return response.data;
  }

  async getMyDeadlineRequests() {
    const response = await this.client.get('/deadline-approvals/my-requests');
    return response.data;
  }

  async getDeadlineApprovalsByWork(workId: string) {
    const response = await this.client.get(`/deadline-approvals/by-work/${workId}`);
    return response.data;
  }

  async createDeadlineApproval(data: any) {
    const response = await this.client.post('/deadline-approvals', data);
    return response.data;
  }

  async adminApprove(id: string, data: { status: 'approved' | 'rejected'; adminNotes?: string }) {
    const response = await this.client.put(`/deadline-approvals/${id}/admin-approve`, data);
    return response.data;
  }

  async clientApprove(id: string, data: { approved: boolean; clientNotes?: string }) {
    const response = await this.client.put(`/deadline-approvals/${id}/client-approve`, data);
    return response.data;
  }

  async cancelDeadlineApproval(id: string) {
    const response = await this.client.delete(`/deadline-approvals/${id}`);
    return response.data;
  }

  // Dashboard
  async getAdminDashboard() {
    const response = await this.client.get('/dashboard/admin');
    return response.data;
  }

  async getEmployeeDashboard() {
    const response = await this.client.get('/dashboard/employee');
    return response.data;
  }

  async getClientDashboard() {
    const response = await this.client.get('/dashboard/client');
    return response.data;
  }

  // Proposals
  async getProposals(status?: string, page = 1, pageSize = 500) {
    const params: any = { page, pageSize };
    if (status) params.status = status;
    const response = await this.client.get('/proposals', { params });
    // Supports both legacy (array) and new paginated ({ data, total }) response
    return response.data;
  }

  async getProposal(id: string) {
    const response = await this.client.get(`/proposals/${id}`);
    return response.data;
  }

  async createProposal(data: { proposal: any; items: any[] }) {
    const response = await this.client.post('/proposals', data);
    return response.data;
  }

  async updateProposal(id: string, data: any) {
    const response = await this.client.put(`/proposals/${id}`, data);
    return response.data;
  }

  async updateProposalItems(id: string, items: any[]) {
    const response = await this.client.put(`/proposals/${id}/items`, { items });
    return response.data;
  }

  async recalculateProposal(id: string) {
    const response = await this.client.post(`/proposals/${id}/recalculate`);
    return response.data;
  }

  async sendProposal(id: string) {
    const response = await this.client.post(`/proposals/${id}/send`);
    return response.data;
  }

  async acceptProposal(id: string) {
    const response = await this.client.post(`/proposals/${id}/accept`);
    return response.data;
  }

  async revertProposalAcceptance(id: string) {
    const response = await this.client.post(`/proposals/${id}/revert-acceptance`);
    return response.data;
  }

  async rejectProposal(id: string, reason?: string) {
    const response = await this.client.post(`/proposals/${id}/reject`, { reason });
    return response.data;
  }

  async deleteProposal(id: string) {
    const response = await this.client.delete(`/proposals/${id}`);
    return response.data;
  }

  async permanentDeleteProposal(id: string) {
    const response = await this.client.delete(`/proposals/${id}/permanent`);
    return response.data;
  }


  async getProposalTrash() {
    const response = await this.client.get('/proposals/trash/all');
    return response.data;
  }

  async getPurchaseRequests(proposalId: string) {
    const response = await this.client.get(`/purchase-requests/by-proposal/${proposalId}`);
    return response.data;
  }
  async createPurchaseRequest(proposalId: string, buyerName?: string, showReferencePrice = false) {
    const response = await this.client.post('/purchase-requests', { proposalId, buyerName, showReferencePrice });
    return response.data;
  }
  async updatePurchaseRequestSettings(id: string, data: { showReferencePrice?: boolean; buyerName?: string }) {
    const response = await this.client.patch(`/purchase-requests/${id}/settings`, data);
    return response.data;
  }
  async setPurchaseRequestStatus(id: string, status: string) {
    const response = await this.client.patch(`/purchase-requests/${id}/status`, { status });
    return response.data;
  }
  async deletePurchaseRequest(id: string) {
    const response = await this.client.delete(`/purchase-requests/${id}`);
    return response.data;
  }
  async restoreProposal(id: string) {
    const response = await this.client.post(`/proposals/${id}/restore`);
    return response.data;
  }
  async duplicateProposal(id: string, overrides?: { clientId?: string; customLabel?: string }) {
    const response = await this.client.post(`/proposals/${id}/duplicate`, overrides || {});
    return response.data;
  }

  async updateProposalLabel(id: string, customLabel: string) {
    const response = await this.client.patch(`/proposals/${id}/label`, { customLabel });
    return response.data;
  }

  async getProposalRevisions(id: string) {
    const response = await this.client.get(`/proposals/${id}/revisions`);
    return response.data;
  }

  async restoreProposalRevision(proposalId: string, revisionId: string) {
    const response = await this.client.post(`/proposals/${proposalId}/restore-revision`, { revisionId });
    return response.data;
  }

  async deleteProposalRevision(proposalId: string, revisionId: string) {
    const response = await this.client.delete(`/proposals/${proposalId}/revisions`, { data: { revisionId } });
    return response.data;
  }

  // Assinatura Digital
  async generateSignatureLink(proposalId: string) {
    const response = await this.client.post(`/proposals/${proposalId}/generate-signature-link`);
    return response.data;
  }

  async getSignatureStatus(proposalId: string) {
    const response = await this.client.get(`/proposals/${proposalId}/signature-status`);
    return response.data;
  }

  async getProposalByToken(token: string) {
    const response = await this.client.get(`/proposals/sign/${token}`);
    return response.data;
  }

  async signProposalByToken(token: string, data: { name: string; document: string; signatureImage?: string }) {
    const response = await this.client.post(`/proposals/sign/${token}/confirm`, data);
    return response.data;
  }

  // Ã¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢Â Company Signature Ã¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢Â
  async uploadCompanySignature(id: string, file: File) {
    const formData = new FormData();
    formData.append('file', file);
    const response = await this.client.post(`/companies/${id}/signature`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return response.data;
  }

  // Catalog
  async getCatalogCategories(type?: string) {
    const params = type ? { type } : {};
    const response = await this.client.get('/catalog/categories', { params });
    return response.data;
  }

  async getCatalogCategoryTree(type?: string) {
    const params = type ? { type } : {};
    const response = await this.client.get('/catalog/categories/tree', { params });
    return response.data;
  }

  async createCatalogCategory(data: any) {
    const response = await this.client.post('/catalog/categories', data);
    return response.data;
  }

  async updateCatalogCategory(id: string, data: any) {
    const response = await this.client.put(`/catalog/categories/${id}`, data);
    return response.data;
  }

  async deleteCatalogCategory(id: string) {
    const response = await this.client.delete(`/catalog/categories/${id}`);
    return response.data;
  }

  async getCatalogItems(filters?: { type?: string; categoryId?: string }) {
    const response = await this.client.get('/catalog/items', { params: filters });
    return response.data;
  }

  async getCatalogCategoryItems(categoryId: string) {
    const response = await this.client.get(`/catalog/categories/${categoryId}/items`);
    return response.data;
  }

  async searchCatalogItems(query: string, type?: string): Promise<any[]> {
    const params: any = { q: query };
    if (type) params.type = type;
    const response = await this.client.get('/catalog/search', { params });
    return response.data;
  }

  async createCatalogItem(data: any) {
    const response = await this.client.post('/catalog/items', data);
    return response.data;
  }

  async updateCatalogItem(id: string, data: any) {
    const response = await this.client.put(`/catalog/items/${id}`, data);
    return response.data;
  }

  async deleteCatalogItem(id: string) {
    const response = await this.client.delete(`/catalog/items/${id}`);
    return response.data;
  }

  // Grouping Ã¢â‚¬â€ ComposiÃƒÂ§ÃƒÂ£o de Produtos
  async getGroupingItems(itemId: string) {
    const response = await this.client.get(`/catalog/items/${itemId}/grouping`);
    return response.data;
  }

  async saveGroupingItems(itemId: string, items: { childItemId: string; quantity: number; unit?: string; sortOrder?: number; notes?: string }[]) {
    const response = await this.client.put(`/catalog/items/${itemId}/grouping`, { items });
    return response.data;
  }

  async expandGrouping(itemId: string, multiplier?: number) {
    const params = multiplier ? { multiplier: String(multiplier) } : {};
    const response = await this.client.get(`/catalog/items/${itemId}/expand-grouping`, { params });
    return response.data;
  }

  // Recalcula o unitPrice dos kits que contÃƒÂªm o item como filho
  async recalcKitPrices(itemId: string): Promise<{ updatedKits: number; kits: { id: string; name: string; newPrice: number }[] }> {
    const response = await this.client.post(`/catalog/items/${itemId}/recalc-kit-prices`);
    return response.data;
  }

  // Import Ã¢â‚¬â€ ImportaÃƒÂ§ÃƒÂ£o via Planilha
  async importCatalog(file: File): Promise<any> {
    const formData = new FormData();
    formData.append('file', file);
    const response = await this.client.post('/catalog/import', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return response.data;
  }

  async downloadImportTemplate(): Promise<Blob> {
    const response = await this.client.get('/catalog/import/template', {
      responseType: 'blob',
    });
    return response.data;
  }

  // Protocols
  async getProtocols(status?: string) {
    const params = status ? { status } : {};
    const response = await this.client.get('/protocols', { params });
    return response.data;
  }

  async getProtocol(id: string) {
    const response = await this.client.get(`/protocols/${id}`);
    return response.data;
  }

  async findOneProtocol(id: string) {
    const response = await this.client.get(`/protocols/${id}`);
    return response.data;
  }

  async createProtocol(data: any) {
    const response = await this.client.post('/protocols', data);
    return response.data;
  }

  async updateProtocol(id: string, data: any) {
    const response = await this.client.put(`/protocols/${id}`, data);
    return response.data;
  }

  async addProtocolEvent(id: string, data: any) {
    const response = await this.client.post(`/protocols/${id}/events`, data);
    return response.data;
  }

  async updateProtocolEvent(eventId: string, data: any) {
    const response = await this.client.put(`/protocols/events/${eventId}`, data);
    return response.data;
  }

  async addProtocolAttachment(eventId: string, data: any) {
    const response = await this.client.post(`/protocols/attachment/${eventId}`, data);
    return response.data;
  }

  async deleteProtocol(id: string) {
    const response = await this.client.delete(`/protocols/${id}`);
    return response.data;
  }

  // Employees
  async getEmployees() {
    const response = await this.client.get('/employees');
    return response.data;
  }

  async getEmployee(id: string) {
    const response = await this.client.get(`/employees/${id}`);
    return response.data;
  }

  async createEmployee(data: any) {
    const response = await this.client.post('/employees', data);
    return response.data;
  }

  async updateEmployee(id: string, data: any) {
    const response = await this.client.put(`/employees/${id}`, data);
    return response.data;
  }

  async deleteEmployee(id: string) {
    const response = await this.client.delete(`/employees/${id}`);
    return response.data;
  }

  async addEmployeeDocument(employeeId: string, data: any) {
    const response = await this.client.post(`/employees/${employeeId}/documents`, data);
    return response.data;
  }

  async updateEmployeeDocument(id: string, data: any) {
    const response = await this.client.put(`/employees/documents/${id}`, data);
    return response.data;
  }

  async removeEmployeeDocument(id: string) {
    const response = await this.client.delete(`/employees/documents/${id}`);
    return response.data;
  }

  // Finance
  async getFinanceSummary() {
    const response = await this.client.get('/finance/summary');
    return response.data;
  }

  async getDREReport(startDate: string, endDate: string) {
    const response = await this.client.get('/finance/dre', {
      params: { startDate, endDate },
    });
    return response.data;
  }

  async getSummaryExtended(startDate: string, endDate: string) {
    const response = await this.client.get('/finance/summary-extended', {
      params: { startDate, endDate },
    });
    return response.data;
  }

  async getMonthlyEvolution(months = 6) {
    const response = await this.client.get('/finance/monthly-evolution', {
      params: { months },
    });
    return response.data;
  }

  // Ã¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢Â Finance Config Ã¢â‚¬â€ OpÃƒÂ§ÃƒÂµes Auxiliares Ã¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢Â
  // DRE Categories
  async getDreCategories() { return (await this.client.get('/finance/config/dre-categories')).data; }
  async getDreCategoriesTree() { return (await this.client.get('/finance/config/dre-categories/tree')).data; }
  async createDreCategory(data: any) { return (await this.client.post('/finance/config/dre-categories', data)).data; }
  async updateDreCategory(id: string, data: any) { return (await this.client.put(`/finance/config/dre-categories/${id}`, data)).data; }
  async deleteDreCategory(id: string) { return (await this.client.delete(`/finance/config/dre-categories/${id}`)).data; }
  async seedDreCategories() { return (await this.client.post('/finance/config/dre-categories/seed')).data; }
  // Bank Accounts
  async getBankAccounts() { return (await this.client.get('/finance/config/bank-accounts')).data; }
  async createBankAccount(data: any) { return (await this.client.post('/finance/config/bank-accounts', data)).data; }
  async updateBankAccount(id: string, data: any) { return (await this.client.put(`/finance/config/bank-accounts/${id}`, data)).data; }
  async deleteBankAccount(id: string) { return (await this.client.delete(`/finance/config/bank-accounts/${id}`)).data; }
  // Cost Centers
  async getCostCenters() { return (await this.client.get('/finance/config/cost-centers')).data; }
  async createCostCenter(data: any) { return (await this.client.post('/finance/config/cost-centers', data)).data; }
  async updateCostCenter(id: string, data: any) { return (await this.client.put(`/finance/config/cost-centers/${id}`, data)).data; }
  async deleteCostCenter(id: string) { return (await this.client.delete(`/finance/config/cost-centers/${id}`)).data; }
  async getTaxSettings() { return (await this.client.get('/finance/tax/settings')).data; }
  async updateTaxSettings(data: any) { return (await this.client.put('/finance/tax/settings', data)).data; }
  async getTaxEstimate(competence?: string) { return (await this.client.get('/finance/tax/estimate', { params: { competence } })).data; }
  // Chart of Accounts
  async getChartOfAccounts() { return (await this.client.get('/finance/config/chart-of-accounts')).data; }
  async createChartAccount(data: any) { return (await this.client.post('/finance/config/chart-of-accounts', data)).data; }
  async updateChartAccount(id: string, data: any) { return (await this.client.put(`/finance/config/chart-of-accounts/${id}`, data)).data; }
  async deleteChartAccount(id: string) { return (await this.client.delete(`/finance/config/chart-of-accounts/${id}`)).data; }
  // Cash Registers
  async getCashRegisters() { return (await this.client.get('/finance/config/cash-registers')).data; }
  async createCashRegister(data: any) { return (await this.client.post('/finance/config/cash-registers', data)).data; }
  async updateCashRegister(id: string, data: any) { return (await this.client.put(`/finance/config/cash-registers/${id}`, data)).data; }
  async deleteCashRegister(id: string) { return (await this.client.delete(`/finance/config/cash-registers/${id}`)).data; }
  // Payment Methods Config
  async getPaymentMethodsConfig() { return (await this.client.get('/finance/config/payment-methods')).data; }
  async createPaymentMethodConfig(data: any) { return (await this.client.post('/finance/config/payment-methods', data)).data; }
  async updatePaymentMethodConfig(id: string, data: any) { return (await this.client.put(`/finance/config/payment-methods/${id}`, data)).data; }
  async deletePaymentMethodConfig(id: string) { return (await this.client.delete(`/finance/config/payment-methods/${id}`)).data; }

  async getPayments(status?: string, workId?: string) {
    const params: any = {};
    if (status) params.status = status;
    if (workId) params.workId = workId;
    const response = await this.client.get('/finance/payments', { params });
    return response.data;
  }

  async createPayment(data: any) {
    const response = await this.client.post('/finance/payments', data);
    return response.data;
  }

  async updatePayment(id: string, data: any) {
    const response = await this.client.put(`/finance/payments/${id}`, data);
    return response.data;
  }

  async deletePayment(id: string) {
    const response = await this.client.delete(`/finance/payments/${id}`);
    return response.data;
  }

  async registerPayment(id: string, data: { amount: number; method: string; transactionId?: string }) {
    const response = await this.client.post(`/finance/payments/${id}/register`, data);
    return response.data;
  }

  async uploadPaymentInvoice(id: string, file: File) {
    const formData = new FormData();
    formData.append('file', file);
    const response = await this.client.post(`/finance/payments/${id}/invoice`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return response.data;
  }

  async downloadPaymentInvoice(id: string) {
    const response = await this.client.get(`/finance/payments/${id}/invoice`, {
      responseType: 'blob',
    });
    return response.data;
  }

  async consolidateDAS(paymentIds: string[], dasAmount: number, competence: string, status: string = 'realized') {
    const response = await this.client.post('/finance/consolidate-das', { paymentIds, dasAmount, competence, status });
    return response.data;
  }

  // Ã¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢Â Debts Ã¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢Â
  async getDebts() { const r = await this.client.get('/finance/debts'); return r.data; }
  async createDebt(data: any) { const r = await this.client.post('/finance/debts', data); return r.data; }
  async updateDebt(id: string, data: any) { const r = await this.client.put(`/finance/debts/${id}`, data); return r.data; }
  async deleteDebt(id: string) { const r = await this.client.delete(`/finance/debts/${id}`); return r.data; }
  async getDebtSummary() { const r = await this.client.get('/finance/debts/summary'); return r.data; }
  async addDebtPayment(debtId: string, data: any) { const r = await this.client.post(`/finance/debts/${debtId}/payments`, data); return r.data; }
  async getDebtPayments(debtId: string) { const r = await this.client.get(`/finance/debts/${debtId}/payments`); return r.data; }

  // Ã¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢Â Bank Reconciliation Ã¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢Â
  async getBankStatements(bankAccountId?: string) { const r = await this.client.get('/finance/bank-statements', { params: bankAccountId ? { bankAccountId } : {} }); return r.data; }
  async createBankStatement(data: any) { const r = await this.client.post('/finance/bank-statements', data); return r.data; }
  async getStatementEntries(statementId: string) { const r = await this.client.get(`/finance/bank-statements/${statementId}/entries`); return r.data; }
  async autoMatchStatement(statementId: string) { const r = await this.client.post(`/finance/bank-statements/${statementId}/auto-match`); return r.data; }
  async manualMatchEntry(entryId: string, paymentId: string) { const r = await this.client.post(`/finance/bank-statements/entries/${entryId}/match`, { paymentId }); return r.data; }
  async unmatchEntry(entryId: string) { const r = await this.client.post(`/finance/bank-statements/entries/${entryId}/unmatch`); return r.data; }
  async deleteBankStatement(id: string) { const r = await this.client.delete(`/finance/bank-statements/${id}`); return r.data; }

  // Ã¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢Â CFO Dashboard Ã¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢Â
  async getCFODashboard() { const r = await this.client.get('/finance/cfo-dashboard'); return r.data; }

  // Measurements
  async getMeasurements(workId?: string) {
    const params = workId ? { workId } : {};
    const response = await this.client.get('/measurements', { params });
    return response.data;
  }

  async getMeasurement(id: string) {
    const response = await this.client.get(`/measurements/${id}`);
    return response.data;
  }

  async createMeasurement(data: any) {
    const response = await this.client.post('/measurements', data);
    return response.data;
  }

  async calculateMeasurement(id: string) {
    const response = await this.client.post(`/measurements/${id}/calculate`);
    return response.data;
  }

  async approveMeasurement(id: string) {
    const response = await this.client.post(`/measurements/${id}/approve`);
    return response.data;
  }

  async updateMeasurement(id: string, data: any) {
    const response = await this.client.put(`/measurements/${id}`, data);
    return response.data;
  }

  async deleteMeasurement(id: string) {
    const response = await this.client.delete(`/measurements/${id}`);
    return response.data;
  }

  async getMeasurementBalance(workId: string) {
    const response = await this.client.get(`/measurements/balance/${workId}`);
    return response.data;
  }

  // Supply Ã¢â‚¬â€ Suppliers
  async getSuppliers(filters?: { segment?: string; status?: string }) {
    const response = await this.client.get('/supply/suppliers', { params: filters });
    return response.data;
  }

  async getSupplier(id: string) {
    const response = await this.client.get(`/supply/suppliers/${id}`);
    return response.data;
  }

  async createSupplier(data: any) {
    const response = await this.client.post('/supply/suppliers', data);
    return response.data;
  }

  async updateSupplier(id: string, data: any) {
    const response = await this.client.put(`/supply/suppliers/${id}`, data);
    return response.data;
  }

  async deleteSupplier(id: string) {
    const response = await this.client.delete(`/supply/suppliers/${id}`);
    return response.data;
  }

  async addSupplierContact(supplierId: string, data: any) {
    const response = await this.client.post(`/supply/suppliers/${supplierId}/contacts`, data);
    return response.data;
  }

  async deleteSupplierContact(id: string) {
    const response = await this.client.delete(`/supply/contacts/${id}`);
    return response.data;
  }

  // Supply Ã¢â‚¬â€ Quotations
  async getQuotations(status?: string) {
    const params = status ? { status } : {};
    const response = await this.client.get('/supply/quotations', { params });
    return response.data;
  }

  async getQuotation(id: string) {
    const response = await this.client.get(`/supply/quotations/${id}`);
    return response.data;
  }

  async createQuotation(data: any) {
    const response = await this.client.post('/supply/quotations', data);
    return response.data;
  }

  async addQuotationResponse(quotationId: string, data: any) {
    const response = await this.client.post(`/supply/quotations/${quotationId}/responses`, data);
    return response.data;
  }

  async selectQuotationResponse(responseId: string) {
    const response = await this.client.post(`/supply/responses/${responseId}/select`);
    return response.data;
  }

  async compareQuotation(quotationId: string) {
    const response = await this.client.get(`/supply/quotations/${quotationId}/compare`);
    return response.data;
  }

  // Supply Ã¢â‚¬â€ Price History & Markup
  async getPriceHistory(catalogItemId: string, filters?: { supplierId?: string; startDate?: string; endDate?: string }) {
    const response = await this.client.get(`/supply/price-history/${catalogItemId}`, { params: filters });
    return response.data;
  }

  async addPriceManual(data: { catalogItemId: string; supplierId: string; unitPrice: number; date?: string }) {
    const response = await this.client.post('/supply/price-history', data);
    return response.data;
  }

  async getBestPrice(catalogItemId: string) {
    const response = await this.client.get(`/supply/best-price/${catalogItemId}`);
    return response.data;
  }

  async calculateMarkup(data: { catalogItemId: string; markupPercent: number; supplierId?: string }) {
    const response = await this.client.post('/supply/markup-calculator', data);
    return response.data;
  }

  async priceComparison(catalogItemIds: string[]) {
    const response = await this.client.post('/supply/price-comparison', { catalogItemIds });
    return response.data;
  }

  // Ã¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢Â WORK COSTS Ã¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢Â

  async getWorkCosts(workId?: string) {
    const params = workId ? { workId } : {};
    const response = await this.client.get('/finance/work-costs', { params });
    return response.data;
  }

  async createWorkCost(data: any) {
    const response = await this.client.post('/finance/work-costs', data);
    return response.data;
  }

  async updateWorkCost(id: string, data: any) {
    const response = await this.client.put(`/finance/work-costs/${id}`, data);
    return response.data;
  }

  async deleteWorkCost(id: string) {
    const response = await this.client.delete(`/finance/work-costs/${id}`);
    return response.data;
  }

  // Ã¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢Â PAYMENT SCHEDULES Ã¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢Â

  async getPaymentSchedules(workId?: string) {
    const params = workId ? { workId } : {};
    const response = await this.client.get('/finance/payment-schedules', { params });
    return response.data;
  }

  async createPaymentSchedule(data: any) {
    const response = await this.client.post('/finance/payment-schedules', data);
    return response.data;
  }

  async updatePaymentSchedule(id: string, data: any) {
    const response = await this.client.put(`/finance/payment-schedules/${id}`, data);
    return response.data;
  }

  async deletePaymentSchedule(id: string) {
    const response = await this.client.delete(`/finance/payment-schedules/${id}`);
    return response.data;
  }

  // Ã¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢Â PAYMENT RECEIPTS (RECIBOS) Ã¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢Â

  async getReceipts(proposalId?: string) {
    const params: any = {};
    if (proposalId) params.proposalId = proposalId;
    const response = await this.client.get('/finance/receipts', { params });
    return response.data;
  }

  async getReceipt(id: string) {
    const response = await this.client.get(`/finance/receipts/${id}`);
    return response.data;
  }

  async createReceipt(data: any) {
    const response = await this.client.post('/finance/receipts', data);
    return response.data;
  }

  async updateReceipt(id: string, data: any) {
    const response = await this.client.put(`/finance/receipts/${id}`, data);
    return response.data;
  }

  async deleteReceipt(id: string) {
    const response = await this.client.delete(`/finance/receipts/${id}`);
    return response.data;
  }

  // Ã¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢Â PURCHASE ORDERS (PEDIDOS DE COMPRA) Ã¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢Â

  async getPurchaseOrders(proposalId?: string, supplierId?: string) {
    const params: any = {};
    if (proposalId) params.proposalId = proposalId;
    if (supplierId) params.supplierId = supplierId;
    const response = await this.client.get('/finance/purchase-orders', { params });
    return response.data;
  }

  async getPurchaseOrder(id: string) {
    const response = await this.client.get(`/finance/purchase-orders/${id}`);
    return response.data;
  }

  async createPurchaseOrder(data: any) {
    const response = await this.client.post('/finance/purchase-orders', data);
    return response.data;
  }

  async updatePurchaseOrder(id: string, data: any) {
    const response = await this.client.put(`/finance/purchase-orders/${id}`, data);
    return response.data;
  }

  async deletePurchaseOrder(id: string) {
    const response = await this.client.delete(`/finance/purchase-orders/${id}`);
    return response.data;
  }

  // Ã¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢Â PAYMENT INSTALLMENTS (PARCELAS) Ã¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢Â

  async getInstallments(paymentId: string) {
    const response = await this.client.get(`/finance/payments/${paymentId}/installments`);
    return response.data;
  }

  async generateInstallments(paymentId: string, installments: Array<{ percentage: number; dueDate: string; description?: string }>) {
    const response = await this.client.post(`/finance/payments/${paymentId}/installments`, { installments });
    return response.data;
  }

  async payInstallment(installmentId: string, data: { amount: number; method: string; transactionId?: string }) {
    const response = await this.client.post(`/finance/installments/${installmentId}/pay`, data);
    return response.data;
  }

  async cancelInstallment(installmentId: string) {
    const response = await this.client.delete(`/finance/installments/${installmentId}`);
    return response.data;
  }

  async checkProposalPayment(proposalId: string) {
    const response = await this.client.get(`/finance/payments/check-proposal/${proposalId}`);
    return response.data;
  }

  async uploadInstallmentReceipt(installmentId: string, file: File) {
    const fd = new FormData();
    fd.append('file', file);
    const response = await this.client.post(`/finance/installments/${installmentId}/receipt`, fd, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return response.data;
  }

  async downloadInstallmentReceipt(installmentId: string) {
    const response = await this.client.get(`/finance/installments/${installmentId}/receipt`, { responseType: 'blob' });
    return response.data;
  }

  async createPaymentFromProposal(data: {
    proposalId: string;
    proposalNumber: string;
    clientId: string;
    description: string;
    totalAmount: number;
    workId?: string;
    installments: Array<{ percentage: number; dueDate: string; description?: string }>;
  }) {
    const response = await this.client.post('/finance/payments/from-proposal', data);
    return response.data;
  }

  async createPaymentFromWork(data: {
    workId: string;
    description: string;
    totalAmount: number;
    clientId?: string;
    installments: Array<{ percentage: number; dueDate: string; description?: string }>;
  }) {
    const response = await this.client.post('/finance/payments/from-work', data);
    return response.data;
  }

  // Ã¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢Â CLIENT PORTAL Ã¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢Â

  async clientLogin(email: string, password: string) {
    const response = await this.client.post('/auth/client-login', { email, password });
    return response.data;
  }

  async getClientMyWorks() {
    const response = await this.client.get('/client-portal/my-works');
    return response.data;
  }

  async getClientMyWork(id: string) {
    const response = await this.client.get(`/client-portal/my-works/${id}`);
    return response.data;
  }

  async getClientMyRequests() {
    const response = await this.client.get('/client-portal/my-requests');
    return response.data;
  }

  async getClientMyProposals() {
    const response = await this.client.get('/client-portal/my-proposals');
    return response.data;
  }

  // Ã¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢Â PORTAL PUBLICATIONS (Admin) Ã¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢Â

  async publishToPortal(data: { clientId: string; workId?: string; contentType: string; contentId: string; title: string; description?: string; metadata?: any }) {
    const response = await this.client.post('/portal-publications', data);
    return response.data;
  }

  async unpublishFromPortal(id: string) {
    const response = await this.client.put(`/portal-publications/${id}/unpublish`);
    return response.data;
  }

  async removePortalPublication(id: string) {
    const response = await this.client.delete(`/portal-publications/${id}`);
    return response.data;
  }

  async getPortalPublications(clientId?: string) {
    const response = await this.client.get('/portal-publications', { params: { clientId } });
    return response.data;
  }

  async checkPortalPublished(contentType: string, contentId: string) {
    const response = await this.client.get('/portal-publications/check', { params: { contentType, contentId } });
    return response.data;
  }

  async getPortalPublishedIds(contentType: string, clientId?: string) {
    const response = await this.client.get('/portal-publications/published-ids', { params: { contentType, clientId } });
    return response.data;
  }

  async getClientPortalModules(clientId: string) {
    const response = await this.client.get(`/portal-publications/modules/${clientId}`);
    return response.data;
  }

  async updateClientPortalModules(clientId: string, modules: string[]) {
    const response = await this.client.put(`/portal-publications/modules/${clientId}`, { modules });
    return response.data;
  }

  async batchPublishToPortal(data: {
    clientId: string;
    workId?: string;
    items: Array<{
      contentType: string;
      contentId: string;
      title: string;
      description?: string;
      metadata?: any;
    }>;
  }) {
    const response = await this.client.post('/portal-publications/batch', data);
    return response.data;
  }

  // Ã¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢Â PORTAL PUBLICATIONS (Client-facing) Ã¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢Â

  async getClientMyPublications(contentType?: string) {
    const response = await this.client.get('/client-portal/my-publications', { params: { contentType } });
    return response.data;
  }

  async getClientMyPortalModules() {
    const response = await this.client.get('/client-portal/my-portal-modules');
    return response.data;
  }

  // Ã¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢Â CLIENT SUB-USERS (ADMIN) Ã¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢Â

  async getClientSubUsers(clientId?: string) {
    const response = await this.client.get('/admin/client-sub-users', { params: { clientId } });
    return response.data;
  }

  async createClientSubUser(data: any) {
    const response = await this.client.post('/admin/client-sub-users', data);
    return response.data;
  }

  async updateClientSubUser(id: string, data: any) {
    const response = await this.client.put(`/admin/client-sub-users/${id}`, data);
    return response.data;
  }

  async resetClientSubUserPassword(id: string) {
    const response = await this.client.patch(`/admin/client-sub-users/${id}/reset-password`);
    return response.data;
  }

  async deleteClientSubUser(id: string) {
    const response = await this.client.delete(`/admin/client-sub-users/${id}`);
    return response.data;
  }

  // Ã¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢Â CLIENT SUB-USERS (CLIENT PORTAL) Ã¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢Â

  async getMySubUsers() {
    const response = await this.client.get('/client/sub-users');
    return response.data;
  }

  async createMySubUser(data: any) {
    const response = await this.client.post('/client/sub-users', data);
    return response.data;
  }

  async updateMySubUser(id: string, data: any) {
    const response = await this.client.put(`/client/sub-users/${id}`, data);
    return response.data;
  }

  async deleteMySubUser(id: string) {
    const response = await this.client.delete(`/client/sub-users/${id}`);
    return response.data;
  }

  async createClientRequest(data: { type: string; subject: string; description: string; workId?: string; priority?: string }, files?: File[]) {
    const formData = new FormData();
    formData.append('type', data.type);
    formData.append('subject', data.subject);
    formData.append('description', data.description);
    if (data.workId) formData.append('workId', data.workId);
    if (data.priority) formData.append('priority', data.priority);
    if (files) {
      files.forEach(file => formData.append('files', file));
    }
    const response = await this.client.post('/client-portal/requests', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return response.data;
  }

  async getClientProfile() {
    const response = await this.client.get('/auth/client-profile');
    return response.data;
  }

  async generateClientAccess(clientId: string) {
    const response = await this.client.post(`/clients/${clientId}/generate-access`);
    return response.data;
  }

  async syncClientsToUsers() {
    const response = await this.client.post('/clients/sync-users');
    return response.data;
  }

  // Ã¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢Â
  // ADMIN Ã¢â‚¬â€ SolicitaÃƒÂ§ÃƒÂµes de Clientes
  // Ã¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢Â

  async getAllClientRequests() {
    const response = await this.client.get('/clients/requests/all');
    return response.data;
  }

  async getClientRequestDetail(id: string) {
    const response = await this.client.get(`/clients/requests/${id}`);
    return response.data;
  }

  async respondToClientRequest(id: string, data: { adminResponse: string; status: string }) {
    const response = await this.client.put(`/clients/requests/${id}/respond`, data);
    return response.data;
  }

  // Ã¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢Â
  // COMPLIANCE Ã¢â‚¬â€ DocumentaÃƒÂ§ÃƒÂ£o Ocupacional (NR/SST)
  // Ã¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢Â

  // Document Categories (dynamic)
  async getDocumentCategories(): Promise<{ slug: string; label: string }[]> {
    const response = await this.client.get('/compliance/document-categories');
    return response.data;
  }

  async createDocumentCategory(data: { slug?: string; label: string }): Promise<{ slug: string; label: string }> {
    const response = await this.client.post('/compliance/document-categories', data);
    return response.data;
  }

  // Document Types
  async getDocumentTypes() {
    const response = await this.client.get('/compliance/document-types');
    return response.data;
  }

  async getDocumentType(id: string) {
    const response = await this.client.get(`/compliance/document-types/${id}`);
    return response.data;
  }

  async createDocumentType(data: any) {
    const response = await this.client.post('/compliance/document-types', data);
    return response.data;
  }

  async updateDocumentType(id: string, data: any) {
    const response = await this.client.put(`/compliance/document-types/${id}`, data);
    return response.data;
  }

  async deleteDocumentType(id: string) {
    const response = await this.client.delete(`/compliance/document-types/${id}`);
    return response.data;
  }

  // Document Type Rules
  async getDocumentTypeRules(docTypeId: string) {
    const response = await this.client.get(`/compliance/document-types/${docTypeId}/rules`);
    return response.data;
  }

  async createDocumentTypeRule(docTypeId: string, data: any) {
    const response = await this.client.post(`/compliance/document-types/${docTypeId}/rules`, data);
    return response.data;
  }

  async deleteDocumentTypeRule(ruleId: string) {
    const response = await this.client.delete(`/compliance/rules/${ruleId}`);
    return response.data;
  }

  // Employee Requirements (Checklist)
  async getEmployeeRequirements(employeeId: string) {
    const response = await this.client.get(`/compliance/employees/${employeeId}/requirements`);
    return response.data;
  }

  async generateEmployeeChecklist(employeeId: string) {
    const response = await this.client.post(`/compliance/employees/${employeeId}/generate-checklist`);
    return response.data;
  }

  async addManualRequirement(employeeId: string, data: {
    documentTypeId?: string;
    customName?: string;
    customCategory?: string;
    customNrs?: string[];
    customValidityMonths?: number | null;
    customRequiresApproval?: boolean;
  }) {
    const response = await this.client.post(`/compliance/employees/${employeeId}/add-requirement`, data);
    return response.data;
  }

  async setRequirementApplicability(requirementId: string, data: { applicability: string; justification?: string }) {
    const response = await this.client.put(`/compliance/requirements/${requirementId}/applicability`, data);
    return response.data;
  }

  async deleteRequirement(requirementId: string) {
    const response = await this.client.delete(`/compliance/requirements/${requirementId}`);
    return response.data;
  }

  async updateDocumentTypeName(docTypeId: string, name: string) {
    const response = await this.client.put(`/compliance/document-types/${docTypeId}/name`, { name });
    return response.data;
  }

  // Compliance Documents
  async getComplianceDocuments(employeeId: string) {
    const response = await this.client.get(`/compliance/employees/${employeeId}/documents`);
    return response.data;
  }

  async createComplianceDocument(data: any) {
    const response = await this.client.post('/compliance/documents', data);
    return response.data;
  }

  // File Upload (real files from machine)
  async uploadComplianceFile(complianceDocId: string, file: File, dates?: { issueDate?: string; expiryDate?: string }) {
    const formData = new FormData();
    formData.append('file', file);
    if (dates?.issueDate) formData.append('issueDate', dates.issueDate);
    if (dates?.expiryDate) formData.append('expiryDate', dates.expiryDate);
    const response = await this.client.post(`/compliance/documents/${complianceDocId}/upload`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return response.data;
  }

  async uploadComplianceFiles(complianceDocId: string, files: File[], dates?: { issueDate?: string; expiryDate?: string }) {
    const formData = new FormData();
    files.forEach(f => formData.append('files', f));
    if (dates?.issueDate) formData.append('issueDate', dates.issueDate);
    if (dates?.expiryDate) formData.append('expiryDate', dates.expiryDate);
    const response = await this.client.post(`/compliance/documents/${complianceDocId}/upload-multiple`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return response.data;
  }

  async quickUploadCompliance(files: File[], data: {
    requirementId?: string;
    documentTypeId: string;
    ownerType: string;
    ownerId: string;
    issueDate?: string;
    expiryDate?: string;
  }) {
    const formData = new FormData();
    files.forEach(f => formData.append('files', f));
    if (data.requirementId) formData.append('requirementId', data.requirementId);
    formData.append('documentTypeId', data.documentTypeId);
    formData.append('ownerType', data.ownerType);
    formData.append('ownerId', data.ownerId);
    if (data.issueDate) formData.append('issueDate', data.issueDate);
    if (data.expiryDate) formData.append('expiryDate', data.expiryDate);
    const response = await this.client.post('/compliance/upload-quick', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return response.data;
  }

  getComplianceFileUrl(fileUrl: string) {
    // fileUrl is like "/api/compliance/files/uuid.pdf"
    const base = API_URL.replace(/\/api$/, '');
    return `${base}${fileUrl}`;
  }

  async downloadComplianceFile(filename: string) {
    const base = API_URL.replace(/\/api$/, '');
    const token = localStorage.getItem('electraflow_token');
    // Use both query param token and Authorization header for maximum compatibility
    const url = `${base}/api/compliance/files/${filename}/download?token=${token}`;
    const response = await fetch(url, {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!response.ok) throw new Error('Erro ao baixar arquivo');
    const blob = await response.blob();
    const blobUrl = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = blobUrl;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(blobUrl);
  }

  async getDocumentVersions(complianceDocId: string) {
    const response = await this.client.get(`/compliance/documents/${complianceDocId}/versions`);
    return response.data;
  }

  async updateComplianceDocument(complianceDocId: string, data: { issueDate?: string; expiryDate?: string; observations?: string }) {
    const response = await this.client.put(`/compliance/documents/${complianceDocId}`, data);
    return response.data;
  }

  async deleteComplianceDocument(complianceDocId: string) {
    const response = await this.client.delete(`/compliance/documents/${complianceDocId}`);
    return response.data;
  }

  // Approval
  async approveComplianceDocument(complianceDocId: string, comments?: string) {
    const response = await this.client.post(`/compliance/documents/${complianceDocId}/approve`, { comments });
    return response.data;
  }

  async rejectComplianceDocument(complianceDocId: string, reason: string) {
    const response = await this.client.post(`/compliance/documents/${complianceDocId}/reject`, { reason });
    return response.data;
  }

  // Summary
  async getComplianceSummary(employeeId: string) {
    const response = await this.client.get(`/compliance/employees/${employeeId}/summary`);
    return response.data;
  }

  // Audit Logs
  async getComplianceAuditLogs(params?: { entityType?: string; entityId?: string; limit?: number }) {
    const response = await this.client.get('/compliance/audit-logs', { params });
    return response.data;
  }

  // Seed
  async seedDocumentTypes() {
    const response = await this.client.post('/compliance/seed');
    return response.data;
  }

  // Retention Policies
  async getRetentionPolicies() {
    const response = await this.client.get('/compliance/retention-policies');
    return response.data;
  }

  async createRetentionPolicy(data: any) {
    const response = await this.client.post('/compliance/retention-policies', data);
    return response.data;
  }

  // ZIP Download
  async downloadComplianceZip(employeeIds: string[], categories?: string[], documentTypeIds?: string[]) {
    const response = await this.client.post('/compliance/download-zip', {
      employeeIds, categories, documentTypeIds,
    }, { responseType: 'blob' });
    return response.data;
  }

  // Restore soft-deleted document
  async restoreComplianceDocument(complianceDocId: string) {
    const response = await this.client.post(`/compliance/documents/${complianceDocId}/restore`);
    return response.data;
  }

  // Expiring documents
  async getExpiringDocuments(days = 15) {
    const response = await this.client.get('/compliance/expiring', { params: { days } });
    return response.data;
  }

  // Work employee documents (client portal)
  async getWorkEmployeeDocuments(workId: string) {
    const response = await this.client.get(`/compliance/works/${workId}/employee-documents`);
    return response.data;
  }

  // All documents (including deleted) for admin
  async getComplianceDocumentsAll(employeeId: string) {
    const response = await this.client.get(`/compliance/employees/${employeeId}/documents-all`);
    return response.data;
  }

  // Ã¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢Â
  // FISCAL Ã¢â‚¬â€ Faturamento NF-e / NFS-e
  // Ã¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢Â

  async getFiscalConfig() {
    const response = await this.client.get('/fiscal/config');
    return response.data;
  }

  async updateFiscalConfig(data: any) {
    const response = await this.client.put('/fiscal/config', data);
    return response.data;
  }

  async uploadFiscalCertificate(file: File, password: string) {
    const formData = new FormData();
    formData.append('file', file);
    formData.append('password', password);
    const response = await this.client.post('/fiscal/config/certificate', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return response.data;
  }

  async removeFiscalCertificate() {
    const response = await this.client.delete('/fiscal/config/certificate');
    return response.data;
  }

  async getFiscalInvoices(filters?: { type?: string; status?: string; proposalId?: string }) {
    const response = await this.client.get('/fiscal/invoices', { params: filters });
    return response.data;
  }

  async getFiscalInvoice(id: string) {
    const response = await this.client.get(`/fiscal/invoices/${id}`);
    return response.data;
  }

  async createFiscalInvoice(data: {
    proposalId?: string;
    type: 'nfe' | 'nfse';
    naturezaOperacao?: string;
    finalidadeNfe?: number;
    cfopCode?: string;
    customValue?: number;
    installmentNumber?: number;
    installmentTotal?: number;
    // NFS-e specific
    dCompet?: string;
    municipioPrestacao?: string;
    descricaoServico?: string;
    infoComplementares?: string;
    numPedido?: string;
    docReferencia?: string;
    clientData?: {
      name: string;
      document: string;
      address?: string;
      number?: string;
      complement?: string;
      neighborhood?: string;
      city?: string;
      state?: string;
      zipCode?: string;
      ibgeCode?: string;
      email?: string;
      phone?: string;
    };
    items?: {
      description: string;
      unit?: string;
      quantity: number;
      unitPrice: number;
      total: number;
      serviceType?: string;
      ncm?: string;
      cfopInterno?: string;
      origem?: number;
    }[];
  }) {
    const response = await this.client.post('/fiscal/invoices', data);
    return response.data;
  }

  async cancelFiscalInvoice(id: string, reason: string) {
    const response = await this.client.post(`/fiscal/invoices/${id}/cancel`, { reason });
    return response.data;
  }

  async retryFiscalInvoice(id: string) {
    const response = await this.client.post(`/fiscal/invoices/${id}/retry`);
    return response.data;
  }

  async getFiscalProposalPreview(proposalId: string) {
    const response = await this.client.get(`/fiscal/proposal/${proposalId}/preview`);
    return response.data;
  }

  async syncFiscalCompany() {
    const response = await this.client.post('/fiscal/config/sync-company');
    return response.data;
  }

  async syncFiscalServices() {
    const response = await this.client.post('/fiscal/config/sync-services');
    return response.data;
  }

  async testFiscalConnection() {
    const response = await this.client.get('/fiscal/config/test-connection');
    return response.data;
  }

  async checkFiscalInvoiceStatus(id: string) {
    const response = await this.client.get(`/fiscal/invoices/${id}/status`);
    return response.data;
  }

  async downloadFiscalInvoiceXml(id: string) {
    const response = await this.client.get(`/fiscal/invoices/${id}/xml`, { responseType: 'blob' });
    return response.data;
  }

  async downloadFiscalInvoicePdf(id: string) {
    const response = await this.client.get(`/fiscal/invoices/${id}/pdf`, { responseType: 'blob' });
    return response.data;
  }

  // Ã¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢Â EMISSÃƒÆ’O PARCIAL / EDIÃƒâ€¡ÃƒÆ’O DE VALOR Ã¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢Â

  async updateFiscalInvoiceValue(id: string, newValue: number, reason: string) {
    const response = await this.client.put(`/fiscal/invoices/${id}/value`, { newValue, reason });
    return response.data;
  }

  async getFiscalInvoiceHistory(id: string) {
    const response = await this.client.get(`/fiscal/invoices/${id}/history`);
    return response.data;
  }

  async getFiscalProposalSummary(proposalId: string) {
    const response = await this.client.get(`/fiscal/proposal/${proposalId}/summary`);
    return response.data;
  }

  // Ã¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢Â
  // CATÃƒÂLOGO Ã¢â‚¬â€ Produto individual
  // Ã¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢Â

  async getCatalogItem(id: string) {
    const response = await this.client.get(`/catalog/items/${id}`);
    return response.data;
  }

  // Ã¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢Â
  // NCM Ã¢â‚¬â€ Busca
  // Ã¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢Â

  async searchNcm(query: string) {
    const response = await this.client.get(`/catalog/ncm/search?q=${encodeURIComponent(query)}`);
    return response.data;
  }

  async searchNcmPublic(query: string) {
    const response = await this.client.get(`/catalog/ncm/public?q=${encodeURIComponent(query)}`);
    return response.data;
  }

  async getCfopList(filters?: { type?: string; scope?: string; search?: string }) {
    const response = await this.client.get('/catalog/cfop', { params: filters });
    return response.data;
  }

  async getNaturezasOperacao() {
    const response = await this.client.get('/fiscal/naturezas');
    return response.data;
  }

  // Ã¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢Â
  // ESTOQUE
  // Ã¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢Â

  async getStockSummary() {
    const response = await this.client.get('/catalog/stock/summary');
    return response.data;
  }

  async createStockMovement(data: any) {
    const response = await this.client.post('/catalog/stock/movements', data);
    return response.data;
  }

  async getStockMovements(itemId: string) {
    const response = await this.client.get(`/catalog/items/${itemId}/stock-movements`);
    return response.data;
  }

  // Ã¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢Â
  // FORNECEDORES DO PRODUTO
  // Ã¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢Â

  async getProductSuppliers(itemId: string) {
    const response = await this.client.get(`/catalog/items/${itemId}/suppliers`);
    return response.data;
  }

  async linkProductSupplier(itemId: string, data: any) {
    const response = await this.client.post(`/catalog/items/${itemId}/suppliers`, data);
    return response.data;
  }

  async unlinkProductSupplier(itemId: string, supplierId: string) {
    const response = await this.client.delete(`/catalog/items/${itemId}/suppliers/${supplierId}`);
    return response.data;
  }

  // Ã¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢Â
  // REGRAS FISCAIS
  // Ã¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢Â

  async getFiscalRules() {
    const response = await this.client.get('/catalog/fiscal-rules');
    return response.data;
  }

  async createFiscalRule(data: any) {
    const response = await this.client.post('/catalog/fiscal-rules', data);
    return response.data;
  }

  async updateFiscalRule(id: string, data: any) {
    const response = await this.client.put(`/catalog/fiscal-rules/${id}`, data);
    return response.data;
  }

  async deleteFiscalRule(id: string) {
    const response = await this.client.delete(`/catalog/fiscal-rules/${id}`);
    return response.data;
  }

  // Ã¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢Â
  // CNPJ e CEP Ã¢â‚¬â€ Consulta pÃƒÂºblica
  // Ã¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢Â

  async lookupCnpj(cnpj: string) {
    const clean = cnpj.replace(/\D/g, '');
    const response = await this.client.get(`/catalog/cnpj/${clean}`);
    return response.data;
  }

  async lookupCep(cep: string) {
    const clean = cep.replace(/\D/g, '');
    const response = await this.client.get(`/catalog/cep/${clean}`);
    return response.data;
  }

  // Notifications
  async getNotifications() {
    const response = await this.client.get('/notifications');
    return response.data;
  }

  async getUnreadNotificationCount() {
    const response = await this.client.get('/notifications/unread-count');
    return response.data;
  }

  async markNotificationRead(id: string) {
    const response = await this.client.put(`/notifications/${id}/read`);
    return response.data;
  }

  async markAllNotificationsRead() {
    const response = await this.client.put('/notifications/read-all');
    return response.data;
  }

  // Daily Logs (DiÃƒÂ¡rio de Obra)
  async getDailyLogs(workId?: string) {
    const params = workId ? { workId } : {};
    const response = await this.client.get('/daily-logs', { params });
    // Handle both paginated { data, total } and legacy array responses
    const result = response.data;
    return Array.isArray(result) ? result : (result?.data ?? []);
  }

  async getDailyLog(id: string) {
    const response = await this.client.get(`/daily-logs/${id}`);
    return response.data;
  }

  async createDailyLog(data: any) {
    const response = await this.client.post('/daily-logs', data);
    return response.data;
  }

  async updateDailyLog(id: string, data: any) {
    const response = await this.client.put(`/daily-logs/${id}`, data);
    return response.data;
  }

  async signDailyLog(id: string, signedBy: string) {
    const response = await this.client.post(`/daily-logs/${id}/sign`, { signedBy });
    return response.data;
  }

  async getDailyLogStats(workId: string) {
    const response = await this.client.get(`/daily-logs/stats/${workId}`);
    return response.data;
  }

  // Daily Log Requests (SolicitaÃƒÂ§ÃƒÂµes)
  async getDailyLogRequests(workId?: string, status?: string) {
    const params: any = {};
    if (workId) params.workId = workId;
    if (status) params.status = status;
    const response = await this.client.get('/daily-logs/requests/all', { params });
    return response.data;
  }

  async getDailyLogRequest(id: string) {
    const response = await this.client.get(`/daily-logs/requests/${id}`);
    return response.data;
  }

  async createDailyLogRequest(data: any) {
    const response = await this.client.post('/daily-logs/requests', data);
    return response.data;
  }

  async updateDailyLogRequest(id: string, data: any) {
    const response = await this.client.patch(`/daily-logs/requests/${id}`, data);
    return response.data;
  }

  async deleteDailyLogRequest(id: string) {
    const response = await this.client.delete(`/daily-logs/requests/${id}`);
    return response.data;
  }

  async addDailyLogResponse(requestId: string, data: any) {
    const response = await this.client.post(`/daily-logs/requests/${requestId}/responses`, data);
    return response.data;
  }

  async getDailyLogRequestStats(workId?: string) {
    const params: any = {};
    if (workId) params.workId = workId;
    const response = await this.client.get('/daily-logs/requests/stats', { params });
    return response.data;
  }

  // Inventory (Estoque)
  async getInventoryItems(category?: string) {
    const params = category ? { category } : {};
    const response = await this.client.get('/inventory/items', { params });
    return response.data;
  }

  async getInventoryItem(id: string) {
    const response = await this.client.get(`/inventory/items/${id}`);
    return response.data;
  }

  async createInventoryItem(data: any) {
    const response = await this.client.post('/inventory/items', data);
    return response.data;
  }

  async updateInventoryItem(id: string, data: any) {
    const response = await this.client.put(`/inventory/items/${id}`, data);
    return response.data;
  }

  async deleteInventoryItem(id: string) {
    const response = await this.client.delete(`/inventory/items/${id}`);
    return response.data;
  }

  async getLowStockItems() {
    const response = await this.client.get('/inventory/items/low-stock');
    return response.data;
  }

  async getInventoryMovements(filters?: { itemId?: string; workId?: string; type?: string }) {
    const response = await this.client.get('/inventory/movements', { params: filters });
    return response.data;
  }

  async createInventoryMovement(data: any) {
    const response = await this.client.post('/inventory/movements', data);
    return response.data;
  }

  async getInventorySummary() {
    const response = await this.client.get('/inventory/summary');
    return response.data;
  }

  // Service Orders (Ordens de ServiÃƒÂ§o)
  async getServiceOrders(filters?: { status?: string; workId?: string; assignedToId?: string }) {
    const response = await this.client.get('/service-orders', { params: filters });
    return response.data;
  }

  async getServiceOrder(id: string) {
    const response = await this.client.get(`/service-orders/${id}`);
    return response.data;
  }

  async createServiceOrder(data: any) {
    const response = await this.client.post('/service-orders', data);
    return response.data;
  }

  async updateServiceOrder(id: string, data: any) {
    const response = await this.client.put(`/service-orders/${id}`, data);
    return response.data;
  }

  async deleteServiceOrder(id: string) {
    const response = await this.client.delete(`/service-orders/${id}`);
    return response.data;
  }

  async signServiceOrder(id: string, data: { signature: string; name: string }) {
    const response = await this.client.post(`/service-orders/${id}/sign`, data);
    return response.data;
  }

  async getServiceOrderStats() {
    const response = await this.client.get('/service-orders/stats');
    return response.data;
  }

  // Packages (Pacotes de ServiÃƒÂ§o)
  async getPackages() {
    const response = await this.client.get('/packages');
    return response.data;
  }

  async getPackage(id: string) {
    const response = await this.client.get(`/packages/${id}`);
    return response.data;
  }

  async createPackage(packageData: any) {
    const response = await this.client.post('/packages', packageData);
    return response.data;
  }

  async updatePackage(id: string, packageData: any) {
    const response = await this.client.put(`/packages/${id}`, packageData);
    return response.data;
  }

  async deletePackage(id: string) {
    const response = await this.client.delete(`/packages/${id}`);
    return response.data;
  }

  // Contracts (Contratos)
  async getContracts(filters?: { status?: string; workId?: string; clientId?: string }) {
    const response = await this.client.get('/contracts', { params: filters });
    return response.data;
  }

  async getContract(id: string) {
    const response = await this.client.get(`/contracts/${id}`);
    return response.data;
  }

  async createContract(data: any) {
    const response = await this.client.post('/contracts', data);
    return response.data;
  }

  async updateContract(id: string, data: any) {
    const response = await this.client.put(`/contracts/${id}`, data);
    return response.data;
  }

  async deleteContract(id: string) {
    const response = await this.client.delete(`/contracts/${id}`);
    return response.data;
  }

  async createContractAddendum(contractId: string, data: any) {
    const response = await this.client.post(`/contracts/${contractId}/addendums`, data);
    return response.data;
  }

  async deleteContractAddendum(addendumId: string) {
    const response = await this.client.delete(`/contracts/addendums/${addendumId}`);
    return response.data;
  }

  async getContractStats() {
    const response = await this.client.get('/contracts/stats');
    return response.data;
  }

  // Contract Signing (Assinatura Digital de Contratos)
  async generateContractSignatureLink(id: string) {
    const response = await this.client.post(`/contracts/${id}/generate-signature-link`);
    return response.data;
  }

  async getContractSignatureStatus(id: string) {
    const response = await this.client.get(`/contracts/${id}/signature-status`);
    return response.data;
  }

  async getContractByToken(token: string) {
    const response = await this.client.get(`/contracts/sign/${token}`);
    return response.data;
  }

  async signContractByToken(token: string, data: { name: string; document: string; signatureImage?: string }) {
    const response = await this.client.post(`/contracts/sign/${token}/confirm`, data);
    return response.data;
  }

  // Contract AI Suggestions
  async suggestContractClauses(data: { contractType: string; scope?: string; value?: number; proposalId?: string; fields?: string[] }) {
    const response = await this.client.post('/ai/suggest-clauses', data);
    return response.data;
  }

  async attachProposalToContract(contractId: string) {
    const response = await this.client.post(`/contracts/${contractId}/attach-proposal`);
    return response.data;
  }

  // Contract Templates
  async getContractTemplates() {
    const response = await this.client.get('/contracts/templates');
    return response.data;
  }

  async createContractTemplate(data: any) {
    const response = await this.client.post('/contracts/templates', data);
    return response.data;
  }

  async updateContractTemplate(id: string, data: any) {
    const response = await this.client.put(`/contracts/templates/${id}`, data);
    return response.data;
  }

  async deleteContractTemplate(id: string) {
    const response = await this.client.delete(`/contracts/templates/${id}`);
    return response.data;
  }

  // Ã¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢Â
  // Solar Projects (Energia Solar Fotovoltaica)
  // Ã¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢Â

  async getSolarProjects() {
    const response = await this.client.get('/solar-projects');
    return response.data;
  }

  async getSolarProject(id: string) {
    const response = await this.client.get(`/solar-projects/${id}`);
    return response.data;
  }

  async createSolarProject(data: any) {
    const response = await this.client.post('/solar-projects', data);
    return response.data;
  }

  async updateSolarProject(id: string, data: any) {
    const response = await this.client.put(`/solar-projects/${id}`, data);
    return response.data;
  }

  async deleteSolarProject(id: string) {
    const response = await this.client.delete(`/solar-projects/${id}`);
    return response.data;
  }

  async dimensionSolarProject(id: string) {
    const response = await this.client.post(`/solar-projects/${id}/dimension`);
    return response.data;
  }

  async calculateSolarFinancials(id: string) {
    const response = await this.client.post(`/solar-projects/${id}/calculate-financials`);
    return response.data;
  }

  async generateSolarProposal(id: string) {
    const response = await this.client.post(`/solar-projects/${id}/generate-proposal`);
    return response.data;
  }

  async getSolarProjectByProposal(proposalId: string) {
    const response = await this.client.get(`/solar-projects/by-proposal/${proposalId}`);
    return response.data;
  }

  async getSolarHspTable() {
    const response = await this.client.get('/solar-projects/hsp-table');
    return response.data;
  }

  async searchSolarEquipment(q?: string) {
    const response = await this.client.get('/solar-projects/catalog-equipment', { params: { q } });
    return response.data;
  }

  // Ã¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢Â COMPANIES Ã¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢Â

  async getCompanies() {
    const response = await this.client.get('/companies');
    return response.data;
  }

  async getCompany(id: string) {
    const response = await this.client.get(`/companies/${id}`);
    return response.data;
  }

  async getPrimaryCompany() {
    const response = await this.client.get('/companies/primary');
    return response.data;
  }

  async createCompany(data: any) {
    const response = await this.client.post('/companies', data);
    return response.data;
  }

  async updateCompany(id: string, data: any) {
    const response = await this.client.patch(`/companies/${id}`, data);
    return response.data;
  }

  async deleteCompany(id: string) {
    const response = await this.client.delete(`/companies/${id}`);
    return response.data;
  }

  async uploadCompanyLogo(id: string, file: File) {
    const formData = new FormData();
    formData.append('file', file);
    const response = await this.client.post(`/companies/${id}/logo`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return response.data;
  }

  // Structure Templates
  async getStructureTemplates(filters?: { concessionaria?: string; tensionLevel?: string; category?: string; search?: string }) {
    const response = await this.client.get('/structure-templates', { params: filters });
    return response.data;
  }

  async getStructureTemplate(id: string) {
    const response = await this.client.get(`/structure-templates/${id}`);
    return response.data;
  }

  async getStructureTemplateSummary(id: string) {
    const response = await this.client.get(`/structure-templates/${id}/summary`);
    return response.data;
  }

  async getStructureTemplateForProposal(id: string) {
    const response = await this.client.get(`/structure-templates/${id}/for-proposal`);
    return response.data;
  }

  async createStructureTemplate(data: any) {
    const response = await this.client.post('/structure-templates', data);
    return response.data;
  }

  async updateStructureTemplate(id: string, data: any) {
    const response = await this.client.put(`/structure-templates/${id}`, data);
    return response.data;
  }

  async deleteStructureTemplate(id: string) {
    const response = await this.client.delete(`/structure-templates/${id}`);
    return response.data;
  }

  async addStructureTemplateItem(templateId: string, data: any) {
    const response = await this.client.post(`/structure-templates/${templateId}/items`, data);
    return response.data;
  }

  async updateStructureTemplateItem(itemId: string, data: any) {
    const response = await this.client.put(`/structure-templates/items/${itemId}`, data);
    return response.data;
  }

  async deleteStructureTemplateItem(itemId: string) {
    const response = await this.client.delete(`/structure-templates/items/${itemId}`);
    return response.data;
  }

  // Markup
  async getMarkupConfigs(scope?: string) {
    const params = scope ? { scope } : {};
    const response = await this.client.get('/markup', { params });
    return response.data;
  }

  async getMarkupConfig(id: string) {
    const response = await this.client.get(`/markup/${id}`);
    return response.data;
  }

  async resolveMarkup(criteria: { categoryId?: string; activityType?: string; supplierType?: string; clientType?: string }) {
    const response = await this.client.get('/markup/resolve', { params: criteria });
    return response.data;
  }

  async createMarkupConfig(data: any) {
    const response = await this.client.post('/markup', data);
    return response.data;
  }

  async updateMarkupConfig(id: string, data: any) {
    const response = await this.client.put(`/markup/${id}`, data);
    return response.data;
  }

  async deleteMarkupConfig(id: string) {
    const response = await this.client.delete(`/markup/${id}`);
    return response.data;
  }

  // AI
  async aiChat(message: string, history: { role: string; content: string }[] = []) {
    const response = await this.client.post('/ai/chat', { message, history });
    return response.data;
  }

  async aiAnalyzeMaterials(text: string) {
    const response = await this.client.post('/ai/analyze-materials', { text });
    return response.data;
  }

  async getAiConfigs() {
    const response = await this.client.get('/ai/config');
    return response.data;
  }

  async setAiConfig(key: string, value: string, isSecret = false) {
    const response = await this.client.put('/ai/config', { key, value, isSecret });
    return response.data;
  }

  // Ã¢â€â‚¬Ã¢â€â‚¬ AI Action Tokens Ã¢â€â‚¬Ã¢â€â‚¬
  async getAiActionTokens() {
    const response = await this.client.get('/ai/action-tokens');
    return response.data;
  }

  async createAiActionToken(data: { targetUserId?: string; durationMinutes: number; description?: string }) {
    const response = await this.client.post('/ai/action-tokens', data);
    return response.data;
  }

  async revokeAiActionToken(id: string) {
    const response = await this.client.delete(`/ai/action-tokens/${id}`);
    return response.data;
  }

  // Ã¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢Â
  // COMPANY DOCUMENTS
  // Ã¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢Â

  async getCompanyDocuments(companyId: string) {
    const response = await this.client.get(`/companies/${companyId}/documents`);
    return response.data;
  }

  async createCompanyDocument(companyId: string, data: any) {
    const response = await this.client.post(`/companies/${companyId}/documents`, data);
    return response.data;
  }

  async updateCompanyDocument(docId: string, data: any) {
    const response = await this.client.patch(`/companies/documents/${docId}`, data);
    return response.data;
  }

  async deleteCompanyDocument(docId: string) {
    const response = await this.client.delete(`/companies/documents/${docId}`);
    return response.data;
  }

  // Ã¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢Â
  // SAFETY PROGRAMS
  // Ã¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢Â

  async getSafetyPrograms() {
    const response = await this.client.get('/compliance/safety-programs');
    return response.data;
  }

  async getSafetyProgram(id: string) {
    const response = await this.client.get(`/compliance/safety-programs/${id}`);
    return response.data;
  }

  async createSafetyProgram(data: any) {
    const response = await this.client.post('/compliance/safety-programs', data);
    return response.data;
  }

  async updateSafetyProgram(id: string, data: any) {
    const response = await this.client.put(`/compliance/safety-programs/${id}`, data);
    return response.data;
  }

  async deleteSafetyProgram(id: string) {
    const response = await this.client.delete(`/compliance/safety-programs/${id}`);
    return response.data;
  }

  async uploadSafetyProgramFile(id: string, file: File) {
    const formData = new FormData();
    formData.append('file', file);
    const response = await this.client.post(`/compliance/safety-programs/${id}/upload`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return response.data;
  }

  getSafetyProgramFileUrl(id: string) {
    return `${this.client.defaults.baseURL}/compliance/safety-programs/${id}/download`;
  }

  // Ã¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢Â
  // RISK GROUPS Ã¢â‚¬â€ GHE
  // Ã¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢Â

  async getRiskGroups(programId?: string) {
    const params = programId ? `?programId=${programId}` : '';
    const response = await this.client.get(`/compliance/risk-groups${params}`);
    return response.data;
  }

  async getRiskGroup(id: string) {
    const response = await this.client.get(`/compliance/risk-groups/${id}`);
    return response.data;
  }

  async createRiskGroup(data: any) {
    const response = await this.client.post('/compliance/risk-groups', data);
    return response.data;
  }

  async updateRiskGroup(id: string, data: any) {
    const response = await this.client.put(`/compliance/risk-groups/${id}`, data);
    return response.data;
  }

  async deleteRiskGroup(id: string) {
    const response = await this.client.delete(`/compliance/risk-groups/${id}`);
    return response.data;
  }

  async addExamToRiskGroup(riskGroupId: string, data: any) {
    const response = await this.client.post(`/compliance/risk-groups/${riskGroupId}/exams`, data);
    return response.data;
  }

  async updateRiskGroupExam(id: string, data: any) {
    const response = await this.client.put(`/compliance/risk-group-exams/${id}`, data);
    return response.data;
  }

  async removeExamFromRiskGroup(id: string) {
    const response = await this.client.delete(`/compliance/risk-group-exams/${id}`);
    return response.data;
  }

  // Ã¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢Â
  // OCCUPATIONAL EXAMS
  // Ã¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢Â

  async getOccupationalExams() {
    const response = await this.client.get('/compliance/occupational-exams');
    return response.data;
  }

  async createOccupationalExam(data: any) {
    const response = await this.client.post('/compliance/occupational-exams', data);
    return response.data;
  }

  async updateOccupationalExam(id: string, data: any) {
    const response = await this.client.put(`/compliance/occupational-exams/${id}`, data);
    return response.data;
  }

  async deleteOccupationalExam(id: string) {
    const response = await this.client.delete(`/compliance/occupational-exams/${id}`);
    return response.data;
  }

  async seedOccupationalExams() {
    const response = await this.client.post('/compliance/occupational-exams/seed');
    return response.data;
  }

  // Ã¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢Â
  // EXAM REFERRALS
  // Ã¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢Â

  async getExamReferrals() {
    const response = await this.client.get('/compliance/exam-referrals');
    return response.data;
  }

  async getExamReferral(id: string) {
    const response = await this.client.get(`/compliance/exam-referrals/${id}`);
    return response.data;
  }

  async createExamReferral(data: any) {
    const response = await this.client.post('/compliance/exam-referrals', data);
    return response.data;
  }

  async updateExamReferral(id: string, data: any) {
    const response = await this.client.put(`/compliance/exam-referrals/${id}`, data);
    return response.data;
  }

  async updateExamReferralItems(id: string, items: any[]) {
    const response = await this.client.put(`/compliance/exam-referrals/${id}/items`, { items });
    return response.data;
  }

  async deleteExamReferral(id: string) {
    const response = await this.client.delete(`/compliance/exam-referrals/${id}`);
    return response.data;
  }

  async getClinicSuppliers() {
    const response = await this.client.get('/compliance/clinic-suppliers');
    return response.data;
  }

  // Ã¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢Â O&M (OperaÃƒÂ§ÃƒÂ£o e ManutenÃƒÂ§ÃƒÂ£o Solar) Ã¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢Â
  async getOemDashboard() { return (await this.client.get('/oem/dashboard')).data; }

  // Usinas
  async getOemUsinas(clienteId?: string) { return (await this.client.get('/oem/usinas', { params: { clienteId } })).data; }
  async getOemUsina(id: string) { return (await this.client.get(`/oem/usinas/${id}`)).data; }
  async createOemUsina(data: any) { return (await this.client.post('/oem/usinas', data)).data; }
  async updateOemUsina(id: string, data: any) { return (await this.client.put(`/oem/usinas/${id}`, data)).data; }
  async deleteOemUsina(id: string) { return (await this.client.delete(`/oem/usinas/${id}`)).data; }
  async importOemUsinaFromSolar(projectId: string) { return (await this.client.post(`/oem/usinas/import-from-solar/${projectId}`)).data; }

  // Planos
  async getOemPlanos() { return (await this.client.get('/oem/planos')).data; }
  async getOemPlano(id: string) { return (await this.client.get(`/oem/planos/${id}`)).data; }
  async createOemPlano(data: any) { return (await this.client.post('/oem/planos', data)).data; }
  async updateOemPlano(id: string, data: any) { return (await this.client.put(`/oem/planos/${id}`, data)).data; }
  async deleteOemPlano(id: string) { return (await this.client.delete(`/oem/planos/${id}`)).data; }

  // Contratos
  async getOemContratos(status?: string) { return (await this.client.get('/oem/contratos', { params: { status } })).data; }
  async getOemContrato(id: string) { return (await this.client.get(`/oem/contratos/${id}`)).data; }
  async createOemContrato(data: any) { return (await this.client.post('/oem/contratos', data)).data; }
  async updateOemContrato(id: string, data: any) { return (await this.client.put(`/oem/contratos/${id}`, data)).data; }
  async deleteOemContrato(id: string) { return (await this.client.delete(`/oem/contratos/${id}`)).data; }
  async calculateOemPrice(usinaId: string, planoId: string) { return (await this.client.post('/oem/contratos/calculate-price', { usinaId, planoId })).data; }
  async gerarPropostaContrato(id: string) { return (await this.client.post(`/oem/contratos/${id}/gerar-proposta`)).data; }

  // ServiÃƒÂ§os (Preventiva / Preditiva / Corretiva)
  async getOemServicos(filters?: { tipo?: string; status?: string; usinaId?: string; clienteId?: string }) { return (await this.client.get('/oem/servicos', { params: filters })).data; }
  async getOemServico(id: string) { return (await this.client.get(`/oem/servicos/${id}`)).data; }
  async createOemServico(data: any) { return (await this.client.post('/oem/servicos', data)).data; }
  async updateOemServico(id: string, data: any) { return (await this.client.put(`/oem/servicos/${id}`, data)).data; }
  async deleteOemServico(id: string) { return (await this.client.delete(`/oem/servicos/${id}`)).data; }
  async concluirOemServico(id: string, data: any) { return (await this.client.post(`/oem/servicos/${id}/concluir`, data)).data; }
  async gerarPropostaServico(id: string) { return (await this.client.post(`/oem/servicos/${id}/gerar-proposta`)).data; }
  async getOemChecklist(tipo: string) { return (await this.client.get(`/oem/servicos/checklist/${tipo}`)).data; }
  async findOemServicoByProposal(proposalId: string) { return (await this.client.get(`/oem/servico-by-proposal/${proposalId}`)).data; }

  // Ã¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢Â SOLAR REPORTS Ã¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢Â
  async getSolarReports(filters?: { usinaId?: string; clienteId?: string; status?: string }) { return (await this.client.get('/solar-reports', { params: filters })).data; }
  async getSolarReport(id: string) { return (await this.client.get(`/solar-reports/${id}`)).data; }
  async createSolarReport(data: any) { return (await this.client.post('/solar-reports', data)).data; }
  async updateSolarReport(id: string, data: any) { return (await this.client.put(`/solar-reports/${id}`, data)).data; }
  async deleteSolarReport(id: string) { return (await this.client.delete(`/solar-reports/${id}`)).data; }
  async calculateSolarReport(id: string) { return (await this.client.post(`/solar-reports/${id}/calculate`)).data; }
  async publishSolarReport(id: string) { return (await this.client.post(`/solar-reports/${id}/publish`)).data; }
  async getSolarReportHistory(usinaId: string, limit = 12) { return (await this.client.get(`/solar-reports/usina/${usinaId}/history`, { params: { limit } })).data; }
  async parseSolarReportGeneration(id: string, file: File) {
    const fd = new FormData();
    fd.append('file', file);
    return (await this.client.post(`/solar-reports/${id}/parse-generation`, fd, { headers: { 'Content-Type': 'multipart/form-data' } })).data;
  }
  async parseSolarReportBill(id: string, file: File) {
    const fd = new FormData();
    fd.append('file', file);
    return (await this.client.post(`/solar-reports/${id}/parse-bill`, fd, { headers: { 'Content-Type': 'multipart/form-data' } })).data;
  }

  // Ã¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢Â SIGNATURES (Biblioteca centralizada) Ã¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢Â

  async getSignatureSlots(scope?: string) {
    const params = scope ? { scope } : {};
    return (await this.client.get('/signatures', { params })).data;
  }

  async getSignatureSlot(id: string) {
    return (await this.client.get(`/signatures/${id}`)).data;
  }

  async createSignatureSlot(data: any) {
    return (await this.client.post('/signatures', data)).data;
  }

  async updateSignatureSlot(id: string, data: any) {
    return (await this.client.put(`/signatures/${id}`, data)).data;
  }

  async deleteSignatureSlot(id: string) {
    return (await this.client.delete(`/signatures/${id}`)).data;
  }

  async uploadSignatureImage(id: string, file: File) {
    const fd = new FormData();
    fd.append('file', file);
    return (await this.client.post(`/signatures/${id}/upload`, fd, { headers: { 'Content-Type': 'multipart/form-data' } })).data;
  }

  async getDocumentSignatures(documentType: string, documentId: string) {
    return (await this.client.get(`/signatures/document/${documentType}/${documentId}`)).data;
  }

  async setDocumentSignature(data: { documentType: string; documentId: string; slotPosition: string; signatureSlotId: string; overrideSignerName?: string; overrideSignerRole?: string }) {
    return (await this.client.post('/signatures/document/bind', data)).data;
  }

  async removeDocumentSignature(id: string) {
    return (await this.client.delete(`/signatures/document/${id}`)).data;
  }

  async resolveSignatures(documentType: string, documentId: string, slots?: string[]) {
    const params = slots ? { slots: slots.join(',') } : {};
    return (await this.client.get(`/signatures/resolve/${documentType}/${documentId}`, { params })).data;
  }

  // Ã¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢Â Simulation Sessions Ã¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢Â
  async getSimulationSessions(status?: string) {
    const params = status ? { status } : {};
    const response = await this.client.get('/simulations', { params });
    return response.data;
  }

  async getSimulationSession(id: string) {
    const response = await this.client.get(`/simulations/${id}`);
    return response.data;
  }

  async getSimulationsByProposal(proposalId: string) {
    const response = await this.client.get(`/simulations/by-proposal/${proposalId}`);
    return response.data;
  }

  async createSimulationSession(data: any) {
    const response = await this.client.post('/simulations', data);
    return response.data;
  }

  async updateSimulationSession(id: string, data: any) {
    const response = await this.client.put(`/simulations/${id}`, data);
    return response.data;
  }

  async linkSimulationToProposal(sessionId: string, proposalId: string) {
    const response = await this.client.post(`/simulations/${sessionId}/link/${proposalId}`);
    return response.data;
  }

  async deleteSimulationSession(id: string) {
    const response = await this.client.delete(`/simulations/${id}`);
    return response.data;
  }

  async getMySimulations(status?: string) {
    const params = status ? { status } : {};
    const response = await this.client.get('/simulations/my', { params });
    return response.data;
  }

  async updateSimulationSelection(id: string, data: { selectedConditionId: string; selectedTotal?: number; selectedMargin?: number }) {
    const response = await this.client.put(`/simulations/${id}/selection`, data);
    return response.data;
  }

  async archiveSimulationSession(id: string) {
    const response = await this.client.post(`/simulations/${id}/archive`);
    return response.data;
  }

  // Ã¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢Â Simulation Exceptions Ã¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢Â
  async getSimulationExceptions(filters?: { status?: string; sessionId?: string }) {
    const params: any = {};
    if (filters?.status) params.status = filters.status;
    if (filters?.sessionId) params.sessionId = filters.sessionId;
    const response = await this.client.get('/simulation-exceptions', { params });
    return response.data;
  }

  async getPendingExceptions() {
    const response = await this.client.get('/simulation-exceptions/pending');
    return response.data;
  }

  async getExceptionsBySession(sessionId: string) {
    const response = await this.client.get(`/simulation-exceptions/by-session/${sessionId}`);
    return response.data;
  }

  async getSimulationException(id: string) {
    const response = await this.client.get(`/simulation-exceptions/${id}`);
    return response.data;
  }

  async getExceptionAuditTrail(id: string) {
    const response = await this.client.get(`/simulation-exceptions/${id}/audit`);
    return response.data;
  }

  async requestSimulationException(data: any) {
    const response = await this.client.post('/simulation-exceptions', data);
    return response.data;
  }

  async approveSimulationException(id: string, data?: { approvalNote?: string }) {
    const response = await this.client.post(`/simulation-exceptions/${id}/approve`, data || {});
    return response.data;
  }

  async rejectSimulationException(id: string, data?: { approvalNote?: string }) {
    const response = await this.client.post(`/simulation-exceptions/${id}/reject`, data || {});
    return response.data;
  }

  // Ã¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢Â SOLAR PLANS (Plano de Acesso Solar) Ã¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢Â

  async getSolarPlans() { return (await this.client.get('/solar-plans')).data; }
  async getSolarPlan(id: string) { return (await this.client.get(`/solar-plans/${id}`)).data; }
  async createSolarPlan(data: any) { return (await this.client.post('/solar-plans', data)).data; }
  async updateSolarPlan(id: string, data: any) { return (await this.client.put(`/solar-plans/${id}`, data)).data; }
  async deleteSolarPlan(id: string) { return (await this.client.delete(`/solar-plans/${id}`)).data; }

  async getSolarPlanDashboard() { return (await this.client.get('/solar-plans/dashboard')).data; }
  async simulateSolarPlan(data: any) { return (await this.client.post('/solar-plans/simulate', data)).data; }

  // Subscriptions (AdesÃƒÂµes)
  async getSolarPlanSubscriptions(status?: string) { return (await this.client.get('/solar-plans/subscriptions/all', { params: { status } })).data; }
  async getSolarPlanSubscription(id: string) { return (await this.client.get(`/solar-plans/subscriptions/${id}`)).data; }
  async createSolarPlanSubscription(data: any) { return (await this.client.post('/solar-plans/subscriptions', data)).data; }
  async updateSolarPlanSubscription(id: string, data: any) { return (await this.client.put(`/solar-plans/subscriptions/${id}`, data)).data; }
  async cancelSolarPlanSubscription(id: string, reason: string) { return (await this.client.post(`/solar-plans/subscriptions/${id}/cancel`, { reason })).data; }
  async startSolarPlanInstallation(id: string) { return (await this.client.post(`/solar-plans/subscriptions/${id}/start-installation`)).data; }
  async completeSolarPlanInstallation(id: string) { return (await this.client.post(`/solar-plans/subscriptions/${id}/complete-installation`)).data; }

  // Installments (Parcelas)
  async getSolarPlanInstallments(subscriptionId: string) { return (await this.client.get(`/solar-plans/subscriptions/${subscriptionId}/installments`)).data; }
  async paySolarPlanInstallment(id: string, data: any) { return (await this.client.post(`/solar-plans/installments/${id}/pay`, data)).data; }
  async updateSolarPlanInstallment(id: string, data: any) { return (await this.client.put(`/solar-plans/installments/${id}`, data)).data; }

  // Client Portal
  async getClientSolarPlanSubscriptions(clientId: string) { return (await this.client.get(`/solar-plans/client/${clientId}`)).data; }

  // Ã¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢Â EQUIPMENT / LOCAÃƒâ€¡ÃƒÆ’O Ã¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢Â
  // Custom Options (Dynamic selects)
  async getEquipmentOptions(group?: string) { return (await this.client.get('/equipment/options', { params: { group } })).data; }
  async createEquipmentOption(data: { group: string; label: string }) { return (await this.client.post('/equipment/options', data)).data; }
  async deleteEquipmentOption(id: string) { return (await this.client.delete(`/equipment/options/${id}`)).data; }

  async getEquipment() { return (await this.client.get('/equipment')).data; }
  async getEquipmentById(id: string) { return (await this.client.get(`/equipment/${id}`)).data; }
  async createEquipment(data: any) { return (await this.client.post('/equipment', data)).data; }
  async updateEquipment(id: string, data: any) { return (await this.client.put(`/equipment/${id}`, data)).data; }
  async deleteEquipment(id: string) { return (await this.client.delete(`/equipment/${id}`)).data; }
  async getEquipmentStats() { return (await this.client.get('/equipment/stats')).data; }

  // Rentals
  async getEquipmentRentals() { return (await this.client.get('/equipment/rentals/all')).data; }
  async getEquipmentRentalById(id: string) { return (await this.client.get(`/equipment/rentals/${id}`)).data; }
  async createEquipmentRental(data: any) { return (await this.client.post('/equipment/rentals', data)).data; }
  async updateEquipmentRental(id: string, data: any) { return (await this.client.put(`/equipment/rentals/${id}`, data)).data; }
  async updateEquipmentRentalStatus(id: string, status: string) { return (await this.client.patch(`/equipment/rentals/${id}/status`, { status })).data; }
  async deleteEquipmentRental(id: string) { return (await this.client.delete(`/equipment/rentals/${id}`)).data; }
  async generateRentalProposal(rentalId: string) { return (await this.client.post(`/equipment/rentals/${rentalId}/generate-proposal`)).data; }

  // Maintenance
  async getEquipmentMaintenance(equipmentId?: string) { return (await this.client.get('/equipment/maintenance/all', { params: { equipmentId } })).data; }
  async createEquipmentMaintenance(data: any) { return (await this.client.post('/equipment/maintenance', data)).data; }
  async updateEquipmentMaintenance(id: string, data: any) { return (await this.client.put(`/equipment/maintenance/${id}`, data)).data; }
  async deleteEquipmentMaintenance(id: string) { return (await this.client.delete(`/equipment/maintenance/${id}`)).data; }

  // Daily Logs
  async getEquipmentDailyLogs(rentalId?: string) { return (await this.client.get('/equipment/daily-logs/all', { params: { rentalId } })).data; }
  async createEquipmentDailyLog(data: any) { return (await this.client.post('/equipment/daily-logs', data)).data; }
  async updateEquipmentDailyLog(id: string, data: any) { return (await this.client.put(`/equipment/daily-logs/${id}`, data)).data; }
  async deleteEquipmentDailyLog(id: string) { return (await this.client.delete(`/equipment/daily-logs/${id}`)).data; }
  async billEquipmentDailyLogs(rentalId: string) { return (await this.client.post(`/equipment/daily-logs/bill/${rentalId}`)).data; }
  async getMeasurementReport(rentalId: string, startDate?: string, endDate?: string) { return (await this.client.get(`/equipment/rentals/${rentalId}/measurement-report`, { params: { startDate, endDate } })).data; }

  // Services (Pontuais)
  async getEquipmentServices() { return (await this.client.get('/equipment/services/all')).data; }
  async getEquipmentServiceById(id: string) { return (await this.client.get(`/equipment/services/${id}`)).data; }
  async createEquipmentService(data: any) { return (await this.client.post('/equipment/services', data)).data; }
  async updateEquipmentService(id: string, data: any) { return (await this.client.put(`/equipment/services/${id}`, data)).data; }
  async deleteEquipmentService(id: string) { return (await this.client.delete(`/equipment/services/${id}`)).data; }
  async billEquipmentService(id: string) { return (await this.client.post(`/equipment/services/${id}/bill`)).data; }

  // Checklists (Vistorias)
  async getEquipmentChecklists(rentalId?: string) { return (await this.client.get('/equipment/checklists/all', { params: { rentalId } })).data; }
  async createEquipmentChecklist(data: any) { return (await this.client.post('/equipment/checklists', data)).data; }
  async updateEquipmentChecklist(id: string, data: any) { return (await this.client.put(`/equipment/checklists/${id}`, data)).data; }

  // Documents
  async getEquipmentDocuments(equipmentId?: string) { return (await this.client.get('/equipment/documents/all', { params: { equipmentId } })).data; }
  async createEquipmentDocument(data: any) { return (await this.client.post('/equipment/documents', data)).data; }
  async updateEquipmentDocument(id: string, data: any) { return (await this.client.put(`/equipment/documents/${id}`, data)).data; }
  async deleteEquipmentDocument(id: string) { return (await this.client.delete(`/equipment/documents/${id}`)).data; }

  // Lifting Plans
  async getEquipmentLiftingPlans(equipmentId?: string) { return (await this.client.get('/equipment/lifting-plans/all', { params: { equipmentId } })).data; }
  async getEquipmentLiftingPlanById(id: string) { return (await this.client.get(`/equipment/lifting-plans/${id}`)).data; }
  async createEquipmentLiftingPlan(data: any) { return (await this.client.post('/equipment/lifting-plans', data)).data; }
  async updateEquipmentLiftingPlan(id: string, data: any) { return (await this.client.put(`/equipment/lifting-plans/${id}`, data)).data; }
  async deleteEquipmentLiftingPlan(id: string) { return (await this.client.delete(`/equipment/lifting-plans/${id}`)).data; }

  // Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬ Fluxo de Caixa / Despesas Operacionais Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬
  async getEquipmentCashFlow(rentalId: string) { return (await this.client.get(`/equipment/rentals/${rentalId}/cash-flow`)).data; }
  async getEquipmentExpenses(rentalId: string, dailyLogId?: string) {
    const params = dailyLogId ? `?dailyLogId=${dailyLogId}` : '';
    return (await this.client.get(`/equipment/rentals/${rentalId}/expenses${params}`)).data;
  }
  async addEquipmentExpense(rentalId: string, data: any) { return (await this.client.post(`/equipment/rentals/${rentalId}/expenses`, data)).data; }
  async updateEquipmentExpense(id: string, data: any) { return (await this.client.put(`/equipment/expenses/${id}`, data)).data; }
  async markExpenseReimbursed(id: string) { return (await this.client.patch(`/equipment/expenses/${id}/reimbursed`, {})).data; }
  async deleteEquipmentExpense(id: string) { return (await this.client.delete(`/equipment/expenses/${id}`)).data; }

  // Boletins de MediÃƒÂ§ÃƒÂ£o
  async getEquipmentBoletins(rentalId: string) { return (await this.client.get(`/equipment/rentals/${rentalId}/boletins`)).data; }
  async getEquipmentBoletim(id: string) { return (await this.client.get(`/equipment/boletins/${id}`)).data; }
  async createEquipmentBoletim(data: { rentalId: string; dailyLogIds: string[] }) { return (await this.client.post('/equipment/boletins', data)).data; }
  async updateEquipmentBoletim(id: string, data: { dailyLogIds?: string[]; notes?: string; status?: string }) { return (await this.client.put(`/equipment/boletins/${id}`, data)).data; }
  async deleteEquipmentBoletim(id: string) { return (await this.client.delete(`/equipment/boletins/${id}`)).data; }

  // MediÃƒÂ§ÃƒÂ£o Coletiva
  async getCollectiveMeasurementPreview(startDate: string, endDate: string) { return (await this.client.get('/equipment/boletins/collective-preview', { params: { startDate, endDate } })).data; }
  async createCollectiveBoletins(items: Array<{ rentalId: string; dailyLogIds: string[]; notes?: string }>) { return (await this.client.post('/equipment/boletins/collective', { items })).data; }

  // HistÃƒÂ³rico de AlteraÃƒÂ§ÃƒÂµes de LocaÃƒÂ§ÃƒÂµes
  async getRentalChangeLogs(rentalId: string) { return (await this.client.get(`/equipment/rentals/${rentalId}/change-logs`)).data; }


  // Ã¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢Â
  // Canal de IndicaÃƒÂ§ÃƒÂµes Solar Ã¢â‚¬â€ Referrals
  // Ã¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢Â

  // Dashboard
  async getReferralsDashboard() { return (await this.client.get('/referrals/dashboard')).data; }

  // Consultores
  async getReferralConsultants(params?: { status?: string; search?: string }) {
    return (await this.client.get('/referrals/consultants', { params })).data;
  }
  async getReferralConsultant(id: string) { return (await this.client.get(`/referrals/consultants/${id}`)).data; }
  async createReferralConsultant(data: any) { return (await this.client.post('/referrals/consultants', data)).data; }
  async updateReferralConsultant(id: string, data: any) { return (await this.client.put(`/referrals/consultants/${id}`, data)).data; }
  async deleteReferralConsultant(id: string) { return (await this.client.delete(`/referrals/consultants/${id}`)).data; }

  // Leads
  async getReferralLeads(params?: { consultantId?: string; status?: string; search?: string; startDate?: string; endDate?: string }) {
    return (await this.client.get('/referrals/leads', { params })).data;
  }
  async getReferralLead(id: string) { return (await this.client.get(`/referrals/leads/${id}`)).data; }
  async createReferralLead(data: any) { return (await this.client.post('/referrals/leads', data)).data; }
  async updateReferralLead(id: string, data: any) { return (await this.client.put(`/referrals/leads/${id}`, data)).data; }
  async deleteReferralLead(id: string) { return (await this.client.delete(`/referrals/leads/${id}`)).data; }
  async linkReferralLeadToProposal(id: string, proposalId: string, proposalVisible = false) {
    return (await this.client.post(`/referrals/leads/${id}/link-proposal`, { proposalId, proposalVisible })).data;
  }

  /** Admin: adiciona proposta ao lead com controle de acesso */
  async addLeadProposal(leadId: string, proposalId: string, visible = false, allowDownload = false) {
    return (await this.client.post(`/referrals/leads/${leadId}/proposals`, { proposalId, visible, allowDownload })).data;
  }

  /** Admin: lista todas as propostas vinculadas a um lead */
  async getLeadProposals(leadId: string) {
    return (await this.client.get(`/referrals/leads/${leadId}/proposals`)).data;
  }

  /** Admin: remove proposta vinculada a um lead */
  async removeLeadProposal(leadId: string, proposalId: string) {
    return (await this.client.delete(`/referrals/leads/${leadId}/proposals/${proposalId}`)).data;
  }

  /** Admin: atualiza visÃƒÂ­vel + permissÃƒÂ£o de download de uma proposta vinculada */
  async updateLeadProposalAccess(leadId: string, proposalId: string, visible: boolean, allowDownload: boolean) {
    return (await this.client.patch(`/referrals/leads/${leadId}/proposals/${proposalId}/access`, { visible, allowDownload })).data;
  }

  // Compromissos
  async getReferralCommitments(consultantId?: string) {
    return (await this.client.get('/referrals/commitments', { params: consultantId ? { consultantId } : {} })).data;
  }
  async createReferralCommitment(data: any) { return (await this.client.post('/referrals/commitments', data)).data; }
  async updateReferralCommitment(id: string, data: any) { return (await this.client.put(`/referrals/commitments/${id}`, data)).data; }
  async deleteReferralCommitment(id: string) { return (await this.client.delete(`/referrals/commitments/${id}`)).data; }

  // Acompanhamentos
  async getReferralFollowups(params?: { consultantId?: string; leadId?: string }) {
    return (await this.client.get('/referrals/followups', { params })).data;
  }
  async createReferralFollowup(data: any) { return (await this.client.post('/referrals/followups', data)).data; }
  async updateReferralFollowup(id: string, data: any) { return (await this.client.put(`/referrals/followups/${id}`, data)).data; }
  async deleteReferralFollowup(id: string) { return (await this.client.delete(`/referrals/followups/${id}`)).data; }

  // ComissÃƒÂµes
  async getReferralCommissions(params?: { consultantId?: string; status?: string }) {
    return (await this.client.get('/referrals/commissions', { params })).data;
  }
  async createReferralCommission(data: any) { return (await this.client.post('/referrals/commissions', data)).data; }
  async updateReferralCommission(id: string, data: any) { return (await this.client.put(`/referrals/commissions/${id}`, data)).data; }

  // Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬ PORTAL DO PARCEIRO Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬
  async partnerLogin(email: string, password: string) {
    return (await this.client.post('/referrals/partner/login', { email, password })).data;
  }

  async getPartnerMe(partnerToken: string) {
    return (await this.client.get('/referrals/partner/me', {
      headers: { Authorization: `Bearer ${partnerToken}` },
    })).data;
  }

  async getPartnerLeads(partnerToken: string) {
    return (await this.client.get('/referrals/partner/leads', {
      headers: { Authorization: `Bearer ${partnerToken}` },
    })).data;
  }

  async createPartnerLead(partnerToken: string, data: any) {
    return (await this.client.post('/referrals/partner/leads', data, {
      headers: { Authorization: `Bearer ${partnerToken}` },
    })).data;
  }

  async getPartnerCommissions(partnerToken: string) {
    return (await this.client.get('/referrals/partner/commissions', {
      headers: { Authorization: `Bearer ${partnerToken}` },
    })).data;
  }

  async getPartnerCommissionsDetailed(partnerToken: string) {
    return (await this.client.get('/referrals/partner/commissions-detailed', {
      headers: { Authorization: `Bearer ${partnerToken}` },
    })).data;
  }

  async updatePartnerBankInfo(partnerToken: string, data: {
    bankName?: string; bankAgency?: string; bankAccount?: string; pixKey?: string;
  }) {
    return (await this.client.put('/referrals/partner/bank-info', data, {
      headers: { Authorization: `Bearer ${partnerToken}` },
    })).data;
  }

  async requestPartnerWithdrawal(partnerToken: string, data: {
    amount: number; commissionId?: string;
    bankName?: string; bankAgency?: string; bankAccount?: string; pixKey?: string; notes?: string;
  }) {
    return (await this.client.post('/referrals/partner/withdrawal-requests', data, {
      headers: { Authorization: `Bearer ${partnerToken}` },
    })).data;
  }

  async getPartnerWithdrawalRequests(partnerToken: string) {
    return (await this.client.get('/referrals/partner/withdrawal-requests', {
      headers: { Authorization: `Bearer ${partnerToken}` },
    })).data;
  }

  // Admin: listar solicitaÃƒÂ§ÃƒÂµes de saque
  async getAllWithdrawalRequests(status?: string) {
    const params = status ? { status } : {};
    return (await this.client.get('/referrals/withdrawal-requests', { params })).data;
  }

  // Admin: processar saque (com comprovante opcional)
  async processWithdrawal(id: string, data: {
    status: 'approved' | 'rejected' | 'paid';
    adminNotes?: string;
    receipt?: File;
  }) {
    const form = new FormData();
    form.append('status', data.status);
    if (data.adminNotes) form.append('adminNotes', data.adminNotes);
    if (data.receipt) form.append('receipt', data.receipt);
    return (await this.client.put(`/referrals/withdrawal-requests/${id}`, form)).data;
  }

  async generateConsultantAccess(consultantId: string) {
    return (await this.client.post(`/referrals/consultants/${consultantId}/generate-access`)).data;
  }

  async toggleConsultantPortal(consultantId: string, isPortalActive: boolean) {
    return (await this.client.put(`/referrals/consultants/${consultantId}/toggle-portal`, { isPortalActive })).data;
  }

  // Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬ CANAL DE DOCUMENTOS DO LEAD Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬

  async getLeadDocuments(leadId: string, consultantId?: string) {
    const params = consultantId ? { consultantId } : {};
    return (await this.client.get(`/referrals/leads/${leadId}/documents`, { params })).data;
  }

  async getPartnerLeadDocuments(leadId: string, partnerToken: string) {
    return (await this.client.get(`/referrals/partner/leads/${leadId}/documents`, {
      headers: { Authorization: `Bearer ${partnerToken}` },
    })).data;
  }

  /** Parceiro obtÃƒÂ©m dados completos de uma proposta para visualizaÃƒÂ§ÃƒÂ£o */
  async getPartnerProposal(proposalId: string, partnerToken: string) {
    return (await this.client.get(`/referrals/partner/proposals/${proposalId}`, {
      headers: { Authorization: `Bearer ${partnerToken}` },
    })).data;
  }

  /** Parceiro obtÃƒÂ©m dados da proposta vinculada ao seu lead */
  async getPartnerLeadProposal(leadId: string, partnerToken: string) {
    return (await this.client.get(`/referrals/partner/leads/${leadId}/proposal`, {
      headers: { Authorization: `Bearer ${partnerToken}` },
    })).data;
  }

  /** Admin: altera visibilidade da proposta vinculada a um lead */
  async toggleLeadProposalVisibility(leadId: string, visible: boolean) {
    return (await this.client.patch(`/referrals/leads/${leadId}/proposal-visibility`, { visible })).data;
  }

  async uploadLeadDocument(
    leadId: string,
    file: File,
    meta: { visibility?: 'public' | 'private'; targetConsultantId?: string; description?: string },
  ) {
    const form = new FormData();
    form.append('file', file);
    form.append('docType', 'share');
    form.append('visibility', meta.visibility || 'public');
    if (meta.targetConsultantId) form.append('targetConsultantId', meta.targetConsultantId);
    if (meta.description) form.append('description', meta.description);
    return (await this.client.post(`/referrals/leads/${leadId}/documents`, form, {
      headers: { 'Content-Type': 'multipart/form-data' },
    })).data;
  }

  async uploadPartnerLeadDocument(
    leadId: string,
    file: File,
    meta: { visibility?: 'public' | 'private'; description?: string },
    partnerToken: string,
  ) {
    const form = new FormData();
    form.append('file', file);
    form.append('docType', 'upload');
    form.append('visibility', meta.visibility || 'public');
    if (meta.description) form.append('description', meta.description);
    return (await this.client.post(`/referrals/partner/leads/${leadId}/documents`, form, {
      headers: {
        'Content-Type': 'multipart/form-data',
        Authorization: `Bearer ${partnerToken}`,
      },
    })).data;
  }

  async deleteLeadDocument(docId: string) {
    return (await this.client.delete(`/referrals/leads/documents/${docId}`)).data;
  }

  async updateLeadDocumentVisibility(docId: string, visibility: 'public' | 'private', targetConsultantId?: string) {
    return (await this.client.put(`/referrals/leads/documents/${docId}/visibility`, { visibility, targetConsultantId })).data;
  }

  async updateLeadDocumentDescription(docId: string, description: string) {
    return (await this.client.patch(`/referrals/leads/documents/${docId}`, { description })).data;
  }

  async updateBroadcastDocument(docId: string, data: { description?: string; targetChannel?: string }) {
    return (await this.client.patch(`/referrals/broadcast-docs/${docId}`, data)).data;
  }

  async getBroadcastDocuments(channel?: string) {
    const params = channel ? { channel } : {};
    return (await this.client.get('/referrals/broadcast-docs', { params })).data;
  }

  async uploadBroadcastDocument(
    file: File,
    meta: { targetChannel?: 'all' | 'solar' | 'oem' | 'equipment'; description?: string },
  ) {
    const form = new FormData();
    form.append('file', file);
    form.append('targetChannel', meta.targetChannel || 'all');
    if (meta.description) form.append('description', meta.description);
    return (await this.client.post('/referrals/broadcast-docs', form, {
      headers: { 'Content-Type': 'multipart/form-data' },
    })).data;
  }

  async deleteBroadcastDocument(docId: string) {
    return (await this.client.delete(`/referrals/broadcast-docs/${docId}`)).data;
  }

  async getPartnerBroadcastDocuments(partnerToken: string) {
    return (await this.client.get('/referrals/partner/broadcast-docs', {
      headers: { Authorization: `Bearer ${partnerToken}` },
    })).data;
  }

  async getPartnerAllDocuments(partnerToken: string) {
    return (await this.client.get('/referrals/partner/all-documents', {
      headers: { Authorization: `Bearer ${partnerToken}` },
    })).data;
  }

  // Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬ REQUISIÃƒâ€¡Ãƒâ€¢ES DO PARCEIRO Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬

  // Parceiro: cria requisiÃƒÂ§ÃƒÂ£o
  async createPartnerRequest(partnerToken: string, data: {
    title: string; description: string; category?: string; priority?: string; customCategory?: string;
  }) {
    return (await this.client.post('/partner-requests/partner', data, {
      headers: { Authorization: `Bearer ${partnerToken}` },
    })).data;
  }

  // Parceiro: lista suas requisiÃƒÂ§ÃƒÂµes
  async getMyPartnerRequests(partnerToken: string) {
    return (await this.client.get('/partner-requests/partner', {
      headers: { Authorization: `Bearer ${partnerToken}` },
    })).data;
  }

  // Parceiro: detalhes de uma requisiÃƒÂ§ÃƒÂ£o
  async getMyPartnerRequest(partnerToken: string, id: string) {
    return (await this.client.get(`/partner-requests/partner/${id}`, {
      headers: { Authorization: `Bearer ${partnerToken}` },
    })).data;
  }

  // Parceiro: adicionar mensagem (com ou sem arquivos)
  // USA fetch NATIVO para evitar bug do axios que sobrescreve Content-Type do FormData
  // Com fetch, o browser gera automaticamente "multipart/form-data; boundary=..." correto
  async addPartnerRequestMessage(partnerToken: string, id: string, formData: FormData) {
    const response = await fetch(`${API_URL}/partner-requests/partner/${id}/messages`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${partnerToken}` },
      body: formData,
      // NÃƒÆ’O setar Content-Type Ã¢â‚¬â€ browser define automaticamente com boundary
    });
    if (!response.ok) {
      const err = await response.json().catch(() => ({ message: 'Erro ao enviar mensagem' }));
      throw { response: { data: err } };
    }
    return response.json();
  }

  // Parceiro: apaga (soft-delete) sua mensagem
  async deletePartnerRequestMessage(partnerToken: string, msgId: string) {
    return (await this.client.delete(`/partner-requests/partner/messages/${msgId}`, {
      headers: { Authorization: `Bearer ${partnerToken}` },
    })).data;
  }

  // Admin/Employee: lista todas as requisiÃƒÂ§ÃƒÂµes
  async getAllPartnerRequests(filters?: { status?: string; category?: string }) {
    const params = new URLSearchParams();
    if (filters?.status) params.set('status', filters.status);
    if (filters?.category) params.set('category', filters.category);
    return (await this.client.get(`/partner-requests?${params.toString()}`)).data;
  }

  // Admin: contador de abertas (badge no menu)
  async getPartnerRequestsOpenCount() {
    return (await this.client.get('/partner-requests/count/open')).data;
  }

  // Admin: detalhes de uma requisiÃƒÂ§ÃƒÂ£o
  async getAdminPartnerRequest(id: string) {
    return (await this.client.get(`/partner-requests/${id}`)).data;
  }

  // Admin/Employee: muda status
  async updatePartnerRequestStatus(id: string, status: string) {
    return (await this.client.patch(`/partner-requests/${id}/status`, { status })).data;
  }

  // Admin/Employee: adicionar mensagem com arquivos
  // USA fetch NATIVO para evitar bug do axios que sobrescreve Content-Type do FormData
  // Com fetch, o browser gera automaticamente "multipart/form-data; boundary=..." correto
  async addAdminRequestMessage(id: string, formData: FormData) {
    const token = localStorage.getItem('electraflow_token');
    const response = await fetch(`${API_URL}/partner-requests/${id}/messages`, {
      method: 'POST',
      headers: token ? { Authorization: `Bearer ${token}` } : {},
      body: formData,
      // NÃƒÆ’O setar Content-Type Ã¢â‚¬â€ browser define automaticamente com boundary
    });
    if (!response.ok) {
      const err = await response.json().catch(() => ({ message: 'Erro ao enviar mensagem' }));
      throw { response: { data: err } };
    }
    return response.json();
  }

  // Admin: apaga (soft-delete) qualquer mensagem
  async deleteAdminRequestMessage(msgId: string) {
    return (await this.client.delete(`/partner-requests/messages/${msgId}`)).data;
  }

  // Admin: excluir requisiÃƒÂ§ÃƒÂ£o
  async deletePartnerRequest(id: string) {
    return (await this.client.delete(`/partner-requests/${id}`)).data;
  }

  // Ã¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢Â LAUDOS ELÃƒâ€°TRICOS Ã¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢Â

  async getLaudos() { return (await this.client.get('/laudos')).data; }
  async getLaudo(id: string) { return (await this.client.get(`/laudos/${id}`)).data; }
  async createLaudo(data: any) { return (await this.client.post('/laudos', data)).data; }
  async updateLaudo(id: string, data: any) { return (await this.client.put(`/laudos/${id}`, data)).data; }
  async deleteLaudo(id: string) { return (await this.client.delete(`/laudos/${id}`)).data; }
  async updateLaudoStatus(id: string, status: string) { return (await this.client.patch(`/laudos/${id}/status`, { status })).data; }
  async linkLaudoProposal(id: string, proposalId: string) { return (await this.client.patch(`/laudos/${id}/proposal`, { proposalId })).data; }
  async uploadLaudoDocument(laudoId: string, file: File) {
    const fd = new FormData();
    fd.append('file', file);
    return (await this.client.post(`/laudos/${laudoId}/upload`, fd, { headers: { 'Content-Type': 'multipart/form-data' } })).data;
  }
  async removeLaudoDocument(laudoId: string, filePath: string) {
    return (await this.client.delete(`/laudos/${laudoId}/document`, { data: { filePath } })).data;
  }
  async generateLaudoLink(description?: string, preliminaryData?: any) {
    return (await this.client.post('/laudos/generate-link', { description, preliminaryData })).data;
  }
  // Ã¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢Â CATEGORIES Ã¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢Â
  async getCategories(group: string) { return (await this.client.get(`/categories?group=${group}`)).data; }
  async createCategory(data: { group: string; label: string; value?: string; config?: any }) {
    return (await this.client.post('/categories', data)).data;
  }
  async updateCategory(id: string, data: any) { return (await this.client.put(`/categories/${id}`, data)).data; }
  async toggleCategory(id: string) { return (await this.client.patch(`/categories/${id}/toggle`)).data; }
  async getAllCategories() { return (await this.client.get('/categories/all')).data; }

  // Ã¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢Â REGRAS DE NEGÃƒâ€œCIO Ã¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢Â
  async getRules() { return (await this.client.get('/rules')).data; }
  async getRule(id: string) { return (await this.client.get(`/rules/${id}`)).data; }
  async createRule(ruleData: any) { return (await this.client.post('/rules', ruleData)).data; }
  async updateRule(id: string, ruleData: any) { return (await this.client.put(`/rules/${id}`, ruleData)).data; }
  async deleteRule(id: string) { return (await this.client.delete(`/rules/${id}`)).data; }
  async evaluateRule(context: any) { return (await this.client.post('/rules/evaluate', context)).data; }

  // Ã¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢Â LEADS (CRM) Ã¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢Â
  async getLeads(params?: { status?: string; search?: string }) {
    return (await this.client.get('/leads', { params })).data;
  }
  async getLead(id: string) { return (await this.client.get(`/leads/${id}`)).data; }
  async createLead(data: any) { return (await this.client.post('/leads', data)).data; }
  async updateLead(id: string, data: any) { return (await this.client.put(`/leads/${id}`, data)).data; }
  async deleteLead(id: string) { return (await this.client.delete(`/leads/${id}`)).data; }
  async convertLead(id: string) { return (await this.client.post(`/leads/${id}/convert`)).data; }
  // â”€â”€ Marketing â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
  async getMarketingKpis(campaignId?: string) {
    const params = campaignId ? { campaignId } : {};
    const r = await this.client.get('/marketing/kpis', { params });
    return r.data;
  }
  async getMarketingCampaigns(filters?: { status?: string; channel?: string }) {
    const r = await this.client.get('/marketing/campaigns', { params: filters || {} });
    return r.data;
  }
  async getMarketingCampaign(id: string) {
    const r = await this.client.get(`/marketing/campaigns/${id}`);
    return r.data;
  }
  async createMarketingCampaign(data: any) {
    const r = await this.client.post('/marketing/campaigns', data);
    return r.data;
  }
  async updateMarketingCampaign(id: string, data: any) {
    const r = await this.client.patch(`/marketing/campaigns/${id}`, data);
    return r.data;
  }
  async deleteMarketingCampaign(id: string) {
    await this.client.delete(`/marketing/campaigns/${id}`);
  }
  async getMarketingActions(campaignId?: string) {
    const params = campaignId ? { campaignId } : {};
    const r = await this.client.get('/marketing/actions', { params });
    return r.data;
  }
  async createMarketingAction(data: any) {
    const r = await this.client.post('/marketing/actions', data);
    return r.data;
  }
  async updateMarketingAction(id: string, data: any) {
    const r = await this.client.patch(`/marketing/actions/${id}`, data);
    return r.data;
  }
  async deleteMarketingAction(id: string) {
    await this.client.delete(`/marketing/actions/${id}`);
  }

  // â”€â”€ Daily Checklist â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
  async getDailyChecklistToday() {
    const r = await this.client.get("/daily-checklist/today");
    return r.data;
  }
  async getDailyChecklists() {
    const r = await this.client.get("/daily-checklist");
    return r.data;
  }
  async getDailyChecklist(id: string) {
    const r = await this.client.get(`/daily-checklist/${id}`);
    return r.data;
  }
  async addDailyChecklistItem(checklistId: string, data: any) {
    const r = await this.client.post(`/daily-checklist/${checklistId}/items`, data);
    return r.data;
  }
  async toggleDailyChecklistItem(itemId: string) {
    const r = await this.client.patch(`/daily-checklist/items/${itemId}/toggle`);
    return r.data;
  }
  async updateDailyChecklistItem(itemId: string, data: any) {
    const r = await this.client.patch(`/daily-checklist/items/${itemId}`, data);
    return r.data;
  }
  async deleteDailyChecklistItem(itemId: string) {
    await this.client.delete(`/daily-checklist/items/${itemId}`);
  }
}

export const api = new ApiService();



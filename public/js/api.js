let authToken = localStorage.getItem('edda_token') || '';
let currentUser = null;
let isAdmin = false;
let currentScreen = 'login';
let selectedToolId = null;
let selectedBookingId = null;
let selectedAdminMsgId = null;
let searchFilters = { q: '', category: '', area: '' };
let globalAlert = null;

async function apiRequest(path, method = 'GET', body = null) {
  const headers = { 'Content-Type': 'application/json' };
  if (authToken) headers['Authorization'] = 'Bearer ' + authToken;

  const res = await fetch(path, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined
  });

  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error || 'حدث خطأ غير متوقع');
  }
  return data;
}

async function bootApp() {
  if (authToken) {
    try {
      const me = await apiRequest('/api/me');
      if (me.isAdmin) {
        isAdmin = true;
        currentUser = null;
        currentScreen = 'admin-home';
      } else {
        isAdmin = false;
        currentUser = me.user;
        currentScreen = currentUser.accountType === 'مالك' ? 'owner-dashboard' : 'renter-search';
      }
    } catch {
      authToken = '';
      localStorage.removeItem('edda_token');
    }
  }
  render();
}
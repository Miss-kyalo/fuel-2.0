const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

function publishApiStatus(online, error = '') {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('fuelguard-api-status', { detail: { online, error } }));
  }
}

async function request(path, options = {}) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 8000);
  try {
    const res = await fetch(`${API_BASE}${path}`, {
      signal: controller.signal,
      headers: {
        'Content-Type': 'application/json',
        ...(options.headers || {}),
      },
      ...options,
    });
    clearTimeout(timeout);
    publishApiStatus(true, res.ok ? '' : `API returned HTTP ${res.status}`);
    if (!res.ok) return null;
    return await res.json();
  } catch (error) {
    clearTimeout(timeout);
    publishApiStatus(false, error?.name === 'AbortError' ? 'API request timed out' : 'API is unreachable');
    return null;
  }
}

export const apiClient = {
  getWorkspace: () => request('/workspace'),
  getV2Workspace: () => request('/v2/workspace'),
  verifyTempAuth: (payload) =>
    request('/v2/station-auth/verify-temp', { method: 'POST', body: JSON.stringify(payload) }),
  resetOwnerPassword: (payload) =>
    request('/v2/station-auth/reset-password', { method: 'POST', body: JSON.stringify(payload) }),
  verifyOwner2FA: (payload) =>
    request('/v2/station-auth/verify-2fa', { method: 'POST', body: JSON.stringify(payload) }),
  updateEtimsConfig: (payload) =>
    request('/v2/etims/config', { method: 'PUT', body: JSON.stringify(payload) }),
  addTank: (payload) =>
    request('/v2/tanks', { method: 'POST', body: JSON.stringify(payload) }),
  addPump: (payload) =>
    request('/v2/pumps', { method: 'POST', body: JSON.stringify(payload) }),
  pumpAction: (id, payload) =>
    request(`/v2/pumps/${id}/action`, { method: 'POST', body: JSON.stringify(payload) }),
  importBankStatement: (transactions) =>
    request('/v2/bank-reconciliations/import', { method: 'POST', body: JSON.stringify({ transactions }) }),
  mpesaCallback: (payload) =>
    request('/v2/mpesa/callback', { method: 'POST', body: JSON.stringify(payload) }),
  recordPayment: (payload) =>
    request('/v2/payments', { method: 'POST', body: JSON.stringify(payload) }),
  confirmBankMatches: (payload) =>
    request('/v2/bank-reconciliations/confirm', { method: 'POST', body: JSON.stringify(payload) }),
  addVehicle: (payload) =>
    request('/v2/vehicles', { method: 'POST', body: JSON.stringify(payload) }),
  updateBrand: (payload) =>
    request('/brand', { method: 'PUT', body: JSON.stringify(payload) }),
  activateOnboarding: (payload) =>
    request('/onboarding/activate', { method: 'POST', body: JSON.stringify(payload) }),
  createLpo: (payload) =>
    request('/lpos', { method: 'POST', body: JSON.stringify(payload) }),
  authorizeDispatch: (payload) =>
    request('/dispatch/authorize', { method: 'POST', body: JSON.stringify(payload) }),
  createDispute: (payload) =>
    request('/disputes', { method: 'POST', body: JSON.stringify(payload) }),
  resolveDispute: (id, approved) =>
    request(`/disputes/${id}/resolve`, {
      method: 'POST',
      body: JSON.stringify({ approved }),
    }),
  reconcileDelivery: (id, flagDispute) =>
    request(`/deliveries/${id}/reconcile`, {
      method: 'POST',
      body: JSON.stringify({ flagDispute }),
    }),
};

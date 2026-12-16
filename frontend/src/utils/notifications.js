// src/utils/notifications.js
const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

function formatTimestamp() {
  return new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

export function createNotificationEvent({
  type,
  audience,
  title,
  message,
  refId = '',
  severity = 'info',
}) {
  return {
    id: `NOTIF-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    type,
    audience, // 'client' | 'station' | 'both'
    title,
    message,
    refId,
    severity, // 'info' | 'success' | 'warning'
    timestamp: formatTimestamp(),
    read: false,
  };
}

export async function dispatchBrowserNotification(title, body) {
  if (typeof window === 'undefined' || !('Notification' in window)) return;
  try {
    if (Notification.permission === 'default') {
      await Notification.requestPermission();
    }
    if (Notification.permission === 'granted') {
      new Notification(title, { body });
    }
  } catch {
    // Ignore browser notification errors in restricted contexts
  }
}

export async function sendBackendNotification(eventPayload) {
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 4000);
    const res = await fetch(`${API_BASE}/notifications`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(eventPayload),
      signal: controller.signal,
    });
    clearTimeout(timer);
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  }
}

export function buildFuelingCompleteNotification(entry) {
  return createNotificationEvent({
    type: 'FUELING_COMPLETED',
    audience: 'client',
    title: `Fuel Dispensed • ${entry.truckPlate}`,
    message: `${entry.liters} L ${entry.grade} dispensed on ${entry.pump} (KES ${Number(
      entry.totalValue || 0
    ).toLocaleString()}). Invoice ${entry.invoiceNumber} • LPO ${entry.lpoNumber}.`,
    refId: entry.invoiceNumber || entry.id,
    severity: 'success',
  });
}

export function buildNewLpoNotification(lpo) {
  return createNotificationEvent({
    type: 'NEW_LPO_CREATED',
    audience: 'station',
    title: `New e-LPO • ${lpo.id} (${lpo.truckPlate})`,
    message: `${lpo.clientName} authorized ${lpo.authorizedLiters} L ${lpo.grade} for driver ${
      lpo.driver
    } (KES ${Number(lpo.totalValue || 0).toLocaleString()}).`,
    refId: lpo.id,
    severity: 'info',
  });
}

export function buildDiscrepancyNotification({ refId, title, message, severity = 'warning' }) {
  return createNotificationEvent({
    type: 'DISCREPANCY_ALERT',
    audience: 'station',
    title: title || `Discrepancy Flagged • ${refId}`,
    message,
    refId,
    severity,
  });
}
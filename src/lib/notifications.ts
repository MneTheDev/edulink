export function sendSms(phone: string, message: string) {
  // Check global toggle
  if (!isSmsEnabled()) return false;
  try {
    const key = "edulink_sms_log";
    const raw = localStorage.getItem(key);
    const list = raw ? JSON.parse(raw) as any[] : [];
    list.push({ phone, message, at: new Date().toISOString() });
    localStorage.setItem(key, JSON.stringify(list));
    // eslint-disable-next-line no-console
    console.log("[edulink] SMS queued:", phone, message);
    return true;
  } catch (e) {
    // eslint-disable-next-line no-console
    console.error("Failed to queue SMS", e);
    return false;
  }
}

export function emitAppStatusEvent(applicant: any) {
  try {
    const ev = new CustomEvent("edulink:app-status-changed", { detail: { applicant } });
    window.dispatchEvent(ev);
  } catch (e) {
    // noop
  }
}

export function isSmsEnabled() {
  try {
    const v = localStorage.getItem("edulink_sms_enabled");
    return v === "1" || v === "true";
  } catch { return false; }
}

export function setSmsEnabled(enabled: boolean) {
  try { localStorage.setItem("edulink_sms_enabled", enabled ? "1" : "0"); } catch {}
}

export function getSmsLog() {
  try { return JSON.parse(localStorage.getItem("edulink_sms_log") || "[]"); } catch { return []; }
}

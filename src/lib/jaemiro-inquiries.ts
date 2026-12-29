import { BUSINESS } from "@/lib/business-info";

export type InquiryKind = "jaemiro_tour" | "social_trip" | "private_group" | "club_trial";

export type SavedInquiry = {
  id: string;
  kind: InquiryKind;
  kindLabel: string;
  title: string;
  contactName: string;
  phone: string;
  summaryText: string;
  createdAt: string;
};

const STORAGE_KEY = "jaemiro:inquiries:v1";
const EVENT_NAME = "jaemiro:inquiries-changed";

export function makeInquiryCode(prefix: "GRP" | "SOC" | "PRV" | "CLB"): string {
  const stamp = Date.now().toString(36).slice(-4).toUpperCase();
  const rand = Math.random().toString(36).slice(2, 6).toUpperCase();
  return `JMR-${prefix}-${stamp}${rand}`;
}

export function formatInquirySummary(params: {
  code: string;
  kindLabel: string;
  fields: Array<{ label: string; value: string }>;
}): string {
  const lines = [
    `[${BUSINESS.serviceName} ${params.kindLabel} 접수서]`,
    `접수코드: ${params.code}`,
    ...params.fields
      .filter((f) => f.value.trim().length > 0)
      .map((f) => `• ${f.label}: ${f.value.trim()}`),
  ];
  return lines.join("\n");
}

export function loadSavedInquiries(): SavedInquiry[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is SavedInquiry =>
        Boolean(item) &&
        typeof item.id === "string" &&
        typeof item.kind === "string" &&
        typeof item.summaryText === "string",
    );
  } catch {
    return [];
  }
}

export function saveInquiryRecord(entry: SavedInquiry): SavedInquiry[] {
  if (typeof window === "undefined") return [entry];
  const prev = loadSavedInquiries().filter((item) => item.id !== entry.id);
  const next = [entry, ...prev].slice(0, 15);
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    window.dispatchEvent(new CustomEvent(EVENT_NAME));
  } catch {
    // ignore storage quota errors
  }
  return next;
}

export function clearSavedInquiries(): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(STORAGE_KEY);
    window.dispatchEvent(new CustomEvent(EVENT_NAME));
  } catch {
    // ignore
  }
}

export function subscribeSavedInquiries(onChange: () => void): () => void {
  if (typeof window === "undefined") return () => {};
  const handler = () => onChange();
  window.addEventListener(EVENT_NAME, handler);
  window.addEventListener("storage", handler);
  return () => {
    window.removeEventListener(EVENT_NAME, handler);
    window.removeEventListener("storage", handler);
  };
}

export function buildMailtoHref(subject: string, body: string): string {
  return `mailto:${BUSINESS.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}

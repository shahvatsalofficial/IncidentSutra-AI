// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Vatsal Shah

export interface IncidentEvent {
  id: string;
  timestamp: string;
  type: string;
  service: string;
  severity?: string;
  message?: string;
}

export interface IncidentReport {
  schema: string;
  reportId: string;
  mode: string;
  summary: {count: number; start?: string; end?: string};
  events: IncidentEvent[];
  timeline: Array<{eventId: string; timestamp: string; verification?: string}>;
  hypotheses: Array<{id: string; status: string; title?: string}>;
  decision: {status: string; reason: string};
}

export function analyzeIncident(
  data: {events: IncidentEvent[]},
  opts?: {synthetic?: boolean; windowMinutes?: number}
): IncidentReport;

export function verifyReport(report: IncidentReport): {
  ok: boolean;
  issues: string[];
  integrity: string;
  note: string;
};

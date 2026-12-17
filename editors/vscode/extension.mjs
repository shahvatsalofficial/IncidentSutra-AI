// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Vatsal Shah
// VS Code host for a local report. Reads one file the user picks. Does not open a network call.
import {readFileSync} from 'node:fs';
import vscode from 'vscode';
import {problemsFromReport} from '../../packages/editor/problems.mjs';

const collection = () => vscode.languages.createDiagnosticCollection('incidentsutra');

export function activate(context) {
  const diagnostics = collection();
  context.subscriptions.push(diagnostics);
  context.subscriptions.push(vscode.commands.registerCommand('incidentsutra.showReport', async () => {
    const picked = await vscode.window.showOpenDialog({canSelectFiles: true, canSelectMany: false, filters: {JSON: ['json']}});
    const file = picked?.[0];
    if (!file) return;
    let report;
    try { report = JSON.parse(readFileSync(file.fsPath, 'utf8')); }
    catch (error) {
      vscode.window.showErrorMessage(`IncidentSutra could not read that file. ${error.message}`);
      return;
    }
    const rows = problemsFromReport(report);
    const byFile = new Map();
    for (const row of rows) {
      const target = row.file === 'incident-report.json' ? file : vscode.Uri.file(row.file);
      const list = byFile.get(target.fsPath) ?? [];
      const severity = row.severity === 'error' ? vscode.DiagnosticSeverity.Error : row.severity === 'warning' ? vscode.DiagnosticSeverity.Warning : vscode.DiagnosticSeverity.Information;
      list.push(new vscode.Diagnostic(new vscode.Range(Math.max(0, row.line - 1), 0, Math.max(0, row.line - 1), 1), row.message, severity));
      byFile.set(target.fsPath, list);
    }
    diagnostics.clear();
    for (const [fsPath, list] of byFile) diagnostics.set(vscode.Uri.file(fsPath), list);
    vscode.window.showInformationMessage(`IncidentSutra loaded ${rows.length} rows from the local file.`);
  }));
}

export function deactivate() {}

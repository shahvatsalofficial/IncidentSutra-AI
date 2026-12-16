import {analyzeIncident, verifyReport, type IncidentReport} from 'incidentsutra';

const report: IncidentReport = analyzeIncident({
  events: [{id: 'evt_1', timestamp: '2026-12-16T00:00:00.000Z', type: 'error', service: 'api', message: 'disk full'}]
});
const checked: {ok: boolean; issues: string[]} = verifyReport(report);
void checked;

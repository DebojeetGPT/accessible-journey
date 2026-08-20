// Accessible Journey — backend
// A small Express API + static file server. Data is kept in two JSON files
// under /data instead of a real database, so there's nothing to install or
// configure beyond `npm install`.

const express = require('express');
const path = require('path');
const fs = require('fs');

const app = express();
const PORT = process.env.PORT || 3000;

const PLACES_FILE = path.join(__dirname, 'data', 'places.json');
const REPORTS_FILE = path.join(__dirname, 'data', 'reports.json');

const NEEDS = [
  { id: 'mobility', label: 'Mobility' },
  { id: 'visual', label: 'Visual' },
  { id: 'hearing', label: 'Hearing' },
  { id: 'cognitive', label: 'Cognitive' },
  { id: 'age', label: 'Age-related' },
];

app.use(express.json());
app.use(express.static(path.join(__dirname, '..', 'frontend')));

// ---------- tiny file-backed "database" ----------
function readJSON(file) {
  return JSON.parse(fs.readFileSync(file, 'utf-8'));
}
function writeJSON(file, data) {
  fs.writeFileSync(file, JSON.stringify(data, null, 2));
}

function getPlaces() { return readJSON(PLACES_FILE); }
function getReports() { return readJSON(REPORTS_FILE); }
function saveReports(reports) { writeJSON(REPORTS_FILE, reports); }

// Most recent non-dismissed report per place = its "active barrier"
function activeBarriers(reports) {
  const map = {};
  reports
    .filter(r => r.status !== 'dismissed')
    .sort((a, b) => new Date(b.time) - new Date(a.time))
    .forEach(r => {
      if (!map[r.placeId]) map[r.placeId] = r;
    });
  return map;
}

function effectiveConfidence(place, barrier) {
  if (!barrier) return place.baseConfidence;
  const penalty = barrier.status === 'verified' ? 30 : 15;
  return Math.max(20, place.baseConfidence - penalty);
}

// ---------- routes ----------

app.get('/api/needs', (req, res) => {
  res.json(NEEDS);
});

// Places, each annotated with live confidence + active barrier (if any)
app.get('/api/places', (req, res) => {
  const places = getPlaces();
  const barriers = activeBarriers(getReports());
  const out = places.map(p => {
    const barrier = barriers[p.id] || null;
    return {
      ...p,
      confidence: effectiveConfidence(p, barrier),
      activeBarrier: barrier ? { category: barrier.category, status: barrier.status } : null,
    };
  });
  res.json(out);
});

// All reports, most recent first
app.get('/api/reports', (req, res) => {
  const reports = getReports().sort((a, b) => new Date(b.time) - new Date(a.time));
  res.json(reports);
});

// Pending-only, for the auditor queue
app.get('/api/queue', (req, res) => {
  const pending = getReports()
    .filter(r => r.status === 'pending')
    .sort((a, b) => new Date(b.time) - new Date(a.time));
  res.json(pending);
});

// Submit a new barrier report
app.post('/api/reports', (req, res) => {
  const { placeId, category, desc, confidence, hasEvidence } = req.body || {};
  const places = getPlaces();

  if (!placeId || !places.find(p => p.id === placeId)) {
    return res.status(400).json({ error: 'Unknown or missing placeId' });
  }
  if (!category || !desc || typeof desc !== 'string' || !desc.trim()) {
    return res.status(400).json({ error: 'category and desc are required' });
  }

  const reports = getReports();
  const report = {
    id: reports.length ? Math.max(...reports.map(r => r.id)) + 1 : 1,
    placeId,
    category,
    desc: desc.trim(),
    confidence: Math.min(100, Math.max(0, Number(confidence) || 0)),
    hasEvidence: !!hasEvidence,
    status: 'pending',
    time: new Date().toISOString(),
  };

  reports.push(report);
  saveReports(reports);
  res.status(201).json(report);
});

// Auditor: verify a report (locks in the confidence penalty)
app.post('/api/reports/:id/verify', (req, res) => {
  setReportStatus(req, res, 'verified');
});

// Auditor: dismiss a report (no penalty, reporter not blamed)
app.post('/api/reports/:id/dismiss', (req, res) => {
  setReportStatus(req, res, 'dismissed');
});

function setReportStatus(req, res, status) {
  const id = Number(req.params.id);
  const reports = getReports();
  const report = reports.find(r => r.id === id);
  if (!report) return res.status(404).json({ error: 'Report not found' });
  report.status = status;
  saveReports(reports);
  res.json(report);
}

app.listen(PORT, () => {
  console.log(`Accessible Journey running at http://localhost:${PORT}`);
});

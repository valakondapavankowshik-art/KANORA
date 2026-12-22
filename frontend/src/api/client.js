const API_BASE = (import.meta.env.VITE_API_URL || '/api').replace(/\/$/, '');

export function getWorkspaceId() {
  try {
    let ws = localStorage.getItem('kanora_workspace_id');
    if (!ws) {
      ws = `ws_${Math.random().toString(36).slice(2, 10)}${Date.now().toString(36).slice(-4)}`;
      localStorage.setItem('kanora_workspace_id', ws);
    }
    return ws;
  } catch {
    return 'default';
  }
}

async function request(path, options = {}) {
  const isForm = options.body instanceof FormData;
  const headers = {
    'X-Workspace-Id': getWorkspaceId(),
    ...(isForm ? {} : { 'Content-Type': 'application/json' }),
    ...(options.headers || {}),
  };
  const res = await fetch(`${API_BASE}${path}`, { ...options, headers });
  if (!res.ok) {
    let message = `Request failed (${res.status})`;
    try {
      const err = await res.json();
      message = err.detail || message;
    } catch {
      // ignore parse error
    }
    throw new Error(message);
  }
  return res.json();
}

async function downloadBlob(path, options = {}, fallbackFilename = 'download') {
  const isForm = options.body instanceof FormData;
  const headers = {
    'X-Workspace-Id': getWorkspaceId(),
    ...(isForm ? {} : { 'Content-Type': 'application/json' }),
    ...(options.headers || {}),
  };
  const res = await fetch(`${API_BASE}${path}`, { ...options, headers });
  if (!res.ok) {
    let message = `Download failed (${res.status})`;
    try {
      const err = await res.json();
      message = err.detail || message;
    } catch {
      // ignore
    }
    throw new Error(message);
  }
  const cd = res.headers.get('Content-Disposition') || '';
  const match = cd.match(/filename="?([^"]+)"?/i);
  const filename = match ? match[1] : fallbackFilename;
  const blob = await res.blob();
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
  return filename;
}

export const api = {
  // Official KLH RAG
  health: () => request('/health'),
  stats: () => request('/stats'),
  chat: (query, language = 'en', top_k = 8) =>
    request('/chat', { method: 'POST', body: JSON.stringify({ query, language, top_k }) }),
  retrieve: (query, top_k = 6) =>
    request('/retrieve', { method: 'POST', body: JSON.stringify({ query, top_k }) }),
  listPages: () => request('/documents/pages'),
  getPage: (pageNumber) => request(`/documents/page/${pageNumber}`),
  searchDocs: (q) => request(`/documents/search?q=${encodeURIComponent(q)}`),
  uploadPdf: (file) => {
    const fd = new FormData();
    fd.append('file', file);
    return request('/documents/upload', { method: 'POST', body: fd });
  },
  pdfUrl: (download = false) => `${API_BASE}/documents/pdf${download ? '?download=true' : ''}`,
  testQueries: () => request('/test-queries'),
  runTestQueries: () => request('/test-queries/run', { method: 'POST' }),

  // Academic Tools
  calcAttendance: (payload) =>
    request('/tools/attendance', { method: 'POST', body: JSON.stringify(payload) }),
  calcGpa: (payload) =>
    request('/tools/gpa', { method: 'POST', body: JSON.stringify(payload) }),
  checkEligibility: (payload) =>
    request('/tools/eligibility', { method: 'POST', body: JSON.stringify(payload) }),
  planCredits: (payload) =>
    request('/tools/credits', { method: 'POST', body: JSON.stringify(payload) }),
  generateLetter: (payload) =>
    request('/tools/letter', { method: 'POST', body: JSON.stringify(payload) }),
  getFlowcharts: () => request('/flowcharts'),
  getCompanion: () => request('/companion'),

  // Smart Document Studio (Isolated Workspace)
  studioUpload: (files) => {
    const fd = new FormData();
    for (const f of files) fd.append('files', f);
    return request('/studio/upload', { method: 'POST', body: fd });
  },
  studioListDocs: () => request('/studio/documents'),
  studioGetDoc: (id) => request(`/studio/documents/${id}`),
  studioRawUrl: (id, download = false) =>
    `${API_BASE}/studio/documents/${id}/raw?ws=${encodeURIComponent(getWorkspaceId())}${download ? '&download=true' : ''}`,
  studioDeleteDoc: (id) => request(`/studio/documents/${id}`, { method: 'DELETE' }),
  studioClearDocs: () => request('/studio/documents', { method: 'DELETE' }),
  studioSummarize: (payload) =>
    request('/studio/summarize', { method: 'POST', body: JSON.stringify(payload) }),
  studioNotes: (payload) =>
    request('/studio/notes', { method: 'POST', body: JSON.stringify(payload) }),
  studioHighlights: (docId) =>
    request(`/studio/highlights/${docId}`, { method: 'POST' }),
  studioDownloadAnnotatedPdf: (docId, filename) =>
    downloadBlob(`/studio/highlights/${docId}/annotated-pdf`, { method: 'POST' }, `annotated_${filename}`),
  studioExamPrep: (payload) =>
    request('/studio/exam-prep', { method: 'POST', body: JSON.stringify(payload) }),
  studioChat: (payload) =>
    request('/studio/chat', { method: 'POST', body: JSON.stringify(payload) }),
  studioChatHistory: () => request('/studio/chat/history'),
  studioClearChat: () => request('/studio/chat/history', { method: 'DELETE' }),
  studioCompress: (docId, level) =>
    request('/studio/compress', { method: 'POST', body: JSON.stringify({ doc_id: docId, level }) }),
  studioCompressUpload: (file, level) => {
    const fd = new FormData();
    fd.append('file', file);
    return request(`/studio/compress-upload?level=${encodeURIComponent(level)}`, { method: 'POST', body: fd });
  },
  studioCompressedUrl: (compId, download = false) =>
    `${API_BASE}/studio/compressed/${compId}${download ? '?download=true' : ''}`,
  studioExport: (title, content, format) =>
    downloadBlob('/studio/export', { method: 'POST', body: JSON.stringify({ title, content, format }) }, `kanora_export.${format}`),

  // Sessions & Bookmarks
  listSessions: () => request('/sessions'),
  saveSession: (session) => request('/sessions', { method: 'POST', body: JSON.stringify(session) }),
  deleteSession: (id) => request(`/sessions/${id}`, { method: 'DELETE' }),
  listBookmarks: () => request('/bookmarks'),
  addBookmark: (bm) => request('/bookmarks', { method: 'POST', body: JSON.stringify(bm) }),
  deleteBookmark: (id) => request(`/bookmarks/${id}`, { method: 'DELETE' }),

  // Diagnostics & AI API Test
  testAi: () => request('/settings/test-ai', { method: 'POST' }),
  diagnostics: () => request('/diagnostics'),

  // AI Classroom (Problem 4 — Team 21)
  classroomOverview: () => request('/classroom/overview'),
  classroomMathPresets: () => request('/classroom/math/presets'),
  classroomMathSolve: (problem, student_answer = '') =>
    request('/classroom/math/solve', { method: 'POST', body: JSON.stringify({ problem, student_answer }) }),
  classroomSqlSetup: () => request('/classroom/sql/setup'),
  classroomSqlRun: (query, challenge_id = null) =>
    request('/classroom/sql/run', { method: 'POST', body: JSON.stringify({ query, challenge_id }) }),
  classroomSpeechPrompts: () => request('/classroom/speech/prompts'),
  classroomSpeechAnalyze: (transcript, duration_sec, prompt_title) =>
    request('/classroom/speech/analyze', { method: 'POST', body: JSON.stringify({ transcript, duration_sec, prompt_title }) }),
  classroomHistory: () => request('/classroom/history'),

  // KLH-AI Tutor (Problem 4: Teach Mode, Course Q&A, Eval, JWT Auth, Faculty & Admin)
  tutorLogin: (email, password) =>
    request('/tutor/auth/login', { method: 'POST', body: JSON.stringify({ email, password }) }),
  tutorCourses: () => request('/tutor/courses'),
  tutorEval: (courseId) => request(`/tutor/courses/${courseId}/eval`),
  tutorTeach: (course_id, topic, level = 'beginner', duration_min = 5) =>
    request('/tutor/teach', { method: 'POST', body: JSON.stringify({ course_id, topic, level, duration_min }) }),
  tutorQa: (course_id, question) =>
    request('/tutor/qa', { method: 'POST', body: JSON.stringify({ course_id, question }) }),
  tutorPublish: (lesson_id, course_id, deck, token) =>
    request('/tutor/faculty/publish', {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
      body: JSON.stringify({ lesson_id, course_id, deck }),
    }),
  tutorFacultyAnalytics: (token) =>
    request('/tutor/faculty/analytics', { headers: { Authorization: `Bearer ${token}` } }),
  tutorUploadPack: (file, token) => {
    const fd = new FormData();
    fd.append('file', file);
    return request('/tutor/courses/upload-pack', {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
      body: fd,
    });
  },
  tutorKillSwitch: (enabled, token) =>
    request('/tutor/admin/kill-switch', {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
      body: JSON.stringify({ enabled }),
    }),
  tutorTraces: (token) =>
    request('/tutor/admin/traces', { headers: { Authorization: `Bearer ${token}` } }),
  tutorMediaUrl: (path) => (path.startsWith('/api') ? path : `/api/tutor/media/${path}`),
};

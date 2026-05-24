/* ============================================
   QueryMind AI – script.js
   ============================================ */

// ── Sample Queries ──
const SAMPLES = {
  slow_select: `SELECT o.*, c.*, p.*
FROM orders o, customers c, products p
WHERE o.customer_id = c.id
AND o.status = 'pending'
ORDER BY o.created_at DESC;`,

  missing_index: `SELECT * FROM transactions
WHERE YEAR(created_at) = 2024
AND MONTH(created_at) = 6
AND user_id = 42
ORDER BY amount DESC;`,

  cartesian: `SELECT e.name, d.department_name
FROM employees e, departments d
WHERE e.salary > 50000;`,

  subquery: `SELECT *
FROM products
WHERE id IN (
  SELECT product_id
  FROM order_items
  WHERE order_id IN (
    SELECT id FROM orders
    WHERE status = 'completed'
    AND created_at > '2024-01-01'
  )
);`,

  wildcard: `SELECT * FROM users
WHERE UPPER(email) = UPPER('john@example.com')
AND LOWER(status) != LOWER('inactive')
AND LENGTH(password) > 0
LIMIT 1000;`
};

// ── State ──
let queryHistory = JSON.parse(localStorage.getItem('qm_history') || '[]');
let lastResult = null;

// ── DOM Refs ──
const sqlInput     = document.getElementById('sqlInput');
const analyzeBtn   = document.getElementById('analyzeBtn');
const clearBtn     = document.getElementById('clearBtn');
const charCount    = document.getElementById('charCount');
const lineNumbers  = document.getElementById('lineNumbers');
const sampleSelect = document.getElementById('sampleSelect');
const aiLoader     = document.getElementById('aiLoader');
const resultsGrid  = document.getElementById('resultsGrid');
const errorCard    = document.getElementById('errorCard');
const themeToggle  = document.getElementById('themeToggle');
const historyBtn   = document.getElementById('historyBtn');
const historyDrawer= document.getElementById('historyDrawer');
const historyOverlay= document.getElementById('historyOverlay');
const closeHistory = document.getElementById('closeHistory');
const historyList  = document.getElementById('historyList');
const clearHistoryBtn = document.getElementById('clearHistoryBtn');
const copyBtn      = document.getElementById('copyBtn');
const copyText     = document.getElementById('copyText');
const downloadBtn  = document.getElementById('downloadBtn');

// ── Theme Toggle ──
function applyTheme(isDark) {
  document.body.classList.toggle('light', !isDark);
  document.getElementById('themeIcon').innerHTML = isDark
    ? '<path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/>'
    : '<circle cx="12" cy="12" r="5"/><line x1="12" y1="1" x2="12" y2="3"/><line x1="12" y1="21" x2="12" y2="23"/><line x1="4.22" y1="4.22" x2="5.64" y2="5.64"/><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"/><line x1="1" y1="12" x2="3" y2="12"/><line x1="21" y1="12" x2="23" y2="12"/><line x1="4.22" y1="19.78" x2="5.64" y2="18.36"/><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"/>';
}

let isDarkMode = localStorage.getItem('qm_theme') !== 'light';
applyTheme(isDarkMode);

themeToggle.addEventListener('click', () => {
  isDarkMode = !isDarkMode;
  applyTheme(isDarkMode);
  localStorage.setItem('qm_theme', isDarkMode ? 'dark' : 'light');
});

// ── Line Numbers ──
function updateLineNumbers() {
  const lines = sqlInput.value.split('\n').length;
  lineNumbers.textContent = Array.from({length: lines}, (_, i) => i + 1).join('\n');
}

sqlInput.addEventListener('input', () => {
  charCount.textContent = sqlInput.value.length;
  updateLineNumbers();
});

sqlInput.addEventListener('scroll', () => {
  lineNumbers.scrollTop = sqlInput.scrollTop;
});

sqlInput.addEventListener('keydown', (e) => {
  if (e.key === 'Tab') {
    e.preventDefault();
    const start = sqlInput.selectionStart;
    const end = sqlInput.selectionEnd;
    sqlInput.value = sqlInput.value.substring(0, start) + '  ' + sqlInput.value.substring(end);
    sqlInput.selectionStart = sqlInput.selectionEnd = start + 2;
    updateLineNumbers();
  }
  if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') analyzeBtn.click();
});

// ── Sample Selector ──
sampleSelect.addEventListener('change', () => {
  if (sampleSelect.value && SAMPLES[sampleSelect.value]) {
    sqlInput.value = SAMPLES[sampleSelect.value];
    charCount.textContent = sqlInput.value.length;
    updateLineNumbers();
    sampleSelect.value = '';
    sqlInput.focus();
  }
});

// ── Clear ──
clearBtn.addEventListener('click', () => {
  sqlInput.value = '';
  charCount.textContent = '0';
  updateLineNumbers();
  resultsGrid.style.display = 'none';
  errorCard.style.display = 'none';
  sqlInput.focus();
});

// ── Loader Steps Animation ──
let loaderInterval = null;
function startLoaderAnimation() {
  const steps = document.querySelectorAll('.loader-step');
  let current = 0;
  steps.forEach(s => s.classList.remove('active'));
  steps[0].classList.add('active');
  loaderInterval = setInterval(() => {
    steps[current].classList.remove('active');
    current = (current + 1) % steps.length;
    steps[current].classList.add('active');
  }, 900);
}
function stopLoaderAnimation() {
  if (loaderInterval) { clearInterval(loaderInterval); loaderInterval = null; }
}

// ── Score Ring SVG Gradient Injection ──
function injectSVGGradient() {
  const svg = document.querySelector('.score-ring');
  if (!svg.querySelector('defs')) {
    const defs = document.createElementNS('http://www.w3.org/2000/svg', 'defs');
    defs.innerHTML = `
      <linearGradient id="ringGrad" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#60a5fa"/>
        <stop offset="100%" stop-color="#a78bfa"/>
      </linearGradient>`;
    svg.prepend(defs);
  }
}

// ── Render Results ──
function renderResults(data) {
  lastResult = data;
  const score = Math.max(0, Math.min(100, parseInt(data.performance_score) || 0));

  // Score ring
  injectSVGGradient();
  const circumference = 2 * Math.PI * 50; // r=50
  const offset = circumference - (score / 100) * circumference;
  const ring = document.getElementById('scoreRingFill');
  ring.setAttribute('stroke-dasharray', circumference);
  ring.setAttribute('stroke-dashoffset', circumference);
  setTimeout(() => ring.setAttribute('stroke-dashoffset', offset), 100);

  document.getElementById('scoreNum').textContent = score;
  document.getElementById('scoreBar').style.width = score + '%';

  // Score badge
  const badge = document.getElementById('scoreBadge');
  const label = data.score_label || (score >= 85 ? 'Excellent' : score >= 65 ? 'Good' : score >= 40 ? 'Fair' : 'Poor');
  badge.textContent = label;
  badge.className = 'score-badge ' + label.toLowerCase();

  // Improvement
  const imp = document.getElementById('scoreImprovement');
  imp.textContent = data.estimated_improvement || '';

  // Problems
  const pList = document.getElementById('problemsList');
  const problems = data.problems || [];
  document.getElementById('problemCount').textContent = problems.length;
  pList.innerHTML = problems.length ? problems.map(p => `
    <div class="problem-item ${p.severity || 'medium'}">
      <span class="problem-sev ${p.severity || 'medium'}">${p.severity || 'medium'}</span>
      <div class="problem-body">
        <div class="problem-title">${escHtml(p.title || '')}</div>
        <div class="problem-desc">${escHtml(p.description || '')}</div>
      </div>
    </div>`).join('') : '<div class="problem-item low"><span class="problem-sev low">info</span><div class="problem-body"><div class="problem-title">No major issues found</div><div class="problem-desc">Your query looks clean!</div></div></div>';

  // Suggestions
  const sList = document.getElementById('suggestionsList');
  const sugs = data.suggestions || [];
  sList.innerHTML = sugs.length ? sugs.map(s => `
    <div class="suggestion-item">
      <span class="sug-icon">${s.icon || '💡'}</span>
      <div class="sug-body">
        <div class="sug-title">${escHtml(s.title || '')}</div>
        <div class="sug-detail">${escHtml(s.detail || '')}</div>
      </div>
    </div>`).join('') : '<div class="suggestion-item"><span class="sug-icon">✅</span><div class="sug-body"><div class="sug-title">Query is already optimized</div><div class="sug-detail">No further suggestions at this time.</div></div></div>';

  // Optimized query
  document.getElementById('optimizedQuery').querySelector('code').textContent = data.optimized_query || '';

  // Explanation
  document.getElementById('explainText').textContent = data.explanation || '';
  const tb = document.getElementById('queryTypeBadge');
  tb.textContent = (data.query_type || 'SQL') + ' Query';

  // Show
  resultsGrid.style.display = 'grid';
  errorCard.style.display = 'none';
  setTimeout(() => resultsGrid.scrollIntoView({ behavior: 'smooth', block: 'start' }), 100);
}

// ── Analyze ──
analyzeBtn.addEventListener('click', async () => {
  const query = sqlInput.value.trim();
  if (!query) {
    sqlInput.focus();
    sqlInput.style.boxShadow = '0 0 0 2px rgba(248,113,113,0.5)';
    setTimeout(() => sqlInput.style.boxShadow = '', 1000);
    return;
  }

  // Loading state
  analyzeBtn.disabled = true;
  analyzeBtn.querySelector('.btn-text').style.display = 'none';
  analyzeBtn.querySelector('.btn-loading').style.display = 'flex';
  aiLoader.style.display = 'flex';
  resultsGrid.style.display = 'none';
  errorCard.style.display = 'none';
  startLoaderAnimation();

  try {
    const res = await fetch('/analyze', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ query })
    });

    const data = await res.json();

    if (!res.ok || data.error) {
      throw new Error(data.error || 'Server error');
    }

    renderResults(data);
    saveToHistory(query, data);

  } catch (err) {
    errorCard.style.display = 'block';
    document.getElementById('errorMsg').textContent = err.message || 'Analysis failed. Please check your API key and try again.';
    resultsGrid.style.display = 'none';
  } finally {
    stopLoaderAnimation();
    aiLoader.style.display = 'none';
    analyzeBtn.disabled = false;
    analyzeBtn.querySelector('.btn-text').style.display = 'flex';
    analyzeBtn.querySelector('.btn-loading').style.display = 'none';
  }
});

// ── Copy Button ──
copyBtn.addEventListener('click', async () => {
  const code = document.getElementById('optimizedQuery').querySelector('code').textContent;
  if (!code) return;
  try {
    await navigator.clipboard.writeText(code);
    copyText.textContent = 'Copied!';
    copyBtn.style.borderColor = 'var(--green)';
    copyBtn.style.color = 'var(--green)';
    setTimeout(() => {
      copyText.textContent = 'Copy';
      copyBtn.style.borderColor = '';
      copyBtn.style.color = '';
    }, 2000);
  } catch {}
});

// ── Download Report ──
downloadBtn.addEventListener('click', () => {
  if (!lastResult) return;
  const r = lastResult;
  const query = sqlInput.value;
  const ts = new Date().toLocaleString();
  const content = `QueryMind AI – Optimization Report
Generated: ${ts}
${'═'.repeat(60)}

ORIGINAL QUERY
${'─'.repeat(40)}
${query}

PERFORMANCE SCORE: ${r.performance_score}/100 (${r.score_label || ''})
ESTIMATED IMPROVEMENT: ${r.estimated_improvement || 'N/A'}

PROBLEMS DETECTED
${'─'.repeat(40)}
${(r.problems || []).map((p, i) => `${i+1}. [${(p.severity||'').toUpperCase()}] ${p.title}\n   ${p.description}`).join('\n')}

OPTIMIZATION SUGGESTIONS
${'─'.repeat(40)}
${(r.suggestions || []).map((s, i) => `${i+1}. ${s.title}\n   ${s.detail}`).join('\n')}

OPTIMIZED QUERY
${'─'.repeat(40)}
${r.optimized_query || ''}

EXPLANATION
${'─'.repeat(40)}
${r.explanation || ''}

${'═'.repeat(60)}
QueryMind AI · Powered by Google Gemini`;

  const blob = new Blob([content], { type: 'text/plain' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = `querymind-report-${Date.now()}.txt`;
  a.click(); URL.revokeObjectURL(url);
});

// ── History ──
function saveToHistory(query, data) {
  const item = {
    id: Date.now(),
    query: query.substring(0, 120),
    score: data.performance_score,
    label: data.score_label || '',
    ts: new Date().toLocaleString()
  };
  queryHistory.unshift(item);
  if (queryHistory.length > 20) queryHistory = queryHistory.slice(0, 20);
  localStorage.setItem('qm_history', JSON.stringify(queryHistory));
  renderHistory();
}

function renderHistory() {
  if (!queryHistory.length) {
    historyList.innerHTML = '<div class="history-empty">No queries analyzed yet.<br/>Your history will appear here.</div>';
    return;
  }
  historyList.innerHTML = queryHistory.map(item => `
    <div class="history-item" data-id="${item.id}" onclick="loadHistoryItem(${item.id})">
      <div class="history-sql">${escHtml(item.query)}</div>
      <div class="history-meta">
        <span>${item.ts}</span>
        <span class="history-score">Score: ${item.score}/100</span>
      </div>
    </div>`).join('');
}

window.loadHistoryItem = (id) => {
  const item = queryHistory.find(h => h.id === id);
  if (item) {
    sqlInput.value = item.query;
    charCount.textContent = item.query.length;
    updateLineNumbers();
    closeHistoryDrawer();
  }
};

historyBtn.addEventListener('click', () => {
  renderHistory();
  historyDrawer.classList.add('open');
  historyOverlay.classList.add('open');
});

function closeHistoryDrawer() {
  historyDrawer.classList.remove('open');
  historyOverlay.classList.remove('open');
}
closeHistory.addEventListener('click', closeHistoryDrawer);
historyOverlay.addEventListener('click', closeHistoryDrawer);

clearHistoryBtn.addEventListener('click', () => {
  queryHistory = [];
  localStorage.removeItem('qm_history');
  renderHistory();
});

// ── Escape HTML ──
function escHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

// ── Init ──
updateLineNumbers();
renderHistory();

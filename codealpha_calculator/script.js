const display = document.getElementById('display');
const expressionEl = document.getElementById('expression');
const historyList = document.getElementById('history-list');
const historyPanel = document.getElementById('history-panel');

let history = [];
let justCalculated = false;

// ---- Core input handling ----

function appendValue(input) {
  if (justCalculated) {
    // Start a fresh expression after '=' unless chaining with an operator
    const isOperator = ['+', '-', '*', '/', '%'].includes(input);
    if (!isOperator) display.value = '';
    justCalculated = false;
  }
  display.value += input;
  flashOperator(input);
  updateExpressionPreview();
}

function clearDisplay() {
  display.value = '';
  expressionEl.innerHTML = '&nbsp;';
  display.classList.remove('error');
  justCalculated = false;
}

function deleteLast() {
  display.value = display.value.toString().slice(0, -1);
  updateExpressionPreview();
}

function toggleSign() {
  const match = display.value.match(/(-?\d+\.?\d*)$/);
  if (!match) return;
  const num = match[0];
  const start = match.index;
  const toggled = num.startsWith('-') ? num.slice(1) : '-' + num;
  display.value = display.value.slice(0, start) + toggled;
}

function updateExpressionPreview() {
  const readable = display.value
    .replace(/\*/g, ' \u00d7 ')
    .replace(/\//g, ' \u00f7 ')
    .replace(/-/g, ' \u2212 ')
    .replace(/\+/g, ' + ');
  expressionEl.textContent = readable || '\u00a0';
}

function calculate() {
  if (!display.value) return;
  try {
    const expr = display.value;
    const result = Function(`"use strict"; return (${expr})`)();

    if (typeof result !== 'number' || !isFinite(result)) {
      throw new Error('Invalid result');
    }

    const formatted = Number.isInteger(result)
      ? result.toString()
      : parseFloat(result.toFixed(8)).toString();

    expressionEl.textContent = expr.replace(/\*/g, ' \u00d7 ').replace(/\//g, ' \u00f7 ') + ' =';
    display.value = formatted;
    addToHistory(expr, formatted);
    justCalculated = true;

    document.body.classList.remove('pulse');
    void document.body.offsetWidth;
    document.body.classList.add('pulse');
  } catch (error) {
    display.value = 'Error';
    display.classList.add('error');
    setTimeout(() => {
      display.classList.remove('error');
      clearDisplay();
    }, 1200);
  }
}

// ---- History ----

function addToHistory(expr, result) {
  history.unshift({ expr, result });
  if (history.length > 20) history.pop();
  renderHistory();
}

function renderHistory() {
  if (history.length === 0) {
    historyList.innerHTML = '<li class="history-empty">No calculations yet</li>';
    return;
  }
  historyList.innerHTML = history
    .map(
      (h, i) =>
        `<li onclick="reuseHistory(${i})"><span class="expr">${h.expr
          .replace(/\*/g, '\u00d7')
          .replace(/\//g, '\u00f7')}</span><span class="result">${h.result}</span></li>`
    )
    .join('');
}

function reuseHistory(index) {
  display.value = history[index].result;
  updateExpressionPreview();
  justCalculated = false;
}

function clearHistory() {
  history = [];
  renderHistory();
}

function toggleHistory() {
  historyPanel.classList.toggle('open');
}

// ---- Copy result ----

function copyResult() {
  if (!display.value) return;
  const btn = document.getElementById('copy-btn');
  navigator.clipboard?.writeText(display.value).then(() => {
    btn.classList.add('copied');
    setTimeout(() => btn.classList.remove('copied'), 900);
  }).catch(() => {});
}

// ---- Theme ----

function toggleTheme() {
  const current = document.documentElement.getAttribute('data-theme');
  const next = current === 'light' ? 'dark' : 'light';
  document.documentElement.setAttribute('data-theme', next);
}

// ---- Visual feedback: operator highlight + button ripple ----

function flashOperator(input) {
  document.querySelectorAll('.btn.operator').forEach((b) => b.classList.remove('active'));
  if (['+', '-', '*', '/', '%'].includes(input)) {
    const btns = Array.from(document.querySelectorAll('.btn.operator'));
    const symbolMap = { '/': '\u00f7', '*': '\u00d7', '-': '\u2212', '+': '+', '%': '%' };
    const target = btns.find((b) => b.textContent.trim() === symbolMap[input]);
    if (target) {
      target.classList.add('active');
      setTimeout(() => target.classList.remove('active'), 180);
    }
  }
}

function addRipple(btn, x, y) {
  const rect = btn.getBoundingClientRect();
  const ripple = document.createElement('span');
  const size = Math.max(rect.width, rect.height);
  ripple.className = 'ripple';
  ripple.style.width = ripple.style.height = `${size}px`;
  ripple.style.left = `${(x ?? rect.width / 2) - size / 2}px`;
  ripple.style.top = `${(y ?? rect.height / 2) - size / 2}px`;
  btn.appendChild(ripple);
  setTimeout(() => ripple.remove(), 500);
}

document.querySelectorAll('.btn').forEach((btn) => {
  btn.addEventListener('click', (e) => {
    addRipple(btn, e.offsetX, e.offsetY);
  });
});

// ---- Keyboard support ----

document.addEventListener('keydown', (event) => {
  const key = event.key;

  if ((key >= '0' && key <= '9') || ['+', '-', '*', '/', '.', '%'].includes(key)) {
    appendValue(key);
  } else if (key === 'Enter' || key === '=') {
    event.preventDefault();
    calculate();
  } else if (key === 'Backspace') {
    deleteLast();
  } else if (key === 'Escape') {
    clearDisplay();
  }
});
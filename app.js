// ============== CONFIG ==============
const API_KEY = "AIzaSyCyhF__jK6nZMUEqfzr4qOJPoHed9NLywc"; // Gemini API key
const MODEL = "gemini-1.5-flash-latest";

// ============== HELPERS ==============
const el = (sel, root = document) => root.querySelector(sel);
const messagesEl = el('#messages');
const welcomeEl = el('#welcome');
const promptEl = el('#prompt');
const formEl = el('#composer');

function createMsg({ role, html }) {
  const row = document.createElement('div');
  row.className = `msg ${role === 'user' ? 'user' : 'ai'}`;

  const avatar = document.createElement('div');
  avatar.className = 'avatar';
  avatar.innerHTML = role === 'user'
    ? '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M12 12a5 5 0 100-10 5 5 0 000 10zM3 21a9 9 0 0118 0" stroke="white" stroke-width="1.5"/></svg>'
    : '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M4 12a8 8 0 1116 0v4.5a2.5 2.5 0 01-5 0V12a3 3 0 00-6 0v4.5a2.5 2.5 0 01-5 0V12z" stroke="white" stroke-width="1.5"/></svg>';

  const bubble = document.createElement('div');
  bubble.className = `bubble ${role === 'user' ? 'user' : 'ai'}`;
  bubble.innerHTML = html;

  if (role === 'user') {
    row.appendChild(bubble); row.appendChild(avatar);
  } else {
    row.appendChild(avatar); row.appendChild(bubble);
  }
  return { row, bubble };
}

function addTyping() {
  const { row, bubble } = createMsg({
    role: 'ai',
    html: '<span class="typing"><span></span><span></span><span></span></span>'
  });
  messagesEl.appendChild(row);
  scrollBottom();
  return { row, bubble };
}

function scrollBottom() {
  messagesEl.parentElement.scrollTop = messagesEl.parentElement.scrollHeight;
}

function sanitize(text) {
  return text.replace(/[&<>\"]/g,
    s => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[s]));
}

// ============== AI CALL ==============
async function callGemini(prompt) {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent?key=${encodeURIComponent(API_KEY)}`;
  const body = {
    contents: [{ role: 'user', parts: [{ text: prompt }]}],
    generationConfig: { temperature: 0.7, topP: 0.95, maxOutputTokens: 1024 }
  };
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body)
  });
  if (!res.ok) {
    const msg = await res.text();
    throw new Error(`API error ${res.status}: ${msg}`);
  }
  const data = await res.json();
  return data?.candidates?.[0]?.content?.parts?.map(p => p.text).join('\n') || 'No response.';
}

// ============== APP LOGIC ==============
let sentFirst = false;
function hideWelcome() {
  if (!sentFirst && welcomeEl) {
    welcomeEl.style.display = 'none';
    sentFirst = true;
  }
}

async function handleSend(e) {
  e?.preventDefault();
  const prompt = promptEl.value.trim();
  if (!prompt) return;

  hideWelcome();

  // User bubble
  const userMsg = createMsg({ role: 'user', html: sanitize(prompt) });
  messagesEl.appendChild(userMsg.row);
  promptEl.value = '';
  promptEl.style.height = '46px';
  scrollBottom();

  // Typing bubble
  const typing = addTyping();

  try {
    const aiText = await callGemini(prompt);
    typing.bubble.innerText = aiText;
  } catch (err) {
    console.error(err);
    typing.bubble.innerHTML = `<strong>Oops.</strong> ${sanitize(err.message)}<br/><small style="color:#c4b5fd;opacity:.8">Tip: Using API keys in the browser can expose them. Consider a small server proxy.</small>`;
  } finally {
    scrollBottom();
  }
}

// Autosize textarea
promptEl.addEventListener('input', () => {
  promptEl.style.height = 'auto';
  promptEl.style.height = Math.min(promptEl.scrollHeight, 120) + 'px';
});

formEl.addEventListener('submit', handleSend);

// Send with Ctrl/Cmd+Enter
promptEl.addEventListener('keydown', (e) => {
  if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
    handleSend(e);
  }
});

// Focus input on load
window.addEventListener('load', () => promptEl.focus());

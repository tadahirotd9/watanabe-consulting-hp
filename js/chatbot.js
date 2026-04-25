/* ===== AIチャットボット（サーバーサイドプロキシ経由）=====
 *
 * APIキーは api/chat.js（Vercelサーバーレス関数）で管理します。
 * フロントエンドにキーは一切含まれません。
 *
 * ローカル開発時は静的サーバーのため /api/chat は動作しません。
 * Vercel にデプロイすると自動的に有効になります。
 * ===================================== */

const CHAT_ENDPOINT = '/api/chat';

/* ===== DOM参照 ===== */
const trigger   = document.getElementById('chatbotTrigger');
const panel     = document.getElementById('chatbotPanel');
const messages  = document.getElementById('chatMessages');
const input     = document.getElementById('chatInput');
const sendBtn   = document.getElementById('chatSend');
const apiNotice = document.getElementById('apiNotice');

/* ===== 会話履歴 ===== */
const history = [];

/* ===== パネル開閉 ===== */
let isOpen = false;

trigger.addEventListener('click', () => {
  isOpen = !isOpen;
  trigger.classList.toggle('open', isOpen);
  panel.classList.toggle('open', isOpen);

  if (isOpen && messages.children.length === 0) {
    addBotMessage('こんにちは！ワタナベコンサルティングへようこそ。\nDX・AI活用・IT戦略・経営改善など、お気軽にご質問ください。');
  }

  if (isOpen) setTimeout(() => input.focus(), 300);
});

/* ===== 入力制御 ===== */
input.addEventListener('input', () => {
  sendBtn.disabled = input.value.trim() === '';
  input.style.height = 'auto';
  input.style.height = Math.min(input.scrollHeight, 100) + 'px';
});

input.addEventListener('keydown', (e) => {
  if (e.key === 'Enter' && !e.shiftKey) {
    e.preventDefault();
    if (!sendBtn.disabled) handleSend();
  }
});

sendBtn.addEventListener('click', handleSend);

/* ===== メッセージ送信処理 ===== */
async function handleSend() {
  const text = input.value.trim();
  if (!text) return;

  addUserMessage(text);
  history.push({ role: 'user', content: text });
  input.value = '';
  input.style.height = 'auto';
  sendBtn.disabled = true;

  const typingEl = addTyping();

  try {
    const res = await fetch(CHAT_ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ messages: history }),
    });

    typingEl.remove();

    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err?.error || `HTTP ${res.status}`);
    }

    const data = await res.json();
    const reply = data.reply ?? '（応答を取得できませんでした）';
    history.push({ role: 'assistant', content: reply });
    addBotMessage(reply);

  } catch (err) {
    typingEl.remove();
    addBotMessage(`⚠️ エラーが発生しました: ${err.message}`);
  }
}

/* ===== UI ヘルパー ===== */
function addUserMessage(text) {
  const el = document.createElement('div');
  el.className = 'msg msg--user';
  el.innerHTML = `<div class="msg__bubble">${escapeHtml(text)}</div>`;
  messages.appendChild(el);
  scrollToBottom();
}

function addBotMessage(text) {
  const el = document.createElement('div');
  el.className = 'msg msg--bot';
  el.innerHTML = `
    <div class="msg__avatar">🤖</div>
    <div class="msg__bubble">${escapeHtml(text)}</div>
  `;
  messages.appendChild(el);
  scrollToBottom();
}

function addTyping() {
  const wrap = document.createElement('div');
  wrap.className = 'msg msg--bot';
  wrap.innerHTML = `
    <div class="msg__avatar">🤖</div>
    <div class="typing-indicator"><span></span><span></span><span></span></div>
  `;
  messages.appendChild(wrap);
  scrollToBottom();
  return wrap;
}

function scrollToBottom() {
  messages.scrollTop = messages.scrollHeight;
}

function escapeHtml(str) {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/\n/g, '<br />');
}

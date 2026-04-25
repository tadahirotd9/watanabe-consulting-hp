export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const { messages } = req.body;
  if (!Array.isArray(messages) || messages.length === 0) {
    return res.status(400).json({ error: 'messages は配列で指定してください' });
  }

  const apiKey = process.env.CLAUDE_API_KEY;
  if (!apiKey) {
    return res.status(500).json({ error: 'サーバー設定エラー: APIキーが未設定です' });
  }

  const response = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-api-key': apiKey,
      'anthropic-version': '2023-06-01',
    },
    body: JSON.stringify({
      model: 'claude-haiku-4-5-20251001',
      max_tokens: 512,
      system:
        'あなたはワタナベコンサルティングのWebサイト上で動作するAIアシスタントです。' +
        '訪問者からのDX・AI活用・IT戦略・経営改善に関する質問に、' +
        '丁寧かつ簡潔な日本語でお答えください。' +
        '具体的な料金や個別契約の話は「お問い合わせフォームからご連絡ください」と案内してください。',
      messages,
    }),
  });

  if (!response.ok) {
    const err = await response.json().catch(() => ({}));
    return res.status(response.status).json({ error: err?.error?.message ?? 'API エラー' });
  }

  const data = await response.json();
  res.status(200).json({ reply: data.content?.[0]?.text ?? '' });
}

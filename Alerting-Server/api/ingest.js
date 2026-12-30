export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).end();
  if (req.headers['x-api-key'] !== process.env.ESP_API_KEY) {
    return res.status(401).json({ error: 'Unauthorized' });
  }

  const data = req.body || {};
  const payload = { ...data, receivedAt: Date.now() };

  // 1. Store latest state in Upstash Redis (120s TTL) for live monitoring
  if (process.env.UPSTASH_REDIS_REST_URL && process.env.UPSTASH_REDIS_REST_TOKEN) {
    await fetch(process.env.UPSTASH_REDIS_REST_URL, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${process.env.UPSTASH_REDIS_REST_TOKEN}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(['SET', 'csi:latest', JSON.stringify(payload), 'EX', 120]),
    });
  }

  // 2. Dispatch alert to Telegram
  if (data.type === 'alert' && process.env.TG_BOT_TOKEN && process.env.TG_CHAT_ID) {
    const text =
      `🚨 <b>Wi-Fi CSI Alert:</b> ${data.reason || 'Presence detected'}\n` +
      `• Presence: <code>${data.presence}</code>\n` +
      `• Score: <code>${data.score}</code> (AB: ${data.scoreAB}, AR: ${data.scoreAR}, RB: ${data.scoreRB})\n` +
      `• RSSI: AB ${data.rssiAB} dBm | AR ${data.rssiAR} dBm | RB ${data.rssiRB} dBm\n` +
      `• Node B: ${data.nodeBOnline ? '🟢 Online' : '🔴 Offline'}`;

    await fetch(`https://api.telegram.org/bot${process.env.TG_BOT_TOKEN}/sendMessage`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        chat_id: process.env.TG_CHAT_ID,
        text,
        parse_mode: 'HTML',
      }),
    });
  }

  return res.status(200).json({ ok: true });
}

export default async function handler(req, res) {
  if (!process.env.UPSTASH_REDIS_REST_URL || !process.env.UPSTASH_REDIS_REST_TOKEN) {
    return res.status(500).json({ error: 'Upstash Redis not configured' });
  }

  const r = await fetch(`${process.env.UPSTASH_REDIS_REST_URL}/get/csi:latest`, {
    headers: { Authorization: `Bearer ${process.env.UPSTASH_REDIS_REST_TOKEN}` },
  });
  const { result } = await r.json();
  if (!result) return res.status(200).json({ online: false });

  const latest = JSON.parse(result);
  const online = Date.now() - latest.receivedAt < 15000;
  return res.status(200).json({ online, ...latest });
}

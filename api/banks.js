export default async function handler(req, res) {
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    return res.status(405).json({ error: 'Method not allowed' });
  }
  const secret = process.env.PAYSTACK_SECRET_KEY;
  if (!secret) return res.status(503).json({ error: 'Bank lookup is not configured yet.' });
  try {
    const response = await fetch('https://api.paystack.co/bank?country=nigeria&currency=NGN&perPage=100', {
      headers: { Authorization: `Bearer ${secret}` }
    });
    const result = await response.json();
    if (!response.ok || !result.status) {
      return res.status(response.status || 502).json({ error: 'Could not load banks from Paystack.' });
    }
    const banks = (result.data || [])
      .filter(bank => bank.active !== false && bank.code && bank.name && (!bank.type || bank.type === 'nuban'))
      .map(({ name, code }) => ({ name, code }));
    return res.status(200).json({ banks });
  } catch {
    return res.status(502).json({ error: 'Bank service is temporarily unavailable.' });
  }
}

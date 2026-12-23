export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ error: 'Method not allowed' });
  }
  const secret = process.env.PAYSTACK_SECRET_KEY;
  if (!secret) return res.status(503).json({ error: 'Bank lookup is not configured yet.' });
  const accountNumber = String(req.body?.account_number || '');
  const bankCode = String(req.body?.bank_code || '');
  if (!/^\d{10}$/.test(accountNumber) || !/^\d{2,6}$/.test(bankCode)) {
    return res.status(400).json({ error: 'Enter a valid 10-digit account number and select a bank.' });
  }
  try {
    const params = new URLSearchParams({ account_number: accountNumber, bank_code: bankCode });
    const response = await fetch(`https://api.paystack.co/bank/resolve?${params}`, {
      headers: { Authorization: `Bearer ${secret}` }
    });
    const result = await response.json();
    if (!response.ok || !result.status || !result.data?.account_name) {
      const message = result.message || 'We could not find that account. Check the bank and account number.';
      if (/daily limit|limit.*exceed|exceeded.*limit/i.test(message)) {
        return res.status(429).json({ code: 'BANK_LOOKUP_LIMIT', error: message });
      }
      return res.status(422).json({ error: message });
    }
    return res.status(200).json({
      account_number: result.data.account_number,
      account_name: result.data.account_name
    });
  } catch {
    return res.status(502).json({ error: 'Account verification is temporarily unavailable. Please try again.' });
  }
}

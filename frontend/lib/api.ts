const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000';

async function request(path: string, options: RequestInit = {}) {
  const res = await fetch(`${API_BASE}${path}`, {
    headers: {
      'Content-Type': 'application/json',
      ...options.headers,
    },
    ...options,
  });

  if (!res.ok) {
    const error = await res.json().catch(() => ({}));
    throw new Error(error.error?.message || `Request failed: ${res.status}`);
  }

  return res.json();
}

export const api = {
  getCategories: () => request('/api/public/categories'),
  getBrands: (params?: { category?: string; search?: string }) => {
    const searchParams = new URLSearchParams();
    if (params?.category) searchParams.set('category', params.category);
    if (params?.search) searchParams.set('search', params.search);
    return request(`/api/public/brands?${searchParams.toString()}`);
  },
  getBrand: (slug: string) => request(`/api/public/brands/${slug}`),
  getATH: () => request('/api/public/ath'),
  getAuctionStatus: (id: string) => request(`/api/bids/auctions/${id}`),
  search: (q: string) => request(`/api/public/search?q=${encodeURIComponent(q)}`),
  getWeeklyLeaderboard: (weekStart: string) =>
    request(`/api/public/leaderboard/weekly/${weekStart}`),
  placeBid: (body: { auctionId: string; campaignId?: string; amountPaise: number }) =>
    request('/api/bids/place', {
      method: 'POST',
      body: JSON.stringify(body),
    }),
  getCampaigns: () => request('/api/campaigns'),
  createCampaign: (body: Record<string, unknown>) =>
    request('/api/campaigns', { method: 'POST', body: JSON.stringify(body) }),
  getPaymentHistory: () => request('/api/advertiser/payments'),
  submitKYC: (body: Record<string, unknown>) =>
    request('/api/advertiser/kyc', { method: 'POST', body: JSON.stringify(body) }),
};
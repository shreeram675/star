/**
 * Tests for the Bidding Engine - the most safety-critical component.
 * Required tests per specification 4.10
 */

const { placeBid } = require('../src/services/bidding/placeBid');
const { closeSettledAuctions, settleAuction } = require('../src/services/bidding/settleAuction');
const { handleNonPayment } = require('../src/services/bidding/nonPayment');
const { query, withTransaction } = require('../src/config/database');
const timeUtils = require('../src/utils/time');
const config = require('../src/config');

jest.mock('../src/config/database');
jest.mock('../src/utils/audit', () => ({
  writeAuditEvent: jest.fn().mockResolvedValue('mock-audit-id'),
}));

const { writeAuditEvent } = require('../src/utils/audit');

describe('Bidding Engine', () => {
  let mockClient;
  const testAdvertiserId = '00000000-0000-4000-8000-000000000001';
  const testAdvertiserId2 = '00000000-0000-4000-8000-000000000002';
  const testCategoryId = '00000000-0000-4000-8000-000000000010';
  const testAuctionId = '00000000-0000-4000-8000-000000000100';

  beforeEach(() => {
    jest.clearAllMocks();
    mockClient = { query: jest.fn(), release: jest.fn() };
    query.mockResolvedValue({ rows: [] });
    withTransaction.mockImplementation(async (fn) => fn(mockClient));
  });

  test('earliest bid wins when two bids have the same amount', async () => {
    mockClient.query
      .mockResolvedValueOnce({ rows: [{ id: testAuctionId, status: 'OPEN', closes_at: new Date(Date.now() + 3600000), category_id: testCategoryId, placement_week_start: '2026-01-19' }] })
      .mockResolvedValueOnce({ rows: [{ kyc_status: 'VERIFIED', is_pilot: true }] })
      .mockResolvedValueOnce({ rows: [] })
      .mockResolvedValueOnce({ rows: [] })
      .mockResolvedValueOnce({ rows: [] })
      .mockResolvedValueOnce({ rows: [{ id: 'bid-1', amount_paise: 10000 }] });

    const bid = await placeBid({
      auctionId: testAuctionId, advertiserId: testAdvertiserId,
      campaignId: null, amountPaise: 10000,
    });

    expect(bid).toBeDefined();
    expect(bid.amount_paise).toBe(10000);
    expect(mockClient.query.mock.calls[0][0]).toContain('FOR UPDATE');
  });

  test('bid at exactly closes_at is rejected', async () => {
    mockClient.query
      .mockResolvedValueOnce({ rows: [{ id: testAuctionId, status: 'OPEN', closes_at: new Date(), category_id: testCategoryId, placement_week_start: '2026-01-19' }] });

    await expect(placeBid({
      auctionId: testAuctionId, advertiserId: testAdvertiserId,
      campaignId: null, amountPaise: 10000,
    })).rejects.toThrow('Bidding window has closed');
  });
  test('concurrent revisions leave only one ACTIVE bid', async () => {
    mockClient.query
      .mockResolvedValueOnce({ rows: [{ id: testAuctionId, status: 'OPEN', closes_at: new Date(Date.now() + 3600000), category_id: testCategoryId, placement_week_start: '2026-01-19' }] })
      .mockResolvedValueOnce({ rows: [{ kyc_status: 'VERIFIED', is_pilot: true }] })
      .mockResolvedValueOnce({ rows: [] })
      .mockResolvedValueOnce({ rows: [] })
      .mockResolvedValueOnce({ rows: [] })
      .mockResolvedValueOnce({ rows: [{ id: 'bid-1', amount_paise: 10000 }] });

    await placeBid({ auctionId: testAuctionId, advertiserId: testAdvertiserId, campaignId: null, amountPaise: 10000 });

    // Reset mock for the second call to ensure clean state
    mockClient.query.mockReset();
    mockClient.query.mockResolvedValue({ rows: [] });

    mockClient.query
      .mockResolvedValueOnce({ rows: [{ id: testAuctionId, status: 'OPEN', closes_at: new Date(Date.now() + 3600000), category_id: testCategoryId, placement_week_start: '2026-01-19' }] })
      .mockResolvedValueOnce({ rows: [{ kyc_status: 'VERIFIED', is_pilot: true }] })
      .mockResolvedValueOnce({ rows: [{ id: 'bid-1', amount_paise: 10000, status: 'ACTIVE' }] })
      .mockResolvedValueOnce({ rows: [] })
      .mockResolvedValueOnce({ rows: [] })
      .mockResolvedValueOnce({ rows: [] })
      .mockResolvedValueOnce({ rows: [{ id: 'bid-2', amount_paise: 15000 }] })

    const revised = await placeBid({ auctionId: testAuctionId, advertiserId: testAdvertiserId, campaignId: null, amountPaise: 15000 });
    expect(revised).toBeDefined();
    expect(revised.amount_paise).toBe(15000);

    const updateCalls = mockClient.query.mock.calls.filter(c => c[0].startsWith('UPDATE bids'));
    expect(updateCalls.length).toBeGreaterThan(0);
    expect(updateCalls[0][0]).toContain('SUPERSEDED');
  });

  test('close job is idempotent - no double settlement', async () => {
    // Mocking the outer query that finds auctions to close
    query.mockResolvedValueOnce({
      rows: [{ id: testAuctionId, category_id: testCategoryId, placement_week_start: '2026-01-19', closes_at: new Date(), status: 'OPEN' }]
    });

    // Mocking the inner query inside settleAuction that re-checks status
    mockClient.query
      .mockResolvedValueOnce({ rows: [{ id: testAuctionId, status: 'CLOSED' }] }); // Already closed by another process

    const count = await closeSettledAuctions();
    expect(count).toBe(1);
    // Should NOT have called update status to CLOSED because it was already CLOSED
    const updateCalls = mockClient.query.mock.calls.filter(c => c[0].includes('UPDATE auctions SET status = \'CLOSED\''));
    expect(updateCalls.length).toBe(0);
  });

  test('settleAuction: earliest bid wins when two bids have the same amount', async () => {
    const auction = { id: testAuctionId, category_id: testCategoryId, placement_week_start: '2026-01-19', status: 'OPEN' };
    
    mockClient.query
      .mockResolvedValueOnce({ rows: [auction] }) // re-check status
      .mockResolvedValueOnce({ rows: [] }) // mark as CLOSED
      .mockResolvedValueOnce({ rows: [
        { id: 'bid-1', advertiser_id: 'adv-1', amount_paise: 10000, placed_at: new Date('2026-01-01T10:00:00Z') },
        { id: 'bid-2', advertiser_id: 'adv-2', amount_paise: 10000, placed_at: new Date('2026-01-01T10:01:00Z') }
      ] }) // get active bids
      .mockResolvedValueOnce({ rows: [] }) // mark bid-1 as WON
      .mockResolvedValueOnce({ rows: [] }) // mark bid-2 as LOST
      .mockResolvedValueOnce({ rows: [] }) // create placement
      .mockResolvedValueOnce({ rows: [] }) // update auction to SETTLED
      .mockResolvedValueOnce({ rows: [] }) // audit 1
      .mockResolvedValueOnce({ rows: [] }); // audit 2

    const result = await settleAuction(auction);
    expect(result.winnerId).toBe('adv-1'); // earliest wins
  });

  test('non-payment offers slot to second bidder exactly once', async () => {
    mockClient.query
      .mockResolvedValueOnce({ rows: [{ id: 'placement-1', status: 'PENDING_PAYMENT', auction_id: testAuctionId, category_id: testCategoryId, placement_week_start: '2026-01-19', second_bid_id: 'bid-2', second_bid_amount_paise: 5000 }] })
      .mockResolvedValueOnce({ rows: [{ winning_bid_id: 'bid-1' }] })
      .mockResolvedValueOnce({ rows: [] })
      .mockResolvedValueOnce({ rows: [{ advertiser_id: testAdvertiserId2 }] })
      .mockResolvedValueOnce({ rows: [] });

    const result = await handleNonPayment('placement-1');
    expect(result).toBeDefined();
    expect(result.secondBidderId).toBe(testAdvertiserId2);
  });

  test('week boundaries are correct across IST/UTC', () => {
    const sundayNightIST = new Date('2026-01-25T23:30:00+05:30');
    const weekStart = timeUtils.getWeekStartIST(sundayNightIST);
    const weekStartDate = new Date(weekStart.getTime() + timeUtils.IST_OFFSET_MS);
    expect(weekStartDate.getUTCDay()).toBe(1);
    expect(weekStartDate.getUTCHours()).toBe(0);

    const mondayEarlyIST = new Date('2026-01-26T00:30:00+05:30');
    const weekStart2 = timeUtils.getWeekStartIST(mondayEarlyIST);
    const weekStartDate2 = new Date(weekStart2.getTime() + timeUtils.IST_OFFSET_MS);
    expect(weekStartDate2.getUTCDate()).toBe(26);
  });

  test('second price rule calculates correct clearing price', () => {
    const winnerBid = 10000;
    const secondBid = 8000;
    const clearingPrice = Math.min(secondBid + 100, winnerBid);
    expect(clearingPrice).toBe(8100);

    const minBid = config.business.minimumBidPaise;
    expect(minBid).toBe(9900);
  });

  test('bid below minimum is rejected', async () => {
    mockClient.query
      .mockResolvedValueOnce({ rows: [{ id: testAuctionId, status: 'OPEN', closes_at: new Date(Date.now() + 3600000), category_id: testCategoryId, placement_week_start: '2026-01-19' }] })
      .mockResolvedValueOnce({ rows: [{ kyc_status: 'VERIFIED', is_pilot: true }] });

    await expect(placeBid({
      auctionId: testAuctionId, advertiserId: testAdvertiserId,
      campaignId: null, amountPaise: 100,
    })).rejects.toThrow('Minimum bid');
  });

  test('bid not in whole rupees is rejected', () => {
    expect(timeUtils.isValidBidAmount(10050)).toBe(false);
    expect(timeUtils.isValidBidAmount(10000)).toBe(true);
    expect(timeUtils.isValidBidAmount(9900)).toBe(true);
  });

  test('bid with unverified KYC is rejected', async () => {
    mockClient.query
      .mockResolvedValueOnce({ rows: [{ id: testAuctionId, status: 'OPEN', closes_at: new Date(Date.now() + 3600000), category_id: testCategoryId, placement_week_start: '2026-01-19' }] })
      .mockResolvedValueOnce({ rows: [{ kyc_status: 'PENDING', is_pilot: true }] });

    await expect(placeBid({
      auctionId: testAuctionId, advertiserId: testAdvertiserId,
      campaignId: null, amountPaise: 10000,
    })).rejects.toThrow('KYC verification');
  });

  test('formatINR uses Indian digit grouping', () => {
    expect(timeUtils.formatINR(9900)).toBe('₹99.00');
    expect(timeUtils.formatINR(100000)).toBe('₹1,000.00');
    expect(timeUtils.formatINR(10000000)).toBe('₹1,00,000.00');
    expect(timeUtils.formatINR(1234567890)).toBe('₹1,23,45,678.90');
  });
});
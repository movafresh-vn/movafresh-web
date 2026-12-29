import { describe, expect, it } from 'vitest';
import { createSSRApp, h } from 'vue';
import { renderToString } from 'vue/server-renderer';
import CheckoutPayBar from '../../components/plans/checkout/CheckoutPayBar.vue';
import { setLocale } from '../i18n';
import {
  BANNED_CHANNELS,
  HARD_RULES,
  STANDARD_ORDER,
  TIERS,
  feeZoneForRoadDistance,
  tierContributionVnd,
  tierForCustomersPerTrip,
  tierHandlerVnd,
  tierSharePct,
  tierTotalVnd
} from '../data/logistics';
describe('tra cứu phí tham khảo theo cự ly đường đã đo', () => {
  it.each([
    [0, 1, 15000], [3, 1, 15000], [3.001, 2, 25000],
    [7, 2, 25000], [7.001, 3, 35000],
    [12, 3, 35000], [12.001, 4, 50000]
  ])('%s km → vùng %s', (km, id, feeVnd) => {
    expect(feeZoneForRoadDistance(km)).toMatchObject({ id, feeVnd });
  });

  it('không suy đoán cự ly thiếu hoặc không hợp lệ', () => {
    for (const distance of [null, undefined, '', '3', -1, NaN, Infinity]) {
      expect(feeZoneForRoadDistance(distance)).toBeNull();
    }
  });
});

describe('toán nấc logistics theo khách/chuyến (phương án HCM)', () => {
  it('nhân sự chia đơn = 450.000đ ÷ khách/chuyến (làm tròn trăm)', () => {
    expect(tierHandlerVnd(TIERS[0])).toBe(30000); // 450.000/15
    expect(tierHandlerVnd(TIERS[1])).toBe(18000); // 450.000/25
    expect(tierHandlerVnd(TIERS[2])).toBe(6700); // 450.000/67 = 6.716
    expect(tierHandlerVnd(TIERS[3])).toBe(3800); // 450.000/120 = 3.750
  });

  it('tổng logistics/đơn = chặng dài + thuê kho + nhân sự + chặng cuối + đóng gói', () => {
    expect(tierTotalVnd(TIERS[0])).toBe(116100); // 21.600+0+30.000+45.000+19.500
    expect(tierTotalVnd(TIERS[1])).toBe(79100); // 21.600+0+18.000+20.000+19.500
    expect(tierTotalVnd(TIERS[2])).toBe(84800); // 38.400+5.200+6.700+15.000+19.500
    expect(tierTotalVnd(TIERS[3])).toBe(68800); // 30.000+3.500+3.800+12.000+19.500
  });

  it('tỷ lệ logistics trên giá đơn 798.000đ', () => {
    expect(tierSharePct(TIERS[0])).toBe(14.5);
    expect(tierSharePct(TIERS[1])).toBe(9.9);
    expect(tierSharePct(TIERS[2])).toBe(10.6);
    expect(tierSharePct(TIERS[3])).toBe(8.6);
  });

  it('đóng góp/đơn = biên gộp ví dụ 223.400đ − tổng logistics', () => {
    expect(tierContributionVnd(TIERS[0])).toBe(107300);
    expect(tierContributionVnd(TIERS[1])).toBe(144300);
    expect(tierContributionVnd(TIERS[2])).toBe(138600);
    expect(tierContributionVnd(TIERS[3])).toBe(154600);
  });

  it('xác định nấc theo khách/chuyến, nấc C là khuyến nghị', () => {
    expect(tierForCustomersPerTrip(15)?.id).toBe('A');
    expect(tierForCustomersPerTrip(25)?.id).toBe('B');
    expect(tierForCustomersPerTrip(40)?.id).toBe('B');
    expect(tierForCustomersPerTrip(41)?.id).toBe('C');
    expect(tierForCustomersPerTrip(67)?.id).toBe('C');
    expect(tierForCustomersPerTrip(80)?.id).toBe('C');
    expect(tierForCustomersPerTrip(81)?.id).toBe('D');
    expect(tierForCustomersPerTrip(120)?.id).toBe('D');
    expect(tierForCustomersPerTrip(0)).toBeNull();
    expect(tierForCustomersPerTrip(40.5)).toBeNull();
    expect(tierForCustomersPerTrip(null)).toBeNull();
    expect(TIERS.find((t) => t.recommended)?.id).toBe('C');
  });

  it('đơn chuẩn và 6 nguyên tắc cứng', () => {
    expect(STANDARD_ORDER.pricePerWeekVnd).toBe(798000);
    expect(STANDARD_ORDER.servingsPerWeek).toBe(20);
    expect(STANDARD_ORDER.shippingWeightKg).toBe(12);
    expect(STANDARD_ORDER.shippingWeightPerServingKg).toBe(0.6);
    expect(STANDARD_ORDER.packagingVnd).toBe(19500);
    expect(HARD_RULES).toHaveLength(6);
    expect(BANNED_CHANNELS[0].name).toContain('GHTK');
  });
});

describe('checkout không tự cộng phí giao chưa được máy chủ tính', () => {
  it.each([
    ['bank_transfer_4w', false, 3600000, '3.600.000đ'],
    ['card', false, 900000, '900.000đ'],
    ['fresh_credit', true, 900000, '900.000đ'],
    ['fresh_credit', false, 1500000, '1.500.000đ']
  ])('%s hiển thị đúng số tiền máy chủ', async (method, covered, packPayVnd, amount) => {
    setLocale('vi');
    const preview = {
      gift_total_vnd: 0,
      bank_transfer_4w: { pay_vnd: 3600000 },
      card: { charge_now_vnd: 900000 },
      fresh_credit: { covered, week1_payable_vnd: 900000 }
    };
    for (const district of ['Bình Thạnh', 'Phú Nhuận', '']) {
      const app = createSSRApp({ render: () => h(CheckoutPayBar, {
        checkout: { method, district, ward: 'Thảo Điền', street: '123 đường A' },
        preview,
        packPayVnd
      }) });
      const html = await renderToString(app);
      expect(html.split('class="pay-sum"')[1]).toContain(`>${amount}</b>`);
      // fee null: ẩn dòng phí, không bịa/giải thích.
      expect(html).not.toContain('delivery-fee-line');
      expect(html).not.toContain('chưa xác định');
      expect(html).not.toContain('Vùng 3');
    }
  });

  it('chỉ hiện Phí giao: Xđ của máy chủ, không km/vùng/giải thích', async () => {
    setLocale('vi');
    const preview = { gift_total_vnd: 0, delivery_fee_per_week_vnd: 35000, delivery_fee_zone: 3, bank_transfer_4w: { pay_vnd: 3740000 }, card: { charge_now_vnd: 935000 }, fresh_credit: { covered: true, week1_payable_vnd: 935000 } };
    const app = createSSRApp({ render: () => h(CheckoutPayBar, { checkout: { method: 'bank_transfer_4w', district: 'Phú Nhuận' }, preview }) });
    const html = await renderToString(app);
    expect(html).toContain('Phí giao:');
    expect(html).toContain('35.000đ');
    expect(html).not.toContain('/ lần giao');
    expect(html).not.toContain('ước lượng');
    expect(html).toContain('3.740.000đ');
  });

  it('phí 50k hiện nguyên Phí giao: 50.000đ dù không có vùng', async () => {
    setLocale('vi');
    const preview = { gift_total_vnd: 0, delivery_fee_per_week_vnd: 50000, delivery_fee_zone: null, fresh_credit: { covered: true, week1_payable_vnd: 221000 } };
    const app = createSSRApp({ render: () => h(CheckoutPayBar, { checkout: { method: 'fresh_credit' }, preview }) });
    const html = await renderToString(app);
    expect(html).toContain('Phí giao:');
    expect(html).toContain('50.000đ');
    expect(html).not.toContain('chưa phải phí chính thức');
    expect(html).toContain('221.000đ');
  });
});

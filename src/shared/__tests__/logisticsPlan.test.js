import { describe, expect, it } from 'vitest';
import {
  BANNED_CHANNELS,
  FEE_ZONES,
  HARD_RULES,
  STANDARD_ORDER,
  TIERS,
  deliveryFeeForAddress,
  findFeeZoneForAddress,
  tierContributionVnd,
  tierForCustomersPerTrip,
  tierHandlerVnd,
  tierSharePct,
  tierTotalVnd
} from '../data/logistics';
import { computeDeliveryFee } from '../../components/plans/checkout/checkoutLogic';

describe('vùng phí giao hàng theo địa chỉ (phương án HCM)', () => {
  it.each([
    ['Thủ Đức', 1, 15000],
    ['TP. Thủ Đức', 1, 15000],
    ['Bình Thạnh', 2, 25000],
    ['Gò Vấp', 2, 25000],
    ['Quận 12', 2, 25000],
    ['Quận 1', 3, 35000],
    ['Tân Phú', 3, 35000],
    ['Tân Bình', 3, 35000],
    ['Quận 7', 4, 50000],
    ['Bình Tân', 4, 50000]
  ])('quận %s → Vùng %s, phí %sđ', (district, zoneId, fee) => {
    const zone = findFeeZoneForAddress({ district });
    expect(zone?.id).toBe(zoneId);
    expect(zone?.feeVnd).toBe(fee);
    expect(deliveryFeeForAddress({ district })).toBe(fee);
  });

  it('Quận 12 không khớp nhầm thành Quận 1', () => {
    expect(findFeeZoneForAddress({ district: 'Quận 12' })?.id).toBe(2);
    expect(findFeeZoneForAddress({ street: '123 Nguyễn Văn Quá, Quận 12' })?.id).toBe(2);
  });

  it('từ khóa phường thắng tên quận: Thảo Điền (Thủ Đức) → Vùng 3, Phú Mỹ Hưng → Vùng 4', () => {
    expect(findFeeZoneForAddress({ ward: 'Thảo Điền', district: 'Thủ Đức' })?.id).toBe(3);
    expect(findFeeZoneForAddress({ street: 'Phường Thảo Điền, Q2' })?.id).toBe(3);
    expect(findFeeZoneForAddress({ street: 'Phú Mỹ Hưng, Quận 7' })?.id).toBe(4);
    expect(findFeeZoneForAddress({ street: '123 Nguyễn Văn Linh, Phú Mỹ Hưng' })?.id).toBe(4);
  });

  it('địa chỉ không dấu vẫn nhận diện được', () => {
    expect(findFeeZoneForAddress({ district: 'Thu Duc' })?.id).toBe(1);
    expect(findFeeZoneForAddress({ district: 'Binh Thanh' })?.id).toBe(2);
    expect(findFeeZoneForAddress({ district: 'Quan 1' })?.id).toBe(3);
    expect(findFeeZoneForAddress({ district: 'Quan 12' })?.id).toBe(2);
    expect(findFeeZoneForAddress({ street: 'thao dien' })?.id).toBe(3);
  });

  it('quận ngoài bảng ví dụ thì không đoán vùng — trả null', () => {
    for (const district of ['Phú Nhuận', 'Quận 3', 'Quận 10', 'Nhà Bè', 'Dĩ An', 'Biên Hòa']) {
      expect(findFeeZoneForAddress({ district }), district).toBeNull();
      expect(deliveryFeeForAddress({ district }), district).toBeNull();
    }
    expect(findFeeZoneForAddress({})).toBeNull();
    expect(findFeeZoneForAddress({ street: '' })).toBeNull();
  });

  it('bảng 4 vùng phí đúng cự ly và mức phí', () => {
    expect(FEE_ZONES.map((z) => [z.id, z.maxKm, z.feeVnd])).toEqual([
      [1, 3, 15000],
      [2, 7, 25000],
      [3, 12, 35000],
      [4, Infinity, 50000]
    ]);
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

describe('phí giao ở checkout (computeDeliveryFee)', () => {
  it('địa chỉ xác định được vùng: phí/tuần × số tuần khoản trả hôm nay bao phủ', () => {
    expect(
      computeDeliveryFee({ district: 'Bình Thạnh', payKind: 'card' })
    ).toMatchObject({ known: true, feePerWeekVnd: 25000, totalFeeVnd: 25000, weeks: 1 });
    expect(
      computeDeliveryFee({ district: 'Bình Thạnh', payKind: 'bank' })
    ).toMatchObject({ known: true, feePerWeekVnd: 25000, totalFeeVnd: 100000, weeks: 4 });
    expect(
      computeDeliveryFee({ street: 'Thảo Điền', payKind: 'activate' })
    ).toMatchObject({ known: true, feePerWeekVnd: 35000, totalFeeVnd: 35000, weeks: 1 });
  });

  it('địa chỉ chưa xác định được vùng: known=false, không cộng phí', () => {
    expect(computeDeliveryFee({ district: 'Phú Nhuận', payKind: 'card' })).toMatchObject({
      known: false,
      zone: null,
      feePerWeekVnd: null,
      totalFeeVnd: 0
    });
    expect(computeDeliveryFee({ payKind: 'card' })).toMatchObject({ known: false, totalFeeVnd: 0 });
  });
});

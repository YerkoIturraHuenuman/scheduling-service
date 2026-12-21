import { classifyLostReason, ratio } from '../dashboardSummary.entity';

const base = { status: 'cancelled', hasSlot: false, slotStatus: null, hasCancelTransition: false };

describe('classifyLostReason', () => {
  it('a no-show never frees the slot', () => {
    expect(classifyLostReason({ ...base, status: 'no_show' })).toBe('no_show');
  });

  it('a cancellation with a recovered slot is recovered', () => {
    expect(classifyLostReason({ ...base, hasSlot: true, slotStatus: 'recovered' })).toBe('recovered_slot');
  });

  it('a cancellation with an open slot is released but not recovered', () => {
    expect(classifyLostReason({ ...base, hasSlot: true, slotStatus: 'open' })).toBe('released_slot_not_recovered');
  });

  it('without a slot it depends on whether the cancellation was recorded here', () => {
    expect(classifyLostReason({ ...base, hasCancelTransition: true })).toBe('late_cancellation');
    expect(classifyLostReason(base)).toBe('cancelled_no_notice_data');
  });
});

describe('ratio', () => {
  it('rounds to three decimals and is null without a total', () => {
    expect(ratio(1, 3)).toBe(0.333);
    expect(ratio(1, 0)).toBeNull();
  });
});

import { responseEffect } from '../offer.entity';

describe('R5 · effect of the response to an offer', () => {
  it('accepting recovers the slot', () => {
    expect(responseEffect('accepted')).toBe('recover_slot');
  });
  it('rejecting or not answering passes the slot to the next person', () => {
    expect(responseEffect('rejected')).toBe('pass_to_next');
    expect(responseEffect('no_answer')).toBe('pass_to_next');
  });
});

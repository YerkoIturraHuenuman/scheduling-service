import { Appointment, AppointmentStatus } from '../appointment.entity';
import { APPOINTMENT_STATUSES } from '../../constants/appointment.entity.constants';
import { InvalidTransitionError } from '../../errors/invalidTransition.error';
import { BEFORE } from '../../fixtures/appointment.entity.fixtures';

const appointment = (status: AppointmentStatus, startsAt = '2026-12-17T10:00:00Z') =>
  new Appointment('CIT-1', 'CEN-01', 'PROF-01', 'B1', 3, 'PAC-001', new Date(startsAt), 30, status);

describe('R1 · appointment status transitions', () => {
  const allowed: Array<[AppointmentStatus, AppointmentStatus]> = [
    ['scheduled', 'confirmed'],
    ['scheduled', 'cancelled'],
    ['scheduled', 'no_show'],
    ['confirmed', 'arrived'],
    ['confirmed', 'cancelled'],
    ['confirmed', 'no_show'],
    ['arrived', 'attended'],
  ];

  it.each(allowed)('%s → %s is accepted', (from, to) => {
    expect(appointment(from).transitionTo(to, BEFORE).appointment.status).toBe(to);
  });

  const rejected = APPOINTMENT_STATUSES.flatMap((d) => APPOINTMENT_STATUSES.map((h) => [d, h] as [AppointmentStatus, AppointmentStatus])).filter(
    ([d, h]) => !allowed.some(([pd, ph]) => pd === d && ph === h),
  );

  it.each(rejected)('%s → %s is rejected', (from, to) => {
    expect(() => appointment(from).transitionTo(to, BEFORE)).toThrow(InvalidTransitionError);
  });

  it('CA4: an attended appointment cannot be marked no_show', () => {
    expect(() => appointment('attended').transitionTo('no_show', BEFORE)).toThrow(InvalidTransitionError);
  });

  it('the error states which transitions are allowed', () => {
    expect.assertions(1);
    try {
      appointment('arrived').transitionTo('cancelled', BEFORE);
    } catch (e) {
      expect((e as InvalidTransitionError).details.allowed).toEqual(['attended']);
    }
  });

  it('does not mutate the original appointment', () => {
    const original = appointment('scheduled');
    original.transitionTo('confirmed', BEFORE);
    expect(original.status).toBe('scheduled');
  });
});

describe('R2 · slot released by cancellation', () => {
  const startsAt = '2026-12-17T10:00:00Z';

  it('releases with 60 minutes or more notice (exact limit included)', () => {
    expect(appointment('confirmed', startsAt).transitionTo('cancelled', new Date('2026-12-17T09:00:00Z')).releasesSlot).toBe(true);
    expect(appointment('scheduled', startsAt).transitionTo('cancelled', new Date('2026-12-16T12:00:00Z')).releasesSlot).toBe(true);
  });

  it('CA3: cancelled 30 minutes before its time, the slot is not offered', () => {
    expect(appointment('confirmed', startsAt).transitionTo('cancelled', new Date('2026-12-17T09:30:00Z')).releasesSlot).toBe(false);
  });

  it('59 minutes before does not release', () => {
    expect(appointment('confirmed', startsAt).transitionTo('cancelled', new Date('2026-12-17T09:01:00Z')).releasesSlot).toBe(false);
  });

  it('a no_show never releases a slot', () => {
    expect(appointment('confirmed', startsAt).transitionTo('no_show', BEFORE).releasesSlot).toBe(false);
  });

  it('other status changes do not release a slot', () => {
    expect(appointment('scheduled', startsAt).transitionTo('confirmed', BEFORE).releasesSlot).toBe(false);
  });
});

import { describe, expect, it } from 'vitest';
import { addBusinessHours } from '../src/shared/lib/business-hours';

describe('addBusinessHours', () => {
  it('salta el fin de semana al contar horas hábiles', () => {
    const friday = new Date(2026, 11, 11, 20, 0, 0);
    const result = addBusinessHours(friday, 10, true);

    expect(result.getDay()).toBe(1);
    expect(result.getDate()).toBe(14);
    expect(result.getHours()).toBe(6);
  });

  it('suma horas corridas cuando no se limitan a días hábiles', () => {
    const friday = new Date(2026, 11, 11, 20, 0, 0);
    const result = addBusinessHours(friday, 10, false);

    expect(result.getDate()).toBe(12);
    expect(result.getHours()).toBe(6);
  });
});

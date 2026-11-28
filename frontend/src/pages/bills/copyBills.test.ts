import { describe, expect, it } from 'vitest';
import { getCopyDateCreated } from './copyBills';

describe('getCopyDateCreated', () => {
    it('sets Date Created in the selected month using the copy date day', () => {
        expect(getCopyDateCreated('2026-11-28', '2026-12')).toBe('2026-12-28');
    });

    it('caps the day at the end of shorter target months', () => {
        expect(getCopyDateCreated('2026-01-31', '2026-02')).toBe('2026-02-28');
        expect(getCopyDateCreated('2024-01-31', '2024-02')).toBe('2024-02-29');
    });

    it('returns null for invalid copy dates or months', () => {
        expect(getCopyDateCreated('2026-02-30', '2026-03')).toBeNull();
        expect(getCopyDateCreated('2026-11-28', '2026-13')).toBeNull();
    });
});

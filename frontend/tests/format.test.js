import { describe, it, expect } from 'vitest';
import { validateFile, formatDateTime, initials, MAX_FILE_SIZE } from '../src/utils/format.js';
describe('validateFile', () => {
  it('accepts png under 5MB', () => expect(validateFile({ type: 'image/png', size: 1000 })).toBeNull());
  it('rejects exe', () => expect(validateFile({ type: 'application/x-msdownload', size: 1000 })).toMatch(/Only JPG/));
  it('rejects oversized pdf', () => expect(validateFile({ type: 'application/pdf', size: MAX_FILE_SIZE + 1 })).toMatch(/5 MB/));
});
describe('format helpers', () => {
  it('formats date like reference', () => expect(formatDateTime('2023-10-17T17:47:00')).toContain('17 Oct 2023'));
  it('initials', () => expect(initials('Priya Sharma')).toBe('PS'));
});

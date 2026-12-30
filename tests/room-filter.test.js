import {describe, it} from 'node:test';
import assert from 'node:assert/strict';
import {buildRoomsQueryUrl, parseAttendeeCount} from '../src/roomFilter.js';

const VIETNAMESE_CHAR_RE = /[àáảãạăắằẳẵặâấầẩẫậđèéẻẽẹêếềểễệìíỉĩịòóỏõọôốồổỗộơớờởỡợùúủũụưứừửữựỳýỷỹỵ]/i;

describe('parseAttendeeCount', () => {
  it('treats empty, whitespace, null, and undefined as no filter', () => {
    for (const input of ['', '   ', null, undefined]) {
      assert.deepEqual(parseAttendeeCount(input), {ok: true, value: null, error: ''});
    }
  });

  it('parses valid positive integer attendee counts', () => {
    assert.deepEqual(parseAttendeeCount('8'), {ok: true, value: 8, error: ''});
    assert.deepEqual(parseAttendeeCount(' 12 '), {ok: true, value: 12, error: ''});
    assert.deepEqual(parseAttendeeCount(20), {ok: true, value: 20, error: ''});
  });

  it('rejects negative numbers with a clear Vietnamese error message', () => {
    for (const input of ['-1', '-8', ' -5 ', -3]) {
      const result = parseAttendeeCount(input);
      assert.equal(result.ok, false);
      assert.equal(result.value, null);
      assert.match(result.error, VIETNAMESE_CHAR_RE);
    }
  });

  it('rejects zero with a clear Vietnamese error message', () => {
    const result = parseAttendeeCount('0');
    assert.equal(result.ok, false);
    assert.equal(result.value, null);
    assert.match(result.error, VIETNAMESE_CHAR_RE);
  });

  it('rejects letters, decimals, overflow integers, and malformed inputs with a clear Vietnamese error message', () => {
    for (const input of ['abc', 'tám', '8a', '8.5', '+8', '--5', 'NaN', '99999999999999999999']) {
      const result = parseAttendeeCount(input);
      assert.equal(result.ok, false);
      assert.equal(result.value, null);
      assert.match(result.error, VIETNAMESE_CHAR_RE);
    }
  });
});

describe('buildRoomsQueryUrl', () => {
  it('omits minCapacity when null and includes it when set', () => {
    assert.equal(buildRoomsQueryUrl('2027-03-15', null), '/api/rooms?date=2027-03-15');
    assert.equal(
      buildRoomsQueryUrl('2027-03-15', 8),
      '/api/rooms?date=2027-03-15&minCapacity=8',
    );
  });
});

import {describe, it} from 'node:test';
import assert from 'node:assert/strict';
import {
  buildRoomsQueryUrl,
  parseAttendeeCount,
  resolveRoomsViewState,
  toVietnameseFetchError,
} from '../src/roomFilter.js';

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

describe('resolveRoomsViewState', () => {
  it('returns invalid when attendeeError is set so stale rooms are hidden', () => {
    assert.equal(
      resolveRoomsViewState({
        attendeeError: 'Số người dự họp phải là số nguyên dương.',
        error: '',
        loading: false,
        loadedQueryKey: '/api/rooms?date=2027-03-15',
        currentQueryKey: '/api/rooms?date=2027-03-15',
        rooms: [{id: 1, name: 'Phòng Sen', capacity: 6}],
      }),
      'invalid',
    );
  });

  it('returns loading on the render frame when query key changed before useEffect sets loading=true', () => {
    assert.equal(
      resolveRoomsViewState({
        attendeeError: '',
        error: '',
        loading: false,
        loadedQueryKey: '/api/rooms?date=2027-03-15&minCapacity=50',
        currentQueryKey: '/api/rooms?date=2027-03-15&minCapacity=8',
        rooms: [],
      }),
      'loading',
    );
  });

  it('returns error instead of rendering stale rooms or empty grid when API fails', () => {
    assert.equal(
      resolveRoomsViewState({
        attendeeError: '',
        error: 'Không thể kết nối máy chủ để tải danh sách phòng.',
        loading: false,
        loadedQueryKey: '/api/rooms?date=2027-03-15&minCapacity=20',
        currentQueryKey: '/api/rooms?date=2027-03-15&minCapacity=20',
        rooms: [{id: 1, name: 'Phòng Sen', capacity: 6}],
      }),
      'error',
    );
  });

  it('returns empty when loaded cleanly with zero matching rooms and list when rooms exist', () => {
    assert.equal(
      resolveRoomsViewState({
        attendeeError: '',
        error: '',
        loading: false,
        loadedQueryKey: '/api/rooms?date=2027-03-15&minCapacity=50',
        currentQueryKey: '/api/rooms?date=2027-03-15&minCapacity=50',
        rooms: [],
      }),
      'empty',
    );
    assert.equal(
      resolveRoomsViewState({
        attendeeError: '',
        error: '',
        loading: false,
        loadedQueryKey: '/api/rooms?date=2027-03-15&minCapacity=8',
        currentQueryKey: '/api/rooms?date=2027-03-15&minCapacity=8',
        rooms: [{id: 2, name: 'Phòng Trúc', capacity: 10}],
      }),
      'list',
    );
  });
});

describe('toVietnameseFetchError', () => {
  it('replaces raw English browser network errors with a Vietnamese message', () => {
    const msg = toVietnameseFetchError(new TypeError('Failed to fetch'));
    assert.match(msg, VIETNAMESE_CHAR_RE);
    assert.doesNotMatch(msg, /Failed to fetch/i);
  });

  it('preserves Vietnamese API error messages returned by the server', () => {
    const serverErr = new Error('Số người dự họp phải là số nguyên dương (không nhập số âm).');
    assert.equal(toVietnameseFetchError(serverErr), serverErr.message);
  });
});

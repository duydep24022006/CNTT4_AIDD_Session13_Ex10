import {after, before, describe, it} from 'node:test';
import assert from 'node:assert/strict';
import {startServer} from './server-helper.js';

const VIETNAMESE_CHAR_RE = /[àáảãạăắằẳẵặâấầẩẫậđèéẻẽẹêếềểễệìíỉĩịòóỏõọôốồổỗộơớờởỡợùúủũụưứừửữựỳýỷỹỵ]/i;

describe('GET /api/rooms capacity filtering', () => {
  let server;

  before(async () => {
    server = await startServer();
  });

  after(async () => {
    await server.stop();
  });

  it('returns only rooms with capacity >= minCapacity when minCapacity=8', async () => {
    const res = await server.api('/api/rooms?minCapacity=8');
    assert.equal(res.status, 200);
    assert.deepEqual(
      res.body.map((room) => ({name: room.name, capacity: room.capacity})),
      [
        {name: 'Phòng Trúc', capacity: 10},
        {name: 'Phòng Mai', capacity: 20},
      ],
    );
  });

  it('combines date and minCapacity filters and preserves bookedSlots', async () => {
    const res = await server.api('/api/rooms?date=2027-03-15&minCapacity=8');
    assert.equal(res.status, 200);
    assert.deepEqual(
      res.body.map((room) => room.name),
      ['Phòng Trúc', 'Phòng Mai'],
    );
    const truc = res.body.find((room) => room.name === 'Phòng Trúc');
    const mai = res.body.find((room) => room.name === 'Phòng Mai');
    assert.deepEqual(truc.bookedSlots, [{startTime: '13:30', endTime: '14:30'}]);
    assert.deepEqual(mai.bookedSlots, []);
  });

  it('returns all rooms when minCapacity is omitted or blank', async () => {
    const omitted = await server.api('/api/rooms');
    assert.equal(omitted.status, 200);
    assert.equal(omitted.body.length, 3);

    const blank = await server.api('/api/rooms?minCapacity=');
    assert.equal(blank.status, 200);
    assert.equal(blank.body.length, 3);

    const spaces = await server.api('/api/rooms?minCapacity=%20%20');
    assert.equal(spaces.status, 200);
    assert.equal(spaces.body.length, 3);
  });

  it('returns an empty list when no room has enough capacity', async () => {
    const res = await server.api('/api/rooms?date=2027-03-15&minCapacity=50');
    assert.equal(res.status, 200);
    assert.deepEqual(res.body, []);
  });

  it('includes rooms whose capacity equals minCapacity and excludes capacity < minCapacity (boundary checks)', async () => {
    const cases = [
      {minCapacity: 6, expected: ['Phòng Sen', 'Phòng Trúc', 'Phòng Mai']},
      {minCapacity: 7, expected: ['Phòng Trúc', 'Phòng Mai']},
      {minCapacity: 10, expected: ['Phòng Trúc', 'Phòng Mai']},
      {minCapacity: 11, expected: ['Phòng Mai']},
      {minCapacity: 20, expected: ['Phòng Mai']},
      {minCapacity: 21, expected: []},
    ];

    for (const {minCapacity, expected} of cases) {
      const res = await server.api(`/api/rooms?minCapacity=${minCapacity}`);
      assert.equal(res.status, 200);
      assert.deepEqual(
        res.body.map((room) => room.name),
        expected,
        `unexpected rooms for minCapacity=${minCapacity}`,
      );
    }
  });

  it('rejects duplicate minCapacity query parameters with 400 and a Vietnamese error message', async () => {
    for (const path of [
      '/api/rooms?date=2027-03-15&minCapacity=8&minCapacity=abc',
      '/api/rooms?date=2027-03-15&minCapacity=&minCapacity=20',
      '/api/rooms?minCapacity=8&minCapacity=-5',
    ]) {
      const res = await server.api(path);
      assert.equal(res.status, 400, `expected 400 for ${path}`);
      assert.equal(typeof res.body.error, 'string');
      assert.match(res.body.error, VIETNAMESE_CHAR_RE);
    }
  });

  it('returns 400 with a Vietnamese error message for negative numbers, zero, or letters', async () => {
    for (const invalidValue of ['-5', '0', 'abc', '8.5', '8a']) {
      const res = await server.api(`/api/rooms?date=2027-03-15&minCapacity=${encodeURIComponent(invalidValue)}`);
      assert.equal(res.status, 400, `expected 400 for minCapacity=${invalidValue}`);
      assert.equal(typeof res.body.error, 'string');
      assert.match(res.body.error, VIETNAMESE_CHAR_RE);
    }

    const health = await server.api('/api/health');
    assert.equal(health.status, 200);
  });
});

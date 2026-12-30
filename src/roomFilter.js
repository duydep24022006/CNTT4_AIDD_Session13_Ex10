const POSITIVE_INTEGER_RE = /^\d+$/;
const NEGATIVE_NUMBER_RE = /^[-−]\d+(?:\.\d+)?$/;
const VIETNAMESE_CHAR_RE = /[àáảãạăắằẳẵặâấầẩẫậđèéẻẽẹêếềểễệìíỉĩịòóỏõọôốồổỗộơớờởỡợùúủũụưứừửữựỳýỷỹỵ]/i;

export function parseAttendeeCount(rawValue) {
  if (rawValue === null || rawValue === undefined) {
    return {ok: true, value: null, error: ''};
  }

  if (typeof rawValue === 'number') {
    if (Number.isNaN(rawValue)) {
      return {
        ok: false,
        value: null,
        error: 'Vui lòng nhập số người dự họp hợp lệ (chỉ nhập số nguyên dương, ví dụ: 8).',
      };
    }
    rawValue = String(rawValue);
  }

  if (typeof rawValue !== 'string') {
    return {
      ok: false,
      value: null,
      error: 'Vui lòng nhập số người dự họp hợp lệ (chỉ nhập số nguyên dương, ví dụ: 8).',
    };
  }

  const trimmed = rawValue.trim();
  if (trimmed === '') {
    return {ok: true, value: null, error: ''};
  }

  if (NEGATIVE_NUMBER_RE.test(trimmed)) {
    return {
      ok: false,
      value: null,
      error: 'Số người dự họp phải là số nguyên dương (không nhập số âm).',
    };
  }

  if (!POSITIVE_INTEGER_RE.test(trimmed)) {
    return {
      ok: false,
      value: null,
      error: 'Vui lòng nhập số người dự họp hợp lệ (chỉ nhập số nguyên dương, ví dụ: 8).',
    };
  }

  const parsed = Number(trimmed);
  if (parsed < 1) {
    return {
      ok: false,
      value: null,
      error: 'Số người dự họp phải lớn hơn 0.',
    };
  }

  if (!Number.isSafeInteger(parsed)) {
    return {
      ok: false,
      value: null,
      error: 'Số người dự họp vượt quá giới hạn hợp lệ.',
    };
  }

  return {ok: true, value: parsed, error: ''};
}

export function buildRoomsQueryUrl(date, minCapacity) {
  const params = new URLSearchParams();
  if (date) params.set('date', date);
  if (minCapacity !== null && minCapacity !== undefined) {
    params.set('minCapacity', String(minCapacity));
  }
  const query = params.toString();
  return query ? `/api/rooms?${query}` : '/api/rooms';
}

export function resolveRoomsViewState({
  attendeeError,
  error,
  loading,
  loadedQueryKey,
  currentQueryKey,
  rooms,
}) {
  if (attendeeError) return 'invalid';
  if (loading || loadedQueryKey !== currentQueryKey) return 'loading';
  if (error) return 'error';
  if (!Array.isArray(rooms) || rooms.length === 0) return 'empty';
  return 'list';
}

export function toVietnameseFetchError(err) {
  const message = typeof err?.message === 'string' ? err.message.trim() : '';
  if (message && VIETNAMESE_CHAR_RE.test(message)) {
    return message;
  }
  return 'Không thể kết nối máy chủ để tải danh sách phòng.';
}

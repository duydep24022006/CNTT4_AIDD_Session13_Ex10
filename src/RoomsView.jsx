import {useEffect, useState} from 'react';
import DateField from './DateField.jsx';
import {buildRoomsQueryUrl, parseAttendeeCount} from './roomFilter.js';

export default function RoomsView({onBookRoom}) {
  const [date, setDate] = useState('2027-03-15');
  const [attendeeInput, setAttendeeInput] = useState('');
  const [rooms, setRooms] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const parsedAttendees = parseAttendeeCount(attendeeInput);
  const attendeeError = parsedAttendees.ok ? '' : parsedAttendees.error;
  const minCapacity = parsedAttendees.value;

  useEffect(() => {
    if (!parsedAttendees.ok) {
      setLoading(false);
      setError('');
      return undefined;
    }

    let cancelled = false;
    setLoading(true);
    setError('');

    fetch(buildRoomsQueryUrl(date, minCapacity))
      .then(async (response) => {
        const data = await response.json().catch(() => null);
        if (!response.ok) {
          throw new Error(data?.error || 'Không tải được danh sách phòng');
        }
        if (!Array.isArray(data)) {
          throw new Error('Dữ liệu danh sách phòng không hợp lệ');
        }
        return data;
      })
      .then((data) => {
        if (!cancelled) setRooms(data);
      })
      .catch((err) => {
        if (!cancelled) setError(err.message);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [date, parsedAttendees.ok, minCapacity]);

  const activeError = attendeeError || error;

  return (
    <section className="page-section">
      <h1 className="page-title">Phòng họp</h1>

      <div className="filter-bar">
        <DateField
          value={date}
          onChange={setDate}
          prefix="Ngày: "
          className="date-pill"
          ariaLabel="Lọc theo ngày"
        />
        <label className="attendee-filter">
          <span className="attendee-filter-label">Số người dự họp:</span>
          <input
            type="text"
            inputMode="numeric"
            className={`attendee-input${attendeeError ? ' is-invalid' : ''}`}
            value={attendeeInput}
            onChange={(event) => setAttendeeInput(event.target.value)}
            placeholder="Tất cả"
            aria-label="Lọc theo số người dự họp"
            aria-invalid={attendeeError ? 'true' : 'false'}
          />
        </label>
      </div>

      {activeError && (
        <p className="feedback error filter-feedback" role="alert">
          {activeError}
        </p>
      )}

      {!attendeeError && (
        loading ? (
          <p className="muted-text">Đang tải danh sách phòng...</p>
        ) : !error && rooms.length === 0 ? (
          <p className="muted-text">
            {minCapacity !== null
              ? `Không có phòng họp nào chứa được từ ${minCapacity} người trở lên.`
              : 'Chưa có phòng họp nào.'}
          </p>
        ) : (
          <div className="card-grid">
            {rooms.map((room) => {
              const slots = room.bookedSlots || [];
              return (
                <article key={room.id} className="card">
                  <h2 className="card-title">{room.name}</h2>
                  <p className="card-meta">Sức chứa: {room.capacity} người</p>
                  <div className="slot-list">
                    {slots.length === 0 ? (
                      <p className="slot-empty">Còn trống cả ngày</p>
                    ) : (
                      slots.map((slot, index) => (
                        <p key={`${slot.startTime}-${slot.endTime}-${index}`} className="slot-booked">
                          {slot.startTime}–{slot.endTime} đã đặt
                        </p>
                      ))
                    )}
                  </div>
                  <div className="card-actions">
                    <button
                      type="button"
                      className="btn-primary"
                      onClick={() => onBookRoom(String(room.id), date)}
                    >
                      Đặt phòng này
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )
      )}
    </section>
  );
}

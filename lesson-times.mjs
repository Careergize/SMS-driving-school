export function lessonTimeFields(date, start, end) {
  const minutes = value => {
    if (!/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(value ?? '')) throw new Error('Choose valid start and end times.')
    const [hour, minute] = value.split(':').map(Number)
    return hour * 60 + minute
  }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date ?? '')) throw new Error('Choose a valid lesson date.')
  const startMinutes = minutes(start)
  const endMinutes = minutes(end)
  const duration = endMinutes === 0 && startMinutes > 0 ? 1440 - startMinutes : endMinutes - startMinutes
  if (duration <= 0) throw new Error('End time must be later than start time on the same day.')
  return { starts_at: `${date}T${start}:00+05:30`, duration_minutes: duration }
}

export function lessonClock(minutes) {
  return `${Math.floor(minutes / 60) % 24}`.padStart(2, '0') + ':' + `${minutes % 60}`.padStart(2, '0')
}

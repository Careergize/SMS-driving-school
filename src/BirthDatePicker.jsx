import React, { useRef, useState } from 'react'
import { CalendarDays, ChevronLeft, ChevronRight } from 'lucide-react'
import { dateInputValue } from '../date-format.mjs'

const months = Array.from({ length: 12 }, (_, month) =>
  new Intl.DateTimeFormat('en-IN', { month: 'long' }).format(new Date(2000, month, 1)))
const weekdays = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
const isoDate = (year, month, day) =>
  `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`

export default function BirthDatePicker({ value, onChange, max }) {
  const dialog = useRef(null)
  const [view, setView] = useState({ year: 2000, month: 0 })
  const maxYear = Number(max.slice(0, 4))
  const firstDay = new Date(view.year, view.month, 1).getDay()
  const days = new Date(view.year, view.month + 1, 0).getDate()
  const years = Array.from({ length: maxYear - 1900 + 1 }, (_, i) => maxYear - i)
  const previous = () => setView(({ year, month }) => month === 0
    ? { year: year - 1, month: 11 } : { year, month: month - 1 })
  const next = () => setView(({ year, month }) => month === 11
    ? { year: year + 1, month: 0 } : { year, month: month + 1 })
  function open() {
    const initial = value || max
    setView({ year: Number(initial.slice(0, 4)), month: Number(initial.slice(5, 7)) - 1 })
    dialog.current.showModal()
  }
  function choose(day) {
    onChange(isoDate(view.year, view.month, day))
    dialog.current.close()
  }
  return <div className="birth-date-field">
    <label htmlFor="birth-date-trigger">Date of birth</label>
    <input type="hidden" name="birthDate" value={dateInputValue(value)} />
    <button id="birth-date-trigger" type="button" className="birth-date-trigger" aria-haspopup="dialog" onClick={open}>
      <span className={value ? '' : 'birth-date-placeholder'}>{value ? dateInputValue(value) : 'Select date of birth'}</span>
      <CalendarDays size={21} aria-hidden="true" />
    </button>
    <dialog ref={dialog} className="birth-date-dialog" aria-labelledby="birth-date-title">
      <div className="birth-date-content">
        <h2 id="birth-date-title">Select date of birth</h2>
        <p>Choose your birth year, month and day.</p>
        <div className="birth-date-selects">
          <label>Month<select value={view.month} onChange={e => setView({ ...view, month: Number(e.target.value) })}>
            {months.map((month, index) => <option key={month} value={index} disabled={isoDate(view.year, index, 1) > max}>{month}</option>)}
          </select></label>
          <label>Year<select autoFocus value={view.year} onChange={e => {
            const year = Number(e.target.value)
            const month = year === maxYear ? Math.min(view.month, Number(max.slice(5, 7)) - 1) : view.month
            setView({ year, month })
          }}>
            {years.map(year => <option key={year} value={year}>{year}</option>)}
          </select></label>
        </div>
        <div className="birth-date-navigation">
          <button type="button" onClick={previous} disabled={view.year === 1900 && view.month === 0} aria-label="Previous month"><ChevronLeft size={20}/></button>
          <strong>{months[view.month]} {view.year}</strong>
          <button type="button" onClick={next} disabled={isoDate(view.year, view.month + 1, 1) > max || (view.year === maxYear && view.month === 11)} aria-label="Next month"><ChevronRight size={20}/></button>
        </div>
        <div className="birth-date-grid">
          {weekdays.map(day => <span key={day} className="birth-date-weekday">{day}</span>)}
          {Array.from({ length: firstDay }, (_, i) => <span key={'blank-' + i} />)}
          {Array.from({ length: days }, (_, i) => {
            const date = isoDate(view.year, view.month, i + 1)
            return <button key={date} type="button" disabled={date > max} aria-label={dateInputValue(date)}
              aria-pressed={date === value} onClick={() => choose(i + 1)}>{i + 1}</button>
          })}
        </div>
        <button type="button" className="birth-date-cancel" onClick={() => dialog.current.close()}>Cancel</button>
      </div>
    </dialog>
  </div>
}

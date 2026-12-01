/* Presets
  Dates to pick in one click, beside the calendar: built-in ones, or your own `{ label, date }`. Those past `min` or `max` are greyed out. */
import { useState } from 'react'
import { DatePicker } from '@milktop/react-ui'

const nextMonday = {
  label: 'Next Monday',
  date: () => {
    const date = new Date()
    date.setDate(date.getDate() + ((8 - date.getDay()) % 7 || 7))
    return date
  },
}

export default function Example() {
  const [date, setDate] = useState<string | null>(null)
  const tomorrow = new Date(Date.now() + 86_400_000).toISOString().slice(0, 10)

  return <>
    <DatePicker label="Reminder due" value={date} onValueChange={setDate} min={tomorrow}
      presets={['today', 'in1Month', 'in3Months', 'in6Months', 'in1Year']} />
    <DatePicker label="Own preset" presets={['tomorrow', nextMonday, 'endOfMonth', 'endOfYear']} />
    <p>{date ?? 'No date'}</p>
  </>
}

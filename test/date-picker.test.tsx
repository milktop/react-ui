import { afterEach, expect, test, vi } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { DatePicker } from '../src/date-picker/DatePicker.js'

afterEach(cleanup)
// jsdom lays nothing out; the calendar's popup positions itself with one
globalThis.ResizeObserver ??= class { observe() {} unobserve() {} disconnect() {} }

test("pick='month' picks a month from the year's grid", async () => {
  const onValueChange = vi.fn()
  render(<DatePicker inline pick="month" value="2026-11-15" onValueChange={onValueChange} />)

  expect(screen.queryByRole('columnheader')).toBeNull()
  await userEvent.click(screen.getByText(/^mar/i))

  expect(onValueChange.mock.calls[0]?.[0]).toMatch(/^2026-03-/)
})

const isoDay = (offset: number) => {
  const date = new Date()
  date.setDate(date.getDate() + offset)
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
}

test('a preset picks its date and closes the calendar', async () => {
  const onValueChange = vi.fn()
  render(<DatePicker presets={['tomorrow', 'in1Week']} value={null} onValueChange={onValueChange} />)

  await userEvent.click(screen.getByRole('button', { name: /calendar/i }))
  await userEvent.click(screen.getByRole('button', { name: 'In a week' }))

  expect(onValueChange.mock.calls[0]?.[0]).toBe(isoDay(7))
})

test("a preset past min is greyed out, and the picked one is pressed", async () => {
  const own = { label: 'Day after tomorrow', date: () => isoDay(2) }
  render(<DatePicker presets={['today', own]} value={isoDay(2)} min={isoDay(1)} />)

  await userEvent.click(screen.getByRole('button', { name: /calendar/i }))

  expect(screen.getByRole('button', { name: 'Today' })).toHaveProperty('disabled', true)
  expect(screen.getByRole('button', { name: 'Day after tomorrow' }).getAttribute('aria-pressed')).toBe('true')
})

/**
 * A calendar of events by the hour: a day, a few days or a week across,
 * hours down, and optionally a column per resource (a vet, a tutor, a room)
 * within each day. Events sit by their times, side by side where they
 * overlap; all-day and multi-day events sit in a strip along the top.
 *
 *   <EventCalendar events={lessons} onSelect={book} onEventClick={open} onEventChange={update} />
 *   <EventCalendar view="day" resources={vets} slotMinutes={15} events={appointments} … />
 *
 * Times are local ISO strings ('2025-10-09T16:00'), as DatePicker's dates are;
 * an all-day event has dates only ('2025-10-09', its `end` the last day).
 *
 * Events and resources
 * - `events`: `{ id, title, start, end, allDay, resourceId, description,
 *   color, editable, blocked, pending, dimmed }`; `color` is 'accent' (default),
 *   'success', 'warning', 'danger', 'neutral' or any CSS colour;
 *   `editable: false` fixes one; `blocked` draws it hatched (time taken out,
 *   not an appointment); `pending` faded and fixed (saving); `dimmed` faded
 *   only (one that's still there but didn't happen, say). The CSS variable
 *   `--event-inset` sets the space between an event and its column's edges (0)
 * - `resources`: `{ id, title, color, hours, offLabel }` (and anything for
 *   `renderResource`): a column each, per day; events go in their
 *   `resourceId`'s column. Change the list to add or remove one (a vet
 *   present that day). `color` ('accent', 'success', 'warning', 'danger',
 *   'neutral' or any CSS colour) tints its header, its hover, selections and
 *   drops, and is its events' colour unless they set their own. `hours`:
 *   when it's available on each day shown, as `[{ start: '08:00', end: '13:00' }]`
 *   (a morning; two for a lunch break; `[]` for not at all): the rest is
 *   shaded and refused, with `offLabel` as the reason
 *
 * What's shown
 * - `view`, `defaultView`: 'day', 'week' (default), 'workweek', or a number
 *   of days from `date`; `onViewChange`. `views`: the toolbar's choices
 *   (['day', 'week']; [] for none). On a narrow screen it shows a day
 * - `date`, `defaultDate`: a day in the range shown (today's by default);
 *   `onDateChange`, from the toolbar (its title opens a calendar)
 * - `weekStartsOn`: 1 (Monday, default) or 0; `startHour`, `endHour` (7, 21);
 *   `slotMinutes`: what selecting and resizing snap to (30); `moveMinutes`:
 *   the grid a moved event's start lands on (`slotMinutes`), so 10:55 can go
 *   to 11:00, and the arrow keys' step;
 *   `compactMinutes`: events this long or shorter go on one line, tighter (30;
 *   lower it with a taller `hourHeight`, where short ones have the room);
 *   `hourHeight`: a CSS length ('3rem'); `labelMinutes`: a time in the gutter
 *   this often (60): 30 or 15 add fainter ones (:30), with an hour tall enough
 * - `height`: a CSS length: the hours scroll inside it under the headers;
 *   `scrollToTime`: where it opens scrolled to ('08:00', or 'now'), once
 * - `rows`: extra rows above the all-day strip, a cell per day (or per
 *   column with `perColumn`), e.g. the day's messages:
 *   `[{ key, label, render: (date, resource) => …, onClick: (date, resource) => … }]`
 * - `allDayLabel`: the strip's label, in place of "All day" (an icon, say,
 *   as `rows` labels can be); `corner`: something above the labels, beside the
 *   headers (say, a button that folds `rows`)
 * - `hideRowsOnScroll`: with `height`, the extra rows and the all-day strip
 *   slip away while scrolling down the day and come back on scrolling up a
 *   little, as a phone's top bar does. They keep their place, so nothing
 *   below moves
 * - `allDayMax`: all-day lanes shown before a "+2 more" (3); the CSS variable
 *   `--lane` sets a lane's height (1.75rem), and the extra rows' least height;
 *   `--all-day-inset` sets how far in from the columns' edges the bars sit (0)
 *
 * Changing things
 * - `onSelect({ start, end, resourceId, allDay }, keys)`: an empty slot was
 *   clicked or a time dragged out, or (`allDay`) days in the all-day strip,
 *   e.g. to book it. `keys` says which of Shift, Alt, Ctrl and ⌘ were held
 *   (say, Shift to block time instead of booking it); with `shiftBlocks`, a
 *   time pointed at or dragged out with Shift held looks like blocked time;
 *   `hoverTime`: the slot pointed at has its times, with slots tall enough
 * - `onEventClick(event)`: an event was clicked (not dragged), e.g. to open it
 * - `onDayClick(date)`: a day's header was clicked (an ISO date), e.g. to show
 *   that day; `onResourceClick(resource, date)`: a resource's header
 * - `onRangeChange({ start, end, view })`: the days shown, as ISO dates (the
 *   last one included), when it first shows and whenever they change: load
 *   that range's events from your server
 * - `onEventChange(event, { start, end, resourceId }, { kind })`: makes
 *   events movable and resizable: drag one to another time, day or resource,
 *   or its bottom edge to change its length; or focus it and use ↑↓ (a slot),
 *   ←→ (a column), Shift+↑↓ (its length); Escape cancels a drag (or a
 *   selection being drawn) before it's let go. An event dragged onto the all-day
 *   strip becomes all-day there (`allDay: true`, dates only); an all-day one
 *   moves along the strip by days, or dropped on a time becomes timed, a slot
 *   long (refuse either in `isAvailable`, where `allDay` says which; a
 *   multi-day one stays all-day). Dragging (or selecting) near an
 *   edge scrolls the grid, or the page. The change spreads straight into
 *   the event (`{ ...event, ...change }`); `kind` is 'move' or 'resize', and
 *   comparing `resourceId` with the event's shows a change of resource.
 *   Update your events in response (or don't, and it stays where it was)
 * - `isAvailable({ start, end, resourceId, allDay, event })`: true, or false
 *   or the reason it isn't ('Dr Patel is away'): unavailable time is shaded
 *   (the reason on hover) and selecting, moving or resizing into it is
 *   refused, calling `onUnavailable(reason, attempt)` (to show a toast).
 *   `event` is the one being moved, so it doesn't clash with itself;
 *   `shading` is true when it's only asking what to shade (so clashes with
 *   other events, which show anyway, can be left to bookings and drops)
 * - `pinned`: an event being placed (it can be from another week): while
 *   set, a click on a time moves it there (through `onEventChange`, keeping
 *   its length); Escape or the bar's Cancel call `onPinnedChange(null)`.
 *   Clear it once you've moved it
 * - `selection`: a selection to keep outlined after `onSelect`, say while
 *   its form is open (null clears it); moved out of sight, it's scrolled to.
 *   `blocked: true` draws it as blocked time
 *
 * - `eventMenu(event)`, `slotMenu(slot)`: items for a menu on right-click
 *   (or the Menu key, or Shift+F10, on a focused event): of an event, or of
 *   an empty time or all-day day (`slot` is `{ start, end, resourceId, allDay }`).
 *   Items are `{ label, icon, shortcut, danger, disabled, onSelect }`, or
 *   `{ separator: true }`, or `{ group: 'Heading' }`; return nothing for no menu
 *
 * Drawing and words
 * - `renderEvent(event, { start, end, resource, compact })`, `renderResource(resource)`,
 *   `renderDayHeader(date, { events, resources })`: draw those yourself. A day
 *   header gets that day's events and the resources (e.g. who's in, in a view
 *   without their columns). An event's `start` and `end` follow it while it's
 *   moved or resized, so it can show its new times
 * - `eventLabel(event)`: what screen readers call an event (its title, if text)
 * - `translations`: its words (Today, All day, the views, the announcements…),
 *   over the LocaleProvider's (English and French are built in);
 *   `locale`: for the dates and times (the LocaleProvider's by default)
 * - `actions`: in the toolbar; `toolbar`: false hides it; `nav`: 'buttons'
 *   (‹ Today ›, joined; default) or 'icons' (plain ones, ‹ ⊙ ›: quieter,
 *   today's faded while it's in view)
 */
import {
  Fragment, useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type HTMLAttributes, type KeyboardEvent, type PointerEvent,
  type ReactNode,
} from 'react'
import '../icons.js'
import { Button } from '../button/Button.js'
import { Popover } from '../popover/Popover.js'
import { Tooltip } from '../tooltip/Tooltip.js'
import { DatePicker } from '../date-picker/DatePicker.js'
import { Segmented } from '../segment-group/Segmented.js'
import { Menu, type MenuEntry } from '../menu/Menu.js'
import { useLocale, useMessages } from '../format/LocaleProvider.js'
import type { CalendarMessages } from '../format/messages.js'
import { cx, partsOf, useControllable, type Classes } from '../utils.js'
import { addDays, addMinutes, minutesOfDay, parse, sameDay, startOfWeek, toISODate, toISODateTime } from './dates.js'
import '../theme.css'
import './event-calendar.css'

type Id = string | number

export type CalendarEvent = {
  id: Id
  title: ReactNode
  start: string
  end: string
  allDay?: boolean
  resourceId?: Id
  description?: ReactNode
  color?: 'accent' | 'success' | 'warning' | 'danger' | 'neutral' | (string & {})
  editable?: boolean
  blocked?: boolean
  pending?: boolean
  dimmed?: boolean
}
export type CalendarResource = {
  id: Id
  title: ReactNode
  color?: string
  hours?: { start: string, end: string }[] | null
  offLabel?: string
}
export type CalendarView = 'day' | 'week' | 'workweek' | number
export type CalendarChange = { start: string, end: string, resourceId?: Id, allDay?: boolean }
export type CalendarSelection = { start: string, end: string, resourceId?: Id, allDay: boolean }
export type CalendarKeys = { shiftKey: boolean, altKey: boolean, ctrlKey: boolean, metaKey: boolean }
export type CalendarQuery<E extends CalendarEvent = CalendarEvent> = CalendarSelection & { event?: E, shading?: boolean }
export type CalendarRow<R extends CalendarResource = CalendarResource> = {
  key: string
  label: ReactNode
  render?: (date: Date, resource: R | null) => ReactNode
  onClick?: (date: Date, resource: R | null) => void
  perColumn?: boolean
}

export type CalendarMenuItem = {
  label?: ReactNode, icon?: string, shortcut?: string, danger?: boolean, disabled?: boolean,
  separator?: boolean, group?: ReactNode, onSelect?: () => void,
}

export type CalendarTranslations = CalendarMessages

export type EventCalendarProps<E extends CalendarEvent = CalendarEvent, R extends CalendarResource = CalendarResource> =
  Omit<HTMLAttributes<HTMLDivElement>, 'children' | 'onSelect'> & {
    events?: E[]
    resources?: R[] | null
    resourceViews?: CalendarView[] | null
    view?: CalendarView
    defaultView?: CalendarView
    onViewChange?: (view: CalendarView) => void
    views?: CalendarView[]
    date?: string
    defaultDate?: string
    onDateChange?: (date: string) => void
    weekStartsOn?: 0 | 1
    startHour?: number
    endHour?: number
    slotMinutes?: number
    moveMinutes?: number
    compactMinutes?: number
    hourHeight?: string
    labelMinutes?: number
    height?: string | null
    scrollToTime?: string | null
    rows?: CalendarRow<R>[]
    allDayMax?: number
    allDayLabel?: ReactNode
    hideRowsOnScroll?: boolean
    corner?: ReactNode
    onSelect?: (selection: CalendarSelection, keys: CalendarKeys) => void
    onEventClick?: (event: E) => void
    onDayClick?: (date: string) => void
    onResourceClick?: (resource: R, date: string) => void
    onRangeChange?: (range: { start: string, end: string, view: CalendarView }) => void
    onEventChange?: (event: E, change: CalendarChange, how: { kind: 'move' | 'resize' }) => void
    isAvailable?: (query: CalendarQuery<E>) => boolean | string
    onUnavailable?: (reason: string, attempt: CalendarQuery<E>) => void
    pinned?: E | null
    selection?: (CalendarSelection & { blocked?: boolean }) | null
    shiftBlocks?: boolean
    hoverTime?: boolean
    eventMenu?: (event: E) => CalendarMenuItem[] | null | undefined
    slotMenu?: (slot: CalendarSelection) => CalendarMenuItem[] | null | undefined
    onPinnedChange?: (event: E | null) => void
    renderEvent?: (event: E, state: { start: Date, end: Date, resource: R | null, compact: boolean }) => ReactNode
    renderResource?: (resource: R) => ReactNode
    renderDayHeader?: (date: Date, day: { events: E[], resources: R[] | null }) => ReactNode
    eventLabel?: (event: E) => string
    translations?: Partial<CalendarTranslations>
    actions?: ReactNode
    toolbar?: boolean
    nav?: 'buttons' | 'icons'
    locale?: string
    classes?: Classes<'root' | 'toolbar' | 'nav' | 'title' | 'actions' | 'pinned' | 'grid' | 'corner' | 'dayHeader' | 'resourceHeader'
      | 'rowLabel' | 'rowCell' | 'allDayLabel' | 'allDay' | 'allDayEvent' | 'more' | 'gutter' | 'hour' | 'day' | 'unavailable'
      | 'event' | 'eventTitle' | 'headerButton' | 'hover' | 'eventTime' | 'resize' | 'ghost' | 'selection' | 'now' | 'nowTime' | 'status'>
  }

const named = ['accent', 'success', 'warning', 'danger', 'neutral']
// A named colour as its token, or a CSS colour as it is.
const cssColor = (color: string) => color === 'accent' ? 'var(--ui-accent)' : color === 'success' ? 'var(--ui-success)'
  : color === 'warning' ? '#d97706' : color === 'danger' ? 'var(--ui-danger)' : color === 'neutral' ? 'var(--ui-muted)' : color
// The menu's hidden trigger (Zag marks it as its context trigger, so no part of ours).
const menuAnchorStyle: CSSProperties = { position: 'fixed', top: 0, left: 0, width: 0, height: 0, overflow: 'hidden', pointerEvents: 'none' }

type Column<R> = { date: Date, iso: string, resource: R | null }
type Placed<E> = { event: E, start: Date, end: Date, column: number, columns: number }

const isAllDay = (event: CalendarEvent) => event.allDay || !event.start.includes('T')
  || event.start.slice(0, 10) !== event.end.slice(0, 10)
const minutesBetween = (a: Date, b: Date) => Math.round((b.getTime() - a.getTime()) / 60000)

// A day's events, side by side where they overlap: each takes the first
// free column in its cluster of overlapping events.
function place<E extends CalendarEvent>(events: E[]): Placed<E>[] {
  const sorted = events.map((event) => ({ event, start: parse(event.start), end: parse(event.end) }))
    .sort((a, b) => a.start.getTime() - b.start.getTime() || b.end.getTime() - a.end.getTime())
  const placed: Placed<E>[] = []
  let cluster: Placed<E>[] = []
  let clusterEnd = 0
  const close = () => {
    const columns = Math.max(1, ...cluster.map((p) => p.column + 1))
    cluster.forEach((p) => { p.columns = columns })
    cluster = []
  }
  for (const item of sorted) {
    if (cluster.length && item.start.getTime() >= clusterEnd) close()
    const taken = cluster.filter((p) => p.end > item.start).map((p) => p.column)
    let column = 0
    while (taken.includes(column)) column++
    const entry = { ...item, column, columns: 1 }
    cluster.push(entry)
    placed.push(entry)
    clusterEnd = Math.max(clusterEnd, item.end.getTime())
  }
  close()
  return placed
}

// The nearest ancestor that scrolls up and down, or the document.
function scrollParent(from: HTMLElement): HTMLElement {
  let el = from.parentElement
  while (el && el !== document.body) {
    const overflow = getComputedStyle(el).overflowY
    if ((overflow === 'auto' || overflow === 'scroll') && el.scrollHeight > el.clientHeight + 1) return el
    el = el.parentElement
  }
  return document.scrollingElement as HTMLElement
}

// What a pointer is doing: drawing out a selection, or moving or resizing an event.
type Gesture<E> = {
  kind: 'select' | 'move' | 'resize' | 'all-day' | 'place' | 'move-bar', column: number, x: number, y: number, lastX: number, lastY: number,
  // The day column (or the all-day strip) pressed, measured afresh as the grid
  // or page scrolls, and where they were scrolled to at the start.
  target: HTMLElement, width: number, from: number, exact: number, moved: boolean, keys: CalendarKeys, event?: E,
  scroll: { left: number, x: number },
}
type Preview = { kind: 'select', column: number, from: number, to: number }
  | { kind: 'all-day', columns: number[] }
  | { kind: 'move', id: Id, columns: number, minutes: number, x: number, y: number }
  | { kind: 'resize', id: Id, minutes: number }
  | { kind: 'place', column: number, from: number }
  // An event dropped across: a timed one on the all-day strip, an all-day one along it or on a time.
  | { kind: 'drop', id: Id, change: CalendarChange & { allDay: boolean }, columns: number[], from: number, to: number }

export function EventCalendar<E extends CalendarEvent = CalendarEvent, R extends CalendarResource = CalendarResource>({
  events = [], resources = null, resourceViews = null, view: viewProp, defaultView = 'week', onViewChange, views = ['day', 'week'],
  date: dateProp, defaultDate, onDateChange, weekStartsOn = 1, startHour = 7, endHour = 21, slotMinutes = 30, moveMinutes = slotMinutes, compactMinutes = 30, hourHeight = '3rem', labelMinutes = 60,
  height = null, scrollToTime = null, rows = [], allDayMax = 3, allDayLabel = null, hideRowsOnScroll = false, corner = null, onSelect, onEventClick, onDayClick, onResourceClick, onRangeChange, onEventChange, isAvailable, onUnavailable,
  pinned = null, selection = null, shiftBlocks = false, hoverTime = false, onPinnedChange, eventMenu, slotMenu, renderEvent, renderResource, renderDayHeader, eventLabel, translations, actions = null, toolbar = true, nav = 'buttons',
  locale: localeProp, className, classes, style, ...rest
}: EventCalendarProps<E, R>) {
  const app = useLocale()
  const locale = localeProp ?? app
  const part = partsOf('event-calendar', classes)
  const messages = useMessages()
  const t = { ...messages.calendar, ...translations }
  const [today] = useState(() => toISODate(new Date()))
  const [date, setDate] = useControllable(dateProp, defaultDate ?? today, onDateChange)
  const [chosenView, setView] = useControllable<CalendarView>(viewProp, defaultView, onViewChange)

  // Narrow (a phone): a day at a time.
  const root = useRef<HTMLDivElement>(null)
  const [narrow, setNarrow] = useState(false)
  useEffect(() => {
    const el = root.current
    if (!el) return
    const observer = new ResizeObserver(() => setNarrow(el.clientWidth < 640))
    observer.observe(el)
    return () => observer.disconnect()
  }, [])
  const view = narrow ? 'day' : chosenView
  const viewLabel = (v: CalendarView) => v === 'day' ? t.day : v === 'week' ? t.week : v === 'workweek' ? t.workweek : t.days(v)

  // The days shown, and how far the arrows go.
  const current = parse(date)
  const first = view === 'week' ? startOfWeek(current, weekStartsOn) : view === 'workweek' ? startOfWeek(current, 1) : current
  const count = view === 'day' ? 1 : view === 'week' ? 7 : view === 'workweek' ? 5 : Math.max(1, view)
  const step = view === 'week' || view === 'workweek' ? 7 : count
  const dates = Array.from({ length: count }, (_, i) => addDays(first, i))
  // A column per resource in this view, or everyone's events together.
  const split = !!resources?.length && (!resourceViews || resourceViews.includes(view))
  const lanes = split ? resources! : [null]
  const columns: Column<R>[] = dates.flatMap((d) => lanes.map((resource) => ({ date: d, iso: toISODate(d), resource })))
  const hours = Array.from({ length: endHour - startHour }, (_, i) => startHour + i)
  const span = (endHour - startHour) * 60

  // The days shown, reported when they change (to load their events).
  const rangeStart = toISODate(dates[0])
  const rangeEnd = toISODate(dates[dates.length - 1])
  const reportRange = useRef(onRangeChange)
  useEffect(() => { reportRange.current = onRangeChange })
  useEffect(() => { reportRange.current?.({ start: rangeStart, end: rangeEnd, view }) }, [rangeStart, rangeEnd, view])

  // The time now, for the line across today; moved on each minute.
  const [now, setNow] = useState(() => new Date())
  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 60000)
    return () => clearInterval(timer)
  }, [])

  const dayFormat = new Intl.DateTimeFormat(locale, { weekday: 'short' })
  const longDay = new Intl.DateTimeFormat(locale, { weekday: 'long', day: 'numeric', month: 'long' })
  const hourFormat = new Intl.DateTimeFormat(locale, { hour: 'numeric' })
  // 08:10, as the hours beside it, but 8:10 AM
  const timeFormat = new Intl.DateTimeFormat(locale, { hour: hourFormat.resolvedOptions().hour12 ? 'numeric' : '2-digit', minute: '2-digit' })
  const title = count === 1
    ? new Intl.DateTimeFormat(locale, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }).format(first)
    : new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'long', year: 'numeric' }).formatRange(first, dates[count - 1])
  const top = (minutes: number) => `${((minutes - startHour * 60) / span) * 100}%`
  const length = (minutes: number) => `${(minutes / span) * 100}%`
  const snap = (minutes: number) => Math.floor(minutes / slotMinutes) * slotMinutes
  const nameOf = (event: E) => eventLabel ? eventLabel(event) : typeof event.title === 'string' ? event.title : 'Event'
  const resourceName = (column: Column<R> | undefined) =>
    column?.resource && typeof column.resource.title === 'string' ? `, ${column.resource.title}` : ''
  // The columns `selection` covers: its days, and its resource's column when split by resource
  const held = (column: { iso: string, resource?: R | null }) => !!selection
    && column.iso >= selection.start.slice(0, 10) && column.iso <= selection.end.slice(0, 10)
    && (!split || !column.resource || selection.resourceId == null || String(column.resource.id) === String(selection.resourceId))
  const columnOf = (event: E, iso: string) => columns.findIndex((c) => c.iso === iso && (!split || c.resource?.id === event.resourceId))

  const [picking, setPicking] = useState(false)
  const [status, setStatus] = useState('')
  const [allDayOpen, setAllDayOpen] = useState(false)

  // Scrolling down the day the rows above the hours slip away; scrolling up a little brings them back.
  const [folded, setFolded] = useState(false)
  const foldable = hideRowsOnScroll && !!height
  const lastScroll = useRef({ top: 0, up: 0 })
  const fold = (el: HTMLElement) => {
    const top = el.scrollTop
    const delta = top - lastScroll.current.top
    lastScroll.current.top = top
    // Hidden above that, the band would show their own empty place
    const rows = [...el.querySelectorAll<HTMLElement>(':scope > :is([data-part=row-label], [data-part=all-day-label])')]
    if (top <= rows.reduce((sum, row) => sum + row.offsetHeight, 0)) { lastScroll.current.up = 0; setFolded(false) }
    else if (delta > 0) {
      lastScroll.current.up = 0
      // The bounce past the bottom isn't scrolling back up
      if (top < el.scrollHeight - el.clientHeight - 1) setFolded(true)
    } else if (delta < 0 && (lastScroll.current.up -= delta) > 6) setFolded(false)
  }
  // Another day or view: they're back, as at the top
  useEffect(() => { setFolded(false) }, [title, split])

  // ---- One menu, opened where it's wanted (right-click, or the keyboard).
  // It opens through a hidden context-menu trigger: a contextmenu event sent to
  // it at the point is how Zag places a menu there.
  const [menu, setMenu] = useState<{ entries: MenuEntry[], actions: (() => void)[] }>({ entries: [], actions: [] })
  const menuAnchor = useRef<HTMLSpanElement>(null)
  const menuPoint = useRef<{ x: number, y: number } | null>(null)
  function openMenu(x: number, y: number, items: CalendarMenuItem[] | null | undefined) {
    if (!items?.length) return false
    const actions: (() => void)[] = []
    const entries: MenuEntry[] = items.map((item) => item.separator ? { separator: true } : item.group ? { group: item.group } : {
      label: item.label, icon: item.icon, shortcut: item.shortcut, danger: item.danger, disabled: item.disabled,
      value: actions.push(item.onSelect ?? (() => {})) - 1,
    })
    setMenu({ entries, actions })
    menuPoint.current = { x, y }
    return true
  }
  // Once the items have rendered, open it at the point.
  useEffect(() => {
    const point = menuPoint.current
    if (!point || !menuAnchor.current) return
    menuPoint.current = null
    menuAnchor.current.dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true, clientX: point.x, clientY: point.y }))
  })

  // ---- Availability: true, or the reason it isn't (false gives the default).
  const resourceOf = (id: Id | undefined) => (id === undefined ? undefined : resources?.find((r) => r.id === id))
  const clock = (time: string) => Number(time.slice(0, 2)) * 60 + Number(time.slice(3, 5))
  // Outside a resource's `hours` (timed only): its offLabel.
  const hoursReason = (query: CalendarQuery<E>) => {
    const hours = resourceOf(query.resourceId)?.hours
    if (!hours || query.allDay) return null
    const from = clock(query.start.slice(11))
    const to = query.end.slice(0, 10) === query.start.slice(0, 10) ? clock(query.end.slice(11)) : 24 * 60
    const fits = hours.some((h) => from >= clock(h.start) && to <= clock(h.end))
    return fits ? null : resourceOf(query.resourceId)?.offLabel ?? t.unavailable
  }
  const reasonFor = (query: CalendarQuery<E>): string | null => {
    const off = hoursReason(query)
    if (off) return off
    const answer = isAvailable?.(query) ?? true
    return answer === true ? null : answer === false ? t.unavailable : answer
  }
  const timed = (column: Column<R>, from: number, to: number, event?: E): CalendarQuery<E> => ({
    start: toISODateTime(addMinutes(column.date, from)), end: toISODateTime(addMinutes(column.date, to)), allDay: false,
    ...(column.resource && { resourceId: column.resource.id }), ...(event && { event }),
  })
  // A column's unavailable time, slot by slot, merged into runs with one reason.
  const unavailableRuns = (column: Column<R>) => {
    if (!isAvailable && !column.resource?.hours) return []
    const runs: { from: number, to: number, reason: string }[] = []
    for (let from = startHour * 60; from < endHour * 60; from += slotMinutes) {
      const reason = reasonFor({ ...timed(column, from, from + slotMinutes), shading: true })
      const last = runs[runs.length - 1]
      if (!reason) continue
      if (last && last.to === from && last.reason === reason) last.to = from + slotMinutes
      else runs.push({ from, to: from + slotMinutes, reason })
    }
    return runs
  }
  // Worked out again only when what it depends on changes, not on every
  // pointer move while dragging (keep `isAvailable` stable: useCallback).
  const shadingKey = columns.map((c) => `${c.iso}:${c.resource?.id ?? ''}:${JSON.stringify(c.resource?.hours ?? null)}:${c.resource?.offLabel ?? ''}`).join('|')
  const shading = useMemo(() => columns.map(unavailableRuns),
    [shadingKey, isAvailable, startHour, endHour, slotMinutes, t.unavailable]) // eslint-disable-line react-hooks/exhaustive-deps

  const refuse = (reason: string, attempt: CalendarQuery<E>) => {
    setStatus(reason)
    onUnavailable?.(reason, attempt)
  }

  // ---- Changing events: by pointer (previewed until it's dropped) or by keyboard.
  const grid = useRef<HTMLDivElement>(null)
  const gesture = useRef<Gesture<E> | null>(null)
  // Shift held over an empty time or while dragging one out: with shiftBlocks, it's drawn as blocked time
  const [shiftHeld, setShiftHeld] = useState(false)
  const [hoverSlot, setHoverSlotState] = useState<{ column: number, from: number } | null>(null)
  const [preview, setPreviewState] = useState<Preview | null>(null)
  // Also kept in a ref: a quick click ends before React renders the preview it set.
  const latestPreview = useRef<Preview | null>(null)
  const setPreview = (next: Preview | null) => {
    latestPreview.current = next
    setPreviewState(next)
  }
  const refocus = useRef<Id | null>(null)
  const suppressClick = useRef(false)
  const strip = useRef<HTMLDivElement>(null)

  const pickingTime = preview?.kind === 'select' || !!hoverSlot
  // Pressed or let go without moving: the look and onSelect's keys follow too
  useEffect(() => {
    if (!pickingTime || !shiftBlocks) return
    const onKey = (e: globalThis.KeyboardEvent) => {
      if (e.key !== 'Shift') return
      if (gesture.current) gesture.current.keys = { ...gesture.current.keys, shiftKey: e.type === 'keydown' }
      setShiftHeld(e.type === 'keydown')
    }
    window.addEventListener('keydown', onKey)
    window.addEventListener('keyup', onKey)
    return () => { window.removeEventListener('keydown', onKey); window.removeEventListener('keyup', onKey) }
  }, [pickingTime, shiftBlocks])

  // `byMinutes` kept to the day's hours: an event moves or grows no further than
  // the grid shows (one already past an edge doesn't go further past it), and
  // shrinks to a slot at the shortest (one already shorter doesn't shrink).
  function withinHours(event: E, kind: 'move' | 'resize', byMinutes: number) {
    const start = parse(event.start)
    const from = minutesOfDay(start)
    const length = minutesBetween(start, parse(event.end))
    const latest = Math.max(0, endHour * 60 - from - length)
    const earliest = kind === 'move' ? Math.min(0, startHour * 60 - from) : Math.min(0, slotMinutes - length)
    return Math.max(earliest, Math.min(latest, byMinutes))
  }

  // How far a drag by `delta` minutes moves an event: its start onto the move
  // grid (10:55 a step down is 11:00), and nowhere for a drag that's only sideways.
  function moveBy(event: E, delta: number) {
    if (Math.abs(delta) < moveMinutes / 2) return 0
    const from = minutesOfDay(parse(event.start))
    return Math.round((from + delta) / moveMinutes) * moveMinutes - from
  }

  // Where a pinned event placed at `minute` starts: on a slot, ending by the day's last hour.
  function placeAt(minute: number) {
    if (!pinned) return minute
    const length = minutesBetween(parse(pinned.start), parse(pinned.end)) || slotMinutes
    const latest = startHour * 60 + Math.floor((span - length) / slotMinutes) * slotMinutes
    return Math.max(startHour * 60, Math.min(latest, minute))
  }

  // Where an event would go if moved by `byColumns` and `byMinutes` (or resized by `byMinutes`).
  function target(event: E, kind: 'move' | 'resize', byColumns: number, byMinutes: number) {
    const start = parse(event.start)
    const end = parse(event.end)
    const from = columnOf(event, event.start.slice(0, 10))
    if (from < 0) return null
    byMinutes = withinHours(event, kind, byMinutes)
    if (!byColumns && !byMinutes) return null
    if (kind === 'resize') {
      const newEnd = addMinutes(end, byMinutes)
      if (minutesBetween(start, newEnd) < slotMinutes) return null
      return { start, end: newEnd, column: columns[from] }
    }
    const column = columns[Math.max(0, Math.min(columns.length - 1, from + byColumns))]
    const days = Math.round((column.date.getTime() - columns[from].date.getTime()) / 86400000)
    return { start: addMinutes(addDays(start, days), byMinutes), end: addMinutes(addDays(end, days), byMinutes), column }
  }

  // Its new column's resource, or (in a view without their columns) its own.
  const queryFor = (event: E, next: { start: Date, end: Date, column: Column<R> }): CalendarQuery<E> => {
    const resourceId = next.column.resource ? next.column.resource.id : event.resourceId
    return { start: toISODateTime(next.start), end: toISODateTime(next.end), allDay: false, event, ...(resourceId != null && { resourceId }) }
  }

  // Applies a change (after checking it's allowed).
  function commit(event: E, kind: 'move' | 'resize', next: { start: Date, end: Date, column: Column<R> }) {
    const query = queryFor(event, next)
    const reason = reasonFor(query)
    if (reason) return refuse(reason, query)
    refocus.current = event.id
    setStatus(kind === 'resize'
      ? t.resized(nameOf(event), timeFormat.format(next.end))
      : t.moved(nameOf(event), `${longDay.format(next.start)}, ${timeFormat.format(next.start)}${resourceName(next.column)}`))
    onEventChange?.(event, {
      start: query.start, end: query.end, ...(query.resourceId != null && { resourceId: query.resourceId }),
    }, { kind })
  }

  function drop(event: E, p: Extract<Preview, { kind: 'drop' }>) {
    const query: CalendarQuery<E> = { ...p.change, event }
    const reason = reasonFor(query)
    if (reason) return refuse(reason, query)
    const column = columns[p.columns[0]]
    refocus.current = event.id
    setStatus(t.moved(nameOf(event), `${longDay.format(parse(p.change.start))}, ${p.change.allDay ? t.allDay.toLowerCase() : timeFormat.format(parse(p.change.start))}${resourceName(column)}`))
    onEventChange?.(event, p.change, { kind: 'move' })
  }

  function change(event: E, kind: 'move' | 'resize', byColumns: number, byMinutes: number) {
    const next = target(event, kind, byColumns, byMinutes)
    if (next) commit(event, kind, next)
  }

  const keysOf = (e: PointerEvent) => ({ shiftKey: e.shiftKey, altKey: e.altKey, ctrlKey: e.ctrlKey, metaKey: e.metaKey })
  const minuteAt = (y: number, box: { top: number, height: number }) =>
    startHour * 60 + snap(Math.max(0, Math.min(span - 1, ((y - box.top) / box.height) * span)))

  function begin(e: PointerEvent<HTMLElement>, kind: Gesture<E>['kind'], column: number, event?: E) {
    if (e.button !== 0) return
    e.stopPropagation()
    // A drop across swaps the element dragged, so the click that would clear this may never come.
    suppressClick.current = false
    try { e.currentTarget.setPointerCapture(e.pointerId) } catch { /* not a live pointer */ }
    // Where things are scrolled at the start: a drag near an edge scrolls the
    // grid (or the page), and positions are measured again as it does.
    const scroll = { left: grid.current?.scrollLeft ?? 0, x: scrollX }
    const point = { x: e.clientX, y: e.clientY, lastX: e.clientX, lastY: e.clientY, moved: false, keys: keysOf(e), scroll }
    setShiftHeld(e.shiftKey)
    if (kind === 'all-day' || kind === 'move-bar') {
      // The strip spans every column: which one is under the pointer.
      const target = strip.current!
      const box = target.getBoundingClientRect()
      const width = box.width / columns.length
      const at = Math.max(0, Math.min(columns.length - 1, Math.floor((e.clientX - box.left) / width)))
      gesture.current = { kind, column: at, ...point, target, width, from: at, exact: 0, event }
      if (kind === 'all-day') setPreview({ kind: 'all-day', columns: [at] })
      return
    }
    const day = e.currentTarget.closest<HTMLElement>('[data-part=day][role=gridcell]')!
    const box = day.getBoundingClientRect()
    const from = minuteAt(e.clientY, box)
    gesture.current = { kind, column, ...point, target: day, width: box.width, from, exact: exactMinute(e.clientY, box), event }
    if (kind === 'select') setPreview({ kind: 'select', column, from, to: from + slotMinutes })
    if (kind === 'place') setPreview({ kind: 'place', column, from: placeAt(from) })
  }

  // The minute of the day at a height in a day column (not snapped).
  const exactMinute = (y: number, box: { top: number, height: number }) =>
    startHour * 60 + Math.max(0, Math.min(span - 1, ((y - box.top) / box.height) * span))

  // The columns from one to another (with resources, only the first one's resource).
  const columnRange = (a: number, b: number) => {
    const lo = Math.min(a, b)
    const hi = Math.max(a, b)
    return columns.map((_, i) => i).filter((i) => i >= lo && i <= hi && columns[i].resource === columns[a].resource)
  }

  // What's under the pointer: a day on the all-day strip (first: when sticky, it lies over the hours),
  // a time in a day column, or neither.
  function spotAt(x: number, y: number): { allDay: boolean, column: number, minute: number } | null {
    const bar = folded ? undefined : strip.current?.getBoundingClientRect()
    if (bar && x >= bar.left && x < bar.right && y >= bar.top && y < bar.bottom) {
      return { allDay: true, column: Math.max(0, Math.min(columns.length - 1, Math.floor((x - bar.left) / (bar.width / columns.length)))), minute: 0 }
    }
    const days = grid.current?.querySelectorAll<HTMLElement>('[data-part=day][role=gridcell]') ?? []
    for (let i = 0; i < days.length; i++) {
      const box = days[i].getBoundingClientRect()
      if (x >= box.left && x < box.right && y >= box.top) return { allDay: false, column: i, minute: minuteAt(y, box) }
    }
    return null
  }

  // A timed event over the strip: all-day on that day.
  function toAllDay(event: E, at: number): Preview {
    const column = columns[at]
    const resourceId = column.resource ? column.resource.id : event.resourceId
    return { kind: 'drop', id: event.id, change: { start: column.iso, end: column.iso, allDay: true, ...(resourceId != null && { resourceId }) }, columns: [at], from: 0, to: 0 }
  }

  // An all-day event, grabbed at column `grabbed`: along the strip by whole days, or onto a time, a slot long.
  function dropBar(event: E, grabbed: number, spot: { allDay: boolean, column: number, minute: number }): Preview | null {
    const column = columns[spot.column]
    const resourceId = column.resource ? column.resource.id : event.resourceId
    if (spot.allDay) {
      const days = Math.round((column.date.getTime() - columns[grabbed].date.getTime()) / 86400000)
      if (!days && resourceId === event.resourceId) return null
      const shift = (value: string) => value.includes('T') ? toISODateTime(addDays(parse(value), days)) : toISODate(addDays(parse(value), days))
      const start = shift(event.start)
      const end = shift(event.end)
      const covered = columns.map((c, i) => (c.iso >= start.slice(0, 10) && c.iso <= end.slice(0, 10) && (!split || c.resource?.id === resourceId) ? i : -1))
      return { kind: 'drop', id: event.id, change: { start, end, allDay: true, ...(resourceId != null && { resourceId }) }, columns: covered.filter((i) => i >= 0), from: 0, to: 0 }
    }
    // A multi-day event has no length to keep on one day.
    if (event.start.slice(0, 10) !== event.end.slice(0, 10)) return null
    const from = Math.min(spot.minute, endHour * 60 - slotMinutes)
    const query = timed(column, from, from + slotMinutes)
    return { kind: 'drop', id: event.id, change: { start: query.start, end: query.end, allDay: false, ...(resourceId != null && { resourceId }) }, columns: [spot.column], from, to: from + slotMinutes }
  }

  function track(e: PointerEvent) {
    const g = gesture.current
    if (!g) return
    g.lastX = e.clientX
    g.lastY = e.clientY
    // Keys pressed or let go on the way count, for the look and for onSelect
    g.keys = keysOf(e)
    setShiftHeld(e.shiftKey)
    if (!g.moved && Math.hypot(e.clientX - g.x, e.clientY - g.y) < 4) return
    g.moved = true
    updatePreview()
    autoScroll()
  }

  // The preview from the pointer's last position, measured afresh, so it
  // stays right while the grid or the page scrolls under it.
  function updatePreview() {
    const g = gesture.current
    if (!g) return
    if (g.kind === 'move-bar') {
      const spot = spotAt(g.lastX, g.lastY)
      return setPreview(spot && dropBar(g.event!, g.from, spot))
    }
    if (g.kind === 'move') {
      const spot = spotAt(g.lastX, g.lastY)
      if (spot?.allDay) return setPreview(toAllDay(g.event!, spot.column))
    }
    const box = g.target.getBoundingClientRect()
    if (g.kind === 'all-day') {
      const at = Math.max(0, Math.min(columns.length - 1, Math.floor((g.lastX - box.left) / g.width)))
      return setPreview({ kind: 'all-day', columns: columnRange(g.from, at) })
    }
    const perMinute = box.height / span
    if (g.kind === 'select') {
      const at = minuteAt(g.lastY, box)
      setPreview({ kind: 'select', column: g.column, from: Math.min(g.from, at), to: Math.max(g.from, at) + slotMinutes })
    } else if (g.kind === 'place') {
      setPreview({ kind: 'place', column: g.column, from: placeAt(minuteAt(g.lastY, box)) })
    } else {
      if (g.kind === 'move') {
        const scrolledX = (grid.current?.scrollLeft ?? 0) - g.scroll.left + scrollX - g.scroll.x
        const byColumns = Math.round((g.lastX - g.x + scrolledX) / g.width)
        const byMinutes = withinHours(g.event!, 'move', moveBy(g.event!, exactMinute(g.lastY, box) - g.exact))
        setPreview({ kind: 'move', id: g.event!.id, columns: byColumns, minutes: byMinutes, x: byColumns * g.width, y: byMinutes * perMinute })
      } else {
        // A resize ends on the grid (8:10 – 8:25 stretches to 9:00, not 9:05), wherever it started.
        const byMinutes = Math.round(exactMinute(g.lastY, box) / slotMinutes) * slotMinutes - minutesOfDay(parse(g.event!.end))
        setPreview({ kind: 'resize', id: g.event!.id, minutes: withinHours(g.event!, 'resize', byMinutes) })
      }
    }
  }

  // Near an edge while dragging: scroll that way, faster the closer it is,
  // each frame until the pointer moves away or lets go. Up and down scrolls
  // the grid when it has a `height` (below its sticky headers), or else the
  // page; sideways, the grid when it's wider than its box.
  const scrolling = useRef(false)
  function autoScroll() {
    if (scrolling.current) return
    scrolling.current = true
    // Each loop belongs to one gesture: one left over from the last drag stops.
    const owner = gesture.current
    const step = () => {
      const g = gesture.current
      const el = grid.current
      if (!g || g !== owner || !g.moved || !el) return void (scrolling.current = false)
      const box = el.getBoundingClientRect()
      const edge = 48
      const speed = (near: number) => Math.ceil(Math.min(1, Math.max(0, (edge - near) / edge)) * 18)
      let vy = 0
      let vx = 0
      // Not up and down along the strip: what's under the pointer would slide away.
      if (g.kind !== 'all-day' && !spotAt(g.lastX, g.lastY)?.allDay) {
        const scroller = el.scrollHeight > el.clientHeight + 1 ? el : scrollParent(el)
        // The grid below its sticky headers; the page (whose top can sit under
        // a fixed top bar); or an app shell's scrolling page.
        const area = scroller === el ? { top: box.top + (parseFloat(el.style.getPropertyValue('--sticky-total')) || 0), bottom: box.bottom }
          : scroller === document.scrollingElement ? { top: 64, bottom: innerHeight }
          : scroller.getBoundingClientRect()
        vy = g.lastY < area.top + edge ? -speed(g.lastY - area.top) : g.lastY > area.bottom - edge ? speed(area.bottom - g.lastY) : 0
        const before = scroller.scrollTop
        scroller.scrollTop += vy
        // Already at the end: nothing more to scroll.
        if (scroller.scrollTop === before) vy = 0
      }
      if (el.scrollWidth > el.clientWidth + 1) {
        const left = box.left + (el.querySelector<HTMLElement>('[data-part=gutter]')?.offsetWidth ?? 0)
        vx = g.lastX < left + edge ? -speed(g.lastX - left) : g.lastX > box.right - edge ? speed(box.right - g.lastX) : 0
        const before = el.scrollLeft
        el.scrollLeft += vx
        if (el.scrollLeft === before) vx = 0
      }
      if (!vx && !vy) return void (scrolling.current = false)
      updatePreview()
      requestAnimationFrame(step)
    }
    requestAnimationFrame(step)
  }

  function end() {
    const g = gesture.current
    gesture.current = null
    scrolling.current = false
    const p = latestPreview.current
    setPreview(null)
    if (!g) return
    if (g.kind === 'select' && p?.kind === 'select') {
      const column = columns[g.column]
      const query = timed(column, p.from, p.to)
      const reason = reasonFor(query)
      if (reason) return refuse(reason, query)
      setStatus(t.selected(`${longDay.format(addMinutes(column.date, p.from))}, ${timeFormat.format(addMinutes(column.date, p.from))} – ${timeFormat.format(addMinutes(column.date, p.to))}${resourceName(column)}`))
      onSelect?.({ start: query.start, end: query.end, allDay: false, ...(column.resource && { resourceId: column.resource.id }) }, g.keys)
      return
    }
    if (g.kind === 'all-day' && p?.kind === 'all-day') {
      const firstColumn = columns[p.columns[0]]
      const lastColumn = columns[p.columns[p.columns.length - 1]]
      const query: CalendarQuery<E> = { start: firstColumn.iso, end: lastColumn.iso, allDay: true, ...(firstColumn.resource && { resourceId: firstColumn.resource.id }) }
      const reason = reasonFor(query)
      if (reason) return refuse(reason, query)
      setStatus(t.selected(`${longDay.format(firstColumn.date)}${p.columns.length > 1 ? ` – ${longDay.format(lastColumn.date)}` : ''}, ${t.allDay.toLowerCase()}${resourceName(firstColumn)}`))
      onSelect?.({ start: query.start, end: query.end, allDay: true, ...(firstColumn.resource && { resourceId: firstColumn.resource.id }) }, g.keys)
      return
    }
    if (g.kind === 'place' && p?.kind === 'place' && pinned) {
      const duration = minutesBetween(parse(pinned.start), parse(pinned.end)) || slotMinutes
      const column = columns[p.column]
      commit(pinned, 'move', { start: addMinutes(column.date, p.from), end: addMinutes(column.date, p.from + duration), column })
      return
    }
    if (!g.moved || !g.event) return
    // The click that follows a drag isn't a click on the event.
    suppressClick.current = true
    if (p?.kind === 'drop') return drop(g.event, p)
    if (p?.kind === 'move' && (p.columns || p.minutes)) change(g.event, 'move', p.columns, p.minutes)
    if (p?.kind === 'resize' && p.minutes) change(g.event, 'resize', 0, p.minutes)
  }

  function cancel() {
    gesture.current = null
    scrolling.current = false
    setPreview(null)
  }

  // Escape mid-drag: nothing happens, and letting go isn't a click on the event either.
  useEffect(() => {
    const escape = (e: globalThis.KeyboardEvent) => {
      const g = gesture.current
      if (e.key !== 'Escape' || !g) return
      e.preventDefault()
      e.stopPropagation()
      if (g.moved && g.event) suppressClick.current = true
      gesture.current = null
      scrolling.current = false
      setPreview(null)
    }
    addEventListener('keydown', escape, true)
    return () => removeEventListener('keydown', escape, true)
  }, [])

  function keyDown(e: KeyboardEvent, event: E) {
    if (!editable(event)) return
    const keys: Record<string, [number, number]> = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] }
    const move = keys[e.key]
    if (!move) return
    e.preventDefault()
    const [byColumns, steps] = move
    if (e.shiftKey && !byColumns) return change(event, 'resize', 0, steps * slotMinutes)
    // Up or down to the next line of the move grid, from wherever it starts
    const from = minutesOfDay(parse(event.start))
    const byMinutes = steps > 0 ? (Math.floor(from / moveMinutes) + 1) * moveMinutes - from
      : steps < 0 ? (Math.ceil(from / moveMinutes) - 1) * moveMinutes - from : 0
    change(event, 'move', byColumns, byMinutes)
  }

  // The slot under the pointer: tinted (in its resource's colour) when it can
  // be selected; when placing a pinned event, its preview. Escape stops placing.
  const setHoverSlot = (next: { column: number, from: number } | null) => {
    if (next?.column !== hoverSlot?.column || next?.from !== hoverSlot?.from) setHoverSlotState(next)
  }
  function hover(e: PointerEvent<HTMLElement>, column: number) {
    if (gesture.current) return setHoverSlot(null)
    const box = e.currentTarget.closest('[data-part=day][role=gridcell]')!.getBoundingClientRect()
    const from = minuteAt(e.clientY, box)
    if (pinned) return setPreview({ kind: 'place', column, from: placeAt(from) })
    setShiftHeld(e.shiftKey)
    // Over the empty column (or its shading), not an event.
    const over = e.target as HTMLElement
    setHoverSlot(onSelect && (over === e.currentTarget || over.dataset.part === 'unavailable') ? { column, from } : null)
  }
  useEffect(() => {
    if (!pinned) return
    const escape = (e: globalThis.KeyboardEvent) => { if (e.key === 'Escape') onPinnedChange?.(null) }
    addEventListener('keydown', escape)
    return () => removeEventListener('keydown', escape)
  }, [pinned, onPinnedChange])

  // A moved event lands in another column (a new element): focus it again.
  useEffect(() => {
    if (refocus.current == null) return
    grid.current?.querySelector<HTMLElement>(`[data-event-id="${CSS.escape(String(refocus.current))}"]`)?.focus()
    refocus.current = null
  })

  // ---- Scrolling inside `height`: the header rows stick, each below the last.
  useLayoutEffect(() => {
    const el = grid.current
    if (!el || !height) return
    let offset = 0
    const rowsSeen = new Set<string>()
    for (const cell of el.querySelectorAll<HTMLElement>('[data-sticky-row]')) {
      const row = cell.dataset.stickyRow!
      if (!rowsSeen.has(row)) {
        rowsSeen.add(row)
        el.style.setProperty(`--sticky-${row}`, `${offset}px`)
        offset += cell.getBoundingClientRect().height
      }
    }
    el.style.setProperty('--sticky-total', `${offset}px`)
  })
  // Now's time in the gutter, and the label it would sit on (within about a label's height) left out
  const gutter = useRef<HTMLDivElement>(null)
  const nowShown = dates.some((d) => sameDay(d, now)) && minutesOfDay(now) >= startHour * 60 && minutesOfDay(now) < endHour * 60
  const [gutterHeight, setGutterHeight] = useState(0)
  useLayoutEffect(() => setGutterHeight(gutter.current?.offsetHeight ?? 0), [hours.length, hourHeight])
  const covers = (minute: number) => gutterHeight > 0 && Math.abs(minute - minutesOfDay(now)) * gutterHeight / (hours.length * 60) < 14

  // A kept selection moved out of sight (its form picked another time): scrolled to, in the middle;
  // on a day (no time), the rows above the hours come back to show it
  useEffect(() => {
    if (selection?.allDay) setFolded(false)
    const el = grid.current
    const outline = el?.querySelector<HTMLElement>('[data-part=selection][data-held]:not([data-all-day])')
    if (!el || !outline || !height) return
    const sticky = parseFloat(el.style.getPropertyValue('--sticky-total')) || 0
    const view = el.getBoundingClientRect()
    const box = outline.getBoundingClientRect()
    if (box.top >= view.top + sticky && box.bottom <= view.bottom) return
    const middle = el.scrollTop + (box.top + box.height / 2) - (view.top + sticky + (view.height - sticky) / 2)
    el.scrollTo({ top: middle, behavior: 'smooth' })
  }, [selection?.start, selection?.end, selection?.resourceId, selection?.allDay, height])

  // Opens scrolled to `scrollToTime` ('now' when today's shown), once.
  const scrolled = useRef(false)
  useLayoutEffect(() => {
    const el = grid.current
    if (!el || !height || !scrollToTime || scrolled.current) return
    scrolled.current = true
    const day = el.querySelector<HTMLElement>('[data-part=day][role=gridcell]')
    if (!day) return
    const [h, m] = scrollToTime === 'now' ? [now.getHours() - 1, 0] : scrollToTime.split(':').map(Number)
    const minutes = Math.max(startHour * 60, Math.min(endHour * 60, h * 60 + (m || 0)))
    const sticky = parseFloat(el.style.getPropertyValue('--sticky-total')) || 0
    el.scrollTop = day.offsetTop + ((minutes - startHour * 60) / span) * day.offsetHeight - sticky
    // Opening there isn't scrolling down: the rows above the hours stay
    lastScroll.current.top = el.scrollTop
  })

  // ---- All-day and multi-day events: bars across the columns they cover, in lanes.
  const allDay = events.filter(isAllDay).flatMap((event) => {
    const from = event.start.slice(0, 10)
    const to = event.end.slice(0, 10)
    const covered = columns.map((c, i) => (c.iso >= from && c.iso <= to && (!split || c.resource?.id === event.resourceId) ? i : -1))
      .filter((i) => i >= 0)
    // Runs of neighbouring columns (with resources, a day's column for the event's resource).
    const runs: number[][] = []
    for (const i of covered) {
      const run = runs[runs.length - 1]
      if (run && run[run.length - 1] === i - 1) run.push(i)
      else runs.push([i])
    }
    return runs.map((run) => ({ event, first: run[0], length: run.length, lane: 0, continued: false }))
  })
  allDay.sort((a, b) => a.first - b.first || b.length - a.length)
  const laneEnds: number[] = []
  for (const bar of allDay) {
    let lane = laneEnds.findIndex((endAt) => endAt < bar.first)
    if (lane < 0) lane = laneEnds.length
    laneEnds[lane] = bar.first + bar.length - 1
    bar.lane = lane
  }
  // Past `allDayMax` lanes, the rest fold into a "+2 more" per column (until opened).
  const folding = laneEnds.length > allDayMax && !allDayOpen
  const shownLanes = folding ? allDayMax - 1 : laneEnds.length
  // Folded bars still show in the columns where a shown lane is free there
  // (a bar starting under two full lanes can show on its later, emptier days):
  // they're cut into pieces, each in the lowest lane free along it.
  type Bar = (typeof allDay)[number]
  const shownBars: Bar[] = allDay.filter((bar) => bar.lane < shownLanes)
  const hiddenCount = columns.map(() => 0)
  if (folding) {
    const taken = columns.map((_, i) => new Set(shownBars.filter((bar) => i >= bar.first && i < bar.first + bar.length).map((bar) => bar.lane)))
    for (const bar of allDay.filter((b) => b.lane >= shownLanes)) {
      let piece: Bar | null = null
      for (let i = bar.first; i < bar.first + bar.length; i++) {
        const lane = Array.from({ length: shownLanes }, (_, l) => l).find((l) => !taken[i].has(l))
        if (lane === undefined) { hiddenCount[i]++; piece = null; continue }
        if (piece && piece.lane === lane && piece.first + piece.length === i) piece.length++
        // A piece after the bar's start continues it (drawn with a square left end).
        else shownBars.push(piece = { ...bar, first: i, length: 1, lane, continued: i > bar.first })
        taken[i].add(lane)
      }
    }
  }
  const hiddenIn = (i: number) => hiddenCount[i]

  const barColor = (event: E) => event.color ?? resourceOf(event.resourceId)?.color ?? 'accent'
  // The events on a day, for its header.
  const eventsOn = (d: Date) => events.filter((event) => event.start.slice(0, 10) <= toISODate(d) && event.end.slice(0, 10) >= toISODate(d))
  const twoRows = split && count > 1
  const editable = (event: E) => !!onEventChange && event.editable !== false && !event.pending
  const pinnedMinutes = pinned ? minutesBetween(parse(pinned.start), parse(pinned.end)) || slotMinutes : 0
  // The header rows, numbered for sticking: days, resources, extra rows, the all-day strip.
  let rowNumber = 0
  const dayRow = !split || count > 1 ? rowNumber++ : -1
  const resourceRow = split ? rowNumber++ : -1
  const extraRows = rows.map(() => rowNumber++)
  const allDayRow = rowNumber

  // The preview's problem, if any, shown as it's dragged.
  const previewReason = (() => {
    if (!preview || !isAvailable) return null
    if (preview.kind === 'select') return reasonFor(timed(columns[preview.column], preview.from, preview.to))
    if (preview.kind === 'place') return pinned ? reasonFor(timed(columns[preview.column], preview.from, preview.from + pinnedMinutes, pinned)) : null
    if (preview.kind === 'all-day') {
      const a = columns[preview.columns[0]]
      const b = columns[preview.columns[preview.columns.length - 1]]
      return reasonFor({ start: a.iso, end: b.iso, allDay: true, ...(a.resource && { resourceId: a.resource.id }) })
    }
    const event = events.find((e) => e.id === preview.id)
    if (preview.kind === 'drop') return event ? reasonFor({ ...preview.change, event }) : null
    const next = event && (preview.kind === 'move' ? target(event, 'move', preview.columns, preview.minutes) : target(event, 'resize', 0, preview.minutes))
    return next && event ? reasonFor(queryFor(event, next)) : null
  })()

  return (
    <div {...rest} {...part('root')} ref={root} className={cx(className, classes?.root)} data-placing={pinned ? '' : undefined}
      style={{ ...style, '--columns': columns.length, '--hour-height': hourHeight } as CSSProperties}>
      {toolbar && (
        <div {...part('toolbar')}>
          {/* Before the title, so the arrows stay put as its length changes */}
          {nav === 'icons'
            ? (
              <div {...part('nav')} role="group" data-look="icons">
                <Button size="sm" variant="ghost" icon="lucide:chevron-left" aria-label={t.previous} onClick={() => setDate(toISODate(addDays(current, -step)))} />
                <Tooltip content={t.today}>
                  <Button size="sm" variant="ghost" icon="lucide:circle-dot" aria-label={t.today} disabled={dates.some((d) => sameDay(d, now))} onClick={() => setDate(toISODate(now))} />
                </Tooltip>
                <Button size="sm" variant="ghost" icon="lucide:chevron-right" aria-label={t.next} onClick={() => setDate(toISODate(addDays(current, step)))} />
              </div>
            )
            : (
              <div {...part('nav')} role="group">
                <Button size="sm" icon="lucide:chevron-left" aria-label={t.previous} onClick={() => setDate(toISODate(addDays(current, -step)))} />
                <Button size="sm" onClick={() => setDate(today)}>{t.today}</Button>
                <Button size="sm" icon="lucide:chevron-right" aria-label={t.next} onClick={() => setDate(toISODate(addDays(current, step)))} />
              </div>
            )}
          {/* The title opens a month, to jump to any date. */}
          <Popover placement="bottom-start" open={picking} onOpenChange={setPicking} trigger={
            <button type="button" {...part('title')} aria-label={`${title}: ${t.pickDate}`}>
              <span>{title}</span><iconify-icon icon="lucide:chevrons-up-down" aria-hidden="true" />
            </button>
          }>
            <DatePicker inline value={date} locale={locale} onValueChange={(value) => { if (value) { setDate(value); setPicking(false) } }} />
          </Popover>
          <div {...part('actions')}>
            {!narrow && views.length > 1 && (
              <Segmented size="sm" aria-label={t.view} items={views.map((v) => ({ value: String(v), label: viewLabel(v) }))}
                value={String(chosenView)} onValueChange={(v) => v && setView(/^\d+$/.test(v) ? Number(v) : v as CalendarView)} />
            )}
            {actions}
          </div>
        </div>
      )}

      {pinned && (
        <div {...part('pinned')} role="status">
          <iconify-icon icon="lucide:move" aria-hidden="true" />
          <span>{t.placing(nameOf(pinned))}</span>
          <Button size="sm" variant="ghost" onClick={() => onPinnedChange?.(null)}>{t.cancel}</Button>
        </div>
      )}

      <div {...part('grid')} ref={grid} role="grid" aria-label={title} data-two-rows={twoRows || undefined}
        data-scroll={height ? '' : undefined} data-folded={folded || undefined} style={height ? { maxHeight: height } : undefined}
        onScroll={foldable ? (e) => fold(e.currentTarget) : undefined}>
        {/* Headers: the days (spanning their resources), then the resources. */}
        <div {...part('corner')} data-sticky-row={dayRow >= 0 ? dayRow : resourceRow}
          style={{ gridRow: twoRows ? 'span 2' : undefined, top: `var(--sticky-${dayRow >= 0 ? dayRow : resourceRow})` }}>{corner}</div>
        {dayRow >= 0 && dates.map((d) => (
          <div key={toISODate(d)} {...part('day-header')} role="columnheader" data-today={sameDay(d, now) || undefined}
            data-sticky-row={dayRow} style={{ gridColumn: `span ${lanes.length}`, top: `var(--sticky-${dayRow})` }}>
            {(() => {
              const content = renderDayHeader ? renderDayHeader(d, { events: eventsOn(d), resources }) : <><span>{dayFormat.format(d)}</span><strong>{d.getDate()}</strong></>
              return onDayClick
                ? <button type="button" {...part('header-button')} onClick={() => onDayClick(toISODate(d))} aria-label={longDay.format(d)}>{content}</button>
                : content
            })()}
          </div>
        ))}
        {resourceRow >= 0 && columns.map((c) => (
          <div key={`${c.iso}-${c.resource!.id}`} {...part('resource-header')} role="columnheader" data-colored={c.resource!.color ? '' : undefined}
            data-sticky-row={resourceRow} style={{ top: `var(--sticky-${resourceRow})`, ...(c.resource!.color && { '--resource-color': cssColor(c.resource!.color) }) } as CSSProperties}>
            {onResourceClick
              ? <button type="button" {...part('header-button')} onClick={() => onResourceClick(c.resource!, c.iso)}>
                  {renderResource ? renderResource(c.resource!) : c.resource!.title}
                </button>
              : renderResource ? renderResource(c.resource!) : c.resource!.title}
          </div>
        ))}

        {rows.map((row, r) => <Fragment key={row.key}>
          <div {...part('row-label')} data-foldable="" data-sticky-row={extraRows[r]} style={{ top: `var(--sticky-${extraRows[r]})` }}>{row.label}</div>
          {(row.perColumn ? columns : dates.map((d) => ({ date: d, iso: toISODate(d), resource: null }))).map((cell) => {
            const content = row.render?.(cell.date, cell.resource as R | null)
            const key = `${cell.iso}-${cell.resource?.id ?? ''}`
            const cellStyle = { gridColumn: row.perColumn ? undefined : `span ${lanes.length}`, top: `var(--sticky-${extraRows[r]})` }
            return row.onClick
              // The whole cell adds (say, a message); what's in it opens its own (stopPropagation in your render).
              ? <div key={key} {...part('row-cell')} style={cellStyle} data-foldable="" data-sticky-row={extraRows[r]} data-clickable="" role="button" tabIndex={0}
                  aria-label={`${typeof row.label === 'string' ? row.label : ''} ${longDay.format(cell.date)}`}
                  onClick={() => row.onClick!(cell.date, cell.resource as R | null)}
                  onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); row.onClick!(cell.date, cell.resource as R | null) } }}>{content}</div>
              : <div key={key} {...part('row-cell')} style={cellStyle} data-foldable="" data-sticky-row={extraRows[r]}>{content}</div>
          })}
        </Fragment>)}

        {(allDay.length > 0 || onSelect || onEventChange) && <>
          {/* The label opens and closes a folded strip. */}
          <div {...part('all-day-label')} data-foldable="" data-sticky-row={allDayRow} style={{ top: `var(--sticky-${allDayRow})` }}>
            {laneEnds.length > allDayMax
              ? <button type="button" onClick={() => setAllDayOpen(!allDayOpen)} aria-expanded={allDayOpen}>
                  {allDayLabel ?? t.allDay}<iconify-icon icon={allDayOpen ? 'lucide:chevron-up' : 'lucide:chevron-down'} aria-hidden="true" />
                </button>
              : allDayLabel ?? t.allDay}
          </div>
          <div {...part('all-day')} ref={strip} data-foldable="" data-sticky-row={allDayRow}
            style={{ '--lanes': Math.max(1, shownLanes + (folding ? 1 : 0)), top: `var(--sticky-${allDayRow})` } as CSSProperties}
            data-selectable={onSelect ? '' : undefined}
            onPointerDown={(e) => { if (onSelect && e.target === e.currentTarget) begin(e, 'all-day', 0) }}
            onPointerMove={track} onPointerUp={end} onPointerCancel={cancel}
            onContextMenu={(e) => {
              if (e.target !== e.currentTarget) return
              const box = e.currentTarget.getBoundingClientRect()
              const column = columns[Math.max(0, Math.min(columns.length - 1, Math.floor((e.clientX - box.left) / (box.width / columns.length))))]
              const slot = { start: column.iso, end: column.iso, allDay: true, ...(column.resource && { resourceId: column.resource.id }) }
              if (openMenu(e.clientX, e.clientY, slotMenu?.(slot))) e.preventDefault()
            }}>
            {!preview && selection?.allDay && columns.map((column, i) => held(column) && (
              <div key={i} {...part('selection')} data-all-day="" data-held=""
                style={{ left: `${(i / columns.length) * 100}%`, width: `${100 / columns.length}%` }} />
            ))}
            {(preview?.kind === 'all-day' || (preview?.kind === 'drop' && preview.change.allDay)) && preview.columns.map((i) => (
              <div key={i} {...part('selection')} data-all-day="" data-invalid={previewReason ? '' : undefined}
                style={{ left: `${(i / columns.length) * 100}%`, width: `${100 / columns.length}%` }} />
            ))}
            {shownBars.map(({ event, first, length: covers, lane, continued }) => (
              <button key={`${event.id}-${first}`} type="button" {...part('all-day-event')} data-event-id={event.id} data-continued={continued || undefined}
                data-color={named.includes(barColor(event)) ? barColor(event) : 'custom'} data-blocked={event.blocked || undefined}
                data-editable={editable(event) || undefined} data-pending={event.pending || undefined} data-dimmed={event.dimmed || undefined}
                data-dragging={(preview?.kind === 'drop' && preview.id === event.id) || undefined}
                style={{
                  // --all-day-inset: in from the columns' edges, as the extra rows' cells pad theirs (none where it carries on from before)
                  left: `calc(${(first / columns.length) * 100}% + ${continued ? '0px' : 'var(--all-day-inset, 0px)'})`,
                  width: `calc(${(covers / columns.length) * 100}% - ${continued ? 1 : 2} * var(--all-day-inset, 0px))`,
                  top: `calc(${lane} * var(--lane) + 0.375rem)`,
                  ...(!named.includes(barColor(event)) && { '--event-color': barColor(event) }),
                } as CSSProperties}
                onPointerDown={(e) => { if (editable(event) && !pinned) begin(e, 'move-bar', first, event); else e.stopPropagation() }}
                onPointerMove={track} onPointerUp={end} onPointerCancel={cancel}
                onClick={() => { if (suppressClick.current) suppressClick.current = false; else onEventClick?.(event) }}
                onContextMenu={(e) => { if (openMenu(e.clientX, e.clientY, eventMenu?.(event))) e.preventDefault() }}>
                {renderEvent ? renderEvent(event, { start: parse(event.start), end: parse(event.end), resource: null, compact: true }) : event.title}
              </button>
            ))}
            {folding && columns.map((_, i) => hiddenIn(i) > 0 && (
              <button key={`more-${i}`} type="button" {...part('more')} onClick={() => setAllDayOpen(true)}
                style={{ left: `${(i / columns.length) * 100}%`, width: `${100 / columns.length}%`, top: `calc(${shownLanes} * var(--lane) + 0.375rem)` }}>
                {t.more(hiddenIn(i))}
              </button>
            ))}
          </div>
        </>}

        <div {...part('gutter')} ref={gutter} aria-hidden="true" style={{ '--hours': hours.length } as CSSProperties}>
          {hours.flatMap((hour) => Array.from({ length: Math.ceil(60 / labelMinutes) }, (_, i) => i * labelMinutes).map((past) => (
            <span key={hour * 60 + past} {...part('hour')} data-minor={past > 0 || undefined} data-covered={nowShown && covers(hour * 60 + past) || undefined}
              style={{ top: top(hour * 60 + past) }}>
              {past > 0 ? `:${String(past).padStart(2, '0')}` : hourFormat.format(new Date(2000, 0, 1, hour))}
            </span>
          )))}
          {nowShown && <span {...part('now-time')} style={{ top: top(minutesOfDay(now)) }}>{timeFormat.format(now)}</span>}
        </div>
        {columns.map((column, index) => {
          const own = events.filter((event) => !isAllDay(event) && event.start.startsWith(column.iso)
            && (!column.resource || event.resourceId === column.resource.id))
          const selecting = preview?.kind === 'select' && preview.column === index ? preview : null
          const placing = preview?.kind === 'place' && preview.column === index ? preview : null
          const dropping = preview?.kind === 'drop' && !preview.change.allDay && preview.columns[0] === index ? preview : null
          const isToday = sameDay(column.date, now)
          // A press on the column (or its unavailable shading): select, or place the pinned event.
          const press = (e: PointerEvent<HTMLElement>) => {
            if (pinned) begin(e, 'place', index)
            else if (onSelect) begin(e, 'select', index)
          }
          return (
            <div key={`${column.iso}-${column.resource?.id ?? ''}`} {...part('day')} role="gridcell"
              aria-label={`${longDay.format(column.date)}${resourceName(column)}`}
              data-today={isToday || undefined} data-selectable={onSelect || pinned ? '' : undefined}
              data-first={(split && column.resource === lanes[0]) || undefined}
              style={{ '--hours': hours.length, ...(column.resource?.color && { '--resource-color': cssColor(column.resource.color) }) } as CSSProperties}
              onPointerDown={(e) => { if (e.target === e.currentTarget) press(e) }}
              onPointerMove={(e) => { track(e); hover(e, index) }} onPointerUp={end} onPointerCancel={cancel}
              onPointerLeave={() => { setHoverSlot(null); if (pinned && !gesture.current) setPreview(null) }}
              onContextMenu={(e) => {
                // An empty time (or its unavailable shading), not an event.
                if (e.target !== e.currentTarget && (e.target as HTMLElement).dataset.part !== 'unavailable') return
                const from = minuteAt(e.clientY, e.currentTarget.getBoundingClientRect())
                const { event: _none, ...slot } = timed(column, from, from + slotMinutes)
                if (openMenu(e.clientX, e.clientY, slotMenu?.(slot))) e.preventDefault()
              }}>
              {shading[index].map((run) => (
                <div key={run.from} {...part('unavailable')} title={run.reason}
                  style={{ top: top(run.from), height: length(run.to - run.from) }} onPointerDown={press} />
              ))}
              {place(own).map(({ event, start, end: finish, column: sub, columns: subs }) => {
                const moving = preview?.kind === 'move' && preview.id === event.id ? preview : null
                const across = preview?.kind === 'drop' && preview.id === event.id
                const resizing = preview?.kind === 'resize' && preview.id === event.id ? preview : null
                // The times it would have where it's dragged to, for renderEvent and the label.
                const shownStart = moving ? addMinutes(start, moving.minutes) : start
                const shownEnd = resizing ? addMinutes(finish, resizing.minutes) : moving ? addMinutes(finish, moving.minutes) : finish
                const minutes = minutesBetween(start, resizing ? shownEnd : finish)
                const color = event.color ?? (column.resource ?? resourceOf(event.resourceId))?.color ?? 'accent'
                const time = `${timeFormat.format(shownStart)} – ${timeFormat.format(shownEnd)}`
                const box = { top: top(minutesOfDay(start)), left: `calc(${(sub / subs) * 100}% + var(--event-inset, 0px))`, width: `calc(${100 / subs}% - 2 * var(--event-inset, 0px))` }
                return (
                  <Fragment key={event.id}>
                    {/* Where it was, while it's dragged. */}
                    {(moving || resizing) && <div {...part('ghost')} style={{ ...box, height: length(minutesBetween(start, finish)) }} />}
                    <button type="button" {...part('event')} data-event-id={event.id}
                      data-dragging={moving || resizing || across ? '' : undefined} data-invalid={(moving || resizing) && previewReason ? '' : undefined}
                      data-editable={editable(event) || undefined} data-compact={minutes <= compactMinutes || undefined}
                      data-blocked={event.blocked || undefined} data-pending={event.pending || undefined} data-dimmed={event.dimmed || undefined} data-pinned={pinned?.id === event.id || undefined}
                      data-color={named.includes(color) ? color : 'custom'}
                      aria-label={`${nameOf(event)}, ${time}`} aria-busy={event.pending || undefined}
                      title={(moving || resizing) && previewReason ? previewReason : undefined}
                      style={{
                        ...box, height: length(Math.max(slotMinutes, minutes)),
                        ...(!named.includes(color) && { '--event-color': color }),
                        ...(moving && { transform: `translate(${moving.x}px, ${moving.y}px)` }),
                      } as CSSProperties}
                      onPointerDown={(e) => { if (editable(event) && !pinned) begin(e, 'move', index, event); else e.stopPropagation() }}
                      onPointerMove={track} onPointerUp={end} onPointerCancel={cancel}
                      onKeyDown={(e) => {
                        if (e.key === 'ContextMenu' || (e.shiftKey && e.key === 'F10')) {
                          const box = e.currentTarget.getBoundingClientRect()
                          if (openMenu(box.left + 8, box.bottom, eventMenu?.(event))) e.preventDefault()
                        } else keyDown(e, event)
                      }}
                      onContextMenu={(e) => { if (openMenu(e.clientX, e.clientY, eventMenu?.(event))) e.preventDefault() }}
                      onClick={() => { if (suppressClick.current) suppressClick.current = false; else onEventClick?.(event) }}>
                      {renderEvent ? renderEvent(event, { start: shownStart, end: shownEnd, resource: column.resource, compact: minutes <= compactMinutes }) : <>
                        <span {...part('event-title')}>{event.title}</span>
                        <span {...part('event-time')}>{time}</span>
                      </>}
                      {editable(event) && !pinned && (
                        <span {...part('resize')} aria-hidden="true"
                          onPointerDown={(e) => begin(e, 'resize', index, event)} onPointerMove={track} onPointerUp={end} onPointerCancel={cancel} />
                      )}
                    </button>
                  </Fragment>
                )
              })}
              {hoverSlot?.column === index && !preview && (() => {
                const off = shading[index].find((run) => hoverSlot.from >= run.from && hoverSlot.from < run.to)
                return (
                  <div {...part('hover')} data-invalid={off ? '' : undefined} data-blocked={(shiftBlocks && shiftHeld && !off) || undefined} aria-hidden="true"
                    style={{ top: top(hoverSlot.from), height: length(slotMinutes) }}>
                    {hoverTime && !off && `${timeFormat.format(addMinutes(column.date, hoverSlot.from))} – ${timeFormat.format(addMinutes(column.date, hoverSlot.from + slotMinutes))}`}
                  </div>
                )
              })()}
              {!preview && selection && !selection.allDay && column.iso === selection.start.slice(0, 10) && held(column) && (() => {
                const from = minutesOfDay(parse(selection.start))
                const to = minutesOfDay(parse(selection.end)) || 24 * 60
                return <div {...part('selection')} data-held="" data-blocked={selection.blocked || undefined} style={{ top: top(from), height: length(to - from) }}>
                  {timeFormat.format(parse(selection.start))} – {timeFormat.format(parse(selection.end))}
                </div>
              })()}
              {selecting && (
                <div {...part('selection')} data-invalid={previewReason ? '' : undefined} data-blocked={(shiftBlocks && shiftHeld) || undefined}
                  style={{ top: top(selecting.from), height: length(selecting.to - selecting.from) }}>
                  {previewReason ?? `${timeFormat.format(addMinutes(column.date, selecting.from))} – ${timeFormat.format(addMinutes(column.date, selecting.to))}`}
                </div>
              )}
              {placing && pinned && (
                <div {...part('selection')} data-placing="" data-invalid={previewReason ? '' : undefined}
                  style={{ top: top(placing.from), height: length(pinnedMinutes) }}>
                  {previewReason ?? `${nameOf(pinned)}, ${timeFormat.format(addMinutes(column.date, placing.from))}`}
                </div>
              )}
              {dropping && (
                <div {...part('selection')} data-placing="" data-invalid={previewReason ? '' : undefined}
                  style={{ top: top(dropping.from), height: length(dropping.to - dropping.from) }}>
                  {previewReason ?? (() => {
                    const event = events.find((e) => e.id === dropping.id)
                    return `${event ? nameOf(event) : ''}, ${timeFormat.format(addMinutes(column.date, dropping.from))}`
                  })()}
                </div>
              )}
              {isToday && nowShown && (
                <div {...part('now')} style={{ top: top(minutesOfDay(now)) }} aria-hidden="true" />
              )}
            </div>
          )
        })}
      </div>
      <Menu context trigger={<span ref={menuAnchor} aria-hidden="true" style={menuAnchorStyle} />}
        items={menu.entries} onSelect={(value) => menu.actions[value as number]?.()} />
      <div {...part('status')} aria-live="polite" role="status">{status}</div>
    </div>
  )
}

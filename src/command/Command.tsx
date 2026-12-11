/**
 * A command menu (⌘K): a dialog with a search box over a list of commands,
 * filtered as you type.
 *
 *   <Command items={commands} onSelect={run} trigger={<Button icon="lucide:search">Search</Button>} />
 *
 * ⌘K (Ctrl+K elsewhere) opens and closes it; ↑/↓ move through the results,
 * Enter picks one, Escape closes it. An item with `href` opens in a new tab
 * with ⌘Enter, ⌘-click or a middle click (Ctrl elsewhere). Holding ⌘ numbers
 * the first nine results, and ⌘1–⌘9 picks one.
 *
 * - `items`: objects with `label`, plus optional `value`, `group` (a heading
 *   the item is listed under), `icon`, `description`, `shortcut` text,
 *   `keywords` (extra words to match) and `disabled`. An item with `href`
 *   goes there when picked
 * - `load`: optional async function(query) returning more items, for server
 *   search (debounced by `debounce` ms, `loadingText` meanwhile). They're
 *   listed after the matching `items`, which filter as you type while the
 *   search runs
 * - `onSelect`: called with the item's `value` (or the item, if it has none)
 * - `trigger`: the element that opens it (it gets the trigger's props)
 * - `open`, `defaultOpen`; `onOpenChange`: called with the new open state
 * - `hotkey`: the key used with ⌘/Ctrl ('k'); null turns the shortcut off
 * - `navigate`: function(href) for items with `href`, e.g. your router's
 *   `navigate`; by default a link is clicked
 * - `placeholder`, `emptyText`, `label`; `hints`: false hides the keyboard
 *   hints along the bottom
 * - `scope`: what the search is narrowed to, shown before the input (a pill,
 *   a menu); give it its own `load`, `items` and `placeholder`. A new `load`
 *   searches again for what's typed. `onScopeClear`: Backspace in the empty
 *   input
 *
 * `formatHotkey('k')` gives how the shortcut reads here ('⌘K' or 'Ctrl K'),
 * for a trigger's hint.
 */
import { useEffect, useRef, useState, type ReactElement, type ReactNode } from 'react'
import { Dialog } from '@ark-ui/react/dialog'
import { Listbox, createListCollection, useListbox } from '@ark-ui/react/listbox'
import { Portal } from '@ark-ui/react/portal'
import '../icons.js'
import { cx, fold, notForAutofill, partsOf, useControllable, type Classes } from '../utils.js'
import { InLayer } from '../layer.js'
import { useMessages } from '../format/LocaleProvider.js'
import '../theme.css'
import './command.css'

export type CommandItem = {
  label: string
  value?: unknown
  href?: string
  group?: string
  icon?: string
  description?: string
  shortcut?: string
  keywords?: string[]
  disabled?: boolean
}

export type CommandProps = Omit<Dialog.ContentProps, 'onSelect'> & {
  items?: CommandItem[]
  load?: ((query: string) => Promise<CommandItem[] | null | undefined>) | null
  debounce?: number
  onSelect?: (value: unknown) => void
  trigger?: ReactElement | null
  open?: boolean
  defaultOpen?: boolean
  onOpenChange?: (open: boolean) => void
  hotkey?: string | null
  navigate?: ((href: string) => void) | null
  label?: string
  placeholder?: string
  emptyText?: string
  loadingText?: string
  hints?: boolean
  scope?: ReactNode
  onScopeClear?: () => void
  classes?: Classes<'backdrop' | 'positioner' | 'content' | 'search' | 'searchIcon' | 'input' | 'list' | 'status' | 'group' | 'groupLabel'
    | 'item' | 'icon' | 'number' | 'text' | 'label' | 'description' | 'shortcut' | 'hints' | 'key'>
}

// How the shortcut reads on this platform: '⌘K' or 'Ctrl K'.
export function formatHotkey(key = 'k') {
  return mac() ? `⌘${key.toUpperCase()}` : `Ctrl ${key.toUpperCase()}`
}

const keyOf = (item: CommandItem) => String(item.value ?? item.href ?? item.label)

// Every word typed must appear in the label, description, group or keywords.
function matches(item: CommandItem, words: string[]) {
  const text = fold([item.label, item.description, item.group, ...(item.keywords ?? [])].join(' '))
  return words.every((word) => text.includes(word))
}

function go(href: string, newTab = false) {
  const link = document.createElement('a')
  link.href = href
  if (newTab) {
    link.target = '_blank'
    link.rel = 'noopener'
  }
  document.body.appendChild(link)
  link.click()
  link.remove()
}

const mac = () => /Mac|iPhone|iPad/.test(globalThis.navigator?.platform ?? '')

// Zag's own scrolling, off: the Command does its own (see below).
const noScroll = () => {}

export function Command({
  items = [], load = null, debounce = 200, onSelect, trigger = null, open: openProp, defaultOpen = false, onOpenChange,
  hotkey = 'k', navigate = null, label: labelProp, placeholder: placeholderProp,
  emptyText: emptyTextProp, loadingText: loadingTextProp, hints = true, scope = null, onScopeClear, className, classes, ...rest
}: CommandProps) {
  const t = useMessages()
  const label = labelProp ?? t.command.label
  const placeholder = placeholderProp ?? t.command.placeholder
  const emptyText = emptyTextProp ?? t.command.empty
  const loadingText = loadingTextProp ?? t.command.loading
  const part = partsOf('command', classes)
  const [open, setOpen] = useControllable(openProp, defaultOpen, onOpenChange)
  const [query, setQuery] = useState('')
  const [loaded, setLoaded] = useState<CommandItem[]>([])
  const [loading, setLoading] = useState(false)
  const [numbered, setNumbered] = useState(false)
  const input = useRef<HTMLInputElement>(null)
  const listEl = useRef<HTMLDivElement>(null)
  const ticket = useRef(0)
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined)

  // The items filter at once; loaded results from the last search stay
  // below them until the new ones arrive.
  const words = fold(query).split(/\s+/).filter(Boolean)
  const local = words.length ? items.filter((item) => matches(item, words)) : items
  const found = load ? [...local, ...loaded] : local

  // Results in group order (by first appearance), so the list reads and the
  // arrow keys move the same way.
  const groups = [...new Set(found.map((item) => item.group ?? ''))]
    .map((name) => ({ name, items: found.filter((item) => (item.group ?? '') === name) }))
  const results = groups.flatMap((group) => group.items)
  const numbers = new Map(results.slice(0, 9).map((item, i) => [item, i + 1]))
  const collection = createListCollection({
    items: results, itemToString: (item) => item.label, itemToValue: keyOf, isItemDisabled: (item) => !!item.disabled,
  })

  function search(text: string) {
    setQuery(text)
    if (!load) return
    const mine = ++ticket.current
    setLoading(true)
    clearTimeout(timer.current)
    timer.current = setTimeout(async () => {
      const list = await load(text)
      if (mine !== ticket.current) return
      setLoading(false)
      setLoaded(list ?? [])
    }, debounce)
  }

  function choose(key: string) {
    const item = results.find((item) => keyOf(item) === key)
    if (!item || item.disabled) return
    setOpen(false)
    onSelect?.(item.value === undefined ? item : item.value)
    if (item.href) (navigate ?? go)(item.href)
  }

  // A link's own tab: the menu closes, and neither onSelect nor navigate runs.
  function openInNewTab(item: CommandItem | undefined, event: { preventDefault(): void }) {
    if (!item?.href || item.disabled) return
    event.preventDefault()
    setOpen(false)
    go(item.href, true)
  }

  // Keeps the highlighted item in view, scrolling only the list, and showing
  // a group's heading along with its first item.
  function scrollToItem(el: HTMLElement | null) {
    const box = listEl.current
    if (!el || !box) return
    const top0 = box.getBoundingClientRect().top
    const offset = (node: Element) => node.getBoundingClientRect().top - top0 + box.scrollTop
    const group = el.closest('[data-part=item-group]')
    const first = group && group.querySelector('[data-part=item]') === el
    const top = offset(first ? group : el) - 4
    const bottom = offset(el) + el.offsetHeight + 4
    if (top < box.scrollTop) box.scrollTop = top
    else if (bottom > box.scrollTop + box.clientHeight) box.scrollTop = bottom - box.clientHeight
  }

  // The value stays empty, so picking the same command again still counts.
  const list = useListbox({
    collection, value: [], loopFocus: true, scrollToIndexFn: noScroll, onSelect: (details) => choose(details.value),
  })
  const api = useRef(list)
  useEffect(() => { api.current = list })

  // Zag scrolls only a list that was there when it started, and this one comes with the dialog: ours, on each highlight.
  // An item highlighted by the pointer is already in view, so it doesn't move.
  useEffect(() => {
    scrollToItem(listEl.current?.querySelector<HTMLElement>('[data-part=item][data-highlighted]') ?? null)
  }, [list.highlightedValue])

  // Each time it opens (from the trigger, the hotkey or `open`): an empty
  // search over all the commands. Emptied as it closes too, so a scope that
  // changes as it opens again (below) doesn't bring back the last query.
  const latestSearch = useRef(search)
  useEffect(() => { latestSearch.current = search })
  useEffect(() => {
    if (!open) return setQuery('')
    setLoaded([])
    latestSearch.current('')
  }, [open])

  // A new scope's `load`: its results for what's typed, and back to the input
  // (a menu in `scope` would otherwise keep the focus).
  const latestQuery = useRef(query)
  useEffect(() => { latestQuery.current = query })
  const firstLoad = useRef(load)
  useEffect(() => {
    if (load === firstLoad.current) return
    firstLoad.current = load
    if (!open) return
    setLoaded([])
    latestSearch.current(latestQuery.current)
    const id = setTimeout(() => input.current?.focus(), 0)
    return () => clearTimeout(id)
  }, [load, open])

  // The first result stays highlighted as the results change, so Enter picks it.
  const resultKeys = results.map(keyOf).join('\u0000')
  useEffect(() => {
    if (!open) return
    const id = setTimeout(() => api.current.highlightFirst(), 0)
    return () => clearTimeout(id)
  }, [open, resultKeys])

  // Holding ⌘ (Ctrl elsewhere) numbers the first nine results; ⌘1–⌘9 picks
  // one. The key's place (`code`), not its character: on AZERTY the digits
  // need Shift.
  const latestChoose = useRef(choose)
  useEffect(() => { latestChoose.current = choose })
  const latestResults = useRef(results)
  useEffect(() => { latestResults.current = results })
  useEffect(() => {
    if (!open) return
    const modifier = mac() ? 'Meta' : 'Control'
    const hide = () => setNumbered(false)
    function keydown(e: KeyboardEvent) {
      if (e.key === modifier) return setNumbered(true)
      const digit = /^(Digit|Numpad)([1-9])$/.exec(e.code)?.[2]
      if (!digit || !(mac() ? e.metaKey : e.ctrlKey)) return
      e.preventDefault()
      const item = latestResults.current[Number(digit) - 1]
      if (item) latestChoose.current(keyOf(item))
    }
    function keyup(e: KeyboardEvent) {
      if (e.key === modifier) hide()
    }
    addEventListener('keydown', keydown, true)
    addEventListener('keyup', keyup)
    addEventListener('blur', hide)
    return () => {
      hide()
      removeEventListener('keydown', keydown, true)
      removeEventListener('keyup', keyup)
      removeEventListener('blur', hide)
    }
  }, [open])

  useEffect(() => {
    if (!hotkey) return
    function keydown(e: KeyboardEvent) {
      if (!(e.metaKey || e.ctrlKey) || e.key.toLowerCase() !== hotkey) return
      e.preventDefault()
      setOpen(!open)
    }
    addEventListener('keydown', keydown)
    return () => removeEventListener('keydown', keydown)
  }, [hotkey, open, setOpen])

  return (
    <Dialog.Root open={open} onOpenChange={(details) => setOpen(details.open)} lazyMount unmountOnExit
      initialFocusEl={() => input.current}>
      {trigger && <Dialog.Trigger asChild>{trigger}</Dialog.Trigger>}
      {/* The scope's Menu opens on top of the palette */}
      <InLayer.Provider value>
        <Portal>
          <Dialog.Backdrop {...part('backdrop')} />
          <Dialog.Positioner {...part('positioner')}>
            <Dialog.Content {...rest} {...part('content')} className={cx(className, classes?.content)}>
              {/* Hidden, yet still the dialog's name: aria-labelledby reads hidden elements. */}
              <Dialog.Title {...part('title')} hidden>{label}</Dialog.Title>
              {/* The listbox parts keep Ark's scope, which the CSS targets inside the command. */}
              <Listbox.RootProvider value={list}>
                <Listbox.Label hidden>{label}</Listbox.Label>
                <div {...part('search')}>
                  <iconify-icon {...part('search-icon')} icon="lucide:search" aria-hidden="true" />
                  {scope}
                  <Listbox.Input ref={input} className={classes?.input} autoHighlight type="text" {...notForAutofill} placeholder={placeholder}
                    value={query} onChange={(e) => search(e.target.value)}
                    onKeyDown={(e) => { if (e.key === 'Backspace' && !query) onScopeClear?.() }}
                    // Capture: Zag's Enter would pick it here first
                    onKeyDownCapture={(e) => {
                      if (e.key !== 'Enter' || !(e.metaKey || e.ctrlKey)) return
                      openInNewTab(results.find((item) => keyOf(item) === list.highlightedValue), e)
                    }} />
                  <kbd {...part('key')} data-esc="">{t.command.esc}</kbd>
                </div>
                <Listbox.Content ref={listEl} className={classes?.list}>
                  {/* Earlier results stay while a search runs. */}
                  {!results.length
                    ? <div {...part('status')}>{loading ? loadingText : emptyText}</div>
                    : groups.map((group) => (
                        <Listbox.ItemGroup key={group.name} className={classes?.group}>
                          {group.name && <Listbox.ItemGroupLabel className={classes?.groupLabel}>{group.name}</Listbox.ItemGroupLabel>}
                          {group.items.map((item) => (
                            <Listbox.Item key={keyOf(item)} item={item} highlightOnHover className={classes?.item}
                              onClickCapture={(e) => { if (e.metaKey || e.ctrlKey) openInNewTab(item, e) }}
                              onAuxClick={(e) => { if (e.button === 1) openInNewTab(item, e) }}>
                              {numbered && numbers.has(item)
                                ? <span {...part('number')} aria-hidden="true">{numbers.get(item)}</span>
                                : item.icon && <iconify-icon {...part('icon')} icon={item.icon} aria-hidden="true" />}
                              <span {...part('text')}>
                                <span {...part('label')}>{item.label}</span>
                                {item.description && <span {...part('description')}>{item.description}</span>}
                              </span>
                              {item.shortcut && <kbd {...part('shortcut')}>{item.shortcut}</kbd>}
                            </Listbox.Item>
                          ))}
                        </Listbox.ItemGroup>
                      ))}
                </Listbox.Content>
                {hints && (
                  <div {...part('hints')} aria-hidden="true">
                    <span><kbd {...part('key')}>↑</kbd><kbd {...part('key')}>↓</kbd> {t.command.toNavigate}</span>
                    <span><kbd {...part('key')}>↵</kbd> {t.command.toSelect}</span>
                    {results.some((item) => item.href) && (
                      <span><kbd {...part('key')}>{mac() ? '⌘' : 'Ctrl'}</kbd><kbd {...part('key')}>↵</kbd> {t.command.toOpenInNewTab}</span>
                    )}
                  </div>
                )}
              </Listbox.RootProvider>
            </Dialog.Content>
          </Dialog.Positioner>
        </Portal>
      </InLayer.Provider>
    </Dialog.Root>
  )
}

/**
 * A panel that slides in from an edge of the screen, for viewing or editing
 * something without leaving the page.
 *
 *   <Sheet heading="Edit student" open={editing} onOpenChange={setEditing}
 *     footer={<Button variant="primary">Save</Button>}>
 *     …body…
 *   </Sheet>
 *
 * A modal dialog underneath: focus is trapped, the page behind doesn't
 * scroll, Escape or the backdrop closes it, and focus returns to the trigger.
 * As in Dialog, the first Escape from a textarea or the Editor only leaves
 * the field.
 *
 * - `side`: 'right' (default), 'left', 'top' or 'bottom'
 * - `size`: 'sm', 'md' (default) or 'lg': the width (or height for top and bottom)
 * - `open`, `defaultOpen`, `onOpenChange`, `trigger`, `heading`, `description`,
 *   `footer`, `closable`, `alert`: as for Dialog
 * - `modal`: false keeps the page usable beside it (no backdrop, no focus
 *   trap, the page still scrolls, a click outside doesn't close it), for
 *   looking something up while working on the page
 *
 * Or composed from Sheet.Header (heading, description), Sheet.Body and
 * Sheet.Footer, with a Sheet.Trigger child, as Dialog is. By hand, Dialog's
 * Ark parts work too: give them data-scope="sheet" (Sheet.Content and the
 * rest here do that for you).
 */
import { Children, isValidElement, useEffect, useRef, type ComponentProps, type ComponentType, type ReactElement, type ReactNode, type RefObject } from 'react'
import { Dialog as Ark, useDialogContext, type DialogOpenChangeDetails } from '@ark-ui/react/dialog'
import { Portal } from '@ark-ui/react/portal'
import '../icons.js'
import { cx, on, partOf, partsOf, withParts, type Classes } from '../utils.js'
import { useMessages } from '../format/LocaleProvider.js'
import { InLayer, keepOnFocusOutside, useStepBack } from '../layer.js'
import '../theme.css'
import './sheet.css'

export type SheetProps = Omit<Ark.ContentProps, 'children'> & {
  open?: boolean
  defaultOpen?: boolean
  onOpenChange?: (open: boolean, details: DialogOpenChangeDetails) => void
  side?: 'right' | 'left' | 'top' | 'bottom'
  size?: 'sm' | 'md' | 'lg'
  heading?: ReactNode
  description?: ReactNode
  alert?: boolean
  modal?: boolean
  closable?: boolean
  trigger?: ReactElement | null
  footer?: ReactNode
  classes?: Classes<'backdrop' | 'positioner' | 'content' | 'closeTrigger' | 'header' | 'title' | 'description' | 'body' | 'footer'>
  children?: ReactNode
}

// Ark's dialog stamps data-scope="dialog"; ours wins, so Dialog's CSS stays off.
const scoped = (name: string) => ({ 'data-scope': 'sheet', 'data-part': name })

type HeaderProps = ComponentProps<'div'> & { heading?: ReactNode, description?: ReactNode }
function Header({ heading = null, description = null, children, ...rest }: HeaderProps) {
  return (
    <div {...scoped('header')} {...rest}>
      {heading && <Ark.Title {...scoped('title')}>{heading}</Ark.Title>}
      {description && <Ark.Description {...scoped('description')}>{description}</Ark.Description>}
      {children}
    </div>
  )
}
const Body = partOf('sheet', 'body')
const Footer = partOf('sheet', 'footer')
const layout = [Header, Body, Footer] as unknown[]

// Ark's parts under the sheet scope, for building one by hand.
const withScope = <P extends object>(Part: ComponentType<P>, name: string) => {
  const Scoped = (props: P) => <Part {...props} {...scoped(name)} />
  Scoped.displayName = `Sheet.${name}`
  return Scoped
}

function SheetShortcut({
  open, defaultOpen, onOpenChange, side = 'right', size = 'md', heading = null, description = null, alert = false,
  modal = true, closable = true, trigger = null, footer = null, className, classes, children, ...rest
}: SheetProps) {
  const t = useMessages()
  const part = partsOf('sheet', classes)
  const { layer, onEscapeKeyDown } = useStepBack()
  const nodes = Children.toArray(children)
  const composed = nodes.some((node) => isValidElement(node) && layout.includes(node.type))
  const triggers = nodes.filter((node) => isValidElement(node) && node.type === Ark.Trigger)
  const content = composed ? nodes.filter((node) => !triggers.includes(node)) : children

  return (
    <Ark.Root {...(open !== undefined && { open })} {...(defaultOpen !== undefined && { defaultOpen })}
      {...on('onOpenChange', onOpenChange, (details: DialogOpenChangeDetails) => details.open)}
      role={alert ? 'alertdialog' : 'dialog'} modal={modal} trapFocus={modal} preventScroll={modal}
      closeOnInteractOutside={modal && !alert} onEscapeKeyDown={onEscapeKeyDown} onFocusOutside={keepOnFocusOutside} lazyMount unmountOnExit>
      {trigger && <Ark.Trigger asChild>{trigger}</Ark.Trigger>}
      {composed && triggers}
      {!modal && <ReturnFocus layer={layer} />}
      <InLayer.Provider value>
        <Portal>
          {modal && <Ark.Backdrop {...part('backdrop')} />}
          <Ark.Positioner ref={layer} {...part('positioner')} data-side={side}>
            <Ark.Content {...rest} {...part('content')} className={cx(className, classes?.content)} data-side={side} data-size={size}>
              {closable && <Ark.CloseTrigger {...part('close-trigger')} aria-label={t.common.close}><iconify-icon icon="lucide:x" /></Ark.CloseTrigger>}
              {composed ? content : <>
                {(heading || description) && (
                  <div {...part('header')}>
                    {heading && <Ark.Title {...part('title')}>{heading}</Ark.Title>}
                    {description && <Ark.Description {...part('description')}>{description}</Ark.Description>}
                  </div>
                )}
                <div {...part('body')}>{children}</div>
                {footer && <div {...part('footer')}>{footer}</div>}
              </>}
            </Ark.Content>
          </Ark.Positioner>
        </Portal>
      </InLayer.Provider>
    </Ark.Root>
  )
}

// Zag hands focus back only from its focus trap, which a sheet that isn't modal goes without: closing one
// that held focus (Escape, its close button) puts it back where it was before it opened.
function ReturnFocus({ layer }: { layer: RefObject<HTMLDivElement | null> }) {
  const { open } = useDialogContext()
  const opener = useRef<Element | null>(null)
  useEffect(() => {
    if (open) { opener.current = document.activeElement; return }
    const back = opener.current
    opener.current = null
    const focus = document.activeElement
    const lost = !focus || focus === document.body || !!layer.current?.contains(focus)
    if (lost && back instanceof HTMLElement && back.isConnected) back.focus({ preventScroll: true })
  }, [open, layer])
  return null
}

export const Sheet = withParts(SheetShortcut, {
  Header, Body, Footer,
  Root: Ark.Root,
  Trigger: Ark.Trigger,
  Backdrop: withScope(Ark.Backdrop, 'backdrop'),
  Positioner: withScope(Ark.Positioner, 'positioner'),
  Content: withScope(Ark.Content, 'content'),
  CloseTrigger: withScope(Ark.CloseTrigger, 'close-trigger'),
  Title: withScope(Ark.Title, 'title'),
  Description: withScope(Ark.Description, 'description'),
  Context: Ark.Context,
})

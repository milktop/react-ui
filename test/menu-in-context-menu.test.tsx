import { afterEach, expect, test } from 'vitest'
import { act, cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { ContextMenu, Menu } from '../src/menu/Menu.js'

afterEach(cleanup)

// The menu's placement watches its trigger's size, which jsdom can't
globalThis.ResizeObserver ??= class { observe() {} unobserve() {} disconnect() {} } as unknown as typeof ResizeObserver

const frame = () => act(() => new Promise((resolve) => requestAnimationFrame(resolve)))

// A table's rows in a context menu (its bulk actions), each with a ⋯ menu of its own
test('a menu in a context menu\'s area is its own: hovering its button opens nothing, a click opens it', async () => {
  const user = userEvent.setup()
  render(
    <ContextMenu items={['Exporter']} trigger={
      <div>
        <Menu items={['Modifier', 'Supprimer']} trigger={<button>Actions</button>} />
      </div>
    } />
  )
  const button = screen.getByText('Actions')

  await user.hover(button)
  await frame()
  expect(button.getAttribute('aria-expanded')).not.toBe('true')

  await user.click(button)
  await frame()
  expect(button.getAttribute('aria-expanded')).toBe('true')
  expect(screen.getByText('Modifier')).toBeTruthy()
})

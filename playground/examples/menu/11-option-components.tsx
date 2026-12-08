/* Checkbox and radio items as child components
  `checked` with `onCheckedChange`, and `value` with `onValueChange`. Only the checkboxes have `keepOpen`, so picking a sort order closes the menu. An `icon` can be a node in the icon's place, such as a colour dot. */
import { useState } from 'react'
import { Menu, Button } from '@milktop/react-ui'

export default function Example() {
  const [showGrid, setShowGrid] = useState(true)
  const [showRulers, setShowRulers] = useState(false)
  const [sort, setSort] = useState<string | number>('name')
  const [label, setLabel] = useState<string | number>('all')
  const dot = (color: string) => <span className="size-2.5 rounded-full" style={{ background: color }} />
  return <>
    <Menu trigger={<Button iconEnd="lucide:chevron-down">View</Button>}>
      <Menu.Checkbox checked={showGrid} onCheckedChange={setShowGrid} keepOpen>Show grid</Menu.Checkbox>
      <Menu.Checkbox checked={showRulers} onCheckedChange={setShowRulers} shortcut="⌘R" keepOpen>Show rulers</Menu.Checkbox>
      <Menu.Separator />
      <Menu.RadioGroup value={sort} onValueChange={setSort} label="Sort by">
        <Menu.Radio value="name">Name</Menu.Radio>
        <Menu.Radio value="date">Date</Menu.Radio>
        <Menu.Radio value="size">Size</Menu.Radio>
      </Menu.RadioGroup>
      <Menu.Separator />
      <Menu.RadioGroup value={label} onValueChange={setLabel} label="Label">
        <Menu.Radio value="all" icon="lucide:tags">All</Menu.Radio>
        <Menu.Radio value="work" icon={dot('#14b8a6')}>Work</Menu.Radio>
        <Menu.Radio value="home" icon={dot('#f59e0b')}>Home</Menu.Radio>
      </Menu.RadioGroup>
    </Menu>
    <p className="m-0 w-full text-sm text-(--ui-muted)">{JSON.stringify({ showGrid, showRulers, sort, label })}</p>
  </>
}

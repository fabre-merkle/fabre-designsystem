import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, screen, userEvent, waitFor, within } from "storybook/test";
import { Menu } from "../menu/menu";
import { Menubar } from "./menubar";

/**
 * Menubar is a horizontal strip of menus in the manner of a desktop application — File,
 * Edit, View — where moving between menus matters as much as opening one. Arrow keys travel
 * across the triggers, and once a menu is open, hovering another trigger switches to it.
 * Use NavigationMenu for a website's links, and a single Menu when there is only one list.
 *
 * Compose it: `Menubar.Root` holds one `Menu.Root` per menu, each with a `Menubar.Trigger`
 * and a `Menu.Portal` > `Menu.Positioner` > `Menu.Popup` of `Menu.Item`s.
 *
 * The popups render in a portal, so these stories query them through `screen`.
 */
const meta = {
  title: "Components/Menubar",
  component: Menubar.Root,
  tags: ["autodocs"],
} satisfies Meta<typeof Menubar.Root>;

export default meta;
type Story = StoryObj<typeof meta>;

function AppMenubar(args: React.ComponentProps<typeof Menubar.Root>) {
  return (
    <Menubar.Root {...args}>
      <Menu.Root>
        <Menubar.Trigger>File</Menubar.Trigger>
        <Menu.Portal>
          <Menu.Positioner>
            <Menu.Popup>
              <Menu.Item>New</Menu.Item>
              <Menu.Item>Open</Menu.Item>
              <Menu.Item>Save</Menu.Item>
            </Menu.Popup>
          </Menu.Positioner>
        </Menu.Portal>
      </Menu.Root>
      <Menu.Root>
        <Menubar.Trigger>Edit</Menubar.Trigger>
        <Menu.Portal>
          <Menu.Positioner>
            <Menu.Popup>
              <Menu.Item>Undo</Menu.Item>
              <Menu.Item>Redo</Menu.Item>
            </Menu.Popup>
          </Menu.Positioner>
        </Menu.Portal>
      </Menu.Root>
      <Menu.Root>
        <Menubar.Trigger>View</Menubar.Trigger>
        <Menu.Portal>
          <Menu.Positioner>
            <Menu.Popup>
              <Menu.Item>Zoom in</Menu.Item>
              <Menu.Item>Zoom out</Menu.Item>
            </Menu.Popup>
          </Menu.Positioner>
        </Menu.Portal>
      </Menu.Root>
    </Menubar.Root>
  );
}

/** The default: three menus in a bar. Each opens its own list. */
export const Default: Story = {
  render: (args) => <AppMenubar {...args} />,
  play: async ({ canvasElement, step }) => {
    const canvas = within(canvasElement);

    await step("the bar is announced as a menubar", async () => {
      expect(canvas.getByRole("menubar")).toBeVisible();
    });

    await step("tokens resolved — the bar surface is a real value", async () => {
      const bar = canvasElement.querySelector('[data-ui="menubar-root"]');
      if (bar) expect(getComputedStyle(bar).backgroundColor).not.toBe("rgba(0, 0, 0, 0)");
    });

    await step("clicking a trigger opens its menu", async () => {
      await userEvent.click(canvas.getByText("File"));
      await waitFor(() => expect(screen.getByRole("menu")).toBeVisible());
      expect(screen.getByRole("menuitem", { name: "Save" })).toBeVisible();
    });

    await step("Escape closes it", async () => {
      await userEvent.keyboard("{Escape}");
      await waitFor(() => expect(screen.queryByRole("menu")).toBeNull());
    });
  },
};

/**
 * With one menu open, hovering a neighbouring trigger switches to it — the behaviour that
 * makes a menubar feel like one control rather than three unrelated buttons.
 */
export const HoverSwitchesMenus: Story = {
  render: (args) => <AppMenubar {...args} />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByText("File"));
    await waitFor(() => expect(screen.getByRole("menuitem", { name: "Save" })).toBeVisible());

    await userEvent.hover(canvas.getByText("Edit"));
    await waitFor(() => expect(screen.getByRole("menuitem", { name: "Undo" })).toBeVisible());
  },
};

/**
 * Arrow keys move between the triggers while every menu is closed — the reason the bar
 * takes a single tab stop rather than one per trigger.
 */
export const ArrowKeysBetweenTriggers: Story = {
  render: (args) => <AppMenubar {...args} />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    canvas.getByText("File").focus();

    await userEvent.keyboard("{ArrowRight}");
    expect(canvas.getByText("Edit")).toHaveFocus();

    await userEvent.keyboard("{ArrowRight}");
    expect(canvas.getByText("View")).toHaveFocus();
  },
};

import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, screen, userEvent, waitFor, within } from "storybook/test";
import { ContextMenu } from "./context-menu";

/**
 * ContextMenu is the same list of actions as Menu, opened by right-click (or long-press) on
 * an area instead of from a button. Nothing on screen advertises it, so it can only ever be
 * a SHORTCUT: every action in it must also be reachable another way, or keyboard and touch
 * users will never find it.
 *
 * Compose it: `ContextMenu.Root` holds a `ContextMenu.Trigger` — the area that listens —
 * and a `ContextMenu.Portal` containing `ContextMenu.Positioner` > `ContextMenu.Popup`.
 *
 * The popup renders in a portal, so these stories query it through `screen`.
 */
const meta = {
  title: "Components/ContextMenu",
  component: ContextMenu.Root,
  tags: ["autodocs"],
} satisfies Meta<typeof ContextMenu.Root>;

export default meta;
type Story = StoryObj<typeof meta>;

const Area = { padding: 32, border: "1px dashed currentColor", borderRadius: 8, width: 280 };

const rightClick = (target: Element) => userEvent.pointer({ keys: "[MouseRight]", target });

/** The default: right-clicking the area opens the list at the pointer. */
export const Default: Story = {
  render: (args) => (
    <ContextMenu.Root {...args}>
      <ContextMenu.Trigger style={Area}>Right-click anywhere in this panel.</ContextMenu.Trigger>
      <ContextMenu.Portal>
        <ContextMenu.Positioner>
          <ContextMenu.Popup>
            <ContextMenu.Item>Rename</ContextMenu.Item>
            <ContextMenu.Item>Duplicate</ContextMenu.Item>
            <ContextMenu.Separator />
            <ContextMenu.Item>Delete</ContextMenu.Item>
          </ContextMenu.Popup>
        </ContextMenu.Positioner>
      </ContextMenu.Portal>
    </ContextMenu.Root>
  ),
  play: async ({ canvasElement, step }) => {
    const canvas = within(canvasElement);
    const area = canvas.getByText("Right-click anywhere in this panel.");

    await step("it starts closed", async () => {
      expect(screen.queryByRole("menu")).toBeNull();
    });

    await step("a right-click opens it", async () => {
      await rightClick(area);
      await waitFor(() => expect(screen.getByRole("menu")).toBeVisible());
      expect(screen.getAllByRole("menuitem")).toHaveLength(3);
    });

    await step("tokens resolved — the popup fill is a real value", async () => {
      expect(getComputedStyle(screen.getByRole("menu")).backgroundColor).not.toBe(
        "rgba(0, 0, 0, 0)",
      );
    });

    await step("Escape closes it", async () => {
      await userEvent.keyboard("{Escape}");
      await waitFor(() => expect(screen.queryByRole("menu")).toBeNull());
    });
  },
};

/**
 * A plain left-click does nothing — the menu belongs to the secondary action only, which
 * is what keeps it from getting in the way of the area's own click behaviour.
 */
export const IgnoresALeftClick: Story = {
  render: (args) => (
    <ContextMenu.Root {...args}>
      <ContextMenu.Trigger style={Area}>Left-click does nothing here.</ContextMenu.Trigger>
      <ContextMenu.Portal>
        <ContextMenu.Positioner>
          <ContextMenu.Popup>
            <ContextMenu.Item>Rename</ContextMenu.Item>
          </ContextMenu.Popup>
        </ContextMenu.Positioner>
      </ContextMenu.Portal>
    </ContextMenu.Root>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByText("Left-click does nothing here."));
    expect(screen.queryByRole("menu")).toBeNull();
  },
};

/** Checkbox items work here exactly as they do in Menu — toggling a view option in place. */
export const WithCheckboxItems: Story = {
  render: (args) => (
    <ContextMenu.Root {...args}>
      <ContextMenu.Trigger style={Area}>Right-click for view options.</ContextMenu.Trigger>
      <ContextMenu.Portal>
        <ContextMenu.Positioner>
          <ContextMenu.Popup>
            <ContextMenu.CheckboxItem defaultChecked>
              <ContextMenu.CheckboxItemIndicator />
              Show grid
            </ContextMenu.CheckboxItem>
            <ContextMenu.CheckboxItem>
              <ContextMenu.CheckboxItemIndicator />
              Show rulers
            </ContextMenu.CheckboxItem>
          </ContextMenu.Popup>
        </ContextMenu.Positioner>
      </ContextMenu.Portal>
    </ContextMenu.Root>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await rightClick(canvas.getByText("Right-click for view options."));
    await waitFor(() => expect(screen.getByRole("menu")).toBeVisible());

    expect(screen.getByRole("menuitemcheckbox", { name: "Show grid" })).toHaveAttribute(
      "aria-checked",
      "true",
    );
    expect(screen.getByRole("menuitemcheckbox", { name: "Show rulers" })).toHaveAttribute(
      "aria-checked",
      "false",
    );
  },
};

/** A submenu for a related run of actions. As in Menu, keep nesting to one level. */
export const WithASubmenu: Story = {
  render: (args) => (
    <ContextMenu.Root {...args}>
      <ContextMenu.Trigger style={Area}>Right-click for more.</ContextMenu.Trigger>
      <ContextMenu.Portal>
        <ContextMenu.Positioner>
          <ContextMenu.Popup>
            <ContextMenu.Item>Open</ContextMenu.Item>
            <ContextMenu.SubmenuRoot>
              <ContextMenu.SubmenuTrigger>Share</ContextMenu.SubmenuTrigger>
              <ContextMenu.Portal>
                <ContextMenu.Positioner>
                  <ContextMenu.Popup>
                    <ContextMenu.Item>Copy link</ContextMenu.Item>
                  </ContextMenu.Popup>
                </ContextMenu.Positioner>
              </ContextMenu.Portal>
            </ContextMenu.SubmenuRoot>
          </ContextMenu.Popup>
        </ContextMenu.Positioner>
      </ContextMenu.Portal>
    </ContextMenu.Root>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await rightClick(canvas.getByText("Right-click for more."));
    await waitFor(() => expect(screen.getByRole("menu")).toBeVisible());

    await userEvent.click(screen.getByRole("menuitem", { name: "Share" }));
    await waitFor(() => expect(screen.getByRole("menuitem", { name: "Copy link" })).toBeVisible());
  },
};

/**
 * ANTI-PATTERN — the only way to reach an action is the context menu. Touch and keyboard
 * users cannot right-click, so "Delete" here does not exist for them. Kept out of the
 * manifest.
 */
export const OnlyPathToAnActionAntiPattern: Story = {
  tags: ["!manifest", "!test"],
  render: (args) => (
    <ContextMenu.Root {...args}>
      <ContextMenu.Trigger style={Area}>Invoice INV-1043</ContextMenu.Trigger>
      <ContextMenu.Portal>
        <ContextMenu.Positioner>
          <ContextMenu.Popup>
            <ContextMenu.Item>Delete</ContextMenu.Item>
          </ContextMenu.Popup>
        </ContextMenu.Positioner>
      </ContextMenu.Portal>
    </ContextMenu.Root>
  ),
};

import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, screen, userEvent, waitFor, within } from "storybook/test";
import { Button } from "../button/button";
import { Menu } from "./menu";

/**
 * Menu is a list of actions opened from a button — "Edit", "Duplicate", "Delete" — for when
 * there are too many to show as buttons. It runs commands; it does not choose a value. Use
 * Select to pick one value from a list, and Popover when the panel holds anything other
 * than actions.
 *
 * Compose it: `Menu.Root` holds a `Menu.Trigger` and a `Menu.Portal` containing
 * `Menu.Positioner` > `Menu.Popup` of `Menu.Item`s.
 *
 * The popup renders in a portal, outside the story canvas, so these stories query it
 * through `screen` rather than `within(canvasElement)`.
 */
const meta = {
  title: "Components/Menu",
  component: Menu.Root,
  tags: ["autodocs"],
} satisfies Meta<typeof Menu.Root>;

export default meta;
type Story = StoryObj<typeof meta>;

/** The default: three actions, one of them destructive and set apart by a separator. */
export const Default: Story = {
  render: (args) => (
    <Menu.Root {...args}>
      <Menu.Trigger render={<Button variant="secondary">Actions</Button>} />
      <Menu.Portal>
        <Menu.Positioner>
          <Menu.Popup>
            <Menu.Item>Edit</Menu.Item>
            <Menu.Item>Duplicate</Menu.Item>
            <Menu.Separator />
            <Menu.Item>Delete</Menu.Item>
          </Menu.Popup>
        </Menu.Positioner>
      </Menu.Portal>
    </Menu.Root>
  ),
  play: async ({ canvasElement, step }) => {
    const canvas = within(canvasElement);
    const trigger = canvas.getByRole("button", { name: "Actions" });

    await step("it starts closed — nothing is in the document yet", async () => {
      expect(screen.queryByRole("menu")).toBeNull();
    });

    await step("the trigger opens it and announces that it controls a menu", async () => {
      await userEvent.click(trigger);
      await waitFor(() => expect(screen.getByRole("menu")).toBeVisible());
      expect(trigger).toHaveAttribute("aria-haspopup", "menu");
    });

    await step("every action is a menu item", async () => {
      expect(screen.getAllByRole("menuitem")).toHaveLength(3);
    });

    await step("tokens resolved — the popup fill is a real value", async () => {
      expect(getComputedStyle(screen.getByRole("menu")).backgroundColor).not.toBe(
        "rgba(0, 0, 0, 0)",
      );
    });

    await step("choosing an action closes the menu", async () => {
      await userEvent.click(screen.getByRole("menuitem", { name: "Edit" }));
      await waitFor(() => expect(screen.queryByRole("menu")).toBeNull());
    });
  },
};

/**
 * The keyboard path: Enter opens the menu, arrows move through it, Escape closes it and
 * hands focus back to the trigger. A menu that works only with a mouse is the common
 * regression, so it gets a story of its own.
 */
export const KeyboardNavigation: Story = {
  render: (args) => (
    <Menu.Root {...args}>
      <Menu.Trigger render={<Button variant="secondary">Actions</Button>} />
      <Menu.Portal>
        <Menu.Positioner>
          <Menu.Popup>
            <Menu.Item>Edit</Menu.Item>
            <Menu.Item>Duplicate</Menu.Item>
            <Menu.Item>Delete</Menu.Item>
          </Menu.Popup>
        </Menu.Positioner>
      </Menu.Portal>
    </Menu.Root>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const trigger = canvas.getByRole("button", { name: "Actions" });

    trigger.focus();
    await userEvent.keyboard("{Enter}");
    await waitFor(() => expect(screen.getByRole("menu")).toBeVisible());

    await userEvent.keyboard("{ArrowDown}");
    await waitFor(() =>
      expect(
        screen.getAllByRole("menuitem").some((item) => item.hasAttribute("data-highlighted")),
        "arrow keys should highlight an item",
      ).toBe(true),
    );

    await userEvent.keyboard("{Escape}");
    await waitFor(() => expect(screen.queryByRole("menu")).toBeNull());
    expect(trigger, "focus should come back to where it left").toHaveFocus();
  },
};

/**
 * Groups with labels, for a menu long enough to need sections. Beyond about seven items a
 * flat list stops being scannable; the label says what each run of items has in common.
 */
export const WithGroups: Story = {
  render: (args) => (
    <Menu.Root {...args}>
      <Menu.Trigger render={<Button variant="secondary">Account</Button>} />
      <Menu.Portal>
        <Menu.Positioner>
          <Menu.Popup>
            <Menu.Group>
              <Menu.GroupLabel>Signed in as Ada</Menu.GroupLabel>
              <Menu.Item>Profile</Menu.Item>
              <Menu.Item>Settings</Menu.Item>
            </Menu.Group>
            <Menu.Separator />
            <Menu.Group>
              <Menu.GroupLabel>Workspace</Menu.GroupLabel>
              <Menu.Item>Invite people</Menu.Item>
              <Menu.Item>Billing</Menu.Item>
            </Menu.Group>
          </Menu.Popup>
        </Menu.Positioner>
      </Menu.Portal>
    </Menu.Root>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole("button", { name: "Account" }));
    await waitFor(() => expect(screen.getByRole("menu")).toBeVisible());

    expect(screen.getAllByRole("group")).toHaveLength(2);
    expect(screen.getByText("Workspace")).toBeVisible();
  },
};

/**
 * Checkbox items toggle a setting and — unlike plain items — leave the menu open, so
 * several can be flipped in one visit. They carry `role="menuitemcheckbox"`, which is what
 * tells a screen reader there is a state to announce.
 */
export const CheckboxItems: Story = {
  render: (args) => (
    <Menu.Root {...args}>
      <Menu.Trigger render={<Button variant="secondary">View</Button>} />
      <Menu.Portal>
        <Menu.Positioner>
          <Menu.Popup>
            <Menu.CheckboxItem defaultChecked>
              <Menu.CheckboxItemIndicator />
              Show hidden files
            </Menu.CheckboxItem>
            <Menu.CheckboxItem>
              <Menu.CheckboxItemIndicator />
              Show file extensions
            </Menu.CheckboxItem>
          </Menu.Popup>
        </Menu.Positioner>
      </Menu.Portal>
    </Menu.Root>
  ),
  play: async ({ canvasElement, step }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole("button", { name: "View" }));
    await waitFor(() => expect(screen.getByRole("menu")).toBeVisible());

    const hidden = screen.getByRole("menuitemcheckbox", { name: "Show hidden files" });
    const extensions = screen.getByRole("menuitemcheckbox", { name: "Show file extensions" });

    await step("the initial state is announced", async () => {
      expect(hidden).toHaveAttribute("aria-checked", "true");
      expect(extensions).toHaveAttribute("aria-checked", "false");
    });

    await step("clicking toggles it and leaves the menu open", async () => {
      await userEvent.click(extensions);
      await waitFor(() => expect(extensions).toHaveAttribute("aria-checked", "true"));
      expect(screen.getByRole("menu")).toBeVisible();
    });
  },
};

/**
 * Radio items choose one of several — a sort order, a density. Use them for a setting the
 * menu itself owns; for choosing a value in a form, Select is the control that submits.
 */
export const RadioItems: Story = {
  render: (args) => (
    <Menu.Root {...args}>
      <Menu.Trigger render={<Button variant="secondary">Sort by</Button>} />
      <Menu.Portal>
        <Menu.Positioner>
          <Menu.Popup>
            <Menu.RadioGroup defaultValue="name">
              <Menu.RadioItem value="name">
                <Menu.RadioItemIndicator />
                Name
              </Menu.RadioItem>
              <Menu.RadioItem value="date">
                <Menu.RadioItemIndicator />
                Date modified
              </Menu.RadioItem>
            </Menu.RadioGroup>
          </Menu.Popup>
        </Menu.Positioner>
      </Menu.Portal>
    </Menu.Root>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole("button", { name: "Sort by" }));
    await waitFor(() => expect(screen.getByRole("menu")).toBeVisible());

    expect(screen.getByRole("menuitemradio", { name: "Name" })).toHaveAttribute(
      "aria-checked",
      "true",
    );
    expect(screen.getByRole("menuitemradio", { name: "Date modified" })).toHaveAttribute(
      "aria-checked",
      "false",
    );
  },
};

/**
 * A submenu opens beside its parent. Keep nesting to one level: a second level is easy to
 * lose on a pointer and unreliable on touch, so deeper trees want a different design.
 */
export const WithASubmenu: Story = {
  render: (args) => (
    <Menu.Root {...args}>
      <Menu.Trigger render={<Button variant="secondary">File</Button>} />
      <Menu.Portal>
        <Menu.Positioner>
          <Menu.Popup>
            <Menu.Item>Open</Menu.Item>
            <Menu.SubmenuRoot>
              <Menu.SubmenuTrigger>Share</Menu.SubmenuTrigger>
              <Menu.Portal>
                <Menu.Positioner>
                  <Menu.Popup>
                    <Menu.Item>Email link</Menu.Item>
                    <Menu.Item>Copy link</Menu.Item>
                  </Menu.Popup>
                </Menu.Positioner>
              </Menu.Portal>
            </Menu.SubmenuRoot>
          </Menu.Popup>
        </Menu.Positioner>
      </Menu.Portal>
    </Menu.Root>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole("button", { name: "File" }));
    await waitFor(() => expect(screen.getByRole("menu")).toBeVisible());

    await userEvent.click(screen.getByRole("menuitem", { name: "Share" }));
    await waitFor(() => expect(screen.getByRole("menuitem", { name: "Copy link" })).toBeVisible());
  },
};

/**
 * An item that cannot be chosen yet stays visible so the full set of actions is legible.
 * Say why somewhere else — a disabled item gives no reason of its own.
 */
export const WithADisabledItem: Story = {
  render: (args) => (
    <Menu.Root {...args}>
      <Menu.Trigger render={<Button variant="secondary">Actions</Button>} />
      <Menu.Portal>
        <Menu.Positioner>
          <Menu.Popup>
            <Menu.Item>Edit</Menu.Item>
            <Menu.Item disabled>Publish</Menu.Item>
          </Menu.Popup>
        </Menu.Positioner>
      </Menu.Portal>
    </Menu.Root>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole("button", { name: "Actions" }));
    await waitFor(() => expect(screen.getByRole("menu")).toBeVisible());

    expect(screen.getByRole("menuitem", { name: "Publish" })).toHaveAttribute("data-disabled");
  },
};

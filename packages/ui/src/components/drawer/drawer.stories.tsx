import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, screen, userEvent, waitFor, within } from "storybook/test";
import { Button } from "../button/button";
import { Drawer } from "./drawer";

/**
 * Drawer is a panel that slides in from a screen edge and holds its own content — a filter
 * set, a cart, a form too long for a Popover. Unlike Dialog it is anchored to an edge and,
 * on touch, can be dragged away; use Dialog for a short decision in the middle of the
 * screen. `side` picks the edge and the swipe direction that dismisses it.
 *
 * Compose it: `Drawer.Root` holds a `Drawer.Trigger` and a `Drawer.Portal` containing
 * `Drawer.Backdrop` and a `Drawer.Viewport` > `Drawer.Popup` > `Drawer.Content`. Always
 * give it a title — it is the drawer's accessible name.
 *
 * The popup renders in a portal, so these stories query it through `screen`.
 */
const meta = {
  title: "Components/Drawer",
  component: Drawer.Root,
  tags: ["autodocs"],
  argTypes: {
    side: { control: "select", options: ["down", "up", "right", "left"] },
  },
} satisfies Meta<typeof Drawer.Root>;

export default meta;
type Story = StoryObj<typeof meta>;

function FilterDrawer(args: React.ComponentProps<typeof Drawer.Root>) {
  return (
    <Drawer.Root {...args}>
      <Drawer.Trigger render={<Button variant="secondary">Filters</Button>} />
      <Drawer.Portal>
        <Drawer.Backdrop />
        <Drawer.Viewport>
          <Drawer.Popup>
            <Drawer.Content>
              <Drawer.Title>Filter results</Drawer.Title>
              <Drawer.Description>Narrow the list by status and owner.</Drawer.Description>
              <Drawer.Close render={<Button>Apply filters</Button>} />
            </Drawer.Content>
          </Drawer.Popup>
        </Drawer.Viewport>
      </Drawer.Portal>
    </Drawer.Root>
  );
}

/** The default: a bottom sheet, which is the natural shape on a phone. */
export const Default: Story = {
  render: (args) => <FilterDrawer {...args} />,
  play: async ({ canvasElement, step }) => {
    const canvas = within(canvasElement);

    await step("it starts closed", async () => {
      expect(screen.queryByRole("dialog")).toBeNull();
    });

    await step("the trigger opens it, docked to the bottom edge", async () => {
      await userEvent.click(canvas.getByRole("button", { name: "Filters" }));
      await waitFor(() => expect(screen.getByRole("dialog")).toBeVisible());
      expect(screen.getByRole("dialog")).toHaveAttribute("data-side", "down");
    });

    await step("the title is its accessible name", async () => {
      expect(screen.getByRole("dialog")).toHaveAccessibleName("Filter results");
    });

    await step("tokens resolved — the popup fill is a real value", async () => {
      expect(getComputedStyle(screen.getByRole("dialog")).backgroundColor).not.toBe(
        "rgba(0, 0, 0, 0)",
      );
    });

    await step("the close button dismisses it", async () => {
      await userEvent.click(screen.getByRole("button", { name: "Apply filters" }));
      await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    });
  },
};

/**
 * `side="right"` docks it to the right edge — the usual shape on a wide screen, for a
 * detail panel or a cart. The side also decides which swipe dismisses it.
 */
export const FromTheRight: Story = {
  args: { side: "right" },
  render: (args) => <FilterDrawer {...args} />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole("button", { name: "Filters" }));
    await waitFor(() => expect(screen.getByRole("dialog")).toBeVisible());

    expect(screen.getByRole("dialog")).toHaveAttribute("data-side", "right");
  },
};

/** The left edge, for a navigation drawer. */
export const FromTheLeft: Story = {
  args: { side: "left" },
  render: (args) => <FilterDrawer {...args} />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole("button", { name: "Filters" }));
    await waitFor(() => expect(screen.getByRole("dialog")).toBeVisible());

    expect(screen.getByRole("dialog")).toHaveAttribute("data-side", "left");
  },
};

/** Escape dismisses it, as it does any modal surface. */
export const DismissedByEscape: Story = {
  render: (args) => <FilterDrawer {...args} />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole("button", { name: "Filters" }));
    await waitFor(() => expect(screen.getByRole("dialog")).toBeVisible());

    await userEvent.keyboard("{Escape}");
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  },
};

/** Open from the start, for a panel that is the point of the view it lands on. */
export const OpenByDefault: Story = {
  args: { defaultOpen: true, side: "right" },
  render: (args) => <FilterDrawer {...args} />,
  play: async () => {
    await waitFor(() => expect(screen.getByRole("dialog")).toBeVisible());
    expect(screen.getByRole("dialog")).toHaveAccessibleName("Filter results");
  },
};

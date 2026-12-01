import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, screen, userEvent, waitFor, within } from "storybook/test";
import { NavigationMenu } from "./navigation-menu";

/**
 * NavigationMenu is site navigation where some entries open a panel of further links. It
 * navigates — its items are links, not commands — so use Menu for actions, and a plain
 * list of links when nothing needs a flyout.
 *
 * The panel is shared — one `NavigationMenu.Viewport` shows whichever item is open. Compose it: `NavigationMenu.Root` holds a `NavigationMenu.List` of
 * `NavigationMenu.Item`s, each a `NavigationMenu.Link` or a `NavigationMenu.Trigger` with
 * its `NavigationMenu.Content`, plus a `NavigationMenu.Portal` > `NavigationMenu.Positioner`
 * > `NavigationMenu.Popup` > `NavigationMenu.Viewport` where open content is shown.
 *
 * The panel renders in a portal, so these stories query it through `screen`.
 */
const meta = {
  title: "Components/NavigationMenu",
  component: NavigationMenu.Root,
  tags: ["autodocs"],
} satisfies Meta<typeof NavigationMenu.Root>;

export default meta;
type Story = StoryObj<typeof meta>;

function SiteNav(args: React.ComponentProps<typeof NavigationMenu.Root>) {
  return (
    <NavigationMenu.Root {...args}>
      <NavigationMenu.List>
        <NavigationMenu.Item>
          <NavigationMenu.Trigger>Products</NavigationMenu.Trigger>
          <NavigationMenu.Content>
            <NavigationMenu.Link href="#tokens">Design tokens</NavigationMenu.Link>
            <NavigationMenu.Link href="#components">Components</NavigationMenu.Link>
          </NavigationMenu.Content>
        </NavigationMenu.Item>
        <NavigationMenu.Item>
          <NavigationMenu.Trigger>Resources</NavigationMenu.Trigger>
          <NavigationMenu.Content>
            <NavigationMenu.Link href="#guides">Guides</NavigationMenu.Link>
            <NavigationMenu.Link href="#changelog">Changelog</NavigationMenu.Link>
          </NavigationMenu.Content>
        </NavigationMenu.Item>
        <NavigationMenu.Item>
          <NavigationMenu.Link href="#pricing">Pricing</NavigationMenu.Link>
        </NavigationMenu.Item>
      </NavigationMenu.List>
      <NavigationMenu.Portal>
        <NavigationMenu.Positioner sideOffset={8}>
          <NavigationMenu.Popup>
            <NavigationMenu.Viewport />
          </NavigationMenu.Popup>
        </NavigationMenu.Positioner>
      </NavigationMenu.Portal>
    </NavigationMenu.Root>
  );
}

/** The default: two entries that open panels, and one plain link. */
export const Default: Story = {
  render: (args) => <SiteNav {...args} />,
  play: async ({ canvasElement, step }) => {
    const canvas = within(canvasElement);

    await step("it is announced as navigation", async () => {
      expect(canvas.getByRole("navigation")).toBeVisible();
    });

    await step("a plain entry is a real link", async () => {
      expect(canvas.getByRole("link", { name: "Pricing" })).toHaveAttribute("href", "#pricing");
    });

    await step("tokens resolved — the trigger label has a real colour", async () => {
      expect(getComputedStyle(canvas.getByText("Products")).color).not.toBe("rgba(0, 0, 0, 0)");
    });

    await step("a trigger opens its panel of links", async () => {
      await userEvent.click(canvas.getByRole("button", { name: "Products" }));
      await waitFor(() =>
        expect(screen.getByRole("link", { name: "Design tokens" })).toBeVisible(),
      );
      expect(screen.getByRole("link", { name: "Components" })).toBeVisible();
    });

    await step("Escape closes it", async () => {
      await userEvent.keyboard("{Escape}");
      await waitFor(() => expect(screen.queryByRole("link", { name: "Design tokens" })).toBeNull());
    });
  },
};

/**
 * With one panel open, hovering another trigger shows that entry's links in the same
 * viewport, so moving along the bar does not require a click per entry.
 */
export const SwitchingBetweenPanels: Story = {
  render: (args) => <SiteNav {...args} />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole("button", { name: "Products" }));
    await waitFor(() => expect(screen.getByRole("link", { name: "Design tokens" })).toBeVisible());

    await userEvent.hover(canvas.getByRole("button", { name: "Resources" }));
    await waitFor(() => expect(screen.getByRole("link", { name: "Guides" })).toBeVisible());
  },
};

/** Links only, no panels — the case where a plain list of links would do just as well. */
export const LinksOnly: Story = {
  render: (args) => (
    <NavigationMenu.Root {...args}>
      <NavigationMenu.List>
        <NavigationMenu.Item>
          <NavigationMenu.Link href="#home">Home</NavigationMenu.Link>
        </NavigationMenu.Item>
        <NavigationMenu.Item>
          <NavigationMenu.Link href="#docs" aria-current="page">
            Docs
          </NavigationMenu.Link>
        </NavigationMenu.Item>
      </NavigationMenu.List>
    </NavigationMenu.Root>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    expect(
      canvas.getByRole("link", { name: "Docs" }),
      "the current page should be marked for assistive technology",
    ).toHaveAttribute("aria-current", "page");
  },
};

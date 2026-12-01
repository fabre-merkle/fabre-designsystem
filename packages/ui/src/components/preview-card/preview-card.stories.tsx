import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, userEvent, waitFor, within } from "storybook/test";
import { PreviewCard } from "./preview-card";

/**
 * PreviewCard is a small card that previews where a link goes when the pointer rests on it —
 * a profile summary, a page excerpt. It opens on hover and keyboard focus, never on touch,
 * so it can only SUPPLEMENT a link that already works on its own: nothing the reader needs
 * may live only in the card. Use Popover for content opened by a click, and Tooltip for a
 * few words.
 *
 * Compose it: `PreviewCard.Root` holds a `PreviewCard.Trigger` — the link itself — and a
 * `PreviewCard.Portal` containing `PreviewCard.Positioner` > `PreviewCard.Popup`.
 *
 * The popup renders in a portal and carries no ARIA role, so these stories find it by its
 * part attribute.
 */
const meta = {
  title: "Components/PreviewCard",
  component: PreviewCard.Root,
  tags: ["autodocs"],
} satisfies Meta<typeof PreviewCard.Root>;

export default meta;
type Story = StoryObj<typeof meta>;

const popup = () => document.querySelector<HTMLElement>('[data-ui="preview-card-popup"]');

function ProfileLink(args: React.ComponentProps<typeof PreviewCard.Root>) {
  return (
    <PreviewCard.Root {...args}>
      <PreviewCard.Trigger href="#ada" delay={0} closeDelay={0}>
        Ada Lovelace
      </PreviewCard.Trigger>
      <PreviewCard.Portal>
        <PreviewCard.Positioner>
          <PreviewCard.Popup>
            <strong>Ada Lovelace</strong>
            <p style={{ margin: "4px 0 0" }}>Mathematician. Wrote the first published program.</p>
          </PreviewCard.Popup>
        </PreviewCard.Positioner>
      </PreviewCard.Portal>
    </PreviewCard.Root>
  );
}

/** The default: a link whose card appears when the pointer rests on it. */
export const Default: Story = {
  render: (args) => <ProfileLink {...args} />,
  play: async ({ canvasElement, step }) => {
    const canvas = within(canvasElement);
    const link = canvas.getByRole("link", { name: "Ada Lovelace" });

    await step("the trigger is a real link that works without the card", async () => {
      expect(link).toHaveAttribute("href", "#ada");
    });

    await step("nothing is shown until the pointer arrives", async () => {
      expect(popup()).toBeNull();
    });

    await step("hovering reveals the card", async () => {
      await userEvent.hover(link);
      await waitFor(() => expect(popup()).toBeVisible());
      expect(popup()).toHaveTextContent("Wrote the first published program.");
    });

    await step("tokens resolved — the card fill is a real value", async () => {
      const node = popup();
      if (node) expect(getComputedStyle(node).backgroundColor).not.toBe("rgba(0, 0, 0, 0)");
    });

    await step("moving away hides it again", async () => {
      await userEvent.unhover(link);
      await waitFor(() => expect(popup()).toBeNull());
    });
  },
};

/**
 * Keyboard focus opens it too — without that it would be a mouse-only affordance. It is
 * still only a supplement: the card never takes focus itself.
 */
export const ShownOnKeyboardFocus: Story = {
  render: (args) => <ProfileLink {...args} />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    canvas.getByRole("link", { name: "Ada Lovelace" }).focus();
    await waitFor(() => expect(popup()).toBeVisible());
  },
};

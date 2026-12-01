import { ListBullets, TextB, TextItalic, TextUnderline } from "@phosphor-icons/react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, userEvent, within } from "storybook/test";
import { Toolbar } from "./toolbar";

/**
 * Toolbar is a row of controls that act on one thing — formatting buttons above an editor.
 * Its whole point is the keyboard: the toolbar is ONE tab stop, and arrow keys move between
 * the controls inside it, so a long row costs a keyboard user one Tab rather than twelve.
 * That makes it the wrong tool for a form (use separate fields) or for unrelated actions
 * (use buttons).
 *
 * Compose it: `Toolbar.Root` holds `Toolbar.Group`s of `Toolbar.Button`, `Toolbar.Link` and
 * `Toolbar.Input`, divided by `Toolbar.Separator`. Name the root, and name every icon-only
 * button — an icon alone is not an accessible name.
 */
const meta = {
  title: "Components/Toolbar",
  component: Toolbar.Root,
  tags: ["autodocs"],
} satisfies Meta<typeof Toolbar.Root>;

export default meta;
type Story = StoryObj<typeof meta>;

function TextToolbar(args: React.ComponentProps<typeof Toolbar.Root>) {
  return (
    <Toolbar.Root aria-label="Text formatting" {...args}>
      <Toolbar.Group aria-label="Style">
        <Toolbar.Button aria-label="Bold">
          <TextB weight="bold" />
        </Toolbar.Button>
        <Toolbar.Button aria-label="Italic">
          <TextItalic weight="bold" />
        </Toolbar.Button>
        <Toolbar.Button aria-label="Underline">
          <TextUnderline weight="bold" />
        </Toolbar.Button>
      </Toolbar.Group>
      <Toolbar.Separator />
      <Toolbar.Group aria-label="Structure">
        <Toolbar.Button aria-label="Bulleted list">
          <ListBullets weight="bold" />
        </Toolbar.Button>
      </Toolbar.Group>
    </Toolbar.Root>
  );
}

/** The default: icon buttons in two groups, divided by a separator. */
export const Default: Story = {
  render: (args) => <TextToolbar {...args} />,
  play: async ({ canvasElement, step }) => {
    const canvas = within(canvasElement);
    const toolbar = canvas.getByRole("toolbar", { name: "Text formatting" });

    await step("the toolbar and its groups are named", async () => {
      expect(toolbar).toBeVisible();
      expect(canvas.getAllByRole("group")).toHaveLength(2);
    });

    await step("every icon-only button has an accessible name", async () => {
      for (const name of ["Bold", "Italic", "Underline", "Bulleted list"]) {
        expect(canvas.getByRole("button", { name })).toBeVisible();
      }
    });

    await step("tokens resolved — the toolbar surface is a real value", async () => {
      expect(getComputedStyle(toolbar).borderTopColor).not.toBe("rgba(0, 0, 0, 0)");
    });
  },
};

/**
 * The whole reason to use a Toolbar: one Tab enters it, arrows move within it, and the next
 * Tab leaves. Four buttons cost a keyboard user a single stop.
 */
export const KeyboardNavigation: Story = {
  render: (args) => <TextToolbar {...args} />,
  play: async ({ canvasElement, step }) => {
    const canvas = within(canvasElement);

    await step("Tab lands on the first control", async () => {
      await userEvent.tab();
      expect(canvas.getByRole("button", { name: "Bold" })).toHaveFocus();
    });

    await step("arrow keys move between controls, across the group boundary", async () => {
      await userEvent.keyboard("{ArrowRight}");
      expect(canvas.getByRole("button", { name: "Italic" })).toHaveFocus();
      await userEvent.keyboard("{ArrowRight}{ArrowRight}");
      expect(canvas.getByRole("button", { name: "Bulleted list" })).toHaveFocus();
    });

    await step("only one control is a tab stop at a time", async () => {
      const stops = canvas
        .getAllByRole("button")
        .filter((button) => button.getAttribute("tabindex") !== "-1");
      expect(stops, "a roving tab stop leaves exactly one button tabbable").toHaveLength(1);
    });
  },
};

/** Text on the buttons, for actions an icon cannot say clearly. */
export const WithTextButtons: Story = {
  render: (args) => (
    <Toolbar.Root aria-label="Document actions" {...args}>
      <Toolbar.Button>Save</Toolbar.Button>
      <Toolbar.Button>Export</Toolbar.Button>
      <Toolbar.Separator />
      <Toolbar.Link href="#history">History</Toolbar.Link>
    </Toolbar.Root>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    expect(canvas.getByRole("button", { name: "Save" })).toBeVisible();
    expect(canvas.getByRole("link", { name: "History" })).toBeVisible();
  },
};

/**
 * An input belongs in a toolbar when it acts on the same thing — a zoom level, a find box.
 * It sits in the row beside the buttons and takes typing like any other text field.
 */
export const WithAnInput: Story = {
  render: (args) => (
    <Toolbar.Root aria-label="Find" {...args}>
      <Toolbar.Input aria-label="Find in document" placeholder="Find…" />
      <Toolbar.Button>Next</Toolbar.Button>
    </Toolbar.Root>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const input = canvas.getByRole("textbox", { name: "Find in document" });
    await userEvent.type(input, "token");
    expect(input).toHaveValue("token");
  },
};

/** A control that cannot be used yet. It stays in the row so the shape of the set is legible. */
export const WithADisabledButton: Story = {
  render: (args) => (
    <Toolbar.Root aria-label="Text formatting" {...args}>
      <Toolbar.Button aria-label="Bold">
        <TextB weight="bold" />
      </Toolbar.Button>
      <Toolbar.Button aria-label="Italic" disabled>
        <TextItalic weight="bold" />
      </Toolbar.Button>
    </Toolbar.Root>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    expect(canvas.getByRole("button", { name: "Italic" })).toHaveAttribute("data-disabled");
  },
};

/**
 * ANTI-PATTERN — icon buttons with no accessible name. A screen reader announces four
 * unlabelled buttons in a row. Kept out of the manifest.
 */
export const UnnamedIconButtonsAntiPattern: Story = {
  tags: ["!manifest", "!test"],
  render: (args) => (
    <Toolbar.Root aria-label="Text formatting" {...args}>
      <Toolbar.Button>
        <TextB weight="bold" />
      </Toolbar.Button>
      <Toolbar.Button>
        <TextItalic weight="bold" />
      </Toolbar.Button>
    </Toolbar.Root>
  ),
};

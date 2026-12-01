import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, screen, userEvent, waitFor, within } from "storybook/test";
import { Button } from "../button/button";
import { AlertDialog } from "./alert-dialog";

/**
 * AlertDialog is a Dialog that asks a question the user must answer before going on —
 * "Delete this project?" — rather than one that offers content. Reserve it for decisions
 * that are destructive or hard to undo: it interrupts, so each use spends some of the
 * user's patience. For anything the user may simply read or dismiss, use Dialog.
 *
 * Compose it: `AlertDialog.Root` holds a `AlertDialog.Trigger` and an `AlertDialog.Portal`
 * containing `AlertDialog.Backdrop` and `AlertDialog.Popup`. The popup renders in a
 * portal, so these stories query it through `screen`.
 */
const meta = {
  title: "Components/AlertDialog",
  component: AlertDialog.Root,
  tags: ["autodocs"],
} satisfies Meta<typeof AlertDialog.Root>;

export default meta;
type Story = StoryObj<typeof meta>;

function DeleteConfirmation(args: React.ComponentProps<typeof AlertDialog.Root>) {
  return (
    <AlertDialog.Root {...args}>
      <AlertDialog.Trigger render={<Button variant="destructive">Delete project</Button>} />
      <AlertDialog.Portal>
        <AlertDialog.Backdrop />
        <AlertDialog.Popup>
          <AlertDialog.Header>
            <AlertDialog.Title>Delete this project?</AlertDialog.Title>
            <AlertDialog.Description>
              This permanently removes the project and its 14 files. It cannot be undone.
            </AlertDialog.Description>
          </AlertDialog.Header>
          <AlertDialog.Footer>
            <AlertDialog.Close
              render={
                <Button variant="secondary" mode="ghost">
                  Keep project
                </Button>
              }
            />
            <AlertDialog.Close render={<Button variant="destructive">Delete project</Button>} />
          </AlertDialog.Footer>
        </AlertDialog.Popup>
      </AlertDialog.Portal>
    </AlertDialog.Root>
  );
}

/** The default: a destructive decision, with the consequence stated in the description. */
export const Default: Story = {
  render: (args) => <DeleteConfirmation {...args} />,
  play: async ({ canvasElement, step }) => {
    const canvas = within(canvasElement);

    await step("it starts closed", async () => {
      expect(screen.queryByRole("alertdialog")).toBeNull();
    });

    await step("the trigger opens it as an alert dialog, not a plain dialog", async () => {
      await userEvent.click(canvas.getByRole("button", { name: "Delete project" }));
      await waitFor(() => expect(screen.getByRole("alertdialog")).toBeVisible());
    });

    await step("the title is its accessible name and the description its description", async () => {
      const dialog = screen.getByRole("alertdialog");
      expect(dialog).toHaveAccessibleName("Delete this project?");
      expect(dialog).toHaveAccessibleDescription(/cannot be undone/i);
    });

    await step("tokens resolved — the popup fill is a real value", async () => {
      expect(getComputedStyle(screen.getByRole("alertdialog")).backgroundColor).not.toBe(
        "rgba(0, 0, 0, 0)",
      );
    });

    await step("the safe answer closes it", async () => {
      await userEvent.click(screen.getByRole("button", { name: "Keep project" }));
      await waitFor(() => expect(screen.queryByRole("alertdialog")).toBeNull());
    });
  },
};

/**
 * Escape is the other way out, and it counts as the safe answer: it closes the dialog
 * without confirming anything. It is what makes an interrupting control still escapable.
 */
export const EscapeIsTheSafeAnswer: Story = {
  render: (args) => <DeleteConfirmation {...args} />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole("button", { name: "Delete project" }));
    await waitFor(() => expect(screen.getByRole("alertdialog")).toBeVisible());

    await userEvent.keyboard("{Escape}");
    await waitFor(() => expect(screen.queryByRole("alertdialog")).toBeNull());
  },
};

/**
 * Clicking outside does NOT dismiss it — the difference from Dialog, and the point of the
 * component. An answer has to be given on purpose, not by a stray click on the backdrop.
 */
export const IgnoresAnOutsideClick: Story = {
  render: (args) => <DeleteConfirmation {...args} />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole("button", { name: "Delete project" }));
    await waitFor(() => expect(screen.getByRole("alertdialog")).toBeVisible());

    await userEvent.click(document.body);
    // Give a dismissal time to happen, so passing means it genuinely did not.
    await new Promise((resolve) => setTimeout(resolve, 300));
    expect(
      screen.getByRole("alertdialog"),
      "an outside click must not answer the question",
    ).toBeVisible();
  },
};

/** Open from the start, for a decision the page cannot continue without. */
export const OpenByDefault: Story = {
  args: { defaultOpen: true },
  render: (args) => <DeleteConfirmation {...args} />,
  play: async () => {
    await waitFor(() => expect(screen.getByRole("alertdialog")).toBeVisible());
  },
};

/**
 * ANTI-PATTERN — an alert dialog with one button labelled "OK". Nothing here is a
 * decision, so it interrupts for no reason, and "OK" does not say what is being agreed to.
 * Kept out of the manifest.
 */
export const InformationalAlertDialogAntiPattern: Story = {
  tags: ["!manifest", "!test"],
  args: { defaultOpen: true },
  render: (args) => (
    <AlertDialog.Root {...args}>
      <AlertDialog.Portal>
        <AlertDialog.Backdrop />
        <AlertDialog.Popup>
          <AlertDialog.Title>Update available</AlertDialog.Title>
          <AlertDialog.Description>Version 2.4 is ready to install.</AlertDialog.Description>
          <AlertDialog.Footer>
            <AlertDialog.Close render={<Button>OK</Button>} />
          </AlertDialog.Footer>
        </AlertDialog.Popup>
      </AlertDialog.Portal>
    </AlertDialog.Root>
  ),
};

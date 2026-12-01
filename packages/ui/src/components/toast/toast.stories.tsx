import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, screen, userEvent, waitFor, within } from "storybook/test";
import { Button } from "../button/button";
import { Toast } from "./toast";

/**
 * Toast is a brief message that appears, stays a few seconds and leaves by itself —
 * "Saved", "Copied". Because it leaves on a timer it must never be the only place something
 * is said: a reader who looks away misses it, so anything they must act on belongs in an
 * Alert, which stays put.
 *
 * Toasts are raised imperatively, not rendered in place. Wrap the app in `Toast.Provider`,
 * call `Toast.useToastManager().add({ title, description })` from anywhere beneath it, and
 * render the manager's `toasts` once, inside a `Toast.Portal` > `Toast.Viewport`.
 *
 * They render in a portal, so these stories query them through `screen`.
 */
const meta = {
  title: "Components/Toast",
  component: Toast.Provider,
  tags: ["autodocs"],
} satisfies Meta<typeof Toast.Provider>;

export default meta;
type Story = StoryObj<typeof meta>;

type ToastOptions = Parameters<ReturnType<typeof Toast.useToastManager>["add"]>[0];

/** Renders whatever the manager currently holds. Mounted once, near the app root. */
function ToastList() {
  const { toasts } = Toast.useToastManager();
  return (
    <Toast.Portal>
      <Toast.Viewport>
        {toasts.map((toast) => (
          <Toast.Root key={toast.id} toast={toast}>
            <Toast.Content>
              <Toast.Title />
              <Toast.Description />
              <Toast.Action />
              <Toast.Close aria-label="Dismiss notification">×</Toast.Close>
            </Toast.Content>
          </Toast.Root>
        ))}
      </Toast.Viewport>
    </Toast.Portal>
  );
}

/** The one button a real app would replace with whatever event raises the toast. */
function Raiser({ label, options }: { label: string; options: ToastOptions }) {
  const manager = Toast.useToastManager();
  return (
    <Button variant="secondary" onClick={() => manager.add(options)}>
      {label}
    </Button>
  );
}

function ToastDemo({
  label,
  options,
  ...providerProps
}: { label: string; options: ToastOptions } & React.ComponentProps<typeof Toast.Provider>) {
  return (
    <Toast.Provider {...providerProps}>
      <Raiser label={label} options={options} />
      <ToastList />
    </Toast.Provider>
  );
}

/**
 * The default: raising a toast from a button. `timeout: 0` keeps it up, which a real toast
 * would not do — it is here so the story can inspect it before it leaves.
 *
 * Two things the markup shows. The viewport is a polite live region labelled
 * "Notifications", which is how a screen reader hears a toast arrive. And the close button
 * is hidden from assistive technology while the stack is collapsed and nothing inside it
 * has focus — Base UI's choice, so that a pile of toasts does not read as a pile of
 * buttons. It becomes available the moment focus reaches it.
 */
export const Default: Story = {
  render: (args) => (
    <ToastDemo
      {...args}
      label="Save changes"
      options={{ title: "Changes saved", description: "Your edits are live.", timeout: 0 }}
    />
  ),
  play: async ({ canvasElement, step }) => {
    const canvas = within(canvasElement);

    await step("nothing is shown until one is raised", async () => {
      expect(screen.queryByText("Changes saved")).toBeNull();
    });

    await step("raising one shows its title and description", async () => {
      await userEvent.click(canvas.getByRole("button", { name: "Save changes" }));
      await waitFor(() => expect(screen.getByText("Changes saved")).toBeVisible());
      expect(screen.getByText("Your edits are live.")).toBeVisible();
    });

    await step("tokens resolved — the toast fill is a real value", async () => {
      const root = document.querySelector('[data-ui="toast-root"]');
      expect(root).not.toBeNull();
      if (root) expect(getComputedStyle(root).backgroundColor).not.toBe("rgba(0, 0, 0, 0)");
    });

    await step("the close button starts hidden from assistive technology", async () => {
      // Base UI sets `aria-hidden` on it while the stack is collapsed and nothing inside has
      // focus. A hidden element has no computed accessible name, so a role-and-name query can
      // never find it; the label query reads its `aria-label` attribute directly.
      expect(screen.getByLabelText("Dismiss notification")).toHaveAttribute("aria-hidden", "true");
    });

    await step("reaching it with the keyboard exposes it", async () => {
      const close = screen.getByLabelText("Dismiss notification");
      close.focus();
      await waitFor(() => expect(close).toHaveAttribute("aria-hidden", "false"));
    });

    await step("and it dismisses the toast", async () => {
      await userEvent.click(screen.getByRole("button", { name: "Dismiss notification" }));
      await waitFor(() => expect(screen.queryByText("Changes saved")).toBeNull());
    });
  },
};

/**
 * A toast with a timeout leaves on its own — the defining behaviour, and the reason nothing
 * essential may live in one. A short timeout here keeps the story quick.
 */
export const LeavesByItself: Story = {
  render: (args) => (
    <ToastDemo {...args} label="Copy link" options={{ title: "Link copied", timeout: 400 }} />
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole("button", { name: "Copy link" }));
    await waitFor(() => expect(screen.getByText("Link copied")).toBeVisible());

    await waitFor(() => expect(screen.queryByText("Link copied")).toBeNull(), {
      timeout: 3000,
    });
  },
};

/**
 * An action lets the reader undo what just happened — the one thing a toast does that a
 * silent confirmation cannot. Because the toast is temporary, the undo window is too.
 */
export const WithAnUndoAction: Story = {
  args: {},
  render: function Render(args) {
    const onUndo = fn();
    return (
      <ToastDemo
        {...args}
        label="Archive"
        options={{
          title: "Conversation archived",
          timeout: 0,
          actionProps: { children: "Undo", onClick: onUndo },
        }}
      />
    );
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole("button", { name: "Archive" }));
    await waitFor(() => expect(screen.getByText("Conversation archived")).toBeVisible());

    expect(screen.getByRole("button", { name: "Undo" })).toBeVisible();
  },
};

/** Several raised in a row stack, newest first — they do not replace one another. */
export const Stacking: Story = {
  render: (args) => (
    <Toast.Provider {...args}>
      <StackRaiser />
      <ToastList />
    </Toast.Provider>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole("button", { name: "Raise two" }));
    await waitFor(() => expect(screen.getByText("First upload finished")).toBeVisible());
    expect(screen.getByText("Second upload finished")).toBeVisible();
  },
};

function StackRaiser() {
  const manager = Toast.useToastManager();
  return (
    <Button
      variant="secondary"
      onClick={() => {
        manager.add({ title: "First upload finished", timeout: 0 });
        manager.add({ title: "Second upload finished", timeout: 0 });
      }}
    >
      Raise two
    </Button>
  );
}

/**
 * ANTI-PATTERN — an error toast with a timeout. The reader who looked away never learns the
 * save failed, and nothing remains to tell them. A failure that needs action belongs in an
 * Alert. Kept out of the manifest.
 */
export const TransientErrorAntiPattern: Story = {
  tags: ["!manifest", "!test"],
  render: (args) => (
    <ToastDemo
      {...args}
      label="Save"
      options={{ title: "Could not save", description: "Check your connection.", timeout: 3000 }}
    />
  ),
};

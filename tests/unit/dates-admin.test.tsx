import "@testing-library/jest-dom/vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

const { saveDate, toast } = vi.hoisted(() => ({ saveDate: vi.fn(), toast: { success: vi.fn() } }));
vi.mock("@/app/admin/(protected)/dates/actions", () => ({ saveDate }));
vi.mock("sonner", () => ({ toast }));

import { DateForm } from "@/app/admin/(protected)/dates/DateForm";
import { ConfirmDelete } from "@/components/admin/ConfirmDelete";
import { DataTable } from "@/components/admin/DataTable";

beforeEach(() => {
  saveDate.mockReset();
  toast.success.mockReset();
});

async function fill(user: ReturnType<typeof userEvent.setup>) {
  await user.type(screen.getByLabelText("Label"), "Posters due");
  await user.type(screen.getByLabelText("Date"), "2027-06-01");
  await user.click(screen.getByLabelText(/Extended/));
  await user.click(screen.getByRole("button", { name: "Add date" }));
}

describe("DateForm", () => {
  it("keeps the input and ties the error to the field after a failed save", async () => {
    saveDate.mockResolvedValue({ ok: false, errors: { label: ["Label is required"] } });
    const user = userEvent.setup();
    render(<DateForm />);
    await fill(user);
    await screen.findByText("Label is required");
    const label = screen.getByLabelText("Label") as HTMLInputElement;
    expect(label).toHaveAttribute("aria-invalid", "true");
    expect(label).toHaveAccessibleDescription("Label is required");
    expect(label.value).toBe("Posters due");
    expect((screen.getByLabelText(/Extended/) as HTMLInputElement).checked).toBe(true);
  });

  it("clears the add form after a successful save", async () => {
    saveDate.mockResolvedValue({ ok: true });
    const user = userEvent.setup();
    render(<DateForm />);
    await fill(user);
    await vi.waitFor(() => expect(toast.success).toHaveBeenCalled());
    expect((screen.getByLabelText("Label") as HTMLInputElement).value).toBe("");
    expect(saveDate.mock.calls[0][0]).toBeNull();
  });
});

describe("ConfirmDelete", () => {
  it("deletes only after confirmation", async () => {
    const action = vi.fn().mockResolvedValue({ ok: true });
    const user = userEvent.setup();
    render(<ConfirmDelete itemName="Posters due" action={action} />);
    await user.click(screen.getByRole("button", { name: "Delete Posters due" }));
    await screen.findByRole("dialog", { name: "Delete Posters due?" });
    expect(action).not.toHaveBeenCalled();
    await user.click(screen.getByRole("button", { name: "Delete" }));
    await vi.waitFor(() => expect(action).toHaveBeenCalledTimes(1));
    await vi.waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
  });

  it("announces a failure and stays open", async () => {
    const action = vi.fn().mockResolvedValue({ ok: false, errors: { form: ["Already gone"] } });
    const user = userEvent.setup();
    render(<ConfirmDelete itemName="X" action={action} />);
    await user.click(screen.getByRole("button", { name: "Delete X" }));
    await user.click(await screen.findByRole("button", { name: "Delete" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Already gone");
    expect(screen.getByRole("dialog")).toBeInTheDocument();
  });

  it("cannot be dismissed while the delete is pending, so a failure is still shown", async () => {
    let finish!: (r: { ok: false; errors: Record<string, string[]> }) => void;
    const action = vi.fn(() => new Promise<{ ok: false; errors: Record<string, string[]> }>((r) => (finish = r)));
    const user = userEvent.setup();
    render(<ConfirmDelete itemName="X" action={action} />);
    await user.click(screen.getByRole("button", { name: "Delete X" }));
    await user.click(await screen.findByRole("button", { name: "Delete" }));
    expect(screen.getByRole("button", { name: "Cancel" })).toBeDisabled();
    await user.keyboard("{Escape}");
    await user.click(screen.getByRole("button", { name: "Close" }));
    expect(screen.getByRole("dialog")).toBeInTheDocument();
    finish({ ok: false, errors: { form: ["Already gone"] } });
    expect(await screen.findByText("Already gone")).toBeInTheDocument();
    // Once settled it can be closed again.
    await user.click(screen.getByRole("button", { name: "Cancel" }));
    await vi.waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
  });
});

describe("DataTable", () => {
  const columns = [{ header: "Name", cell: (r: { id: number; name: string }) => r.name }];

  it("renders a captioned table with row actions", () => {
    render(
      <DataTable caption="Things" columns={columns} rows={[{ id: 1, name: "One" }]}
        rowKey={(r) => r.id} actions={(r) => <button>Edit {r.name}</button>} />,
    );
    expect(screen.getByRole("table", { name: "Things" })).toBeInTheDocument();
    expect(screen.getByRole("columnheader", { name: "Actions" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Edit One" })).toBeInTheDocument();
  });

  it("shows the empty message", () => {
    render(<DataTable caption="Things" columns={columns} rows={[]} rowKey={(r) => r.id} empty="No things yet." />);
    expect(screen.getByText("No things yet.")).toBeInTheDocument();
  });
});

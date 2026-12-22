import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

const { contactAction } = vi.hoisted(() => ({ contactAction: vi.fn() }));
vi.mock("@/app/(public)/contact/actions", () => ({ contactAction }));

import { ContactForm } from "@/components/site/ContactForm";

const send = () => userEvent.click(screen.getByRole("button", { name: "Send message" }));

describe("ContactForm", () => {
  beforeEach(() => contactAction.mockReset());

  it("has the anchor id and a honeypot hidden from people and screen readers", () => {
    const { container } = render(<ContactForm />);
    expect(container.querySelector("form#contact-form")).not.toBeNull();
    const trap = container.querySelector<HTMLInputElement>('input[name="company_website"]')!;
    expect(trap).toHaveAttribute("tabindex", "-1");
    expect(trap).toHaveAttribute("autocomplete", "off");
    expect(trap.closest('[aria-hidden="true"]')).not.toBeNull();
    // Excluded from the accessibility tree: name, email, subject, message only.
    expect(screen.getAllByRole("textbox")).toHaveLength(4);
  });

  it("ties each server error to its field, announces it and keeps what was typed", async () => {
    contactAction.mockResolvedValue({ ok: false, errors: { email: ["Enter a valid email address"] } });
    render(<ContactForm />);
    await userEvent.type(screen.getByLabelText("Name"), "Ada");
    await userEvent.type(screen.getByLabelText("Email"), "nope");
    await send();

    const email = screen.getByLabelText("Email");
    await waitFor(() => expect(email).toHaveAttribute("aria-invalid", "true"));
    expect(email).toHaveAccessibleDescription("Enter a valid email address");
    expect(screen.getByText("Enter a valid email address")).toHaveAttribute("aria-live", "polite");
    expect(screen.getByLabelText("Name")).toHaveValue("Ada");
    expect(email).toHaveValue("nope");
  });

  it("announces a form-level message", async () => {
    contactAction.mockResolvedValue({ ok: false, message: "Too many messages. Please try again in a few minutes." });
    render(<ContactForm />);
    await send();
    const message = await screen.findByText("Too many messages. Please try again in a few minutes.");
    expect(message.closest('[aria-live="polite"]')).not.toBeNull();
  });

  it("confirms success and clears the form", async () => {
    contactAction.mockResolvedValue({ ok: true });
    render(<ContactForm />);
    await userEvent.type(screen.getByLabelText("Name"), "Ada");
    await send();
    const done = await screen.findByText("Thank you. Your message has been sent.");
    expect(done.closest('[aria-live="polite"]')).not.toBeNull();
    await waitFor(() => expect(screen.getByLabelText("Name")).toHaveValue(""));
  });
});

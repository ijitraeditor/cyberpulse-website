import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ImageField } from "@/components/admin/ImageField";

beforeEach(() => {
  URL.createObjectURL = vi.fn(() => "blob:preview");
  URL.revokeObjectURL = vi.fn();
});
afterEach(() => vi.restoreAllMocks());

const png = (size = 10) => new File([new Uint8Array(size)], "a.png", { type: "image/png" });
const inputs = () => ({
  file: screen.getByLabelText("Image") as HTMLInputElement,
  alt: screen.getByLabelText(/Alt text/) as HTMLInputElement,
});

describe("ImageField", () => {
  it("renders a labelled file input and an alt text input, required once there is an image", async () => {
    render(<ImageField name="photo" altName="photoAlt" />);
    const { file, alt } = inputs();
    expect(file).toHaveAttribute("type", "file");
    expect(file).toHaveAttribute("name", "photo");
    expect(file).toHaveAttribute("accept", "image/jpeg,image/png,image/webp");
    expect(alt).toHaveAttribute("name", "photoAlt");
    expect(alt).not.toBeRequired();
    expect(screen.queryByRole("img")).toBeNull();
    await userEvent.setup().upload(file, png());
    expect(alt).toBeRequired();
  });

  it("previews the existing image, then the selected file, and restores on form reset", async () => {
    const user = userEvent.setup();
    const { container } = render(
      <form>
        <ImageField name="photo" altName="photoAlt" defaultPath="/uploads/committee/x.png" defaultAlt="Dr. X" />
      </form>,
    );
    expect(screen.getByRole("img", { name: "Dr. X" })).toHaveAttribute("src", "/uploads/committee/x.png");
    await user.upload(inputs().file, png());
    expect(screen.getByRole("img")).toHaveAttribute("src", "blob:preview");
    fireEvent.reset(container.querySelector("form")!);
    expect(screen.getByRole("img")).toHaveAttribute("src", "/uploads/committee/x.png");
    expect(URL.revokeObjectURL).toHaveBeenCalledWith("blob:preview");
  });

  it.each([
    [png(2 * 1024 * 1024 + 1), "Image must be 2 MB or smaller."],
    [new File(["x"], "a.gif", { type: "image/gif" }), "Choose a JPG, PNG, or WebP image."],
  ])("drops a file the server would reject and says why (%#)", async (bad, message) => {
    const user = userEvent.setup({ applyAccept: false });
    render(<ImageField name="photo" altName="photoAlt" />);
    const { file } = inputs();
    await user.upload(file, bad);
    expect(screen.getByText(message)).toBeInTheDocument();
    expect(file.value).toBe("");
    expect(file).toHaveAttribute("aria-invalid", "true");
    expect(screen.queryByRole("img")).toBeNull();
  });
});

import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

const { savePhotoForm, resetPhoto, toast } = vi.hoisted(() => ({
  savePhotoForm: vi.fn(),
  resetPhoto: vi.fn(),
  toast: { success: vi.fn(), error: vi.fn() },
}));
vi.mock("@/app/admin/(protected)/photos/actions", () => ({ savePhotoForm, resetPhoto }));
vi.mock("sonner", () => ({ toast }));

import { PhotoList } from "@/app/admin/(protected)/photos/PhotoForm";
import { DEFAULT_PHOTOS, PHOTO_LABELS, PHOTO_SLOTS, type PhotoSlot } from "@/lib/photos";

type Photos = Record<PhotoSlot, { src: string; alt: string; isPlaceholder: boolean; uploaded: boolean }>;
const photos = (uploaded: PhotoSlot[] = []): Photos =>
  Object.fromEntries(
    PHOTO_SLOTS.map((s) => [
      s,
      uploaded.includes(s)
        ? { src: `/uploads/site/${s}.png`, alt: `Mine ${s}`, isPlaceholder: false, uploaded: true }
        : { ...DEFAULT_PHOTOS[s], isPlaceholder: s === "venue", uploaded: false },
    ]),
  ) as Photos;

beforeEach(() => {
  savePhotoForm.mockReset();
  resetPhoto.mockReset().mockResolvedValue({ ok: true });
});

describe("PhotoList", () => {
  it("shows every slot by its label", () => {
    render(<PhotoList photos={photos()} />);
    for (const s of PHOTO_SLOTS) {
      expect(screen.getByRole("heading", { level: 2, name: PHOTO_LABELS[s] })).toBeInTheDocument();
    }
  });

  it("marks defaults and offers a reset only for uploaded photos", () => {
    render(<PhotoList photos={photos(["about"])} />);
    expect(screen.getAllByText("Default photo")).toHaveLength(PHOTO_SLOTS.length - 1);
    const resets = screen.getAllByRole("button", { name: /Use default photo/ });
    expect(resets).toHaveLength(1);
    expect(resets[0]).toHaveAccessibleName("Use default photo for About page banner");
  });

  it("keeps typed alt text after a failed save", async () => {
    savePhotoForm.mockResolvedValue({ ok: false, errors: { photo: ["Choose a photo to upload."] } });
    const user = userEvent.setup();
    render(<PhotoList photos={photos()} />);
    const alt = screen.getAllByLabelText(/Alt text/)[0];
    await user.type(alt, "Our audience");
    await user.click(screen.getAllByRole("button", { name: /^Save/ })[0]);
    expect(await screen.findByText("Choose a photo to upload.")).toBeInTheDocument();
    expect(alt).toHaveValue("Our audience");
  });
});

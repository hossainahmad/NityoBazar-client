import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { toast } from "sonner";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { ProfileDetailsForm } from "@/features/profile/components/profile-details-form";
import { queryKeys } from "@/lib/query-keys";
import { useAuth } from "@/providers/auth-provider";
import { makeProfile, makeUser } from "../../fixtures/phase5";
import {
  errorEnvelope,
  okEnvelope,
  requestBody,
  stubFetch,
  type FakeResponse,
} from "../../helpers/fetch";
import { createTestQueryClient, renderWithProviders } from "../../helpers/render";

vi.mock("sonner", () => ({
  toast: { success: vi.fn(), error: vi.fn() },
}));

const customer = makeUser();

function UserProbe() {
  const { user } = useAuth();
  return <span data-testid="session-user">{user ? `${user.name}|${user.phone ?? "none"}` : "guest"}</span>;
}

function profileHandler(updated: ReturnType<typeof makeProfile>): (url: string, init: RequestInit & { method: string }) => FakeResponse {
  return (url, init) => {
    if (url === "/api/users/me" && init.method === "PATCH") {
      return okEnvelope({ user: updated });
    }
    return errorEnvelope(404, "NOT_FOUND", `Unexpected ${init.method} ${url}`);
  };
}

beforeEach(() => {
  vi.clearAllMocks();
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("ProfileDetailsForm", () => {
  it("validates name, phone and photo URL before saving", async () => {
    const user = userEvent.setup();
    const fetchMock = stubFetch(() => errorEnvelope(500, "UNEXPECTED", "Should not be called"));
    renderWithProviders(<ProfileDetailsForm profile={makeProfile()} />, { user: customer });

    await user.clear(screen.getByLabelText("Full name"));
    await user.type(screen.getByLabelText(/Phone number/), "abc");
    await user.type(screen.getByLabelText(/Photo URL/), "ftp://example.com/avatar.jpg");
    await user.click(screen.getByRole("button", { name: "Save changes" }));

    expect(await screen.findByText("Name must be at least 2 characters.")).toBeInTheDocument();
    expect(screen.getByText("Enter a valid phone number.")).toBeInTheDocument();
    expect(screen.getByText("Enter a valid http(s) photo URL.")).toBeInTheDocument();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("saves trimmed profile details, sending null for blank phone and photo URL", async () => {
    const user = userEvent.setup();
    const updated = makeProfile({
      name: "Ayesha Updated",
      phone: null,
      photoUrl: null,
      updatedAt: "2026-12-28T10:00:00.000Z",
    });
    const fetchMock = stubFetch(profileHandler(updated));
    const queryClient = createTestQueryClient();
    queryClient.setDefaultOptions({
      queries: { retry: false, gcTime: Infinity, staleTime: 0 },
      mutations: { retry: false },
    });
    renderWithProviders(
      <>
        <ProfileDetailsForm
          profile={makeProfile({
            phone: "+8801711000000",
            photoUrl: "https://example.com/old.jpg",
          })}
        />
        <UserProbe />
      </>,
      { user: customer, queryClient },
    );

    const nameInput = screen.getByLabelText("Full name");
    await user.clear(nameInput);
    await user.type(nameInput, "Ayesha Updated");
    await user.clear(screen.getByLabelText(/Phone number/));
    await user.clear(screen.getByLabelText(/Photo URL/));
    await user.click(screen.getByRole("button", { name: "Save changes" }));

    await waitFor(() => {
      expect(toast.success).toHaveBeenCalledWith("Profile updated.");
    });
    const init = fetchMock.mock.calls[0]?.[1] as RequestInit;
    expect(init.method).toBe("PATCH");
    expect(requestBody(init)).toEqual({
      name: "Ayesha Updated",
      phone: null,
      photoUrl: null,
    });
    expect(screen.getByRole("status")).toHaveTextContent("Profile updated.");
    expect(queryClient.getQueryData(queryKeys.profile)).toEqual(updated);
    await waitFor(() => {
      expect(screen.getByTestId("session-user")).toHaveTextContent("Ayesha Updated|none");
    });
    expect(screen.getByLabelText("Full name")).toHaveValue("Ayesha Updated");
  });

  it("trims populated phone and photo URL values", async () => {
    const user = userEvent.setup();
    const updated = makeProfile({
      name: "Ayesha Rahman",
      phone: "+8801711000000",
      photoUrl: "https://example.com/new.jpg",
    });
    const fetchMock = stubFetch(profileHandler(updated));
    renderWithProviders(
      <ProfileDetailsForm profile={makeProfile({ phone: null, photoUrl: null })} />,
      { user: customer },
    );

    await user.type(screen.getByLabelText(/Phone number/), "  +8801711000000 ");
    await user.type(screen.getByLabelText(/Photo URL/), " https://example.com/new.jpg ");
    await user.click(screen.getByRole("button", { name: "Save changes" }));

    await waitFor(() => {
      expect(toast.success).toHaveBeenCalledWith("Profile updated.");
    });
    const init = fetchMock.mock.calls[0]?.[1] as RequestInit;
    expect(requestBody(init)).toEqual({
      name: "Ayesha Rahman",
      phone: "+8801711000000",
      photoUrl: "https://example.com/new.jpg",
    });
  });

  it("shows server errors without marking the form as saved", async () => {
    const user = userEvent.setup();
    stubFetch(() => errorEnvelope(400, "VALIDATION_ERROR", "Phone number is invalid."));
    renderWithProviders(<ProfileDetailsForm profile={makeProfile()} />, { user: customer });

    await user.click(screen.getByRole("button", { name: "Save changes" }));

    expect(await screen.findByRole("alert")).toHaveTextContent("Phone number is invalid.");
    expect(toast.success).not.toHaveBeenCalled();
    expect(screen.queryByText("Profile updated.")).not.toBeInTheDocument();
  });

  it("rejects a non-image file without uploading", async () => {
    const user = userEvent.setup({ applyAccept: false });
    const fetchMock = stubFetch(() => errorEnvelope(500, "UNEXPECTED", "Should not be called"));
    renderWithProviders(<ProfileDetailsForm profile={makeProfile()} />, { user: customer });

    await user.upload(
      screen.getByLabelText("Upload profile photo"),
      new File(["hello"], "note.txt", { type: "text/plain" }),
    );

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Choose an image file (JPG, PNG or WebP).",
    );
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("rejects an image larger than 5 MB without uploading", async () => {
    const user = userEvent.setup();
    const fetchMock = stubFetch(() => errorEnvelope(500, "UNEXPECTED", "Should not be called"));
    renderWithProviders(<ProfileDetailsForm profile={makeProfile()} />, { user: customer });

    const bigFile = new File(["x"], "big.jpg", { type: "image/jpeg" });
    Object.defineProperty(bigFile, "size", { value: 5 * 1024 * 1024 + 1 });
    await user.upload(screen.getByLabelText("Upload profile photo"), bigFile);

    expect(await screen.findByRole("alert")).toHaveTextContent("Photo must be 5 MB or smaller.");
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("uploads an avatar as multipart FormData and fills the photo URL", async () => {
    const user = userEvent.setup();
    const uploadedUrl = "https://res.cloudinary.com/demo/image/upload/avatars/avatar-1.png";
    const fetchMock = stubFetch((url, init) => {
      if (url === "/api/uploads/image" && init.method === "POST") {
        return okEnvelope({ image: { url: uploadedUrl, publicId: "avatars/avatar-1" } });
      }
      return errorEnvelope(404, "NOT_FOUND", "Unexpected request");
    });
    renderWithProviders(<ProfileDetailsForm profile={makeProfile({ photoUrl: null })} />, {
      user: customer,
    });

    await user.upload(
      screen.getByLabelText("Upload profile photo"),
      new File(["png-bytes"], "avatar.png", { type: "image/png" }),
    );

    await waitFor(() => {
      expect(toast.success).toHaveBeenCalledWith("Photo uploaded. Save changes to apply it.");
    });
    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe("/api/uploads/image");
    expect(init.method).toBe("POST");
    expect(init.credentials).toBe("include");
    const body = init.body as FormData;
    expect(body).toBeInstanceOf(FormData);
    expect(body.get("folder")).toBe("avatars");
    const sentFile = body.get("image");
    expect(sentFile).toBeInstanceOf(File);
    expect((sentFile as File).name).toBe("avatar.png");
    expect(screen.getByLabelText(/Photo URL/)).toHaveValue(uploadedUrl);
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  it("warns when image uploads are not configured", async () => {
    const user = userEvent.setup();
    stubFetch(() => errorEnvelope(503, "UPLOAD_NOT_CONFIGURED", "Cloudinary is not configured."));
    renderWithProviders(<ProfileDetailsForm profile={makeProfile({ photoUrl: null })} />, {
      user: customer,
    });

    await user.upload(
      screen.getByLabelText("Upload profile photo"),
      new File(["png-bytes"], "avatar.png", { type: "image/png" }),
    );

    const warning = await screen.findByRole("status");
    expect(warning).toHaveTextContent(
      "Image uploads aren't configured on this server yet. Paste a photo URL instead.",
    );
    expect(screen.getByLabelText(/Photo URL/)).toHaveValue("");
    expect(toast.success).not.toHaveBeenCalled();
  });
});

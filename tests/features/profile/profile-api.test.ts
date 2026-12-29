import { afterEach, describe, expect, it, vi } from "vitest";

import {
  changePasswordRequest,
  fetchProfile,
  updateAddressesRequest,
  updateProfileRequest,
} from "@/features/profile/profile-api";
import { makeAddress, makeProfile } from "../../fixtures/phase5";
import { errorEnvelope, okEnvelope, requestBody, stubFetch } from "../../helpers/fetch";

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("fetchProfile", () => {
  it("GETs /api/users/me and unwraps the user profile", async () => {
    const profile = makeProfile({ addresses: [makeAddress()] });
    const fetchMock = stubFetch((url, init) => {
      if (url === "/api/users/me" && init.method === "GET") {
        return okEnvelope({ user: profile });
      }
      return errorEnvelope(404, "NOT_FOUND", "Unexpected request");
    });

    await expect(fetchProfile()).resolves.toEqual(profile);
    expect(fetchMock).toHaveBeenCalledWith(
      "/api/users/me",
      expect.objectContaining({ method: "GET", credentials: "include" }),
    );
  });

  it("throws INVALID_API_RESPONSE when the user payload is missing", async () => {
    stubFetch(() => okEnvelope({}));

    await expect(fetchProfile()).rejects.toMatchObject({
      status: 502,
      code: "INVALID_API_RESPONSE",
      message: "The profile service returned an unexpected response.",
    });
  });

  it("propagates server errors", async () => {
    stubFetch(() => errorEnvelope(401, "UNAUTHENTICATED", "Login required."));

    await expect(fetchProfile()).rejects.toMatchObject({
      status: 401,
      code: "UNAUTHENTICATED",
    });
  });
});

describe("updateProfileRequest", () => {
  it("PATCHes /api/users/me with the input and returns the updated profile", async () => {
    const updated = makeProfile({ name: "Ayesha Updated", phone: null, photoUrl: null });
    const fetchMock = stubFetch((url, init) => {
      if (url === "/api/users/me" && init.method === "PATCH") {
        return okEnvelope({ user: updated });
      }
      return errorEnvelope(404, "NOT_FOUND", "Unexpected request");
    });

    await expect(
      updateProfileRequest({ name: "Ayesha Updated", phone: null, photoUrl: null }),
    ).resolves.toEqual(updated);
    const init = fetchMock.mock.calls[0]?.[1] as RequestInit;
    expect(init.method).toBe("PATCH");
    expect(requestBody(init)).toEqual({ name: "Ayesha Updated", phone: null, photoUrl: null });
  });

  it("throws INVALID_API_RESPONSE when the updated user is missing", async () => {
    stubFetch(() => okEnvelope({}));

    await expect(updateProfileRequest({ name: "Ayesha" })).rejects.toMatchObject({
      status: 502,
      code: "INVALID_API_RESPONSE",
    });
  });

  it("propagates validation errors", async () => {
    stubFetch(() => errorEnvelope(400, "VALIDATION_ERROR", "Phone number is invalid."));

    await expect(updateProfileRequest({ phone: "abc" })).rejects.toMatchObject({
      status: 400,
      code: "VALIDATION_ERROR",
    });
  });
});

describe("changePasswordRequest", () => {
  it("PATCHes /api/users/me/password with the current and new password", async () => {
    const fetchMock = stubFetch((url, init) => {
      if (url === "/api/users/me/password" && init.method === "PATCH") {
        return okEnvelope({ passwordChanged: true });
      }
      return errorEnvelope(404, "NOT_FOUND", "Unexpected request");
    });

    await expect(
      changePasswordRequest({ currentPassword: "OldPass1", newPassword: "NewPass1" }),
    ).resolves.toBeUndefined();
    const init = fetchMock.mock.calls[0]?.[1] as RequestInit;
    expect(requestBody(init)).toEqual({ currentPassword: "OldPass1", newPassword: "NewPass1" });
  });

  it("propagates PASSWORD_NOT_SET and validation failures", async () => {
    stubFetch(() => errorEnvelope(400, "PASSWORD_NOT_SET", "No password set."));
    await expect(
      changePasswordRequest({ currentPassword: "OldPass1", newPassword: "NewPass1" }),
    ).rejects.toMatchObject({ status: 400, code: "PASSWORD_NOT_SET" });

    stubFetch(() => errorEnvelope(400, "INVALID_CURRENT_PASSWORD", "Wrong password."));
    await expect(
      changePasswordRequest({ currentPassword: "BadPass1", newPassword: "NewPass1" }),
    ).rejects.toMatchObject({ status: 400, code: "INVALID_CURRENT_PASSWORD" });
  });
});

describe("updateAddressesRequest", () => {
  it("PATCHes /api/users/me/addresses with { addresses } and returns the profile", async () => {
    const address = {
      label: "Office",
      recipient: "Rafiq Hasan",
      phone: "+8801811000000",
      address: "Plot 7, Gulshan Avenue",
      city: "Dhaka",
      isDefault: true,
    };
    const updated = makeProfile({
      addresses: [makeAddress({ ...address, id: "addr-9", area: null, postcode: null })],
    });
    const fetchMock = stubFetch((url, init) => {
      if (url === "/api/users/me/addresses" && init.method === "PATCH") {
        return okEnvelope({ user: updated });
      }
      return errorEnvelope(404, "NOT_FOUND", "Unexpected request");
    });

    await expect(updateAddressesRequest([address])).resolves.toEqual(updated);
    const init = fetchMock.mock.calls[0]?.[1] as RequestInit;
    expect(init.method).toBe("PATCH");
    expect(requestBody(init)).toEqual({ addresses: [address] });
  });

  it("throws INVALID_API_RESPONSE when the user payload is missing", async () => {
    stubFetch(() => okEnvelope({}));

    await expect(updateAddressesRequest([])).rejects.toMatchObject({
      status: 502,
      code: "INVALID_API_RESPONSE",
    });
  });

  it("propagates server errors", async () => {
    stubFetch(() => errorEnvelope(400, "VALIDATION_ERROR", "Too many addresses."));

    await expect(updateAddressesRequest([])).rejects.toMatchObject({
      status: 400,
      code: "VALIDATION_ERROR",
      message: "Too many addresses.",
    });
  });
});

import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { toast } from "sonner";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { AddressesSection } from "@/features/profile/components/addresses-section";
import type { UserProfile } from "@/types/profile";
import { makeAddress, makeProfile, makeUser } from "../../fixtures/phase5";
import {
  errorEnvelope,
  okEnvelope,
  requestBody,
  stubFetch,
  type FakeResponse,
} from "../../helpers/fetch";
import { renderWithProviders } from "../../helpers/render";

vi.mock("sonner", () => ({
  toast: { success: vi.fn(), error: vi.fn() },
}));

const customer = makeUser();

const homeAddress = makeAddress();
const officeAddress = makeAddress({
  id: "addr-2",
  label: "Office",
  recipient: "Rafiq Hasan",
  phone: "+8801811000000",
  address: "Plot 7, Gulshan Avenue",
  area: "Gulshan",
  city: "Dhaka",
  postcode: "1212",
  isDefault: false,
});

const homeInput = {
  label: "Home",
  recipient: "Ayesha Rahman",
  phone: "+8801711000000",
  address: "House 12, Road 5, Dhanmondi",
  area: "Dhanmondi",
  city: "Dhaka",
  postcode: "1205",
  isDefault: true,
};

const officeInput = {
  label: "Office",
  recipient: "Rafiq Hasan",
  phone: "+8801811000000",
  address: "Plot 7, Gulshan Avenue",
  area: "Gulshan",
  city: "Dhaka",
  postcode: "1212",
  isDefault: false,
};

function addressesHandler(updated: UserProfile) {
  return (url: string, init: RequestInit & { method: string }): FakeResponse => {
    if (url === "/api/users/me/addresses" && init.method === "PATCH") {
      return okEnvelope({ user: updated });
    }
    return errorEnvelope(404, "NOT_FOUND", `Unexpected ${init.method} ${url}`);
  };
}

function addressForm(): HTMLElement {
  const heading = screen.getByRole("heading", {
    name: /Add a delivery address|Edit delivery address/,
  });
  const form = heading.parentElement?.querySelector("form");
  if (!form) throw new Error("Address form not found");
  return form;
}

beforeEach(() => {
  vi.clearAllMocks();
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("AddressesSection", () => {
  it("shows the empty state with an add-first button and prefilled defaults", async () => {
    const user = userEvent.setup();
    const profile = makeProfile({ addresses: [] });
    renderWithProviders(<AddressesSection profile={profile} />, { user: customer });

    expect(screen.getByRole("heading", { name: "Delivery addresses" })).toBeInTheDocument();
    expect(screen.getByText("0 of 5")).toBeInTheDocument();
    expect(screen.getByText("No saved addresses yet.")).toBeInTheDocument();

    const addFirst = screen.getByRole("button", { name: "Add your first address" });
    expect(
      within(addFirst).getByText("Add your first address"),
    ).toBeInTheDocument();

    await user.click(addFirst);

    expect(
      screen.getByRole("heading", { name: "Add a delivery address" }),
    ).toBeInTheDocument();
    expect(screen.getByLabelText("Label")).toHaveValue("Home");
    expect(screen.getByLabelText("Recipient name")).toHaveValue("Ayesha Rahman");
    expect(screen.getByLabelText("Phone number")).toHaveValue("+8801711000000");
    expect(screen.getByLabelText("City")).toHaveValue("Dhaka");
    expect(screen.getByLabelText(/Area/)).toHaveValue("");
    expect(screen.getByLabelText(/Postcode/)).toHaveValue("");
    expect(screen.getByLabelText(/Set as default address/)).toBeChecked();
    expect(screen.queryByText("No saved addresses yet.")).not.toBeInTheDocument();
  });

  it("validates the address form before saving", async () => {
    const user = userEvent.setup();
    const fetchMock = stubFetch(() => errorEnvelope(500, "UNEXPECTED", "Should not be called"));
    renderWithProviders(<AddressesSection profile={makeProfile({ addresses: [] })} />, {
      user: customer,
    });

    await user.click(screen.getByRole("button", { name: "Add your first address" }));
    const form = addressForm();
    await user.clear(within(form).getByLabelText("Recipient name"));
    await user.clear(within(form).getByLabelText("City"));
    await user.click(within(form).getByRole("button", { name: "Add address" }));

    expect(
      await within(form).findByText("Recipient name must be at least 2 characters."),
    ).toBeInTheDocument();
    expect(within(form).getByText("Address must be at least 5 characters.")).toBeInTheDocument();
    expect(within(form).getByText("City is required.")).toBeInTheDocument();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("adds the first address with server payload and success toast", async () => {
    const user = userEvent.setup();
    const updated = makeProfile({
      addresses: [
        makeAddress({
          address: "House 9, Road 2, Banani",
          area: null,
          postcode: null,
          isDefault: true,
        }),
      ],
    });
    const fetchMock = stubFetch(addressesHandler(updated));
    renderWithProviders(<AddressesSection profile={makeProfile({ addresses: [] })} />, {
      user: customer,
    });

    await user.click(screen.getByRole("button", { name: "Add your first address" }));
    const form = addressForm();
    await user.type(within(form).getByLabelText("Full address"), "House 9, Road 2, Banani");
    await user.click(within(form).getByRole("button", { name: "Add address" }));

    await waitFor(() => {
      expect(toast.success).toHaveBeenCalledWith("Delivery address added.");
    });
    const init = fetchMock.mock.calls[0]?.[1] as RequestInit;
    expect(requestBody(init)).toEqual({
      addresses: [
        {
          label: "Home",
          recipient: "Ayesha Rahman",
          phone: "+8801711000000",
          address: "House 9, Road 2, Banani",
          city: "Dhaka",
          isDefault: true,
        },
      ],
    });
    await waitFor(() => {
      expect(
        screen.queryByRole("heading", { name: "Add a delivery address" }),
      ).not.toBeInTheDocument();
    });
    expect(screen.getByRole("button", { name: "Add address" })).toBeEnabled();
  });

  it("adds a new address with trimmed optional fields", async () => {
    const user = userEvent.setup();
    const profile = makeProfile({ addresses: [homeAddress] });
    const created = makeAddress({
      id: "addr-3",
      label: "Office",
      recipient: "Rafiq Hasan",
      phone: "+880 1811-000000",
      address: "Plot 7, Gulshan Avenue",
      area: "Gulshan",
      city: "Dhaka",
      postcode: "1212",
      isDefault: false,
    });
    const fetchMock = stubFetch(
      addressesHandler(makeProfile({ addresses: [homeAddress, created] })),
    );
    renderWithProviders(<AddressesSection profile={profile} />, { user: customer });

    expect(screen.getByText("1 of 5")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Add address" }));
    const form = addressForm();
    expect(within(form).getByLabelText(/Set as default address/)).not.toBeChecked();

    const labelInput = within(form).getByLabelText("Label");
    await user.clear(labelInput);
    await user.type(labelInput, "  Office  ");
    const recipientInput = within(form).getByLabelText("Recipient name");
    await user.clear(recipientInput);
    await user.type(recipientInput, "  Rafiq Hasan  ");
    const phoneInput = within(form).getByLabelText("Phone number");
    await user.clear(phoneInput);
    await user.type(phoneInput, "  +880 1811-000000  ");
    const addressInput = within(form).getByLabelText("Full address");
    await user.type(addressInput, "  Plot 7, Gulshan Avenue  ");
    await user.type(within(form).getByLabelText(/Area/), "  Gulshan  ");
    await user.type(within(form).getByLabelText(/Postcode/), "  1212  ");
    await user.click(within(form).getByRole("button", { name: "Add address" }));

    await waitFor(() => {
      expect(toast.success).toHaveBeenCalledWith("Delivery address added.");
    });
    const init = fetchMock.mock.calls[0]?.[1] as RequestInit;
    expect(requestBody(init)).toEqual({
      addresses: [
        homeInput,
        {
          label: "Office",
          recipient: "Rafiq Hasan",
          phone: "+880 1811-000000",
          address: "Plot 7, Gulshan Avenue",
          area: "Gulshan",
          city: "Dhaka",
          postcode: "1212",
          isDefault: false,
        },
      ],
    });
  });

  it("adding a new default clears the previous default", async () => {
    const user = userEvent.setup();
    const profile = makeProfile({ addresses: [homeAddress] });
    const fetchMock = stubFetch(
      addressesHandler(
        makeProfile({
          addresses: [{ ...homeAddress, isDefault: false }, { ...officeAddress, isDefault: true }],
        }),
      ),
    );
    renderWithProviders(<AddressesSection profile={profile} />, { user: customer });

    await user.click(screen.getByRole("button", { name: "Add address" }));
    const form = addressForm();
    const labelInput = within(form).getByLabelText("Label");
    await user.clear(labelInput);
    await user.type(labelInput, "Office");
    const recipientInput = within(form).getByLabelText("Recipient name");
    await user.clear(recipientInput);
    await user.type(recipientInput, "Rafiq Hasan");
    const phoneInput = within(form).getByLabelText("Phone number");
    await user.clear(phoneInput);
    await user.type(phoneInput, "+8801811000000");
    await user.type(within(form).getByLabelText("Full address"), "Plot 7, Gulshan Avenue");
    await user.type(within(form).getByLabelText(/Area/), "Gulshan");
    await user.type(within(form).getByLabelText(/Postcode/), "1212");
    await user.click(within(form).getByLabelText(/Set as default address/));
    await user.click(within(form).getByRole("button", { name: "Add address" }));

    await waitFor(() => {
      expect(toast.success).toHaveBeenCalledWith("Delivery address added.");
    });
    const init = fetchMock.mock.calls[0]?.[1] as RequestInit;
    expect(requestBody(init)).toEqual({
      addresses: [
        { ...homeInput, isDefault: false },
        { ...officeInput, isDefault: true },
      ],
    });
  });

  it("shows the limit state for five addresses and blocks opening the form", async () => {
    const user = userEvent.setup();
    const addresses = Array.from({ length: 5 }, (_, index) =>
      makeAddress({
        id: `addr-${index + 1}`,
        label: `Address ${index + 1}`,
        isDefault: index === 0,
      }),
    );
    const fetchMock = stubFetch(() => errorEnvelope(500, "UNEXPECTED", "Should not be called"));
    renderWithProviders(<AddressesSection profile={makeProfile({ addresses })} />, {
      user: customer,
    });

    expect(screen.getByText("5 of 5")).toBeInTheDocument();
    expect(
      screen.getByText("You've saved the maximum of 5 addresses. Remove one to add another."),
    ).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Add address" }));

    expect(screen.getByRole("alert")).toHaveTextContent(
      "You can save at most 5 delivery addresses.",
    );
    expect(
      screen.queryByRole("heading", { name: "Add a delivery address" }),
    ).not.toBeInTheDocument();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("edits an existing address with prefilled values and sends the whole list", async () => {
    const user = userEvent.setup();
    const profile = makeProfile({ addresses: [homeAddress, officeAddress] });
    const updated = makeProfile({
      addresses: [
        homeAddress,
        {
          ...officeAddress,
          recipient: "Rafiq Hasan Updated",
          address: "House 4, Road 11, Banani",
          area: null,
          postcode: null,
          city: "Chattogram",
        },
      ],
    });
    const fetchMock = stubFetch(addressesHandler(updated));
    renderWithProviders(<AddressesSection profile={profile} />, { user: customer });

    await user.click(screen.getByRole("button", { name: "Edit Office address" }));

    expect(screen.getByRole("heading", { name: "Edit delivery address" })).toBeInTheDocument();
    const form = addressForm();
    expect(within(form).getByLabelText("Label")).toHaveValue("Office");
    expect(within(form).getByLabelText("Recipient name")).toHaveValue("Rafiq Hasan");
    expect(within(form).getByLabelText("Phone number")).toHaveValue("+8801811000000");
    expect(within(form).getByLabelText("City")).toHaveValue("Dhaka");
    expect(within(form).getByLabelText("Full address")).toHaveValue("Plot 7, Gulshan Avenue");
    expect(within(form).getByLabelText(/Area/)).toHaveValue("Gulshan");
    expect(within(form).getByLabelText(/Postcode/)).toHaveValue("1212");
    expect(within(form).getByLabelText(/Set as default address/)).not.toBeChecked();

    const recipientInput = within(form).getByLabelText("Recipient name");
    await user.clear(recipientInput);
    await user.type(recipientInput, "Rafiq Hasan Updated");
    const addressInput = within(form).getByLabelText("Full address");
    await user.clear(addressInput);
    await user.type(addressInput, "House 4, Road 11, Banani");
    const cityInput = within(form).getByLabelText("City");
    await user.clear(cityInput);
    await user.type(cityInput, "Chattogram");
    await user.clear(within(form).getByLabelText(/Area/));
    await user.clear(within(form).getByLabelText(/Postcode/));
    await user.click(within(form).getByRole("button", { name: "Save address" }));

    await waitFor(() => {
      expect(toast.success).toHaveBeenCalledWith("Delivery address updated.");
    });
    const init = fetchMock.mock.calls[0]?.[1] as RequestInit;
    expect(requestBody(init)).toEqual({
      addresses: [
        homeInput,
        {
          label: "Office",
          recipient: "Rafiq Hasan Updated",
          phone: "+8801811000000",
          address: "House 4, Road 11, Banani",
          city: "Chattogram",
          isDefault: false,
        },
      ],
    });
    await waitFor(() => {
      expect(
        screen.queryByRole("heading", { name: "Edit delivery address" }),
      ).not.toBeInTheDocument();
    });
  });

  it("removes an address after two-step confirmation and promotes the first remaining address", async () => {
    const user = userEvent.setup();
    const profile = makeProfile({
      addresses: [{ ...homeAddress, isDefault: false }, { ...officeAddress, isDefault: true }],
    });
    const updated = makeProfile({
      addresses: [{ ...homeAddress, isDefault: true }],
    });
    const fetchMock = stubFetch(addressesHandler(updated));
    renderWithProviders(<AddressesSection profile={profile} />, { user: customer });

    await user.click(screen.getByRole("button", { name: "Remove Office address" }));
    expect(screen.getByText("Remove the Office address?")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Keep address" }));
    expect(screen.queryByText("Remove the Office address?")).not.toBeInTheDocument();
    expect(fetchMock).not.toHaveBeenCalled();

    await user.click(screen.getByRole("button", { name: "Remove Office address" }));
    await user.click(screen.getByRole("button", { name: "Yes, remove address" }));

    await waitFor(() => {
      expect(toast.success).toHaveBeenCalledWith("Delivery address removed.");
    });
    const init = fetchMock.mock.calls[0]?.[1] as RequestInit;
    expect(requestBody(init)).toEqual({
      addresses: [{ ...homeInput, isDefault: true }],
    });
    await waitFor(() => {
      expect(screen.queryByText("Remove the Office address?")).not.toBeInTheDocument();
    });
  });

  it("sets another address as default", async () => {
    const user = userEvent.setup();
    const profile = makeProfile({ addresses: [homeAddress, officeAddress] });
    const updated = makeProfile({
      addresses: [
        { ...homeAddress, isDefault: false },
        { ...officeAddress, isDefault: true },
      ],
    });
    const fetchMock = stubFetch(addressesHandler(updated));
    renderWithProviders(<AddressesSection profile={profile} />, { user: customer });

    const officeRow = screen.getByText("Office").closest("li") as HTMLElement;
    await user.click(within(officeRow).getByRole("button", { name: "Set as default" }));

    await waitFor(() => {
      expect(toast.success).toHaveBeenCalledWith("Default address updated.");
    });
    const init = fetchMock.mock.calls[0]?.[1] as RequestInit;
    expect(requestBody(init)).toEqual({
      addresses: [
        { ...homeInput, isDefault: false },
        { ...officeInput, isDefault: true },
      ],
    });
  });

  it("shows a server error and keeps the editor open when saving fails", async () => {
    const user = userEvent.setup();
    stubFetch(() => errorEnvelope(400, "VALIDATION_ERROR", "Address could not be saved."));
    renderWithProviders(<AddressesSection profile={makeProfile({ addresses: [homeAddress] })} />, {
      user: customer,
    });

    await user.click(screen.getByRole("button", { name: "Add address" }));
    const form = addressForm();
    await user.type(within(form).getByLabelText("Full address"), "House 9, Road 2, Banani");
    await user.click(within(form).getByRole("button", { name: "Add address" }));

    expect(await screen.findByRole("alert")).toHaveTextContent("Address could not be saved.");
    expect(screen.getByRole("heading", { name: "Add a delivery address" })).toBeInTheDocument();
    expect(toast.success).not.toHaveBeenCalled();
  });
});

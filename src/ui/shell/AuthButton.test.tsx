/** Tests for the header sign-in button: account labels, closing the dialog, and blocked storage. */
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { User } from "firebase/auth";
import { beforeEach, describe, expect, it, vi } from "vitest";
import * as auth from "@/store/auth";
import { AuthButton } from "./AuthButton";

vi.mock("@/store/firebase", () => ({ firebaseEnabled: true, getFirebase: vi.fn() }));

/** A signed-in user with only the fields the button reads. */
function fakeUser(fields: Pick<User, "email" | "displayName">): User {
  return Object.assign(Object.create(null), fields);
}

/** Makes watchAuth report `user` as signed in. */
function signedInAs(user: User | null) {
  return vi.spyOn(auth, "watchAuth").mockImplementation(async (onUser) => {
    onUser(user);
    return () => {};
  });
}

beforeEach(() => {
  vi.restoreAllMocks();
  localStorage.clear();
});

describe("AuthButton", () => {
  it("closes the sign-in dialog from its close button", async () => {
    vi.spyOn(auth, "watchAuth").mockResolvedValue(() => {});
    render(<AuthButton />);
    await userEvent.click(screen.getByRole("button", { name: "Sign in" }));
    expect(screen.getByRole("dialog")).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Close" }));
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(screen.getByRole("button", { name: "Sign in" })).toBeInTheDocument();
  });

  it("names a Google account by its display name when it has no email", async () => {
    signedInAs(fakeUser({ email: null, displayName: "asha" }));
    render(<AuthButton />);
    await userEvent.click(screen.getByRole("button", { name: "Sign in" }));
    expect(await screen.findByText("Signed in as asha")).toBeInTheDocument();
    expect(screen.getByText("A")).toBeInTheDocument();
  });

  it("shows a placeholder avatar for an account with no name at all", async () => {
    signedInAs(fakeUser({ email: null, displayName: null }));
    render(<AuthButton />);
    await userEvent.click(screen.getByRole("button", { name: "Sign in" }));
    expect(await screen.findByRole("button", { name: "Sign out" })).toBeInTheDocument();
    expect(screen.getByText("?")).toBeInTheDocument();
  });

  it("still signs in when storage is blocked, without restoring a session", async () => {
    const getItem = Storage.prototype.getItem;
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(function (this: Storage, key) {
      if (key === "saans.signedIn") throw new Error("blocked");
      return getItem.call(this, key);
    });
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("blocked");
    });
    const watch = signedInAs(fakeUser({ email: "asha@example.com", displayName: null }));
    render(<AuthButton />);
    expect(watch).not.toHaveBeenCalled();
    await userEvent.click(screen.getByRole("button", { name: "Sign in" }));
    await waitFor(() =>
      expect(screen.getByText("Signed in as asha@example.com")).toBeInTheDocument(),
    );
  });
});

"use client";
import { useState, type FormEvent } from "react";
import { FirebaseError } from "firebase/app";
import {
  EmailAuthProvider,
  reauthenticateWithCredential,
  updatePassword,
  type User,
} from "firebase/auth";

function passwordError(cause: unknown) {
  if (cause instanceof FirebaseError) {
    switch (cause.code) {
      case "auth/invalid-credential":
      case "auth/wrong-password":
      case "auth/invalid-login-credentials":
        return "The current password is incorrect.";
      case "auth/weak-password":
      case "auth/password-does-not-meet-requirements":
        return "The new password does not meet the Firebase password policy.";
      case "auth/too-many-requests":
        return "Too many attempts. Wait a moment before trying again.";
      case "auth/requires-recent-login":
      case "auth/user-token-expired":
        return "Sign in again before changing your password.";
    }
  }
  return "Password change failed. Check your connection and try again.";
}

export function AdminPasswordForm({ user }: { user: User }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const email = user.email;
  const passwordEnabled = user.providerData.some(
    (provider) => provider.providerId === EmailAuthProvider.PROVIDER_ID,
  );
  if (!email || !passwordEnabled)
    return (
      <p>This account does not have an email and password sign-in method.</p>
    );

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy || !email) return;
    setError("");
    setNotice("");
    const form = event.currentTarget;
    const fields = new FormData(form);
    const current = String(fields.get("currentPassword") ?? "");
    const next = String(fields.get("newPassword") ?? "");
    const confirm = String(fields.get("confirmPassword") ?? "");

    if (next.length < 8 || next.length > 128)
      return setError("Enter a new password with 8 to 128 characters.");
    if (next !== confirm) return setError("The new passwords do not match.");
    if (next === current) return setError("Choose a different password.");
    setBusy(true);
    try {
      await reauthenticateWithCredential(
        user,
        EmailAuthProvider.credential(email, current),
      );
      await updatePassword(user, next);
      form.reset();
      setNotice(
        "Password updated. Use your new password the next time you sign in.",
      );
    } catch (cause) {
      setError(passwordError(cause));
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="admin-fieldset admin-section" method="post" onSubmit={submit}>
      <h2>Change password</h2>
      <p>
        Signed in as <strong>{email}</strong>. Enter your current password to
        verify your account.
      </p>
      <label htmlFor="security-current-password">Current password</label>
      <input
        id="security-current-password"
        name="currentPassword"
        type="password"
        autoComplete="current-password"
        required
        disabled={busy}
      />
      <label htmlFor="security-new-password">New password</label>
      <input
        id="security-new-password"
        name="newPassword"
        type="password"
        autoComplete="new-password"
        required
        minLength={8}
        maxLength={128}
        disabled={busy}
      />
      <label htmlFor="security-confirm-password">Confirm new password</label>
      <input
        id="security-confirm-password"
        name="confirmPassword"
        type="password"
        autoComplete="new-password"
        required
        minLength={8}
        maxLength={128}
        disabled={busy}
      />
      {error && (
        <p className="form-error" role="alert">
          {error}
        </p>
      )}
      {notice && (
        <p className="admin-notice" role="status">
          {notice}
        </p>
      )}
      <button className="button" disabled={busy}>
        {busy ? "Updating password…" : "Update password"}
      </button>
    </form>
  );
}

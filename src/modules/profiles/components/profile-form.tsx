"use client";

import { useState, useTransition } from "react";

import { updateCurrentProfile } from "../actions";
import { idleProfileState, type ProfileActionState } from "../errors";

export function ProfileForm({
  initialDisplayName,
  email,
}: {
  initialDisplayName: string | null;
  email?: string;
}) {
  const [state, setState] = useState<ProfileActionState>(idleProfileState);
  const [pending, startTransition] = useTransition();

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    const displayName = formData.get("displayName");

    startTransition(async () => {
      setState(await updateCurrentProfile({ displayName }));
    });
  }

  return (
    <form className="space-y-5" onSubmit={handleSubmit} noValidate>
      {email ? (
        <p className="text-sm text-slate-600">
          Signed in as <span className="font-medium">{email}</span>
        </p>
      ) : null}
      <div className="space-y-1">
        <label className="font-medium" htmlFor="profile-display-name">
          Display name
        </label>
        <p className="text-sm text-slate-600" id="display-name-help">
          How Elumi360 can address you in the app.
        </p>
        {state.fieldErrors?.displayName?.[0] ? (
          <p className="text-sm text-red-700" role="alert">
            {state.fieldErrors.displayName[0]}
          </p>
        ) : null}
        <input
          aria-describedby="display-name-help"
          className="w-full rounded-md border px-3 py-2"
          defaultValue={initialDisplayName ?? ""}
          id="profile-display-name"
          maxLength={80}
          name="displayName"
          type="text"
        />
      </div>
      {state.message ? (
        <p
          className="text-sm text-slate-700"
          role={state.status === "error" ? "alert" : "status"}
        >
          {state.message}
        </p>
      ) : null}
      <button
        className="rounded-md bg-sky-700 px-4 py-2 font-semibold text-white disabled:cursor-not-allowed disabled:opacity-60"
        disabled={pending}
        type="submit"
      >
        {pending ? "Saving…" : "Save profile"}
      </button>
    </form>
  );
}

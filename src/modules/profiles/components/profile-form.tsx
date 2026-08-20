"use client";

import { useState, useTransition } from "react";

import { updateCurrentProfile } from "../actions";
import { idleProfileState, type ProfileActionState } from "../errors";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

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
        <p className="text-muted text-sm">
          Signed in as <span className="font-medium">{email}</span>
        </p>
      ) : null}
      <div className="space-y-1">
        <Label htmlFor="profile-display-name">Display name</Label>
        <p className="text-muted text-sm" id="display-name-help">
          How Elumi360 can address you in the app.
        </p>
        {state.fieldErrors?.displayName?.[0] ? (
          <p className="text-danger text-sm" role="alert">
            {state.fieldErrors.displayName[0]}
          </p>
        ) : null}
        <Input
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
          className="text-muted text-sm"
          role={state.status === "error" ? "alert" : "status"}
        >
          {state.message}
        </p>
      ) : null}
      <Button disabled={pending} type="submit">
        {pending ? "Saving…" : "Save profile"}
      </Button>
    </form>
  );
}

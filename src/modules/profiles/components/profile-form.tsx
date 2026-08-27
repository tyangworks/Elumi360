"use client";

import { useState, useTransition } from "react";

import { updateCurrentProfile } from "../actions";
import { idleProfileState, type ProfileActionState } from "../errors";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  getMessages,
  localizeMessage,
  type Messages,
} from "@/lib/i18n/messages";

export function ProfileForm({
  initialDisplayName,
  initialContactPhone,
  initialPreferredLanguage,
  initialTimezone,
  email,
  messages = getMessages("en"),
}: {
  initialDisplayName: string | null;
  initialContactPhone?: string | null;
  initialPreferredLanguage?: string;
  initialTimezone?: string;
  email?: string;
  messages?: Messages;
}) {
  const [state, setState] = useState<ProfileActionState>(idleProfileState);
  const [pending, startTransition] = useTransition();

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    const displayName = formData.get("displayName");
    const contactPhone = formData.get("contactPhone");
    const preferredLanguage = formData.get("preferredLanguage");
    const timezone = formData.get("timezone");

    startTransition(async () => {
      setState(
        await updateCurrentProfile({
          displayName,
          contactPhone,
          preferredLanguage,
          timezone,
        }),
      );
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
        <Label htmlFor="profile-display-name">{messages.displayName}</Label>
        <p className="text-muted text-sm" id="display-name-help">
          {messages.displayNameHelp}
        </p>
        {state.fieldErrors?.displayName?.[0] ? (
          <p className="text-danger text-sm" role="alert">
            {localizeMessage(state.fieldErrors.displayName[0], messages)}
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
      <div className="space-y-1">
        <Label htmlFor="profile-contact-phone">{messages.profilePhone}</Label>
        <p className="text-muted text-sm" id="profile-phone-help">
          {messages.profilePhoneHelp}
        </p>
        <Input
          aria-describedby="profile-phone-help"
          id="profile-contact-phone"
          maxLength={40}
          name="contactPhone"
          defaultValue={initialContactPhone ?? ""}
          type="tel"
        />
      </div>
      <div className="space-y-1">
        <Label htmlFor="profile-language">
          {messages.profilePreferredLanguage}
        </Label>
        <select
          className="border-border bg-surface w-full rounded-md border px-3 py-2"
          defaultValue={initialPreferredLanguage ?? "en"}
          id="profile-language"
          name="preferredLanguage"
        >
          <option value="en">{messages.languageEnglish}</option>
          <option value="fr">{messages.languageFrench}</option>
          <option value="zh">{messages.languageChinese}</option>
        </select>
      </div>
      <div className="space-y-1">
        <Label htmlFor="profile-timezone">{messages.profileTimezone}</Label>
        <p className="text-muted text-sm">{messages.profileTimezoneHelp}</p>
        <Input
          id="profile-timezone"
          name="timezone"
          defaultValue={initialTimezone ?? "UTC"}
          maxLength={64}
          type="text"
        />
      </div>
      {state.message ? (
        <p
          className="text-muted text-sm"
          role={state.status === "error" ? "alert" : "status"}
        >
          {localizeMessage(state.message, messages)}
        </p>
      ) : null}
      <Button disabled={pending} type="submit">
        {pending ? messages.saving : messages.saveProfile}
      </Button>
    </form>
  );
}

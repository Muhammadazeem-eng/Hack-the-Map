"use client";

import { CircleAlert } from "lucide-react";
import { useActionState, useEffect, useRef } from "react";
import { Button } from "@/components/ui/Button";
import { Field } from "@/components/ui/Field";
import admin from "@/i18n/admin.es.json";
import { signInAction, type SignInState } from "./actions";

const initialState: SignInState = {};

export function LoginForm() {
  const [state, formAction, pending] = useActionState(signInAction, initialState);
  const errorRef = useRef<HTMLDivElement>(null);

  // Move focus to the error so keyboard and screen reader users notice it.
  useEffect(() => {
    if (state.error) errorRef.current?.focus();
  }, [state]);

  return (
    <form action={formAction} className="flex flex-col gap-4" noValidate>
      {state.error ? (
        <div
          ref={errorRef}
          role="alert"
          tabIndex={-1}
          className="flex items-start gap-2 rounded-md border-2 border-danger p-3 font-bold text-danger"
        >
          <CircleAlert aria-hidden="true" className="mt-1 size-5 shrink-0" />
          <span>{state.error}</span>
        </div>
      ) : null}
      <Field
        id="email"
        name="email"
        type="email"
        label={admin.signIn.email}
        autoComplete="username"
        defaultValue={state.email}
        required
      />
      <Field
        id="password"
        name="password"
        type="password"
        label={admin.signIn.password}
        autoComplete="current-password"
        required
      />
      <Button type="submit" disabled={pending}>
        {admin.signIn.submit}
      </Button>
    </form>
  );
}

"use client";

import { useFormStatus } from "react-dom";
import { Button, type ButtonProps } from "./button";

export type SubmitButtonProps = Omit<ButtonProps, "type" | "loading">;

/**
 * A submit Button that shows the spinner while its enclosing `<form action={…}>` is pending (a Next.js Server
 * Action, or any React 19 form action). `useFormStatus` only works inside the form, so a plain Button can't do this.
 */
export function SubmitButton(props: SubmitButtonProps) {
  const { pending } = useFormStatus();
  return <Button {...props} type="submit" loading={pending} />;
}

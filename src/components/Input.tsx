import type { ReactNode } from "react";
import type { TextInputProps } from "react-native";
import { TextField, type FieldProps } from "./TextField";

export type InputType = "text" | "email" | "password" | "number" | "tel" | "url" | "search";

export interface InputProps extends FieldProps {
  /** Picks the keyboard, the autofill hint and whether the text is hidden. Native props win over it. */
  type?: InputType;
  /** Inside the outline, before the text. Words are drawn as text. */
  leading?: ReactNode;
  /** Inside the outline, after the text. */
  trailing?: ReactNode;
}

const PLAIN = { autoCapitalize: "none", autoCorrect: false } as const;

type Hints = Pick<TextInputProps, "autoCapitalize" | "autoCorrect" | "autoComplete" | "keyboardType" | "returnKeyType">;

const TYPES: Record<InputType, Hints> = {
  text: {},
  email: { ...PLAIN, keyboardType: "email-address", autoComplete: "email" },
  password: { ...PLAIN, autoComplete: "current-password" },
  number: { keyboardType: "decimal-pad" },
  tel: { keyboardType: "phone-pad", autoComplete: "tel" },
  url: { ...PLAIN, keyboardType: "url", autoComplete: "url" },
  search: { returnKeyType: "search" },
};

export function Input({ type = "text", ...props }: InputProps) {
  return <TextField secureTextEntry={type === "password"} {...TYPES[type]} {...props} />;
}

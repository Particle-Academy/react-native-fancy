import { useWindowDimensions } from "react-native";
import { TEXT_SIZE } from "./Text";
import { FIELD_TEXT, TextField, type FieldProps } from "./TextField";

export interface TextareaProps extends FieldProps {
  /** Default 3. */
  minRows?: number;
  /** Rows after which the text scrolls inside the field. Default: it keeps growing. */
  maxRows?: number;
  /** Grow with the text. Default `true`; `false` stays at `minRows` and scrolls. */
  autoResize?: boolean;
}

export function Textarea({ minRows = 3, maxRows, autoResize = true, inputStyle, ...props }: TextareaProps) {
  // Rows are counted at the system text size, or two rows at 200% would show one.
  const { fontScale } = useWindowDimensions();
  const height = (rows: number) => rows * TEXT_SIZE[FIELD_TEXT[props.size ?? "md"]].lineHeight * fontScale + 20;
  const most = autoResize ? maxRows : minRows;
  return (
    <TextField
      {...props}
      multiline
      inputStyle={[{ minHeight: height(minRows), maxHeight: most === undefined ? undefined : height(most) }, inputStyle]}
    />
  );
}

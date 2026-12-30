import * as react from 'react';
import { ReactNode, Ref, ComponentRef, ComponentType, ReactElement } from 'react';
import { TextProps as TextProps$1, Text as Text$1, StyleProp, ViewStyle, PressableProps, View, TextInputProps, TextStyle, TextInput, FlatListProps, FlatList } from 'react-native';

declare const LIGHT_COLORS: {
    readonly surface: "#ffffff";
    readonly "surface-muted": "#f4f4f5";
    readonly border: "#e4e4e7";
    readonly "border-strong": "#71717b";
    readonly input: "#ffffff";
    readonly text: "#18181b";
    readonly "text-soft": "#3f3f46";
    readonly "text-muted": "#71717b";
    readonly "text-faint": "#9f9fa9";
    readonly "text-subtle": "#52525c";
    readonly "surface-hover": "#fafafa";
    readonly focus: "#2b7fff";
    readonly accent: "#155dfc";
    readonly error: "#e7000b";
    readonly success: "#007a55";
    readonly "on-success": "#ffffff";
    readonly "modal-header-bg": "rgba(0, 0, 0, 0)";
    readonly "modal-header-text": "#18181b";
};
/** Sizes in points. */
declare const SHAPE: {
    readonly "radius-modal": 16;
};
declare const PALETTE: {
    readonly neutral: {
        readonly 50: "#fafafa";
        readonly 100: "#f4f4f5";
        readonly 200: "#e4e4e7";
        readonly 300: "#d4d4d8";
        readonly 400: "#9f9fa9";
        readonly 500: "#71717b";
        readonly 600: "#52525c";
        readonly 700: "#3f3f46";
        readonly 800: "#27272a";
        readonly 900: "#18181b";
        readonly 950: "#09090b";
    };
    readonly accent: {
        readonly 50: "#f5f3ff";
        readonly 100: "#ede9fe";
        readonly 200: "#ddd6ff";
        readonly 300: "#c4b4ff";
        readonly 400: "#a684ff";
        readonly 500: "#8e51ff";
        readonly 600: "#7f22fe";
        readonly 700: "#7008e7";
        readonly 800: "#5d0ec0";
        readonly 900: "#4d179a";
        readonly 950: "#2f0d68";
    };
    readonly info: {
        readonly 50: "#eff6ff";
        readonly 100: "#dbeafe";
        readonly 200: "#bedbff";
        readonly 300: "#8ec5ff";
        readonly 400: "#51a2ff";
        readonly 500: "#2b7fff";
        readonly 600: "#155dfc";
        readonly 700: "#1447e6";
        readonly 800: "#193cb8";
        readonly 900: "#1c398e";
        readonly 950: "#162456";
    };
    readonly success: {
        readonly 50: "#ecfdf5";
        readonly 100: "#d0fae5";
        readonly 200: "#a4f4cf";
        readonly 300: "#5ee9b5";
        readonly 400: "#00d492";
        readonly 500: "#00bc7d";
        readonly 600: "#009966";
        readonly 700: "#007a55";
        readonly 800: "#006045";
        readonly 900: "#004f3b";
        readonly 950: "#002c22";
    };
    readonly warning: {
        readonly 50: "#fffbeb";
        readonly 100: "#fef3c6";
        readonly 200: "#fee685";
        readonly 300: "#ffd230";
        readonly 400: "#ffb900";
        readonly 500: "#fe9a00";
        readonly 600: "#e17100";
        readonly 700: "#bb4d00";
        readonly 800: "#973c00";
        readonly 900: "#7b3306";
        readonly 950: "#461901";
    };
    readonly danger: {
        readonly 50: "#fef2f2";
        readonly 100: "#ffe2e2";
        readonly 200: "#ffc9c9";
        readonly 300: "#ffa2a2";
        readonly 400: "#ff6467";
        readonly 500: "#fb2c36";
        readonly 600: "#e7000b";
        readonly 700: "#c10007";
        readonly 800: "#9f0712";
        readonly 900: "#82181a";
        readonly 950: "#460809";
    };
};

/** A token name, the same as react-fancy's `ThemeTokenRole`. */
type ThemeTokenRole = keyof typeof LIGHT_COLORS;
type ShapeTokenRole = keyof typeof SHAPE;
type PaletteScale = keyof typeof PALETTE;
type PaletteShade = keyof (typeof PALETTE)["neutral"];
type ThemeColors = Record<ThemeTokenRole, string>;
type ThemePalette = Record<PaletteScale, Record<PaletteShade, string>>;
type ThemeShape = Record<ShapeTokenRole, number>;
/** Your own values. Colours are React Native colours: no CSS variables, no oklch. */
interface ThemeTokens {
    light?: Partial<ThemeColors>;
    dark?: Partial<ThemeColors>;
    /** One set for both modes, as on the web: a component picks the step that fits the mode. */
    palette?: {
        [S in PaletteScale]?: Partial<Record<PaletteShade, string>>;
    };
    shape?: Partial<ThemeShape>;
}
interface Theme {
    mode: "light" | "dark";
    colors: ThemeColors;
    palette: ThemePalette;
    shape: ThemeShape;
    /** The colour tokens you set for this mode; the rest are the kit's own. */
    overridden: ReadonlySet<ThemeTokenRole>;
}
type TextColor = "default" | "muted" | "accent" | "danger" | "success";

type ThemeMode = "light" | "dark" | "system";
interface ThemeProviderProps {
    /** `"system"` (default) follows the phone's setting, also when it changes. */
    mode?: ThemeMode;
    /** Your own colours, per mode, on top of the kit's. Keep the object stable between renders. */
    tokens?: ThemeTokens;
    children: ReactNode;
}
declare function ThemeProvider({ mode, tokens, children }: ThemeProviderProps): react.JSX.Element;
/** The theme in use. Without a `ThemeProvider` above: the kit's colours in the phone's mode. */
declare function useTheme(): Theme;

type TextSize = "xs" | "sm" | "md" | "lg";
type TextWeight = "normal" | "medium" | "semibold" | "bold";
interface TextProps extends Omit<TextProps$1, "ref"> {
    size?: TextSize;
    weight?: TextWeight;
    color?: TextColor;
    ref?: Ref<ComponentRef<typeof Text$1>>;
}
declare function Text({ size, weight, color, style, ...props }: TextProps): react.JSX.Element;

type Size = "xs" | "sm" | "md" | "lg" | "xl";

interface IconProps {
    /** Kebab-case name of a registered icon, such as `"arrow-right"`. */
    name?: string;
    size?: Size;
    /** Which registered set to look in. Default: the configured default set. */
    iconSet?: string;
    /** Default: the `text` token. A phone has no `currentColor` to inherit. */
    color?: string;
    /** Makes the icon an image with this name. Without it, screen readers skip the icon. */
    accessibilityLabel?: string;
    /** Drawn instead of a named icon. */
    children?: ReactNode;
    style?: StyleProp<ViewStyle>;
    testID?: string;
}
declare function Icon({ name, size, iconSet, color, accessibilityLabel, children, style, testID }: IconProps): react.JSX.Element;

/** What an icon is drawn with. Every `lucide-react-native` icon takes these. */
type IconComponent = ComponentType<{
    size?: number;
    color?: string;
}>;
interface IconSet {
    resolve: (name: string) => IconComponent | null;
}
/**
 * Make icons available to `<Icon name>` by their kebab-case name.
 *
 *   import Rocket from "lucide-react-native/icons/rocket";
 *   registerIcons({ Rocket });   // <Icon name="rocket" />
 */
declare function registerIcons(icons: Record<string, IconComponent>): void;
/** Add an icon set of your own, used through `iconSet` or as the default set. */
declare function registerIconSet(name: string, set: IconSet): void;
/** Add a set that every other set falls back to, such as a pack of brand marks. */
declare function registerIconAddendum(set: IconSet): void;
declare function configureIcons(options: {
    defaultSet?: string;
}): void;
/** The icon for a name, or null. The set comes first, then the addenda. */
declare function resolveIcon(name: string, iconSet?: string): IconComponent | null;

type ButtonVariant = "default" | "circle" | "ghost";
type ButtonColor = "accent" | "info" | "success" | "warning" | "danger";
type ButtonSize = Size;
interface ButtonProps extends Omit<PressableProps, "children" | "style" | "disabled" | "ref"> {
    /** The label. Words are drawn as text; without words, give an `accessibilityLabel`. */
    children?: ReactNode;
    variant?: ButtonVariant;
    /** A meaning, not a hue. Wins over the state colours below. */
    color?: ButtonColor;
    size?: ButtonSize;
    /** On, in the accent colour. Announced as selected. */
    active?: boolean;
    /** On, in the success colour. Announced as selected. */
    checked?: boolean;
    /** Caution colours. */
    warn?: boolean;
    /** Name of a registered icon before the label. */
    icon?: string;
    /** Name of a registered icon after the label. */
    iconTrailing?: string;
    /** Shows a spinner in place of `icon`, announces busy and ignores presses. */
    loading?: boolean;
    disabled?: boolean;
    style?: StyleProp<ViewStyle>;
    ref?: Ref<ComponentRef<typeof View>>;
}
declare function Button(props: ButtonProps): react.JSX.Element;

/** What `Input` and `Textarea` share. */
interface FieldProps extends Omit<TextInputProps, "value" | "defaultValue" | "onChange" | "onChangeText" | "editable" | "multiline" | "style" | "ref"> {
    value: string;
    /** Gets the new text, not an event. */
    onChange?: (value: string) => void;
    /** The same call under react-fancy's name for it. */
    onValueChange?: (value: string) => void;
    size?: Size;
    label?: string;
    /** Speak the label but do not draw it. */
    labelHidden?: boolean;
    /** Help under the field. An `error` takes its place. */
    description?: string;
    /** The message under the field. Setting it also marks the field invalid. */
    error?: string;
    /** Mark the field invalid without a message. */
    invalid?: boolean;
    required?: boolean;
    disabled?: boolean;
    /** Spoken after the label of a required field. Default `"required"`. */
    requiredLabel?: string;
    /** Spoken after the label of an invalid field. Default `"invalid"`. */
    invalidLabel?: string;
    /** The box around label, field and message. */
    style?: StyleProp<ViewStyle>;
    /** The text itself. */
    inputStyle?: StyleProp<TextStyle>;
    ref?: Ref<ComponentRef<typeof TextInput>>;
}

type InputType = "text" | "email" | "password" | "number" | "tel" | "url" | "search";
interface InputProps extends FieldProps {
    /** Picks the keyboard, the autofill hint and whether the text is hidden. Native props win over it. */
    type?: InputType;
    /** Inside the outline, before the text. Words are drawn as text. */
    leading?: ReactNode;
    /** Inside the outline, after the text. */
    trailing?: ReactNode;
}
declare function Input({ type, ...props }: InputProps): react.JSX.Element;

interface TextareaProps extends FieldProps {
    /** Default 3. */
    minRows?: number;
    /** Rows after which the text scrolls inside the field. Default: it keeps growing. */
    maxRows?: number;
    /** Grow with the text. Default `true`; `false` stays at `minRows` and scrolls. */
    autoResize?: boolean;
}
declare function Textarea({ minRows, maxRows, autoResize, inputStyle, ...props }: TextareaProps): react.JSX.Element;

type CardVariant = "outlined" | "elevated" | "flat" | "muted";
type CardSize = "xs" | "sm" | "md" | "lg";
type CardPadding = "none" | CardSize;
type CardSections = "divided" | "plain" | "banded";
interface CardProps {
    children?: ReactNode;
    variant?: CardVariant;
    /** Scales the padding and the corner radius. */
    size?: CardSize;
    /** Padding of each direct child. Default: the step of `size`. */
    padding?: CardPadding;
    /** How header and footer are set apart. Default `"divided"`. */
    sections?: CardSections;
    /** Makes the whole card one button. Do not put other buttons inside such a card. */
    onPress?: () => void;
    /** Only with `onPress`. */
    disabled?: boolean;
    /** Only with `onPress`: spoken instead of everything in the card. */
    accessibilityLabel?: string;
    accessibilityHint?: string;
    style?: StyleProp<ViewStyle>;
    testID?: string;
    ref?: Ref<ComponentRef<typeof View>>;
}
interface CardSectionProps {
    /** The title, announced as a heading. */
    heading?: ReactNode;
    description?: ReactNode;
    /** Controls at the far end. They wrap under the title when there is no room. */
    actions?: ReactNode;
    /** Full control: replaces heading, description and actions. */
    children?: ReactNode;
    style?: StyleProp<ViewStyle>;
    /** Default: the card's testID with `-header` or `-footer`. */
    testID?: string;
}
interface CardBodyProps {
    children?: ReactNode;
    style?: StyleProp<ViewStyle>;
    /** Default: the card's testID with `-body`. */
    testID?: string;
}
declare function CardRoot({ children, variant, size, padding, sections, onPress, disabled, accessibilityLabel, accessibilityHint, style, testID, ref, }: CardProps): react.JSX.Element;
declare function CardHeader(props: CardSectionProps): react.JSX.Element;
declare function CardFooter(props: CardSectionProps): react.JSX.Element;
declare function CardBody({ children, style, testID }: CardBodyProps): react.JSX.Element;
declare const Card: typeof CardRoot & {
    Header: typeof CardHeader;
    Body: typeof CardBody;
    Footer: typeof CardFooter;
};

/** One row. Plain data, so it can come straight out of JSON. */
interface ListItem {
    id: string;
    title: string;
    /** Second line. */
    meta?: string;
    /** At the far end: a count, a date, a price. */
    value?: string;
    /** Name of a registered icon, before the title. */
    icon?: string;
    disabled?: boolean;
    /** Spoken instead of the texts in the row. */
    accessibilityLabel?: string;
}
type Replaced = "data" | "renderItem" | "keyExtractor" | "children" | "refreshing" | "onRefresh" | "refreshControl" | "ListEmptyComponent" | "ListFooterComponent" | "ListHeaderComponent" | "ref";
interface ListProps<T extends ListItem = ListItem> extends Omit<FlatListProps<T>, Replaced> {
    items: readonly T[];
    /** Draw what is in a row yourself. The row stays: its handle, its press, its selected state. */
    renderRow?: (item: T, index: number) => ReactNode;
    /** The selected row's id. Use it with `onChange`. */
    value?: string | null;
    /** Makes rows selectable: a press asks to select this id. */
    onChange?: (id: string) => void;
    /** Makes rows pressable: a press gives the item, for example to open it. */
    onItemPress?: (item: T) => void;
    /** First load, or more rows on the way. While there are no rows it replaces the empty text. */
    loading?: boolean;
    /** Default `"Loading"`. */
    loadingLabel?: string;
    /** Default `"Nothing here yet"`. */
    emptyLabel?: string;
    /** Your own element for an empty list, instead of `emptyLabel`. */
    empty?: ReactNode;
    /** Pull to refresh is running. Use it with `onRefresh`. */
    refreshing?: boolean;
    /** Turns pull to refresh on. Set `refreshing` until the new rows are there. */
    onRefresh?: () => void;
    header?: ReactElement | null;
    footer?: ReactElement | null;
    ref?: Ref<FlatList<T>>;
}
declare function List<T extends ListItem = ListItem>({ items, renderRow, value, onChange, onItemPress, loading, loadingLabel, emptyLabel, empty, refreshing, onRefresh, header, footer, testID, ref, ...rest }: ListProps<T>): react.JSX.Element;

type SheetSize = "auto" | "sm" | "md" | "lg" | "xl" | "full";
interface SheetProps {
    children?: ReactNode;
    open: boolean;
    /**
     * Called with `false` when the person asks to close: the close button, the backdrop,
     * a swipe down, the Android back button, the iOS escape gesture. The sheet stays open
     * until you change `open`.
     */
    onOpenChange: (open: boolean) => void;
    /** The least height, as a share of the screen: 25, 50, 75, 90 or 100%. Default `"auto"`: as tall as its content. */
    size?: SheetSize;
    /** A press on the backdrop asks to close. Default `true`. */
    dismissOnBackdrop?: boolean;
    /** A swipe down on the handle or the header asks to close. Default `true`. */
    dismissOnSwipe?: boolean;
    /** The phone's safe areas, for example from `useSafeAreaInsets()`. Default: none. */
    insets?: {
        top?: number;
        bottom?: number;
    };
    /** Names the sheet when it has no `Sheet.Header`. */
    accessibilityLabel?: string;
    style?: StyleProp<ViewStyle>;
    testID?: string;
}
interface SheetHeaderProps {
    /** The title. */
    children?: ReactNode;
    /** Show the close button. Default `true`. */
    closable?: boolean;
    /** Spoken name of the close button. Default `"Close"`. */
    closeLabel?: string;
    style?: StyleProp<ViewStyle>;
}
interface SheetBodyProps {
    children?: ReactNode;
    /** `false` for content that scrolls by itself, such as a `List`. Default `true`. */
    scroll?: boolean;
    style?: StyleProp<ViewStyle>;
}
interface SheetFooterProps {
    children?: ReactNode;
    style?: StyleProp<ViewStyle>;
}
declare function SheetRoot({ children, open, onOpenChange, size, dismissOnBackdrop, dismissOnSwipe, insets, accessibilityLabel, style, testID, }: SheetProps): react.JSX.Element | null;
declare function SheetHeader({ children, closable, closeLabel, style }: SheetHeaderProps): react.JSX.Element;
declare function SheetBody({ children, scroll, style }: SheetBodyProps): react.JSX.Element;
declare function SheetFooter({ children, style }: SheetFooterProps): react.JSX.Element;
declare const Sheet: typeof SheetRoot & {
    Header: typeof SheetHeader;
    Body: typeof SheetBody;
    Footer: typeof SheetFooter;
};

export { Button, type ButtonColor, type ButtonProps, type ButtonSize, type ButtonVariant, Card, type CardBodyProps, type CardPadding, type CardProps, type CardSectionProps, type CardSections, type CardSize, type CardVariant, Icon, type IconComponent, type IconProps, type IconSet, Input, type InputProps, type InputType, List, type ListItem, type ListProps, type PaletteScale, type PaletteShade, type ShapeTokenRole, Sheet, type SheetBodyProps, type SheetFooterProps, type SheetHeaderProps, type SheetProps, type SheetSize, Text, type TextColor, type TextProps, type TextSize, type TextWeight, Textarea, type TextareaProps, type Theme, type ThemeColors, type ThemeMode, type ThemePalette, ThemeProvider, type ThemeProviderProps, type ThemeShape, type ThemeTokenRole, type ThemeTokens, configureIcons, registerIconAddendum, registerIconSet, registerIcons, resolveIcon, useTheme };

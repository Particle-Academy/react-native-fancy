import { useState } from "react";
import { Platform, ScrollView, StatusBar, TextInput, View } from "react-native";
import Bell from "lucide-react-native/icons/bell";
import Check from "lucide-react-native/icons/check";
import ChevronRight from "lucide-react-native/icons/chevron-right";
import Search from "lucide-react-native/icons/search";
import {
  Button,
  Card,
  Icon,
  Input,
  List,
  registerIcons,
  Sheet,
  Text,
  Textarea,
  ThemeProvider,
  useTheme,
  type ListItem,
  type SheetSize,
} from "@particle-academy/react-native-fancy";

registerIcons({ Bell, Check, ChevronRight, Search });

const PEOPLE: ListItem[] = [
  { id: "ada", title: "Ada", meta: "Example person, admin", value: "3", icon: "bell" },
  { id: "ben", title: "Ben", meta: "Example person" },
  { id: "cleo", title: "Cleo", meta: "Example person, cannot be chosen", disabled: true },
];

/** Every component, in whatever mode the provider above it has. */
function Showcase({ mode }: { mode: "light" | "dark" }) {
  const { colors } = useTheme();
  const [name, setName] = useState("");
  const [query, setQuery] = useState("");
  const [note, setNote] = useState("");
  const [bold, setBold] = useState(false);
  const [person, setPerson] = useState<string | null>("ada");
  const [refreshing, setRefreshing] = useState(false);
  const [sheet, setSheet] = useState<SheetSize>("auto");
  const [open, setOpen] = useState(false);

  return (
    <View style={{ backgroundColor: colors.surface, padding: 16, gap: 24 }} testID={mode}>
      <Text size="lg" weight="bold" role="heading">{mode === "light" ? "Light" : "Dark"}</Text>

      <View style={{ gap: 4 }}>
        {(["default", "muted", "accent", "danger", "success"] as const).map((color) => (
          <Text key={color} color={color}>{`Text, ${color}`}</Text>
        ))}
      </View>

      <View style={{ flexDirection: "row", gap: 12 }}>
        {(["xs", "sm", "md", "lg", "xl"] as const).map((size) => <Icon key={size} name="bell" size={size} />)}
      </View>

      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
        <Button icon="check">Default</Button>
        {(["accent", "info", "success", "warning", "danger"] as const).map((color) => (
          <Button key={color} color={color}>{color}</Button>
        ))}
        <Button warn>Warn</Button>
        <Button variant="ghost" iconTrailing="chevron-right">Ghost</Button>
        <Button variant="circle" icon="search" accessibilityLabel="Search" />
        <Button active={bold} onPress={() => setBold((on) => !on)}>Bold</Button>
        <Button loading>Saving</Button>
        <Button disabled>Disabled</Button>
      </View>

      <Input
        testID={`${mode}-name`}
        label="Name"
        required
        description="Type a digit to see the error"
        error={/[0-9]/.test(name) ? "A name has no digits" : undefined}
        value={name}
        onChange={setName}
      />
      <Input
        label="Search"
        labelHidden
        type="search"
        placeholder="Search"
        leading={<Icon name="search" size="sm" />}
        value={query}
        onChange={setQuery}
      />
      <Input label="Disabled" disabled value="Cannot be changed" />
      <Textarea testID={`${mode}-note`} label="Note" maxRows={6} value={note} onChange={setNote} />

      {(["outlined", "elevated", "flat", "muted"] as const).map((variant) => (
        <Card key={variant} variant={variant}>
          <Card.Header heading={`Card, ${variant}`} description="With a header and a footer" actions={<Button size="sm">Open</Button>} />
          <Card.Body>Words in the body.</Card.Body>
          <Card.Footer actions={<Button size="sm" color="info">Save</Button>} />
        </Card>
      ))}

      {/* scrollEnabled is off only because this page scrolls itself. */}
      <List
        testID={`${mode}-people`}
        scrollEnabled={false}
        items={PEOPLE}
        value={person}
        onChange={setPerson}
        refreshing={refreshing}
        onRefresh={() => {
          setRefreshing(true);
          setTimeout(() => setRefreshing(false), 800);
        }}
      />
      <List scrollEnabled={false} items={[]} emptyLabel="An empty list" />
      <List scrollEnabled={false} items={[]} loading loadingLabel="A loading list" />

      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
        {(["auto", "md", "full"] as const).map((size) => (
          <Button
            key={size}
            onPress={() => {
              setSheet(size);
              setOpen(true);
            }}
          >
            {`Sheet, ${size}`}
          </Button>
        ))}
      </View>
      <Sheet testID={`${mode}-sheet`} insets={INSETS} open={open} size={sheet} onOpenChange={setOpen}>
        <Sheet.Header>A sheet</Sheet.Header>
        <Sheet.Body style={{ gap: 12 }}>
          <Input label="Name" value={name} onChange={setName} />
          {Array.from({ length: 20 }, (_, i) => <Text key={i}>{`Line ${i + 1} of a body that scrolls`}</Text>)}
        </Sheet.Body>
        <Sheet.Footer>
          <Button variant="ghost" onPress={() => setOpen(false)}>Cancel</Button>
          <Button color="info" onPress={() => setOpen(false)}>Done</Button>
        </Sheet.Footer>
      </Sheet>
    </View>
  );
}

/** Fixed, to need no other package. An app takes these from `useSafeAreaInsets()`. */
const INSETS = Platform.select({
  ios: { top: 62, bottom: 34 },
  default: { top: StatusBar.currentHeight || 52, bottom: 48 },
});

const ROWS: ListItem[] = Array.from({ length: 40 }, (_, i) => ({
  id: String(i + 1),
  title: `Row ${i + 1}`,
  meta: i === 2 ? "Cannot be chosen" : "Example row",
  disabled: i === 2,
}));

/** The parts a finger can work, in the phone's own mode. The device tests use this screen. */
function Try() {
  const { mode } = useTheme();
  const [presses, setPresses] = useState(0);
  const [name, setName] = useState("");
  const [note, setNote] = useState("");
  const [inSheet, setInSheet] = useState("");
  const [open, setOpen] = useState(false);

  return (
    <>
      <ScrollView
        testID="try"
        automaticallyAdjustKeyboardInsets
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ padding: 16, paddingBottom: 16 + INSETS.bottom, gap: 16 }}
      >
        <Text testID="mode" color="muted">{`The phone is in ${mode} mode`}</Text>
        <TextInput testID="probe-free" autoCorrect={false} style={{ borderWidth: 1, height: 30 }} />
        <Text testID="presses" size="lg" weight="semibold">{`Pressed ${presses} times`}</Text>
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
          <Button testID="press" color="info" onPress={() => setPresses((n) => n + 1)}>Press me</Button>
          <Button testID="off" disabled onPress={() => setPresses((n) => n + 100)}>Disabled</Button>
          <Button testID="open-sheet" onPress={() => setOpen(true)}>Open a sheet</Button>
        </View>
        <Input testID="name" label="Name" required autoCorrect={false} value={name} onChange={setName}
          error={/[0-9]/.test(name) ? "A name has no digits" : undefined}
        />
        <Textarea testID="note" label="Note" autoCorrect={false} autoCapitalize="none" maxRows={6} value={note} onChange={setNote} />
        <Card testID="card">
          <Card.Header heading="A card" description="With a header, a body and a footer" />
          <Card.Body>Words in the body.</Card.Body>
          <Card.Footer actions={<Button testID="card-save" size="sm" color="accent">Save</Button>} />
        </Card>
      </ScrollView>

      <Sheet testID="sheet" open={open} onOpenChange={setOpen} insets={INSETS}>
        <Sheet.Header>A sheet</Sheet.Header>
        <Sheet.Body style={{ gap: 12 }}>
          {Array.from({ length: 6 }, (_, i) => <Text key={i}>{`Line ${i + 1} of the body`}</Text>)}
          <Input testID="sheet-field" label="City" autoCorrect={false} value={inSheet} onChange={setInSheet} />
        </Sheet.Body>
        <Sheet.Footer>
          <Button testID="sheet-cancel" variant="ghost" onPress={() => setOpen(false)}>Cancel</Button>
          <Button testID="sheet-done" color="info" onPress={() => setOpen(false)}>Done</Button>
        </Sheet.Footer>
      </Sheet>
    </>
  );
}

function Rows() {
  const [row, setRow] = useState<string | null>("1");
  const [refreshing, setRefreshing] = useState(false);
  const [refreshes, setRefreshes] = useState(0);

  return (
    <>
      <Text testID="refreshes" color="muted" style={{ paddingHorizontal: 16, paddingBottom: 8 }}>
        {`Refreshed ${refreshes} times`}
      </Text>
      <List
        testID="rows"
        style={{ flex: 1 }}
        contentContainerStyle={{ paddingBottom: INSETS.bottom }}
        items={ROWS}
        value={row}
        onChange={setRow}
        refreshing={refreshing}
        onRefresh={() => {
          setRefreshing(true);
          setTimeout(() => {
            setRefreshing(false);
            setRefreshes((n) => n + 1);
          }, 800);
        }}
      />
    </>
  );
}

function Everything() {
  return (
    <ScrollView testID="everything" keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingBottom: INSETS.bottom }}>
      {(["light", "dark"] as const).map((mode) => (
        <ThemeProvider key={mode} mode={mode}>
          <Showcase mode={mode} />
        </ThemeProvider>
      ))}
    </ScrollView>
  );
}

const SCREENS = { try: "Try it", rows: "A list", all: "Everything" } as const;

function Screens() {
  const { colors, mode } = useTheme();
  const [screen, setScreen] = useState<keyof typeof SCREENS>("try");

  return (
    <View style={{ flex: 1, paddingTop: INSETS.top, backgroundColor: colors.surface }}>
      <StatusBar barStyle={mode === "dark" ? "light-content" : "dark-content"} />
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8, padding: 16 }}>
        {(Object.keys(SCREENS) as (keyof typeof SCREENS)[]).map((key) => (
          <Button key={key} testID={`screen-${key}`} active={screen === key} onPress={() => setScreen(key)}>
            {SCREENS[key]}
          </Button>
        ))}
      </View>
      {screen === "try" ? <Try /> : screen === "rows" ? <Rows /> : <Everything />}
    </View>
  );
}

export default function App() {
  return (
    <ThemeProvider>
      <Screens />
    </ThemeProvider>
  );
}

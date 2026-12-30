import { useState } from "react";
import { ScrollView, View } from "react-native";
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
      <Sheet testID={`${mode}-sheet`} open={open} size={sheet} onOpenChange={setOpen}>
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

export default function App() {
  return (
    <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingVertical: 48 }}>
      {(["light", "dark"] as const).map((mode) => (
        <ThemeProvider key={mode} mode={mode}>
          <Showcase mode={mode} />
        </ThemeProvider>
      ))}
    </ScrollView>
  );
}

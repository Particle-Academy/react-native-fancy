import type { ReactElement, ReactNode, Ref } from "react";
import { ActivityIndicator, FlatList, Pressable, RefreshControl, View, type FlatListProps, type ViewStyle } from "react-native";
import { OnMutedContext, useTheme } from "../theme/ThemeProvider";
import { partId, textOr, TOUCH } from "../utils";
import { Icon } from "./Icon";
import { Text } from "./Text";

/** One row. Plain data, so it can come straight out of JSON. */
export interface ListItem {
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

type Replaced =
  | "data" | "renderItem" | "keyExtractor" | "children" | "refreshing" | "onRefresh" | "refreshControl"
  | "ListEmptyComponent" | "ListFooterComponent" | "ListHeaderComponent" | "ref";

export interface ListProps<T extends ListItem = ListItem> extends Omit<FlatListProps<T>, Replaced> {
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

export function List<T extends ListItem = ListItem>({
  items, renderRow, value, onChange, onItemPress, loading = false, loadingLabel = "Loading", emptyLabel = "Nothing here yet",
  empty, refreshing = false, onRefresh, header, footer, testID, ref, ...rest
}: ListProps<T>) {
  const { colors } = useTheme();
  const pressable = Boolean(onChange || onItemPress);

  const spinner = (
    <View
      accessible
      accessibilityRole="progressbar"
      accessibilityState={{ busy: true }}
      accessibilityLabel={loadingLabel}
      accessibilityLiveRegion="polite"
      testID={partId(testID, "loading")}
      style={{ flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, padding: 16 }}
    >
      <ActivityIndicator color={colors["text-muted"]} />
      <Text size="sm" color="muted" style={{ flexShrink: 1 }}>{loadingLabel}</Text>
    </View>
  );

  const row = (item: T, index: number) => {
    const selected = onChange ? item.id === value : undefined;
    const base: ViewStyle = {
      flexDirection: "row",
      alignItems: "center",
      gap: 12,
      minHeight: TOUCH,
      paddingHorizontal: 16,
      paddingVertical: 10,
      borderBottomWidth: 1,
      borderBottomColor: colors.border,
    };
    const content = renderRow ? (
      renderRow(item, index)
    ) : (
      <>
        {item.icon ? <Icon name={item.icon} color={colors["text-muted"]} /> : null}
        <View style={{ flex: 1 }}>
          <Text weight={selected ? "semibold" : "normal"}>{item.title}</Text>
          {item.meta ? <Text size="sm" color="muted">{item.meta}</Text> : null}
        </View>
        {item.value ? <Text size="sm" color="muted" style={{ flexShrink: 1, textAlign: "right" }}>{item.value}</Text> : null}
      </>
    );
    const handle = partId(testID, `item-${item.id}`);

    if (!pressable) {
      // One stop for a screen reader, unless the row is yours and may hold controls.
      return (
        <View testID={handle} accessible={!renderRow} accessibilityLabel={item.accessibilityLabel} style={[base, item.disabled && { opacity: 0.5 }]}>
          {content}
        </View>
      );
    }
    return (
      <OnMutedContext.Provider value={selected === true}>
        <Pressable
          testID={handle}
          accessibilityRole="button"
          accessibilityLabel={item.accessibilityLabel}
          accessibilityState={{
            ...(selected === undefined ? null : { selected }),
            ...(item.disabled ? { disabled: true } : null),
          }}
          disabled={item.disabled}
          onPress={() => {
            throw new Error("Broken on purpose");
            onChange?.(item.id);
            onItemPress?.(item);
          }}
          style={({ pressed }) => [
            base,
            selected ? { backgroundColor: colors["surface-muted"] } : pressed && { backgroundColor: colors["surface-hover"] },
            item.disabled && { opacity: 0.5 },
          ]}
        >
          {content}
        </Pressable>
      </OnMutedContext.Provider>
    );
  };

  return (
    <FlatList<T>
      accessibilityRole="list"
      {...rest}
      ref={ref}
      testID={testID}
      data={items as T[]}
      keyExtractor={(item) => item.id}
      renderItem={({ item, index }) => row(item, index)}
      ListHeaderComponent={header ?? undefined}
      ListEmptyComponent={
        loading ? (
          spinner
        ) : (
          <View testID={partId(testID, "empty")} style={{ padding: 24, alignItems: "center" }}>
            {textOr(empty ?? emptyLabel, { color: "muted", style: { textAlign: "center" } })}
          </View>
        )
      }
      ListFooterComponent={
        <>
          {loading && items.length > 0 ? spinner : null}
          {footer}
        </>
      }
      refreshControl={
        onRefresh ? (
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors["text-muted"]} colors={[colors["text-muted"]]} />
        ) : undefined
      }
    />
  );
}

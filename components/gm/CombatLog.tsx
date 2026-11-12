import React, { useEffect, useRef } from "react";
import { FlatList, StyleSheet, Text, View } from "react-native";

interface CombatLogProps {
  logs: string[];
  colors: any; // Poderia usar useTheme internamente, mas aqui recebe props
}

const CombatLogComponent = ({ logs, colors }: CombatLogProps) => {
  const flatListRef = useRef<FlatList>(null);
  const styles = getStyles(colors);

  useEffect(() => {
    if (logs.length > 0) {
      flatListRef.current?.scrollToEnd({ animated: true });
    }
  }, [logs]);

  return (
    <View
      style={[
        styles.logContainer,
        { backgroundColor: colors.background, borderColor: colors.gmAccent },
      ]}
    >
      <View style={styles.logHeader}>
        <Text style={[styles.logTitle, {color:colors.text}]}>TERMINAL DO SISTEMA</Text>
      </View>
      <FlatList
        ref={flatListRef}
        data={logs}
        keyExtractor={(_, index) => index.toString()}
        style={{ maxHeight: 120 }}
        contentContainerStyle={{ padding: 8 }}
        renderItem={({ item }) => (
          <Text style={[styles.logText, { color: colors.text }]}>
            <Text style={{ color: colors.gmAccent }}>{"> "}</Text>
            {item}
          </Text>
        )}
        ListEmptyComponent={
          <Text style={[styles.logText, { color: colors.textSecondary }]}>
            Aguardando eventos...
          </Text>
        }
      />
    </View>
  );
};

export const CombatLog = React.memo(CombatLogComponent, (prev, next) => {
  return (
    prev.colors === next.colors &&
    prev.logs.length === next.logs.length &&
    (prev.logs.length === 0 ||
      prev.logs[prev.logs.length - 1] === next.logs[next.logs.length - 1])
  );
});

export default CombatLog;

const getStyles = (colors: any) => StyleSheet.create({
  logContainer: {
    margin: 16,
    borderRadius: 8,
    borderWidth: 1,
    overflow: "hidden",
  },
  // Banda do terminal: fill declarado da paleta, não tint translúcido.
  logHeader: {
    backgroundColor: colors.inputBg,
    padding: 5,
    paddingHorizontal: 10,
  },
  logTitle: { fontSize: 10, fontWeight: "bold" },
  logText: {
    fontFamily: "monospace",
    fontSize: 12,
    // color: "#ddd",
    marginBottom: 2,
  },
});

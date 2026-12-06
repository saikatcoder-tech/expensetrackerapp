import { Text } from "react-native";
import { Panel } from "@/components/dashboard-panel";
import { usePalette } from "@/hooks/use-palette";

export function NoteCard({ title, detail }: { title: string; detail: string }) {
  const colors = usePalette();
  return (
    <Panel title={title}>
      <Text className="text-base leading-6" style={{ color: colors.muted }}>{detail}</Text>
    </Panel>
  );
}

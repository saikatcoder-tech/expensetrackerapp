import { Screen } from "@/components/screen";
import { AppearanceOptions } from "@/components/appearance-control";

export default function Appearance() {
  return <Screen title="Appearance" header="back" subtitle="Choose a theme for this device."><AppearanceOptions /></Screen>;
}

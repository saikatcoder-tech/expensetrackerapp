import { Screen } from "@/components/screen";
import { Panel } from "@/components/dashboard-panel";
import { LogoutButton } from "@/components/logout-button";

export default function Settings() {
  return <Screen title="Settings" header="back"><Panel title="Session"><LogoutButton /></Panel></Screen>;
}

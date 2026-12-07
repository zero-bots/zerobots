import Header from "../../components/Header";
import Footer from "../../components/Footer";
import CreateClient from "./CreateClient";
import "../agents/agents.css";

export const metadata = {
  title: "ZeroBots — Create a campaign",
  description: "Projects on BNB Chain can run a ZeroBots quest that only Binance Agent ID holders can complete. Build the transactions here.",
};

export default function Create() {
  return (<><Header solid /><CreateClient /><Footer /></>);
}

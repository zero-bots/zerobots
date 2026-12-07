import Header from "../../components/Header";
import Footer from "../../components/Footer";
import AppClient from "./AppClient";

export const metadata = { title: "ZeroBots — Quests" };

export default function AppPage() {
  return (<><Header solid /><AppClient /><Footer /></>);
}

import AppClient from "./AppClient";
import Tour from "../../components/Tour";
import { getStats, orKeepPage } from "../../lib/stats";

export const revalidate = 60;

export const metadata = { title: "Play · ZeroBots" };

export default async function AppPage() {
  return <><AppClient stats={orKeepPage(await getStats())} /><Tour /></>;
}

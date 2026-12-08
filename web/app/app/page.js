import AppClient from "./AppClient";
import Tour from "../../components/Tour";
import { getStats } from "../../lib/stats";

export const revalidate = 60;

export const metadata = { title: "ZeroBots — Play" };

export default async function AppPage() {
  return <><AppClient stats={await getStats()} /><Tour /></>;
}

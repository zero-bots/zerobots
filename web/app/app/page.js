import AppClient from "./AppClient";
import { getStats } from "../../lib/stats";

export const revalidate = 60;

export const metadata = { title: "ZeroBots — Play" };

export default async function AppPage() {
  return <AppClient stats={await getStats()} />;
}

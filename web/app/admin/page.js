import AdminClient from "./AdminClient";
import "./admin.css";

export const metadata = { title: "ZeroBots — Admin", robots: { index: false, follow: false } };
export default function Admin() { return <AdminClient />; }

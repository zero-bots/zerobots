import Header from "../../components/Header";
import Footer from "../../components/Footer";
import { campaignRequests, approveCmd } from "../../lib/requests";
import { CopyBtn } from "../agents/AgentsClient";
import "../agents/agents.css";

// Approval inbox for the ZeroBots owner: campaign requests from GitHub issues (public, read only). Approving stays a manual,
// owner-signed setCreator on the PC; this page only lists requests and gives the exact command.
export const revalidate = 120;
export const metadata = { title: "ZeroBots — Campaign requests", robots: { index: false, follow: false } };
const short = (a) => `${a.slice(0, 6)}…${a.slice(-4)}`;
const TAG = { pending: "Pending", approved: "Approved", rejected: "Rejected", closed: "Closed" };

export default async function Admin() {
  const { list, error } = await campaignRequests();
  const pending = list.filter((x) => x.status === "pending");
  return (
    <>
      <Header solid />
      <main className="wrap ag adm">
        <h1>Campaign requests</h1>
        <p className="mute">From GitHub issues labelled <code>campaign</code> on zero-bots/zerobots, refreshed every 2 minutes. This page changes nothing: approving is the owner&apos;s <code>setCreator</code>, run on the PC with a typed y.</p>
        {error && <p className="cr-ferr">{error}. Try again in a few minutes.</p>}
        <p className="xs mute"><b>{pending.length}</b> pending · {list.length} total · <a className="l" href="https://github.com/zero-bots/zerobots/issues?q=label%3Acampaign" target="_blank" rel="noreferrer">Open on GitHub</a></p>
        {!list.length && !error && <div className="ep"><b>No requests yet</b><p className="mute">When a project taps Request access on /create, it shows here and the bot pings the admin chat.</p></div>}
        <div className="adm-l">{list.map((x) => (
          <article key={x.n} className={`ep adm-r ${x.status}`}>
            <div className="adm-h"><b data-no-i18n>{x.project}</b><span className={`adm-s ${x.status}`}>{TAG[x.status]}</span>
              <a className="l xs" href={x.url} target="_blank" rel="noreferrer">#{x.n}</a><span className="dim xs">{x.at.slice(0, 10)}</span></div>
            {x.campaign && <p className="mute" data-no-i18n>{x.campaign} · {x.tasks} task(s)</p>}
            <p className="xs">Wallet: {x.wallet ? <a className="l" href={`https://bscscan.com/address/${x.wallet}`} target="_blank" rel="noreferrer"><code>{short(x.wallet)}</code></a> : <span className="dim">not given (ask them to connect on /create)</span>}
              {x.onChain === true && <span className="adm-ok"> · creator on-chain ✓</span>}</p>
            {x.links.length > 0 && <p className="xs adm-links">{x.links.map((u) => <a key={u} className="l" href={u} target="_blank" rel="noopener noreferrer nofollow" data-no-i18n>{u.replace(/^https:\/\/(www\.)?/, "").slice(0, 40)}</a>)}</p>}
            {x.wallet && x.status === "pending" && !x.onChain && <div className="prompt adm-cmd"><code>{approveCmd(x.wallet)}</code><CopyBtn text={approveCmd(x.wallet)} /></div>}
          </article>))}
        </div>
        <p className="dim xs">To mark a request, add the label <code>approved</code> or <code>rejected</code> to its GitHub issue.</p>
      </main>
      <Footer />
    </>
  );
}

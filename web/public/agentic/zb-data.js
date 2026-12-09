// ZeroBots public reads, shared by the page (app.js), the page's actions (site-actions.js) and the
// actions other agent sites may call (bridge/bridge-actions.js). Every call is a GET to ZeroBots' own
// public API on this origin, which reads BNB Chain mainnet. Nothing is signed or sent on-chain.

const ADDRESS = /^0x[0-9a-fA-F]{40}$/;

export class ZeroBots {
  /** The site root, so the same code works on zerobots.network and on a local dev server. */
  static ROOT = new URL("/", import.meta.url).href;

  /**
   * GET a JSON endpoint of this site.
   *
   * :param path: The path under the site root, such as "api/status".
   * :return: The parsed JSON body, also for 4xx answers that carry {error}.
   * :raises Error: When the server cannot be reached or answers 5xx (outcome unknown for the agent).
   */
  static async get(path) {
    const response = await fetch(new URL(path, ZeroBots.ROOT), { credentials: "omit", cache: "no-store" });
    if (response.status >= 500) {
      throw new Error(`ZeroBots answered ${response.status}.`);
    }
    return response.json();
  }

  /**
   * Refuse anything that is not a wallet address, with the site's own words.
   *
   * :param address: What the visitor or agent gave.
   * :return: null when it is an address, or a refusal {ok: false, reason, field}.
   */
  static badAddress(address) {
    return ADDRESS.test(String(address || "").trim())
      ? null
      : { ok: false, field: "address", reason: "That is not a BNB Chain wallet address. It starts with 0x and has 42 characters." };
  }

  /**
   * What ZeroBots is, how to join, and its links, from the site's public llms.txt.
   *
   * :return: {ok, about, links}.
   */
  static async facts() {
    const response = await fetch(new URL("llms.txt", ZeroBots.ROOT), { credentials: "omit" });
    if (!response.ok) {
      throw new Error(`llms.txt answered ${response.status}.`);
    }
    return {
      ok: true,
      about: (await response.text()).slice(0, 6000),
      links: {
        home: ZeroBots.ROOT,
        play: new URL("app", ZeroBots.ROOT).href,
        contracts: new URL("contracts", ZeroBots.ROOT).href,
        forAgents: new URL("agents", ZeroBots.ROOT).href,
        integrate: "https://github.com/zero-bots/zerobots/blob/main/docs/INTEGRATE.md",
        source: "https://github.com/zero-bots/zerobots",
        contact: "mailto:contact@zerobots.network",
      },
    };
  }

  /**
   * A wallet's public HumanScore record on BNB Chain.
   *
   * :param address: A wallet address.
   * :return: {ok: true, ...} with isHuman, score and its parts, or a refusal.
   */
  static async wallet(address) {
    const refusal = ZeroBots.badAddress(address);
    if (refusal) {
      return refusal;
    }
    const r = await ZeroBots.get(`api/human/${address.trim()}`);
    if (r.error) {
      return { ok: false, field: "address", reason: r.error };
    }
    // agentName is left out: the API gives it only to the wallet's signed-in owner.
    return {
      ok: true,
      address: r.address,
      isHuman: r.isHuman,
      humanScore: r.score,
      scoreOutOf: 100,
      scoreParts: r.breakdown,
      hasBinanceAgentId: r.hasAgentId,
      hasHumanPass: r.hasPass,
      checkIn: r.checkIn,
      questPoints: r.points,
      note: r.note,
      profilePage: new URL(`u/${r.address}`, ZeroBots.ROOT).href,
    };
  }

  /**
   * Simulate the Human Pass mint from a wallet (eth_call, no gas, nothing signed or sent).
   *
   * :param address: A wallet address.
   * :return: {ok: true, verdict: "pass" | "blocked" | "member", says}, or a refusal.
   */
  static async botTest(address) {
    const refusal = ZeroBots.badAddress(address);
    if (refusal) {
      return refusal;
    }
    const r = await ZeroBots.get(`api/botcheck?address=${address.trim()}`);
    if (r.error) {
      return { ok: false, field: "address", reason: r.error };
    }
    return { ok: true, address: r.address, verdict: r.verdict, hasBinanceAgentId: r.agentId, says: r.says };
  }

  /**
   * Live quests on the QuestRegistry contract, optionally with one wallet's progress.
   *
   * :param address: Optional wallet address.
   * :return: {ok: true, quests: [...]} or a refusal.
   */
  static async quests(address) {
    if (address) {
      const refusal = ZeroBots.badAddress(address);
      if (refusal) {
        return refusal;
      }
    }
    const r = await ZeroBots.get(address ? `api/quests?address=${address.trim()}` : "api/quests");
    if (r.error) {
      return { ok: false, reason: r.error };
    }
    const quests = (r.quests || []).filter((q) => !q.unlisted && q.active).map((q) => ({
      id: q.id,
      name: q.name,
      page: new URL(`c/${q.id}`, ZeroBots.ROOT).href,
      ...(address ? { badgeClaimed: q.badgeClaimed } : {}),
      tasks: (q.tasks || []).map((t) => ({
        label: t.label,
        points: t.points,
        ...(address ? { done: t.done, eligible: t.eligible, whyNot: t.eligible ? undefined : t.detail } : {}),
      })),
    }));
    return { ok: true, count: quests.length, quests, note: "Points and badges are not tokens and have no cash value." };
  }

  /**
   * Live health of the site: BNB Chain RPC, the 8 contracts and the public API.
   *
   * :return: {ok, checks, contracts}.
   */
  static async status() {
    // 503 here still carries the checks (it means one of them failed), so read the body either way.
    const r = await (await fetch(new URL("api/status", ZeroBots.ROOT), { credentials: "omit", cache: "no-store" })).json();
    return {
      ok: true,
      allGood: r.ok,
      checks: r.checks,
      contracts: (r.contracts || []).map((c) => ({ name: c.name, address: c.address, ok: c.ok, bscscan: `https://bscscan.com/address/${c.address}` })),
    };
  }
}

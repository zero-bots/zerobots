// The reads ZeroBots shares with other agent sites through its action bridge (bridge/agent-manifest.json).
// They run in a hidden frame on zerobots.network with ZeroBots' own code, and return only public
// on-chain facts that the public pages and the public API already show, so every site may call them.
// No write is shared: minting, check-ins and quests are signed by the person in their own wallet.
import { READS } from "../reads.js";

/** Any site on the web: these reads return only public BNB Chain data that /api/human and /u/<address> show. */
const EVERY_SITE = ["*"];

class BridgeActions {
  /**
   * Register the shared reads.
   *
   * :param actions: The runtime registry facade with a register(definition) method.
   */
  static registerActions(actions) {
    for (const [name, read] of Object.entries(READS)) {
      actions.register({ name, effect: "read", availability: "bridge", callerOrigins: EVERY_SITE, ...read });
    }
  }
}

// The bridge calls the module's registerActions export.
export const registerActions = BridgeActions.registerActions;

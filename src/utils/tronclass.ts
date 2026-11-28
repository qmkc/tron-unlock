/**
 * TronClass stamps the deployment's version/origin straight onto `<html>`,
 * e.g. `<html version="1.77.125532-hotfix-v1-77-89ae9a65" host="https://ulearn.nfu.edu.tw/" delivery-org="NFU">`.
 * That's a far more reliable way to tell "which school/version" than
 * sniffing for CSS marker classes.
 */
export interface TronClassDeployment {
  /** Treat as an opaque string (not strict semver) - compare with startsWith/includes, not ordering. */
  version: string | null;
  /** The school's own origin, e.g. "https://ulearn.nfu.edu.tw/". */
  host: string | null;
  /** The school's short org code, e.g. "NFU". */
  deliveryOrg: string | null;
}

// These attributes are stamped once when the server renders the page and
// never change for the document's lifetime, so cache per-document instead
// of re-reading the DOM on every call (e.g. every feature's `detect`).
const deploymentCache = new WeakMap<Document, TronClassDeployment>();

export const getTronClassDeployment = (doc: Document): TronClassDeployment => {
  const cached = deploymentCache.get(doc);
  if (cached) return cached;

  const html = doc.documentElement;
  const deployment: TronClassDeployment = {
    version: html.getAttribute('version'),
    host: html.getAttribute('host'),
    deliveryOrg: html.getAttribute('delivery-org'),
  };

  deploymentCache.set(doc, deployment);
  return deployment;
};

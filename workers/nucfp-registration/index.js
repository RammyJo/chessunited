const host = "chessunitedglobal.com";
const application = "https://docs.google.com/forms/d/e/1FAIpQLSd3iHmVNcnLw7ojCrh8NLSnjUO5xr5ZGqOG3WcxprJcuaVhnA/viewform?usp=send_form";
function registration(scope) {
  const attr = scope ? " " + scope : "";
  return `<div class="affiliation nucfp-registration"${attr}><h3${attr}>Become an NUCFP member</h3><p${attr}>Regular membership is free for adults, and Associate membership is free for players under 18. In the official membership application, select or enter <strong>CHESS UNITED</strong> as your club affiliation.</p><div class="hero-actions"${attr}><a class="btn" href="${application}" target="_blank" rel="noopener noreferrer"${attr}>Apply for free NUCFP membership</a></div><p${attr}>Applications are reviewed by NUCFP.</p></div>`;
}
export default {
  async fetch(request) {
    const url = new URL(request.url);
    // The only intended production paths are the two existing affiliation sections.
    if (url.hostname !== host) return new Response("Not found", { status: 404 });
    if (request.method !== "GET" || !["/", "/partners/"].includes(url.pathname)) return fetch(request);
    const headers = new Headers(request.headers);
    // Avoid a 304 for previously cached, unmodified HTML.
    headers.delete("if-none-match");
    headers.delete("if-modified-since");
    const upstream = await fetch(new Request(request, { headers }));
    if (upstream.status !== 200 || !upstream.headers.get("content-type")?.includes("text/html")) return upstream;
    let alreadyPresent = false;
    const rewritten = new HTMLRewriter()
      .on("#nucfp .nucfp-registration", { element() { alreadyPresent = true; } })
      .on("#nucfp section.affiliation", { element(section) {
        const scope = [...section.attributes].map(([key]) => key).find(key => /^data-astro-cid-[a-z0-9]+$/.test(key));
        section.onEndTag(end => { if (!alreadyPresent) end.before(registration(scope), { html: true }); });
      } })
      .transform(upstream);
    const out = new Response(rewritten.body, rewritten);
    out.headers.delete("etag");
    out.headers.delete("last-modified");
    out.headers.delete("content-length");
    out.headers.set("cache-control", "no-cache");
    return out;
  }
};

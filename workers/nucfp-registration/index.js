import poster from "./poster.jpg";
const host = "chessunitedglobal.com";
const application = "https://docs.google.com/forms/d/e/1FAIpQLSd3iHmVNcnLw7ojCrh8NLSnjUO5xr5ZGqOG3WcxprJcuaVhnA/viewform?usp=send_form";
const posterPath = "/images/partners/nucfp-membership-poster.jpg";
const joinPath = "/partners/#nucfp";
const publicGroups = new Set(["about","book","calendar","coaching","cube-united","events","gallery","manila","membership","partners","register","school","services","shop","team","videos","visit"]);
const scopeAttr = element => {
  const scope = [...element.attributes].map(([key])=>key).find(key=>/^data-astro-cid-[a-z0-9]+$/.test(key));
  return scope ? " " + scope : "";
};
function posterFigure(attr) {
  return `<figure class="affiliation-certificate nucfp-membership-poster"${attr}><a href="${posterPath}" target="_blank" rel="noopener noreferrer" aria-label="View the full NUCFP membership poster"${attr}><img src="${posterPath}" width="1639" height="2048" alt="NUCFP membership campaign featuring Manny Pacquiao and Grandmaster Wesley So" loading="lazy" decoding="async"${attr}></a><figcaption${attr}>NUCFP membership campaign featuring Manny Pacquiao and GM Wesley So.</figcaption></figure>`;
}
function registration(attr) {
  return `<div class="affiliation nucfp-registration"${attr}><h3${attr}>Become an NUCFP member</h3><p${attr}>Regular membership is free for adults, and Associate membership is free for players under 18. In the official membership application, select or enter <strong>CHESS UNITED</strong> as your club affiliation.</p><div class="hero-actions"${attr}><a class="btn" href="${application}" target="_blank" rel="noopener noreferrer"${attr}>Apply for free NUCFP membership</a></div><p${attr}>Applications are reviewed by NUCFP.</p>${posterFigure(attr)}</div>`;
}
export default {
  async fetch(request) {
    const url = new URL(request.url);
    if (url.hostname !== host) return new Response("Not found", { status: 404 });
    if (url.pathname===posterPath && ["GET","HEAD"].includes(request.method)) {
      return new Response(request.method==="HEAD"?null:poster,{headers:{"content-type":"image/jpeg","cache-control":"public, max-age=86400","x-content-type-options":"nosniff"}});
    }
    const group=url.pathname.split("/")[1];
    const publicPage=url.pathname==="/"||(publicGroups.has(group)&&url.pathname.endsWith("/")&&!["/shop/order/","/membership/card/"].includes(url.pathname));
    if (request.method!=="GET"||!publicPage) return fetch(request);
    const headers=new Headers(request.headers);headers.delete("if-none-match");headers.delete("if-modified-since");
    const upstream=await fetch(new Request(request,{headers}));
    if(upstream.status!==200||!upstream.headers.get("content-type")?.includes("text/html"))return upstream;
    const rewriter=new HTMLRewriter();
    let desktopHasJoin=false,mobileHasJoin=false;
    const active=url.pathname==="/partners/"?' aria-current="location"':"";
    rewriter.on('.site-nav a[href="/partners/#nucfp"]',{element(){desktopHasJoin=true;}});
    rewriter.on('.mobile-nav a[href="/partners/#nucfp"]',{element(){mobileHasJoin=true;}});
    rewriter.on("nav.site-nav",{element(nav){const attr=scopeAttr(nav);nav.onEndTag(end=>{if(!desktopHasJoin)end.before(`<a href="${joinPath}"${active}${attr}>Join NUCFP</a>`,{html:true});});}});
    rewriter.on("nav.mobile-nav",{element(nav){const attr=scopeAttr(nav);nav.onEndTag(end=>{if(!mobileHasJoin)end.before(`<a href="${joinPath}"${active} data-menu-link${attr}><span aria-hidden="true"${attr}>07</span> Join NUCFP</a>`,{html:true});});}});
    if(active)rewriter.on('nav a[href="/about/"]',{element(el){el.removeAttribute("aria-current");}});
    if(url.pathname==="/"||url.pathname==="/partners/"){
      let alreadyPresent=false,posterPresent=false;
      rewriter.on("#nucfp .nucfp-registration",{element(){alreadyPresent=true;}});
      rewriter.on("#nucfp .nucfp-membership-poster",{element(){posterPresent=true;}});
      rewriter.on("#nucfp figure.affiliation-certificate:not(.nucfp-membership-poster) figcaption",{element(el){
        el.setInnerContent("Certificate No. NUCFP-CLUB-2026-0100 · December 30, 2026 · Signed by Chairman Sen. Emmanuel D. Pacquiao, Sr. and President Atty. Paul Elauria");
      }});
      rewriter.on("#nucfp section.affiliation",{element(section){const attr=scopeAttr(section);section.onEndTag(end=>{
        if(!alreadyPresent)end.before(registration(attr),{html:true});
        else if(!posterPresent)end.before(posterFigure(attr),{html:true});
      });}});
    }
    const rewritten=rewriter.transform(upstream);
    const out=new Response(rewritten.body,rewritten);
    out.headers.delete("etag");out.headers.delete("last-modified");out.headers.delete("content-length");out.headers.set("cache-control","no-cache");
    return out;
  }
};

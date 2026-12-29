import type { NewReadingInput } from "@/lib/types";

type Params = { get(name: string): string | null };

/** Fills the form from an address such as `/add?url=…&title=…`. Nothing is saved until the form is sent. */
export function fieldsFromLink(params: Params): NewReadingInput {
  const field = (name: keyof NewReadingInput, max: number) => (params.get(name) ?? "").trim().slice(0, max);
  return {
    title: field("title", 180),
    author: field("author", 120),
    url: field("url", 2000),
    tags: field("tags", 280),
    year: field("year", 4),
    source: field("source", 120),
    minutes: field("minutes", 3),
    blurb: field("blurb", 1200),
  };
}

/**
 * A bookmark that opens the form with what the current page says about itself. It runs on
 * other sites, so it only reads the page's title and metadata, and changes nothing there.
 */
export function bookmarklet(origin: string): string {
  const code = `(function(){
var m=function(){for(var i=0;i<arguments.length;i++){var e=document.querySelector('meta[property="'+arguments[i]+'"],meta[name="'+arguments[i]+'"]');if(e&&e.content)return e.content.trim()}return ''};
var c=document.querySelector('link[rel="canonical"]');
var a=m('author','article:author','parsely-author','citation_author');
if(/^https?:/.test(a))a='';
var w=((document.querySelector('article')||document.body).innerText||'').split(/\\s+/).length;
var y=(m('article:published_time','date','citation_publication_date').match(/\\d{4}/)||[''])[0];
var p=new URLSearchParams({url:(c&&c.href)||location.href,title:m('og:title')||document.title,author:a,source:m('og:site_name'),year:y,minutes:w>400?String(Math.min(600,Math.round(w/230))):''});
window.open(${JSON.stringify(`${origin}/add?`)}+p,'_blank')
})()`;
  return `javascript:${encodeURIComponent(code.replace(/\n/g, ""))}`;
}

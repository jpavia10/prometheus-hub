#!/usr/bin/env python3
"""Calliope's shelf: turns public-domain texts from Project Gutenberg (mirrored by the GITenberg project on GitHub) into the plain
Markdown the reading room opens. Gutenberg's own header, licence and name are left out, as its terms ask of a changed copy; the source
number is kept for every book. Nothing in the words is changed: lines are joined into paragraphs, italics marks and page marks dropped.
   python3 tools/library/books.py <folder of cloned GITenberg repositories>      writes pillars/calliope/library/"""
import glob, hashlib, json, re, sys
from pathlib import Path
SRC, OUT = Path(sys.argv[1]), Path(__file__).resolve().parents[2] / "pillars/calliope/library"
R = lambda n: "X" * (n // 10) + ["", "I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX"][n % 10]
# slug, glob, title, author, year, translator, first paragraph of the text proper, heading rule, last paragraph rule, shelf, about, cover (ground, ink, motif)
B = [
 ("frankenstein", "Frankenstein_84/84-0.txt", "Frankenstein; or, The Modern Prometheus", "Mary Shelley", 1818, None, r"^_?To Mrs\. Saville", r"^(Letter|Chapter) (\d+)$", None, "stories", "A student makes a living being and can't bear to look at it. The book that gave fire-stealing its modern name.", ("#1d2b33", "#d9b26a", "bolt")),
 ("meditations", "Thoughts-of-Marcus-Aurelius_6920/6920.txt", "Meditations", "Marcus Aurelius", 180, "George Long, 1862", r"^1\. From my grandfather", None, r"^THE PHILOSOPHY OF MARCUS", "thinking", "Notes a Roman emperor wrote to himself on campaign, about keeping his temper, doing the work and not being afraid.", ("#3b2320", "#e6c27a", "laurel")),
 ("odyssey", "The-Odyssey*/1727.txt", "The Odyssey", "Homer", -700, "Samuel Butler, 1900", None, r"^Book ([IVXL]+)$", r"^FOOTNOTES", "stories", "Ten years of trying to get home. Butler's plain English reads like a novel.", ("#15334a", "#e9d7a8", "wave")),
 ("sierra", "My-First-Summer-in-the-Sierra_32540/32540-8.txt", "My First Summer in the Sierra", "John Muir", 1911, None, None, r"^CHAPTER ([IVX]+)$", r"^THE END", "outdoors", "Muir's diary of herding sheep up into the high Sierra in 1869.", ("#23402f", "#f0d9a0", "peaks")),
 ("walden", "Walden*/205-0.txt", "Walden", "Henry David Thoreau", 1854, None, None, None, r"^ON THE DUTY OF CIVIL", "outdoors", "Two years in a cabin he built himself, and what he found he could do without.", ("#2a4148", "#d8e0c0", "pines")),
 ("artofwar", "The-Art-of-War_17405/17405.txt", "The Art of War", "Sun Tzu", -500, "Lionel Giles, 1910", r"^I\. LAYING PLANS", r"^([IVX]+)\. ([A-Z ,&-]+)$", None, "thinking", "Thirteen short chapters on winning without waste. An hour, start to finish.", ("#5a1f1c", "#f0d28a", "sun")),
 ("enchiridion", "The-Enchiridion_45109/45109-0.txt", "The Enchiridion", "Epictetus", 125, "Thomas Wentworth Higginson, 1865", None, r"^([IVXL]+)$", r"^(FOOTNOTES|\*?Transcriber|THE LIBERAL ARTS|\[1\])", "thinking", "A former slave's handbook: some things are up to you and some are not. Start there.", ("#2c2a3d", "#d8c6f0", "column")),
 ("apology", "Apology_1656/1656.txt", "Apology", "Plato", -399, "Benjamin Jowett, 1871", None, None, None, "thinking", "Socrates defends himself at his trial, and refuses to beg.", ("#344036", "#e8dcb8", "column")),
 ("sherlock", "The-Adventures-of-Sherlock-Holmes_1661/1661-8.txt", "The Adventures of Sherlock Holmes", "Arthur Conan Doyle", 1892, None, None, r"^(?:ADVENTURE )?([IVX]+)\. (?:THE ADVENTURE OF )?([A-Z' ,-]+)$", None, "stories", "Twelve cases, each one sitting long.", ("#26221e", "#e2b765", "lamp")),
 ("timemachine", "The-Time-Machine_35/35-0.txt", "The Time Machine", "H. G. Wells", 1895, None, None, r"^([IVX]+)$", None, "stories", "Dinner guests don't believe him. Then he comes back limping.", ("#1c3a3a", "#c9e4c4", "gear")),
 ("leagues", "Twenty*/164-8.txt", "Twenty Thousand Leagues Under the Sea", "Jules Verne", 1870, "Lewis Mercier, 1873", None, r"^CHAPTER ([IVX]+)$", None, "stories", "A professor, a harpooner and Captain Nemo, who has given up the land.", ("#10303f", "#8fd3d0", "wave")),
 ("callofthewild", "The-Call-of-the-Wild_215/215-0.txt", "The Call of the Wild", "Jack London", 1903, None, None, r"^Chapter ([IVX]+)\. (.+)$", None, "outdoors", "A ranch dog from the Santa Clara Valley is taken north to pull sleds.", ("#33404e", "#eef2f4", "paw")),
 ("treasure", "Treasure-Island_120/120-0.txt", "Treasure Island", "Robert Louis Stevenson", 1883, None, r"^PART ONE", r"^PART ([A-Z]+)--(.+)$", None, "together", "A map, a one-legged cook and a boy who overhears too much.", ("#3a3020", "#f0cf8e", "wave")),
 ("alice", "Alice*_11/11-0.txt", "Alice's Adventures in Wonderland", "Lewis Carroll", 1865, None, None, r"^CHAPTER ([IVX]+)\. (.+)$", r"^THE END", "together", "Down the rabbit hole. Best read aloud, with voices.", ("#28455c", "#f5d7df", "card")),
 ("willows", "The-Wind-in-the-Willows_289/289-0.txt", "The Wind in the Willows", "Kenneth Grahame", 1908, None, r"^The Mole had been working", r"^([IVX]+)\. ([A-Z’'. ]+)$", None, "together", "Mole, Rat, Badger and a toad with a weakness for motor cars. A chapter a night.", ("#2f4a34", "#f2e3b3", "reeds")),
 ("peterpan", "Peter-Pan_16/16-0.txt", "Peter Pan", "J. M. Barrie", 1911, None, None, r"^Chapter (\d+) (.+)$", r"^THE END", "together", "All children, except one, grow up.", ("#1f2f4f", "#f3e1a0", "star")),
 ("aesop", "Aesop*/11339-8.txt", "Aesop's Fables", "Aesop", -560, "V. S. Vernon Jones, 1912", None, None, r"^ILLUSTRATIONS$", "together", "Nearly three hundred fables, most of them under a minute. One before bed.", ("#4a3a22", "#f0dca4", "fox")),
]
ALL = re.compile(r"[_=]")
def text(f):
    b = f.read_bytes()
    try: t = b.decode("utf-8-sig")
    except UnicodeDecodeError: t = b.decode("cp1252")
    t = t.replace("\r\n", "\n"); s = re.search(r"\*\*\* ?START OF.*?\*\*\*", t, re.S); e = re.search(r"\*\*\* ?END OF|End of (the )?Project Gutenberg|End of this Project", t); return t[s.end() if s else 0:e.start() if e else len(t)]
def small(s): # a heading in capitals, set down
    keep = {"of", "the", "and", "a", "an", "in", "to", "on", "or", "by", "for", "with", "at"}; w = s.lower().split(); return " ".join(x if i and x in keep else re.sub(r"(^|[-'’(“\"])([a-zæ])", lambda m: m.group(1) + m.group(2).upper() if m.group(1) not in ("'", "’") else m.group(0), x) for i, x in enumerate(w))
def clean(p):
    p = re.sub(r"\[(Illustration|Footnote|Transcriber)[^\]]*\]", "", p, flags=re.S); p = re.sub(r"\[Pg \d+\]|\{\d+\}|\[\d+\]|\[[A-Z]\]", "", p); verse = len(p.split("\n")) > 1 and all(len(l.strip()) < 58 for l in p.split("\n")) and sum(l.startswith((" ", "\t")) for l in p.split("\n")) >= len(p.split("\n")) * .7
    p = ALL.sub("", p).replace("--", "\u2014"); table = len(re.findall(r"\.{5,}", p)) > 1 or bool(re.search(r"\.{6,}", p)); verse = verse or table; lines = [re.sub(r"\.{5,}", " \u2026 ", re.sub(r"\s+", " ", l)).strip() for l in p.split("\n")]; lines = [l for l in lines if l]; return ("\n" if verse else " ").join(lines)
def main():
    OUT.mkdir(parents=True, exist_ok=True); idx = []
    for slug, g, title, author, year, tr, first, head, last, shelf, about, cover in B:
        f = Path(sorted(glob.glob(str(SRC / g)))[0]); num = int(re.search(r"_(\d+)/", str(f)).group(1)); P = [p for p in re.split(r"\n[ \t]*\n", re.sub(r"\[(Illustration|Footnote|Transcriber)[^\]]*\]", "", text(f))) if p.strip()]
        i0 = 0
        if first: i0 = next(i for i, p in enumerate(P) if re.match(first, p.strip()))
        if slug == "frankenstein": i0 -= 1
        if slug == "treasure": i0 = [i for i, p in enumerate(P) if p.strip().startswith("PART ONE")][-1]
        P = [p for p in P if not re.match(r"\s*(\[END|Footnotes\s*$|End of Sun|Transcriber|Introduction\s*$|THE LIBERAL ARTS|This ebook|I\.\s*$)", p) or p.strip() == "I." and slug == "x"]
        if slug == "willows": i0 -= 1
        if slug == "odyssey": i0 = [i for i, p in enumerate(P) if p.strip() == "Book I"][-1]
        if slug == "sierra": i0 = [i for i, p in enumerate(P) if p.strip() == "CHAPTER I"][-1]
        if slug == "walden": i0 = [i for i, p in enumerate(P) if p.strip() in ("ECONOMY", "Economy")][-1]
        if slug == "enchiridion": i0 = [i for i, p in enumerate(P) if p.strip() == "I"][-1]
        if slug == "apology": i0 = [i for i, p in enumerate(P) if p.strip() == "APOLOGY"][-1] + 1
        if slug in ("sherlock", "timemachine", "leagues", "callofthewild", "alice", "peterpan"): i0 = [i for i, p in enumerate(P) if re.match(head, p.strip())][0] if slug != "peterpan" else [i for i, p in enumerate(P) if p.strip().startswith("Chapter 1 ")][-1]
        if slug == "aesop": i0 = [i for i, p in enumerate(P) if p.strip().upper() == "THE FOX AND THE GRAPES"][-1]
        i1 = next((i for i in range(i0 + 1, len(P)) if last and re.match(last, P[i].strip())), len(P)); out, k, skip = [], 0, 0; prev = None
        for i in range(i0, i1):
            if skip: skip -= 1; continue
            raw, s = P[i], P[i].strip(); m = re.match(head, s) if head and len(s) < 90 else None; h = None
            if m:
                k += 1; name = (m.group(2) if m.lastindex and m.lastindex > 1 else "") or ""
                if slug == "frankenstein": h = s
                elif slug == "meditations": h = "Book " + R(k)
                elif slug == "odyssey": h = "Book " + R(k)
                elif slug == "sierra": h = small(P[i + 1].strip()); skip = 1
                elif slug == "leagues": h = small(P[i + 1].strip().rstrip(".")); skip = 1
                elif slug == "treasure": h = small(name)
                elif slug == "enchiridion": h = R(k) if k < 40 else s
                elif slug == "timemachine": h = R(k)
                elif slug == "sherlock" and not name: k -= 1; h = None; 
                else: h = small(name.strip(" .")) if name.isupper() else name.strip()
                if slug == "sherlock" and not name: continue
            elif slug == "walden" and "\n" not in s and len(s) < 48 and not re.search(r"[.,;:!?”\"]$", s) and s[0].isupper() and not s.endswith(("—", "-")) and not re.search(r"^(Or, as|Says|Charity)", s) and not raw.startswith(" "): h = small(s)
            elif slug == "aesop" and s.isupper() and len(s) < 90: h = small(re.sub(r"\s+", " ", s))
            elif slug == "treasure" and re.fullmatch(r"\d+", s): h = "\x00" + P[i + 1].strip(); skip = 1
            if h is not None: sub = h.startswith("\x00"); h = h.lstrip("\x00"); out.append(("### " if sub else "## ") + clean(h)); prev = "h"; continue
            if slug == "meditations" and re.match(r"1\. ", s): k += 1; out.append("## Book " + R(k))
            c = clean(raw)
            if not c or re.fullmatch(r"[*\s.\-—]+", c): continue
            out.append(c); prev = "p"
        body = "# " + title + "\n\n" + "\n\n".join(out) + "\n"; (OUT / f"{slug}.md").write_text(body, encoding="utf-8"); words = len(re.findall(r"\S+", body)); heads = sum(o.startswith("##") for o in out)
        pages, seen = [], 0
        for j, o in enumerate(out):
            if o.startswith("##"): seen = j; continue
            if len(o) > 150 and not o.isupper() and not pages: pages.append({"h": out[seen].lstrip("# ") if out[seen].startswith("##") else "", "t": o[:460].rsplit(" ", 1)[0]})
        idx.append({"id": slug, "file": f"{slug}.md", "title": title, "author": author, "year": year, **({"by": tr} if tr else {}), "shelf": shelf, "about": about, "words": words, "minutes": round(words / 230), "chapters": heads, "sha": hashlib.sha256(body.encode()).hexdigest(), "source": f"Project Gutenberg {num}", "cover": {"bg": cover[0], "ink": cover[1], "motif": cover[2]}, "open": pages[0]})
        print(f"{slug:14} {len(body)//1000:4}k {words:7} words {heads:3} chapters  {[o for o in out if o.startswith('##')][:3]} | {out[1][:70]!r} ... {out[-1][-60:]!r}")
    (OUT / "index.js").write_text("/* Calliope's shelf: public-domain texts, prepared by tools/library/books.py. Generated; edit the tool, not this file. */\nwindow.CALLIOPE_LIBRARY = [\n" + ",\n".join(json.dumps(b, ensure_ascii=False) for b in idx) + "\n];\n", encoding="utf-8")
main()

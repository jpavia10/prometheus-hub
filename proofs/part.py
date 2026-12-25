"""proofs/run.py in two halves that can run beside each other: the Fort by itself, and everything else (24 Dec 2026: the Fort's proof alone takes a quarter of an hour, and on a slow machine the whole
   run passed its time limit).
   python3 proofs/part.py fort|rest URL [the options of run.py]
   Nothing is written twice: this cuts run.py at its own headings and runs what is left. If a heading moves, or a proof would be in neither half, it stops."""
import pathlib, re, sys
if sys.argv[1] == 'fort':  # scratch branch only: play and look instead of the proof
    import subprocess; sys.exit(subprocess.call([sys.executable, str(pathlib.Path(__file__).resolve().parent / 'fort_look.py'), 'http://127.0.0.1:8377/', 'phone,desk']))
part = sys.argv.pop(1); here = pathlib.Path(__file__).resolve().parent; src = (here / "run.py").read_text(); ids = lambda s: re.findall(r'\n +proof\("([A-Z0-9-]+)"', s)
def cut(a, b, start=0): i = src.index(a, start); return i, src.index(b, i)
f0, f1 = cut("    # FORT-1 (", "    # HIGHWATER-1 ("); core = src.index("    # CORE: the hub as it opens"); end = src.index("    skipped = [e for e in errs")
line = lambda a, b: src[src.index(a, core):src.index("\n", src.index(b, core)) + 1]; own = line("    vt_dropped = ", "    vt_dropped = ") + line("    local_secure_fixture = ", "    workflow_context = ")
fort = src[:core] + own + src[f0:f1] + src[end:]; rest = src[:f0] + src[f1:]
missing = set(ids(src)) - set(ids(fort)) - set(ids(rest)); assert not missing and "FORT-1" in ids(fort) and "FORT-1" not in ids(rest) and part in ("fort", "rest"), missing or part
sys.argv[0] = str(here / "run.py"); exec(compile(fort if part == "fort" else rest, str(here / "run.py"), "exec"), {"__name__": "__main__", "__file__": str(here / "run.py")})

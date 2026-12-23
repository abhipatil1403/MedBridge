"""Run a throwaway PostgreSQL cluster in single-user mode without any network listener."""
import pathlib, subprocess, tempfile, re
root = pathlib.Path(__file__).resolve().parents[1]
def sql(path):
    return (root / path).read_text(encoding="utf8")
with tempfile.TemporaryDirectory(prefix="mb-coordination-") as tmp:
    subprocess.run(["initdb","-D",tmp,"--no-sync","-U","postgres","-A","trust","-E","UTF8","--locale=C"],check=True,stdout=subprocess.DEVNULL)
    parts = [sql("scripts/coordination-fixture.sql"),sql("supabase/migrations/202612280001_capacity.sql"),
             sql("supabase/migrations/202612310001_coordination.sql"),sql("scripts/coordination-checks.sql"),
             sql("scripts/care-tools-fixture.sql"),sql("supabase/migrations/202701010001_care_tools.sql"),sql("scripts/care-tools-checks.sql"),sql("supabase/verify-care-tools.sql"),
             sql("supabase/migrations/202701020001_workspace.sql"),sql("scripts/workspace-checks.sql"),sql("supabase/verify-workspace.sql"),
             sql("scripts/followthrough-fixture.sql"),sql("supabase/migrations/202701030001_followthrough.sql"),sql("scripts/followthrough-checks.sql"),sql("supabase/verify-followthrough.sql")]
    source = "\n\n".join(re.sub(r"\n\s*\n","\n",p.strip()) for p in parts)+"\n\n"
    p=subprocess.run(["postgres","--single","-D",tmp,"-j","postgres"],input=source.encode(),capture_output=True)
    log=(p.stderr+p.stdout).decode("utf8","replace")
    if p.returncode or re.search("ERROR:|FATAL:|PANIC:",log) or "CHECKS PASSED" not in log:
        raise SystemExit("\n".join(line for line in log.splitlines() if "ERROR:" in line or "CONTEXT:" in line or "FATAL:" in line)[:1500] or log[-900:])
    print("Isolated PostgreSQL coordination tests passed")

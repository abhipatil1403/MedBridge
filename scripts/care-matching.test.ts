import test from "node:test";
import assert from "node:assert/strict";
import {matchesTreatment,quoteLabel} from "../src/lib/care-matching";

test("catalogue discovery recognises common aliases and exact abbreviations",()=>{
  assert.ok(matchesTreatment(" CABG ",["Heart bypass"]));
  assert.ok(matchesTreatment("renal transplant",["Kidney transplant"]));
  assert.ok(matchesTreatment("IVF",["In vitro fertilisation"]));
  assert.equal(matchesTreatment("total hip replacement",["Throat surgery"]),false);
});
test("quote aliases never collapse quantities, exclusions or qualifiers",()=>{
  assert.equal(quoteLabel(" physical  therapy "),quoteLabel("Physiotherapy"));
  for(const s of ["ICU excluded","ICU 2 days","ICU up to 3 nights"])
    assert.notEqual(quoteLabel(s),quoteLabel("ICU"));
});

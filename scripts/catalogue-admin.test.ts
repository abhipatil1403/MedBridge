import assert from "node:assert/strict";
import { test } from "node:test";
import {
  catalogueKind,
  validateCatalogueChanges,
} from "../src/lib/catalogue-admin";
import { languages, languageCode, translate } from "../src/lib/languages";
test("catalogue edits whitelist fields and reject invalid money and URLs", () => {
  assert.ok(catalogueKind("hospitals"));
  assert.ok(!catalogueKind("user_profiles"));
  assert.deepEqual(
    validateCatalogueChanges("hospitals", {
      name: " Hospital ",
      is_active: true,
      compliance: "CLEAN",
      claimed_by: "x",
    }),
    { name: "Hospital" },
  );
  assert.throws(() =>
    validateCatalogueChanges("doctors", { teleconsult_fee_usd: -1 }),
  );
  assert.throws(() =>
    validateCatalogueChanges("hospitals", { image_url: "javascript:alert(1)" }),
  );
  assert.throws(() =>
    validateCatalogueChanges("prices", { hospital_id: "invalid" }),
  );
  assert.throws(() =>
    validateCatalogueChanges("treatments", { name: "Name" }, true),
  );
  assert.deepEqual(
    validateCatalogueChanges("hospitals", { accreditations: "NABH, JCI" }),
    { accreditations: ["NABH", "JCI"] },
  );
  assert.deepEqual(
    validateCatalogueChanges("prices", { inclusions: "Room\nConsultation" }),
    { inclusions: ["Room", "Consultation"] },
  );
});
test("language selection uses a fixed list and translates only known interface copy", () => {
  assert.equal(languages.length, 16);
  assert.equal(new Set(languages.map((l) => l.code)).size, 16);
  assert.equal(languageCode("../../secret"), "en");
  assert.equal(languageCode("ar"), "ar");
  assert.equal(translate({ Hospitals: "Hôpitaux" }, "Hospitals"), "Hôpitaux");
  assert.equal(
    translate({ Hospitals: "Hôpitaux" }, "Private medical history"),
    "Private medical history",
  );
});

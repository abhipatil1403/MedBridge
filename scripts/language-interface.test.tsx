import React from "react";
import fs from "node:fs";
import assert from "node:assert/strict";
import { test } from "node:test";
import { renderToStaticMarkup } from "react-dom/server";
import { languages } from "../src/lib/languages";
import { LanguageProvider } from "../src/context/language-context";
import {
  TranslatedText,
  LocalizedInput,
} from "../src/components/translated-text";
Object.assign(globalThis, { React });
test("all selectable languages have a complete local interface dictionary", () => {
  const keys: string[] = JSON.parse(
    fs.readFileSync("src/data/interface-strings.json", "utf8"),
  );
  for (const language of languages.filter((l) => l.code !== "en")) {
    const messages = JSON.parse(
      fs.readFileSync(`public/locales/${language.code}.json`, "utf8"),
    );
    assert.ok(
      keys.every(
        (key) => typeof messages[key] === "string" && messages[key].trim(),
      ),
      language.name,
    );
    assert.notEqual(
      messages.Hospitals,
      "Hospitals",
      language.name + " has actual interface translations",
    );
    assert.ok(
      !Object.values(messages).some(
        (value) =>
          typeof value !== "string" || /<script/i.test(value as string),
      ),
    );
  }
});
test("translated labels render on the server and entered values remain unchanged", () => {
  const html = renderToStaticMarkup(
    <LanguageProvider
      initialLanguage="fr"
      initialMessages={{
        Hospitals: "Hôpitaux",
        "Enter your name": "Saisissez votre nom",
      }}
    >
      <TranslatedText text="Hospitals" />
      <LocalizedInput
        name="name"
        defaultValue="Private patient name"
        placeholder="Enter your name"
      />
    </LanguageProvider>,
  );
  assert.match(html, /Hôpitaux/);
  assert.match(html, /Saisissez votre nom/);
  assert.match(html, /value="Private patient name"/);
});
